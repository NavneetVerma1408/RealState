using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common;
using RealEstate.Application.Common.Exceptions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Features.Categories;

public interface ICategoryService
{
    Task<IReadOnlyList<PublicCategoryDto>> GetPublicTreeAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PublicCategoryDto>> GetHomeAsync(CancellationToken cancellationToken = default);
    Task<PublicCategoryDto?> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<CategoryDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<CategoryDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<CategoryDto> CreateAsync(SaveCategoryRequest request, CancellationToken cancellationToken = default);
    Task<CategoryDto> UpdateAsync(int id, SaveCategoryRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public class CategoryService(IApplicationDbContext db) : ICategoryService
{
    // ---- Public -------------------------------------------------------------

    public async Task<IReadOnlyList<PublicCategoryDto>> GetPublicTreeAsync(CancellationToken cancellationToken = default)
    {
        var (categories, counts) = await LoadActiveWithCountsAsync(cancellationToken);
        return categories
            .Where(c => c.ParentId is null)
            .Select(c => ToPublicNode(c, categories, counts))
            .ToList();
    }

    /// <summary>
    /// Flat list for the home page: active categories flagged ShowOnHome (a sub-category only while
    /// its parent is active), in tree order. Each node's count includes its sub-categories.
    /// </summary>
    public async Task<IReadOnlyList<PublicCategoryDto>> GetHomeAsync(CancellationToken cancellationToken = default)
    {
        var (categories, counts) = await LoadActiveWithCountsAsync(cancellationToken);
        var result = new List<PublicCategoryDto>();

        foreach (var parent in categories.Where(c => c.ParentId is null))
        {
            var node = ToPublicNode(parent, categories, counts);
            if (parent.ShowOnHome) result.Add(node with { Children = [] });

            var shownChildIds = categories.Where(c => c.ParentId == parent.Id && c.ShowOnHome).Select(c => c.Id).ToHashSet();
            result.AddRange(node.Children.Where(c => shownChildIds.Contains(c.Id)));
        }
        return result;
    }

    public async Task<PublicCategoryDto?> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var (categories, counts) = await LoadActiveWithCountsAsync(cancellationToken);
        var category = categories.FirstOrDefault(c => c.Slug == slug);

        // A sub-category whose parent is inactive is hidden as well.
        if (category is null || (category.ParentId is int parentId && categories.All(c => c.Id != parentId)))
            return null;

        return ToPublicNode(category, categories, counts);
    }

    private async Task<(List<Category> Categories, Dictionary<int, int> Counts)> LoadActiveWithCountsAsync(
        CancellationToken cancellationToken)
    {
        var categories = await db.Categories.AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder).ThenBy(c => c.Name)
            .ToListAsync(cancellationToken);

        var counts = await db.Properties
            .Where(PropertyVisibility.IsPubliclyListed)
            .GroupBy(p => p.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Count, cancellationToken);

        return (categories, counts);
    }

    private static PublicCategoryDto ToPublicNode(Category category, List<Category> all, Dictionary<int, int> counts)
    {
        var children = all
            .Where(c => c.ParentId == category.Id)
            .Select(c => ToPublicNode(c, all, counts))
            .ToList();

        var count = counts.GetValueOrDefault(category.Id) + children.Sum(c => c.PropertyCount);
        return new PublicCategoryDto(category.Id, category.Name, category.Slug, category.Description,
            category.ImageUrl, count, children);
    }

    // ---- Admin --------------------------------------------------------------

    /// <summary>All categories, each parent followed by its sub-categories.</summary>
    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var all = await ProjectToDto(db.Categories).ToListAsync(cancellationToken);

        var ordered = new List<CategoryDto>(all.Count);
        foreach (var parent in all.Where(c => c.ParentId is null).OrderBy(c => c.DisplayOrder).ThenBy(c => c.Name))
        {
            ordered.Add(parent);
            ordered.AddRange(all.Where(c => c.ParentId == parent.Id).OrderBy(c => c.DisplayOrder).ThenBy(c => c.Name));
        }
        return ordered;
    }

    public async Task<CategoryDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectToDto(db.Categories.Where(c => c.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<CategoryDto> CreateAsync(SaveCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = new Category();
        await ApplyAsync(category, request, cancellationToken);
        db.Categories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(category.Id, cancellationToken))!;
    }

    public async Task<CategoryDto> UpdateAsync(int id, SaveCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Category {id} was not found.");

        await ApplyAsync(category, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(id, cancellationToken))!;
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Category {id} was not found.");

        if (await db.Categories.AnyAsync(c => c.ParentId == id, cancellationToken))
            throw new ConflictException("This category has sub-categories. Move or delete them first.");

        // Soft-deleted properties still reference the category, so include them.
        var propertyCount = await db.Properties.IgnoreQueryFilters().CountAsync(p => p.CategoryId == id, cancellationToken);
        if (propertyCount > 0)
            throw new ConflictException(
                $"This category is used by {TextHelper.PropertyCount(propertyCount)} (including deleted ones). Deactivate it instead.");

        db.Categories.Remove(category);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ApplyAsync(Category category, SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var slug = SlugHelper.FromInput(request.Slug, request.Name);
        if (await db.Categories.AnyAsync(c => c.Slug == slug && c.Id != category.Id, cancellationToken))
            throw new ConflictException($"Another category already uses the slug '{slug}'.");

        if (request.ParentId is int parentId)
        {
            if (parentId == category.Id)
                throw new ArgumentException("A category cannot be its own parent.");

            var parent = await db.Categories.AsNoTracking().FirstOrDefaultAsync(c => c.Id == parentId, cancellationToken)
                ?? throw new ArgumentException($"Parent category {parentId} was not found.");
            if (parent.ParentId is not null)
                throw new ArgumentException("Only one level of nesting is allowed: the parent must be a top-level category.");

            if (category.Id != 0 && await db.Categories.AnyAsync(c => c.ParentId == category.Id, cancellationToken))
                throw new ArgumentException("This category has sub-categories, so it must stay top-level.");
        }

        category.Name = request.Name.Trim();
        category.Slug = slug;
        category.Description = TextHelper.NullIfBlank(request.Description);
        category.ImageUrl = TextHelper.NullIfBlank(request.ImageUrl);
        category.DisplayOrder = request.DisplayOrder;
        category.IsActive = request.IsActive;
        category.ShowOnHome = request.ShowOnHome;
        category.ParentId = request.ParentId;
    }

    private static IQueryable<CategoryDto> ProjectToDto(IQueryable<Category> query) =>
        query.AsNoTracking().Select(c => new CategoryDto(
            c.Id, c.Name, c.Slug, c.Description, c.ImageUrl, c.DisplayOrder, c.IsActive, c.ShowOnHome,
            c.ParentId, c.Parent != null ? c.Parent.Name : null,
            c.Children.Count, c.Properties.Count, c.CreatedAt, c.UpdatedAt));
}

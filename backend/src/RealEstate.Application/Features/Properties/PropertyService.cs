using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common;
using RealEstate.Application.Common.Exceptions;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Properties;

public interface IPropertyService
{
    // Public
    Task<IReadOnlyList<PropertyCardDto>> GetFeaturedAsync(int take, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyCardDto>> GetLatestAsync(int take, CancellationToken cancellationToken = default);
    Task<PagedResult<PropertyCardDto>> SearchAsync(PropertySearchQuery query, CancellationToken cancellationToken = default);

    /// <summary>Published property by URL slug (sold ones included), or null. Counts a page view.</summary>
    Task<PropertyDetailDto?> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default);

    // Admin
    Task<PagedResult<AdminPropertyListItemDto>> GetAdminListAsync(AdminPropertyQuery query, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyOptionDto>> GetOptionsAsync(CancellationToken cancellationToken = default);
    Task<AdminPropertyDto?> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminPropertyDto> CreateAsync(SavePropertyRequest request, CancellationToken cancellationToken = default);
    Task<AdminPropertyDto> UpdateAsync(int id, SavePropertyRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);

    Task SetFeaturedAsync(int id, bool isFeatured, CancellationToken cancellationToken = default);
    Task ReorderFeaturedAsync(IReadOnlyList<int> propertyIds, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<PropertyImageDto>> AddImagesAsync(int id, IReadOnlyList<FileUpload> files, PropertyImageType imageType, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyImageDto>> UpdateImageAsync(int id, int imageId, UpdatePropertyImageRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyImageDto>> SetCoverImageAsync(int id, int imageId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyImageDto>> ReorderImagesAsync(int id, IReadOnlyList<int> imageIds, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PropertyImageDto>> DeleteImageAsync(int id, int imageId, CancellationToken cancellationToken = default);
}

public class PropertyService(IApplicationDbContext db, IFileStorageService fileStorage) : IPropertyService
{
    private const int MaxImagesPerProperty = 50;
    private const string CodePrefix = "RE";

    /// <summary>Card projection. The image is the cover, else the first gallery image.</summary>
    private static readonly Expression<Func<Property, PropertyCardDto>> ToCard = p => new PropertyCardDto(
        p.Id, p.PropertyCode, p.Slug, p.Title, p.Price, p.IsNegotiable, p.Status,
        p.Category.Name, p.Category.Slug, p.City.Name, p.Locality.Name,
        p.Bhk, p.Bathrooms, p.CarpetArea, p.BuiltUpArea, p.PlotArea, p.AreaUnit,
        p.Images
            .Where(i => i.ImageType == PropertyImageType.Gallery)
            .OrderByDescending(i => i.IsCover).ThenBy(i => i.DisplayOrder).ThenBy(i => i.Id)
            .Select(i => i.Url)
            .FirstOrDefault(),
        p.IsFeatured, p.CreatedAt);

    // =========================================================================
    // Public
    // =========================================================================

    public async Task<IReadOnlyList<PropertyCardDto>> GetFeaturedAsync(int take, CancellationToken cancellationToken = default)
    {
        if (take <= 0) return [];
        return await db.Properties.AsNoTracking()
            .Where(PropertyVisibility.IsPubliclyListed)
            .Where(p => p.IsFeatured)
            .OrderBy(p => p.FeaturedOrder == null).ThenBy(p => p.FeaturedOrder).ThenByDescending(p => p.CreatedAt)
            .Take(take)
            .Select(ToCard)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyCardDto>> GetLatestAsync(int take, CancellationToken cancellationToken = default)
    {
        if (take <= 0) return [];
        return await db.Properties.AsNoTracking()
            .Where(PropertyVisibility.IsPubliclyListed)
            .OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id)
            .Take(take)
            .Select(ToCard)
            .ToListAsync(cancellationToken);
    }

    public async Task<PagedResult<PropertyCardDto>> SearchAsync(PropertySearchQuery query, CancellationToken cancellationToken = default)
    {
        var properties = db.Properties.AsNoTracking().Where(p => p.IsPublished);

        // Sold properties are hidden from the default listing (business rule).
        properties = query.Status is PropertyStatus status
            ? properties.Where(p => p.Status == status)
            : properties.Where(p => p.Status != PropertyStatus.Sold);

        if (TextHelper.NullIfBlank(query.Category) is string category)
            properties = properties.Where(p => p.Category.Slug == category ||
                                               (p.Category.Parent != null && p.Category.Parent.Slug == category));
        if (TextHelper.NullIfBlank(query.City) is string city)
            properties = properties.Where(p => p.City.Slug == city);
        if (TextHelper.NullIfBlank(query.Locality) is string locality)
            properties = properties.Where(p => p.Locality.Slug == locality);
        if (query.MinPrice is decimal minPrice) properties = properties.Where(p => p.Price >= minPrice);
        if (query.MaxPrice is decimal maxPrice) properties = properties.Where(p => p.Price <= maxPrice);
        if (query.Bhk is int bhk) properties = bhk >= 5 ? properties.Where(p => p.Bhk >= 5) : properties.Where(p => p.Bhk == bhk);
        if (TextHelper.NullIfBlank(query.Q) is string q)
            properties = properties.Where(p => p.Title.Contains(q) || p.PropertyCode == q ||
                                               p.Locality.Name.Contains(q) || p.City.Name.Contains(q));

        var ordered = query.Sort switch
        {
            "price-asc" => properties.OrderBy(p => p.Price).ThenByDescending(p => p.Id),
            "price-desc" => properties.OrderByDescending(p => p.Price).ThenByDescending(p => p.Id),
            _ => properties.OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id)
        };

        return await ordered.Select(ToCard).ToPagedResultAsync(query, cancellationToken);
    }

    private const int SimilarCount = 4;

    public async Task<PropertyDetailDto?> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        if (TextHelper.NullIfBlank(slug) is not string key) return null;

        var p = await db.Properties.AsNoTracking()
            .Where(x => x.IsPublished && x.Slug == key)
            .Select(x => new
            {
                Property = x,
                Category = new NamedLinkDto(x.Category.Name, x.Category.Slug),
                Parent = x.Category.Parent == null ? null : new NamedLinkDto(x.Category.Parent.Name, x.Category.Parent.Slug),
                x.Category.ParentId,
                StateName = x.City.State.Name,
                City = new NamedLinkDto(x.City.Name, x.City.Slug),
                Locality = new NamedLinkDto(x.Locality.Name, x.Locality.Slug),
                x.Locality.Pincode
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (p is null) return null;
        var property = p.Property;

        // Gallery first with the cover leading, then floor plans.
        var images = (await db.PropertyImages.AsNoTracking().Where(i => i.PropertyId == property.Id).ToListAsync(cancellationToken))
            .OrderBy(i => i.ImageType).ThenByDescending(i => i.IsCover).ThenBy(i => i.DisplayOrder).ThenBy(i => i.Id)
            .Select(i => new PropertyImageDto(i.Id, i.Url, i.Caption, i.ImageType, i.IsCover, i.DisplayOrder))
            .ToList();

        var amenities = await db.PropertyAmenities.AsNoTracking()
            .Where(pa => pa.PropertyId == property.Id && pa.Amenity.IsActive)
            .OrderBy(pa => pa.Amenity.DisplayOrder).ThenBy(pa => pa.Amenity.Name)
            .Select(pa => new PropertyAmenityDto(pa.Amenity.Id, pa.Amenity.Name, pa.Amenity.Icon))
            .ToListAsync(cancellationToken);

        // Similar: same type (or a sibling type) and/or same city; best matches first.
        var categoryId = property.CategoryId;
        var parentId = p.ParentId;
        var cityId = property.CityId;
        var similar = await db.Properties.AsNoTracking()
            .Where(PropertyVisibility.IsPubliclyListed)
            .Where(x => x.Id != property.Id)
            .Where(x => x.CategoryId == categoryId || x.CityId == cityId ||
                        (parentId != null && (x.Category.ParentId == parentId || x.CategoryId == parentId)))
            .OrderByDescending(x => (x.CategoryId == categoryId ? 2 : 0) + (x.CityId == cityId ? 1 : 0))
            .ThenByDescending(x => x.CreatedAt)
            .Take(SimilarCount)
            .Select(ToCard)
            .ToListAsync(cancellationToken);

        // Count the view without loading / tracking the entity (and without touching UpdatedAt).
        await db.Properties.Where(x => x.Id == property.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.ViewCount, x => x.ViewCount + 1), cancellationToken);

        return new PropertyDetailDto(
            property.Id, property.PropertyCode, property.Slug, property.Title, property.Description,
            property.Price, property.IsNegotiable, property.Status,
            p.Category, p.Parent, p.StateName, p.City, p.Locality, p.Pincode,
            property.Address, property.Latitude, property.Longitude,
            property.Bhk, property.Bathrooms, property.Balconies, property.FloorNumber, property.TotalFloors,
            property.CarpetArea, property.BuiltUpArea, property.PlotArea, property.AreaUnit,
            property.Furnishing, property.CoveredParking, property.OpenParking, property.Facing,
            property.ReraNumber, property.OwnershipType, property.ApprovalDetails,
            property.IsFeatured, property.MetaTitle, property.MetaDescription,
            amenities, images, similar,
            property.CreatedAt, property.UpdatedAt);
    }

    // =========================================================================
    // Admin: properties
    // =========================================================================

    public async Task<PagedResult<AdminPropertyListItemDto>> GetAdminListAsync(AdminPropertyQuery query, CancellationToken cancellationToken = default)
    {
        var properties = db.Properties.AsNoTracking();
        if (TextHelper.NullIfBlank(query.Search) is string search)
            properties = properties.Where(p => p.PropertyCode.Contains(search) || p.Title.Contains(search));
        if (query.Status is PropertyStatus status) properties = properties.Where(p => p.Status == status);
        if (query.CategoryId is int categoryId)
            properties = properties.Where(p => p.CategoryId == categoryId || p.Category.ParentId == categoryId);
        if (query.CityId is int cityId) properties = properties.Where(p => p.CityId == cityId);
        if (query.IsFeatured is bool isFeatured) properties = properties.Where(p => p.IsFeatured == isFeatured);
        if (query.IsPublished is bool isPublished) properties = properties.Where(p => p.IsPublished == isPublished);

        var sortBy = query.SortBy?.ToLowerInvariant();
        var ordered = (sortBy, query.SortDescending) switch
        {
            ("price", false) => properties.OrderBy(p => p.Price),
            ("price", true) => properties.OrderByDescending(p => p.Price),
            ("title", false) => properties.OrderBy(p => p.Title),
            ("title", true) => properties.OrderByDescending(p => p.Title),
            ("featuredorder", _) => properties.OrderBy(p => p.FeaturedOrder == null).ThenBy(p => p.FeaturedOrder),
            // Newest first unless ascending createdAt is asked for explicitly.
            ("createdat", false) => properties.OrderBy(p => p.CreatedAt),
            _ => properties.OrderByDescending(p => p.CreatedAt)
        };

        return await ordered.ThenByDescending(p => p.Id)
            .Select(p => new AdminPropertyListItemDto(
                p.Id, p.PropertyCode, p.Title, p.Slug, p.Category.Name, p.City.Name, p.Locality.Name,
                p.Price, p.Status, p.IsPublished, p.IsFeatured, p.FeaturedOrder,
                p.Images
                    .Where(i => i.ImageType == PropertyImageType.Gallery)
                    .OrderByDescending(i => i.IsCover).ThenBy(i => i.DisplayOrder).ThenBy(i => i.Id)
                    .Select(i => i.Url)
                    .FirstOrDefault(),
                p.Images.Count, p.ViewCount, p.CreatedAt, p.UpdatedAt))
            .ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyOptionDto>> GetOptionsAsync(CancellationToken cancellationToken = default) =>
        await db.Properties.AsNoTracking()
            .OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id)
            .Select(p => new PropertyOptionDto(p.Id, p.PropertyCode, p.Title, p.Locality.Name, p.City.Name, p.Status, p.IsPublished))
            .ToListAsync(cancellationToken);

    public async Task<AdminPropertyDto?> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var p = await db.Properties.AsNoTracking()
            .Include(x => x.City)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (p is null) return null;

        // Separate queries rather than two collection Includes (which would multiply rows).
        var images = await db.PropertyImages.AsNoTracking().Where(i => i.PropertyId == id).ToListAsync(cancellationToken);
        var amenityIds = await db.PropertyAmenities.AsNoTracking()
            .Where(pa => pa.PropertyId == id).Select(pa => pa.AmenityId).OrderBy(a => a)
            .ToListAsync(cancellationToken);

        return new AdminPropertyDto(
            p.Id, p.PropertyCode, p.Title, p.Description, p.CategoryId, p.Price, p.IsNegotiable,
            p.City.StateId, p.CityId, p.LocalityId, p.Address, p.Latitude, p.Longitude,
            p.Bhk, p.Bathrooms, p.Balconies, p.FloorNumber, p.TotalFloors,
            p.CarpetArea, p.BuiltUpArea, p.PlotArea, p.AreaUnit,
            p.Furnishing, p.CoveredParking, p.OpenParking, p.Facing,
            p.ReraNumber, p.OwnershipType, p.ApprovalDetails,
            p.Status, p.IsPublished, p.IsFeatured, p.FeaturedOrder, p.ViewCount,
            p.Slug, p.MetaTitle, p.MetaDescription,
            amenityIds,
            ToImageDtos(images),
            p.CreatedAt, p.UpdatedAt);
    }

    public async Task<AdminPropertyDto> CreateAsync(SavePropertyRequest request, CancellationToken cancellationToken = default)
    {
        var property = new Property();
        await ApplyAsync(property, request, cancellationToken);
        db.Properties.Add(property);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetAsync(property.Id, cancellationToken))!;
    }

    public async Task<AdminPropertyDto> UpdateAsync(int id, SavePropertyRequest request, CancellationToken cancellationToken = default)
    {
        var property = await db.Properties
            .Include(p => p.PropertyAmenities)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Property {id} was not found.");

        await ApplyAsync(property, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetAsync(id, cancellationToken))!;
    }

    /// <summary>Soft delete: the property is hidden everywhere but its enquiries keep their history.</summary>
    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var property = await db.Properties.FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Property {id} was not found.");

        db.Properties.Remove(property);
        await db.SaveChangesAsync(cancellationToken);
    }

    // =========================================================================
    // Admin: featured
    // =========================================================================

    public async Task SetFeaturedAsync(int id, bool isFeatured, CancellationToken cancellationToken = default)
    {
        var property = await db.Properties.FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Property {id} was not found.");
        if (property.IsFeatured == isFeatured) return;

        property.IsFeatured = isFeatured;
        property.FeaturedOrder = isFeatured ? await NextFeaturedOrderAsync(cancellationToken) : null;
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task ReorderFeaturedAsync(IReadOnlyList<int> propertyIds, CancellationToken cancellationToken = default)
    {
        if (propertyIds.Distinct().Count() != propertyIds.Count)
            throw new ArgumentException("Each property can appear only once.");

        var featured = await db.Properties.Where(p => p.IsFeatured).ToListAsync(cancellationToken);
        var byId = featured.ToDictionary(p => p.Id);
        var unknown = propertyIds.Where(id => !byId.ContainsKey(id)).ToList();
        if (unknown.Count > 0)
            throw new ArgumentException($"Not featured: property {string.Join(", ", unknown)}.");

        // Listed ids first, in order; any featured property left out keeps its relative position after them.
        var order = propertyIds.Select(id => byId[id])
            .Concat(featured.Where(p => !propertyIds.Contains(p.Id))
                .OrderBy(p => p.FeaturedOrder == null).ThenBy(p => p.FeaturedOrder).ThenByDescending(p => p.CreatedAt));

        var position = 1;
        foreach (var property in order) property.FeaturedOrder = position++;
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task<int> NextFeaturedOrderAsync(CancellationToken cancellationToken) =>
        (await db.Properties.Where(p => p.IsFeatured).MaxAsync(p => p.FeaturedOrder, cancellationToken) ?? 0) + 1;

    // =========================================================================
    // Admin: images
    // =========================================================================

    public async Task<IReadOnlyList<PropertyImageDto>> AddImagesAsync(
        int id, IReadOnlyList<FileUpload> files, PropertyImageType imageType, CancellationToken cancellationToken = default)
    {
        if (files.Count == 0) throw new ArgumentException("Choose at least one image.");
        await EnsurePropertyExistsAsync(id, cancellationToken);

        var images = await db.PropertyImages.Where(i => i.PropertyId == id).ToListAsync(cancellationToken);
        if (images.Count + files.Count > MaxImagesPerProperty)
            throw new ArgumentException($"A property can have at most {MaxImagesPerProperty} images ({images.Count} uploaded already).");

        var needsCover = imageType == PropertyImageType.Gallery && !images.Any(i => i.IsCover);
        var nextOrder = images.Count == 0 ? 1 : images.Max(i => i.DisplayOrder) + 1;
        var savedUrls = new List<string>();

        try
        {
            foreach (var file in files)
            {
                var url = await fileStorage.SaveAsync(file.Content, file.FileName, $"properties/{id}", cancellationToken);
                savedUrls.Add(url);
                db.PropertyImages.Add(new PropertyImage
                {
                    PropertyId = id,
                    Url = url,
                    ImageType = imageType,
                    IsCover = needsCover && savedUrls.Count == 1,
                    DisplayOrder = nextOrder++
                });
            }
            await db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            // Don't leave orphaned files behind when a file is rejected or the save fails.
            foreach (var url in savedUrls) await fileStorage.DeleteAsync(url, CancellationToken.None);
            throw;
        }

        return await LoadImagesAsync(id, cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyImageDto>> UpdateImageAsync(
        int id, int imageId, UpdatePropertyImageRequest request, CancellationToken cancellationToken = default)
    {
        var image = await FindImageAsync(id, imageId, cancellationToken);
        if (image.IsCover && request.ImageType != PropertyImageType.Gallery)
            throw new ArgumentException("The cover image must be a gallery image. Choose another cover first.");

        image.Caption = TextHelper.NullIfBlank(request.Caption);
        image.ImageType = request.ImageType;
        await db.SaveChangesAsync(cancellationToken);
        return await LoadImagesAsync(id, cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyImageDto>> SetCoverImageAsync(int id, int imageId, CancellationToken cancellationToken = default)
    {
        var image = await FindImageAsync(id, imageId, cancellationToken);
        if (image.ImageType != PropertyImageType.Gallery)
            throw new ArgumentException("Only a gallery image can be the cover image.");
        if (image.IsCover) return await LoadImagesAsync(id, cancellationToken);

        // Two saves: the filtered unique index allows only one cover per property at any moment.
        var current = await db.PropertyImages.Where(i => i.PropertyId == id && i.IsCover).ToListAsync(cancellationToken);
        if (current.Count > 0)
        {
            current.ForEach(i => i.IsCover = false);
            await db.SaveChangesAsync(cancellationToken);
        }

        image.IsCover = true;
        await db.SaveChangesAsync(cancellationToken);
        return await LoadImagesAsync(id, cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyImageDto>> ReorderImagesAsync(
        int id, IReadOnlyList<int> imageIds, CancellationToken cancellationToken = default)
    {
        await EnsurePropertyExistsAsync(id, cancellationToken);
        var images = await db.PropertyImages.Where(i => i.PropertyId == id).ToListAsync(cancellationToken);

        if (imageIds.Count != images.Count || imageIds.Distinct().Count() != images.Count ||
            imageIds.Any(imageId => images.All(i => i.Id != imageId)))
            throw new ArgumentException("Send every image of the property exactly once.");

        var byId = images.ToDictionary(i => i.Id);
        for (var index = 0; index < imageIds.Count; index++)
            byId[imageIds[index]].DisplayOrder = index + 1;

        await db.SaveChangesAsync(cancellationToken);
        return await LoadImagesAsync(id, cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyImageDto>> DeleteImageAsync(int id, int imageId, CancellationToken cancellationToken = default)
    {
        var image = await FindImageAsync(id, imageId, cancellationToken);
        var wasCover = image.IsCover;

        db.PropertyImages.Remove(image);
        await db.SaveChangesAsync(cancellationToken);
        await fileStorage.DeleteAsync(image.Url, cancellationToken);

        if (wasCover)
        {
            var next = await db.PropertyImages
                .Where(i => i.PropertyId == id && i.ImageType == PropertyImageType.Gallery)
                .OrderBy(i => i.DisplayOrder).ThenBy(i => i.Id)
                .FirstOrDefaultAsync(cancellationToken);
            if (next is not null)
            {
                next.IsCover = true;
                await db.SaveChangesAsync(cancellationToken);
            }
        }

        return await LoadImagesAsync(id, cancellationToken);
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private async Task ApplyAsync(Property property, SavePropertyRequest request, CancellationToken cancellationToken)
    {
        if (!await db.Categories.AnyAsync(c => c.Id == request.CategoryId, cancellationToken))
            throw new ArgumentException($"Category {request.CategoryId} was not found.");

        var locality = await db.Localities.AsNoTracking()
            .Where(l => l.Id == request.LocalityId)
            .Select(l => new { l.CityId, l.Name, CityName = l.City.Name })
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new ArgumentException($"Locality {request.LocalityId} was not found.");
        if (locality.CityId != request.CityId)
            throw new ArgumentException("The locality does not belong to the selected city.");

        var amenityIds = request.AmenityIds.Distinct().ToList();
        if (amenityIds.Count > 0 &&
            await db.Amenities.CountAsync(a => amenityIds.Contains(a.Id), cancellationToken) != amenityIds.Count)
            throw new ArgumentException("One or more amenities were not found.");

        // Property code: explicit, kept, or generated. Soft-deleted rows still hold their codes and slugs.
        var code = TextHelper.NullIfBlank(request.PropertyCode)?.ToUpperInvariant()
                   ?? (property.Id == 0 ? await GenerateCodeAsync(cancellationToken) : property.PropertyCode);
        if (await db.Properties.IgnoreQueryFilters().AnyAsync(p => p.PropertyCode == code && p.Id != property.Id, cancellationToken))
            throw new ConflictException($"Another property already uses the code '{code}'.");

        var title = request.Title.Trim();
        var slug = TextHelper.NullIfBlank(request.Slug) is string requestedSlug
            ? SlugHelper.FromInput(requestedSlug, title)
            : string.IsNullOrEmpty(property.Slug) ? BuildSlug(title, locality.Name, locality.CityName, code) : property.Slug;
        if (await db.Properties.IgnoreQueryFilters().AnyAsync(p => p.Slug == slug && p.Id != property.Id, cancellationToken))
            throw new ConflictException($"Another property already uses the URL slug '{slug}'.");

        if (request.IsFeatured && !property.IsFeatured)
            property.FeaturedOrder = await NextFeaturedOrderAsync(cancellationToken);
        else if (!request.IsFeatured)
            property.FeaturedOrder = null;

        property.PropertyCode = code;
        property.Title = title;
        property.Description = TextHelper.NullIfBlank(request.Description);
        property.CategoryId = request.CategoryId;
        property.Price = request.Price;
        property.IsNegotiable = request.IsNegotiable;
        property.CityId = request.CityId;
        property.LocalityId = request.LocalityId;
        property.Address = TextHelper.NullIfBlank(request.Address);
        property.Latitude = request.Latitude;
        property.Longitude = request.Longitude;
        property.Bhk = request.Bhk;
        property.Bathrooms = request.Bathrooms;
        property.Balconies = request.Balconies;
        property.FloorNumber = request.FloorNumber;
        property.TotalFloors = request.TotalFloors;
        property.CarpetArea = request.CarpetArea;
        property.BuiltUpArea = request.BuiltUpArea;
        property.PlotArea = request.PlotArea;
        property.AreaUnit = request.AreaUnit;
        property.Furnishing = request.Furnishing;
        property.CoveredParking = request.CoveredParking;
        property.OpenParking = request.OpenParking;
        property.Facing = request.Facing;
        property.ReraNumber = TextHelper.NullIfBlank(request.ReraNumber);
        property.OwnershipType = request.OwnershipType;
        property.ApprovalDetails = TextHelper.NullIfBlank(request.ApprovalDetails);
        property.Status = request.Status;
        property.IsPublished = request.IsPublished;
        property.IsFeatured = request.IsFeatured;
        property.Slug = slug;
        property.MetaTitle = TextHelper.NullIfBlank(request.MetaTitle);
        property.MetaDescription = TextHelper.NullIfBlank(request.MetaDescription);

        // Sync amenities: drop the unticked ones, add the new ones.
        foreach (var link in property.PropertyAmenities.Where(pa => !amenityIds.Contains(pa.AmenityId)).ToList())
            property.PropertyAmenities.Remove(link);
        foreach (var amenityId in amenityIds.Where(a => property.PropertyAmenities.All(pa => pa.AmenityId != a)))
            property.PropertyAmenities.Add(new PropertyAmenity { AmenityId = amenityId });
    }

    /// <summary>Next free code of the form RE1001, RE1002, … (deleted properties keep theirs).</summary>
    private async Task<string> GenerateCodeAsync(CancellationToken cancellationToken)
    {
        var next = (await db.Properties.IgnoreQueryFilters().MaxAsync(p => (int?)p.Id, cancellationToken) ?? 0) + 1001;
        while (await db.Properties.IgnoreQueryFilters().AnyAsync(p => p.PropertyCode == CodePrefix + next, cancellationToken))
            next++;
        return CodePrefix + next;
    }

    /// <summary>e.g. "3-bhk-apartment-baner-pune-re1001": readable, and unique thanks to the code.</summary>
    private static string BuildSlug(string title, string locality, string city, string code)
    {
        var suffix = SlugHelper.Generate(code);
        var head = SlugHelper.Generate($"{title} {locality} {city}");
        var maxHead = SlugHelper.MaxLength - suffix.Length - 1;
        if (head.Length > maxHead) head = head[..maxHead].TrimEnd('-');

        if (suffix.Length == 0) return SlugHelper.FromInput(null, head);
        return head.Length == 0 ? suffix : $"{head}-{suffix}";
    }

    private async Task EnsurePropertyExistsAsync(int id, CancellationToken cancellationToken)
    {
        if (!await db.Properties.AnyAsync(p => p.Id == id, cancellationToken))
            throw new KeyNotFoundException($"Property {id} was not found.");
    }

    private async Task<PropertyImage> FindImageAsync(int id, int imageId, CancellationToken cancellationToken) =>
        await db.PropertyImages.FirstOrDefaultAsync(i => i.Id == imageId && i.PropertyId == id, cancellationToken)
        ?? throw new KeyNotFoundException($"Image {imageId} of property {id} was not found.");

    private async Task<IReadOnlyList<PropertyImageDto>> LoadImagesAsync(int id, CancellationToken cancellationToken) =>
        ToImageDtos(await db.PropertyImages.AsNoTracking().Where(i => i.PropertyId == id).ToListAsync(cancellationToken));

    private static IReadOnlyList<PropertyImageDto> ToImageDtos(IEnumerable<PropertyImage> images) =>
        images
            .OrderBy(i => i.ImageType).ThenBy(i => i.DisplayOrder).ThenBy(i => i.Id)
            .Select(i => new PropertyImageDto(i.Id, i.Url, i.Caption, i.ImageType, i.IsCover, i.DisplayOrder))
            .ToList();
}

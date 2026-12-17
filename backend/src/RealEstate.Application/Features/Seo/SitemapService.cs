using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Application.Features.Seo;

/// <summary>
/// One listed property with the slugs of its type and location. A slug is null when that
/// category / city / locality is inactive (its listing page would be a 404).
/// </summary>
public record SitemapPropertyDto(
    string Slug,
    DateTime LastModified,
    string? CategorySlug,
    string? ParentCategorySlug,
    string? CitySlug,
    string? LocalitySlug);

/// <summary>Data for sitemap.xml: the website builds property, category and location URLs from it.</summary>
public record SitemapDto(IReadOnlyList<SitemapPropertyDto> Properties);

public interface ISitemapService
{
    Task<SitemapDto> GetAsync(CancellationToken cancellationToken = default);
}

public class SitemapService(IApplicationDbContext db) : ISitemapService
{
    /// <summary>A sitemap file holds at most 50,000 URLs; property pages stay well below that.</summary>
    private const int MaxProperties = 20_000;

    public async Task<SitemapDto> GetAsync(CancellationToken cancellationToken = default)
    {
        var properties = await db.Properties.AsNoTracking()
            .Where(PropertyVisibility.IsPubliclyListed)
            .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
            .Take(MaxProperties)
            .Select(p => new SitemapPropertyDto(
                p.Slug,
                p.UpdatedAt ?? p.CreatedAt,
                p.Category.IsActive ? p.Category.Slug : null,
                p.Category.IsActive && p.Category.Parent != null && p.Category.Parent.IsActive ? p.Category.Parent.Slug : null,
                p.City.IsActive && p.City.State.IsActive ? p.City.Slug : null,
                p.City.IsActive && p.City.State.IsActive && p.Locality.IsActive ? p.Locality.Slug : null))
            .ToListAsync(cancellationToken);

        return new SitemapDto(properties);
    }
}

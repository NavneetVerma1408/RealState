using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Features.BudgetRanges;
using RealEstate.Application.Features.Categories;
using RealEstate.Application.Features.Locations;
using RealEstate.Application.Features.Properties;
using RealEstate.Application.Features.Settings;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Home;

/// <summary>Live figures for the hero banner. Listed = published and not sold.</summary>
public record HomeStatsDto(int ListedProperties, int SoldProperties, int Cities, int Localities);

/// <summary>Everything the home page renders, in one response (one round trip during SSR).</summary>
public record HomePageDto(
    IReadOnlyDictionary<string, string> Settings,
    HomeStatsDto Stats,
    IReadOnlyList<PublicCategoryDto> Categories,
    IReadOnlyList<PublicCategoryDto> SearchCategories,
    IReadOnlyList<CityOptionDto> SearchCities,
    IReadOnlyList<BudgetRangeOptionDto> BudgetRanges,
    IReadOnlyList<PropertyCardDto> Featured,
    IReadOnlyList<PropertyCardDto> Latest,
    PopularLocationsDto PopularLocations);

/// <summary>Filter options for the property listing pages.</summary>
public record SearchOptionsDto(
    IReadOnlyList<PublicCategoryDto> Categories,
    IReadOnlyList<CityOptionDto> Cities,
    IReadOnlyList<BudgetRangeOptionDto> BudgetRanges);

public interface IHomeService
{
    Task<HomePageDto> GetAsync(CancellationToken cancellationToken = default);
    Task<SearchOptionsDto> GetSearchOptionsAsync(CancellationToken cancellationToken = default);
    /// <summary>Live figures (listed, sold, cities, localities) for the home and About Us pages.</summary>
    Task<HomeStatsDto> GetStatsAsync(CancellationToken cancellationToken = default);
}

public class HomeService(
    IApplicationDbContext db,
    ISiteSettingService settingService,
    ICategoryService categoryService,
    ILocationService locationService,
    IBudgetRangeService budgetRangeService,
    IPropertyService propertyService) : IHomeService
{
    private const int DefaultFeaturedCount = 6;
    private const int DefaultLatestCount = 8;

    public async Task<HomePageDto> GetAsync(CancellationToken cancellationToken = default)
    {
        // Sequential on purpose: a DbContext runs one query at a time.
        var settings = await settingService.GetPublicAsync(cancellationToken);
        var featuredCount = ReadCount(settings, SiteSettingKeys.FeaturedCount, DefaultFeaturedCount);
        var latestCount = ReadCount(settings, SiteSettingKeys.LatestCount, DefaultLatestCount);

        return new HomePageDto(
            settings,
            await GetStatsAsync(cancellationToken),
            await categoryService.GetHomeAsync(cancellationToken),
            await categoryService.GetPublicTreeAsync(cancellationToken),
            await locationService.GetActiveCitiesAsync(null, cancellationToken),
            await budgetRangeService.GetActiveAsync(cancellationToken),
            await propertyService.GetFeaturedAsync(featuredCount, cancellationToken),
            await propertyService.GetLatestAsync(latestCount, cancellationToken),
            await locationService.GetPopularAsync(cancellationToken));
    }

    public async Task<SearchOptionsDto> GetSearchOptionsAsync(CancellationToken cancellationToken = default) =>
        new(
            await categoryService.GetPublicTreeAsync(cancellationToken),
            await locationService.GetActiveCitiesAsync(null, cancellationToken),
            await budgetRangeService.GetActiveAsync(cancellationToken));

    public async Task<HomeStatsDto> GetStatsAsync(CancellationToken cancellationToken = default)
    {
        var listed = db.Properties.Where(PropertyVisibility.IsPubliclyListed);
        return new HomeStatsDto(
            await listed.CountAsync(cancellationToken),
            await db.Properties.CountAsync(p => p.IsPublished && p.Status == PropertyStatus.Sold, cancellationToken),
            await listed.Select(p => p.CityId).Distinct().CountAsync(cancellationToken),
            await listed.Select(p => p.LocalityId).Distinct().CountAsync(cancellationToken));
    }

    private static int ReadCount(IReadOnlyDictionary<string, string> settings, string key, int fallback) =>
        settings.TryGetValue(key, out var raw) && int.TryParse(raw, out var value) ? Math.Clamp(value, 0, 24) : fallback;
}

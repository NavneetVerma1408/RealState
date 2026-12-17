using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.BudgetRanges;
using RealEstate.Application.Features.Home;
using RealEstate.Application.Features.Properties;
using RealEstate.Application.Features.Seo;
using RealEstate.Application.Features.Settings;

namespace RealEstate.Api.Controllers;

/// <summary>Public website content: home page, settings, property search.</summary>
[ApiController]
[Route("api")]
[AllowAnonymous]
public class HomeController(
    IHomeService homeService,
    ISiteSettingService settingService,
    IBudgetRangeService budgetRangeService,
    IPropertyService propertyService,
    ISitemapService sitemapService) : ControllerBase
{
    /// <summary>Everything the home page shows: settings, stats, categories, search options, featured, latest, popular locations.</summary>
    [HttpGet("home")]
    [ProducesResponseType<HomePageDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHome(CancellationToken cancellationToken) =>
        Ok(await homeService.GetAsync(cancellationToken));

    /// <summary>Website settings as key → value (site name, contact details, social links, page content).</summary>
    [HttpGet("settings")]
    [ProducesResponseType<IReadOnlyDictionary<string, string>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSettings(CancellationToken cancellationToken) =>
        Ok(await settingService.GetPublicAsync(cancellationToken));

    /// <summary>Active budget ranges for the search form.</summary>
    [HttpGet("budget-ranges")]
    [ProducesResponseType<IReadOnlyList<BudgetRangeOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBudgetRanges(CancellationToken cancellationToken) =>
        Ok(await budgetRangeService.GetActiveAsync(cancellationToken));

    /// <summary>Public property search. Sold properties are excluded unless status=Sold.</summary>
    [HttpGet("properties")]
    [ProducesResponseType<PagedResult<PropertyCardDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Search([FromQuery] PropertySearchQuery query, CancellationToken cancellationToken) =>
        Ok(await propertyService.SearchAsync(query, cancellationToken));

    /// <summary>One published property by its URL slug (sold properties included, with similar listings).</summary>
    [HttpGet("properties/{slug}")]
    [ProducesResponseType<PropertyDetailDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProperty(string slug, CancellationToken cancellationToken)
    {
        var property = await propertyService.GetPublicBySlugAsync(slug, cancellationToken);
        return property is null ? NotFound() : Ok(property);
    }

    /// <summary>Live figures: listed and sold properties, cities and localities with listings.</summary>
    [HttpGet("stats")]
    [ProducesResponseType<HomeStatsDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStats(CancellationToken cancellationToken) =>
        Ok(await homeService.GetStatsAsync(cancellationToken));

    /// <summary>Filter options for the property listing pages: category tree, cities, budget ranges.</summary>
    [HttpGet("search-options")]
    [ProducesResponseType<SearchOptionsDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSearchOptions(CancellationToken cancellationToken) =>
        Ok(await homeService.GetSearchOptionsAsync(cancellationToken));

    /// <summary>Listed properties with their type and location slugs, for the website's sitemap.xml.</summary>
    [HttpGet("sitemap")]
    [ProducesResponseType<SitemapDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSitemap(CancellationToken cancellationToken) =>
        Ok(await sitemapService.GetAsync(cancellationToken));
}

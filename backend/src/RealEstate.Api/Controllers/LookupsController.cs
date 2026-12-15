using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Features.Amenities;
using RealEstate.Application.Features.Categories;
using RealEstate.Application.Features.Locations;

namespace RealEstate.Api.Controllers;

/// <summary>Public, read-only lookup data for the website (search dropdowns, home page, filters).</summary>
[ApiController]
[Route("api")]
[AllowAnonymous]
public class LookupsController(
    ICategoryService categoryService,
    ILocationService locationService,
    IAmenityService amenityService) : ControllerBase
{
    /// <summary>Active categories as a tree (parents with their sub-categories), with listed property counts.</summary>
    [HttpGet("categories")]
    [ProducesResponseType<IReadOnlyList<PublicCategoryDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken) =>
        Ok(await categoryService.GetPublicTreeAsync(cancellationToken));

    /// <summary>One active category by its URL slug (for /properties/{category} pages).</summary>
    [HttpGet("categories/{slug}")]
    [ProducesResponseType<PublicCategoryDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCategory(string slug, CancellationToken cancellationToken)
    {
        var category = await categoryService.GetPublicBySlugAsync(slug, cancellationToken);
        return category is null ? NotFound() : Ok(category);
    }

    [HttpGet("locations/states")]
    [ProducesResponseType<IReadOnlyList<StateOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStates(CancellationToken cancellationToken) =>
        Ok(await locationService.GetActiveStatesAsync(cancellationToken));

    /// <summary>Active cities, optionally limited to one state.</summary>
    [HttpGet("locations/cities")]
    [ProducesResponseType<IReadOnlyList<CityOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCities([FromQuery] int? stateId, CancellationToken cancellationToken) =>
        Ok(await locationService.GetActiveCitiesAsync(stateId, cancellationToken));

    /// <summary>Active localities of a city.</summary>
    [HttpGet("locations/cities/{cityId:int}/localities")]
    [ProducesResponseType<IReadOnlyList<LocalityOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLocalities(int cityId, CancellationToken cancellationToken) =>
        Ok(await locationService.GetActiveLocalitiesAsync(cityId, cancellationToken));

    /// <summary>Popular cities and localities for the home page, busiest first.</summary>
    [HttpGet("locations/popular")]
    [ProducesResponseType<PopularLocationsDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPopular(CancellationToken cancellationToken) =>
        Ok(await locationService.GetPopularAsync(cancellationToken));

    [HttpGet("amenities")]
    [ProducesResponseType<IReadOnlyList<AmenityOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAmenities(CancellationToken cancellationToken) =>
        Ok(await amenityService.GetActiveAsync(cancellationToken));
}

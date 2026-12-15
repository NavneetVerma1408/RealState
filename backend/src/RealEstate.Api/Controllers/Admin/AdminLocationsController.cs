using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.Locations;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>States, cities and localities.</summary>
[Route("api/admin")]
public class AdminLocationsController(ILocationService locationService) : AdminControllerBase
{
    // ---- States -------------------------------------------------------------

    [HttpGet("states")]
    [ProducesResponseType<IReadOnlyList<StateDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStates(CancellationToken cancellationToken) =>
        Ok(await locationService.GetStatesAsync(cancellationToken));

    [HttpGet("states/{id:int}")]
    [ProducesResponseType<StateDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetState(int id, CancellationToken cancellationToken)
    {
        var state = await locationService.GetStateAsync(id, cancellationToken);
        return state is null ? NotFound() : Ok(state);
    }

    [HttpPost("states")]
    [ProducesResponseType<StateDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateState(SaveStateRequest request, CancellationToken cancellationToken)
    {
        var state = await locationService.CreateStateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetState), new { id = state.Id }, state);
    }

    [HttpPut("states/{id:int}")]
    [ProducesResponseType<StateDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateState(int id, SaveStateRequest request, CancellationToken cancellationToken) =>
        Ok(await locationService.UpdateStateAsync(id, request, cancellationToken));

    /// <summary>Fails with 409 while the state has cities.</summary>
    [HttpDelete("states/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteState(int id, CancellationToken cancellationToken)
    {
        await locationService.DeleteStateAsync(id, cancellationToken);
        return NoContent();
    }

    // ---- Dropdown options (unpaged) -----------------------------------------

    /// <summary>Every city with its state, for admin dropdowns.</summary>
    [HttpGet("cities/options")]
    [ProducesResponseType<IReadOnlyList<AdminCityOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCityOptions(CancellationToken cancellationToken) =>
        Ok(await locationService.GetCityOptionsAsync(cancellationToken));

    /// <summary>Every locality of a city, for admin dropdowns.</summary>
    [HttpGet("localities/options")]
    [ProducesResponseType<IReadOnlyList<AdminLocalityOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLocalityOptions([FromQuery] int cityId, CancellationToken cancellationToken) =>
        Ok(await locationService.GetLocalityOptionsAsync(cityId, cancellationToken));

    // ---- Cities -------------------------------------------------------------

    /// <summary>Paged city list, filterable by state and name. SortBy: name (default) or createdAt.</summary>
    [HttpGet("cities")]
    [ProducesResponseType<PagedResult<CityDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCities([FromQuery] CityQuery query, CancellationToken cancellationToken) =>
        Ok(await locationService.GetCitiesAsync(query, cancellationToken));

    [HttpGet("cities/{id:int}")]
    [ProducesResponseType<CityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCity(int id, CancellationToken cancellationToken)
    {
        var city = await locationService.GetCityAsync(id, cancellationToken);
        return city is null ? NotFound() : Ok(city);
    }

    [HttpPost("cities")]
    [ProducesResponseType<CityDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateCity(SaveCityRequest request, CancellationToken cancellationToken)
    {
        var city = await locationService.CreateCityAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetCity), new { id = city.Id }, city);
    }

    [HttpPut("cities/{id:int}")]
    [ProducesResponseType<CityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateCity(int id, SaveCityRequest request, CancellationToken cancellationToken) =>
        Ok(await locationService.UpdateCityAsync(id, request, cancellationToken));

    /// <summary>Fails with 409 while the city has localities or properties.</summary>
    [HttpDelete("cities/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteCity(int id, CancellationToken cancellationToken)
    {
        await locationService.DeleteCityAsync(id, cancellationToken);
        return NoContent();
    }

    // ---- Localities ---------------------------------------------------------

    /// <summary>Paged locality list, filterable by city and name/pincode. SortBy: name (default) or createdAt.</summary>
    [HttpGet("localities")]
    [ProducesResponseType<PagedResult<LocalityDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLocalities([FromQuery] LocalityQuery query, CancellationToken cancellationToken) =>
        Ok(await locationService.GetLocalitiesAsync(query, cancellationToken));

    [HttpGet("localities/{id:int}")]
    [ProducesResponseType<LocalityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetLocality(int id, CancellationToken cancellationToken)
    {
        var locality = await locationService.GetLocalityAsync(id, cancellationToken);
        return locality is null ? NotFound() : Ok(locality);
    }

    [HttpPost("localities")]
    [ProducesResponseType<LocalityDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateLocality(SaveLocalityRequest request, CancellationToken cancellationToken)
    {
        var locality = await locationService.CreateLocalityAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetLocality), new { id = locality.Id }, locality);
    }

    /// <summary>Moving a locality to another city fails with 409 once it has properties.</summary>
    [HttpPut("localities/{id:int}")]
    [ProducesResponseType<LocalityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateLocality(int id, SaveLocalityRequest request, CancellationToken cancellationToken) =>
        Ok(await locationService.UpdateLocalityAsync(id, request, cancellationToken));

    /// <summary>Fails with 409 while any property uses the locality.</summary>
    [HttpDelete("localities/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteLocality(int id, CancellationToken cancellationToken)
    {
        await locationService.DeleteLocalityAsync(id, cancellationToken);
        return NoContent();
    }
}

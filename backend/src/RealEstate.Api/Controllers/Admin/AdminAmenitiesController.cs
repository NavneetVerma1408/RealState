using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Features.Amenities;

namespace RealEstate.Api.Controllers.Admin;

[Route("api/admin/amenities")]
public class AdminAmenitiesController(IAmenityService amenityService) : AdminControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<AmenityDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken) =>
        Ok(await amenityService.GetAllAsync(cancellationToken));

    [HttpGet("{id:int}")]
    [ProducesResponseType<AmenityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var amenity = await amenityService.GetByIdAsync(id, cancellationToken);
        return amenity is null ? NotFound() : Ok(amenity);
    }

    [HttpPost]
    [ProducesResponseType<AmenityDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(SaveAmenityRequest request, CancellationToken cancellationToken)
    {
        var amenity = await amenityService.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = amenity.Id }, amenity);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<AmenityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(int id, SaveAmenityRequest request, CancellationToken cancellationToken) =>
        Ok(await amenityService.UpdateAsync(id, request, cancellationToken));

    /// <summary>Fails with 409 while any property uses the amenity: deactivate it instead.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await amenityService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

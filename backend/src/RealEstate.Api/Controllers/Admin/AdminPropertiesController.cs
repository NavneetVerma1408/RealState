using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.Properties;
using RealEstate.Domain.Enums;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Properties, their images and the featured list.</summary>
[Route("api/admin/properties")]
public class AdminPropertiesController(IPropertyService propertyService) : AdminControllerBase
{
    private const int MaxFilesPerUpload = 20;

    // ---- Properties ---------------------------------------------------------

    /// <summary>Paged list. SortBy: createdAt (default, newest first), price, title, featuredOrder.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<AdminPropertyListItemDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] AdminPropertyQuery query, CancellationToken cancellationToken) =>
        Ok(await propertyService.GetAdminListAsync(query, cancellationToken));

    /// <summary>Every property (id, code, title, location) for dropdowns, newest first.</summary>
    [HttpGet("options")]
    [ProducesResponseType<IReadOnlyList<PropertyOptionDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOptions(CancellationToken cancellationToken) =>
        Ok(await propertyService.GetOptionsAsync(cancellationToken));

    [HttpGet("{id:int}")]
    [ProducesResponseType<AdminPropertyDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var property = await propertyService.GetAsync(id, cancellationToken);
        return property is null ? NotFound() : Ok(property);
    }

    [HttpPost]
    [ProducesResponseType<AdminPropertyDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(SavePropertyRequest request, CancellationToken cancellationToken)
    {
        var property = await propertyService.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = property.Id }, property);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<AdminPropertyDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(int id, SavePropertyRequest request, CancellationToken cancellationToken) =>
        Ok(await propertyService.UpdateAsync(id, request, cancellationToken));

    /// <summary>Soft delete: the property disappears from the website and admin lists, enquiries keep it.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await propertyService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }

    // ---- Featured -----------------------------------------------------------

    /// <summary>Adds the property to the end of the featured list, or removes it.</summary>
    [HttpPut("{id:int}/featured")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetFeatured(int id, SetFeaturedRequest request, CancellationToken cancellationToken)
    {
        await propertyService.SetFeaturedAsync(id, request.IsFeatured, cancellationToken);
        return NoContent();
    }

    /// <summary>Sets the home page order of featured properties (ids, first shown first).</summary>
    [HttpPut("featured/order")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ReorderFeatured(ReorderRequest request, CancellationToken cancellationToken)
    {
        await propertyService.ReorderFeaturedAsync(request.Ids, cancellationToken);
        return NoContent();
    }

    // ---- Images -------------------------------------------------------------

    /// <summary>
    /// Uploads one or more images (multipart field "files"). The first gallery image of a property
    /// becomes its cover. Returns all images of the property.
    /// </summary>
    [HttpPost("{id:int}/images")]
    [RequestSizeLimit(100 * 1024 * 1024)]
    [ProducesResponseType<IReadOnlyList<PropertyImageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UploadImages(
        int id, [FromForm] List<IFormFile> files, [FromForm] PropertyImageType imageType, CancellationToken cancellationToken)
    {
        if (files.Count > MaxFilesPerUpload)
            throw new ArgumentException($"Upload at most {MaxFilesPerUpload} images at a time.");

        var streams = files.Select(f => f.OpenReadStream()).ToList();
        try
        {
            var uploads = files.Select((f, i) => new FileUpload(streams[i], f.FileName, f.Length)).ToList();
            return Ok(await propertyService.AddImagesAsync(id, uploads, imageType, cancellationToken));
        }
        finally
        {
            foreach (var stream in streams) await stream.DisposeAsync();
        }
    }

    [HttpPut("{id:int}/images/{imageId:int}")]
    [ProducesResponseType<IReadOnlyList<PropertyImageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateImage(int id, int imageId, UpdatePropertyImageRequest request, CancellationToken cancellationToken) =>
        Ok(await propertyService.UpdateImageAsync(id, imageId, request, cancellationToken));

    [HttpPut("{id:int}/images/{imageId:int}/cover")]
    [ProducesResponseType<IReadOnlyList<PropertyImageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetCover(int id, int imageId, CancellationToken cancellationToken) =>
        Ok(await propertyService.SetCoverImageAsync(id, imageId, cancellationToken));

    /// <summary>New display order: every image id of the property, exactly once.</summary>
    [HttpPut("{id:int}/images/order")]
    [ProducesResponseType<IReadOnlyList<PropertyImageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReorderImages(int id, ReorderRequest request, CancellationToken cancellationToken) =>
        Ok(await propertyService.ReorderImagesAsync(id, request.Ids, cancellationToken));

    /// <summary>Deletes the image and its file. If it was the cover, the next gallery image becomes the cover.</summary>
    [HttpDelete("{id:int}/images/{imageId:int}")]
    [ProducesResponseType<IReadOnlyList<PropertyImageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteImage(int id, int imageId, CancellationToken cancellationToken) =>
        Ok(await propertyService.DeleteImageAsync(id, imageId, cancellationToken));
}

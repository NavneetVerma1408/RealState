using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Api.Controllers.Admin;

public record UploadResultDto(string Url);

/// <summary>
/// Single image upload for category, city and website images (logo, hero banner).
/// Returns the public URL to store in the record. Property photos use the property image endpoints.
/// </summary>
[Route("api/admin/uploads")]
public class AdminUploadsController(IFileStorageService fileStorage) : AdminControllerBase
{
    private static readonly HashSet<string> AllowedFolders = ["categories", "cities", "site"];

    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [ProducesResponseType<UploadResultDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Upload(IFormFile file, [FromForm] string folder, CancellationToken cancellationToken)
    {
        if (!AllowedFolders.Contains(folder))
            throw new ArgumentException($"Folder must be one of: {string.Join(", ", AllowedFolders)}.");
        if (file.Length == 0) throw new ArgumentException("The file is empty.");

        await using var stream = file.OpenReadStream();
        var url = await fileStorage.SaveAsync(stream, file.FileName, folder, cancellationToken);
        return Ok(new UploadResultDto(url));
    }
}

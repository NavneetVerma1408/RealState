using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Infrastructure.Storage;

public class FileStorageSettings
{
    public const string SectionName = "FileStorage";

    /// <summary>Physical folder, relative to the content root (served as static files).</summary>
    public string RootPath { get; set; } = "wwwroot/uploads";
    /// <summary>Public URL prefix that maps to <see cref="RootPath"/>.</summary>
    public string PublicBasePath { get; set; } = "/uploads";
    public long MaxFileSizeBytes { get; set; } = 5 * 1024 * 1024;
    public string[] AllowedExtensions { get; set; } = [".jpg", ".jpeg", ".png", ".webp"];
}

/// <summary>
/// Stores uploads on local disk. Swap for an Azure Blob / S3 implementation in production
/// without touching callers.
/// </summary>
public class LocalFileStorageService(IOptions<FileStorageSettings> options, IHostEnvironment env) : IFileStorageService
{
    private readonly FileStorageSettings _settings = options.Value;

    public async Task<string> SaveAsync(Stream content, string originalFileName, string folder, CancellationToken cancellationToken = default)
    {
        var extension = Path.GetExtension(originalFileName).ToLowerInvariant();
        if (!_settings.AllowedExtensions.Contains(extension))
            throw new InvalidOperationException($"File type '{extension}' is not allowed.");

        var safeFolder = SanitizeFolder(folder);
        var directory = Path.Combine(env.ContentRootPath, _settings.RootPath, safeFolder);
        Directory.CreateDirectory(directory);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        await using (var file = File.Create(Path.Combine(directory, fileName)))
        {
            await content.CopyToAsync(file, cancellationToken);
        }

        return $"{_settings.PublicBasePath}/{safeFolder}/{fileName}";
    }

    public Task DeleteAsync(string fileUrl, CancellationToken cancellationToken = default)
    {
        if (!fileUrl.StartsWith(_settings.PublicBasePath + "/", StringComparison.OrdinalIgnoreCase))
            return Task.CompletedTask;

        var root = Path.GetFullPath(Path.Combine(env.ContentRootPath, _settings.RootPath));
        var relative = fileUrl[(_settings.PublicBasePath.Length + 1)..];
        var fullPath = Path.GetFullPath(Path.Combine(root, relative));

        // Never delete outside the uploads root.
        if (fullPath.StartsWith(root, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
            File.Delete(fullPath);

        return Task.CompletedTask;
    }

    private static string SanitizeFolder(string folder)
    {
        var parts = folder.Split(['/', '\\'], StringSplitOptions.RemoveEmptyEntries)
            .Where(p => p != "." && p != "..")
            .Select(p => new string(p.Where(c => char.IsLetterOrDigit(c) || c is '-' or '_').ToArray()))
            .Where(p => p.Length > 0);
        return string.Join('/', parts);
    }
}

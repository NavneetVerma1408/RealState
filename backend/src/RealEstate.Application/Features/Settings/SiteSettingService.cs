using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Application.Features.Settings;

public record SiteSettingDto(string Key, string? Value, string Group);

public class UpdateSiteSettingsRequest
{
    /// <summary>Key → new value. Keys left out are not changed.</summary>
    [Required]
    public Dictionary<string, string?> Values { get; set; } = [];
}

public interface ISiteSettingService
{
    /// <summary>All settings as key → value (empty values included), for the public website.</summary>
    Task<IReadOnlyDictionary<string, string>> GetPublicAsync(CancellationToken cancellationToken = default);

    Task<IReadOnlyList<SiteSettingDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<SiteSettingDto>> UpdateAsync(UpdateSiteSettingsRequest request, CancellationToken cancellationToken = default);
}

public class SiteSettingService(IApplicationDbContext db) : ISiteSettingService
{
    private const int MaxValueLength = 4000;
    private const int MaxHomeItemCount = 24;

    public async Task<IReadOnlyDictionary<string, string>> GetPublicAsync(CancellationToken cancellationToken = default) =>
        await db.SiteSettings.AsNoTracking()
            .ToDictionaryAsync(s => s.Key, s => s.Value ?? string.Empty, cancellationToken);

    public async Task<IReadOnlyList<SiteSettingDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var settings = await db.SiteSettings.AsNoTracking()
            .Select(s => new SiteSettingDto(s.Key, s.Value, s.Group))
            .ToListAsync(cancellationToken);

        // The definitions decide the group (so a key can move to another section of the admin form).
        var groups = SiteSettingKeys.All.ToDictionary(d => d.Key, d => d.Group);
        settings = settings.Select(s => groups.TryGetValue(s.Key, out var group) ? s with { Group = group } : s).ToList();

        // Keep the order of the definitions, so the admin form is grouped sensibly.
        var order = SiteSettingKeys.All.Select((d, i) => (d.Key, i)).ToDictionary(x => x.Key, x => x.i);
        return settings.OrderBy(s => order.GetValueOrDefault(s.Key, int.MaxValue)).ThenBy(s => s.Key).ToList();
    }

    public async Task<IReadOnlyList<SiteSettingDto>> UpdateAsync(UpdateSiteSettingsRequest request, CancellationToken cancellationToken = default)
    {
        var settings = await db.SiteSettings.ToDictionaryAsync(s => s.Key, cancellationToken);

        foreach (var (key, rawValue) in request.Values)
        {
            if (!settings.TryGetValue(key, out var setting))
                throw new ArgumentException($"Unknown setting '{key}'.");

            var value = rawValue?.Trim() ?? string.Empty;
            if (value.Length > MaxValueLength)
                throw new ArgumentException($"'{key}' must be at most {MaxValueLength} characters.");

            if (SiteSettingKeys.NumericKeys.Contains(key) &&
                (!int.TryParse(value, out var number) || number < 0 || number > MaxHomeItemCount))
                throw new ArgumentException($"'{key}' must be a whole number between 0 and {MaxHomeItemCount}.");

            setting.Value = value;
        }

        await db.SaveChangesAsync(cancellationToken);
        return await GetAllAsync(cancellationToken);
    }
}

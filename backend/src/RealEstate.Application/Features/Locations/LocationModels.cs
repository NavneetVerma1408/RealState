using System.ComponentModel.DataAnnotations;
using RealEstate.Application.Common.Models;

namespace RealEstate.Application.Features.Locations;

// ---- Public (dropdowns, home page) ------------------------------------------

public record StateOptionDto(int Id, string Name, string Slug);

public record CityOptionDto(int Id, int StateId, string Name, string Slug);

public record LocalityOptionDto(int Id, int CityId, string Name, string Slug, string? Pincode);

/// <summary>PropertyCount covers publicly listed properties (published, not sold).</summary>
public record PopularCityDto(int Id, string Name, string Slug, string StateName, string? ImageUrl, int PropertyCount);

public record PopularLocalityDto(int Id, string Name, string Slug, int CityId, string CityName, string CitySlug, int PropertyCount);

public record PopularLocationsDto(IReadOnlyList<PopularCityDto> Cities, IReadOnlyList<PopularLocalityDto> Localities);

// ---- Admin ------------------------------------------------------------------

/// <summary>Unpaged dropdown option for admin forms (inactive rows included and flagged).</summary>
public record AdminCityOptionDto(int Id, int StateId, string StateName, string Name, bool IsActive);

public record AdminLocalityOptionDto(int Id, int CityId, string Name, bool IsActive);

public record StateDto(int Id, string Name, string Slug, bool IsActive, int CityCount, DateTime CreatedAt, DateTime? UpdatedAt);

public record CityDto(
    int Id,
    int StateId,
    string StateName,
    string Name,
    string Slug,
    string? ImageUrl,
    bool IsPopular,
    bool IsActive,
    int LocalityCount,
    int PropertyCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public record LocalityDto(
    int Id,
    int CityId,
    string CityName,
    string StateName,
    string Name,
    string Slug,
    string? Pincode,
    bool IsPopular,
    bool IsActive,
    int PropertyCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>SortBy: "name" (default) or "createdAt".</summary>
public class CityQuery : PagedRequest
{
    public int? StateId { get; set; }
    public string? Search { get; set; }
}

/// <summary>SortBy: "name" (default) or "createdAt".</summary>
public class LocalityQuery : PagedRequest
{
    public int? CityId { get; set; }
    public string? Search { get; set; }
}

public class SaveStateRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>Optional. Generated from the name when empty.</summary>
    [StringLength(120)]
    public string? Slug { get; set; }

    public bool IsActive { get; set; } = true;
}

public class SaveCityRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Select a state.")]
    public int StateId { get; set; }

    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>Optional. Generated from the name when empty. Must be unique across all states.</summary>
    [StringLength(120)]
    public string? Slug { get; set; }

    [StringLength(500)]
    public string? ImageUrl { get; set; }

    /// <summary>Shown in the home page "Popular locations" section.</summary>
    public bool IsPopular { get; set; }

    public bool IsActive { get; set; } = true;
}

public class SaveLocalityRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Select a city.")]
    public int CityId { get; set; }

    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>Optional. Generated from the name when empty. Must be unique within the city.</summary>
    [StringLength(120)]
    public string? Slug { get; set; }

    [RegularExpression(@"^\d{6}$", ErrorMessage = "Pincode must be 6 digits.")]
    public string? Pincode { get; set; }

    public bool IsPopular { get; set; }

    public bool IsActive { get; set; } = true;
}

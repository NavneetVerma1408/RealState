using System.ComponentModel.DataAnnotations;
using RealEstate.Application.Common.Models;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Properties;

// ---- Public -----------------------------------------------------------------

/// <summary>Listing card shown on the home page and in search results.</summary>
public record PropertyCardDto(
    int Id,
    string PropertyCode,
    string Slug,
    string Title,
    decimal Price,
    bool IsNegotiable,
    PropertyStatus Status,
    string CategoryName,
    string CategorySlug,
    string CityName,
    string LocalityName,
    int? Bhk,
    int? Bathrooms,
    decimal? CarpetArea,
    decimal? BuiltUpArea,
    decimal? PlotArea,
    AreaUnit AreaUnit,
    string? CoverImageUrl,
    bool IsFeatured,
    DateTime CreatedAt);

/// <summary>
/// Public search. Category, city and locality are URL slugs; a parent category includes its
/// sub-categories. Sort: "newest" (default), "price-asc", "price-desc".
/// Sold properties are excluded unless Status=Sold is asked for explicitly.
/// </summary>
public class PropertySearchQuery : PagedRequest
{
    public string? Q { get; set; }
    public string? Category { get; set; }
    public string? City { get; set; }
    public string? Locality { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public int? Bhk { get; set; }
    public PropertyStatus? Status { get; set; }
    public string? Sort { get; set; }
}

/// <summary>Name + URL slug of a category, city or locality (for links and breadcrumbs).</summary>
public record NamedLinkDto(string Name, string Slug);

public record PropertyAmenityDto(int Id, string Name, string? Icon);

/// <summary>
/// Public property page. Gallery images come first (cover first), then floor plans.
/// Similar: up to 4 listed properties, same type and city first.
/// </summary>
public record PropertyDetailDto(
    int Id,
    string PropertyCode,
    string Slug,
    string Title,
    string? Description,
    decimal Price,
    bool IsNegotiable,
    PropertyStatus Status,
    NamedLinkDto Category,
    NamedLinkDto? ParentCategory,
    string StateName,
    NamedLinkDto City,
    NamedLinkDto Locality,
    string? Pincode,
    string? Address,
    decimal? Latitude,
    decimal? Longitude,
    int? Bhk,
    int? Bathrooms,
    int? Balconies,
    int? FloorNumber,
    int? TotalFloors,
    decimal? CarpetArea,
    decimal? BuiltUpArea,
    decimal? PlotArea,
    AreaUnit AreaUnit,
    FurnishingStatus? Furnishing,
    int? CoveredParking,
    int? OpenParking,
    FacingDirection? Facing,
    string? ReraNumber,
    OwnershipType? OwnershipType,
    string? ApprovalDetails,
    bool IsFeatured,
    string? MetaTitle,
    string? MetaDescription,
    IReadOnlyList<PropertyAmenityDto> Amenities,
    IReadOnlyList<PropertyImageDto> Images,
    IReadOnlyList<PropertyCardDto> Similar,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

// ---- Admin ------------------------------------------------------------------

public record AdminPropertyListItemDto(
    int Id,
    string PropertyCode,
    string Title,
    string Slug,
    string CategoryName,
    string CityName,
    string LocalityName,
    decimal Price,
    PropertyStatus Status,
    bool IsPublished,
    bool IsFeatured,
    int? FeaturedOrder,
    string? CoverImageUrl,
    int ImageCount,
    int ViewCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>Light property entry for admin dropdowns (e.g. logging an enquiry).</summary>
public record PropertyOptionDto(int Id, string PropertyCode, string Title, string LocalityName, string CityName, PropertyStatus Status, bool IsPublished);

public record PropertyImageDto(int Id, string Url, string? Caption, PropertyImageType ImageType, bool IsCover, int DisplayOrder);

public record AdminPropertyDto(
    int Id,
    string PropertyCode,
    string Title,
    string? Description,
    int CategoryId,
    decimal Price,
    bool IsNegotiable,
    int StateId,
    int CityId,
    int LocalityId,
    string? Address,
    decimal? Latitude,
    decimal? Longitude,
    int? Bhk,
    int? Bathrooms,
    int? Balconies,
    int? FloorNumber,
    int? TotalFloors,
    decimal? CarpetArea,
    decimal? BuiltUpArea,
    decimal? PlotArea,
    AreaUnit AreaUnit,
    FurnishingStatus? Furnishing,
    int? CoveredParking,
    int? OpenParking,
    FacingDirection? Facing,
    string? ReraNumber,
    OwnershipType? OwnershipType,
    string? ApprovalDetails,
    PropertyStatus Status,
    bool IsPublished,
    bool IsFeatured,
    int? FeaturedOrder,
    int ViewCount,
    string Slug,
    string? MetaTitle,
    string? MetaDescription,
    IReadOnlyList<int> AmenityIds,
    IReadOnlyList<PropertyImageDto> Images,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>SortBy: "createdAt" (default), "price", "title". IsFeatured / IsPublished filter when set.</summary>
public class AdminPropertyQuery : PagedRequest
{
    /// <summary>Matches property code or title.</summary>
    public string? Search { get; set; }
    public PropertyStatus? Status { get; set; }
    public int? CategoryId { get; set; }
    public int? CityId { get; set; }
    public bool? IsFeatured { get; set; }
    public bool? IsPublished { get; set; }
}

public class SavePropertyRequest
{
    /// <summary>Optional. Generated (e.g. RE1001) when empty.</summary>
    [StringLength(30)]
    public string? PropertyCode { get; set; }

    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(8000)]
    public string? Description { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Select a category.")]
    public int CategoryId { get; set; }

    [Range(1, 1_000_000_000_000, ErrorMessage = "Enter a price.")]
    public decimal Price { get; set; }

    public bool IsNegotiable { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Select a city.")]
    public int CityId { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Select a locality.")]
    public int LocalityId { get; set; }

    [StringLength(500)]
    public string? Address { get; set; }

    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Range(-180, 180)]
    public decimal? Longitude { get; set; }

    [Range(0, 50)] public int? Bhk { get; set; }
    [Range(0, 50)] public int? Bathrooms { get; set; }
    [Range(0, 50)] public int? Balconies { get; set; }
    [Range(-5, 300)] public int? FloorNumber { get; set; }
    [Range(0, 300)] public int? TotalFloors { get; set; }

    [Range(0, 100_000_000)] public decimal? CarpetArea { get; set; }
    [Range(0, 100_000_000)] public decimal? BuiltUpArea { get; set; }
    [Range(0, 100_000_000)] public decimal? PlotArea { get; set; }
    public AreaUnit AreaUnit { get; set; } = AreaUnit.SqFt;

    public FurnishingStatus? Furnishing { get; set; }
    [Range(0, 100)] public int? CoveredParking { get; set; }
    [Range(0, 100)] public int? OpenParking { get; set; }
    public FacingDirection? Facing { get; set; }

    [StringLength(100)]
    public string? ReraNumber { get; set; }
    public OwnershipType? OwnershipType { get; set; }
    [StringLength(1000)]
    public string? ApprovalDetails { get; set; }

    public PropertyStatus Status { get; set; } = PropertyStatus.Available;
    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; }

    /// <summary>Optional. Generated from title, locality, city and code when empty.</summary>
    [StringLength(120)]
    public string? Slug { get; set; }
    [StringLength(70)]
    public string? MetaTitle { get; set; }
    [StringLength(170)]
    public string? MetaDescription { get; set; }

    public List<int> AmenityIds { get; set; } = [];
}

public class SetFeaturedRequest
{
    public bool IsFeatured { get; set; }
}

public class ReorderRequest
{
    /// <summary>Ids in the new display order (first = 1).</summary>
    [Required, MinLength(1)]
    public List<int> Ids { get; set; } = [];
}

public class UpdatePropertyImageRequest
{
    [StringLength(200)]
    public string? Caption { get; set; }
    public PropertyImageType ImageType { get; set; } = PropertyImageType.Gallery;
}

/// <summary>An uploaded file handed to the application layer (keeps ASP.NET types out of it).</summary>
public record FileUpload(Stream Content, string FileName, long Length);

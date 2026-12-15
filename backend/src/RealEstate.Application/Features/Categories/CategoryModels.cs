using System.ComponentModel.DataAnnotations;

namespace RealEstate.Application.Features.Categories;

/// <summary>Public category tree node. PropertyCount covers publicly listed properties (children included).</summary>
public record PublicCategoryDto(
    int Id,
    string Name,
    string Slug,
    string? Description,
    string? ImageUrl,
    int PropertyCount,
    IReadOnlyList<PublicCategoryDto> Children);

/// <summary>Admin view. PropertyCount = non-deleted properties assigned directly to this category.</summary>
public record CategoryDto(
    int Id,
    string Name,
    string Slug,
    string? Description,
    string? ImageUrl,
    int DisplayOrder,
    bool IsActive,
    bool ShowOnHome,
    int? ParentId,
    string? ParentName,
    int ChildCount,
    int PropertyCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public class SaveCategoryRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>Optional. Generated from the name when empty.</summary>
    [StringLength(120)]
    public string? Slug { get; set; }

    [StringLength(500)]
    public string? Description { get; set; }

    [StringLength(500)]
    public string? ImageUrl { get; set; }

    [Range(0, 10000)]
    public int DisplayOrder { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Shown in the home page "Browse by category" section.</summary>
    public bool ShowOnHome { get; set; } = true;

    /// <summary>Parent category (one level of nesting only), e.g. Residential for Apartment.</summary>
    public int? ParentId { get; set; }
}

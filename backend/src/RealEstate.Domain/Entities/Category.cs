using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

/// <summary>
/// Property category / type. Supports one level of nesting,
/// e.g. Residential: Apartment, Villa, Independent House.
/// </summary>
public class Category : BaseEntity
{
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    /// <summary>Shown in the home page "Browse by category" section.</summary>
    public bool ShowOnHome { get; set; } = true;

    public int? ParentId { get; set; }
    public Category? Parent { get; set; }
    public ICollection<Category> Children { get; set; } = new List<Category>();

    public ICollection<Property> Properties { get; set; } = new List<Property>();
}

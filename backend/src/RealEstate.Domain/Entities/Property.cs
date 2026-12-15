using RealEstate.Domain.Common;
using RealEstate.Domain.Enums;

namespace RealEstate.Domain.Entities;

public class Property : BaseEntity, ISoftDelete
{
    // Basic details
    public string PropertyCode { get; set; } = null!;   // unique
    public string Title { get; set; } = null!;
    public string? Description { get; set; }

    // Property type
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    // Pricing
    public decimal Price { get; set; }
    public bool IsNegotiable { get; set; }

    // Location (City is stored alongside Locality for fast search / filtering)
    public int CityId { get; set; }
    public City City { get; set; } = null!;
    public int LocalityId { get; set; }
    public Locality Locality { get; set; } = null!;
    public string? Address { get; set; }
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }

    // Specifications
    public int? Bhk { get; set; }
    public int? Bathrooms { get; set; }
    public int? Balconies { get; set; }
    public int? FloorNumber { get; set; }
    public int? TotalFloors { get; set; }

    // Area
    public decimal? CarpetArea { get; set; }
    public decimal? BuiltUpArea { get; set; }
    public decimal? PlotArea { get; set; }
    public AreaUnit AreaUnit { get; set; } = AreaUnit.SqFt;

    // Features
    public FurnishingStatus? Furnishing { get; set; }
    public int? CoveredParking { get; set; }
    public int? OpenParking { get; set; }
    public FacingDirection? Facing { get; set; }

    // Legal
    public string? ReraNumber { get; set; }
    public OwnershipType? OwnershipType { get; set; }
    public string? ApprovalDetails { get; set; }

    // Availability & visibility
    public PropertyStatus Status { get; set; } = PropertyStatus.Available;
    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; }
    public int? FeaturedOrder { get; set; }
    public int ViewCount { get; set; }

    // SEO
    public string Slug { get; set; } = null!;           // unique
    public string? MetaTitle { get; set; }
    public string? MetaDescription { get; set; }

    // Soft delete
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    public ICollection<PropertyImage> Images { get; set; } = new List<PropertyImage>();
    public ICollection<PropertyAmenity> PropertyAmenities { get; set; } = new List<PropertyAmenity>();
    public ICollection<Enquiry> Enquiries { get; set; } = new List<Enquiry>();
}

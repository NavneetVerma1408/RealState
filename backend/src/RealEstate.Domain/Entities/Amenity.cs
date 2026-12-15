using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

public class Amenity : BaseEntity
{
    public string Name { get; set; } = null!;
    public string? Icon { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<PropertyAmenity> PropertyAmenities { get; set; } = new List<PropertyAmenity>();
}

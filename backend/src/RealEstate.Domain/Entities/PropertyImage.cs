using RealEstate.Domain.Common;
using RealEstate.Domain.Enums;

namespace RealEstate.Domain.Entities;

public class PropertyImage : BaseEntity
{
    public int PropertyId { get; set; }
    public Property Property { get; set; } = null!;

    public string Url { get; set; } = null!;
    public string? Caption { get; set; }
    public PropertyImageType ImageType { get; set; } = PropertyImageType.Gallery;

    /// <summary>Only one cover image per property (enforced by a filtered unique index).</summary>
    public bool IsCover { get; set; }
    public int DisplayOrder { get; set; }
}

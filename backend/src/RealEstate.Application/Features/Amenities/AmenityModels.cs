using System.ComponentModel.DataAnnotations;

namespace RealEstate.Application.Features.Amenities;

public record AmenityOptionDto(int Id, string Name, string? Icon);

public record AmenityDto(
    int Id,
    string Name,
    string? Icon,
    int DisplayOrder,
    bool IsActive,
    int PropertyCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public class SaveAmenityRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>Icon name used by the frontend (e.g. "pool", "gym").</summary>
    [StringLength(100)]
    public string? Icon { get; set; }

    [Range(0, 10000)]
    public int DisplayOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

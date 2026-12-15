using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

/// <summary>General "Contact Us" form submissions (not tied to a property).</summary>
public class ContactMessage : BaseEntity
{
    public string FullName { get; set; } = null!;
    public string Phone { get; set; } = null!;
    public string? Email { get; set; }
    public string? Subject { get; set; }
    public string Message { get; set; } = null!;
    public bool IsRead { get; set; }
}

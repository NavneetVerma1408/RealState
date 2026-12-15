using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

/// <summary>
/// A client who has contacted the business. Created automatically from enquiries
/// (no account or login required) and matched on phone number.
/// </summary>
public class Customer : BaseEntity
{
    public string FullName { get; set; } = null!;
    public string Phone { get; set; } = null!;
    public string? Email { get; set; }
    public string? City { get; set; }
    public string? Notes { get; set; }

    public ICollection<Enquiry> Enquiries { get; set; } = new List<Enquiry>();
}

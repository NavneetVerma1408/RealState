using RealEstate.Domain.Common;
using RealEstate.Domain.Enums;

namespace RealEstate.Domain.Entities;

/// <summary>Every enquiry is linked to a property and a customer.</summary>
public class Enquiry : BaseEntity
{
    public int PropertyId { get; set; }
    public Property Property { get; set; } = null!;

    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public EnquiryType Type { get; set; } = EnquiryType.General;
    public EnquiryStatus Status { get; set; } = EnquiryStatus.New;
    public string? Message { get; set; }
    public DateTime? PreferredVisitDate { get; set; }
    public string? Source { get; set; }
    public string? AdminNotes { get; set; }
}

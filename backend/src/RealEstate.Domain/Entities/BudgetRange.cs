using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

/// <summary>
/// A price band offered in the website search ("Up to ₹50 L", "₹1 Cr – ₹2 Cr").
/// A null bound means open-ended on that side.
/// </summary>
public class BudgetRange : BaseEntity
{
    public string Label { get; set; } = null!;
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

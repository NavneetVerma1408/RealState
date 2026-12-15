using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

/// <summary>Key/value store for website settings (logo, contact details, social links, page content).</summary>
public class SiteSetting : BaseEntity
{
    public string Key { get; set; } = null!;
    public string? Value { get; set; }
    public string Group { get; set; } = "General";
}

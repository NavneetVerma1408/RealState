using RealEstate.Domain.Common;

namespace RealEstate.Domain.Entities;

public class State : BaseEntity
{
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public bool IsActive { get; set; } = true;

    public ICollection<City> Cities { get; set; } = new List<City>();
}

public class City : BaseEntity
{
    public int StateId { get; set; }
    public State State { get; set; } = null!;

    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? ImageUrl { get; set; }
    /// <summary>Shown in the "Popular locations" section of the home page.</summary>
    public bool IsPopular { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<Locality> Localities { get; set; } = new List<Locality>();
}

public class Locality : BaseEntity
{
    public int CityId { get; set; }
    public City City { get; set; } = null!;

    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Pincode { get; set; }
    public bool IsPopular { get; set; }
    public bool IsActive { get; set; } = true;
}

using Microsoft.EntityFrameworkCore;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<Property> Properties { get; }
    DbSet<PropertyImage> PropertyImages { get; }
    DbSet<PropertyAmenity> PropertyAmenities { get; }
    DbSet<Amenity> Amenities { get; }
    DbSet<Category> Categories { get; }
    DbSet<State> States { get; }
    DbSet<City> Cities { get; }
    DbSet<Locality> Localities { get; }
    DbSet<Customer> Customers { get; }
    DbSet<Enquiry> Enquiries { get; }
    DbSet<ContactMessage> ContactMessages { get; }
    DbSet<AdminUser> AdminUsers { get; }
    DbSet<SiteSetting> SiteSettings { get; }
    DbSet<BudgetRange> BudgetRanges { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

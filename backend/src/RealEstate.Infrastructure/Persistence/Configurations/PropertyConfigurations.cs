using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RealEstate.Domain.Entities;

namespace RealEstate.Infrastructure.Persistence.Configurations;

public class PropertyConfiguration : IEntityTypeConfiguration<Property>
{
    public void Configure(EntityTypeBuilder<Property> builder)
    {
        builder.Property(p => p.PropertyCode).HasMaxLength(30).IsRequired();
        builder.HasIndex(p => p.PropertyCode).IsUnique();

        builder.Property(p => p.Title).HasMaxLength(200).IsRequired();
        builder.Property(p => p.Price).HasPrecision(18, 2);
        builder.Property(p => p.Address).HasMaxLength(500);
        builder.Property(p => p.Latitude).HasPrecision(9, 6);
        builder.Property(p => p.Longitude).HasPrecision(9, 6);

        builder.Property(p => p.CarpetArea).HasPrecision(12, 2);
        builder.Property(p => p.BuiltUpArea).HasPrecision(12, 2);
        builder.Property(p => p.PlotArea).HasPrecision(12, 2);

        builder.Property(p => p.ReraNumber).HasMaxLength(100);
        builder.Property(p => p.ApprovalDetails).HasMaxLength(1000);

        builder.Property(p => p.Slug).HasMaxLength(250).IsRequired();
        builder.HasIndex(p => p.Slug).IsUnique();
        builder.Property(p => p.MetaTitle).HasMaxLength(70);
        builder.Property(p => p.MetaDescription).HasMaxLength(170);

        // Indexes supporting the public listing / search filters.
        builder.HasIndex(p => new { p.Status, p.IsPublished, p.IsDeleted });
        builder.HasIndex(p => new { p.CityId, p.LocalityId });
        builder.HasIndex(p => p.CategoryId);
        builder.HasIndex(p => p.Price);
        builder.HasIndex(p => new { p.IsFeatured, p.FeaturedOrder });

        // Soft delete: deleted properties are hidden from all queries by default
        // (use IgnoreQueryFilters() for history / reports).
        builder.HasQueryFilter(p => !p.IsDeleted);

        builder.HasOne(p => p.Category).WithMany(c => c.Properties)
            .HasForeignKey(p => p.CategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(p => p.City).WithMany()
            .HasForeignKey(p => p.CityId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(p => p.Locality).WithMany()
            .HasForeignKey(p => p.LocalityId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PropertyImageConfiguration : IEntityTypeConfiguration<PropertyImage>
{
    public void Configure(EntityTypeBuilder<PropertyImage> builder)
    {
        builder.Property(i => i.Url).HasMaxLength(500).IsRequired();
        builder.Property(i => i.Caption).HasMaxLength(200);

        builder.HasOne(i => i.Property).WithMany(p => p.Images)
            .HasForeignKey(i => i.PropertyId).OnDelete(DeleteBehavior.Cascade);

        // Business rule: a property can have many images but only ONE cover image.
        builder.HasIndex(i => i.PropertyId).IsUnique().HasFilter("[IsCover] = 1")
            .HasDatabaseName("UX_PropertyImages_PropertyId_Cover");
        builder.HasIndex(i => new { i.PropertyId, i.DisplayOrder });

        builder.HasQueryFilter(i => !i.Property.IsDeleted);
    }
}

public class PropertyAmenityConfiguration : IEntityTypeConfiguration<PropertyAmenity>
{
    public void Configure(EntityTypeBuilder<PropertyAmenity> builder)
    {
        builder.HasKey(pa => new { pa.PropertyId, pa.AmenityId });

        builder.HasOne(pa => pa.Property).WithMany(p => p.PropertyAmenities)
            .HasForeignKey(pa => pa.PropertyId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(pa => pa.Amenity).WithMany(a => a.PropertyAmenities)
            .HasForeignKey(pa => pa.AmenityId).OnDelete(DeleteBehavior.Cascade);

        builder.HasQueryFilter(pa => !pa.Property.IsDeleted);
    }
}

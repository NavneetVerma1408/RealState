using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RealEstate.Domain.Entities;

namespace RealEstate.Infrastructure.Persistence.Configurations;

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> builder)
    {
        builder.Property(c => c.FullName).HasMaxLength(150).IsRequired();
        builder.Property(c => c.Phone).HasMaxLength(20).IsRequired();
        builder.HasIndex(c => c.Phone).IsUnique();
        builder.Property(c => c.Email).HasMaxLength(200);
        builder.HasIndex(c => c.Email);
        builder.Property(c => c.City).HasMaxLength(100);
        builder.Property(c => c.Notes).HasMaxLength(2000);
    }
}

public class EnquiryConfiguration : IEntityTypeConfiguration<Enquiry>
{
    public void Configure(EntityTypeBuilder<Enquiry> builder)
    {
        builder.Property(e => e.Message).HasMaxLength(2000);
        builder.Property(e => e.Source).HasMaxLength(50);
        builder.Property(e => e.AdminNotes).HasMaxLength(2000);

        // Restrict: properties are soft-deleted, so enquiry history is never lost.
        builder.HasOne(e => e.Property).WithMany(p => p.Enquiries)
            .HasForeignKey(e => e.PropertyId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.Customer).WithMany(c => c.Enquiries)
            .HasForeignKey(e => e.CustomerId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(e => new { e.Status, e.CreatedAt });
    }
}

public class ContactMessageConfiguration : IEntityTypeConfiguration<ContactMessage>
{
    public void Configure(EntityTypeBuilder<ContactMessage> builder)
    {
        builder.Property(c => c.FullName).HasMaxLength(150).IsRequired();
        builder.Property(c => c.Phone).HasMaxLength(20).IsRequired();
        builder.Property(c => c.Email).HasMaxLength(200);
        builder.Property(c => c.Subject).HasMaxLength(200);
        builder.Property(c => c.Message).HasMaxLength(2000).IsRequired();
    }
}

public class AdminUserConfiguration : IEntityTypeConfiguration<AdminUser>
{
    public void Configure(EntityTypeBuilder<AdminUser> builder)
    {
        builder.Property(u => u.FullName).HasMaxLength(150).IsRequired();
        builder.Property(u => u.Email).HasMaxLength(200).IsRequired();
        builder.HasIndex(u => u.Email).IsUnique();
        builder.Property(u => u.PasswordHash).HasMaxLength(200).IsRequired();
        builder.Property(u => u.Role).HasMaxLength(30).IsRequired();
    }
}

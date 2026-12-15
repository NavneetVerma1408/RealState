using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Constants;
using RealEstate.Domain.Entities;

namespace RealEstate.Infrastructure.Persistence;

/// <summary>Applies pending migrations and seeds reference data + the first admin account.</summary>
public class ApplicationDbContextInitialiser(
    ApplicationDbContext db,
    IPasswordHasher passwordHasher,
    IConfiguration configuration,
    ILogger<ApplicationDbContextInitialiser> logger)
{
    public async Task InitialiseAsync()
    {
        await db.Database.MigrateAsync();
    }

    public async Task SeedAsync()
    {
        await SeedCategoriesAsync();
        await SeedAmenitiesAsync();
        await SeedSiteSettingsAsync();
        await SeedAdminAsync();
    }

    private async Task SeedCategoriesAsync()
    {
        if (await db.Categories.AnyAsync()) return;

        var residential = new Category { Name = "Residential", Slug = "residential", DisplayOrder = 1 };
        residential.Children.Add(new Category { Name = "Apartment", Slug = "apartment", DisplayOrder = 1 });
        residential.Children.Add(new Category { Name = "Villa", Slug = "villa", DisplayOrder = 2 });
        residential.Children.Add(new Category { Name = "Independent House", Slug = "independent-house", DisplayOrder = 3 });

        db.Categories.AddRange(
            residential,
            new Category { Name = "Commercial", Slug = "commercial", DisplayOrder = 2 },
            new Category { Name = "Plot", Slug = "plot", DisplayOrder = 3 });

        await db.SaveChangesAsync();
    }

    private async Task SeedAmenitiesAsync()
    {
        if (await db.Amenities.AnyAsync()) return;

        string[] names =
        [
            "Lift", "Power Backup", "24x7 Security", "CCTV", "Car Parking", "Swimming Pool",
            "Gymnasium", "Club House", "Children's Play Area", "Garden", "Rain Water Harvesting",
            "Gated Community", "Intercom", "Fire Safety", "Jogging Track"
        ];
        db.Amenities.AddRange(names.Select((n, i) => new Amenity { Name = n, DisplayOrder = i + 1 }));
        await db.SaveChangesAsync();
    }

    private async Task SeedSiteSettingsAsync()
    {
        if (await db.SiteSettings.AnyAsync()) return;

        (string Key, string Value, string Group)[] settings =
        [
            ("SiteName", "Real Estate", "General"),
            ("LogoUrl", "", "General"),
            ("Phone", "", "Contact"),
            ("Email", "", "Contact"),
            ("WhatsAppNumber", "", "Contact"),
            ("Address", "", "Contact"),
            ("FacebookUrl", "", "Social"),
            ("InstagramUrl", "", "Social"),
            ("YoutubeUrl", "", "Social"),
            ("LinkedInUrl", "", "Social"),
            ("AboutUsContent", "", "Content"),
            ("DefaultMetaTitle", "Buy Properties | Real Estate", "Seo"),
            ("DefaultMetaDescription", "Find apartments, villas, plots and commercial properties for sale.", "Seo")
        ];
        db.SiteSettings.AddRange(settings.Select(s => new SiteSetting { Key = s.Key, Value = s.Value, Group = s.Group }));
        await db.SaveChangesAsync();
    }

    private async Task SeedAdminAsync()
    {
        if (await db.AdminUsers.AnyAsync()) return;

        var email = configuration["SeedAdmin:Email"];
        var password = configuration["SeedAdmin:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("No admin user exists and SeedAdmin:Email / SeedAdmin:Password are not configured.");
            return;
        }

        db.AdminUsers.Add(new AdminUser
        {
            FullName = configuration["SeedAdmin:FullName"] ?? "Administrator",
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHasher.Hash(password),
            Role = Roles.Admin
        });
        await db.SaveChangesAsync();
        logger.LogInformation("Seeded admin user {Email}", email);
    }
}

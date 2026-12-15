using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Features.Settings;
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
        await SeedBudgetRangesAsync();
        await SeedAdminAsync();
    }

    private async Task SeedCategoriesAsync()
    {
        if (await db.Categories.AnyAsync()) return;

        // The parent is not a home page tile itself: its sub-categories are.
        var residential = new Category { Name = "Residential", Slug = "residential", DisplayOrder = 1, ShowOnHome = false };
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

    /// <summary>Adds any setting that does not exist yet; existing values are never overwritten.</summary>
    private async Task SeedSiteSettingsAsync()
    {
        var existing = await db.SiteSettings.Select(s => s.Key).ToListAsync();
        var missing = SiteSettingKeys.All.Where(d => !existing.Contains(d.Key)).ToList();
        if (missing.Count == 0) return;

        db.SiteSettings.AddRange(missing.Select(d => new SiteSetting { Key = d.Key, Value = d.DefaultValue, Group = d.Group }));
        await db.SaveChangesAsync();
    }

    private async Task SeedBudgetRangesAsync()
    {
        if (await db.BudgetRanges.AnyAsync()) return;

        (string Label, decimal? Min, decimal? Max)[] ranges =
        [
            ("Under ₹50 L", null, 50_00_000m),
            ("₹50 L – ₹1 Cr", 50_00_000m, 1_00_00_000m),
            ("₹1 Cr – ₹2 Cr", 1_00_00_000m, 2_00_00_000m),
            ("₹2 Cr – ₹5 Cr", 2_00_00_000m, 5_00_00_000m),
            ("Above ₹5 Cr", 5_00_00_000m, null)
        ];
        db.BudgetRanges.AddRange(ranges.Select((r, i) =>
            new BudgetRange { Label = r.Label, MinPrice = r.Min, MaxPrice = r.Max, DisplayOrder = i + 1 }));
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

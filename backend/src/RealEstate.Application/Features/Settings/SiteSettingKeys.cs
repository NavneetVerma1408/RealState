namespace RealEstate.Application.Features.Settings;

public record SiteSettingDefinition(string Key, string Group, string DefaultValue);

/// <summary>
/// Every website setting the admin panel can edit. Missing keys are seeded with their
/// default value on start-up, so adding a key here is all a new setting needs.
/// </summary>
public static class SiteSettingKeys
{
    public const string SiteName = "SiteName";
    public const string Tagline = "Tagline";
    public const string LogoUrl = "LogoUrl";

    public const string HeroTitle = "HeroTitle";
    public const string HeroSubtitle = "HeroSubtitle";
    public const string HeroImageUrl = "HeroImageUrl";
    public const string CategoriesTitle = "CategoriesTitle";
    public const string CategoriesSubtitle = "CategoriesSubtitle";
    public const string FeaturedTitle = "FeaturedTitle";
    public const string FeaturedSubtitle = "FeaturedSubtitle";
    public const string FeaturedCount = "FeaturedCount";
    public const string LatestTitle = "LatestTitle";
    public const string LatestSubtitle = "LatestSubtitle";
    public const string LatestCount = "LatestCount";
    public const string LocationsTitle = "LocationsTitle";
    public const string LocationsSubtitle = "LocationsSubtitle";
    public const string CtaTitle = "CtaTitle";
    public const string CtaSubtitle = "CtaSubtitle";

    public const string Phone = "Phone";
    public const string Email = "Email";
    public const string WhatsAppNumber = "WhatsAppNumber";
    public const string Address = "Address";
    public const string AddressCity = "AddressCity";
    public const string AddressState = "AddressState";
    public const string AddressPincode = "AddressPincode";
    public const string ServiceAreas = "ServiceAreas";
    public const string GoogleBusinessUrl = "GoogleBusinessUrl";

    public const string FacebookUrl = "FacebookUrl";
    public const string InstagramUrl = "InstagramUrl";
    public const string YoutubeUrl = "YoutubeUrl";
    public const string LinkedInUrl = "LinkedInUrl";

    public const string AboutTitle = "AboutTitle";
    public const string AboutSubtitle = "AboutSubtitle";
    public const string AboutImageUrl = "AboutImageUrl";
    public const string AboutUsContent = "AboutUsContent";
    public const string AboutExperience = "AboutExperience";
    public const string AboutMission = "AboutMission";
    public const string AboutVision = "AboutVision";
    public const string AboutHighlights = "AboutHighlights";

    public const string DefaultMetaTitle = "DefaultMetaTitle";
    public const string DefaultMetaDescription = "DefaultMetaDescription";
    public const string GoogleSiteVerification = "GoogleSiteVerification";
    public const string BingSiteVerification = "BingSiteVerification";

    public static readonly IReadOnlyList<SiteSettingDefinition> All =
    [
        new(SiteName, "General", "Real Estate"),
        new(Tagline, "General", "Trusted partner for buying homes, plots and commercial spaces."),
        new(LogoUrl, "General", ""),

        new(HeroTitle, "Home", "Find your dream property"),
        new(HeroSubtitle, "Home", "Apartments, villas, independent houses, plots and commercial spaces for sale."),
        new(HeroImageUrl, "Home", ""),
        new(CategoriesTitle, "Home", "Browse by category"),
        new(CategoriesSubtitle, "Home", "Explore properties by type."),
        new(FeaturedTitle, "Home", "Featured properties"),
        new(FeaturedSubtitle, "Home", "Hand-picked listings we recommend."),
        new(FeaturedCount, "Home", "6"),
        new(LatestTitle, "Home", "Latest properties"),
        new(LatestSubtitle, "Home", "Newest listings available for sale."),
        new(LatestCount, "Home", "8"),
        new(LocationsTitle, "Home", "Popular locations"),
        new(LocationsSubtitle, "Home", "Find properties in the most sought-after areas."),
        new(CtaTitle, "Home", "Looking for the right property?"),
        new(CtaSubtitle, "Home", "Talk to our team and we will help you find a home that fits your budget."),

        new(Phone, "Contact", ""),
        new(Email, "Contact", ""),
        new(WhatsAppNumber, "Contact", ""),
        new(Address, "Contact", ""),
        new(AddressCity, "Contact", ""),
        new(AddressState, "Contact", ""),
        new(AddressPincode, "Contact", ""),
        new(ServiceAreas, "Contact", ""),
        new(GoogleBusinessUrl, "Contact", ""),

        new(FacebookUrl, "Social", ""),
        new(InstagramUrl, "Social", ""),
        new(YoutubeUrl, "Social", ""),
        new(LinkedInUrl, "Social", ""),

        new(AboutTitle, "About", "About us"),
        new(AboutSubtitle, "About", "Helping families and businesses buy the right property, with verified listings and honest advice."),
        new(AboutImageUrl, "About", ""),
        new(AboutUsContent, "About", ""),
        new(AboutExperience, "About", ""),
        new(AboutMission, "About", ""),
        new(AboutVision, "About", ""),
        new(AboutHighlights, "About",
            "Verified listings | Every property is checked for ownership documents, approvals and RERA registration before it goes live.\n" +
            "Local expertise | We know the neighbourhoods, prices and builders, so you get advice that fits your budget.\n" +
            "Transparent pricing | No hidden charges: you see the real price and every cost up front.\n" +
            "End-to-end support | From the first site visit to registration and handover, we stay with you."),

        new(DefaultMetaTitle, "Seo", "Buy Properties | Real Estate"),
        new(DefaultMetaDescription, "Seo", "Find apartments, villas, plots and commercial properties for sale."),
        new(GoogleSiteVerification, "Seo", ""),
        new(BingSiteVerification, "Seo", ""),
    ];

    /// <summary>Settings holding a whole number (home page item counts), validated on save.</summary>
    public static readonly IReadOnlySet<string> NumericKeys = new HashSet<string> { FeaturedCount, LatestCount };
}

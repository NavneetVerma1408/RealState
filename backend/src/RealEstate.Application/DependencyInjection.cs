using Microsoft.Extensions.DependencyInjection;
using RealEstate.Application.Features.Amenities;
using RealEstate.Application.Features.Auth;
using RealEstate.Application.Features.BudgetRanges;
using RealEstate.Application.Features.Categories;
using RealEstate.Application.Features.ContactMessages;
using RealEstate.Application.Features.Customers;
using RealEstate.Application.Features.Enquiries;
using RealEstate.Application.Features.Home;
using RealEstate.Application.Features.Locations;
using RealEstate.Application.Features.Properties;
using RealEstate.Application.Features.Seo;
using RealEstate.Application.Features.Settings;

namespace RealEstate.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ILocationService, LocationService>();
        services.AddScoped<IAmenityService, AmenityService>();
        services.AddScoped<IBudgetRangeService, BudgetRangeService>();
        services.AddScoped<ISiteSettingService, SiteSettingService>();
        services.AddScoped<IPropertyService, PropertyService>();
        services.AddScoped<IHomeService, HomeService>();
        services.AddScoped<IEnquiryService, EnquiryService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IContactMessageService, ContactMessageService>();
        services.AddScoped<ISitemapService, SitemapService>();

        // Register feature services here as modules are built
        // (Enquiries, Customers, Reports).

        return services;
    }
}

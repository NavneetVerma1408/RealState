using Microsoft.Extensions.DependencyInjection;
using RealEstate.Application.Features.Amenities;
using RealEstate.Application.Features.Auth;
using RealEstate.Application.Features.Categories;
using RealEstate.Application.Features.Locations;

namespace RealEstate.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ILocationService, LocationService>();
        services.AddScoped<IAmenityService, AmenityService>();

        // Register feature services here as modules are built
        // (Properties, Enquiries, Customers, Settings, Reports).

        return services;
    }
}

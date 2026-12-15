using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common;
using RealEstate.Application.Common.Exceptions;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Features.Locations;

public interface ILocationService
{
    // Public
    Task<IReadOnlyList<StateOptionDto>> GetActiveStatesAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CityOptionDto>> GetActiveCitiesAsync(int? stateId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<LocalityOptionDto>> GetActiveLocalitiesAsync(int cityId, CancellationToken cancellationToken = default);
    Task<PopularLocationsDto> GetPopularAsync(CancellationToken cancellationToken = default);

    // Admin: states
    Task<IReadOnlyList<StateDto>> GetStatesAsync(CancellationToken cancellationToken = default);
    Task<StateDto?> GetStateAsync(int id, CancellationToken cancellationToken = default);
    Task<StateDto> CreateStateAsync(SaveStateRequest request, CancellationToken cancellationToken = default);
    Task<StateDto> UpdateStateAsync(int id, SaveStateRequest request, CancellationToken cancellationToken = default);
    Task DeleteStateAsync(int id, CancellationToken cancellationToken = default);

    // Admin: dropdown options
    Task<IReadOnlyList<AdminCityOptionDto>> GetCityOptionsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AdminLocalityOptionDto>> GetLocalityOptionsAsync(int cityId, CancellationToken cancellationToken = default);

    // Admin: cities
    Task<PagedResult<CityDto>> GetCitiesAsync(CityQuery query, CancellationToken cancellationToken = default);
    Task<CityDto?> GetCityAsync(int id, CancellationToken cancellationToken = default);
    Task<CityDto> CreateCityAsync(SaveCityRequest request, CancellationToken cancellationToken = default);
    Task<CityDto> UpdateCityAsync(int id, SaveCityRequest request, CancellationToken cancellationToken = default);
    Task DeleteCityAsync(int id, CancellationToken cancellationToken = default);

    // Admin: localities
    Task<PagedResult<LocalityDto>> GetLocalitiesAsync(LocalityQuery query, CancellationToken cancellationToken = default);
    Task<LocalityDto?> GetLocalityAsync(int id, CancellationToken cancellationToken = default);
    Task<LocalityDto> CreateLocalityAsync(SaveLocalityRequest request, CancellationToken cancellationToken = default);
    Task<LocalityDto> UpdateLocalityAsync(int id, SaveLocalityRequest request, CancellationToken cancellationToken = default);
    Task DeleteLocalityAsync(int id, CancellationToken cancellationToken = default);
}

public class LocationService(IApplicationDbContext db) : ILocationService
{
    // =========================================================================
    // Public
    // =========================================================================

    public async Task<IReadOnlyList<StateOptionDto>> GetActiveStatesAsync(CancellationToken cancellationToken = default) =>
        await db.States.AsNoTracking()
            .Where(s => s.IsActive)
            .OrderBy(s => s.Name)
            .Select(s => new StateOptionDto(s.Id, s.Name, s.Slug))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<CityOptionDto>> GetActiveCitiesAsync(int? stateId, CancellationToken cancellationToken = default) =>
        await db.Cities.AsNoTracking()
            .Where(c => c.IsActive && c.State.IsActive && (stateId == null || c.StateId == stateId))
            .OrderBy(c => c.Name)
            .Select(c => new CityOptionDto(c.Id, c.StateId, c.Name, c.Slug))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<LocalityOptionDto>> GetActiveLocalitiesAsync(int cityId, CancellationToken cancellationToken = default) =>
        await db.Localities.AsNoTracking()
            .Where(l => l.IsActive && l.CityId == cityId && l.City.IsActive && l.City.State.IsActive)
            .OrderBy(l => l.Name)
            .Select(l => new LocalityOptionDto(l.Id, l.CityId, l.Name, l.Slug, l.Pincode))
            .ToListAsync(cancellationToken);

    public async Task<PopularLocationsDto> GetPopularAsync(CancellationToken cancellationToken = default)
    {
        var listed = db.Properties.Where(PropertyVisibility.IsPubliclyListed);

        var cities = await db.Cities.AsNoTracking()
            .Where(c => c.IsPopular && c.IsActive && c.State.IsActive)
            .Select(c => new PopularCityDto(c.Id, c.Name, c.Slug, c.State.Name, c.ImageUrl,
                listed.Count(p => p.CityId == c.Id)))
            .ToListAsync(cancellationToken);

        var localities = await db.Localities.AsNoTracking()
            .Where(l => l.IsPopular && l.IsActive && l.City.IsActive && l.City.State.IsActive)
            .Select(l => new PopularLocalityDto(l.Id, l.Name, l.Slug, l.CityId, l.City.Name, l.City.Slug,
                listed.Count(p => p.LocalityId == l.Id)))
            .ToListAsync(cancellationToken);

        // Busiest first, then alphabetical.
        return new PopularLocationsDto(
            cities.OrderByDescending(c => c.PropertyCount).ThenBy(c => c.Name).ToList(),
            localities.OrderByDescending(l => l.PropertyCount).ThenBy(l => l.Name).ToList());
    }

    // =========================================================================
    // Admin: states
    // =========================================================================

    public async Task<IReadOnlyList<StateDto>> GetStatesAsync(CancellationToken cancellationToken = default) =>
        // Order before projecting: EF cannot translate ordering on a record built by its constructor.
        await ProjectStates(db.States.OrderBy(s => s.Name)).ToListAsync(cancellationToken);

    public async Task<StateDto?> GetStateAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectStates(db.States.Where(s => s.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<StateDto> CreateStateAsync(SaveStateRequest request, CancellationToken cancellationToken = default)
    {
        var state = new State();
        await ApplyStateAsync(state, request, cancellationToken);
        db.States.Add(state);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetStateAsync(state.Id, cancellationToken))!;
    }

    public async Task<StateDto> UpdateStateAsync(int id, SaveStateRequest request, CancellationToken cancellationToken = default)
    {
        var state = await db.States.FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"State {id} was not found.");

        await ApplyStateAsync(state, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetStateAsync(id, cancellationToken))!;
    }

    public async Task DeleteStateAsync(int id, CancellationToken cancellationToken = default)
    {
        var state = await db.States.FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"State {id} was not found.");

        if (await db.Cities.AnyAsync(c => c.StateId == id, cancellationToken))
            throw new ConflictException("This state has cities. Delete or move them first, or deactivate the state.");

        db.States.Remove(state);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ApplyStateAsync(State state, SaveStateRequest request, CancellationToken cancellationToken)
    {
        var slug = SlugHelper.FromInput(request.Slug, request.Name);
        if (await db.States.AnyAsync(s => s.Slug == slug && s.Id != state.Id, cancellationToken))
            throw new ConflictException($"Another state already uses the slug '{slug}'.");

        state.Name = request.Name.Trim();
        state.Slug = slug;
        state.IsActive = request.IsActive;
    }

    private static IQueryable<StateDto> ProjectStates(IQueryable<State> query) =>
        query.AsNoTracking().Select(s => new StateDto(s.Id, s.Name, s.Slug, s.IsActive, s.Cities.Count, s.CreatedAt, s.UpdatedAt));

    // =========================================================================
    // Admin: dropdown options
    // =========================================================================

    public async Task<IReadOnlyList<AdminCityOptionDto>> GetCityOptionsAsync(CancellationToken cancellationToken = default) =>
        await db.Cities.AsNoTracking()
            .OrderBy(c => c.Name).ThenBy(c => c.State.Name)
            .Select(c => new AdminCityOptionDto(c.Id, c.StateId, c.State.Name, c.Name, c.IsActive && c.State.IsActive))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AdminLocalityOptionDto>> GetLocalityOptionsAsync(int cityId, CancellationToken cancellationToken = default) =>
        await db.Localities.AsNoTracking()
            .Where(l => l.CityId == cityId)
            .OrderBy(l => l.Name)
            .Select(l => new AdminLocalityOptionDto(l.Id, l.CityId, l.Name, l.IsActive))
            .ToListAsync(cancellationToken);

    // =========================================================================
    // Admin: cities
    // =========================================================================

    public async Task<PagedResult<CityDto>> GetCitiesAsync(CityQuery query, CancellationToken cancellationToken = default)
    {
        var cities = db.Cities.AsQueryable();
        if (query.StateId is int stateId) cities = cities.Where(c => c.StateId == stateId);
        if (TextHelper.NullIfBlank(query.Search) is string search) cities = cities.Where(c => c.Name.Contains(search));

        var ordered = IsCreatedAtSort(query)
            ? (query.SortDescending ? cities.OrderByDescending(c => c.CreatedAt) : cities.OrderBy(c => c.CreatedAt))
            : (query.SortDescending ? cities.OrderByDescending(c => c.Name) : cities.OrderBy(c => c.Name));

        return await ProjectCities(ordered.ThenBy(c => c.Id)).ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<CityDto?> GetCityAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectCities(db.Cities.Where(c => c.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<CityDto> CreateCityAsync(SaveCityRequest request, CancellationToken cancellationToken = default)
    {
        var city = new City();
        await ApplyCityAsync(city, request, cancellationToken);
        db.Cities.Add(city);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetCityAsync(city.Id, cancellationToken))!;
    }

    public async Task<CityDto> UpdateCityAsync(int id, SaveCityRequest request, CancellationToken cancellationToken = default)
    {
        var city = await db.Cities.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"City {id} was not found.");

        await ApplyCityAsync(city, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetCityAsync(id, cancellationToken))!;
    }

    public async Task DeleteCityAsync(int id, CancellationToken cancellationToken = default)
    {
        var city = await db.Cities.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"City {id} was not found.");

        if (await db.Localities.AnyAsync(l => l.CityId == id, cancellationToken))
            throw new ConflictException("This city has localities. Delete them first, or deactivate the city.");

        var propertyCount = await db.Properties.IgnoreQueryFilters().CountAsync(p => p.CityId == id, cancellationToken);
        if (propertyCount > 0)
            throw new ConflictException(
                $"This city is used by {TextHelper.PropertyCount(propertyCount)} (including deleted ones). Deactivate it instead.");

        db.Cities.Remove(city);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ApplyCityAsync(City city, SaveCityRequest request, CancellationToken cancellationToken)
    {
        if (!await db.States.AnyAsync(s => s.Id == request.StateId, cancellationToken))
            throw new ArgumentException($"State {request.StateId} was not found.");

        var slug = SlugHelper.FromInput(request.Slug, request.Name);
        if (await db.Cities.AnyAsync(c => c.Slug == slug && c.Id != city.Id, cancellationToken))
            throw new ConflictException(
                $"Another city already uses the slug '{slug}'. City slugs are unique across states: enter a custom slug, e.g. '{slug}-<state>'.");

        city.StateId = request.StateId;
        city.Name = request.Name.Trim();
        city.Slug = slug;
        city.ImageUrl = TextHelper.NullIfBlank(request.ImageUrl);
        city.IsPopular = request.IsPopular;
        city.IsActive = request.IsActive;
    }

    private IQueryable<CityDto> ProjectCities(IQueryable<City> query) =>
        query.AsNoTracking().Select(c => new CityDto(
            c.Id, c.StateId, c.State.Name, c.Name, c.Slug, c.ImageUrl, c.IsPopular, c.IsActive,
            c.Localities.Count, db.Properties.Count(p => p.CityId == c.Id), c.CreatedAt, c.UpdatedAt));

    // =========================================================================
    // Admin: localities
    // =========================================================================

    public async Task<PagedResult<LocalityDto>> GetLocalitiesAsync(LocalityQuery query, CancellationToken cancellationToken = default)
    {
        var localities = db.Localities.AsQueryable();
        if (query.CityId is int cityId) localities = localities.Where(l => l.CityId == cityId);
        if (TextHelper.NullIfBlank(query.Search) is string search)
            localities = localities.Where(l => l.Name.Contains(search) || (l.Pincode != null && l.Pincode.StartsWith(search)));

        var ordered = IsCreatedAtSort(query)
            ? (query.SortDescending ? localities.OrderByDescending(l => l.CreatedAt) : localities.OrderBy(l => l.CreatedAt))
            : (query.SortDescending ? localities.OrderByDescending(l => l.Name) : localities.OrderBy(l => l.Name));

        return await ProjectLocalities(ordered.ThenBy(l => l.Id)).ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<LocalityDto?> GetLocalityAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectLocalities(db.Localities.Where(l => l.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<LocalityDto> CreateLocalityAsync(SaveLocalityRequest request, CancellationToken cancellationToken = default)
    {
        var locality = new Locality();
        await ApplyLocalityAsync(locality, request, cancellationToken);
        db.Localities.Add(locality);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetLocalityAsync(locality.Id, cancellationToken))!;
    }

    public async Task<LocalityDto> UpdateLocalityAsync(int id, SaveLocalityRequest request, CancellationToken cancellationToken = default)
    {
        var locality = await db.Localities.FirstOrDefaultAsync(l => l.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Locality {id} was not found.");

        // Properties store CityId alongside LocalityId; moving the locality would leave them inconsistent.
        if (locality.CityId != request.CityId &&
            await db.Properties.IgnoreQueryFilters().AnyAsync(p => p.LocalityId == id, cancellationToken))
            throw new ConflictException("This locality has properties, so it cannot be moved to another city.");

        await ApplyLocalityAsync(locality, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetLocalityAsync(id, cancellationToken))!;
    }

    public async Task DeleteLocalityAsync(int id, CancellationToken cancellationToken = default)
    {
        var locality = await db.Localities.FirstOrDefaultAsync(l => l.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Locality {id} was not found.");

        var propertyCount = await db.Properties.IgnoreQueryFilters().CountAsync(p => p.LocalityId == id, cancellationToken);
        if (propertyCount > 0)
            throw new ConflictException(
                $"This locality is used by {TextHelper.PropertyCount(propertyCount)} (including deleted ones). Deactivate it instead.");

        db.Localities.Remove(locality);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ApplyLocalityAsync(Locality locality, SaveLocalityRequest request, CancellationToken cancellationToken)
    {
        if (!await db.Cities.AnyAsync(c => c.Id == request.CityId, cancellationToken))
            throw new ArgumentException($"City {request.CityId} was not found.");

        var slug = SlugHelper.FromInput(request.Slug, request.Name);
        if (await db.Localities.AnyAsync(l => l.CityId == request.CityId && l.Slug == slug && l.Id != locality.Id, cancellationToken))
            throw new ConflictException($"Another locality in this city already uses the slug '{slug}'.");

        locality.CityId = request.CityId;
        locality.Name = request.Name.Trim();
        locality.Slug = slug;
        locality.Pincode = TextHelper.NullIfBlank(request.Pincode);
        locality.IsPopular = request.IsPopular;
        locality.IsActive = request.IsActive;
    }

    private IQueryable<LocalityDto> ProjectLocalities(IQueryable<Locality> query) =>
        query.AsNoTracking().Select(l => new LocalityDto(
            l.Id, l.CityId, l.City.Name, l.City.State.Name, l.Name, l.Slug, l.Pincode, l.IsPopular, l.IsActive,
            db.Properties.Count(p => p.LocalityId == l.Id), l.CreatedAt, l.UpdatedAt));

    private static bool IsCreatedAtSort(PagedRequest query) =>
        string.Equals(query.SortBy, "createdAt", StringComparison.OrdinalIgnoreCase);
}

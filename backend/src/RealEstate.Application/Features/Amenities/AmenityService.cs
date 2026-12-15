using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Exceptions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Features.Amenities;

public interface IAmenityService
{
    Task<IReadOnlyList<AmenityOptionDto>> GetActiveAsync(CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AmenityDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<AmenityDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<AmenityDto> CreateAsync(SaveAmenityRequest request, CancellationToken cancellationToken = default);
    Task<AmenityDto> UpdateAsync(int id, SaveAmenityRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public class AmenityService(IApplicationDbContext db) : IAmenityService
{
    public async Task<IReadOnlyList<AmenityOptionDto>> GetActiveAsync(CancellationToken cancellationToken = default) =>
        await db.Amenities.AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.DisplayOrder).ThenBy(a => a.Name)
            .Select(a => new AmenityOptionDto(a.Id, a.Name, a.Icon))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AmenityDto>> GetAllAsync(CancellationToken cancellationToken = default) =>
        // Order before projecting: EF cannot translate ordering on a record built by its constructor.
        await ProjectToDto(db.Amenities.OrderBy(a => a.DisplayOrder).ThenBy(a => a.Name))
            .ToListAsync(cancellationToken);

    public async Task<AmenityDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectToDto(db.Amenities.Where(a => a.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<AmenityDto> CreateAsync(SaveAmenityRequest request, CancellationToken cancellationToken = default)
    {
        var amenity = new Amenity();
        await ApplyAsync(amenity, request, cancellationToken);
        db.Amenities.Add(amenity);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(amenity.Id, cancellationToken))!;
    }

    public async Task<AmenityDto> UpdateAsync(int id, SaveAmenityRequest request, CancellationToken cancellationToken = default)
    {
        var amenity = await db.Amenities.FirstOrDefaultAsync(a => a.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Amenity {id} was not found.");

        await ApplyAsync(amenity, request, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(id, cancellationToken))!;
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var amenity = await db.Amenities.FirstOrDefaultAsync(a => a.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Amenity {id} was not found.");

        // The FK cascades, so deleting would silently strip the amenity from properties (and their history).
        var propertyCount = await db.PropertyAmenities.IgnoreQueryFilters().CountAsync(pa => pa.AmenityId == id, cancellationToken);
        if (propertyCount > 0)
            throw new ConflictException(
                $"This amenity is used by {TextHelper.PropertyCount(propertyCount)} (including deleted ones). Deactivate it instead.");

        db.Amenities.Remove(amenity);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task ApplyAsync(Amenity amenity, SaveAmenityRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await db.Amenities.AnyAsync(a => a.Name == name && a.Id != amenity.Id, cancellationToken))
            throw new ConflictException($"An amenity named '{name}' already exists.");

        amenity.Name = name;
        amenity.Icon = TextHelper.NullIfBlank(request.Icon);
        amenity.DisplayOrder = request.DisplayOrder;
        amenity.IsActive = request.IsActive;
    }

    private static IQueryable<AmenityDto> ProjectToDto(IQueryable<Amenity> query) =>
        query.AsNoTracking().Select(a => new AmenityDto(
            a.Id, a.Name, a.Icon, a.DisplayOrder, a.IsActive,
            a.PropertyAmenities.Count, a.CreatedAt, a.UpdatedAt));
}

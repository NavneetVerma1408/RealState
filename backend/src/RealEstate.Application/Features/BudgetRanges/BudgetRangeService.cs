using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Features.BudgetRanges;

/// <summary>Public search option. A null bound is open-ended.</summary>
public record BudgetRangeOptionDto(int Id, string Label, decimal? MinPrice, decimal? MaxPrice);

public record BudgetRangeDto(
    int Id,
    string Label,
    decimal? MinPrice,
    decimal? MaxPrice,
    int DisplayOrder,
    bool IsActive,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public class SaveBudgetRangeRequest
{
    [Required, StringLength(100)]
    public string Label { get; set; } = string.Empty;

    /// <summary>Lower bound in rupees; empty for "up to …".</summary>
    [Range(0, 1_000_000_000_000)]
    public decimal? MinPrice { get; set; }

    /// <summary>Upper bound in rupees; empty for "above …".</summary>
    [Range(0, 1_000_000_000_000)]
    public decimal? MaxPrice { get; set; }

    [Range(0, 10000)]
    public int DisplayOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

public interface IBudgetRangeService
{
    Task<IReadOnlyList<BudgetRangeOptionDto>> GetActiveAsync(CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BudgetRangeDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<BudgetRangeDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<BudgetRangeDto> CreateAsync(SaveBudgetRangeRequest request, CancellationToken cancellationToken = default);
    Task<BudgetRangeDto> UpdateAsync(int id, SaveBudgetRangeRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public class BudgetRangeService(IApplicationDbContext db) : IBudgetRangeService
{
    public async Task<IReadOnlyList<BudgetRangeOptionDto>> GetActiveAsync(CancellationToken cancellationToken = default) =>
        await db.BudgetRanges.AsNoTracking()
            .Where(b => b.IsActive)
            .OrderBy(b => b.DisplayOrder).ThenBy(b => b.MinPrice)
            .Select(b => new BudgetRangeOptionDto(b.Id, b.Label, b.MinPrice, b.MaxPrice))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<BudgetRangeDto>> GetAllAsync(CancellationToken cancellationToken = default) =>
        // Order before projecting: EF cannot translate ordering on a record built by its constructor.
        await ProjectToDto(db.BudgetRanges.OrderBy(b => b.DisplayOrder).ThenBy(b => b.MinPrice))
            .ToListAsync(cancellationToken);

    public async Task<BudgetRangeDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        await ProjectToDto(db.BudgetRanges.Where(b => b.Id == id)).FirstOrDefaultAsync(cancellationToken);

    public async Task<BudgetRangeDto> CreateAsync(SaveBudgetRangeRequest request, CancellationToken cancellationToken = default)
    {
        var range = new BudgetRange();
        Apply(range, request);
        db.BudgetRanges.Add(range);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(range.Id, cancellationToken))!;
    }

    public async Task<BudgetRangeDto> UpdateAsync(int id, SaveBudgetRangeRequest request, CancellationToken cancellationToken = default)
    {
        var range = await db.BudgetRanges.FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Budget range {id} was not found.");

        Apply(range, request);
        await db.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(id, cancellationToken))!;
    }

    /// <summary>Budget ranges are only search options, nothing references them: a plain delete is safe.</summary>
    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var range = await db.BudgetRanges.FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Budget range {id} was not found.");

        db.BudgetRanges.Remove(range);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static void Apply(BudgetRange range, SaveBudgetRangeRequest request)
    {
        if (request.MinPrice is null && request.MaxPrice is null)
            throw new ArgumentException("Enter a minimum price, a maximum price, or both.");
        if (request.MinPrice is decimal min && request.MaxPrice is decimal max && min >= max)
            throw new ArgumentException("The maximum price must be greater than the minimum price.");

        range.Label = request.Label.Trim();
        range.MinPrice = request.MinPrice;
        range.MaxPrice = request.MaxPrice;
        range.DisplayOrder = request.DisplayOrder;
        range.IsActive = request.IsActive;
    }

    private static IQueryable<BudgetRangeDto> ProjectToDto(IQueryable<BudgetRange> query) =>
        query.AsNoTracking().Select(b => new BudgetRangeDto(
            b.Id, b.Label, b.MinPrice, b.MaxPrice, b.DisplayOrder, b.IsActive, b.CreatedAt, b.UpdatedAt));
}

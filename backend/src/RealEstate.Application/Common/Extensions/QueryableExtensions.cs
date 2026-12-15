using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Models;

namespace RealEstate.Application.Common.Extensions;

public static class QueryableExtensions
{
    /// <summary>Counts the full query, then returns the requested page. Apply ordering before calling.</summary>
    public static async Task<PagedResult<T>> ToPagedResultAsync<T>(
        this IQueryable<T> query, PagedRequest request, CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, request.Page);
        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<T> { Items = items, Page = page, PageSize = request.PageSize, TotalCount = total };
    }
}

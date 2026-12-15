using System.Linq.Expressions;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Common;

public static class PropertyVisibility
{
    /// <summary>
    /// Properties shown in the default public listings and counts: published and not sold.
    /// Soft-deleted properties are already excluded by the global query filter.
    /// </summary>
    public static readonly Expression<Func<Property, bool>> IsPubliclyListed =
        p => p.IsPublished && p.Status != PropertyStatus.Sold;
}

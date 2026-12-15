using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using RealEstate.Domain.Common;

namespace RealEstate.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Sets CreatedAt / UpdatedAt timestamps and converts deletes of <see cref="ISoftDelete"/>
/// entities (e.g. Property) into soft deletes so historical records are kept.
/// </summary>
public class AuditableEntityInterceptor : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        Apply(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        Apply(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private static void Apply(DbContext? context)
    {
        if (context is null) return;
        var now = DateTime.UtcNow;

        foreach (var entry in context.ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Deleted && entry.Entity is ISoftDelete softDelete)
            {
                entry.State = EntityState.Modified;
                softDelete.IsDeleted = true;
                softDelete.DeletedAt = now;
            }

            if (entry.Entity is BaseEntity entity)
            {
                if (entry.State == EntityState.Added) entity.CreatedAt = now;
                else if (entry.State == EntityState.Modified) entity.UpdatedAt = now;
            }
        }
    }
}

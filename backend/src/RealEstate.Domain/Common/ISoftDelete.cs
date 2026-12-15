namespace RealEstate.Domain.Common;

/// <summary>
/// Entities implementing this are never physically removed; deletes are converted
/// to IsDeleted = true by the persistence layer and filtered out of queries.
/// </summary>
public interface ISoftDelete
{
    bool IsDeleted { get; set; }
    DateTime? DeletedAt { get; set; }
}

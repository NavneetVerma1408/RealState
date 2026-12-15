using RealEstate.Domain.Common;
using RealEstate.Domain.Constants;

namespace RealEstate.Domain.Entities;

public class AdminUser : BaseEntity
{
    public string FullName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string PasswordHash { get; set; } = null!;
    public string Role { get; set; } = Roles.Admin;
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }
}

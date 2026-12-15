using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.Application.Features.Auth;

public interface IAuthService
{
    Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<AdminUserDto?> GetUserAsync(int userId, CancellationToken cancellationToken = default);
}

public class AuthService(
    IApplicationDbContext db,
    IPasswordHasher passwordHasher,
    IJwtTokenService tokenService) : IAuthService
{
    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.AdminUsers.FirstOrDefaultAsync(u => u.Email == email && u.IsActive, cancellationToken);

        if (user is null || !passwordHasher.Verify(request.Password, user.PasswordHash))
            return null;

        user.LastLoginAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var (token, expiresAt) = tokenService.CreateToken(user);
        return new AuthResponse(token, expiresAt, new AdminUserDto(user.Id, user.FullName, user.Email, user.Role));
    }

    public async Task<AdminUserDto?> GetUserAsync(int userId, CancellationToken cancellationToken = default) =>
        await db.AdminUsers
            .Where(u => u.Id == userId && u.IsActive)
            .Select(u => new AdminUserDto(u.Id, u.FullName, u.Email, u.Role))
            .FirstOrDefaultAsync(cancellationToken);
}

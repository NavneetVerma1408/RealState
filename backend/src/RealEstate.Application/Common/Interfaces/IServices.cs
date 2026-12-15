using RealEstate.Domain.Entities;

namespace RealEstate.Application.Common.Interfaces;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAt) CreateToken(AdminUser user);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public interface IFileStorageService
{
    /// <summary>Saves a file and returns its public relative URL (e.g. /uploads/properties/abc.jpg).</summary>
    Task<string> SaveAsync(Stream content, string originalFileName, string folder, CancellationToken cancellationToken = default);

    Task DeleteAsync(string fileUrl, CancellationToken cancellationToken = default);
}

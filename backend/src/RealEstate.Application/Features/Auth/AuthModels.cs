using System.ComponentModel.DataAnnotations;

namespace RealEstate.Application.Features.Auth;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public record AdminUserDto(int Id, string FullName, string Email, string Role);

public record AuthResponse(string AccessToken, DateTime ExpiresAt, AdminUserDto User);

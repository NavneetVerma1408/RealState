using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;

namespace RealEstate.Application.Features.ContactMessages;

/// <summary>"Contact Us" form on the website (not tied to a property).</summary>
public class CreateContactMessageRequest
{
    [Required(ErrorMessage = "Enter your name."), StringLength(150, MinimumLength = 2, ErrorMessage = "Enter your name (2–150 characters).")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter your phone number."), RegularExpression(TextHelper.PhonePattern, ErrorMessage = "Enter a valid phone number.")]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address."), StringLength(200)]
    public string? Email { get; set; }

    [StringLength(200)]
    public string? Subject { get; set; }

    [Required(ErrorMessage = "Enter a message."), StringLength(2000, MinimumLength = 5, ErrorMessage = "Enter a message (5–2000 characters).")]
    public string Message { get; set; } = string.Empty;

    /// <summary>Honeypot: hidden from people, so a value means a bot filled the form.</summary>
    [StringLength(200)]
    public string? Website { get; set; }
}

public record ContactMessageDto(
    int Id,
    string FullName,
    string Phone,
    string? Email,
    string? Subject,
    string Message,
    bool IsRead,
    DateTime CreatedAt);

/// <summary>Newest first. Search matches name, phone, email, subject or message.</summary>
public class ContactMessageQuery : PagedRequest
{
    public string? Search { get; set; }
    public bool? IsRead { get; set; }
}

public class SetReadRequest
{
    public bool IsRead { get; set; }
}

public interface IContactMessageService
{
    Task CreateAsync(CreateContactMessageRequest request, CancellationToken cancellationToken = default);
    Task<PagedResult<ContactMessageDto>> GetListAsync(ContactMessageQuery query, CancellationToken cancellationToken = default);
    Task<ContactMessageDto> SetReadAsync(int id, bool isRead, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public class ContactMessageService(IApplicationDbContext db) : IContactMessageService
{
    public async Task CreateAsync(CreateContactMessageRequest request, CancellationToken cancellationToken = default)
    {
        // Bots get a normal-looking answer and nothing is stored.
        if (!string.IsNullOrWhiteSpace(request.Website)) return;

        var phone = TextHelper.NormalisePhone(request.Phone);
        if (!TextHelper.IsValidPhone(phone)) throw new ArgumentException("Enter a valid phone number.");

        db.ContactMessages.Add(new ContactMessage
        {
            FullName = request.FullName.Trim(),
            Phone = phone,
            Email = TextHelper.NullIfBlank(request.Email)?.ToLowerInvariant(),
            Subject = TextHelper.NullIfBlank(request.Subject),
            Message = request.Message.Trim()
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<PagedResult<ContactMessageDto>> GetListAsync(ContactMessageQuery query, CancellationToken cancellationToken = default)
    {
        var messages = db.ContactMessages.AsNoTracking();
        if (query.IsRead is bool isRead) messages = messages.Where(m => m.IsRead == isRead);
        if (TextHelper.NullIfBlank(query.Search) is string search)
        {
            var digits = new string(search.Where(char.IsDigit).ToArray());
            messages = messages.Where(m =>
                m.FullName.Contains(search) ||
                (m.Email != null && m.Email.Contains(search)) ||
                (m.Subject != null && m.Subject.Contains(search)) ||
                m.Message.Contains(search) ||
                (digits.Length >= 3 && m.Phone.Contains(digits)));
        }

        return await messages
            .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .Select(m => new ContactMessageDto(m.Id, m.FullName, m.Phone, m.Email, m.Subject, m.Message, m.IsRead, m.CreatedAt))
            .ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<ContactMessageDto> SetReadAsync(int id, bool isRead, CancellationToken cancellationToken = default)
    {
        var message = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Message {id} was not found.");
        message.IsRead = isRead;
        await db.SaveChangesAsync(cancellationToken);
        return new ContactMessageDto(message.Id, message.FullName, message.Phone, message.Email, message.Subject, message.Message, message.IsRead, message.CreatedAt);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var message = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Message {id} was not found.");
        db.ContactMessages.Remove(message);
        await db.SaveChangesAsync(cancellationToken);
    }
}

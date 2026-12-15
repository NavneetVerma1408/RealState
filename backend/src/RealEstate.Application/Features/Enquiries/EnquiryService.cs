using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Enquiries;

/// <summary>Enquiry form on a property page ("Request details", "Schedule a site visit", "Call me back").</summary>
public class CreateEnquiryRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Select a property.")]
    public int PropertyId { get; set; }

    [Required(ErrorMessage = "Enter your name."), StringLength(150, MinimumLength = 2, ErrorMessage = "Enter your name (2–150 characters).")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter your phone number."), RegularExpression(@"^\+?[0-9\s\-()]{7,20}$", ErrorMessage = "Enter a valid phone number.")]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress, StringLength(200)]
    public string? Email { get; set; }

    [StringLength(2000)]
    public string? Message { get; set; }

    /// <summary>General, SiteVisit or CallBack.</summary>
    public EnquiryType Type { get; set; } = EnquiryType.General;

    /// <summary>Site visits only: the preferred date (today or later).</summary>
    public DateOnly? PreferredVisitDate { get; set; }

    /// <summary>Honeypot: hidden from people, so a value means a bot filled the form.</summary>
    [StringLength(200)]
    public string? Website { get; set; }
}

public record EnquiryCreatedDto(int Id);

public interface IEnquiryService
{
    /// <summary>Saves a website enquiry. The customer is matched on phone number, or created.</summary>
    Task<EnquiryCreatedDto> CreateAsync(CreateEnquiryRequest request, CancellationToken cancellationToken = default);
}

public class EnquiryService(IApplicationDbContext db) : IEnquiryService
{
    private const string WebsiteSource = "Website";

    public async Task<EnquiryCreatedDto> CreateAsync(CreateEnquiryRequest request, CancellationToken cancellationToken = default)
    {
        // Bots get a normal-looking answer and nothing is stored.
        if (!string.IsNullOrWhiteSpace(request.Website)) return new EnquiryCreatedDto(0);

        if (request.Type is not (EnquiryType.General or EnquiryType.SiteVisit or EnquiryType.CallBack))
            throw new ArgumentException("Choose a valid enquiry type.");

        DateTime? visitDate = null;
        if (request.Type == EnquiryType.SiteVisit && request.PreferredVisitDate is DateOnly date)
        {
            // Allow "today" in any Indian / UTC time-zone overlap: compare with yesterday (UTC).
            if (date < DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)))
                throw new ArgumentException("The preferred visit date cannot be in the past.");
            if (date > DateOnly.FromDateTime(DateTime.UtcNow.AddYears(1)))
                throw new ArgumentException("Choose a visit date within the next year.");
            visitDate = date.ToDateTime(TimeOnly.MinValue);
        }

        var propertyExists = await db.Properties.AnyAsync(p => p.Id == request.PropertyId && p.IsPublished, cancellationToken);
        if (!propertyExists) throw new KeyNotFoundException("This property is no longer available.");

        var phone = NormalisePhone(request.Phone);
        if (phone.TrimStart('+').Length is < 7 or > 15) throw new ArgumentException("Enter a valid phone number.");
        var fullName = request.FullName.Trim();
        var email = TextHelper.NullIfBlank(request.Email)?.ToLowerInvariant();

        var customer = await db.Customers.FirstOrDefaultAsync(c => c.Phone == phone, cancellationToken);
        if (customer is null)
        {
            customer = new Customer { FullName = fullName, Phone = phone, Email = email };
            db.Customers.Add(customer);
        }
        else if (customer.Email is null && email is not null)
        {
            customer.Email = email; // fill in, never overwrite what the team may have corrected
        }

        var enquiry = new Enquiry
        {
            PropertyId = request.PropertyId,
            Customer = customer,
            Type = request.Type,
            Status = EnquiryStatus.New,
            Message = TextHelper.NullIfBlank(request.Message),
            PreferredVisitDate = visitDate,
            Source = WebsiteSource
        };
        db.Enquiries.Add(enquiry);
        await db.SaveChangesAsync(cancellationToken);

        return new EnquiryCreatedDto(enquiry.Id);
    }

    /// <summary>Keeps digits and a leading "+", so "98765 43210" and "98765-43210" match one customer.</summary>
    private static string NormalisePhone(string phone)
    {
        var trimmed = phone.Trim();
        var digits = new string(trimmed.Where(char.IsDigit).ToArray());
        return trimmed.StartsWith('+') ? "+" + digits : digits;
    }
}

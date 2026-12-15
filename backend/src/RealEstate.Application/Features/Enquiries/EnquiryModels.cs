using System.ComponentModel.DataAnnotations;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Enquiries;

// ---- Public (website) ---------------------------------------------------------

/// <summary>Enquiry form on a property page ("Get details", "Site visit", "Call back").</summary>
public class CreateEnquiryRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Select a property.")]
    public int PropertyId { get; set; }

    [Required(ErrorMessage = "Enter your name."), StringLength(150, MinimumLength = 2, ErrorMessage = "Enter your name (2–150 characters).")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter your phone number."), RegularExpression(TextHelper.PhonePattern, ErrorMessage = "Enter a valid phone number.")]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address."), StringLength(200)]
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

// ---- Admin ---------------------------------------------------------------------

public record EnquiryCustomerDto(int Id, string FullName, string Phone, string? Email, int EnquiryCount);

/// <summary>The enquired property. IsDeleted: the property was removed later (the enquiry is kept).</summary>
public record EnquiryPropertyDto(
    int Id,
    string PropertyCode,
    string Title,
    string Slug,
    decimal Price,
    string LocalityName,
    string CityName,
    string? CoverImageUrl,
    PropertyStatus Status,
    bool IsPublished,
    bool IsDeleted);

public record EnquiryDto(
    int Id,
    EnquiryType Type,
    EnquiryStatus Status,
    string? Source,
    string? Message,
    DateOnly? PreferredVisitDate,
    string? AdminNotes,
    EnquiryCustomerDto Customer,
    EnquiryPropertyDto Property,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>Newest first. Search matches customer name / phone / email and property code / title. From / To: received date (inclusive).</summary>
public class EnquiryQuery : PagedRequest
{
    public string? Search { get; set; }
    public EnquiryStatus? Status { get; set; }
    public EnquiryType? Type { get; set; }
    public int? PropertyId { get; set; }
    public int? CustomerId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

/// <summary>Counts for the status tabs and the sidebar badge.</summary>
public record EnquirySummaryDto(int Total, IReadOnlyDictionary<EnquiryStatus, int> ByStatus, int UnreadMessages);

/// <summary>An enquiry received by phone, WhatsApp, walk-in etc. and entered by the team.</summary>
public class AdminCreateEnquiryRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Select a property.")]
    public int PropertyId { get; set; }

    [Required(ErrorMessage = "Enter the customer's name."), StringLength(150, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter the customer's phone number."), RegularExpression(TextHelper.PhonePattern, ErrorMessage = "Enter a valid phone number.")]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address."), StringLength(200)]
    public string? Email { get; set; }

    public EnquiryType Type { get; set; } = EnquiryType.General;
    public EnquiryStatus Status { get; set; } = EnquiryStatus.New;

    [StringLength(2000)]
    public string? Message { get; set; }

    public DateOnly? PreferredVisitDate { get; set; }

    /// <summary>Where it came from, e.g. Phone, WhatsApp, Walk-in, Referral.</summary>
    [StringLength(50)]
    public string? Source { get; set; }

    [StringLength(2000)]
    public string? AdminNotes { get; set; }
}

public class UpdateEnquiryRequest
{
    public EnquiryStatus Status { get; set; }
    public DateOnly? PreferredVisitDate { get; set; }

    [StringLength(2000)]
    public string? AdminNotes { get; set; }
}

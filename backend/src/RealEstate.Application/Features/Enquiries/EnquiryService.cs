using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Enums;

namespace RealEstate.Application.Features.Enquiries;

public interface IEnquiryService
{
    // Website
    /// <summary>Saves a website enquiry. The customer is matched on phone number, or created.</summary>
    Task<EnquiryCreatedDto> CreateAsync(CreateEnquiryRequest request, CancellationToken cancellationToken = default);

    // Admin
    Task<PagedResult<EnquiryDto>> GetListAsync(EnquiryQuery query, CancellationToken cancellationToken = default);
    Task<EnquiryDto?> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<EnquirySummaryDto> GetSummaryAsync(CancellationToken cancellationToken = default);
    Task<EnquiryDto> CreateByAdminAsync(AdminCreateEnquiryRequest request, CancellationToken cancellationToken = default);
    Task<EnquiryDto> UpdateAsync(int id, UpdateEnquiryRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public class EnquiryService(IApplicationDbContext db) : IEnquiryService
{
    private const string WebsiteSource = "Website";
    private const string DefaultAdminSource = "Phone";

    /// <summary>
    /// Admin projection. Used on queries with IgnoreQueryFilters(), so enquiries for properties
    /// that were soft-deleted later are still listed (with Property.IsDeleted = true).
    /// </summary>
    internal static readonly Expression<Func<Enquiry, EnquiryDto>> ToDto = e => new EnquiryDto(
        e.Id, e.Type, e.Status, e.Source, e.Message,
        e.PreferredVisitDate == null ? null : DateOnly.FromDateTime(e.PreferredVisitDate.Value),
        e.AdminNotes,
        new EnquiryCustomerDto(e.Customer.Id, e.Customer.FullName, e.Customer.Phone, e.Customer.Email, e.Customer.Enquiries.Count()),
        new EnquiryPropertyDto(
            e.Property.Id, e.Property.PropertyCode, e.Property.Title, e.Property.Slug, e.Property.Price,
            e.Property.Locality.Name, e.Property.City.Name,
            e.Property.Images
                .Where(i => i.ImageType == PropertyImageType.Gallery)
                .OrderByDescending(i => i.IsCover).ThenBy(i => i.DisplayOrder).ThenBy(i => i.Id)
                .Select(i => i.Url)
                .FirstOrDefault(),
            e.Property.Status, e.Property.IsPublished, e.Property.IsDeleted),
        e.CreatedAt, e.UpdatedAt);

    // =========================================================================
    // Website
    // =========================================================================

    public async Task<EnquiryCreatedDto> CreateAsync(CreateEnquiryRequest request, CancellationToken cancellationToken = default)
    {
        // Bots get a normal-looking answer and nothing is stored.
        if (!string.IsNullOrWhiteSpace(request.Website)) return new EnquiryCreatedDto(0);

        if (request.Type is not (EnquiryType.General or EnquiryType.SiteVisit or EnquiryType.CallBack))
            throw new ArgumentException("Choose a valid enquiry type.");

        var visitDate = request.Type == EnquiryType.SiteVisit ? ValidateVisitDate(request.PreferredVisitDate) : null;

        var propertyExists = await db.Properties.AnyAsync(p => p.Id == request.PropertyId && p.IsPublished, cancellationToken);
        if (!propertyExists) throw new KeyNotFoundException("This property is no longer available.");

        var customer = await FindOrCreateCustomerAsync(request.FullName, request.Phone, request.Email, cancellationToken);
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

    // =========================================================================
    // Admin
    // =========================================================================

    public async Task<PagedResult<EnquiryDto>> GetListAsync(EnquiryQuery query, CancellationToken cancellationToken = default)
    {
        var enquiries = db.Enquiries.AsNoTracking().IgnoreQueryFilters();

        if (query.Status is EnquiryStatus status) enquiries = enquiries.Where(e => e.Status == status);
        if (query.Type is EnquiryType type) enquiries = enquiries.Where(e => e.Type == type);
        if (query.PropertyId is int propertyId) enquiries = enquiries.Where(e => e.PropertyId == propertyId);
        if (query.CustomerId is int customerId) enquiries = enquiries.Where(e => e.CustomerId == customerId);
        if (query.From is DateOnly from)
        {
            var start = from.ToDateTime(TimeOnly.MinValue);
            enquiries = enquiries.Where(e => e.CreatedAt >= start);
        }
        if (query.To is DateOnly to)
        {
            var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue);
            enquiries = enquiries.Where(e => e.CreatedAt < end);
        }
        if (TextHelper.NullIfBlank(query.Search) is string search)
        {
            var digits = new string(search.Where(char.IsDigit).ToArray());
            enquiries = enquiries.Where(e =>
                e.Customer.FullName.Contains(search) ||
                (e.Customer.Email != null && e.Customer.Email.Contains(search)) ||
                (digits.Length >= 3 && e.Customer.Phone.Contains(digits)) ||
                e.Property.PropertyCode.Contains(search) ||
                e.Property.Title.Contains(search));
        }

        return await enquiries
            .OrderByDescending(e => e.CreatedAt).ThenByDescending(e => e.Id)
            .Select(ToDto)
            .ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<EnquiryDto?> GetAsync(int id, CancellationToken cancellationToken = default) =>
        await db.Enquiries.AsNoTracking().IgnoreQueryFilters()
            .Where(e => e.Id == id)
            .Select(ToDto)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<EnquirySummaryDto> GetSummaryAsync(CancellationToken cancellationToken = default)
    {
        var counts = await db.Enquiries.AsNoTracking().IgnoreQueryFilters()
            .GroupBy(e => e.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        // Every status is present (0 when empty), in workflow order.
        var byStatus = Enum.GetValues<EnquiryStatus>()
            .ToDictionary(s => s, s => counts.FirstOrDefault(c => c.Status == s)?.Count ?? 0);
        var unread = await db.ContactMessages.CountAsync(m => !m.IsRead, cancellationToken);

        return new EnquirySummaryDto(byStatus.Values.Sum(), byStatus, unread);
    }

    public async Task<EnquiryDto> CreateByAdminAsync(AdminCreateEnquiryRequest request, CancellationToken cancellationToken = default)
    {
        EnsureDefined(request.Type, request.Status);

        // The team may log enquiries for unpublished properties too, but not for deleted ones.
        var propertyExists = await db.Properties.AnyAsync(p => p.Id == request.PropertyId, cancellationToken);
        if (!propertyExists) throw new ArgumentException("Select an existing property.");

        var customer = await FindOrCreateCustomerAsync(request.FullName, request.Phone, request.Email, cancellationToken);
        var enquiry = new Enquiry
        {
            PropertyId = request.PropertyId,
            Customer = customer,
            Type = request.Type,
            Status = request.Status,
            Message = TextHelper.NullIfBlank(request.Message),
            PreferredVisitDate = request.PreferredVisitDate?.ToDateTime(TimeOnly.MinValue),
            Source = TextHelper.NullIfBlank(request.Source) ?? DefaultAdminSource,
            AdminNotes = TextHelper.NullIfBlank(request.AdminNotes)
        };
        db.Enquiries.Add(enquiry);
        await db.SaveChangesAsync(cancellationToken);

        return (await GetAsync(enquiry.Id, cancellationToken))!;
    }

    public async Task<EnquiryDto> UpdateAsync(int id, UpdateEnquiryRequest request, CancellationToken cancellationToken = default)
    {
        if (!Enum.IsDefined(request.Status)) throw new ArgumentException("Choose a valid status.");

        var enquiry = await db.Enquiries.IgnoreQueryFilters().FirstOrDefaultAsync(e => e.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Enquiry {id} was not found.");

        enquiry.Status = request.Status;
        enquiry.PreferredVisitDate = request.PreferredVisitDate?.ToDateTime(TimeOnly.MinValue);
        enquiry.AdminNotes = TextHelper.NullIfBlank(request.AdminNotes);
        await db.SaveChangesAsync(cancellationToken);

        return (await GetAsync(id, cancellationToken))!;
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var enquiry = await db.Enquiries.IgnoreQueryFilters().FirstOrDefaultAsync(e => e.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Enquiry {id} was not found.");
        db.Enquiries.Remove(enquiry);
        await db.SaveChangesAsync(cancellationToken);
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    /// <summary>
    /// Customers are matched on their normalised phone number. An existing customer keeps the name
    /// the team may have corrected; a missing email is filled in, never overwritten.
    /// </summary>
    private async Task<Customer> FindOrCreateCustomerAsync(string fullName, string phone, string? email, CancellationToken cancellationToken)
    {
        var normalised = TextHelper.NormalisePhone(phone);
        if (!TextHelper.IsValidPhone(normalised)) throw new ArgumentException("Enter a valid phone number.");
        var cleanEmail = TextHelper.NullIfBlank(email)?.ToLowerInvariant();

        var customer = await db.Customers.FirstOrDefaultAsync(c => c.Phone == normalised, cancellationToken);
        if (customer is null)
        {
            customer = new Customer { FullName = fullName.Trim(), Phone = normalised, Email = cleanEmail };
            db.Customers.Add(customer);
        }
        else if (customer.Email is null && cleanEmail is not null)
        {
            customer.Email = cleanEmail;
        }
        return customer;
    }

    private static DateTime? ValidateVisitDate(DateOnly? date)
    {
        if (date is not DateOnly value) return null;
        // Allow "today" across the India / UTC offset: compare with yesterday (UTC).
        if (value < DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)))
            throw new ArgumentException("The preferred visit date cannot be in the past.");
        if (value > DateOnly.FromDateTime(DateTime.UtcNow.AddYears(1)))
            throw new ArgumentException("Choose a visit date within the next year.");
        return value.ToDateTime(TimeOnly.MinValue);
    }

    private static void EnsureDefined(EnquiryType type, EnquiryStatus status)
    {
        if (!Enum.IsDefined(type)) throw new ArgumentException("Choose a valid enquiry type.");
        if (!Enum.IsDefined(status)) throw new ArgumentException("Choose a valid status.");
    }
}

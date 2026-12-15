using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using RealEstate.Application.Common.Exceptions;
using RealEstate.Application.Common.Extensions;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Common.Utils;
using RealEstate.Application.Features.Enquiries;

namespace RealEstate.Application.Features.Customers;

public record CustomerListItemDto(
    int Id,
    string FullName,
    string Phone,
    string? Email,
    string? City,
    int EnquiryCount,
    DateTime? LastEnquiryAt,
    DateTime CreatedAt);

/// <summary>Customer with every enquiry, newest first.</summary>
public record CustomerDto(
    int Id,
    string FullName,
    string Phone,
    string? Email,
    string? City,
    string? Notes,
    IReadOnlyList<EnquiryDto> Enquiries,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>Search matches name, phone or email. Most recently active first.</summary>
public class CustomerQuery : PagedRequest
{
    public string? Search { get; set; }
}

public class SaveCustomerRequest
{
    [Required(ErrorMessage = "Enter the customer's name."), StringLength(150, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter the phone number."), RegularExpression(TextHelper.PhonePattern, ErrorMessage = "Enter a valid phone number.")]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address."), StringLength(200)]
    public string? Email { get; set; }

    [StringLength(100)]
    public string? City { get; set; }

    [StringLength(2000)]
    public string? Notes { get; set; }
}

public interface ICustomerService
{
    Task<PagedResult<CustomerListItemDto>> GetListAsync(CustomerQuery query, CancellationToken cancellationToken = default);
    Task<CustomerDto?> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<CustomerDto> UpdateAsync(int id, SaveCustomerRequest request, CancellationToken cancellationToken = default);
}

/// <summary>Customers are created from enquiries (matched on phone); the team can correct their details.</summary>
public class CustomerService(IApplicationDbContext db) : ICustomerService
{
    public async Task<PagedResult<CustomerListItemDto>> GetListAsync(CustomerQuery query, CancellationToken cancellationToken = default)
    {
        var customers = db.Customers.AsNoTracking();
        if (TextHelper.NullIfBlank(query.Search) is string search)
        {
            var digits = new string(search.Where(char.IsDigit).ToArray());
            customers = customers.Where(c =>
                c.FullName.Contains(search) ||
                (c.Email != null && c.Email.Contains(search)) ||
                (digits.Length >= 3 && c.Phone.Contains(digits)));
        }

        // Order before projecting: EF cannot translate ordering on a record built in Select.
        return await customers
            .OrderByDescending(c => c.Enquiries.Max(e => (DateTime?)e.CreatedAt) ?? c.CreatedAt).ThenByDescending(c => c.Id)
            .Select(c => new CustomerListItemDto(
                c.Id, c.FullName, c.Phone, c.Email, c.City,
                c.Enquiries.Count(),
                c.Enquiries.Max(e => (DateTime?)e.CreatedAt),
                c.CreatedAt))
            .ToPagedResultAsync(query, cancellationToken);
    }

    public async Task<CustomerDto?> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var customer = await db.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        if (customer is null) return null;

        var enquiries = await db.Enquiries.AsNoTracking().IgnoreQueryFilters()
            .Where(e => e.CustomerId == id)
            .OrderByDescending(e => e.CreatedAt).ThenByDescending(e => e.Id)
            .Select(EnquiryService.ToDto)
            .ToListAsync(cancellationToken);

        return new CustomerDto(customer.Id, customer.FullName, customer.Phone, customer.Email, customer.City, customer.Notes,
            enquiries, customer.CreatedAt, customer.UpdatedAt);
    }

    public async Task<CustomerDto> UpdateAsync(int id, SaveCustomerRequest request, CancellationToken cancellationToken = default)
    {
        var customer = await db.Customers.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"Customer {id} was not found.");

        var phone = TextHelper.NormalisePhone(request.Phone);
        if (!TextHelper.IsValidPhone(phone)) throw new ArgumentException("Enter a valid phone number.");
        if (await db.Customers.AnyAsync(c => c.Phone == phone && c.Id != id, cancellationToken))
            throw new ConflictException("Another customer already has this phone number.");

        customer.FullName = request.FullName.Trim();
        customer.Phone = phone;
        customer.Email = TextHelper.NullIfBlank(request.Email)?.ToLowerInvariant();
        customer.City = TextHelper.NullIfBlank(request.City);
        customer.Notes = TextHelper.NullIfBlank(request.Notes);
        await db.SaveChangesAsync(cancellationToken);

        return (await GetAsync(id, cancellationToken))!;
    }
}

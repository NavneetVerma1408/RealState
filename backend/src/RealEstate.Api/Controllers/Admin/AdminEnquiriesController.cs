using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.Enquiries;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Property enquiries: list, follow-up status, notes; enquiries taken by phone or in person.</summary>
[Route("api/admin/enquiries")]
public class AdminEnquiriesController(IEnquiryService enquiryService) : AdminControllerBase
{
    /// <summary>Paged, newest first. Filters: search, status, type, propertyId, customerId, from / to (received date).</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<EnquiryDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] EnquiryQuery query, CancellationToken cancellationToken) =>
        Ok(await enquiryService.GetListAsync(query, cancellationToken));

    /// <summary>Counts per status, plus unread contact messages (sidebar badge).</summary>
    [HttpGet("summary")]
    [ProducesResponseType<EnquirySummaryDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSummary(CancellationToken cancellationToken) =>
        Ok(await enquiryService.GetSummaryAsync(cancellationToken));

    [HttpGet("{id:int}")]
    [ProducesResponseType<EnquiryDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var enquiry = await enquiryService.GetAsync(id, cancellationToken);
        return enquiry is null ? NotFound() : Ok(enquiry);
    }

    /// <summary>Logs an enquiry received by phone, WhatsApp, walk-in etc. The customer is matched on phone or created.</summary>
    [HttpPost]
    [ProducesResponseType<EnquiryDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create(AdminCreateEnquiryRequest request, CancellationToken cancellationToken)
    {
        var enquiry = await enquiryService.CreateByAdminAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = enquiry.Id }, enquiry);
    }

    /// <summary>Follow-up: status, visit date and internal notes.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType<EnquiryDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, UpdateEnquiryRequest request, CancellationToken cancellationToken) =>
        Ok(await enquiryService.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await enquiryService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

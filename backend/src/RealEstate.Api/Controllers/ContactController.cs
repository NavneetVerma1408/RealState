using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RealEstate.Application.Features.ContactMessages;

namespace RealEstate.Api.Controllers;

/// <summary>Contact Us form. Rate limited per visitor IP (shared with the enquiry form).</summary>
[ApiController]
[Route("api/contact")]
[AllowAnonymous]
public class ContactController(IContactMessageService messageService) : ControllerBase
{
    [HttpPost]
    [EnableRateLimiting(EnquiriesController.RateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Send(CreateContactMessageRequest request, CancellationToken cancellationToken)
    {
        await messageService.CreateAsync(request, cancellationToken);
        return NoContent();
    }
}

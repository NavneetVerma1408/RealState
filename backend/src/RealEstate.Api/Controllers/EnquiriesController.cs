using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RealEstate.Application.Features.Enquiries;

namespace RealEstate.Api.Controllers;

/// <summary>Enquiry form on the property page. Rate limited per visitor IP.</summary>
[ApiController]
[Route("api/enquiries")]
[AllowAnonymous]
public class EnquiriesController(IEnquiryService enquiryService) : ControllerBase
{
    public const string RateLimitPolicy = "public-forms";

    [HttpPost]
    [EnableRateLimiting(RateLimitPolicy)]
    [ProducesResponseType<EnquiryCreatedDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Create(CreateEnquiryRequest request, CancellationToken cancellationToken) =>
        Ok(await enquiryService.CreateAsync(request, cancellationToken));
}

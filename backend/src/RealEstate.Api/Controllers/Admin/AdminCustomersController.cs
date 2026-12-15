using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.Customers;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Customers (created from enquiries) and their enquiry history.</summary>
[Route("api/admin/customers")]
public class AdminCustomersController(ICustomerService customerService) : AdminControllerBase
{
    /// <summary>Paged, most recently active first. Search: name, phone or email.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<CustomerListItemDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] CustomerQuery query, CancellationToken cancellationToken) =>
        Ok(await customerService.GetListAsync(query, cancellationToken));

    [HttpGet("{id:int}")]
    [ProducesResponseType<CustomerDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var customer = await customerService.GetAsync(id, cancellationToken);
        return customer is null ? NotFound() : Ok(customer);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<CustomerDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(int id, SaveCustomerRequest request, CancellationToken cancellationToken) =>
        Ok(await customerService.UpdateAsync(id, request, cancellationToken));
}

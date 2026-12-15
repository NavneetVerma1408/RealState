using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Common.Models;
using RealEstate.Application.Features.ContactMessages;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Messages from the website's Contact Us form.</summary>
[Route("api/admin/contact-messages")]
public class AdminContactMessagesController(IContactMessageService messageService) : AdminControllerBase
{
    /// <summary>Paged, newest first. Filters: search, isRead.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResult<ContactMessageDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] ContactMessageQuery query, CancellationToken cancellationToken) =>
        Ok(await messageService.GetListAsync(query, cancellationToken));

    [HttpPut("{id:int}/read")]
    [ProducesResponseType<ContactMessageDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetRead(int id, SetReadRequest request, CancellationToken cancellationToken) =>
        Ok(await messageService.SetReadAsync(id, request.IsRead, cancellationToken));

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await messageService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

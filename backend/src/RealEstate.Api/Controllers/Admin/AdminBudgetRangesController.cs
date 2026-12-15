using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Features.BudgetRanges;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Budget ranges offered in the website search.</summary>
[Route("api/admin/budget-ranges")]
public class AdminBudgetRangesController(IBudgetRangeService budgetRangeService) : AdminControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<BudgetRangeDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken) =>
        Ok(await budgetRangeService.GetAllAsync(cancellationToken));

    [HttpGet("{id:int}")]
    [ProducesResponseType<BudgetRangeDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var range = await budgetRangeService.GetByIdAsync(id, cancellationToken);
        return range is null ? NotFound() : Ok(range);
    }

    [HttpPost]
    [ProducesResponseType<BudgetRangeDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create(SaveBudgetRangeRequest request, CancellationToken cancellationToken)
    {
        var range = await budgetRangeService.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = range.Id }, range);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<BudgetRangeDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, SaveBudgetRangeRequest request, CancellationToken cancellationToken) =>
        Ok(await budgetRangeService.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await budgetRangeService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

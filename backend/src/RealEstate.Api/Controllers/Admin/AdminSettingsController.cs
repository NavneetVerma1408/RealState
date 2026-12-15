using Microsoft.AspNetCore.Mvc;
using RealEstate.Application.Features.Settings;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Website settings: site name and logo, home page content, contact details, social links, SEO.</summary>
[Route("api/admin/settings")]
public class AdminSettingsController(ISiteSettingService settingService) : AdminControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<SiteSettingDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken) =>
        Ok(await settingService.GetAllAsync(cancellationToken));

    /// <summary>Updates the given keys only. Unknown keys fail with 400.</summary>
    [HttpPut]
    [ProducesResponseType<IReadOnlyList<SiteSettingDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Update(UpdateSiteSettingsRequest request, CancellationToken cancellationToken) =>
        Ok(await settingService.UpdateAsync(request, cancellationToken));
}

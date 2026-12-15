using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace RealEstate.Api.Controllers.Admin;

/// <summary>Base for admin panel endpoints: every action requires the Admin role.</summary>
[ApiController]
[Authorize(Policy = Infrastructure.DependencyInjection.AdminPolicy)]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public abstract class AdminControllerBase : ControllerBase;

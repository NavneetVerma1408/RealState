using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.FileProviders;
using RealEstate.Api.Extensions;
using RealEstate.Api.Json;
using RealEstate.Api.Middleware;
using RealEstate.Application;
using RealEstate.Infrastructure;
using RealEstate.Api.Controllers;

const string FrontendCorsPolicy = "Frontend";

var builder = WebApplication.CreateBuilder(args);

// ---- Services -------------------------------------------------------------
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        o.JsonSerializerOptions.Converters.Add(new UtcDateTimeConverter()); // timestamps as UTC with a trailing Z
    });

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddHealthChecks();
builder.Services.AddSwaggerWithJwt();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddPolicy(FrontendCorsPolicy, policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Public forms (enquiries): a few submissions per visitor IP, to slow down spam.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(EnquiriesController.RateLimitPolicy, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10) }));
});

var app = builder.Build();

// ---- Pipeline -------------------------------------------------------------
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(o => o.DocumentTitle = "Real Estate API");
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}
else
{
    app.UseHsts();
    app.MapGet("/", () => Results.Ok(new { status = "Real Estate API is running", health = "/health" })).ExcludeFromDescription();
}

// Applies pending migrations and seeds reference data + the first admin user (never overwrites data).
// Always on in Development; in production set Database:MigrateOnStartup = true (e.g. on hosts without
// another way to run migrations). Safe to leave on: it only adds what is missing.
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    await app.InitialiseDatabaseAsync();
}

app.UseHttpsRedirection();
// Uploaded images: served straight from the uploads folder (created if missing, so a fresh server
// works without a wwwroot folder). File names are unique, so browsers may cache them for a year.
var uploadsRoot = Path.GetFullPath(Path.Combine(app.Environment.ContentRootPath,
    app.Configuration["FileStorage:RootPath"] ?? "wwwroot/uploads"));
Directory.CreateDirectory(uploadsRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsRoot),
    RequestPath = app.Configuration["FileStorage:PublicBasePath"] ?? "/uploads",
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable"
});
app.UseCors(FrontendCorsPolicy);
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();

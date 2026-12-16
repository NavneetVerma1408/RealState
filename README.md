# Real Estate – Property Sales Platform

Property **sale** website (no rentals) with a public customer site and an admin panel.

| Layer      | Technology                                                       |
| ---------- | ---------------------------------------------------------------- |
| Frontend   | Angular 20 (standalone, zoneless, SSR) + Tailwind CSS v4          |
| Animation  | [Motion](https://motion.dev) (the framework-agnostic Framer Motion engine) |
| Backend    | ASP.NET Core 10 Web API (C#), Clean Architecture                  |
| Database   | SQL Server + Entity Framework Core 10                             |
| Auth       | JWT (admin only — customers never log in)                         |
| API docs   | Swagger (Swashbuckle)                                             |


**Deployment:** free hosting step by step (MonsterASP.NET + Render + UptimeRobot) in [DEPLOYMENT.md](DEPLOYMENT.md).

## Folder structure

```
RealEstate/
├── backend/
│   ├── RealEstate.slnx
│   ├── dotnet-tools.json                 # local dotnet-ef tool
│   └── src/
│       ├── RealEstate.Domain/            # Entities, enums, constants (no dependencies)
│       ├── RealEstate.Application/       # Interfaces, DTOs, feature services
│       ├── RealEstate.Infrastructure/    # EF Core DbContext, configurations, migrations,
│       │                                 # seeding, JWT, password hashing, file storage
│       └── RealEstate.Api/               # Controllers, Program.cs, Swagger, middleware
├── frontend/                             # Angular app (real-estate-web)
│   └── src/app/
│       ├── core/        # models, services (auth, seo), interceptors, guards, utils
│       ├── shared/      # reusable components & directives (appReveal motion directive)
│       ├── layouts/     # public-layout, admin-layout
│       └── features/
│           ├── public/  # home, property-list, property-detail, about, contact, not-found
│           └── admin/   # login, dashboard, properties, featured, enquiries, customers,
│                        # categories, locations, amenities, reports, settings
└── database/
    └── RealEstateDb.sql                  # idempotent schema script generated from migrations
```

## Prerequisites

- Node.js 22+ and npm, Angular CLI 20 (`npm i -g @angular/cli@20`)
- .NET SDK 10
- SQL Server (LocalDB, Express or full). Dev default: `(localdb)\MSSQLLocalDB`

## Getting started

### 1. Backend (http://localhost:5080)

```bash
cd backend
dotnet tool restore                       # installs dotnet-ef locally
dotnet run --project src/RealEstate.Api
```

In **Development** the API automatically applies migrations and seeds:
categories, amenities, budget ranges, website settings (missing keys are added on every start) and the first admin user.

- Swagger: http://localhost:5080/swagger
- Health:  http://localhost:5080/health
- Dev admin login: `admin@realestate.local` / `Admin@12345` (from `appsettings.Development.json` → change it)

Connection string, JWT key and seed admin live in `src/RealEstate.Api/appsettings.Development.json`.
For production, supply them via environment variables or a secret store, e.g.
`ConnectionStrings__DefaultConnection`, `Jwt__Key` (≥ 32 chars), `Cors__AllowedOrigins__0`.

### 2. Frontend (http://localhost:4080)

```bash
cd frontend
npm install
npm start
```

API URL and site settings: `src/environments/environment.development.ts` (dev) / `environment.ts` (prod).

Production SSR build:

```bash
npm run build
NG_ALLOWED_HOSTS=www.yourdomain.com npm run serve:ssr:real-estate-web   # Node server on :4000
```

Add your production domain to `security.allowedHosts` in `angular.json` (or `NG_ALLOWED_HOSTS`),
otherwise Angular falls back to client-side rendering and SEO tags are lost.

## Database migrations

```bash
cd backend
dotnet ef migrations add <Name> --project src/RealEstate.Infrastructure --startup-project src/RealEstate.Api --output-dir Persistence/Migrations
dotnet ef database update      --project src/RealEstate.Infrastructure --startup-project src/RealEstate.Api
dotnet ef migrations script --idempotent --project src/RealEstate.Infrastructure --startup-project src/RealEstate.Api -o ../database/RealEstateDb.sql
```

## Business rules already enforced by the setup

| Rule | Where |
| ---- | ----- |
| Unique property code | Unique index `IX_Properties_PropertyCode` |
| Unique SEO slug | Unique index on `Properties.Slug` |
| Only one cover image per property | Filtered unique index `UX_PropertyImages_PropertyId_Cover` (`WHERE IsCover = 1`) |
| Soft delete for properties | `ISoftDelete` + `AuditableEntityInterceptor` + global query filter |
| Enquiry linked to property + customer | Required FKs on `Enquiries` (restrict delete) |
| Enquiries without an account | `Customer` records created from enquiries, matched on phone |
| Only Admin can access admin panel | `AdminOnly` policy (API) + `adminGuard` (Angular), admin routes client-rendered |
| Browse without login | Public routes are anonymous and server-rendered |

To be implemented in the feature services: hide `Sold` properties from the default public listing.

## SEO

- SSR for all public routes (`app.routes.server.ts`); admin is client-only; `/about-us` prerendered.
- SEO-friendly URLs: `/properties`, `/properties/:category`, `/property/:slug`, `/about-us`, `/contact-us`.
- `SeoService` sets title, description, canonical, Open Graph and Twitter tags per page.
- `public/robots.txt` disallows `/admin`.

## API endpoints

| Area | Public (anonymous) | Admin (`api/admin/...`, JWT) |
| ---- | ------------------ | ---------------------------- |
| Categories | `GET api/categories` (tree + counts), `GET api/categories/{slug}` | CRUD `categories` |
| Locations | `GET api/locations/states`, `GET api/locations/cities?stateId=`, `GET api/locations/cities/{id}/localities`, `GET api/locations/popular` | CRUD `states`; paged CRUD `cities?stateId=&search=`, `localities?cityId=&search=` |
| Amenities | `GET api/amenities` | CRUD `amenities` |
| Home page | `GET api/home` (settings, stats, home categories, search options, featured, latest, popular locations in one call) | — |
| Stats | `GET api/stats` (listed / sold properties, cities, localities; used by the About Us page) | — |
| Settings | `GET api/settings` (key → value) | `GET` / `PUT settings` (`{ values: { key: value } }`) |
| Budget ranges | `GET api/budget-ranges` | CRUD `budget-ranges` |
| Properties | `GET api/properties?q=&category=&city=&locality=&minPrice=&maxPrice=&bhk=&status=&sort=&page=` (Sold hidden unless `status=Sold`); `GET api/properties/{slug}` (details, images, amenities, similar; counts a view; 404 when unpublished); `GET api/search-options` (category tree, cities, budget ranges for the listing filters) | Paged CRUD `properties` (soft delete); `PUT properties/{id}/featured`, `PUT properties/featured/order` |
| Property images | — | `POST properties/{id}/images` (multipart `files`, `imageType`), `PUT …/images/{imageId}`, `PUT …/images/{imageId}/cover`, `PUT …/images/order`, `DELETE …/images/{imageId}` |
| Enquiries | `POST api/enquiries` (`General` / `SiteVisit` / `CallBack`; customer matched on phone or created; honeypot field `website`) | Paged `enquiries?search=&status=&type=&propertyId=&customerId=&from=&to=`; `GET enquiries/summary` (counts per status + unread messages); `GET`/`PUT`/`DELETE enquiries/{id}` (status, visit date, notes); `POST enquiries` (logged by the team: phone, walk-in…) |
| Customers | — | Paged `customers?search=`; `GET customers/{id}` (with enquiry history); `PUT customers/{id}` |
| Contact messages | `POST api/contact` (Contact Us form; honeypot field `website`) | Paged `contact-messages?search=&isRead=`; `PUT contact-messages/{id}/read`; `DELETE contact-messages/{id}` |
| Uploads | — | `POST uploads` (multipart `file`, `folder` = categories / cities / site) → `{ url }` |
| Dropdowns | — | `GET cities/options`, `GET localities/options?cityId=`, `GET properties/options` |

Public forms (`api/enquiries`, `api/contact`) share a rate limit of 10 submissions per 10 minutes per client IP. Behind a reverse proxy, enable forwarded headers (`UseForwardedHeaders`) so the limit applies per visitor rather than to the proxy's IP.
Timestamps are returned in UTC with a trailing `Z` (e.g. `2026-12-15T10:30:00Z`).

Errors are ProblemDetails: 400 validation, 404 not found, 409 conflict (duplicate slug or name, or a record still in use).
Lookups in use by properties (soft-deleted ones included) cannot be deleted: deactivate them instead.
Public property counts include only published properties that are not sold.

## Next steps

1. ~~Lookups API: categories, states/cities/localities, amenities (public GET + admin CRUD).~~ Done.
2. ~~Properties API: public search (filters, sort, pagination, exclude Sold) + admin CRUD.~~ Done.
3. ~~Image upload API (`IFileStorageService`), cover selection, reordering.~~ Done.
4. ~~Website settings API; home page and its admin pages (categories, locations, budget ranges,
   properties, featured, settings).~~ Done.
5. ~~Public property list (`/properties`, `/properties/{category}`) and property detail (`/property/{slug}`) pages.~~ Done.
6. ~~Enquiry module: website enquiry + Contact Us forms, admin enquiries (status workflow, notes, manual entry), contact messages, customers.~~ Done.
7. Admin pages for amenities; dashboard stats, reports. Email / WhatsApp notifications to the team on new enquiries.

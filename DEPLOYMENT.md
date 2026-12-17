# Deploying for free

The site runs on three free services. No paid plan is needed.

| Part | Free host | Address you get |
| ---- | --------- | --------------- |
| API, SQL Server database and uploaded photos | [MonsterASP.NET](https://www.monsterasp.net/ASP.NET-Freehosting/) free plan | `https://YOUR-API.runasp.net` |
| Public website + admin panel (Angular, server-rendered) | [Render](https://render.com) free web service | `https://real-estate-web.onrender.com` |
| Keeping the website awake + downtime alerts | [UptimeRobot](https://uptimerobot.com) free plan | — |

Why this split: the API needs SQL Server and a disk that keeps uploaded photos, which MonsterASP's free
plan provides (Render's disk is wiped on every restart). The website needs Node.js for server-side
rendering (search engines see full pages), which Render runs for free.

## Free plan limits (checked December 2026, may change)

| Service | Limit | What it means here |
| ------- | ----- | ------------------ |
| MonsterASP free | 1 website, 256 MB RAM, 5 GB disk, 1 SQL Server database of 1 GB, `runasp.net` subdomain only | Plenty for a small agency: about 15,000 photos at ~300 KB each. The API cannot use your own domain on this plan (visitors never see the API address, so this does not matter). |
| Render free | Sleeps after 15 minutes without visits (first visit then takes ~1 minute); 750 hours a month | UptimeRobot visits every 5 minutes so it never sleeps; one always-on service uses ~744 hours, within the allowance. Render's docs say free services are not meant for production, so move to a paid plan ($7/month) when the site matters to your business. |
| UptimeRobot free | 50 monitors, checks every 5 minutes | Two monitors are used. |

A custom domain (e.g. `www.yourcompany.in`) is the only thing that costs money (~₹800/year at any domain
registrar). Render gives it free HTTPS. It is optional.

---

## 1. Put the code on GitHub

Render deploys from GitHub. Commit and push the project (the repository already has a GitHub remote).
`appsettings.Production.json` is git-ignored, so your passwords never reach GitHub.

## 2. Create the API host and database (MonsterASP)

1. Sign up at monsterasp.net and choose the **Free** plan.
2. Create a **website**. Pick a subdomain, e.g. `syinfinity-api` → `https://syinfinity-api.runasp.net`.
   Make sure HTTPS is enabled for it in the control panel.
3. Create an **MSSQL database**. Note the server, database name, user and password (the panel shows a
   ready-made connection string).

## 3. Production settings for the API

1. Copy `backend/src/RealEstate.Api/appsettings.Production.example.json` to
   `backend/src/RealEstate.Api/appsettings.Production.json` (same folder).
2. Fill it in:
   - `ConnectionStrings:DefaultConnection`: from step 2.3. Keep `Encrypt=True;TrustServerCertificate=True`.
   - `Jwt:Key`: a long random secret. In Git Bash: `openssl rand -base64 48`
   - `Cors:AllowedOrigins`: the website address from step 6 (e.g. `https://real-estate-web.onrender.com`).
   - `SeedAdmin`: the email and password of the first admin account (created on the first start only).
   - Leave `Database:MigrateOnStartup` as `true`: on start-up the API creates or updates the tables and
     adds starter data (categories, amenities, budget ranges, website settings). It never overwrites data.

## 4. Publish the API

From the project root in Git Bash (the first line removes the previous build so no stale files are uploaded):

```bash
rm -rf publish/api
dotnet publish backend/src/RealEstate.Api -c Release -r win-x86 --self-contained false -p:SatelliteResourceLanguages=en -o publish/api
```

MonsterASP runs sites as 32-bit (`.NET … [x86]` in the panel), so the API is published for `win-x86`: the SQL Server
driver then sits in the main folder (no nested `runtimes` folders that browser uploads can miss) and the upload is
~50 files / 17 MB. Uploading `runtimes` incompletely shows up as *500.30* with *Could not load Microsoft.Data.SqlClient*.

Upload **the contents** of `publish/api` with MonsterASP's browser file manager, **WebFTP**
(https://webftp.monsterasp.net/mftp/). This is the method used for this project:

1. **Log in** to https://webftp.monsterasp.net/mftp/ with the FTP host, username and password from the
   MonsterASP control panel (your website → FTP details).
2. **Open the API folder**: the one that already contains `RealEstate.Api.dll`, `web.config` and
   `appsettings.Production.json` (on the very first deployment: the website's root folder).
3. **Take the API offline**: upload `publish/app_offline.htm` into that folder. It stops the API so its `.dll`
   files can be replaced (without it the upload fails with "file in use" or silently keeps old files).
   Wait ~10 seconds: `https://syinfinity-api.tryasp.net/health` now shows "The site is being updated".
   If the file is missing, create it:
   ```bash
   echo '<!doctype html><title>Updating</title><p>The site is being updated. Please try again in a minute.</p>' > publish/app_offline.htm
   ```
4. **Upload the new files**: open `publish/api` on your computer, select **all** files (Ctrl+A, ~48 files, no
   sub-folders) and drag them into the WebFTP folder. Upload the files, not the `api` folder itself. Choose
   **Overwrite / Replace all** when asked and wait until every file is done (keep the tab open).
   **Do not delete anything on the server**, especially the `uploads` folder (the photos).
5. **Bring the API back**: delete `app_offline.htm` from the server.
6. **Check it**:
   - `https://syinfinity-api.tryasp.net/health` → `Healthy` (the first request may take 5–10 seconds while the
     database is migrated and new settings are added),
   - `https://syinfinity-api.tryasp.net/api/sitemap` → JSON starting with `{"properties":[`,
   - the admin panel and a few property pages still work.

If something fails:

| Symptom | Fix |
| ------- | --- |
| *500.30* or a blank error page | A file did not upload: repeat steps 3–5 with all files. |
| `/health` still says "being updated" | `app_offline.htm` is still on the server: delete it. |
| Not sure the upload worked | Compare the date of `RealEstate.Api.dll` on the server with today's date. |

Uploaded photos live in `wwwroot/uploads` on the server. Publishing never includes or replaces that folder.

(Alternative: Visual Studio → right-click `RealEstate.Api` → Publish → Import the publish profile from the
MonsterASP control panel. Keep **"Remove additional files at destination" unticked**: ticking it deletes the photos.)

## 5. Point the website at the API

Edit `frontend/src/environments/environment.ts`:

```ts
siteName: 'SY Infinity',
siteUrl: 'https://real-estate-web.onrender.com',   // the website address (step 6)
apiUrl: 'https://YOUR-API.runasp.net/api',
assetsUrl: 'https://YOUR-API.runasp.net',
```

Commit and push.

## 6. Deploy the website (Render)

1. Sign up at render.com with your GitHub account.
2. **New → Blueprint**, choose this repository. Render reads `render.yaml` (repository root) and creates the
   free web service `real-estate-web`. Click **Apply**. The first build takes 5–10 minutes.
3. Open the service: its address is shown at the top. If Render had to change the name (e.g.
   `real-estate-web-a1b2.onrender.com`), update the address in three places:
   - Render → the service → **Environment** → `NG_ALLOWED_HOSTS` (host name only, no `https://`),
   - `siteUrl` in `environment.ts` (commit and push),
   - `Cors:AllowedOrigins` in `appsettings.Production.json` (publish the API again).

Every `git push` to the main branch redeploys the website automatically.

## 7. Keep it awake (UptimeRobot)

Create two free **HTTP(s)** monitors, interval 5 minutes:

- `https://real-estate-web.onrender.com/` keeps the website from sleeping,
- `https://YOUR-API.runasp.net/health` warns you by email if the API is down.

## 8. First login

Open `https://real-estate-web.onrender.com/admin`, sign in with the `SeedAdmin` email and password, then fill
in **Website Settings** (contact details, logo, About Us…), categories, locations and properties.

---

## Optional: copy your local data and photos

The production database starts with the starter data only. To bring over what you entered locally:

1. Deploy once (steps 1–4) so the API creates the tables.
2. In SQL Server Management Studio, connect to your local `RealEstateDb` → right-click → **Tasks → Generate
   Scripts** → all tables → **Advanced → Types of data to script: Data only** → save the script.
3. Connect SSMS to the MonsterASP database and run the script. (The starter rows the API created may clash
   with your local ones; if so, empty those tables in the production database first.)
4. Upload your local `backend/src/RealEstate.Api/wwwroot/uploads` folder with WebFTP (https://webftp.monsterasp.net/mftp/) to `wwwroot/uploads` on the server.

Starting fresh is simpler if your local data was only for testing.

## Updating the site later

- **Website**: `git push`. Render rebuilds automatically.
- **API**: `git push` once automatic deploys are set up (below). Otherwise `dotnet publish …` and upload with
  WebFTP (https://webftp.monsterasp.net/mftp/), see step 4. Database changes are applied on start-up.

### Automatic API deploys (GitHub Actions)

`.github/workflows/deploy-api.yml` publishes the API with Web Deploy whenever a push to `main` changes something
under `backend/`. It can also be started by hand: GitHub → **Actions** → **Deploy API to MonsterASP** → **Run workflow**.

One-time setup:

1. **Turn on Web Deploy**: MonsterASP control panel (https://admin.monsterasp.net) → **Websites** → your API site →
   **Deploy** → **Visual Studio access** card → switch **WebDeploy** to **Enabled**. The card shows Server, Site,
   Login and Password.
2. **Add the secrets**: GitHub repository → **Settings → Secrets and variables → Actions → New repository secret**:

   | Secret | Value (from the Visual Studio access card) |
   | --- | --- |
   | `WEBSITE_NAME` | Site, e.g. `site12345` |
   | `SERVER_COMPUTER_NAME` | `https://site12345.siteasp.net:8172` |
   | `SERVER_USERNAME` | Login, e.g. `site12345` |
   | `SERVER_PASSWORD` | Password |

3. Push to `main` (or use **Run workflow**) and watch the run on the **Actions** tab. The last step checks
   `https://syinfinity-api.tryasp.net/health`.

The deploy only adds and replaces files. It never deletes anything on the server, so the `uploads` folder and
`appsettings.Production.json` (which is not in git) stay as they are. If you change production settings, still
edit that file on the server with WebFTP. If a run fails during the copy step, the site can stay stopped: run the
workflow again, or start the site from the MonsterASP control panel.

## Using your own domain later

1. Buy a domain and add it in Render → the service → **Settings → Custom Domains** (follow the DNS
   instructions; HTTPS is automatic).
2. Add the host name to `NG_ALLOWED_HOSTS` (comma-separated, e.g. `real-estate-web.onrender.com,www.yourcompany.in`).
3. Set `siteUrl` in `environment.ts` to the new address and add it to `Cors:AllowedOrigins`; push and republish.

## Getting found on Google (once, after deploying)

The website already serves what search engines need: server-rendered pages, a unique title, description
and canonical URL per page, structured data (business, listings, breadcrumbs), `/robots.txt` and
`/sitemap.xml` (every listed property plus each type / city / locality page that has listings, e.g.
`/properties/apartment/in/ghaziabad/indirapuram`). What is left is done in the admin panel and Google's tools:

1. **Admin → Website Settings**: fill in *Contact details* (address, city, state, pincode, areas you serve,
   Google Business Profile link) exactly as on your Google Business Profile, and the *SEO* titles/descriptions.
2. **Google Search Console** (search.google.com/search-console): *Add property → URL prefix* → your website
   address → *HTML tag*. Paste the tag in **Website Settings → SEO → Google Search Console verification**,
   save, then click *Verify*. Then *Sitemaps* → submit `sitemap.xml`.
3. **Bing Webmaster Tools** (bing.com/webmasters): *Import from Google Search Console* (or use the meta tag
   setting the same way). Bing also feeds ChatGPT search and DuckDuckGo.
4. **Google Business Profile** (business.google.com): create and verify the business with the same name,
   address and phone as the website, and add the website link.

When you move to your own domain, change `siteUrl` (see above): the canonical URLs, sitemap and robots.txt follow it.
In Search Console add the new domain as a property and submit its sitemap again.

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| Website shows *Bad Request … Header "host" … is not allowed* | Add that host name to `NG_ALLOWED_HOSTS` on Render. |
| Pages load but show "We couldn't load…" / browser console shows a CORS error | The website address is missing from `Cors:AllowedOrigins`; add it and publish the API again. |
| Photos do not show | `assetsUrl` in `environment.ts` must be the API address without `/api`. |
| API shows *HTTP Error 500.30* | Usually a wrong connection string or a missing/short `Jwt:Key` (at least 32 characters). |
| Render build fails with *JavaScript heap out of memory* | In Render → Environment add `NODE_OPTIONS` = `--max-old-space-size=460` and redeploy. |
| Website is slow on the first visit | It was asleep: check the UptimeRobot monitor is running. |
| Pages work but "View source" shows an empty `<app-root></app-root>` (no server rendering) | `NG_TRUST_PROXY_HEADERS` is missing on Render (it is set in `render.yaml`): Angular falls back to client-side rendering when the host adds proxy headers it was not told to trust. |

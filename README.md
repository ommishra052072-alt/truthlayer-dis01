# TruthLayer DIS01

TruthLayer helps reviewers investigate disaster claims using retrieved articles, optional AI analysis and local report history. It is a research aid and cannot replace official emergency instructions.

## Start on Windows

Install Node.js 24 LTS. Open PowerShell in the project folder and run

```powershell
npm ci
npm run dev
```

Open the URL printed in PowerShell. The same command starts the interface and API. The server tries ports 5173 through 5183 without stopping other processes. To request a specific port use `npm run dev -- --port 5174`.

## What works

- Text claims and public HTTPS article URLs search Bing News RSS for related articles, with GDELT and Google News RSS as fallbacks. Article extraction can fail on paywalls, blocked sites or redirects.
- Screenshot OCR runs locally with bundled English, Hindi and Marathi Tesseract language data. Review the extracted text before submitting it. OCR cannot establish image authenticity.
- Optional Google Gemini analysis compares readable article text and returns citations and uncertainty. The application requires at least two cited source hosts for a directional assessment. Different hosts can still repeat the same story, so human review remains essential.
- Without an API key, sufficient readable evidence or a working provider, the result remains Unverified. There are no invented confidence scores.
- SQLite stores reports in `data/truthlayer.sqlite`. Search, status filters, approximate duplicate grouping, chronology and user-supplied map coordinates are available in the workspace.
- The language selector translates navigation, forms and common review labels. AI review can respond in the selected language when configured. Some technical labels and provider errors remain English.

## Optional AI configuration

Copy `.env.example` to `.env`, set `GEMINI_API_KEY` to your own key, and set `TRUTHLAYER_ENABLE_AI=true` to opt in. Optionally set `GEMINI_MODEL` to a model available to your account that supports Gemini structured outputs. The default is `gemini-3.5-flash-lite`. API calls may incur charges. Restart the server after editing the file.

Keep keys on the server. Never use a `VITE_` prefix for secrets. Search queries go to Bing, GDELT or Google News. When enabled, claim and retrieved article text go to Google Gemini. The form requests consent before submission. Avoid sensitive information.

## Architecture

- `src/App.jsx` and CSS provide the React workspace.
- `server/verify.mjs` handles verification and local API routes.
- `server/article.mjs` retrieves public HTTPS pages with DNS pinning, redirect validation and size limits.
- `server/search.mjs` searches for article leads.
- `server/analysis.mjs` performs optional structured AI review.
- `server/ocr.mjs` extracts screenshot text.
- `server/store.mjs` stores reports and groups similar claims.
- `server/start.mjs` serves the built application and API.

## Tests and production preview

```powershell
npm test
npm run build
npm start
```

Open http://127.0.0.1:4173 for the production server. `npm start` builds first. Set `PORT` to change its port. `TRUTHLAYER_DB` can point to a writable SQLite file. Node's SQLite module may print an experimental warning.

## Deployment

The included Dockerfile builds a local container. Build with `docker build -t truthlayer .` and run with `docker run --rm -p 127.0.0.1:4173:4173 -v truthlayer-data:/app/data truthlayer`. Supply secrets through your deployment's secret manager or an environment file. Keep the database volume private and backed up.

For a trusted reverse proxy, set `TRUTHLAYER_ALLOWED_HOSTS` to a comma-separated list of hostnames. The production server accepts localhost by default.

### Render protected demo

Create a Docker Web Service from the private GitHub repository. Render supplies the public hostname and PORT. The server requires a password on Render and accepts the Render hostname automatically. Set the following in the Render environment settings.

- `TRUTHLAYER_USERNAME` to a reviewer name and `TRUTHLAYER_PASSWORD` to a unique random password of at least 16 characters.
- `GEMINI_API_KEY` to your key and `TRUTHLAYER_ENABLE_AI` to `true` if you want AI review. Store the key as a secret.
- `TRUTHLAYER_DB` to `/app/data/truthlayer.sqlite`. Attach a persistent disk mounted at `/app/data` for durable reports. Render persistent disks require paid compute. Free services lose local SQLite data on restart or redeploy.
- Use `/healthz` as the health check path. The health endpoint contains no report data.

The shared password is intended for a small trusted demo. Use HTTPS and keep credentials private. Everyone with access can read all reports. A public multi-user release needs individual accounts, authorization, per-user isolation, durable quotas, monitoring and a privacy review. Never commit secrets. For other reverse proxies set `TRUTHLAYER_ALLOWED_HOSTS` to the accepted hostname and `TRUTHLAYER_REQUIRE_AUTH=true` to require protection.

## Demo

Choose Demo scenario on the overview. Review the hypothetical claim, acknowledge the search notice and analyse it. Open Incident intelligence to inspect saved reports, filters and possible duplicate groups. Use only user-supplied coordinates for map links. Internet access is required for source retrieval.


## Incident intelligence views

Open Incident intelligence to explore saved, non-demo reports with valid user-supplied coordinates. Click a map marker or report in the list to inspect it. Reports at identical coordinates share a marker. The default map uses bundled country boundaries and works offline. Loading optional OpenStreetMap street tiles shares the viewed area with OpenStreetMap.

Open a verification report to compare recorded source assessments across supporting, contradicting, contextual and unassessed columns. These are AI assessments when available and require human review. The timeline shows recorded submission and source dates, with related reports grouped using the existing similarity heuristic. These dates may differ from the actual incident time.
## Maps

The incident map uses bundled geographic boundaries by default. Select Street map to load OpenStreetMap tiles. This shares the viewed area with OpenStreetMap. Report locations are user-supplied and unverified. Use Pick on map in the verification form to set coordinates, then enter a location name.

Open in Google Maps works without a key and opens the selected coordinates in Google Maps. For the optional embedded Google Maps preview, create a separate Google Maps Platform key, enable Maps Embed API, and restrict the key to that API and your website HTTP referrers. Set GOOGLE_MAPS_EMBED_API_KEY in the server environment or Render environment settings. Include the deployed hostname and any local development origins in the referrer restrictions. The preview key is visible to the browser by design. Never use a Gemini key for this setting. Previewing a location sends its coordinates to Google.
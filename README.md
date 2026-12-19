# TruthLayer DIS01

TruthLayer is a disaster-news claim review workspace. It retrieves related articles, compares available evidence with optional Gemini analysis, and saves explainable reports for human review.

**TruthLayer is a research aid.** Results are advisory and should never replace official emergency instructions.

## Quick start on Windows

Install Node.js 24 LTS, then open PowerShell in the project folder.

```powershell
cd D:\TruthLayer_DIS01_Project\TruthLayer_DIS01
npm ci
npm run dev
```

Open the local URL printed in the terminal. The development command starts both the interface and API. It tries ports 5173–5183 if a port is occupied. Press Ctrl+C to stop it.

To request a specific port, run `npm run dev -- --port 5174`.

## Using TruthLayer

1. Choose **Verify a report** and select Text, URL or Image.
2. For an image, upload a screenshot or open the camera, capture a photo, and extract its text. Review the text before submitting.
3. Optionally add a location name and coordinates, or use the browser's location permission.
4. Read the consent notice, confirm it, and select **Analyse report**.
5. Review the status, evidence comparison, sources and uncertainty notes. Open **Report history** to revisit saved reports.

**Demo scenario** provides a historical example with text, a public article URL, a downloadable sample image and camera instructions. The demo is marked as such in history.

The incident workspace groups similar reports heuristically and shows recorded submission and source dates. Those dates can differ from the actual incident time. The day/night toggle is in the header.

## Verification and limitations

- Search uses Bing News RSS, then GDELT and Google News RSS where available. Results can be incomplete, blocked or unrelated.
- Public HTTPS article retrieval has network, size and redirect checks. Paywalls and publisher restrictions can prevent extraction.
- OCR runs locally on the server with bundled English, Hindi and Marathi language data. OCR cannot authenticate an image.
- Optional Gemini analysis uses retrieved readable text. A directional assessment requires at least two cited source hosts and additional evidence checks. Different hosts can still repeat the same story.
- Insufficient evidence, unavailable AI or missing configuration can leave a report **Unverified**. No confidence percentage is invented.
- Language support covers navigation and common labels. Some provider messages and technical details remain in English.

## Environment configuration

Copy the example file locally if you want to enable AI.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` in a text editor. Never commit it.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Primary server-side Gemini key |
| `GEMINI_BACKUP_API_KEY` | Optional fallback for selected primary API failures |
| `TRUTHLAYER_ENABLE_AI` | Set to `true` to enable Gemini review |
| `GEMINI_MODEL` | Model supporting structured output available to your account |
| `TRUTHLAYER_DB` | Optional SQLite database path |
| `PORT` | Production server port |
| `TRUTHLAYER_REQUIRE_AUTH` | Set to `true` to require shared demo access |
| `TRUTHLAYER_USERNAME` / `TRUTHLAYER_PASSWORD` | Shared demo credentials |
| `TRUTHLAYER_ALLOWED_HOSTS` | Comma-separated additional trusted hostnames |

Restart the server after editing environment settings. API usage may incur charges. Keep keys out of source code and never prefix secrets with `VITE_`.

Search queries are sent to search providers. When AI is enabled, the claim and retrieved article text can be sent to Google Gemini. Avoid sensitive information. Reports are stored in SQLite, normally at `data/truthlayer.sqlite`.

## Project structure

```text
src/                  React interface, styles and translations
server/
  dev.mjs             Development server and port selection
  start.mjs           Production HTTP server
  verify.mjs          Verification API and report workflow
  search.mjs          Article search and relevance filtering
  article.mjs         Safe public article retrieval
  analysis.mjs        Optional Gemini evidence analysis
  ocr.mjs             Image text extraction
  store.mjs           SQLite storage and similar-report grouping
  auth.mjs            Shared demo access protection
  *.test.mjs          Automated tests
Dockerfile            Container build
```

## Tests and production

```powershell
npm test
npm run build
npm start
```

Open http://127.0.0.1:4173 unless you configured another port. `npm start` builds first. Node may print an experimental SQLite warning.

## Render deployment

Create a Docker Web Service from the private GitHub repository. Set these values in Render's environment settings.

- `TRUTHLAYER_USERNAME` and `TRUTHLAYER_PASSWORD` for demo access. Use a unique password of at least 16 characters.
- `GEMINI_API_KEY` and `TRUTHLAYER_ENABLE_AI=true` if AI review is desired.
- `TRUTHLAYER_DB=/app/data/truthlayer.sqlite` for the container database location.

Use `/healthz` as the health check. Render supplies the port and hostname. Attach a persistent disk at `/app/data` if durable reports are required. Without persistent storage, reports can be lost on restart or redeploy.

The shared password is intended for a small trusted demo. A public multi-user deployment needs individual accounts, authorization, isolation, monitoring and a privacy review.

### Local Docker

```powershell
docker build -t truthlayer .
docker run --rm -p 127.0.0.1:4173:4173 -v truthlayer-data:/app/data truthlayer
```

Open http://127.0.0.1:4173. Supply optional settings through your deployment's secret manager or a private environment file. Keep the database volume private and backed up.
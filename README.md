# Status Page

A white-label **under development** and **maintenance** landing page. Configure branding and behaviour per customer via environment variables. Built by [HimoSoft](https://himosoft.com.bd).

## Features

- Two modes: `underdevelopment` and `maintenance`
- Live countdown to an estimated return time
- Customer branding: name, logo, website, support email
- Email obfuscation (encoded at build/runtime, not plain text in HTML)
- Optional **Powered by HimoSoft** footer
- Docker image with multi-arch publish to GHCR (`amd64` + `arm64`)

## Quick start (Docker Compose)

Edit `docker-compose.yml` and set your values under `environment:`:

```yaml
environment:
  COMPANY_NAME: "Acme Corporation"
  WEBSITE_URL: "https://www.acme.example"
  CONTACT_EMAIL: "support@acme.example"
  SITE_MODE: maintenance
  COMEBACK_AT: "2026-06-01T09:00:00+06:00"
```

Then:

```bash
docker compose up -d --build
```

Open **http://localhost:8080**

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `COMPANY_NAME` | Yes | Customer / site name shown in header and copy |
| `WEBSITE_URL` | No | Official website URL (shows “Visit Official Website” button) |
| `CONTACT_EMAIL` | No | Support email (obfuscated; revealed on click) |
| `LOGO_URL` | No | Customer logo image URL (PNG/SVG). Default icon if omitted |
| `SHOW_POWERED_BY` | No | `true` / `false` — show “Powered by HimoSoft” (default: `true`) |
| `SITE_MODE` | No | `underdevelopment` or `maintenance` (default: `underdevelopment`) |
| `COMEBACK_AT` | No | ISO 8601 datetime for countdown (omit to hide timer) |
| `PORT` | No | Server port inside container (default: `8080`) |

### Site modes

| Mode | When to use |
|------|-------------|
| `underdevelopment` | New site or major rebuild — not live yet |
| `maintenance` | Normally live site — temporary planned downtime |

### `COMEBACK_AT` examples

```env
COMEBACK_AT=2026-06-01T09:00:00+06:00
COMEBACK_AT=2026-06-01T03:00:00Z
```

## Local development (Node)

```bash
cp .env.example .env   # edit values
npm install
npm run dev            # http://localhost:3080
```

Regenerate static config after changing `.env`:

```bash
npm run build:config
```

## Docker

### Run with `docker run`

```bash
docker build -t status-page .

docker run -d -p 8080:8080 \
  -e COMPANY_NAME="Acme Corporation" \
  -e WEBSITE_URL="https://www.acme.example" \
  -e CONTACT_EMAIL="support@acme.example" \
  -e SITE_MODE=maintenance \
  -e COMEBACK_AT="2026-06-01T09:00:00+06:00" \
  -e SHOW_POWERED_BY=true \
  status-page
```

### Pull from GHCR

After pushing to GitHub, images are published to:

```text
ghcr.io/<owner>/<repository>:latest
```

Example:

```bash
docker pull ghcr.io/YOUR_GITHUB_USER/himosoft-under-development:latest

docker run -d -p 8080:8080 \
  -e COMPANY_NAME="Acme Corporation" \
  -e WEBSITE_URL="https://www.acme.example" \
  -e CONTACT_EMAIL="support@acme.example" \
  ghcr.io/YOUR_GITHUB_USER/himosoft-under-development:latest
```

To use GHCR in Compose, replace `build: .` with your image in `docker-compose.yml` (see commented example at the bottom of the file).

## CI / GHCR publish

Workflow: [`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml)

| Trigger | Result |
|---------|--------|
| Push to `main` / `master` | Build & push multi-arch image + `latest` tag |
| Tag `v*.*.*` | Semver tags |
| Pull request | Build only (no push) |
| Manual (`workflow_dispatch`) | Build & push on demand |

**Platforms:** `linux/amd64`, `linux/arm64`

Make the package public (if needed): GitHub → **Packages** → image → **Package settings** → Change visibility.

## Project structure

```text
public/           Static HTML, CSS, JS
scripts/          Config generator + dev server
docker-compose.yml
Dockerfile
```

`public/config.js` is generated at container start (or via `npm run build:config`) and should not be committed.

## Static hosting (without Docker)

```bash
cp .env.example .env
npm run build:config
# Deploy the public/ folder to any static host
```

Set env vars in your CI before `npm run build:config`, or run the generator with env vars exported.

## License

Proprietary — HimoSoft. All rights reserved.

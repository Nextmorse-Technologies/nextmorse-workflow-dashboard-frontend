# Nextmorse website + dashboard frontend

The public Nextmorse website (static site + React homepage widget) and the
React dashboard app. The website and the dashboard frontend stay separate:
each has its own `package.json`, its own source and its own build. Website
content lives in `data/website.sqlite` — the single source of truth; the
build scripts in `data/` regenerate the site from it.

## Local development

One command sets everything up and starts it:

```bash
./dev.sh
```

Before you run it, install: Git and a bash shell (macOS/Linux: the
built-in Terminal; Windows: Git Bash, which comes with Git for Windows,
or WSL), Node.js + npm, and Python 3.

It installs JS dependencies in `website/` and `dashboard-app/`; regenerates
the website data, head and body from `data/website.sqlite`; rebuilds the
homepage widget (`website/dist/maintenance-packages.js`); then serves the
static site at http://localhost:8080 and starts the dashboard app (Vite)
at http://localhost:5173. Stop with Ctrl-C. Safe to re-run.

The dashboard app talks to the Nextmorse Dashboard API — type the API base
URL and token in on its page. For the full stack, run the dashboard repo's
`./dev.sh` as well: the API runs on http://localhost:8000 there, the static
site here on 8080, so the two do not clash. Type http://localhost:8000 as
the API base URL in the dashboard app.

## Layout

- `index.html`, `login.html` and the other `.html` files at the root — the
  static site, served as-is (Netlify in production).
- `website/` — the homepage React widget (`src/pricing.jsx` →
  `dist/maintenance-packages.js`). `npm run build` rebuilds it;
  `npm run prebuild` regenerates its data from `data/website.sqlite`.
- `dashboard-app/` — the React dashboard client for the unified API
  (`/api/v1`). `npm run build` produces `dist/` for publishing.
- `data/` — the website database (`website.sqlite`) and the build scripts
  that generate the site from it.

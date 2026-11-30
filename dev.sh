#!/usr/bin/env bash
# Nextmorse website + dashboard frontend — one-command local development.
#
# Usage:
#   ./dev.sh
#
# What it does (all idempotent — safe to re-run):
#   1. Checks for Node, npm and python3.
#   2. Installs JS dependencies in website/ and dashboard-app/
#      (npm install) if node_modules/ is missing.
#   3. Regenerates the website data, head and body from
#      data/website.sqlite (npm run prebuild in website/) and rebuilds
#      the homepage widget (npm run build in website/).
#   4. Serves the static site at http://localhost:8080 and starts the
#      dashboard app (Vite) at http://localhost:5173.
#
# The dashboard app talks to the Nextmorse Dashboard API — type the API
# base URL and token in on its page. For the full stack, run the
# dashboard repo's ./dev.sh as well: the API runs on
# http://localhost:8000 there, the static site here on 8080, so the
# two do not clash. Type http://localhost:8000 as the API base URL
# in the dashboard app.
#
# To iterate on the homepage widget, edit website/src and re-run
# `npm run build` in website/.
#
# Stop with Ctrl-C (both servers stop together).
set -euo pipefail
cd "$(dirname "$0")"

need() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "error: $1 is not installed. Install it, then run ./dev.sh again." >&2
    exit 1
  fi
}

need node
need npm

# python3 is not on PATH on a stock Windows Python install (only
# `python` / `py` are); accept either, and use the one found.
if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "error: python3 (or python) is not installed. Install it, then run ./dev.sh again." >&2
  exit 1
fi

port_free() {
  $PY -c "import socket,sys; s=socket.socket(); s.settimeout(1); sys.exit(0 if s.connect_ex(('127.0.0.1', $1)) else 1)" 2>/dev/null
}

if ! port_free 8080; then
  echo "error: port 8080 is already in use (something is serving there). Stop it, then run ./dev.sh again." >&2
  exit 1
fi
if ! port_free 5173; then
  echo "error: port 5173 is already in use (a Vite dev server is running?). Stop it, then run ./dev.sh again." >&2
  exit 1
fi

if [ ! -d website/node_modules ]; then
  echo "== Installing JS dependencies (website) =="
  (cd website && npm install)
fi

if [ ! -d dashboard-app/node_modules ]; then
  echo "== Installing JS dependencies (dashboard-app) =="
  (cd dashboard-app && npm install)
fi

echo "== Regenerating website data from data/website.sqlite =="
(cd website && npm run prebuild)

echo "== Building the homepage widget =="
(cd website && npm run build)

echo
echo "== Starting Nextmorse website + dashboard frontend =="
echo "Website:   http://localhost:8080"
echo "Dashboard: http://localhost:5173"
echo "Stop with Ctrl-C."
echo

trap 'kill $(jobs -p) 2>/dev/null' EXIT
$PY -m http.server 8080 &
(cd dashboard-app && npm run dev) &
wait

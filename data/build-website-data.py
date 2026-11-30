#!/usr/bin/env python3
"""Build the React website data file from website.sqlite.

website.sqlite is the single source of truth for public website content.
This script reads it and generates website/src/websiteData.json,
which the React homepage (packages widget, and later the rest of the
homepage) imports. The generated JSON is committed to the repo, so the
site builds and deploys as fully static files — no API, no login, no
dashboard needed at runtime. The website's React lives in website/,
separate from the dashboard frontend (dashboard-app/) — this file
writes the data there, not into dashboard-app/.

Regenerate whenever website.sqlite changes:
    python3 data/build-website-data.py
then rebuild the widget (`npm run build` in website/).

It also EXTRACTS the media BLOBs: every image stored as a BLOB in
website.sqlite is written out to its path under the repo root (the
images/ files the static site serves are generated from the database,
so the files on disk always match the database — the database is the
single source of truth for media, not the files).

Reads:  data/website.sqlite (relative to the repo root, i.e. this file's parent)
Writes: website/src/websiteData.json
        (and the image files under the repo root, from the media BLOBs)
"""
import json, sqlite3, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent  # repo root (data/ is its child)
DB = ROOT / 'data' / 'website.sqlite'
OUT = ROOT / 'website' / 'src' / 'websiteData.json'

if not DB.exists():
    sys.exit(f'website.sqlite not found at {DB}')

con = sqlite3.connect(DB)
con.row_factory = sqlite3.Row

def rows(sql, args=()):
    return [dict(r) for r in con.execute(sql, args)]

# --- Maintenance packages (the 3 the homepage widget renders) ---
# Shape matches the old BUILTIN_PACKAGES in maintenancePackagesData.js
# exactly (id, name, description, monthlyNpr, yearlyNpr, monthlyUsd,
# yearlyUsd, featured, features) so the component needs no change
# beyond its import.
maintenance = []
for p in rows(
    "SELECT slug, name, description, monthly_price, yearly_price,"
    " monthly_usd, yearly_usd, featured FROM packages"
    " WHERE package_group = 'Web App Maintenance' AND status = 'published'"
    " ORDER BY sort_order"
):
    feats = [r['feature'] for r in rows(
        "SELECT feature FROM package_features"
        " WHERE package_id = (SELECT id FROM packages WHERE slug = ?)"
        " ORDER BY sort_order", (p['slug'],))]
    maintenance.append({
        'id': p['slug'],
        'name': p['name'],
        'description': p['description'],
        'monthlyNpr': p['monthly_price'],
        'yearlyNpr': p['yearly_price'],
        'monthlyUsd': p['monthly_usd'],
        'yearlyUsd': p['yearly_usd'],
        'featured': bool(p['featured']),
        'features': feats,
    })

# --- All packages (for completeness / later use) ---
all_packages = []
for p in rows(
    "SELECT slug, name, package_group, description, monthly_price,"
    " monthly_currency, yearly_price, yearly_currency, monthly_usd,"
    " yearly_usd, featured FROM packages WHERE status = 'published'"
    " ORDER BY package_group, sort_order"
):
    feats = [r['feature'] for r in rows(
        "SELECT feature FROM package_features"
        " WHERE package_id = (SELECT id FROM packages WHERE slug = ?)"
        " ORDER BY sort_order", (p['slug'],))]
    all_packages.append({
        'id': p['slug'],
        'name': p['name'],
        'group': p['package_group'],
        'description': p['description'],
        'monthlyPrice': p['monthly_price'],
        'monthlyCurrency': p['monthly_currency'],
        'yearlyPrice': p['yearly_price'],
        'yearlyCurrency': p['yearly_currency'],
        'monthlyUsd': p['monthly_usd'],
        'yearlyUsd': p['yearly_usd'],
        'featured': bool(p['featured']),
        'features': feats,
    })

# --- Services ---
services = [{
    'id': s['slug'],
    'name': s['name'],
    'shortDescription': s['short_description'],
    'description': s['description'],
    'icon': s['icon'],
} for s in rows(
    "SELECT slug, name, short_description, description, icon FROM services"
    " WHERE status = 'published' ORDER BY sort_order"
)]

# --- Site settings (key -> value) ---
site_settings = {r['key']: r['value'] for r in rows(
    "SELECT key, value FROM site_settings ORDER BY key")}

# --- Pages ---
pages = [{
    'id': pg['slug'],
    'url': pg['url'],
    'title': pg['title'],
    'metaTitle': pg['meta_title'],
    'metaDescription': pg['meta_description'],
    'h1': pg['h1'],
    'status': pg['status'],
} for pg in rows(
    "SELECT slug, url, title, meta_title, meta_description, h1, status"
    " FROM pages ORDER BY id"
)]

# --- Testimonials ---
testimonials = [{
    'id': tm['author_name'].lower().replace(' ', '-'),
    'authorName': tm['author_name'],
    'authorRole': tm['author_role'],
    'company': tm['company'],
    'quote': tm['quote'],
    'photoPath': tm['photo_path'],
} for tm in rows(
    "SELECT author_name, author_role, company, quote, photo_path"
    " FROM testimonials WHERE status = 'published' ORDER BY sort_order"
)]

# --- Menu items ---
# The top navigation: one item per homepage section, in page order
# (Home, Clients, About, Services, Values, Packages, Testimonials,
# Contact). The menu follows
# the same pattern as the maintenance packages — the built-in items live
# in website.sqlite (menu_items table) and are rendered from it; extra
# items can be added on the site itself when logged in (kept in the
# browser's localStorage, like added packages) — no separate admin panel.
menu_items = [{
    'id': mi['label'].lower().replace(' ', '-'),
    'label': mi['label'],
    'href': mi['href'],
} for mi in rows(
    "SELECT label, href"
    " FROM menu_items WHERE status = 'published' ORDER BY sort_order"
)]

# --- Media (metadata only — the binary stays in the database) ---
# The website's images live as BLOBs in website.sqlite (the media
# table). The JSON carries only metadata (path, type, size, where it
# is used) so React can reference an image by its path; the binary
# itself is NOT embedded in the JSON (that would make it ~13 MB).
# The extraction step below writes the BLOBs out to their paths.
media = [{
    'id': m['slug'],
    'path': m['path'],
    'filename': m['filename'],
    'mimeType': m['mime_type'],
    'sizeBytes': m['size_bytes'],
    'altText': m['alt_text'],
    'usedOn': m['used_on'],
} for m in rows(
    "SELECT slug, path, filename, mime_type, size_bytes, alt_text, used_on"
    " FROM media WHERE status = 'published' ORDER BY path"
)]

# --- Extract the media BLOBs to their files ---
# The image files the static site serves are generated from the
# database, so the files on disk always match the database. This
# writes every BLOB to its path under the repo root.
extracted = 0
for m in rows("SELECT path, data FROM media WHERE status = 'published'"):
    dest = ROOT / m['path']
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(m['data'])
    extracted += 1

data = {
    '_generated': 'Generated from data/website.sqlite by data/build-website-data.py — do not edit by hand.',
    'maintenancePackages': maintenance,
    'packages': all_packages,
    'services': services,
    'siteSettings': site_settings,
    'pages': pages,
    'testimonials': testimonials,
    'menuItems': menu_items,
    'media': media,
}

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
print(f'Wrote {OUT}')
print(f"  maintenancePackages: {len(maintenance)}")
print(f"  packages (all): {len(all_packages)}")
print(f"  services: {len(services)}")
print(f"  siteSettings: {len(site_settings)} keys")
print(f"  pages: {len(pages)}")
print(f"  testimonials: {len(testimonials)}")
print(f"  menuItems: {len(menu_items)}")
print(f"  media: {len(media)} files (metadata in JSON, {extracted} BLOBs extracted to their paths)")

# website.sqlite — public website data for nextmorse.com

A standalone SQLite file, separate from the dashboard's `database.sql`
(which holds the business records: invoices, receipts, clients).
This file holds ONLY publicly available data for advertisement: the
public-facing website content, with SEO fields on every item so the
website (and search engines) can read it.

## Files

- `website.sqlite` — the database (~10.2 MB, mostly the media BLOBs).
- `schema.sql` — the schema (12 tables + indexes).
- `build.py` — rebuilds `website.sqlite` from `schema.sql` + the
  inventoried site content. Run: `python3 build.py`.
- `build-website-data.py` — reads `website.sqlite` and generates
  `website/src/websiteData.json`, the data file the React
  homepage imports. Run: `python3 data/build-website-data.py`
  (from the repo root) whenever `website.sqlite` changes, then
  rebuild the widget (`npm run build` in `website/`).
  It also extracts the media BLOBs to their image files (see
  Media below). The generated JSON is committed to the repo, so
  the site builds and deploys as fully static files — no API, no
  login, no dashboard needed at runtime. The website's React lives
  in `website/`, separate from the dashboard frontend
  (`dashboard-app/`) — it imports nothing from the dashboard.

## How the React homepage reads from SQLite

`website.sqlite` is the single source of truth for public website
content. The React homepage does not hardcode that content — it
reads it from the SQLite file, through the generated
`website/src/websiteData.json`:

- **Packages:** the 3 Web App Maintenance packages (Basic /
  Standard / Premium Care, with their features from
  `package_features`) are generated into `maintenancePackages` in
  the JSON, and the `MaintenancePackages` component renders them
  from there. The generated data is verified identical to the
  previously hardcoded package data (same names, prices, features).
- **Services:** the 9 services (with their flaticon icon class,
  in homepage order) are generated into `services` in the JSON,
  and the `Services` component renders the homepage Services grid
  from there — the grid is no longer hardcoded HTML. Verified
  identical to the old static grid (same names, icons, order).
- **Site settings, pages:** also generated into the JSON
  (`siteSettings`, `pages`), ready for React to render as more of
  the homepage becomes React. The homepage's hero tagline, contact
  info and footer are still static HTML for now — they read from
  the same JSON once converted. (Note: the contact block's address
  and email in the static HTML differ from `site_settings` —
  "Shanti Niketan Marg, Gairidhara" and "letstalk@Nextmorse.com"
  vs "185 Kamal Marg, Kamalpokhari" and "nextmorse@gmail.com" —
  that needs Bijaya's word on which is right before converting.)
- **Not in SQLite yet:** the packages comparison table, the "what
  these packages cover" list, the benefits list and the terms list
  have no table in `website.sqlite` — they still live in
  `website/src/maintenancePackagesData.js` (from the PDF).
  If they are added to the SQLite file later, they can move into
  `websiteData.json` too. The `testimonials` table is empty (the
  site has no real testimonials yet), so the homepage's two
  testimonial quotes are still static HTML.

## No API — the website reads its data from website.sqlite

The website does NOT use an API. There is no API server, no
endpoint, no fetch, no network call between the website and its
data. The website reads its data directly from website.sqlite:

    website.sqlite  →  (data/build-website-data.py)  →  website/src/websiteData.json  →  (bundled into website/dist/maintenance-packages.js)  →  React

The React components (packages, services, testimonials) import
`websiteData.json` — a static data file generated from the
database. The widget bundle contains no `/api/` path, no fetch,
no dashboard URL and no API token (verified by the standalone
test). The build pulls fresh data automatically: `npm run build`
in `website/` runs a `prebuild` step that regenerates
`websiteData.json` from website.sqlite first, so the site always
serves the latest database. The generated JSON is committed, so
the site deploys as fully static files.

## Media — stored as BLOBs in this database

The website's media (images) lives in the `media` table as BLOBs,
not as separate files. The database is the single source of truth
for media: 91 images the live pages reference (10.03 MB total),
each with its path, filename, MIME type, size, and which pages use
it. Running `python3 data/build-website-data.py` extracts every
BLOB to its path under the repo root, so the image files the static
site serves are generated from the database and always match it
(verified: all 91 BLOBs match the files byte-for-byte). The
generated `websiteData.json` carries media metadata only (path,
type, size, used-on) — the binary is NOT embedded in the JSON,
so it stays small (37.8 KB). React can reference any image by its
path from `websiteData.media`.

## Tables and contents

| Table | Rows | What is in it |
|---|---|---|
| `pages` | 19 | Every public page (login.html excluded — dashboard login, not public content). Each has slug, URL, title, meta title, meta description, meta keywords, H1 and status. 18 published, 1 filler (`elements.html`, a template demo page). |
| `services` | 9 | Web Development, iOS Development, Android Development, Digital Marketing, Content Management, Hosting Services, Branding Services, SEO Services, Graphics Design — each with its flaticon icon class, in homepage order. |
| `packages` | 9 | 3 Web App Maintenance packages (Basic/Standard/Premium Care, NPR) + 6 template pricing plans (Basic/Standard/Professional × Digital Media Marketing and Web Development, USD). |
| `package_features` | 49 | Features for the 9 packages (19 maintenance + 30 template). |
| `blog_posts` | 6 | The 6 post titles from blog.html. Status `filler` — template titles, no real excerpts/bodies on the site yet. |
| `faqs` | 5 | The 5 questions + answers from faq.html. Status `filler` — the answers are generic template text. |
| `testimonials` | 2 | The 2 real client testimonials from the homepage (Dhruba Lamsal, Himal Mandap Journeys; Pawan Gyawali, nepalautotrader.com), with their avatar photo paths. Rendered by the React homepage from this table. |
| `menu_items` | 8 | The top navigation: one item per homepage section, in page order — Home (#top), Clients (#clients, the "Our Clients" logos strip), About (#about-us), Services (#service), Values (#value), Packages (#packages), Testimonials (#testimonials, the carousel), Contact (#contact). Rendered by the React homepage from this table. The menu follows the same pattern as the packages: built-in items live here; extra items can be added on the site when logged in (+Add in the nav, kept in the browser's localStorage) — no separate admin panel. |
| `team_members` | 0 | Empty — the site lists roles but no real names yet. |
| `case_studies` | 0 | Empty — no real case studies on the site yet. |
| `site_settings` | 13 | Company info: name, tagline, founded 2010, phones, emails, address — current HQ (Shanti Niketan Marg, Gairidhara, Kathmandu) + Canada office address/phone (71 Braswell Bay, Winnipeg, Manitoba R3X 2B6, +1 431 688-7717), city, country, 4IN principles. The homepage contact block renders both offices from this table. The old Kamal Marg, Kamalpokhari address is NOT in the database (it was the old office). |
| `media` | 91 | Every image the live pages reference, stored as BLOBs (10.03 MB total) — path, filename, MIME type, size, used-on. The image files are generated from these BLOBs. |

## Status values

- `published` — real, live content.
- `filler` — the page/item exists on the site but its text is still
  template filler, not real Nextmorse content. Filler rows are kept
  so the site's current state is recorded, and so they can be
  replaced with real content without a schema change.

## SEO note

Most pages on the site still carry the generic template `<title>`
("Hi-soft - IT Solutions and Services Company HTML5 Template").
The `meta_title` / `meta_description` / `meta_keywords` in `pages`
are written from each page's actual content — that is the SEO
improvement this file exists for. When the site reads from this
file, each page gets a unique, descriptive title and description.

## Verification

- `PRAGMA integrity_check` — ok.
- `PRAGMA foreign_key_check` — no violations.
- Maintenance package prices and features cross-checked against
  `website/src/maintenancePackagesData.js` — exact match.

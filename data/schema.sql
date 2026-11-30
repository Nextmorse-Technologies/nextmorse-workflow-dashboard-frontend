-- website.sqlite — the public website data for nextmorse.com.
-- A standalone SQLite file, separate from the dashboard's database.sql
-- (which holds the business records: invoices, receipts, clients).
-- This file holds ONLY publicly available data for advertisement:
-- the public-facing website content, with SEO fields on every item
-- so the website (and search engines) can read it.
--
-- Status values: 'published' = real, live content; 'filler' = the
-- page/item exists on the site but its text is still template filler,
-- not real Nextmorse content. Filler rows are kept so the site's
-- current state is recorded, and so they can be replaced with real
-- content without a schema change.

CREATE TABLE pages (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  meta_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  meta_keywords TEXT,
  h1 TEXT,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE services (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_description TEXT,
  description TEXT,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  meta_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE packages (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  package_group TEXT NOT NULL,
  description TEXT,
  monthly_price REAL,
  monthly_currency TEXT,
  yearly_price REAL,
  yearly_currency TEXT,
  monthly_usd REAL,
  yearly_usd REAL,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  meta_title TEXT,
  meta_description TEXT,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE package_features (
  id INTEGER PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES packages(id),
  feature TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE blog_posts (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT,
  body TEXT,
  author TEXT,
  category TEXT,
  published_date TEXT,
  meta_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE faqs (
  id INTEGER PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE testimonials (
  id INTEGER PRIMARY KEY,
  author_name TEXT NOT NULL,
  author_role TEXT,
  company TEXT,
  quote TEXT NOT NULL,
  photo_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

/* Menu — the website's top navigation items. The menu follows the
 * same pattern as the maintenance packages: the built-in items live
 * here in the database (and are rendered from it), and extra items
 * can be added on the site itself when logged in (kept in the
 * browser's localStorage, like added packages) — no separate admin
 * panel for the menu. */
CREATE TABLE menu_items (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE team_members (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  bio TEXT,
  photo TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE case_studies (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client TEXT,
  summary TEXT,
  meta_title TEXT,
  meta_description TEXT,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT
);

/* Homepage content — every section of the single-page homepage,
 * driven from the database (Bijaya, 30 Nov 2026: everything on the
 * homepage goes to the database). The body builder
 * (data/build-website-body.py) reads these tables and writes the
 * content into index.html between markers. The clients table holds
 * the 8 displayed clients (the carousel items); the 7th row is a
 * placeholder slot (blank logo, link "#"), not a real client. The
 * homepage_text table holds the one-off texts (hero, headings,
 * buttons, footer, social links, contact form) as key/value rows. */
CREATE TABLE clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  logo_path TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE process_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  step_number INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE about_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  image_path TEXT NOT NULL DEFAULT '',
  link_href TEXT NOT NULL DEFAULT '',
  link_text TEXT NOT NULL DEFAULT '',
  layout TEXT NOT NULL DEFAULT 'image',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE homepage_text (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE INDEX idx_packages_group ON packages(package_group);
CREATE INDEX idx_package_features_package ON package_features(package_id);
CREATE INDEX idx_pages_status ON pages(status);
CREATE INDEX idx_blog_posts_status ON blog_posts(status);

/* Media — the website's images and other media, stored as BLOBs in
 * this database (the website's own database), NOT as separate files.
 * The database is the single source of truth for media: the image
 * files the static site serves are generated from these BLOBs by
 * the build (data/build-website-data.py extracts them), so the
 * files on disk always match the database. */
CREATE TABLE media (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  path TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  data BLOB NOT NULL,
  size_bytes INTEGER NOT NULL,
  alt_text TEXT,
  width INTEGER,
  height INTEGER,
  used_on TEXT,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE INDEX idx_media_path ON media(path);
CREATE INDEX idx_media_status ON media(status);

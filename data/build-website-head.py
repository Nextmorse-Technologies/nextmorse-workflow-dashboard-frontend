#!/usr/bin/env python3
"""Build the homepage <head> SEO block from website.sqlite.

The database is the source of truth for the homepage meta (Secretary
leads the SEO values; Bijaya has the final word). This script reads
the homepage row of the `pages` table (meta_title, meta_description,
meta_keywords) and the company facts in `site_settings`, then writes
the SEO tags into index.html's <head>, between the
<!-- SEO:BEGIN --> and <!-- SEO:END --> markers.

Generated tags (homepage only — the other pages were deleted):
  title, description, keywords, author, robots, canonical,
  Open Graph (type/title/description/url/image/site_name/locale),
  Twitter (card/title/description/image),
  JSON-LD Organization + LocalBusiness.

Fixed values (Bijaya's word, not in the database):
  - author: "Nextmorse"
  - canonical / og:url / og:image base: the Netlify URL
    https://stalwart-clafoutis-cd0ffe.netlify.app/ (for now — Bijaya
    will put the build version at nextmorse.com later, when the
    project is finished, and then these switch back).
  - og:image: the logo (images/nextmorselogo.png) at the Netlify URL.
    (Whether to use a designed social card instead is still open.)
  - telephone: the WhatsApp number +977 984-3714666 (Bijaya's word).
    The Canada phone stays in the contact block, but the published
    phone in meta/JSON-LD is the WhatsApp number.
  - foundingDate: 2017-11-02 (incorporation, 2 Nov 2017).
  - sameAs: LinkedIn + Facebook (verified). Instagram/X are not
    included until their URLs are confirmed — do not guess them.
  - No client names in the JSON-LD (only the clients currently
    displayed are approved, and they are not named in structured
    data until Bijaya says which may be named).

Usage: run from anywhere; paths resolve relative to this file.
  python3 data/build-website-head.py
Idempotent: running it twice gives the same index.html.
"""

import argparse
import html
import json
import re
import sqlite3
import sys
from pathlib import Path

# Fallbacks for the SEO config (used only when the database does
# not have the site_settings keys yet — an older database). The
# values themselves live in site_settings (Bijaya, 30 Nov 2026:
# all SEO content comes from the database, not hardcoded in the
# pages), and the head builder reads them from there. To change
# one, update the site_settings row and re-run — no code change.
# The base URL is the Netlify URL for now (Bijaya, 30 Nov 2026);
# when the project is finished and the build version goes to
# nextmorse.com, change the base_url row to https://nextmorse.com/
# and re-run.
BASE_URL = "https://stalwart-clafoutis-cd0ffe.netlify.app"
AUTHOR = "Nextmorse"  # Bijaya's word — not "Nextmorse Technologies".
OG_IMAGE_PATH = "images/nextmorselogo.png"
ROBOTS = "index, follow"
FOUNDING_DATE = "2017-11-02"  # incorporation, 2 Nov 2017 (paper fact)

DATA_DIR = Path(__file__).resolve().parent
REPO_ROOT = DATA_DIR.parent
DB_PATH = DATA_DIR / "website.sqlite"
INDEX_PATH = REPO_ROOT / "index.html"

BEGIN = "<!-- SEO:BEGIN -->"
END = "<!-- SEO:END -->"


def esc(value):
    """Escape a value for an HTML attribute (double-quoted)."""
    return html.escape(str(value), quote=True)


def split_hq_address(addr):
    """'Shanti Niketan Marg, Gairidhara, Kathmandu' -> street/locality."""
    parts = [p.strip() for p in addr.split(",")]
    if len(parts) >= 3:
        return ", ".join(parts[:-1]), parts[-1], "NP"
    return addr, "", "NP"


def split_canada_address(addr):
    """'71 Braswell Bay, Winnipeg, Manitoba R3X 2B6, Canada' -> parts."""
    parts = [p.strip() for p in addr.split(",")]
    if len(parts) >= 4:
        street, locality = parts[0], parts[1]
        # "Manitoba R3X 2B6" -> region "Manitoba", postal "R3X 2B6".
        m = re.match(r"^([A-Za-z ]+?)\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$",
                     parts[2])
        if m:
            return street, locality, m.group(1).strip(), m.group(2), "CA"
        return street, locality, parts[2], "", "CA"
    return addr, "", "", "", "CA"


def social_links(db):
    """JSON-LD sameAs: the social profiles, from homepage_text (the
    same source as the footer icons, so they agree). Order: LinkedIn,
    Facebook, Instagram, X; only non-empty links are included.
    Falls back to the hardcoded LinkedIn + Facebook if the
    homepage_text table is not there yet (old database)."""
    fallback = [
        "https://www.linkedin.com/company/nextmorse-technologies",
        "https://www.facebook.com/nextmorsetech",
    ]
    try:
        rows = dict(db.execute(
            "SELECT key, value FROM homepage_text WHERE status='published'"))
    except sqlite3.OperationalError:
        return fallback
    links = []
    for key in ("social.linkedin", "social.facebook",
                "social.instagram", "social.x"):
        url = (rows.get(key) or "").strip()
        if url:
            links.append(url)
    return links or fallback


def build_seo_block(db):
    settings = dict(db.execute(
        "SELECT key, value FROM site_settings").fetchall())
    home = db.execute(
        "SELECT meta_title, meta_description, meta_keywords "
        "FROM pages WHERE slug = 'home'").fetchone()
    if home is None:
        raise SystemExit("pages table has no 'home' row")
    title, description, keywords = home
    services = [r[0] for r in db.execute(
        "SELECT name FROM services WHERE status = 'published' "
        "ORDER BY sort_order, id").fetchall()]

    site_name = settings.get("site_name", "Nextmorse Technologies")
    # og:site_name is "Nextmorse Technologies" (no "Pvt. Ltd.").
    og_site_name = site_name.replace(" Pvt. Ltd.", "").strip()
    hq_street, hq_locality, hq_country = split_hq_address(
        settings.get("address", ""))
    ca_street, ca_locality, ca_region, ca_postal, ca_country = (
        split_canada_address(settings.get("address_canada", "")))
    email = settings.get("email_contact") or settings.get("email", "")
    phone = settings.get("phone_primary", "")
    # SEO content comes from the database (Bijaya, 30 Nov 2026), not
    # hardcoded in the pages. These site_settings keys hold it; each
    # falls back to the constant below when the key is missing (an
    # older database, before the keys were added).
    base_url = settings.get("base_url", BASE_URL).rstrip("/")
    author = settings.get("author", AUTHOR)
    robots = settings.get("robots", ROBOTS)
    og_image_path = settings.get("og_image", OG_IMAGE_PATH)
    founding_date = settings.get("founding_date", FOUNDING_DATE)
    og_image = f"{base_url}/{og_image_path}"
    logo = og_image

    lines = []
    lines.append(f'    <title>{esc(title)}</title>')
    lines.append(f'    <meta name="description" content="{esc(description)}" />')
    lines.append(f'    <meta name="keywords" content="{esc(keywords)}" />')
    lines.append(f'    <meta name="author" content="{esc(author)}" />')
    lines.append(f'    <meta name="robots" content="{esc(robots)}" />')
    lines.append(f'    <link rel="canonical" href="{esc(base_url)}/" />')
    lines.append('    <meta property="og:type" content="website" />')
    lines.append(f'    <meta property="og:title" content="{esc(title)}" />')
    lines.append(f'    <meta property="og:description" content="{esc(description)}" />')
    lines.append(f'    <meta property="og:url" content="{esc(base_url)}/" />')
    lines.append(f'    <meta property="og:image" content="{esc(og_image)}" />')
    lines.append(f'    <meta property="og:site_name" content="{esc(og_site_name)}" />')
    lines.append('    <meta property="og:locale" content="en_US" />')
    lines.append('    <meta name="twitter:card" content="summary_large_image" />')
    lines.append(f'    <meta name="twitter:title" content="{esc(title)}" />')
    lines.append(f'    <meta name="twitter:description" content="{esc(description)}" />')
    lines.append(f'    <meta name="twitter:image" content="{esc(og_image)}" />')

    ld = {
        "@context": "https://schema.org",
        "@type": ["Organization", "LocalBusiness"],
        "name": site_name,
        "url": f"{base_url}/",
        "logo": logo,
        "description": description,
        "foundingDate": founding_date,
        "address": [
            {
                "@type": "PostalAddress",
                "streetAddress": hq_street,
                "addressLocality": hq_locality,
                "addressCountry": hq_country,
            },
            {
                "@type": "PostalAddress",
                "streetAddress": ca_street,
                "addressLocality": ca_locality,
                "addressRegion": ca_region,
                "postalCode": ca_postal,
                "addressCountry": ca_country,
            },
        ],
        "telephone": phone,
        "email": email,
        # sameAs: the social profiles, from homepage_text (the same
        # source as the footer icons, so they agree). Falls back to
        # the hardcoded LinkedIn + Facebook if the homepage_text
        # table is not there yet (old database).
        "sameAs": social_links(db),
        "makesOffer": [
            {"@type": "Service", "name": name} for name in services
        ],
    }
    ld_text = json.dumps(ld, indent=2, ensure_ascii=False)
    lines.append('    <script type="application/ld+json">')
    lines.append(ld_text)
    lines.append('    </script>')
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=str(DB_PATH))
    ap.add_argument("--html", default=str(INDEX_PATH))
    args = ap.parse_args()
    db_path = Path(args.db)
    index_path = Path(args.html)
    if not db_path.exists():
        raise SystemExit(f"database not found: {db_path}")
    if not index_path.exists():
        raise SystemExit(f"index.html not found: {index_path}")
    with sqlite3.connect(db_path) as db:
        block = build_seo_block(db)
    text = index_path.read_text(encoding="utf-8")
    if BEGIN not in text or END not in text:
        raise SystemExit(
            f"{index_path} has no {BEGIN} / {END} markers — "
            "add them around the SEO tags in <head> first.")
    pattern = re.compile(
        re.escape(BEGIN) + r".*?" + re.escape(END), re.DOTALL)
    new_text, n = pattern.subn(f"{BEGIN}\n{block}\n    {END}", text, count=1)
    if n != 1:
        raise SystemExit("could not replace the SEO block (expected 1 match)")
    if new_text == text:
        print("index.html head already up to date (no change).")
        return
    index_path.write_text(new_text, encoding="utf-8")
    print(f"wrote SEO block into {index_path} "
          f"(title, description, keywords, author, robots, canonical, "
          f"OG, Twitter, JSON-LD).")


if __name__ == "__main__":
    main()

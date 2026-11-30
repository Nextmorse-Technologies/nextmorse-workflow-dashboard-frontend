#!/usr/bin/env python3
"""Build the homepage body from website.sqlite into index.html.

Reads the homepage-content tables (clients, process_steps,
about_cards, homepage_text) plus site_settings, and writes the
content into index.html's <body> between markers, so the homepage
renders from the database (Bijaya, 30 Nov 2026: everything on the
homepage goes to the database). Same pattern as data/build-website-
head.py, which does the <head>.

Regions (markers are HTML comments, invisible on the page):
  HERO            the banner H1 / subheading / button
  CLIENTS-TITLE   the "Our Clients" heading
  CLIENTS         the 8 carousel items (from the clients table)
  CLIENTS-JOIN    the "Join the List" button
  ABOUT-HEADER    the "Established in" counter + the About H2
  ABOUT-CARDS     the 3 About feature cards
  SERVICES-HEADING the Services H2 + lead
  VALUES-INTRO    the Values H2 + lead + button
  VALUES-STEPS    the 5 process steps
  TESTIMONIALS-HEADING the "Testimonials" H2
  CONTACT-HEADING the Contact H2 + lead
  CONTACT-FORM    the whole FormKeep contact form (action, labels,
                  submit button) — the form's action, field labels
                  and button text all come from homepage_text
  FOOTER-SOCIAL   the footer social icons (non-empty links only)
  FOOTER-COPYRIGHT the "All Rights Reserved" text

One value lives in an attribute, not between markers, so it is
replaced by targeted substitution:
  hero.background_image -> the banner <section> style attribute
  (the banner section is the only <section class="banner">, and the
  substitution is a no-op when the URL already matches, so it is
  idempotent)

Usage:
  python3 data/build-website-body.py [--db PATH] [--html PATH]
Defaults: --db data/website.sqlite, --html index.html (repo root).
Idempotent: re-running with the same database produces the same
index.html. Text content is escaped for &, <, > only (apostrophes
stay as-is, matching the original HTML); attribute values are
escaped for &, <, >, " and '.
"""
import argparse
import html
import re
import sqlite3
import sys
from pathlib import Path

# Resolve the defaults relative to THIS script (data/), not the
# current working directory — the prebuild runs this script from
# website/, so a CWD-relative "data/website.sqlite" would point at
# website/data/website.sqlite (which does not exist) and crash.
# The other builders (build-website-data.py, build-website-head.py)
# resolve the same way. Explicit --db / --html are used as given.
DATA_DIR = Path(__file__).resolve().parent
REPO_ROOT = DATA_DIR.parent
DEFAULT_DB = str(DATA_DIR / "website.sqlite")
DEFAULT_HTML = str(REPO_ROOT / "index.html")

REGIONS = [
    "HERO", "CLIENTS-TITLE", "CLIENTS", "CLIENTS-JOIN",
    "ABOUT-HEADER", "ABOUT-CARDS", "SERVICES-HEADING",
    "VALUES-INTRO", "VALUES-STEPS", "TESTIMONIALS-HEADING",
    "CONTACT-HEADING", "CONTACT-FORM", "FOOTER-SOCIAL",
    "FOOTER-COPYRIGHT",
]

# (key, font-awesome icon class) in footer display order.
SOCIAL_ICONS = [
    ("social.facebook", "fab fa-facebook-f fa-2x"),
    ("social.linkedin", "fab fa-linkedin-in fa-2x"),
    ("social.instagram", "fab fa-instagram fa-2x"),
    ("social.x", "fab fa-x-twitter fa-2x"),
]


def esc_text(text):
    """Escape text content: &, <, > only (apostrophes stay as-is)."""
    return html.escape(text, quote=False)


def esc_attr(text):
    """Escape an attribute value: &, <, >, " and '."""
    return html.escape(text, quote=True)


def build_region(name, db):
    """Generate the HTML for one marked region from the database."""
    text = dict(db.execute(
        "SELECT key, value FROM homepage_text WHERE status='published'"))
    if name == "HERO":
        return (
            f'<h1><span class="text-stroke-white ">{esc_text(text["hero.heading_1"])}</span> '
            f'<span class="font-large">{esc_text(text["hero.heading_2"])}</span></h1>\n'
            f'            <h6>{esc_text(text["hero.subheading"])}</h6>\n'
            f'            <a href="{esc_attr(text["hero.button_href"])}" class="btn btn-white btn-round">'
            f'{esc_text(text["hero.button_text"])}<i class="fas fa-arrow-right pl-3"></i></a>'
        )
    if name == "CLIENTS-TITLE":
        return f'<h5 class="text-white">{esc_text(text["clients.title"])}</h5>'
    if name == "CLIENTS":
        items = []
        for (url, logo) in db.execute(
                "SELECT website_url, logo_path FROM clients "
                "WHERE status IN ('published', 'placeholder') "
                "ORDER BY sort_order"):
            items.append(
                f'                  <div class="item">\n'
                f'                   <a href="{esc_attr(url)}" target="_blank"> '
                f'<img class="img-fluid center-block mx-auto" src="{esc_attr(logo)}" alt=""></a>\n'
                f'                  </div>')
        return "\n".join(items)
    if name == "CLIENTS-JOIN":
        return (
            f'<a href="{esc_attr(text["clients.join_button_href"])}" class="btn btn-primary-round btn-round text-white">'
            f'{esc_text(text["clients.join_button_text"])}<i class="fas fa-arrow-right pl-3"></i></a>'
        )
    if name == "ABOUT-HEADER":
        year = db.execute(
            "SELECT value FROM site_settings WHERE key='founded_year'"
        ).fetchone()[0]
        return (
            f'              <div class="mr-4">\n'
            f'                <p class="mb-0">{esc_text(text["about.established_label"])}</p>\n'
            f'                <h3 class="display-3 font-weight-bold text-primary mb-0">{esc_text(year)}</h3>\n'
            f'              </div>\n'
            f'              <div class="mr-3">\n'
            f'                <h2 class="mb-3 mb-lg-0">{esc_text(text["about.heading"])}</h2>\n'
            f'              </div>'
        )
    if name == "ABOUT-CARDS":
        cards = []
        for (title, body, image, href, link_text, layout) in db.execute(
                "SELECT title, text, image_path, link_href, link_text, layout "
                "FROM about_cards WHERE status='published' ORDER BY sort_order"):
            if layout == "image":
                link = (f'\n                <a href="{esc_attr(href)}" class="icon-btn">'
                        f'<i class="fas fa-long-arrow-alt-right"></i></a>'
                        if href else "")
                cards.append(
                    f'          <div class="col-lg-4 col-md-4 mb-4 mb-lg-0">\n'
                    f'            <div class="feature-info feature-info-style-07">\n'
                    f'              <div class="feature-info-img">\n'
                    f'                <img class="img-fluid" src="{esc_attr(image)}" alt="">\n'
                    f'              </div>\n'
                    f'              <div class="feature-info-content">\n'
                    f'                <h4 class="feature-info-title mb-2">{esc_text(title)}</h4>\n'
                    f'                <p>{esc_text(body)}</p>\n'
                    f'{link}\n'
                    f'              </div>\n'
                    f'            </div>\n'
                    f'          </div>')
            else:
                cards.append(
                    f'          <div class="col-lg-4 col-md-4">\n'
                    f'            <div class="mb-4">\n'
                    f'              <div class="background-border-top"></div>\n'
                    f'              <div class="p-4">\n'
                    f'                <h4 class="text-primary">{esc_text(title)}</h4>\n'
                    f'                <p class="mb-3">{esc_text(body)}</p>\n'
                    f'                <a class="btn btn-link text-dark" href="{esc_attr(href)}" >'
                    f'{esc_text(link_text)}<i class="fas fa-arrow-right pl-3"></i></a>\n'
                    f'              </div>\n'
                    f'            </div>\n'
                    f'          </div>')
        return "\n".join(cards)
    if name == "SERVICES-HEADING":
        return (
            f'<h2 class="text-white">{esc_text(text["services.heading"])}</h2>\n'
            f'              <p class="lead text-white">{esc_text(text["services.lead"])}</p>'
        )
    if name == "VALUES-INTRO":
        return (
            f'<h2 class="text-white">{esc_text(text["values.heading"])}</h2>\n'
            f'              <p class="text-white mb-4 mb-md-5">{esc_text(text["values.lead"])}</p>\n'
            f'              <a href="{esc_attr(text["values.button_href"])}" class="btn btn-primary-round btn-round text-white">'
            f'{esc_text(text["values.button_text"])}<i class="fas fa-arrow-right pl-3"></i></a>'
        )
    if name == "VALUES-STEPS":
        steps = []
        for (num, title, desc) in db.execute(
                "SELECT step_number, title, description FROM process_steps "
                "WHERE status='published' ORDER BY sort_order"):
            steps.append(
                f'                <div class="feature-info-item">\n'
                f'                  <div class="feature-info-number"><span>{num:02d}</span></div>\n'
                f'                  <div class="feature-info-content">\n'
                f'                    <h5 class="mb-3 feature-info-title text-white">{esc_text(title)}</h5>\n'
                f'                    <p class="mb-0">\n'
                f'                      {esc_text(desc)}\n'
                f'                    </p>\n'
                f'                  </div>\n'
                f'                </div>')
        return "\n".join(steps)
    if name == "TESTIMONIALS-HEADING":
        return f'<h2>{esc_text(text["testimonials.heading"])}</h2>'
    if name == "CONTACT-HEADING":
        return (
            f'<h2 class="text-white">{esc_text(text["contact.heading"])}</h2>\n'
            f'                      <p class="lead text-white">{esc_text(text["contact.lead"])}</p>'
        )
    if name == "CONTACT-FORM":
        # The whole FormKeep form, generated from homepage_text.
        # Field order: Name, Email, Subject, Message, then submit.
        return (
            f'<form action="{esc_attr(text["contact.form_action"])}" accept-charset="UTF-8" enctype="multipart/form-data" method="POST">\n'
            f'                        <div class="form-row">\n'
            f'                          <div class="col-md-6 mb-4">\n'
            f'                            <label class="inp">\n'
            f'                              <input class="form-control" type="text" placeholder="&nbsp;" id="name" name="name">\n'
            f'                              <span class="label">{esc_text(text["contact.form_label_name"])}</span>\n'
            f'                              <span class="border"></span>\n'
            f'                            </label>\n'
            f'                          </div>\n'
            f'                          <div class="col-md-6 mb-4">\n'
            f'                            <label class="inp">\n'
            f'                              \n'
            f'                              <input class="form-control" placeholder="&nbsp;" type="email" id="email-address" name="email">\n'
            f'                              <span class="label">{esc_text(text["contact.form_label_email"])}</span>\n'
            f'                              <span class="border"></span>\n'
            f'                            </label>\n'
            f'                          </div>\n'
            f'                          <div class="col-12 mb-4">\n'
            f'                            <label class="inp">\n'
            f'                              <input class="form-control" type="text" placeholder="&nbsp;" id="subject" name="subject">\n'
            f'                              <span class="label">{esc_text(text["contact.form_label_subject"])}</span>\n'
            f'                              <span class="border"></span>\n'
            f'                            </label>\n'
            f'                          </div>\n'
            f'                          <div class="col-12 mb-4">\n'
            f'                            <label class="inp">\n'
            f'                              <textarea class="form-control" placeholder="&nbsp;" rows="3" id="message" name="message"></textarea>\n'
            f'                              <span class="label">{esc_text(text["contact.form_label_message"])}</span>\n'
            f'                              <span class="border"></span>\n'
            f'                            </label>\n'
            f'                          </div>\n'
            f'                          <div class="col-12">\n'
            f'                            <button href="#" class="btn btn-primary-round btn-round text-white w-space" type="submit">{esc_text(text["contact.form_button_text"])}<i class="fas fa-arrow-right pl-3"></i></button>\n'
            f'                          </div>\n'
            f'                        </div>\n'
            f'                      </form>'
        )
    if name == "FOOTER-SOCIAL":
        items = []
        for (key, icon) in SOCIAL_ICONS:
            url = text.get(key, "")
            if not url:
                continue
            items.append(
                f'                  <li><a href="{esc_attr(url)}"><i class="{icon}"></i></a></li>')
        return "\n".join(items)
    if name == "FOOTER-COPYRIGHT":
        return esc_text(text["footer.copyright_text"])
    raise ValueError(f"unknown region {name}")


def replace_region(html_text, name, new_content):
    """Replace the content between <!-- NAME:BEGIN --> and <!-- NAME:END -->."""
    pattern = re.compile(
        r"(<!-- " + re.escape(name) + r":BEGIN -->)(.*?)"
        r"(<!-- " + re.escape(name) + r":END -->)", re.DOTALL)
    m = pattern.search(html_text)
    if not m:
        return html_text, False
    return (html_text[:m.start(2)] + "\n" + new_content + "\n"
            + html_text[m.end(2):]), True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=DEFAULT_DB)
    ap.add_argument("--html", default=DEFAULT_HTML)
    args = ap.parse_args()
    con = sqlite3.connect(args.db)
    # If the homepage tables are not in this database yet (an older
    # database, before the homepage-to-DB conversion), leave
    # index.html untouched and exit quietly — the prebuild must not
    # break the build for a database that predates the new tables.
    # Once the tables are applied (data/add-homepage-tables.py), the
    # builder injects on every run.
    tables = {r[0] for r in con.execute(
        "SELECT name FROM sqlite_master WHERE type='table'")}
    needed = {"clients", "process_steps", "about_cards", "homepage_text"}
    if not needed <= tables:
        print(f"homepage tables not in {args.db} "
              f"(missing {sorted(needed - tables)}); index.html left as-is")
        con.close()
        return 0
    with open(args.html, encoding="utf-8") as f:
        page = f.read()

    # Hero background image (banner section style attribute). The
    # banner section is the only <section class="banner">, and the
    # substitution is a no-op when the URL already matches.
    text = dict(con.execute(
        "SELECT key, value FROM homepage_text WHERE status='published'"))
    bg = text["hero.background_image"]
    page, n = re.subn(
        r'(<section class="banner[^>]*style="background-image: url\()[^)]*(\);">)',
        r"\g<1>" + esc_attr(bg) + r"\g<2>", page, count=1)
    print(f"hero background image: {'updated' if n else 'NOT FOUND'}")

    # Marked regions.
    updated = []
    missing = []
    for name in REGIONS:
        content = build_region(name, con)
        page, found = replace_region(page, name, content)
        (updated if found else missing).append(name)
    print(f"regions updated: {', '.join(updated) if updated else 'none'}")
    if missing:
        print(f"regions NOT FOUND (no markers in {args.html}): {', '.join(missing)}")

    with open(args.html, "w", encoding="utf-8") as f:
        f.write(page)
    con.close()
    print(f"wrote {args.html}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

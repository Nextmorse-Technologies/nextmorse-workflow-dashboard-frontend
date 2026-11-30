#!/usr/bin/env python3
"""Add the homepage-content tables to website.sqlite and seed them.

Creates four tables and seeds them with the exact content that is
currently static HTML in index.html, so the homepage renders from
the database (Bijaya, 30 Nov 2026: everything on the homepage goes
to the database).

Tables:
  clients        — the 8 displayed clients (carousel items).
  process_steps  — the 5 process steps in the Values section.
  about_cards    — the 3 feature cards in the About section.
  homepage_text  — one-off texts (hero, headings, buttons, footer,
                   social links, contact form) as key/value rows.

Usage:
  python3 data/add-homepage-tables.py [--db PATH]
Default --db is data/website.sqlite (relative to the repo root).
Idempotent: only seeds a table when it is empty, so re-running is
safe. Run against a working copy first; apply to the real database
only after the in-flight upload is verified.
"""
import argparse
import sqlite3
import sys

CLIENTS = [
    # (name, website_url, logo_path, sort_order, status)
    ("Fox Event Nepal", "https://foxeventnepal.com/",
     "images/client-logo/light/1.png", 1, "published"),
    ("Himal Mandap Treks", "http://www.himalmandaptreks.com/",
     "images/client-logo/light/2.png", 2, "published"),
    ("ICA", "https://ica.edu.np/",
     "images/client-logo/light/3.png", 3, "published"),
    ("Kathalaya", "http://kathalaya.com.np/",
     "images/client-logo/light/4.png", 4, "published"),
    ("KTM Groups", "https://www.ktmgroups.com/",
     "images/client-logo/light/5.png", 5, "published"),
    ("Nepal Auto Trader", "https://www.nepalautotrader.com/",
     "images/client-logo/light/6.png", 6, "published"),
    # 7.png is a BLANK/white logo and its link is "#" — a placeholder
    # slot, not a real client. It stays a placeholder row so the
    # display does not change; when a real client fills the slot,
    # update this row (name, url, status) instead of adding one.
    ("", "#", "images/client-logo/light/7.png", 7, "placeholder"),
    ("Saptabhumi", "https://www.saptabhumi.com.np/",
     "images/client-logo/light/8.png", 8, "published"),
]

PROCESS_STEPS = [
    # (step_number, title, description, sort_order)
    (1, "Analysis",
     "Analysis is above all the most important initiation to any project. "
     "This process starts with a discussion and queries to find out the "
     "nature of the desired project and goals. We also analyze the design "
     "and the functionality of the project, that client has visualized. "
     "Analysis helps create a basis for further work processes.", 1),
    (2, "Design",
     "The analysis lays the foundation bricks to produce a framework which "
     "is detailed in further discussions. Additions and improvisations to "
     "the functionality are then outlined. Design drafted out of this "
     "understanding are strategized according to work plans and schedules.", 2),
    (3, "Development",
     "The work plans and schedules are taken into action and our development "
     "team follow the schedules fully equipped with modern benchmarked "
     "technologies to deliver the results effectively.", 3),
    (4, "Testing",
     "Testing and Observation go hand in hand with the development work. "
     "Demo releases are made accordingly to keep our clients in track and "
     "also get feedbacks from the client side. This is recursive until the "
     "project delivery.", 4),
    (5, "Go-Live and more",
     "Launch day is very special for us and our clients. However, this does "
     "not stop here. We will have a team of support staffs dedicated to "
     "maintaining our clients\u2019 website and upgrading it whenever needed.", 5),
]

ABOUT_CARDS = [
    # (title, text, image_path, link_href, link_text, layout, sort_order)
    ("Mission and vision",
     "We want to re-imagine future of branding and offer boutique digital "
     "solutions. Invest, Invent, Innovate and Integrate digital solution "
     "for the digital transformation.",
     "images/about/vison1.png", "", "", "image", 1),
    ("Our Process",
     "We invest heavily in assisting our clients with conveying superior "
     "outcomes with regards to their ventures. From information to "
     "execution, we\u2019ve got IT covered.",
     "images/about/process.png", "#value", "", "image", 2),
    ("Nextmorse as a Technology partner",
     "We partnered with market leaders to increase its skills at every step "
     "of the software development process.",
     "", "#contact", "Become a Partner", "text", 3),
]

HOMEPAGE_TEXT = [
    # (key, value)
    ("hero.background_image",
     "http://nextmorse.com/front/images/slider/08.jpg"),
    ("hero.heading_1", "We've got"),
    ("hero.heading_2", "IT covered."),
    ("hero.subheading",
     "Partner with us to explore more of our potential together."),
    ("hero.button_text", "Discover More"),
    ("hero.button_href", "#about-us"),
    ("clients.title", "Our Clients"),
    ("clients.join_button_text", "Join the List"),
    ("clients.join_button_href", "#contact"),
    ("about.heading",
     "We are driven by '4IN' Principles being Invest, Invent, Innovate, "
     "Integrate."),
    ("about.established_label", "Established in"),
    ("services.heading",
     "We excel in our industry so that you can get in yours."),
    ("services.lead",
     "See some of the industries we have vast experience working in as a "
     "full-service marketing agency."),
    ("values.heading",
     "Our Streamlined process for excellent performance"),
    ("values.lead",
     "Process that guarantees high productivity and profitability for your "
     "solution."),
    ("values.button_text", "Let's Start Project"),
    ("values.button_href", "#contact"),
    ("testimonials.heading", "Testimonials"),
    ("contact.heading", "Let\u2019s Get In Touch!"),
    ("contact.lead",
     "Have a project or a question? We'd love to hear from you."),
    ("contact.form_action", "https://formkeep.com/f/b335f2ca8971"),
    ("contact.form_label_name", "Name"),
    ("contact.form_label_email", "Email"),
    ("contact.form_label_subject", "Your inquiry about"),
    ("contact.form_label_message", "Please describe what you need."),
    ("contact.form_button_text", "Send Message"),
    ("footer.copyright_text", "All Rights Reserved"),
    # Social links. Facebook is the verified Page URL (the footer
    # currently links to "#" — dead). LinkedIn is the canonical URL
    # (the footer currently carries a "?originalSubdomain=nl" tracking
    # artifact). Instagram/X are empty — unknown; the footer only
    # renders icons for non-empty links, and the head builder's sameAs
    # only includes non-empty ones.
    ("social.facebook", "https://www.facebook.com/nextmorsetech"),
    ("social.linkedin", "https://www.linkedin.com/company/nextmorse-technologies"),
    ("social.instagram", ""),
    ("social.x", ""),
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    logo_path TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published'
);
CREATE TABLE IF NOT EXISTS process_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    step_number INTEGER NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published'
);
CREATE TABLE IF NOT EXISTS about_cards (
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
CREATE TABLE IF NOT EXISTS homepage_text (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'published'
);
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="data/website.sqlite")
    args = ap.parse_args()
    con = sqlite3.connect(args.db)
    con.executescript(SCHEMA)

    def count(table):
        return con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]

    if count("clients") == 0:
        con.executemany(
            "INSERT INTO clients (name, website_url, logo_path, sort_order, status)"
            " VALUES (?, ?, ?, ?, ?)", CLIENTS)
        print(f"clients: seeded {len(CLIENTS)} rows")
    else:
        print(f"clients: already has {count('clients')} rows, skipped")
    if count("process_steps") == 0:
        con.executemany(
            "INSERT INTO process_steps (step_number, title, description, sort_order)"
            " VALUES (?, ?, ?, ?)", PROCESS_STEPS)
        print(f"process_steps: seeded {len(PROCESS_STEPS)} rows")
    else:
        print(f"process_steps: already has {count('process_steps')} rows, skipped")
    if count("about_cards") == 0:
        con.executemany(
            "INSERT INTO about_cards (title, text, image_path, link_href, link_text, layout, sort_order)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)", ABOUT_CARDS)
        print(f"about_cards: seeded {len(ABOUT_CARDS)} rows")
    else:
        print(f"about_cards: already has {count('about_cards')} rows, skipped")
    if count("homepage_text") == 0:
        con.executemany(
            "INSERT INTO homepage_text (key, value) VALUES (?, ?)", HOMEPAGE_TEXT)
        print(f"homepage_text: seeded {len(HOMEPAGE_TEXT)} rows")
    else:
        print(f"homepage_text: already has {count('homepage_text')} rows, skipped")

    con.commit()
    print("integrity:", con.execute("PRAGMA integrity_check").fetchone()[0])
    print("tables now:", [r[0] for r in con.execute(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")])
    con.close()


if __name__ == "__main__":
    sys.exit(main())

# website.sqlite — public website data for nextmorse.com

A standalone SQLite file, separate from the dashboard's `database.sql`
(which holds the business records: invoices, receipts, clients).
This file holds ONLY publicly available data for advertisement: the
public-facing website content, with SEO fields on every item so the
website (and search engines) can read it.

## Files

- `website.sqlite` — the database (98,304 bytes).
- `schema.sql` — the schema (10 tables + indexes).
- `build.py` — rebuilds `website.sqlite` from `schema.sql` + the
  inventoried site content. Run: `python3 build.py`.

## Tables and contents

| Table | Rows | What is in it |
|---|---|---|
| `pages` | 19 | Every public page (login.html excluded — dashboard login, not public content). Each has slug, URL, title, meta title, meta description, meta keywords, H1 and status. 18 published, 1 filler (`elements.html`, a template demo page). |
| `services` | 6 | Web Development, iOS Development, Android Development, Digital Marketing, Hosting Services, Content Management. |
| `packages` | 9 | 3 Web App Maintenance packages (Basic/Standard/Premium Care, NPR) + 6 template pricing plans (Basic/Standard/Professional × Digital Media Marketing and Web Development, USD). |
| `package_features` | 49 | Features for the 9 packages (19 maintenance + 30 template). |
| `blog_posts` | 6 | The 6 post titles from blog.html. Status `filler` — template titles, no real excerpts/bodies on the site yet. |
| `faqs` | 5 | The 5 questions + answers from faq.html. Status `filler` — the answers are generic template text. |
| `testimonials` | 0 | Empty — the site has no real testimonials yet, only quotes that say "Hi-soft" (the template brand). Not included as Nextmorse content. |
| `team_members` | 0 | Empty — the site lists roles but no real names yet. |
| `case_studies` | 0 | Empty — no real case studies on the site yet. |
| `site_settings` | 10 | Company info: name, tagline, founded 2010, phones, email, address (185 Kamal Marg, Kamalpokhari, Kathmandu), city, country, 4IN principles. |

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
  `dashboard-app/src/maintenancePackagesData.js` — exact match.

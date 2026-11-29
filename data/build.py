#!/usr/bin/env python3
"""Build website.sqlite — the public website data for nextmorse.com.

Reads schema.sql, creates the database, and populates it with the
public-facing content inventoried from the frontend repo
(Nextmorse-Technologies/nextmorse-workflow-dashboard-frontend):
  - pages: all 19 public pages (login.html excluded — dashboard login,
    not public website content), with proper SEO metadata. Most pages
    still carry the generic template <title> on the site; the SEO
    titles/descriptions here are written from each page's actual
    content, which is the SEO improvement this file exists for.
  - services: the 6 services from service.html.
  - packages: the 3 Web App Maintenance packages (NPR, from the PDF)
    + the 6 template pricing plans (USD) from pricing.html, with
    their features.
  - blog_posts: the 6 post titles from blog.html, status 'filler'
    (template titles, no real excerpts/bodies on the site yet).
  - faqs: the 5 questions + answers from faq.html, status 'filler'
    (the answers are generic template text).
  - testimonials / team_members / case_studies: tables exist but are
    left EMPTY — the site has no real content for them yet, only
    template filler (testimonial quotes that say "Hi-soft", team
    roles with no names, no case-study titles). Putting the filler
    in as Nextmorse content would be wrong.
  - site_settings: company info (name, tagline, phone, email,
    address, founded year, 4IN principles).

Usage: python3 build.py   (writes website.sqlite next to this script)
"""
import json
import os
import sqlite3

HERE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(HERE, 'website.sqlite')
SCHEMA_PATH = os.path.join(HERE, 'schema.sql')

PAGES = [
    # slug, url, title, meta_title, meta_description, meta_keywords, h1, status
    ('home', '/index.html',
     "Nextmorse Technologies — We've got IT covered",
     "Nextmorse Technologies — We've got IT covered",
     'Nextmorse Technologies Pvt. Ltd. — IT services, web development, hosting and digital marketing in Kathmandu, Nepal. We\'ve got IT covered.',
     'Nextmorse, IT services, web development, Kathmandu, Nepal, hosting, digital marketing',
     "We've got IT covered.", 'published'),
    ('about-us', '/about-us.html',
     'About Nextmorse Technologies — IT Company in Kathmandu, Nepal',
     'About Nextmorse Technologies — IT Company in Kathmandu, Nepal',
     'About Nextmorse Technologies Pvt. Ltd., established 2010 in Kathmandu, Nepal — offering world-class information technology services.',
     'Nextmorse, about, IT company, Kathmandu, Nepal, established 2010',
     'About Nextmorse', 'published'),
    ('services', '/service.html',
     'IT Services — Web, Mobile, Hosting & Digital Marketing | Nextmorse',
     'IT Services — Web, Mobile, Hosting & Digital Marketing | Nextmorse',
     'Nextmorse IT services: web development, iOS and Android development, digital marketing, hosting services and content management.',
     'Nextmorse, IT services, web development, iOS, Android, digital marketing, hosting, content management',
     'Services We Provide', 'published'),
    ('service-detail', '/service-detail.html',
     'Service Details | Nextmorse Technologies',
     'Service Details | Nextmorse Technologies',
     'Details of the IT services Nextmorse Technologies provides — web, mobile, hosting and digital marketing.',
     'Nextmorse, service details, IT services',
     None, 'published'),
    ('pricing', '/pricing.html',
     'Pricing — Web Development, Digital Marketing & Maintenance Packages | Nextmorse',
     'Pricing — Web Development, Digital Marketing & Maintenance Packages | Nextmorse',
     'Nextmorse pricing: digital media marketing packages, web development packages, and web app maintenance packages (Basic, Standard and Premium Care).',
     'Nextmorse, pricing, web development packages, digital marketing packages, maintenance packages',
     'Our Packages', 'published'),
    ('blog', '/blog.html',
     'Blog — IT Insights & Digital Tips | Nextmorse',
     'Blog — IT Insights & Digital Tips | Nextmorse',
     'The Nextmorse blog — IT insights, digital marketing tips and technology articles.',
     'Nextmorse, blog, IT insights, digital marketing, technology',
     'Blog', 'published'),
    ('blog-detail', '/blog-detail.html',
     'Blog | Nextmorse Technologies',
     'Blog | Nextmorse Technologies',
     'A blog article from Nextmorse Technologies.',
     'Nextmorse, blog',
     None, 'published'),
    ('case-studies', '/case-study.html',
     'Case Studies | Nextmorse Technologies',
     'Case Studies | Nextmorse Technologies',
     'Nextmorse case studies — client stories and project work.',
     'Nextmorse, case studies, client stories, projects',
     'Case Studies', 'published'),
    ('case-study', '/case-study-single.html',
     'Case Study | Nextmorse Technologies',
     'Case Study | Nextmorse Technologies',
     'A Nextmorse case study — a client story.',
     'Nextmorse, case study',
     None, 'published'),
    ('case-study-02', '/case-study-single-02.html',
     'Case Study | Nextmorse Technologies',
     'Case Study | Nextmorse Technologies',
     'A Nextmorse case study — a client story.',
     'Nextmorse, case study',
     None, 'published'),
    ('testimonials', '/testimonials.html',
     'Testimonials — What Clients Say | Nextmorse',
     'Testimonials — What Clients Say | Nextmorse',
     'What Nextmorse clients say about our IT services.',
     'Nextmorse, testimonials, client reviews',
     'Our Testimonials', 'published'),
    ('our-team', '/our-team.html',
     'Our Team | Nextmorse Technologies',
     'Our Team | Nextmorse Technologies',
     'Meet the Nextmorse team — the people who deliver our IT services.',
     'Nextmorse, team, our team',
     'Meet Our Team', 'published'),
    ('careers', '/careers.html',
     'Careers at Nextmorse Technologies — Jobs in Kathmandu',
     'Careers at Nextmorse Technologies — Jobs in Kathmandu',
     'Careers at Nextmorse Technologies — current opportunities in Kathmandu, Nepal.',
     'Nextmorse, careers, jobs, Kathmandu, Nepal',
     'Careers', 'published'),
    ('faq', '/faq.html',
     'Frequently Asked Questions | Nextmorse Technologies',
     'Frequently Asked Questions | Nextmorse Technologies',
     'Frequently asked questions about Nextmorse Technologies and our IT services.',
     'Nextmorse, FAQ, frequently asked questions',
     'Frequently Asked Questions', 'published'),
    ('contact', '/contact.html',
     'Contact Nextmorse Technologies — Kathmandu, Nepal',
     'Contact Nextmorse Technologies — Kathmandu, Nepal',
     'Contact Nextmorse Technologies Pvt. Ltd. in Kamalpokhari, Kathmandu — phone +977 984-3714666, email nextmorse@gmail.com.',
     'Nextmorse, contact, Kathmandu, Nepal, phone, email',
     'Contact us', 'published'),
    ('mission-vision', '/mission-vision.html',
     'Mission & Vision | Nextmorse Technologies',
     'Mission & Vision | Nextmorse Technologies',
     'The mission and vision of Nextmorse Technologies.',
     'Nextmorse, mission, vision',
     None, 'published'),
    ('our-values', '/our-value.html',
     'Our Values | Nextmorse Technologies',
     'Our Values | Nextmorse Technologies',
     'The values that guide Nextmorse Technologies.',
     'Nextmorse, values, our values',
     None, 'published'),
    ('coming-soon', '/coming-soon.html',
     'Coming Soon | Nextmorse Technologies',
     'Coming Soon | Nextmorse Technologies',
     'Something new is coming soon from Nextmorse Technologies.',
     'Nextmorse, coming soon',
     None, 'published'),
    ('elements', '/elements.html',
     'Elements | Nextmorse Technologies',
     'Elements | Nextmorse Technologies',
     'UI elements used on the Nextmorse website.',
     'Nextmorse, elements',
     None, 'filler'),
]

SERVICES = [
    # slug, name, short_description, description, icon, sort_order, meta_title, meta_description, meta_keywords
    ('web-development', 'Web Development',
     'Custom websites and web applications built for your business.',
     'Custom websites and web applications built for your business.',
     None, 1,
     'Web Development Services | Nextmorse Technologies',
     'Custom web development from Nextmorse Technologies — websites and web applications built for your business.',
     'Nextmorse, web development, websites, web applications'),
    ('ios-development', 'iOS Development',
     'Native iPhone and iPad apps.',
     'Native iPhone and iPad apps.',
     None, 2,
     'iOS Development Services | Nextmorse Technologies',
     'Native iOS app development from Nextmorse Technologies — iPhone and iPad apps.',
     'Nextmorse, iOS development, iPhone apps, iPad apps'),
    ('android-development', 'Android Development',
     'Native Android apps.',
     'Native Android apps.',
     None, 3,
     'Android Development Services | Nextmorse Technologies',
     'Native Android app development from Nextmorse Technologies.',
     'Nextmorse, Android development, Android apps'),
    ('digital-marketing', 'Digital Marketing',
     'Digital marketing to grow your business online.',
     'Digital marketing to grow your business online.',
     None, 4,
     'Digital Marketing Services | Nextmorse Technologies',
     'Digital marketing from Nextmorse Technologies to grow your business online.',
     'Nextmorse, digital marketing, online marketing'),
    ('hosting-services', 'Hosting Services',
     'Web hosting for your website and applications.',
     'Web hosting for your website and applications.',
     None, 5,
     'Web Hosting Services | Nextmorse Technologies',
     'Web hosting from Nextmorse Technologies for your website and applications.',
     'Nextmorse, web hosting, hosting services'),
    ('content-management', 'Content Management',
     'Content management systems to run your website.',
     'Content management systems to run your website.',
     None, 6,
     'Content Management Services | Nextmorse Technologies',
     'Content management systems from Nextmorse Technologies to run your website.',
     'Nextmorse, content management, CMS'),
]

# Maintenance packages — the same data as
# dashboard-app/src/maintenancePackagesData.js (from the PDF).
MAINTENANCE_PACKAGES = [
    {
        'slug': 'basic-care', 'name': 'Basic Care',
        'description': 'Small custom PHP websites needing essential security, monitoring, and minimal updates.',
        'monthly_npr': 10000, 'yearly_npr': 100000, 'monthly_usd': 75, 'yearly_usd': 750,
        'featured': 0, 'sort_order': 1,
        'features': ['Monthly Backups', 'PHP & Security Monitoring', '1.5 hrs/month included',
                     'Standard Support (48-hour response)', 'Uptime Monitoring'],
    },
    {
        'slug': 'standard-care', 'name': 'Standard Care',
        'description': 'Active custom PHP web applications requiring ongoing maintenance and feature tweaks.',
        'monthly_npr': 15000, 'yearly_npr': 150000, 'monthly_usd': 112, 'yearly_usd': 1120,
        'featured': 1, 'sort_order': 2,
        'features': ['Weekly Backups (30-day retention)', 'PHP Compatibility & Security',
                     '4 hrs/month included', 'Priority Support (24-hour response)',
                     'Performance Monitoring', '6 Content Updates/month'],
    },
    {
        'slug': 'premium-care', 'name': 'Premium Care',
        'description': 'Mission-critical PHP web apps requiring high availability, rapid response, and active improvements.',
        'monthly_npr': 20000, 'yearly_npr': 200000, 'monthly_usd': 150, 'yearly_usd': 1500,
        'featured': 0, 'sort_order': 3,
        'features': ['Daily Backups', '8 hrs/month included', 'Emergency Support (12-hour response)',
                     'Performance & Code Audits', '24/7 Support Hotline', 'Monthly Reports & Analytics',
                     'Up to 3 Minor Feature Changes/month', 'Unlimited Content Updates'],
    },
]

# Template pricing plans from pricing.html (USD). Two groups share the
# same three tiers and the same feature lists.
TEMPLATE_PLAN_FEATURES = {
    'Basic': ['5 Analytics Campaign', 'Branded Reports', '500 Keywords',
              '0 Social Account', 'Phone & Email Support'],
    'Standard': ['30 Analytics Campaign', 'Branded Reports', '700 Keywords',
                 '100 Social Account', 'Phone & Email Support'],
    'Professional': ['50 Analytics Campaign', 'Branded Reports', '900 Keywords',
                     '200 Social Account', 'Phone & Email Support'],
}
TEMPLATE_PLAN_PRICES = {
    'Basic': (19, 29),
    'Standard': (39, 49),
    'Professional': (69, 79),
}

BLOG_POSTS = [
    # slug, title — titles only; no excerpts/bodies on the site yet.
    ('corporations-that-prove-data-is-key-to-victorious-digital-transformation',
     'Corporations that Prove Data is Key to Victorious Digital Transformation'),
    ('five-initial-steps-you-must-do-to-increase-your-business-incomes',
     'Five initial steps you must do to increase your business incomes'),
    ('five-reasons-why-you-must-create-a-website-for-your-company',
     'Five reasons why you must create a website for your company'),
    ('from-a-small-startup-to-a-leading-global-agency-in-10-years',
     'From a small startup to a leading global agency in 10 Years.'),
    ('google-facebook-or-instagram-which-one-is-best-for-my-business',
     'Google, Facebook or Instagram Which one is best for my business?'),
    ('how-googles-bert-algorithm-affects-your-website-traffic',
     'How google’s BERT algorithm affects your website traffic'),
]

FAQS = [
    ('I have some questions about privacy. Who can I ask?',
     'From two to five he worked at his trade. The rest of the evening until 10 he spent in music, or diversion of some sort.'),
    ('What is the cost of a Service Agreement?',
     'There are basically six key areas to higher achievement. Some people will tell you there are four while others may tell you there are eight.'),
    ('Why IT Staff Management?',
     'Focus is having the unwavering attention to complete what you set out to do. There are a million distractions in every facet of our lives.'),
    ('I am worried about e-mail scams...',
     'Along with your plans, you should consider developing an action orientation that will keep you motivated to move forward.'),
    ('What are the Benefits of our service?',
     'It is truly amazing the damage that we, as parents, can inflict on our children. So why do we do it? For the most part, we do it out of ignorance.'),
]

SITE_SETTINGS = [
    ('site_name', 'Nextmorse Technologies Pvt. Ltd.', 'Company name'),
    ('tagline', "We've got IT covered", 'Homepage tagline'),
    ('founded_year', '2010', 'Year the company was established'),
    ('phone_primary', '+977 984-3714666', 'Main phone number'),
    ('phone_secondary', '+977 01-4534010', 'Office phone number'),
    ('email', 'nextmorse@gmail.com', 'Contact email'),
    ('address', '185 Kamal Marg, Kamalpokhari, Kathmandu', 'Office address'),
    ('city', 'Kathmandu', 'City'),
    ('country', 'Nepal', 'Country'),
    ('principles', 'Invest, Invent, Innovate, Integrate', 'The 4IN principles'),
]


def main():
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    conn = sqlite3.connect(DB_PATH)
    conn.execute('PRAGMA foreign_keys = ON')
    with open(SCHEMA_PATH, encoding='utf-8') as f:
        conn.executescript(f.read())

    conn.executemany(
        'INSERT INTO pages (slug, url, title, meta_title, meta_description, meta_keywords, h1, status) '
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?)', PAGES)

    conn.executemany(
        'INSERT INTO services (slug, name, short_description, description, icon, sort_order, meta_title, meta_description, meta_keywords) '
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', SERVICES)

    pkg_ids = {}
    for p in MAINTENANCE_PACKAGES:
        cur = conn.execute(
            'INSERT INTO packages (slug, name, package_group, description, monthly_price, monthly_currency, '
            'yearly_price, yearly_currency, monthly_usd, yearly_usd, featured, sort_order, meta_title, meta_description) '
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            (p['slug'], p['name'], 'Web App Maintenance', p['description'],
             p['monthly_npr'], 'NPR', p['yearly_npr'], 'NPR',
             p['monthly_usd'], p['yearly_usd'], p['featured'], p['sort_order'],
             f"{p['name']} — Web App Maintenance Package | Nextmorse",
             f"Nextmorse {p['name']} web app maintenance package — "
             f"NRS {p['monthly_npr']:,}/month, NRS {p['yearly_npr']:,}/year. {p['description']}"))
        pkg_ids[p['slug']] = cur.lastrowid
        for i, feat in enumerate(p['features']):
            conn.execute(
                'INSERT INTO package_features (package_id, feature, sort_order) VALUES (?, ?, ?)',
                (cur.lastrowid, feat, i + 1))

    for group in ('Digital Media Marketing', 'Web Development'):
        group_slug = group.lower().replace(' ', '-')
        for i, name in enumerate(('Basic', 'Standard', 'Professional')):
            monthly, yearly = TEMPLATE_PLAN_PRICES[name]
            slug = f'{group_slug}-{name.lower()}'
            cur = conn.execute(
                'INSERT INTO packages (slug, name, package_group, description, monthly_price, monthly_currency, '
                'yearly_price, yearly_currency, monthly_usd, yearly_usd, featured, sort_order, meta_title, meta_description) '
                'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                (slug, name, group, None, monthly, 'USD', yearly, 'USD',
                 None, None, 1 if name == 'Standard' else 0, i + 1,
                 f'{name} — {group} Package | Nextmorse',
                 f'Nextmorse {group} {name} package — ${monthly}/month, ${yearly}/year.'))
            pkg_ids[slug] = cur.lastrowid
            for j, feat in enumerate(TEMPLATE_PLAN_FEATURES[name]):
                conn.execute(
                    'INSERT INTO package_features (package_id, feature, sort_order) VALUES (?, ?, ?)',
                    (cur.lastrowid, feat, j + 1))

    for slug, title in BLOG_POSTS:
        conn.execute(
            'INSERT INTO blog_posts (slug, title, meta_title, meta_description, status) '
            'VALUES (?, ?, ?, ?, ?)',
            (slug, title, f'{title} | Nextmorse',
             f'{title} — from the Nextmorse blog.', 'filler'))

    for i, (q, a) in enumerate(FAQS):
        conn.execute(
            'INSERT INTO faqs (question, answer, sort_order, status) VALUES (?, ?, ?, ?)',
            (q, a, i + 1, 'filler'))

    conn.executemany(
        'INSERT INTO site_settings (key, value, description) VALUES (?, ?, ?)',
        SITE_SETTINGS)

    conn.commit()
    # Verify.
    counts = {}
    for table in ('pages', 'services', 'packages', 'package_features',
                  'blog_posts', 'faqs', 'testimonials', 'team_members',
                  'case_studies', 'site_settings'):
        counts[table] = conn.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]
    fk = conn.execute('PRAGMA foreign_key_check').fetchall()
    integrity = conn.execute('PRAGMA integrity_check').fetchone()[0]
    conn.close()
    print('website.sqlite built:', DB_PATH)
    print('counts:', json.dumps(counts, indent=2))
    print('foreign_key_check violations:', fk)
    print('integrity_check:', integrity)
    print('size bytes:', os.path.getsize(DB_PATH))


if __name__ == '__main__':
    main()

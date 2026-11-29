/* Web App Maintenance Packages — the data behind the packages
 * component (the nextmorse.com homepage + pricing page).
 *
 * Source: website.sqlite (data/website.sqlite) — the packages and
 * their features come from the SQLite file, via the generated
 * website/src/websiteData.json (see data/build-website-data.py).
 * The three packages below are the standard ones; packages added
 * through the CMS (+Add, signed in) are kept separately in
 * localStorage and merged in by the component.
 *
 * NOTE: the comparison table, cover list, benefit list and terms
 * below are NOT in website.sqlite yet (no table for them) — they
 * still come from this file, from the PDF. If they are added to
 * the SQLite file later, they can move into websiteData.json too.
 *
 * Package content (names, descriptions, feature lines) is the
 * product record, so it stays in English like the PDF; the
 * component's chrome (headings, buttons, form labels) follows
 * the EN/नेपाली toggle through i18n. */

/* The three standard packages — sourced from website.sqlite
 * (data/website.sqlite, packages + package_features tables) via
 * the generated website/src/websiteData.json. Regenerate it
 * with `python3 data/build-website-data.py` whenever the SQLite
 * file changes. The content is identical to what was hardcoded
 * here before (verified: same names, prices, features). */
import websiteData from './websiteData.json';

export const BUILTIN_PACKAGES = websiteData.maintenancePackages;

/* The comparison table — the three standard packages only. A
 * package added through the CMS appears as a card; it has no
 * comparison row, because the rows are the PDF's fixed comparison
 * of the three standard packages. */
export const COMPARISON_ROWS = [
  { feature: 'Backups', values: ['Monthly', 'Weekly', 'Daily'] },
  { feature: 'Security Updates', values: ['Basic', 'Advanced', 'High-Level'] },
  { feature: 'Included Hours / Month', values: ['1.5 Hours', '4 Hours', '8 Hours'] },
  { feature: 'Support Response', values: ['48 hrs', '24 hrs', '24/7 Priority'] },
  { feature: 'Content Updates', values: ['—', '6/month', 'Unlimited'] },
  { feature: 'Performance Optimization', values: ['Not included', 'Included', 'Enhanced'] },
  { feature: 'Emergency Fix (12 hrs)', values: ['No', 'No', 'Yes'] },
  { feature: '24/7 Support', values: ['No', 'No', 'Yes'] },
  { feature: 'Reports & Analytics', values: ['No', 'Monthly', 'Yes'] },
  { feature: 'Minor Feature Changes', values: ['No', 'No', '3 per month'] },
];

export const COVER_ITEMS = [
  'Fixing technical issues and bugs in the app',
  'Regular security updates to keep your site safe',
  'Backup storage and recovery',
  'Content updates and small feature tweaks (Standard & Premium only)',
];

export const BENEFIT_ITEMS = [
  'Regular security updates & patches, not exploited software',
  'Reliable uptime & backups, not crashes during sales or events',
  'Fast & dependable technical support, not staff time lost fixing problems',
  'Smooth, error-free user experience, not customers leaving a down site',
  'Performance monitoring & optimization, not slow loading',
  'Cost savings through preventive care, not expensive emergency repairs',
];

export const TERMS_ITEMS = [
  {
    title: 'Billing Cycle',
    text: 'Billed monthly or annually in NPR. Annual subscriptions include 2 months free.',
  },
  {
    title: 'Unused Hours',
    text: 'Included maintenance hours reset at the end of each billing cycle and do not roll over.',
  },
  {
    title: 'Scope & Additional Work',
    text: 'Additional requested hours beyond plan limits are billed at NPR 2,000/hour subject to client approval.',
  },
];

/* localStorage key for packages added through the CMS (+Add).
 * Per-browser only: an added package shows in this browser until
 * it is removed. For an added package to show for everyone on the
 * live site it needs a backend store — that is not built here. */
export const ADDED_PACKAGES_KEY = 'nextmorse-maintenance-packages-added';

export function loadAddedPackages() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ADDED_PACKAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAddedPackages(packages) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ADDED_PACKAGES_KEY, JSON.stringify(packages));
  } catch {
    /* Storage full or unavailable — the package still shows for
       this session; it just will not survive a reload. */
  }
}

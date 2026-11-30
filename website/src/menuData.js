/* Website menu — the data behind the top navigation (the
 * nextmorse.com homepage nav: one item per homepage section —
 * Home, Clients, About, Services, Values, Packages, Testimonials,
 * Contact — in page order, each scrolling to its section).
 *
 * Source: website.sqlite (data/website.sqlite) — the menu items
 * come from the SQLite file, via the generated
 * website/src/websiteData.json (see data/build-website-data.py).
 * The menu follows the same pattern as the maintenance packages:
 * the built-in items live in the database and are rendered from
 * it; extra items can be added on the site itself when logged in
 * (kept in the browser's localStorage, like added packages) —
 * no separate admin panel for the menu.
 *
 * Menu content (labels, links) is the site record, so it stays
 * in English; the component's chrome (Add form labels) follows
 * the EN/नेपाली toggle through i18n. */

/* The built-in menu items — sourced from website.sqlite
 * (data/website.sqlite, menu_items table) via the generated
 * website/src/websiteData.json. Regenerate it
 * with `python3 data/build-website-data.py` whenever the SQLite
 * file changes. */
import websiteData from './websiteData.json';

export const BUILTIN_MENU = websiteData.menuItems;

/* Menu items added on the site (signed in, +Add in the nav).
 * Per-browser only: an added item shows in this browser until
 * it is removed. For an added item to show for everyone on the
 * live site it needs a backend store — that is not built here. */
export const ADDED_MENU_KEY = 'nextmorse-menu-items-added';

export function loadAddedMenuItems() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ADDED_MENU_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAddedMenuItems(items) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ADDED_MENU_KEY, JSON.stringify(items));
  } catch {
    /* Storage full or unavailable — the item still shows for
       this session; it just will not survive a reload. */
  }
}

/* Edits to the built-in items (signed in, the ✎ button on a nav
 * item). A built-in item lives in the database, so an edit does
 * not rewrite the database — it is kept here, in the browser's
 * localStorage, as an override keyed by the built-in item's id
 * ({ id: { label, href } }). The override wins over the
 * database value when the menu renders. Clearing the override
 * (the × on an edited built-in item) puts the database value
 * back. Added items are edited in place in the added list
 * instead — they have no database row to override. */
export const EDITED_MENU_KEY = 'nextmorse-menu-items-edited';

export function loadEditedMenuItems() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(EDITED_MENU_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveEditedMenuItems(overrides) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(EDITED_MENU_KEY, JSON.stringify(overrides));
  } catch {
    /* Storage full or unavailable — the edit still shows for
       this session; it just will not survive a reload. */
  }
}

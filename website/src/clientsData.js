/* Clients — the +Client button in the homepage Clients section.
 *
 * The 8 client logos on the homepage stay as they are — static HTML
 * in index.html (Bijaya: "the displayed clients are perfect"). The
 * +Client button (signed in only, same pattern as the packages
 * +Add) adds more clients when needed. Added clients are kept in
 * localStorage (this browser only) and appended to the carousel.
 *
 * Why localStorage + DOM, not a React component for the carousel:
 * the carousel is a static Owl Carousel (jQuery), not React. The
 * built-in logos stay hardcoded HTML; this file only appends the
 * added clients to that carousel. On page load the append runs
 * synchronously (pricing.jsx calls appendAddedClientsToCarousel()
 * at the top level, before Owl Carousel initialises on document
 * ready), so an added client is in the carousel from the start.
 * When a client is added after load, the item is appended and Owl
 * is told to refresh (window.jQuery, guarded — if jQuery is not
 * there the client still shows after a reload, from localStorage).
 *
 * The logo is a URL the user pastes in (an image URL or a path in
 * the repo, e.g. images/client-logo/light/9.png). If no logo URL
 * is given, the item shows the client name as text instead of an
 * image. Added clients are NOT in website.sqlite — for an added
 * client to show for everyone on the live site it needs a backend
 * store, which is not built here (same as added packages). */

/* localStorage key for clients added through +Client.
 * Per-browser only: an added client shows in this browser until
 * it is removed. */
export const ADDED_CLIENTS_KEY = 'nextmorse-clients-added';

export function loadAddedClients() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ADDED_CLIENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAddedClients(clients) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ADDED_CLIENTS_KEY, JSON.stringify(clients));
  } catch {
    /* Storage full or unavailable — the client still shows for
       this session; it just will not survive a reload. */
  }
}

/* Normalise a website URL the user typed: keep http(s):// and '#'
 * as they are, prepend https:// to a bare domain. */
export function normaliseClientUrl(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (u === '#' || /^https?:\/\//i.test(u)) return u;
  return 'https://' + u;
}

/* Build one carousel item for a client, matching the static HTML
 * in index.html exactly: <div class="item"><a href target=_blank>
 * <img class="img-fluid center-block mx-auto"></a></div>. The
 * item carries data-client-id so it can be removed again. Values
 * are set as properties, never via innerHTML (the name/URL come
 * from user input). */
export function buildClientItem(client) {
  const item = document.createElement('div');
  item.className = 'item';
  item.setAttribute('data-client-id', client.id);
  const link = document.createElement('a');
  link.href = client.url || '#';
  link.target = '_blank';
  if (client.logoUrl) {
    const img = document.createElement('img');
    img.className = 'img-fluid center-block mx-auto';
    img.src = client.logoUrl;
    img.alt = client.name || '';
    link.appendChild(img);
  } else {
    /* No logo URL — show the name as text so the client is still
       visible in the carousel. */
    const span = document.createElement('span');
    span.className = 'text-white d-block text-center';
    span.textContent = client.name || '';
    link.appendChild(span);
  }
  item.appendChild(link);
  return item;
}

/* Append one client to the carousel (if it is not already there).
 * Returns true when an item was appended. */
export function appendClientToCarousel(client) {
  const carousel = document.getElementById('clients-carousel');
  if (!carousel || !client || !client.id) return false;
  if (carousel.querySelector(`[data-client-id="${client.id}"]`)) return false;
  carousel.appendChild(buildClientItem(client));
  return true;
}

/* Append every localStorage-added client to the carousel. Runs
 * synchronously on page load (pricing.jsx, top level) so the
 * items are in the DOM before Owl Carousel initialises. */
export function appendAddedClientsToCarousel() {
  const added = loadAddedClients();
  let appended = 0;
  for (const client of added) {
    if (appendClientToCarousel(client)) appended += 1;
  }
  return appended;
}

/* Remove one added client from the carousel (by its id). */
export function removeClientFromCarousel(clientId) {
  const carousel = document.getElementById('clients-carousel');
  if (!carousel || !clientId) return false;
  const el = carousel.querySelector(`[data-client-id="${clientId}"]`);
  if (!el) return false;
  el.remove();
  return true;
}

/* Tell Owl Carousel to re-read its items (after one is added or
 * removed once it already initialised). Guarded: if jQuery is not
 * there, the change still shows after a reload (localStorage). */
export function refreshClientsCarousel() {
  try {
    const jq = window.jQuery || window.$;
    const carousel = document.getElementById('clients-carousel');
    if (jq && carousel) jq(carousel).trigger('refresh.owl.carousel');
  } catch {
    /* Owl not ready — the item shows after a reload. */
  }
}

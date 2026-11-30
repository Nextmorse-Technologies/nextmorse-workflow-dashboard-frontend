import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LocaleProvider } from './i18n.js';
import Menu from './components/Menu.jsx';
import MaintenancePackages from './components/MaintenancePackages.jsx';
import Services from './components/Services.jsx';
import Testimonials from './components/Testimonials.jsx';
import ContactInfo from './components/ContactInfo.jsx';
import ClientsAdd from './components/ClientsAdd.jsx';
import { appendAddedClientsToCarousel } from './clientsData.js';

/* Website React — the homepage's React components, mounted on the
 * public website (index.html and pricing.html).
 *
 * This is the WEBSITE's own React (website/), separate from the
 * dashboard frontend (dashboard-app/) — it imports nothing from
 * the dashboard. Its data comes from website.sqlite (the website's
 * own database, separate from the dashboard's database.sql), through
 * the generated src/websiteData.json — the React homepage reads its
 * data from website.sqlite, not from the dashboard's data.
 *
 * - Menu mounts ON the navbar list itself
 *   (<ul class="nav navbar-nav" id="main-menu"> on the homepage),
 *   so the <li> items are direct children of the navbar list.
 *   The menu follows the same pattern as the packages: the
 *   built-in items (Home, Package, Product, Contact) come from
 *   website.sqlite (menu_items table), and extra items can be
 *   added on the site when logged in (+Add in the nav, kept in
 *   localStorage) — no separate admin panel for the menu.
 * - MaintenancePackages mounts into <div id="maintenance-packages">
 *   (homepage Packages section + pricing.html).
 * - Services mounts into <div id="services-grid"> (homepage Services
 *   section). pricing.html has no services grid, so it mounts only
 *   where the div exists.
 * - Testimonials mounts ON the .owl-carousel container itself
 *   (<div id="testimonials" class="owl-carousel testimonial"> on the
 *   homepage), so the .item divs are direct children of the carousel.
 *   It mounts with flushSync so the items are in the DOM before Owl
 *   Carousel initialises on document ready — a normal async render
 *   could land after the carousel init and be missed.
 * - ContactInfo mounts into <div id="contact-info"> (the contact
 *   section's right column on the homepage). The contact form
 *   (FormKeep) stays static HTML — only the contact info (both
 *   offices) is rendered from the database.
 * - ClientsAdd mounts into <div id="clients-add"> (the Clients
 *   section, next to "Join the List"). The 8 client logos stay
 *   static HTML in index.html — this only adds the +Client button
 *   (signed in only, same pattern as the packages +Add) and the
 *   form to add more clients, kept in localStorage. Clients added
 *   earlier are appended to the carousel synchronously below, so
 *   they are in the DOM before Owl Carousel initialises on
 *   document ready — same timing as the Testimonials flushSync.
 *
 * The only login touchpoint is the +Add button on the packages:
 * signed in is the same session the dashboard uses (the token
 * login.html stores in sessionStorage), so a visitor who signed
 * into the dashboard sees the +Add button on the site too;
 * everyone else sees the package cards only. The locale is the
 * website's own saved choice (localStorage, 'nextmorse_site_locale'),
 * English by default — the site never requires the dashboard. */

/* Signed in is the same session the dashboard uses (the token
 * login.html stores in sessionStorage), so a visitor who signed
 * into the dashboard sees the +Add buttons on the site too;
 * everyone else sees the content only. */
let signedIn = false;
try {
  signedIn = !!window.sessionStorage.getItem('nextmorse_dash_token');
} catch {
  signedIn = false;
}

/* Clients added earlier (+Client, localStorage) go into the
 * carousel now, synchronously — before Owl Carousel initialises
 * on document ready, so they are part of the carousel from the
 * start. Runs at the top level (not in a React effect) for the
 * timing: this script loads at the end of <body>, before the
 * document-ready callbacks that initialise Owl. */
appendAddedClientsToCarousel();

const menuMount = document.getElementById('main-menu');
if (menuMount) {
  createRoot(menuMount).render(
    <React.StrictMode>
      <LocaleProvider>
        <Menu signedIn={signedIn} />
      </LocaleProvider>
    </React.StrictMode>,
  );
}

const packagesMount = document.getElementById('maintenance-packages');
if (packagesMount) {
  createRoot(packagesMount).render(
    <React.StrictMode>
      <LocaleProvider>
        <MaintenancePackages signedIn={signedIn} />
      </LocaleProvider>
    </React.StrictMode>,
  );
}

const servicesMount = document.getElementById('services-grid');
if (servicesMount) {
  createRoot(servicesMount).render(
    <React.StrictMode>
      <Services />
    </React.StrictMode>,
  );
}

const testimonialsMount = document.getElementById('testimonials');
if (testimonialsMount) {
  /* flushSync: commit synchronously, so the .item divs are in the
     DOM before Owl Carousel initialises on document ready. */
  flushSync(() => {
    createRoot(testimonialsMount).render(
      <React.StrictMode>
        <Testimonials />
      </React.StrictMode>,
    );
  });
}

const contactMount = document.getElementById('contact-info');
if (contactMount) {
  createRoot(contactMount).render(
    <React.StrictMode>
      <ContactInfo />
    </React.StrictMode>,
  );
}

const clientsAddMount = document.getElementById('clients-add');
if (clientsAddMount) {
  createRoot(clientsAddMount).render(
    <React.StrictMode>
      <LocaleProvider>
        <ClientsAdd signedIn={signedIn} />
      </LocaleProvider>
    </React.StrictMode>,
  );
}

/* iPhone-style mobile menu (slide-in panel).
 * On mobile the menu is a panel that slides in from the right,
 * like an iPhone app menu — NOT Bootstrap's collapse (which drops
 * the links down below the navbar). The hamburger opens it, the
 * × button and the dimmed overlay close it, and tapping a menu
 * link closes it too (the page is a one-pager, so the link just
 * scrolls to its section). The floating menu button (a round
 * button that floats like the WhatsApp button, bottom-left) also
 * opens it — it toggles the menu — and because it is a direct
 * child of <body> it keeps working after scrolling, unlike the
 * navbar's panel, which the sticky header's animation transform
 * used to trap (see the .header.sticky-top animation override
 * in css/style.css). This is plain DOM wiring, not React: the
 * toggler, close button, overlay and floating button are static
 * HTML in index.html. On desktop the toggler and the floating
 * button are hidden by CSS (below xl only), so none of this
 * runs there. */
function setMobileMenu(open) {
  document.body.classList.toggle('mobile-menu-open', open);
  const floatBtn = document.getElementById('mobile-menu-float');
  if (floatBtn) {
    floatBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
}
const menuToggle = document.getElementById('mobile-menu-toggle');
if (menuToggle) {
  menuToggle.addEventListener('click', () => setMobileMenu(true));
}
const menuClose = document.getElementById('mobile-menu-close');
if (menuClose) {
  menuClose.addEventListener('click', () => setMobileMenu(false));
}
const menuOverlay = document.getElementById('mobile-menu-overlay');
if (menuOverlay) {
  menuOverlay.addEventListener('click', () => setMobileMenu(false));
}
const menuFloat = document.getElementById('mobile-menu-float');
if (menuFloat) {
  menuFloat.addEventListener('click', () => {
    setMobileMenu(!document.body.classList.contains('mobile-menu-open'));
  });
}
if (menuMount) {
  menuMount.addEventListener('click', (e) => {
    if (e.target.closest('a.nav-link')) setMobileMenu(false);
  });
}

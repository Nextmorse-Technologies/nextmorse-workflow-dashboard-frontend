import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LocaleProvider } from './i18n.js';
import MaintenancePackages from './components/MaintenancePackages.jsx';
import Services from './components/Services.jsx';
import Testimonials from './components/Testimonials.jsx';
import ContactInfo from './components/ContactInfo.jsx';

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
 *
 * The only login touchpoint is the +Add button on the packages:
 * signed in is the same session the dashboard uses (the token
 * login.html stores in sessionStorage), so a visitor who signed
 * into the dashboard sees the +Add button on the site too;
 * everyone else sees the package cards only. The locale is the
 * website's own saved choice (localStorage, 'nextmorse_site_locale'),
 * English by default — the site never requires the dashboard. */

const packagesMount = document.getElementById('maintenance-packages');
if (packagesMount) {
  let signedIn = false;
  try {
    signedIn = !!window.sessionStorage.getItem('nextmorse_dash_token');
  } catch {
    signedIn = false;
  }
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

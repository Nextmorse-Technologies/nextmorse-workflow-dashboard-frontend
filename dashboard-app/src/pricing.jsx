import React from 'react';
import { createRoot } from 'react-dom/client';
import { LocaleProvider } from './i18n.js';
import MaintenancePackages from './components/MaintenancePackages.jsx';

/* Pricing-page widget — the same MaintenancePackages component
 * the dashboard CMS uses, mounted on nextmorse.com/pricing.html
 * into <div id="maintenance-packages">.
 *
 * Signed in is the same session the dashboard uses: the token
 * login.html stores in sessionStorage. So a visitor who signed
 * into the dashboard sees the +Add button on the pricing page
 * too; everyone else sees the package cards only. The locale
 * follows the dashboard's saved choice (localStorage), English
 * by default. */

const mount = document.getElementById('maintenance-packages');
if (mount) {
  let signedIn = false;
  try {
    signedIn = !!window.sessionStorage.getItem('nextmorse_dash_token');
  } catch {
    signedIn = false;
  }
  createRoot(mount).render(
    <React.StrictMode>
      <LocaleProvider>
        <MaintenancePackages signedIn={signedIn} />
      </LocaleProvider>
    </React.StrictMode>,
  );
}

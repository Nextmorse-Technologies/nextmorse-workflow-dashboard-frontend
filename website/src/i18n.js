import { createContext, createElement, useContext, useState } from 'react';

/* Locale for the public website — English or Nepali, Devanagari
 * wherever possible. This is the WEBSITE's own i18n, separate from
 * the dashboard's (dashboard-app/src/i18n.js): the website and the
 * dashboard frontend stay separate, so this file holds only what
 * the website's React (the packages widget) needs.
 *
 * The dictionary is keyed by the English string itself, so a
 * missing translation falls back to English instead of a blank
 * or a broken key. Amounts render as NPR in English and नेरू
 * with Devanagari digits in Nepali (via digits()). Package
 * content (names, descriptions, feature lines) is the product
 * record, so it stays in English; only the component's chrome
 * (headings, buttons, form labels) follows the toggle.
 *
 * The choice persists in localStorage under the website's own
 * key ('nextmorse_site_locale'), not the dashboard's — the site
 * stands alone and never requires the dashboard or a login. */

const DEVANAGARI = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toNepaliDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => DEVANAGARI[Number(d)]);
}

export function formatMoney(n, locale) {
  if (n === null || n === undefined || n === '') return '—';
  const num = Number(n);
  if (Number.isNaN(num)) return '—';
  const grouped = num.toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return locale === 'ne' ? 'नेरू ' + toNepaliDigits(grouped) : 'NPR ' + grouped;
}

const STRINGS = {
  // Maintenance packages (the website widget) — chrome only.
  // Package names, descriptions and feature lines are the product
  // record and stay in English.
  'Web App Maintenance Packages': 'वेब एप मर्मतसम्भार प्याकेजहरू',
  'Keep your custom PHP web app secure, updated, and hassle-free.': 'तपाईंको कस्टम PHP वेब एप सुरक्षित, अद्यावधिक र झन्झटमुक्त राख्नुहोस्।',
  'Compare Maintenance Packages': 'मर्मतसम्भार प्याकेजहरू तुलना गर्नुहोस्',
  'What These Packages Cover': 'यी प्याकेजहरूले के समेट्छन्',
  'Benefits for Organizations': 'संस्थाहरूका लागि फाइदाहरू',
  'Terms & Conditions in Brief': 'सर्त तथा नियमहरू संक्षेपमा',
  'Featured package': 'विशेष प्याकेज',
  'Select Plan': 'योजना छान्नुहोस्',
  'Questions? Write to': 'प्रश्नहरू छन्? लेख्नुहोस्',
  'or call': 'वा कल गर्नुहोस्',
  'Feature': 'सुविधा',
  'month': 'महिना',
  'year': 'वर्ष',
  'Description': 'विवरण',
  'Package name': 'प्याकेजको नाम',
  'Monthly price (NPR)': 'मासिक मूल्य (रू)',
  'Yearly price (NPR)': 'वार्षिक मूल्य (रू)',
  'Monthly price (USD, optional)': 'मासिक मूल्य (USD, वैकल्पिक)',
  'Yearly price (USD, optional)': 'वार्षिक मूल्य (USD, वैकल्पिक)',
  'Features (one per line)': 'सुविधाहरू (प्रति लाइन एक)',
  'Add package': 'प्याकेज थप्नुहोस्',
  'Add a package': 'प्याकेज थप्नुहोस्',
  'Add another maintenance package.': 'अर्को मर्मतसम्भार प्याकेज थप्नुहोस्।',
  'Give the package a name.': 'प्याकेजलाई नाम दिनुहोस्।',
  'Give a monthly price in NPR.': 'रू मा मासिक मूल्य दिनुहोस्।',
  'Give a yearly price in NPR.': 'रू मा वार्षिक मूल्य दिनुहोस्।',
  'Remove': 'हटाउनुहोस्',
  'Cancel': 'रद्द गर्नुहोस्',
  // Clients (+Client button) — chrome only.
  // Client names and URLs are the site record and stay in English.
  'Add Client': 'ग्राहक थप्नुहोस्',
  'Add a client': 'ग्राहक थप्नुहोस्',
  'Add another client.': 'अर्को ग्राहक थप्नुहोस्।',
  'Client name': 'ग्राहकको नाम',
  'Website URL': 'वेबसाइट URL',
  'Logo URL (optional)': 'लोगो URL (वैकल्पिक)',
  'Give the client a name.': 'ग्राहकलाई नाम दिनुहोस्।',
  'Give a website URL.': 'वेबसाइट URL दिनुहोस्।',
  // Menu (the top navigation) — chrome only.
  // Menu labels and links are the site record and stay in English.
  'Label': 'लेबल',
  'Link': 'लिङ्क',
  'Add menu item': 'मेनु आइटम थप्नुहोस्',
  'Edit menu item': 'मेनु आइटम सम्पादन गर्नुहोस्',
  'Reset menu item': 'मेनु आइटम रिसेट गर्नुहोस्',
  'Save': 'सेभ गर्नुहोस्',
  'Add': 'थप्नुहोस्',
  'Remove menu item': 'मेनु आइटम हटाउनुहोस्',
};

export function translate(key, locale, vars) {
  let s = locale === 'ne' ? (STRINGS[key] ?? key) : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split('{' + k + '}').join(String(v));
    }
  }
  return s;
}

const LocaleContext = createContext({
  locale: 'en',
  setLocale: () => {},
  t: (key, vars) => translate(key, 'en', vars),
  money: (n) => formatMoney(n, 'en'),
  digits: (v) => String(v),
});

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(() => {
    try {
      const saved = localStorage.getItem('nextmorse_site_locale');
      return saved === 'ne' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const setLocale = (next) => {
    const value = next === 'ne' ? 'ne' : 'en';
    setLocaleState(value);
    try {
      localStorage.setItem('nextmorse_site_locale', value);
    } catch {
      /* Private browsing or blocked storage — the toggle still
         works for this session. */
    }
  };
  const value = {
    locale,
    setLocale,
    t: (key, vars) => translate(key, locale, vars),
    money: (n) => formatMoney(n, locale),
    digits: (v) => (locale === 'ne' ? toNepaliDigits(v) : String(v)),
  };
  /* createElement, not JSX: this file is .js, and Vite does not
     parse JSX in .js files — the build failed on this line. */
  return createElement(LocaleContext.Provider, { value }, children);
}

export function useLocale() {
  return useContext(LocaleContext);
}

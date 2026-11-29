import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Pricing-page widget build — a second, separate build from the
 * dashboard app. It bundles src/pricing.jsx (the same
 * MaintenancePackages component the dashboard CMS uses) into a
 * single file, js/maintenance-packages.js at the repo root, which
 * pricing.html loads. The dashboard build (vite.config.js) is
 * untouched.
 *
 * Run: npm run build:pricing
 * Output: ../js/maintenance-packages.js (committed, like dist/).
 * emptyOutDir is off on purpose — js/ holds the site's other
 * scripts (jQuery, Bootstrap, custom.js) and must not be wiped. */
export default defineConfig({
  plugins: [react()],
  /* The bundle runs in a plain browser page, where `process` does
     not exist — React's code still references process.env.NODE_ENV,
     and the normal app build replaces it, but lib mode does not.
     Define it explicitly so the bundle never touches `process`. */
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  build: {
    lib: {
      entry: 'src/pricing.jsx',
      name: 'MaintenancePackagesWidget',
      formats: ['iife'],
      fileName: () => 'maintenance-packages.js',
    },
    outDir: '../js',
    emptyOutDir: false,
  },
});

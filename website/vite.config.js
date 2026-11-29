import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Website widget build — the public site's React, built from
 * website/ (NOT from dashboard-app/). It bundles src/pricing.jsx
 * (the homepage React: MaintenancePackages + Services +
 * Testimonials) into a single file, dist/maintenance-packages.js
 * inside this folder (website/), which the homepage (index.html)
 * and pricing.html load. The build output stays in the same folder
 * as the code — it does NOT go out to the repo-root js/ folder. The website
 * and the dashboard frontend stay separate: this app has its own
 * package.json, its own source, and its own build. It reads its
 * data from website.sqlite via src/websiteData.json (generated
 * by data/build-website-data.py) — no dashboard, no login, no
 * API key at runtime. The only login touchpoint is the +Add
 * button, which reads the dashboard session token from
 * sessionStorage and shows only when it is present.
 *
 * Run (from website/): npm run build
 * Output: dist/maintenance-packages.js (committed, like
 * dashboard-app/dist/). emptyOutDir is on — dist/ holds only this
 * build's output, so wiping it on each build is safe. */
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
    outDir: 'dist',
    emptyOutDir: true,
  },
});

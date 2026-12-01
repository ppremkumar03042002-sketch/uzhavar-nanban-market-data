UZHAVAR NANBAN — NEW WEBSITE DESIGN
===================================

This package refreshes the visual design across the existing website while keeping the existing Supabase authentication logic and page content.

Included:
- index.html — new landing page, sign-in/sign-up, founder profile and YouTube link
- style.css — shared redesign for homepage, dashboard, crop guide, water, market, calculator and reset pages
- script.js — existing Supabase authentication and page behaviour
- dashboard.html
- crop-guide.html
- water.html
- market.html
- calculator.html
- reset-password.html
- prem-profile.jpg — the profile photo you uploaded
- assets/ — hero farmer image and crop photos

HOW TO DEPLOY:
1. Extract this ZIP on your computer.
2. Open your GitHub repository.
3. Upload/replace all files and the assets folder in the repository root.
4. Keep the folder structure exactly as shown. Do not upload the ZIP file itself as the only website file.
5. Commit changes. Netlify should deploy automatically.

IMPORTANT:
- The Supabase URL and publishable key remain in script.js. Do not replace the file with a blank script.
- No Supabase service_role key is included.
- The founder card uses the uploaded portrait at prem-profile.jpg.
- The YouTube button uses the channel URL already present in your existing homepage: https://youtube.com/@naamuzhavan?si=z2-GNFwwWGS7-ucq
- The farmer hero and crop images are supplied in assets/.
- The displayed site is still a static front end; do not treat browser-side page checks as server-side protection for private data.


PWA / ANDROID APP ADDITIONS
==========================
This project is configured as an installable Progressive Web App (PWA).

New files:
- service-worker.js — network-first app caching; external Supabase and market-data requests are not intercepted
- pwa.js — registers the service worker and handles the browser's install prompt
- icons/icon-192.png and icons/icon-512.png — portrait-based app icons

Updated:
- All HTML pages include the web app manifest and theme color.
- Homepage has an Install App button that appears when the browser offers installation.
- Existing pages, Supabase client logic, language preference and market page are retained.

DEPLOY:
1. Extract this ZIP.
2. Upload the CONTENTS of the uzhavar_nanban_website folder to the ROOT of the GitHub repository connected to Netlify (not the parent folder and not the ZIP itself).
3. Commit/push the changes and wait for Netlify deploy.
4. Test:
   https://naam-uzhavan.netlify.app/manifest.json
   https://naam-uzhavan.netlify.app/service-worker.js

ANDROID INSTALL:
Open https://naam-uzhavan.netlify.app/ in Chrome on Android.
Use Chrome menu > Install app (or the Install App button if it appears).

NOTES:
- This is a free installable PWA, not a Play Store APK.
- Website changes appear when the app is online; offline use is limited to cached pages and resources.
- Supabase authentication still requires internet access.
- Ensure Supabase Authentication > URL Configuration allows:
  https://naam-uzhavan.netlify.app/**

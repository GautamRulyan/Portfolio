# HANDOFF

**Project:** Gautam Rulyan's portfolio, a cinematic 2.5D "Celestial Observatory". Live at https://gautamrulyan.cloud/, served by GitHub Pages from this repo (`GautamRulyan/Portfolio`, branch `main`). Goal now: small updates from feedback.

**Done:**
- Full rebuild, live since 3 Dec 2026. Plain HTML/CSS/JS, no build step; what is in this repo is what is served.
- `index.html`: all content, six scenes (home, achievements, teaching, projects, research, contact).
- `css/main.css`: all styles. `html.cine` = cinematic mode; otherwise stacked (no JS / reduced motion).
- `js/main.js`: entry point. `js/cine.js`: scroll camera, parallax, cloud cover, scene switching.
- `js/clouds.js`: WebGL clouds (transitions + bank that settles at the bottom). `js/dust.js`: gold motes.
- `js/orbit.js`: revolving displays, `data-orbit` = ring (achievements), drum (teaching), prism (projects), stack (research); count-up figures.
- `js/ui.js`: rail, message dialog, sound toggle, CV link check. `vendor/`: Lenis smooth scroll.
- `assets/scenes/`: painted layers `s{1-6}-{far,fg}[-mobile].{avif,webp}`.
- Teaching figures: AMC 15, AIME 4, SASMO 11, INMO 1 (cleared in 2025, reached camp); the 4 who cleared RMO in 2026 will sit INMO.
- Projects: Aspire Olympiad ecosystem (site, Google Play, Microsoft Store links), Aspire IELTS, Aspire Board, NIVA triage.
- `pay/` (15 Dec 2026): fee slip and UPI payment page for Aspire Olympiad, opened from a link in the academy's WhatsApp message (`pay/?s=<slip id>`). Reads one slip from the academy's Firebase; the academy admin site makes the slips. QR codes by `vendor/qrcode.js` (qrcode-generator 1.4.4, MIT). Not linked from the main site.

**Working notes:**
- Edit `index.html` directly. The old generator (`scripts/build-html.mjs`), Playwright tests, design docs and full-size source art were never in this repo, and the local folder holding them was not found on 14 Dec 2026.
- Preview: `npx http-server -p 8765 -c-1 .` (ES modules need a server, not file://). Judge speed in a real browser.
- Deploy: commit and push to `main` from the GautamRulyan GitHub account; Pages publishes in a minute or two.
- Keep `CNAME` and `.nojekyll`; removing `CNAME` breaks the domain.
- This repo is public: no private details in this file.

**Next:**
- Add `assets/Gautam-Rulyan-CV.pdf` so the hidden Download CV button appears (its absence causes one expected 404).
- Aspire IELTS Windows app and website are labelled "in development"; update the tags and add links when live.
- If the old project folder turns up, put its generator, tests and source art in a private repo.

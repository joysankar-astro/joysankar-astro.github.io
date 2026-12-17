# Joysankar Majumdar

Academic homepage, live at **https://joysankar-astro.github.io**

Single-page site in plain HTML with one stylesheet and a few small scripts. There is no build step.

- `index.html` holds all the content.
- `assets/style.css` sets the layout and colours. Dark mode follows the system setting.
- `assets/sky.js` draws the night-sky header: twinkling stars, flaring transients and an observatory that slews to them. It also shows the live Warsaw sidereal time and Moon phase, and fades sections in on scroll.
- `assets/lightcurve.js` draws the reading-progress bar at the bottom, a TDE light curve. Its data points are simulated, and seeded so they look the same on every visit.
- `assets/collab.js` draws the collaboration globe: lines from Warsaw to every institute on my OpenAlex works. It reads `assets/collab-data.js` (generated, see below) and `assets/world.js` (Natural Earth country outlines), and loads d3-geo and topojson-client from jsDelivr.
- `assets/programme.js` fills in the status line of observing programmes (countdown, progress, completed).
- `tools/collab.py` rebuilds `assets/collab-data.js` from my OpenAlex profile (A5114634112).

Animations switch off when a visitor asks for reduced motion.

## Updating

To add a publication, copy one `<li>` in the right list (Refereed, Preprints, or ATels, TNS reports and GCNs) in `index.html`.

To refresh the collaboration map after new papers reach OpenAlex, run `python3 tools/collab.py`. It needs only the Python standard library. The map counts every OpenAlex work, including datasets and software.

The CSS and JS links in `index.html` end in `?v=YYYYMMDD`. Change that date (and the footer date) whenever a file in `assets/` changes, so browsers fetch the new version instead of a cached one.

Preview locally with `python3 -m http.server` in this folder, then commit and push to `main`. GitHub Pages deploys it automatically.

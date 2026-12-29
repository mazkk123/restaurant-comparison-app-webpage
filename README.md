# Table finder

Find restaurants on a real map, compare them, keep a shortlist and book.

Live site: https://mazkk123.github.io/restaurant-comparison-app-webpage/ (updates a few minutes after each push to `main`).

- `index.html`, `style.css`, `app.js`: the website. No build step.
- `img/dishes`: dish photos, credited in `CREDITS.md`.
- `vendor/leaflet`: the map library.
- `claude/`: the earlier version that runs inside Claude.

## Data

Places come from OpenStreetMap (Overpass, with Nominatim as backup). It has no ratings, so cards show a labelled photo of a typical dish.

Each visitor can paste their own Google key to see ratings, reviews, prices, opening times and restaurant photos. In Google Cloud turn on Places API (New), and YouTube Data API v3 for videos. Restrict the key to `https://mazkk123.github.io/*` and those APIs, and set daily limits. Never commit it. Google limits how long its data may be stored, and the shortlist keeps a copy in the browser, so review its terms before opening the site to many people.

OpenStreetMap's free map and search services are for light use. A busy site needs a paid provider.

## Tests

`node tests/web.js` (website) and `node tests/claude.js` (Claude version). Both need Playwright and use made-up restaurants.

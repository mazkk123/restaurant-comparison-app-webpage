# Table finder

Search, compare and save restaurants. One page, no build step: `index.html`.

It runs in two ways:

- **Public website** (for example GitHub Pages): results come from OpenStreetMap, or from Google Places when you add your own key in the page. Saved lists stay in that browser.
- **Claude artifact**: Claude searches the web for ratings, Michelin stars, offers and blog posts, and drafts reviews.

## Publish the website

Settings > Pages > Deploy from a branch > `main` and `/ (root)` > Save. The address is https://mazkk123.github.io/restaurant-comparison-app-webpage/

## Google ratings

Create a key in Google Cloud with Places API (New) and billing turned on. Restrict it to `https://mazkk123.github.io/*` and to that API, and set a daily request limit. Paste it under "Turn on Google ratings". Never commit it. Google limits how long its data may be stored, so review its terms before opening the site to many people.

## Tests

`node tests/smoke.js` (Claude version) and `node tests/web.js` (website). Both need Playwright and use made-up restaurants.

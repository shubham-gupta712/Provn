# goIRL

Discover places across India and plan trips. A mobile-first web app (plain HTML, CSS and ES modules, no build step), served by GitHub Pages: https://shubham-gupta712.github.io/Provn/

## Screens
- **Discover** (`#/`): hero, search, interests, "Worth the journey", map preview, curated journeys, saved and recent places, hidden gems.
- **Explore** (`#/explore`): full-screen India map with interest filters, place markers, preview card, zoom, India overview and "my location".
- **Discover view** (`#/discover?i=mountains,beaches&s=Kerala`): browse with several interests and a state filter.
- **Place** (`#/place/<id>`): photo, intro, highlights, usual best season, nearby places, journeys, save, add to trip.
- **Journey** (`#/journey/<id>`): a curated multi-stop route; "Plan this trip" copies it into My trips.
- **My trips** (`#/trips`, `#/trip/<id>`): create, rename, add days, move stops between days, remove, delete; trip map; Google Maps directions per day.
- **Saved** (`#/saved`).

## Content
All destinations, journeys and the hero live in `js/data.js`. Photos are Wikimedia Commons files, loaded from upload.wikimedia.org and credited on each place page and in Profile → Photo credits.

## Storage
No accounts or server. Saved places and trips are kept in the browser's localStorage on that phone (`js/store.js`).

## Map
MapLibre GL JS (loaded from jsDelivr when a map is first shown) draws `data/states.json` (LGD state boundaries, CC0). No tile server or API key. Lines between trip stops are straight dashed lines showing order, not roads.

## Files
- `index.html`: shell, icon sprite, bottom navigation
- `css/app.css`: design tokens and all styles
- `js/app.js`: router, screens and interactions
- `js/data.js`: content
- `js/store.js`: saved places and trips
- `js/map.js`: map helper
- `privacy.html`, `manifest.json`, icons, `logo.png`

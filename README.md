# goIRL

Discover places in India, starting with Maharashtra and plan trips. A mobile-first web app (plain HTML, CSS and ES modules, no build step), served by GitHub Pages: https://shubham-gupta712.github.io/Provn/

## Screens
- **Discover** (`#/`): headline, swipeable featured places, search, photo interest tiles, curated rails (near you, hidden gems, nature, heritage, mountains), photo region cards, journeys, saved and recent places.
- **Region** (`#/discover?r=north`): interest chips that filter the places in place, state tiles, two-column place grid.
- **Discover view** (`#/discover?i=mountains,beaches&s=Kerala`): browse with several interests and a state filter.
- **Place** (`#/place/<id>`): photo, intro, highlights, usual best season, nearby places, journeys, save, add to trip.
- **Journey** (`#/journey/<id>`): a curated multi-stop route; "Plan this trip" copies it into My trips.
- **My trips** (`#/trips`, `#/trip/<id>`): create, rename, add days, move stops between days, remove, delete; trip map; Google Maps directions per day.
- **Profile** (`#/profile`): saved places, photo credits, privacy, clear data, admin link.
- **Admin** (`#/admin`): Google sign-in (admin account only). Overview stats, add/edit/delete places with photo upload, journeys, import built-in content.

## Content
Live content is in Firestore (`destinations`, `journeys`) and is edited in the admin dashboard. Photos upload to Cloudinary. Until content is imported, the app shows the built-in list in `js/data.js`. Visitors' phones cache the last content they loaded.

## Storage
No accounts or server. Saved places and trips are kept in the browser's localStorage on that phone (`js/store.js`).

## Backend
- `js/cloud.js`: Firebase project `provn-96604` (Google sign-in for the admin, Firestore for content) and Cloudinary (`y3geoabc`, unsigned preset `provn_unsigned`).
- `firestore.rules`: publish these in the Firebase console.

## Files
- `index.html`: shell, icon sprite, bottom navigation
- `css/app.css`: design tokens and all styles
- `js/app.js`: router, screens and interactions
- `js/data.js`: content
- `js/store.js`: saved places and trips
- `js/cloud.js`: Firebase and Cloudinary
- `js/art.js`: illustrations
- `privacy.html`, `manifest.json`, icons, `logo.png`

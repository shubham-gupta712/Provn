# GoIRL

Explore India on an interactive map, add places to your trip, and get a day-by-day plan with travel, stay and cost estimates.

- Live: https://shubham-gupta712.github.io/Provn/ (GitHub Pages)
- Firebase project: provn-96604 (Auth + Firestore). Rules: `firestore.rules`
- Photos: Cloudinary (unsigned uploads)

## Tabs
- **Explore**: India → state → district map (MapLibre GL JS). Category chips, clustered place markers, a place card (save, add to trip, directions, details), your location, and a trip overlay (numbered stops in visit order; straight dashed lines, not road routes).
- **Planner**: starting city, travel mode, stay level, travellers, hours a day. Orders the stops for the least travel and estimates cost.
- **Profile**: saved trips, profile, help and legal pages, admin console (admin only).

## Data
- `data/states.json`, `data/districts/*.json`: LGD district boundaries (Dec 2023 snapshot, CC0), simplified.
- `fonts/Noto Sans Medium/*.pbf`: map label glyphs, self-hosted (Noto Sans, SIL OFL; from protomaps/basemaps-assets). No map tile server or API key is used.
- `data/places.json`: built-in sample places, used until the admin imports places into Firestore.
- Firestore: `places` (admin-managed), `config/planner` (starting cities, rates), `users/{uid}` (profile), `users/{uid}/data/cart` (trip ids, plan settings, saved places), `users/{uid}/trips`.

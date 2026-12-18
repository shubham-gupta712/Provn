# goIRL

Post plans people can join (games, dining, movies, hangouts), see who's going live, share photos and videos, and tag each other. A mobile-first web app (plain HTML, CSS and ES modules, no build step), served by GitHub Pages: https://shubham-gupta712.github.io/Provn/

## Screens
- **Feed** (`#/feed`, opens first): upcoming plans with search, city, activity and quick filters; Post a plan (one-screen board); plan page `#/plan/<id>` with join or request, live "who's going", host tools.
- **Discover** (`#/discover`): live stream of photo and video posts, people tagged, linked plans; Share a photo or video; find people. Single post: `#/post/<id>`.
- **Profile** (`#/profile`): your posts, posts you're tagged in, your plans and saved plans, settings. Other people: `#/u/<uid>`.

## Data (Firestore, project `provn-96604`)
- `plans`: plans and who's going (live via onSnapshot); `plans/{id}/private/info`: group-chat link (host and people going only)
- `posts`: photos/videos (Cloudinary URLs), caption, tags (uid → name) and tagIds
- `people`: public name, photo and city, used for tagging and profiles
- `members`: private sign-up answers; `users/{uid}/data/app`: saved plans
- `firestore.rules`: publish these in the Firebase console

## Files
- `index.html`: shell, icon sprite, bottom navigation
- `css/app.css`: styles
- `js/app.js`: router, screens and interactions
- `js/store.js`: saved plans on the phone
- `js/cloud.js`: Firebase and Cloudinary (`y3geoabc`, unsigned preset `provn_unsigned`, uploads to `/auto/upload` for photos and videos)
- `privacy.html`, `manifest.json`, icons, `logo.png`

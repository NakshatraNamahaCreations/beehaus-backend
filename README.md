# Bee Haus backend

The server-side code of the Bee Haus website: bookings, availability, admin login and website content.

This repo is a copy of the backend files for reference. It does not run on its own. The backend runs inside the Next.js website project at https://github.com/NakshatraNamahaCreations/beehaus, at the same paths as here.

## What is here

| Path | What it does |
| --- | --- |
| `src/app/api/bookings` | Guests send booking requests from the website |
| `src/app/api/availability` | Which nights a suite is free |
| `src/app/api/media/[file]` | Serves photos uploaded in the admin panel |
| `src/app/api/admin/login`, `logout`, `me` | Admin sign-in (JWT in the `bh_admin` cookie) |
| `src/app/api/admin/bookings` | List, create and update bookings |
| `src/app/api/admin/blocks` | Block and re-open nights |
| `src/app/api/admin/calendar`, `availability`, `suites` | Calendar, free-suite search, booking counts |
| `src/app/api/admin/content` | Edit suites, add-ons, gallery, contact details and policies |
| `src/app/api/admin/media` | Upload photos (JPEG, PNG, WebP, up to 3.5 MB) |
| `src/lib/server` | MongoDB connection, models, auth, booking and content logic |
| `src/lib/*.ts` | Shared code the server uses: default content, pricing, dates |
| `scripts/create-admin.mjs` | Creates or resets an admin login |

## Settings

Copy `.env.example` to `.env.local` and fill in:

- `MONGODB_URI`: the MongoDB Atlas connection string
- `MONGODB_DB`: the database name (default `beehaus`)
- `JWT_SECRET`: a random string of 32+ characters

Create an admin login (run in the website project):

```
npm run create-admin -- <email> <password> "<name>"
```

# Bee Haus backend (API)

The Bee Haus API, live at **https://api.bhaus.in**: bookings, availability, admin login, photo
uploads and website content. It runs on its own; the website (bhaus.in) and the admin panel
(admin.bhaus.in) call it.

Built with Next.js route handlers (no pages) and MongoDB Atlas.

## Endpoints

| Method & path | What it does |
| --- | --- |
| `GET /` | Is the API up? |
| `GET /api/health` | Is the API up, and can it reach the database? |
| `GET /api/content` | Everything the website shows: suites, add-ons, gallery, contact details, policies |
| `GET /api/availability?suite=<slug>&from=&to=` | Nights a suite is already taken |
| `POST /api/bookings` | A guest's booking request from the website |
| `GET /api/media/<id>.<ext>` | An uploaded photo |
| `POST /api/admin/login` · `POST /api/admin/logout` · `GET /api/admin/me` | Admin sign-in (JWT in the `bh_admin` cookie) |
| `/api/admin/bookings`, `/api/admin/bookings/<id>` | List, create and update bookings |
| `/api/admin/blocks`, `/api/admin/blocks/<id>` | Block and re-open nights |
| `GET /api/admin/calendar`, `/api/admin/availability`, `/api/admin/suites` | Calendar, free-suite search, booking counts |
| `GET/PUT /api/admin/content` | Edit suites, add-ons, gallery, contact details and policies |
| `POST /api/admin/media` | Upload a photo (JPEG, PNG, WebP, up to 3.5 MB) |

### Calling it from the website and the admin panel

- Use the full address: `fetch("https://api.bhaus.in/api/content")`.
- Admin calls must send the login cookie: `fetch(url, { credentials: "include" })`.
- Only the sites in `CORS_ORIGINS` may call it from a browser.

## Settings

Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`,
`PUBLIC_API_URL` and `CORS_ORIGINS`.

## Run on your computer

```
npm install
npm run dev          # http://localhost:5101
```

## Deploy on the VPS (pm2 + Nginx)

```
cd /var/www
git clone https://github.com/NakshatraNamahaCreations/beehaus-backend.git bhaus-api
cd bhaus-api
nano .env.local      # the settings above
npm install
npm run build
pm2 start npm --name bhaus-api -- start
pm2 save
```

Nginx (`/etc/nginx/sites-available/bhaus-api`), then `certbot --nginx -d api.bhaus.in`:

```
server {
    server_name api.bhaus.in;
    client_max_body_size 10M;
    location / {
        proxy_pass http://127.0.0.1:5101;
        include /etc/nginx/proxy_params;
    }
}
```

Update later: `cd /var/www/bhaus-api && git pull && npm install && npm run build && pm2 restart bhaus-api`

## Admin login

```
npm run create-admin -- <email> "<password of 10+ characters>" "<name>"
```

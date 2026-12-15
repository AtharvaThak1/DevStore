# DevStore (APK Store)

A small app store where developers sign in with GitHub or Google, publish Android APK releases (by download link), and users browse and download apps. It includes download counts, abuse reporting and an admin moderation panel.

- **Frontend:** React 19 + Vite + Tailwind CSS 4, deployed on Vercel
- **Backend:** Node.js + Express 5 + MongoDB (Mongoose), deployed on Render
- **Auth:** OAuth (GitHub / Google) via Passport, then a JWT stored in `localStorage` and sent as a `Bearer` token

## Features

- Sign in with GitHub or Google (no passwords)
- Browse and search apps, with app detail pages and release history
- Publish apps and releases (HTTPS download link, version, changelog, min Android version)
- Developer dashboard to edit or delete your own apps
- Download counter per release
- Report an app (malware, broken link, copyright, other)
- Admin panel to review and moderate reports

## Project structure

```
.
├── backend/
│   ├── config/         # MongoDB connection, Passport strategies
│   ├── controllers/    # auth, app, report logic
│   ├── middleware/     # requireAuth (JWT), requireAdmin
│   ├── models/         # User, App, Release, Report
│   ├── routes/         # /auth, /api/apps, /api/reports
│   ├── utils/token.js  # JWT signing
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/client.js        # axios instance + token helpers
    │   ├── store/useAuthStore.js
    │   ├── components/          # Navbar, ProtectedRoute, Card, ...
    │   └── pages/               # Home, Login, OAuthSuccess, Publish,
    │                            # AppDetail, Dashboard, Admin
    └── vercel.json
```

## How authentication works

1. User clicks **Continue with GitHub/Google** and the browser goes to `GET {API}/auth/{provider}`.
2. After the provider approves, it calls `GET /auth/{provider}/callback` on the backend.
3. The backend finds or creates the user, signs a 7-day JWT, and redirects to
   `{CLIENT_URL}/oauth-success#token=<jwt>`. The token is in the URL hash, so it never reaches server logs.
4. The `OAuthSuccess` page saves the token in `localStorage`, removes it from the URL, and loads the user via `GET /auth/me`.
5. Every request made through `api/client.js` sends `Authorization: Bearer <token>`.
6. Logout simply deletes the token from `localStorage`. A `401` response also clears it.

Cookies are not used, so the setup works across different domains (Vercel and Render).

> `vercel.json` rewrites `/auth/*` and `/api/*` to the Render backend. Don't add frontend routes under `/auth/...` because they would be proxied to the backend. That's why the callback page is `/oauth-success`.

## API overview

| Method | Route                                             | Auth   | Description                                            |
| ------ | ------------------------------------------------- | ------ | ------------------------------------------------------ |
| GET    | `/auth/google`, `/auth/github`                    | -      | Start OAuth                                            |
| GET    | `/auth/google/callback`, `/auth/github/callback`  | -      | OAuth callback, redirects to the frontend with a token |
| GET    | `/auth/me`                                        | Bearer | Current user                                           |
| POST   | `/auth/logout`                                    | -      | Stateless, the client deletes its token                |
| GET    | `/api/apps`                                       | -      | List apps                                              |
| GET    | `/api/apps/mine`                                  | Bearer | Your apps                                              |
| GET    | `/api/apps/:appSlug`                              | -      | App details and releases                               |
| POST   | `/api/apps`                                       | Bearer | Publish an app                                         |
| PATCH  | `/api/apps/:appId`                                | Bearer | Update your app                                        |
| DELETE | `/api/apps/:appId`                                | Bearer | Delete your app                                        |
| POST   | `/api/apps/:appSlug/releases/:releaseId/download` | -      | Record a download                                      |
| POST   | `/api/reports`                                    | -      | Report an app                                          |
| GET    | `/api/reports`                                    | Admin  | List reports                                           |
| PATCH  | `/api/reports/:reportId`                          | Admin  | Moderate a report                                      |

## Getting started (local)

### Prerequisites

- Node.js 18+ (20+ recommended)
- A MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- A GitHub OAuth app and/or a Google OAuth client

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/devstore
JWT_SECRET=use_a_long_random_string

# Frontend origin(s), comma-separated, no trailing slash
CLIENT_URL=http://localhost:5173

GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_CALLBACK_URL=http://localhost:5000/auth/github/callback

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback

# Optional: comma-separated emails that get admin access
ADMIN_EMAILS=you@example.com
```

Run it:

```bash
node server.js
# or with auto-reload
node --watch server.js
```

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev
```

Open http://localhost:5173.

## Deployment

### Backend on Render

- **Root directory:** `backend`
- **Build command:** `npm install`
- **Start command:** `node server.js`
- **Environment variables:** all the variables from the `.env` above, with:
  - `NODE_ENV=production`
  - `CLIENT_URL=https://<your-app>.vercel.app` (exact Vercel URL, no trailing slash)
  - `GITHUB_CALLBACK_URL=https://<your-render-app>.onrender.com/auth/github/callback`
  - `GOOGLE_CALLBACK_URL=https://<your-render-app>.onrender.com/auth/google/callback`

### Frontend on Vercel

- **Root directory:** `frontend`
- **Framework preset:** Vite
- **Environment variable:**

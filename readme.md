# DevStore (APK Store)

A developer-focused app store where developers sign in with GitHub or Google, publish APK releases, and users can browse, download and report apps.

**Live demo:** https://dev-store-murex.vercel.app/

## Features

- OAuth-only sign in (GitHub and Google), with no passwords
- Stateless JWT auth stored in `localStorage` and sent as a `Authorization: Bearer` header
- Publish apps with title, summary, description, category, icon and screenshots
- Multiple releases per app, with download tracking
- Developer dashboard to edit or delete your own apps
- Report system, plus an admin panel to moderate reports
- Responsive UI

## Tech Stack

| Layer    | Tech                                                         |
| -------- | ------------------------------------------------------------ |
| Frontend | React 19, Vite, React Router, Zustand, Axios, Tailwind CSS 4 |
| Backend  | Node.js, Express 5, Passport (Google and GitHub OAuth)       |
| Database | MongoDB (Mongoose)                                           |
| Auth     | JSON Web Tokens                                              |
| Hosting  | Vercel (frontend), Render (backend)                          |

## Project Structure

```
DevStore/
├── backend/
│   ├── config/         # MongoDB + Passport strategies
│   ├── controllers/    # auth, app, report logic
│   ├── middleware/     # requireAuth, requireAdmin
│   ├── models/         # User, App, Release, Report
│   ├── routes/         # /auth, /api/apps, /api/reports
│   ├── utils/          # JWT helper
│   └── server.js
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/        # axios client (token interceptor)
    │   ├── components/ # Navbar, ProtectedRoute, Card, ...
    │   ├── pages/      # Home, Login, OAuthSuccess, Publish, AppDetail, Dashboard, Admin
    │   └── store/      # zustand auth store
    └── vercel.json
```

## Authentication Flow

1. User clicks **Continue with GitHub / Google** and is sent to `GET /auth/:provider`.
2. After OAuth, the backend signs a 7-day JWT and redirects to
   `CLIENT_URL/oauth-success#token=<jwt>`.
3. The frontend saves the token in `localStorage` and loads the user from `GET /auth/me`.
4. Axios attaches `Authorization: Bearer <token>` to every request.
5. Logout just removes the token from `localStorage`.

## Getting Started

### Prerequisites

- Node.js 18+
- A MongoDB database (local or Atlas)
- GitHub and/or Google OAuth credentials

### 1. Clone

```bash
git clone <your-repo-url>
cd DevStore
```

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/devstore
JWT_SECRET=change_me_to_a_long_random_string
CLIENT_URL=http://localhost:5173

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:5000/auth/github/callback

# comma-separated emails that get admin access
ADMIN_EMAILS=you@example.com
```

Start it:

```bash
node server.js
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/auth` and `/api` to `http://localhost:5000`. For a deployed backend, create `frontend/.env`:

```env
VITE_API_URL=https://your-backend.onrender.com
```

## API Overview

| Method | Endpoint                                          | Auth  | Description                  |
| ------ | ------------------------------------------------- | ----- | ---------------------------- |
| GET    | `/auth/google`, `/auth/github`                    | -     | Start OAuth login            |
| GET    | `/auth/me`                                        | Yes   | Current user                 |
| POST   | `/auth/logout`                                    | -     | Logout (client clears token) |
| GET    | `/api/apps`                                       | -     | List apps                    |
| GET    | `/api/apps/mine`                                  | Yes   | Your apps                    |
| GET    | `/api/apps/:appSlug`                              | -     | App details                  |
| POST   | `/api/apps`                                       | Yes   | Publish an app               |
| PATCH  | `/api/apps/:appId`                                | Yes   | Update your app              |
| DELETE | `/api/apps/:appId`                                | Yes   | Delete your app              |
| POST   | `/api/apps/:appSlug/releases/:releaseId/download` | -     | Record a download            |
| POST   | `/api/reports`                                    | -     | Report an app                |
| GET    | `/api/reports`                                    | Admin | List reports                 |
| PATCH  | `/api/reports/:reportId`                          | Admin | Moderate a report            |

## Deployment

**Backend (Render)**

- Build command: `npm install`
- Start command: `node server.js`
- Env vars: same as above, with `NODE_ENV=production` and `CLIENT_URL=https://dev-store-murex.vercel.app` (no trailing slash)
- Set the OAuth callback URLs to your Render URL, for example

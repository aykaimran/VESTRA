# VESTRA

**VESTRA** is a clothing e-commerce experience. The repo is split into a React **frontend** (`frontend/`) and an Express **backend** (`backend/`) that serves a REST auth API backed by MySQL.

## Tech Stack

**Frontend**

| Area | Choice |
| --- | --- |
| Framework | [React 19](https://react.dev) |
| Build tool | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) (via `@tailwindcss/vite`) |
| Routing | [React Router 7](https://reactrouter.com) |
| Fonts | Inter & Montserrat (Google Fonts) |

**Backend**

| Area | Choice |
| --- | --- |
| Runtime | [Node.js](https://nodejs.org) + [Express 4](https://expressjs.com) |
| Database | MySQL via [Sequelize 6](https://sequelize.org) ORM |
| Auth | [JWT](https://github.com/auth0/node-jsonwebtoken) bearer tokens; password hashing with [bcryptjs](https://github.com/dcodeIO/bcrypt.js) |
| API docs | [Swagger UI](https://swagger.io) at `/api-docs` |

## Features

- **Immersive hero section** — full-screen autoplaying background video with layered gradient overlays and staggered, motion-reduced-friendly entrance animations.
- **Responsive navbar** — transparent on load, blurs and gains a border on scroll, with an animated hamburger menu for mobile.
- **Authentication screens** — dedicated Login and Signup pages sharing a reusable `AuthLayout`, with a styled `TextField` and a Google sign-in button.
- **Custom design system** — a dark, editorial palette (`ink`, `stone`, `mist`, `sand`, `cream`) defined as Tailwind theme tokens in `src/index.css`.
- **Accessibility-aware** — visible focus rings and `prefers-reduced-motion` support.

## Project Structure

```
frontend/
├── public/
│   ├── clothes/           # Product & category imagery
│   ├── herosection*.mp4   # Hero background videos
│   ├── icons.svg
│   └── favicon.svg
├── src/
│   ├── assets/            # Bundled images (hero, logos)
│   ├── components/
│   │   ├── Navbar.jsx      # Fixed, scroll-aware navigation
│   │   ├── Home.jsx        # Landing page wrapper
│   │   ├── Hero.jsx        # Video hero section
│   │   ├── Login.jsx       # Login page
│   │   ├── Signup.jsx      # Signup page
│   │   ├── AuthLayout.jsx  # Shared auth page shell
│   │   ├── TextField.jsx   # Reusable form input
│   │   └── GoogleButton.jsx
│   ├── App.jsx            # Routes (/, /login, /signup)
│   ├── main.jsx           # App entry point
│   └── index.css          # Tailwind import + theme tokens & animations
├── index.html
└── vite.config.js
```

## Routes

| Path | Component | Description |
| --- | --- | --- |
| `/` | `Home` | Landing page with the video hero |
| `/login` | `Login` | Sign-in form |
| `/signup` | `Signup` | Registration form |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) 18+ (developed on v22)
- npm 10+

### Installation

```bash
cd frontend
npm install
cp .env.example .env
```

### Development

Start the Vite dev server with hot module replacement:

```bash
npm run dev
```

The app runs at `http://localhost:5173` by default.

### Environment Variables

See [`frontend/.env.example`](frontend/.env.example). Only `VITE_API_URL` is needed — the backend's base URL, which must match the backend's `PORT`. Vite reads env files at startup only, so restart the dev server after editing `.env`.

Anything prefixed `VITE_` is bundled into the client and visible to anyone using the site — never put secrets there.

## Backend

An Express API providing user authentication, with data persisted to MySQL through Sequelize models (`User`, `Products`, `ProductVariants`, `ProductImage`, `Orders`, `OrderItems`).

### API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | — | Health check |
| `POST` | `/api/auth/signup` | — | Register a new user |
| `POST` | `/api/auth/login` | — | Authenticate a user; returns a JWT |
| `GET` | `/api/auth/me` | Bearer | Return the signed-in user's record |
| `GET` | `/api-docs` | — | Interactive Swagger documentation |

### Authentication

`POST /api/auth/login` returns a signed JWT alongside the user record. Send it back on protected routes as a header:

```
Authorization: Bearer <token>
```

`requireAuth` ([`src/middleware/auth.js`](backend/src/middleware/auth.js)) verifies the signature and expiry, then sets `req.user` to `{ id, email }` from the token payload. Anything invalid, expired or missing gets a `401`. Guard a new route by slotting it in before the handler:

```js
router.get("/orders", requireAuth, listOrders);
```

The payload is a snapshot from login time and is signed, not encrypted — never put a secret in it, and re-read the database when a handler needs the current record.

Signing up does **not** return a token: creating an account is not signing in, and the frontend sends new users to `/login` afterwards.

### Setup

```bash
cd backend
npm install
```

Create your `.env` from the template, fill in your database password, then start the dev server (with `--watch` reload):

```bash
cp .env.example .env
npm run dev   # or: npm start
```

The API runs at `http://localhost:5001` by default.

### Environment Variables

[`backend/.env.example`](backend/.env.example) is the source of truth — it documents every variable with its default. In short:

| Variable | Description |
| --- | --- |
| `PORT` | Port the API listens on. Must match the frontend's `VITE_API_URL`. |
| `CLIENT_ORIGIN` | Allowed CORS origin — the frontend's URL. |
| `JWT_SECRET` | **Required** — key used to sign login tokens. No default; the server refuses to start without it. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `JWT_EXPIRES_IN` | How long a token stays valid (`30m`, `7d`, …). Defaults to `7d`. |
| `DB_HOST`, `DB_PORT` | Where MySQL is running. |
| `DB_USER`, `DB_PASSWORD` | MySQL credentials. |
| `DB_NAME` | Database name. Must already exist. |

`.env` is git-ignored; `.env.example` is committed. When you add a variable, add it to the template too.

A running MySQL instance with the `DB_NAME` database is required — the server exits on startup if it can't connect.

## Styling & Theming

Tailwind CSS 4 is configured through the Vite plugin — no separate `tailwind.config.js` is required. The design tokens live in [`src/index.css`](src/index.css) under the `@theme` block:

| Token | Value | Usage |
| --- | --- | --- |
| `ink` | `#0a0a0b` | Primary background |
| `stone` | `#17171a` | Elevated surfaces |
| `mist` | `#a0a0a8` | Muted text |
| `sand` | `#d6d3cb` | Accent / secondary text |
| `cream` | `#f5f3ee` | Primary text |

Use these as regular Tailwind utilities, e.g. `bg-ink`, `text-cream`, `border-sand/40`.

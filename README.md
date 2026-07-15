# VESTRA

The web client for **VESTRA**, a clothing e-commerce experience. It's a single-page React application built with Vite and styled with Tailwind CSS, featuring an editorial-style landing page with a full-screen video hero and a clean authentication flow.

> This README covers the **frontend** only (for now)

## Tech Stack

| Area | Choice |
| --- | --- |
| Framework | [React 19](https://react.dev) |
| Build tool | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) (via `@tailwindcss/vite`) |
| Routing | [React Router 7](https://reactrouter.com) |
| Fonts | Inter & Montserrat (Google Fonts) |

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
```

### Development

Start the Vite dev server with hot module replacement:

```bash
npm run dev
```

The app runs at `http://localhost:5173` by default.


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

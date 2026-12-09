# FleetLine Admin Portal

The FleetLine Admin Portal is a React application for managing rental operations. It connects to the FleetLine API for authentication and operational data.

## Features

- Admin sign-in and persisted sessions
- Dashboard with fleet and booking summaries
- User, driver, and car management
- Booking management
- Live vehicle tracking
- Driver license records and expiry monitoring
- Search, filtering, pagination, and detail views

## Tech stack

- React 19 and Vite
- React Router
- Leaflet for the live map
- CSS with shared design tokens in `src/index.css`
- Roboto via `@fontsource/roboto`
- Oxlint

## Getting started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## API configuration

The API client uses `VITE_API_BASE_URL` when it is set. Otherwise, it uses the fallback configured in `src/api/API.js`.

To use a local or alternate API, create a `.env.local` file in the project root:

```env
VITE_API_BASE_URL=https://your-api-host
```

The API must be reachable from the browser and allow requests from the app's origin. Vite exposes `VITE_` variables in the client build, so do not put credentials, tokens, or other secrets in them.

Admin sign-in uses `POST /auth/admin/login`. Authenticated requests include the saved bearer token. The session is stored in browser `localStorage`; logging out or an expired session clears it.

## Available scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm run preview  # Preview the production build
npm run lint     # Run Oxlint
```

There is currently no test script configured in `package.json`.

## Main pages

| Path | Page |
|---|---|
| `/` | Dashboard |
| `/users` | Users |
| `/users/:userId` | User details |
| `/drivers` | Drivers |
| `/cars` | Cars |
| `/bookings/*` | Bookings |
| `/tracking` | Live map |
| `/licenses` | Driving licenses |

Unknown paths redirect to the dashboard.

## Project structure

```text
src/
├── api/          API clients and admin session handling
├── assets/       Images and other static assets
├── components/   Shared layouts, forms, dialogs, tables, and UI
├── hooks/        Reusable React hooks
├── pages/        Application pages
├── utils/        Data mapping, formatting, filtering, and helpers
├── App.jsx       Routes and shared application state
└── index.css     Global styles and design tokens
```

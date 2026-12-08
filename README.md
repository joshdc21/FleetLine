# Fleetline · Admin Portal

React frontend for the Fleetline admin workspace, built from the Admin designs in the
[NativeFinal Figma file](https://www.figma.com/design/4eYiwL5XlgV0IlhCb0Eig3/NativeFinal).

This stage contains the **Admin Login** and **Dashboard** pages.

## Stack

- React 19 + Vite
- Plain CSS with design tokens defined in `src/index.css`
- Self-hosted Roboto via `@fontsource/roboto`

## Scripts

```bash
npm install
npm run dev      # start the development server
npm run build    # production build
npm run preview  # preview the production build
npm run lint     # run Oxlint
```

## Structure

```text
src/
├── assets/admin/ Admin profile photo and icon assets
├── components/   Reusable UI (sidebar, top bar, metrics, tables, form fields)
├── hooks/        useAdminLogin, usePasswordVisibility
├── pages/        AdminLoginPage, AdminDashboardPage
├── api/          shared API client, admin authentication, and persisted session
├── utils/        validation and dashboard data
├── App.jsx       session state and page switching
└── index.css     global styles and CSS variables
```

## Behaviour

- Client-side validation for required username and password fields.
- Show/Hide password toggle.
- Admin sign-in sends a JSON `POST` to `https://api.fleetline-sgu.duckdns.org/auth/admin/login`.
- The request currently sends `{ "username": "...", "password": "..." }`; match these field names
  to the API contract if it expects different names.
- Invalid credentials render the Figma `Login validation` state: the “Unable to sign in”
  banner, red field borders, and the “Username or password is incorrect.” message.
- A successful sign-in switches to the Figma `Dashboard` screen. **Logout** opens the
  `Logout confirmation` dialog; confirming returns to the login page.
- Successful login responses are stored in `localStorage` and restored on refresh until
  their `expiresIn` duration passes. Logging out removes the stored session.
- Authenticated requests through `apiRequest` can set `authenticated: true` to include
  the stored bearer token.
- API/network errors are shown in the sign-in error banner.
- The layout is responsive: full sidebar on desktop, off-canvas navigation on tablet and
  mobile, reflowing metric/booking cards, and a horizontally scrollable bookings table.

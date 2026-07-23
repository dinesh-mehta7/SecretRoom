# AnonSecure

An ephemeral, 2-peer anonymous chat room app: create a room, share the 6-character
code (or the direct link) with one other person, and chat until the room
self-destructs after 10 minutes.

This project has **two parts that must both be running**:

1. `anonsecure-backend/` - an Express + Socket.io server. This is the shared
   source of truth for rooms, so that a room created by one person can
   actually be found and joined by someone else on a different device/browser.
2. The React frontend (this root folder) - the UI, which talks to the backend
   above over HTTP + WebSockets.

Previously the frontend didn't call the backend at all (it used a
browser-local mock database), so a room only ever existed inside the
creator's own browser and could never actually be joined by anyone else.
That's now fixed - the frontend talks to the real backend below.

## 1. Start the backend

```bash
cd anonsecure-backend
npm install
npm start
```

This runs on `http://localhost:4000` by default (override with a `PORT` env var).
Leave this running in its own terminal.

## 2. Start the frontend

In a second terminal, from the project root:

```bash
npm install
npm start
```

This runs on `http://localhost:3000` and expects the backend at the URL in
`.env` (`REACT_APP_API_URL`, defaults to `http://localhost:4000`).

## Trying it with two people

- Open `http://localhost:3000` and click **Create Secure Room**.
- Open the room link (or share the 6-character code) with the other person -
  on another device/browser, or another tab on your own machine works too.
- They click **Join Existing Room** and enter the code.

## Deploying

- Deploy `anonsecure-backend/` anywhere that runs Node (Render, Railway,
  Fly.io, a VPS, etc.) and note its public URL.
- Set `REACT_APP_API_URL` in `.env` to that URL, then build the frontend:
  `npm run build`. CRA bakes `REACT_APP_*` values in at build time, so the
  frontend must be rebuilt any time this changes.
- The backend keeps rooms in memory only (by design, for an ephemeral/anonymous
  app) - they're lost on server restart, and this won't work if you deploy
  multiple backend instances behind a load balancer, since a "create" and a
  later "join" could land on different instances that don't share memory.

## Admin panel

`/admin/login` - demo credentials: `admin@crypto.chat` / `admin123` (this is
a demo login only; it is not backed by real authentication and shouldn't be
used as-is for anything holding real user data).

<<<<<<< HEAD
# NexaSaas — Powered by NexaSaas
=======
# NexaSaas
>>>>>>> b61235e8bffd473738f49fbdd6d27a64c2fd7350

> **NexaSaas** is a multi-tenant SaaS platform that turns restaurant table QR codes into a beautiful digital menu experience. Guests scan a QR code, browse the menu, place orders, leave Google reviews, and follow socials — no app download needed.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [First-Time Setup](#first-time-setup)
   - [1. Clone & Install](#1-clone--install)
   - [2. Configure Environment Variables](#2-configure-environment-variables)
   - [3. Set Up the Database](#3-set-up-the-database)
   - [4. Seed Sample Data](#4-seed-sample-data)
5. [Running in Development](#running-in-development)
6. [Environment Variables Reference](#environment-variables-reference)
7. [Database Schema Overview](#database-schema-overview)
8. [Useful Commands](#useful-commands)
9. [Troubleshooting](#troubleshooting)

---

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, TypeScript |
| Backend  | Node.js, Express 5, TypeScript, ts-node, nodemon |
| Database | PostgreSQL (via Supabase), Prisma ORM 7          |
| Auth     | JWT (jsonwebtoken) + bcryptjs                   |
| Storage  | Cloudinary (menu item images)                   |
| PDF      | PDFKit (invoice generation)                     |
| Testing  | Jest + Supertest                                |

---

## Project Structure

```
NovaDeck/
├── client/               # Next.js frontend app
│   ├── app/              # App Router pages (page.tsx, layout.tsx, etc.)
│   ├── components/       # Reusable UI components
│   │   ├── admin/        # Admin dashboard components
│   │   ├── client/       # Client (restaurant owner) dashboard
│   │   ├── dashboard/    # Shared dashboard components (login form, etc.)
│   │   ├── order/        # Order entry & status components
│   │   └── qr/           # QR menu page components (guest-facing)
│   ├── lib/              # Auth context, utility functions
│   └── public/           # Static assets
│
└── server/               # Express backend API
    ├── controllers/      # Business logic (auth, orders, menus, etc.)
    ├── middleware/        # JWT auth guard, rate limiting
    ├── routes/            # Route definitions (auth, client, admin, restaurant)
    ├── utils/             # Prisma client, billing engine, PDF, Cloudinary
    ├── prisma/
    │   ├── schema.prisma  # Database models
    │   ├── migrations/    # SQL migration history
    │   └── seed.ts        # Sample data seeder
    └── __tests__/         # API integration tests
```

---

## Prerequisites

Make sure you have these installed before starting:

- **Node.js** v20 or newer → [Download](https://nodejs.org)
- **npm** v9 or newer (comes with Node.js)
- **A PostgreSQL database** — we recommend [Supabase](https://supabase.com) (free tier works)
- **Cloudinary account** (free tier) → [Sign up](https://cloudinary.com) — needed for image uploads

---

## First-Time Setup

### 1. Clone & Install

Open **two separate terminals** in the project root (one for server, one for client).

**Terminal 1 — Server:**
```bash
cd server
npm install
```

**Terminal 2 — Client:**
```bash
cd client
npm install
```

---

### 2. Configure Environment Variables

**Server `.env`:**
```bash
# In the server/ directory:
cd server
copy .env.example .env    # Windows
# OR
cp .env.example .env      # Mac/Linux
```

Now open `server/.env` and fill in your values. See the [Environment Variables Reference](#environment-variables-reference) below for what each value means.

> ⚠️ **The server will not connect to the database until you set a valid `DATABASE_URL`.**

---

### 3. Set Up the Database

From inside the `server/` directory, run:

```bash
# Generate the Prisma client (auto-runs on npm install too)
npx prisma generate

# Apply all migrations to your database (creates tables)
npx prisma migrate deploy
```

> 💡 For a fresh local dev reset (deletes all data and re-applies migrations):
> ```bash
> npx prisma migrate reset
> ```
> ⚠️ Never run `migrate reset` on a shared or production database — it wipes all data.

---

### 4. Seed Sample Data

This creates a demo restaurant, menu categories, items, and a default admin login:

```bash
# Still inside server/
npm run seed
```

After seeding, you can log in with the credentials printed in the terminal output.

---

## Running in Development

You need **two terminals running at the same time**.

**Terminal 1 — Start the API server** (auto-reloads on changes):
```bash
cd server
npm run start
```
The server runs at: `http://localhost:4000`
Health check: `http://localhost:4000/health`

**Terminal 2 — Start the Next.js frontend** (hot reloads on changes):
```bash
cd client
npm run dev
```
The app runs at: `http://localhost:3000`

---

## Environment Variables Reference

All variables live in `server/.env`. Copy from `server/.env.example` to get started.

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Port the API server listens on. Defaults to `4000`. |
| `JWT_SECRET` | ✅ Yes | Secret key used to sign login tokens. Use a long random string (min 32 chars). |
| `DATABASE_URL` | ✅ Yes | PostgreSQL connection string. See note below. |
| `CLOUDINARY_CLOUD_NAME` | ✅ Yes | Your Cloudinary cloud name (for image uploads). |
| `CLOUDINARY_API_KEY` | ✅ Yes | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | ✅ Yes | Cloudinary API secret. |
| `NODE_ENV` | No | Set to `production` in deployed environments. Defaults to `development`. |

### Getting the `DATABASE_URL` from Supabase

> **Important:** Supabase's direct connection URL (`db.xxx.supabase.co`) is **IPv6 only** and will fail on most local machines. Always use the **Transaction Pooler** URL instead.

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard) → your project
2. Click the **Connect** button at the top
3. Select **Transaction** mode under "Connection string"
4. Copy the URL — it looks like this:

```
postgresql://postgres.YOUR_PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true
```

> 💡 If your password contains special characters like `@`, `#`, `!`, or `%`, URL-encode them:
> `@` → `%40`, `#` → `%23`, `!` → `%21`, `%` → `%25`

---

## Database Schema Overview

```
User ──────────── Restaurant (1-to-1, CLIENT users own a restaurant)
                       │
           ┌───────────┼───────────────────┐
           │           │                   │
       Category    TableSession         MenuItem
           │           │
        MenuItem    Order ──── OrderItem (snapshot of price at order time)
```

**Key models:**

| Model | Purpose |
|---|---|
| `User` | Auth — either `ADMIN` (platform admin) or `CLIENT` (restaurant owner) |
| `Restaurant` | The tenant — identified by a unique `slug` used in QR URLs |
| `Category` | Menu sections (e.g., Starters, Main Course, Drinks) |
| `MenuItem` | Individual dishes with name, price, image, and availability toggle |
| `TableSession` | One customer visit at a table — tracks payment status, open/closed |
| `Order` | One round of items ordered during a session |
| `OrderItem` | Snapshot of item name + price at the time of ordering |

---

## Useful Commands

### Server (`cd server` first)

| Command | What it does |
|---|---|
| `npm run start` | Start dev server with auto-reload (nodemon) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm test` | Run all API tests with Jest |
| `npm run seed` | Seed sample restaurant data |
| `npx prisma studio` | Open visual database browser in the browser |
| `npx prisma migrate dev` | Create a new migration after editing `schema.prisma` |
| `npx prisma migrate deploy` | Apply pending migrations (safe for production) |
| `npx prisma migrate reset` | ⚠️ Wipe DB and re-apply from scratch (dev only!) |

### Client (`cd client` first)

| Command | What it does |
|---|---|
| `npm run dev` | Start Next.js dev server with hot reload |
| `npm run build` | Build the production bundle |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint checks |

---

## Troubleshooting

### ❌ `P1001: Can't reach database server`
Your `DATABASE_URL` is using the direct Supabase host which is IPv6-only. Switch to the **Transaction Pooler** URL (port `6543`). See [Getting the DATABASE_URL from Supabase](#getting-the-database_url-from-supabase) above.

### ❌ Project is paused on Supabase free tier
Free tier projects auto-pause after 1 week of inactivity. Go to your [Supabase Dashboard](https://supabase.com/dashboard), open the project, and click **Restore Project**. Wait ~1 minute, then restart the server.

### ❌ `prisma generate` fails after `npm install`
Run it manually:
```bash
cd server
npx prisma generate
```

### ❌ Images not uploading
Check that all three Cloudinary variables (`CLOUD_NAME`, `API_KEY`, `API_SECRET`) are set correctly in `server/.env`.

### ❌ Login not working after brand rename
The localStorage session key changed to `nexasaas_auth`. Clear your browser's localStorage for `localhost:3000` and log in again.

### ❌ Frontend can't reach the API
Make sure the server is running on port `4000` (Terminal 1). The Next.js frontend proxies all `/api` requests to `http://localhost:4000` automatically.

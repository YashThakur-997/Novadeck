# NovaDeck

NovaDeck is split into a Next.js client and an Express/Prisma server.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL (Supabase works)

## First-time setup

Open two terminals in the repository root.

### Server

```powershell
cd .\server
Copy-Item .env.example .env
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
```

Edit `server/.env` before running migrations. At minimum, set a real `DATABASE_URL` and a long random `JWT_SECRET`. Cloudinary values are required for image uploads.

### Client
```powershell
cd .\client
npm ci
```

The client proxies `/api` requests to `http://localhost:4000` by default. Use `API_PROXY_URL` when the server runs elsewhere.

## Run in development

Terminal 1:

```powershell
cd .\server
npm start
```

Terminal 2:

```powershell
cd .\client
npm run dev
```

Open `http://localhost:3000`. Verify the API with `http://localhost:4000/health`.

## Checks and production builds

```powershell
cd .\client
npm run lint
npm run build
npm start
```

```powershell
cd .\server
npm run build
npm test -- --runInBand
```

For a local database reset during development only:

```powershell
cd .\server
npx prisma migrate reset
npm run seed
```

Do not use `migrate reset` against a shared or production database.
# ReplyFlow AI (Demo Version - No API)

ReplyFlow AI is now structured for real deployment as a public SaaS demo:

- `apps/web`: Next.js frontend for Vercel
- `apps/api`: Express API for Render or Railway
- `apps/api/database/schema.sql`: PostgreSQL schema for Supabase or Neon

The app keeps all AI behavior fully local and rule-based. No paid APIs are used.

## Architecture

```text
replyflow-ai-demo/
  apps/
    api/
      database/schema.sql
      src/
    web/
      app/
      components/
      lib/
  .env.example
  package.json
```

## Features

- Marketing landing page plus authenticated dashboard
- Unified inbox with mock WhatsApp and Email messages
- WhatsApp-style chat layout
- Rule-based reply generation with Professional, Friendly, and Sales tones
- Automatic smart tags and summaries
- Follow-up workflow
- CRM Lite contact list
- Mock analytics
- Settings page with auto-reply and dark mode
- Mobile and desktop responsive layouts
- Cookie-based JWT authentication
- Postgres-ready persistence with mock fallback for quick demos

## Environment variables

Copy `.env.example` into the environment settings for each platform.

### Required

- `DATABASE_URL`
- `JWT_SECRET`
- `FRONTEND_URL`
- `BACKEND_URL`

### Also used

- `PORT`
- `NODE_ENV`
- `STORAGE_MODE`
- `AUTO_MIGRATE`
- `COOKIE_SECURE`
- `NEXT_PUBLIC_BACKEND_URL`

## Local development

Install dependencies from the repo root:

```bash
npm install
```

Run the backend:

```bash
npm run dev:api
```

Run the frontend:

```bash
npm run dev:web
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:8080`

## Production deployment

### 1. Create the database

1. Create a hosted Postgres database in Supabase or Neon.
2. Open the SQL editor.
3. Run [apps/api/database/schema.sql](</C:/Users/Jayesh/OneDrive/Documents/New project/replyflow-ai-demo/apps/api/database/schema.sql>).
4. Copy the connection string into `DATABASE_URL`.

### 2. Deploy the API to Render or Railway

1. Create a new Web Service from the repo.
2. Set the root directory to `replyflow-ai-demo/apps/api` if your platform supports per-app roots.
3. Install command:

   ```bash
   npm install
   ```

4. Build command:

   ```bash
   npm run build
   ```

5. Start command:

   ```bash
   npm run start
   ```

6. Add environment variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `FRONTEND_URL`
   - `BACKEND_URL`
   - `NODE_ENV=production`
   - `STORAGE_MODE=postgres`
   - `AUTO_MIGRATE=true`
   - `COOKIE_SECURE=true`

7. After deployment, copy the public API URL.

### 3. Deploy the frontend to Vercel

1. Import the repo in Vercel.
2. Set the project root to `replyflow-ai-demo/apps/web`.
3. Framework preset: `Next.js`.
4. Add environment variables:
   - `NEXT_PUBLIC_BACKEND_URL`
   - `BACKEND_URL`
5. Set `NEXT_PUBLIC_BACKEND_URL` to the deployed backend URL.
6. Deploy.

### 4. Connect CORS and auth

1. Set `FRONTEND_URL` on the backend to your Vercel domain.
2. Set `BACKEND_URL` on the frontend to the backend domain.
3. Redeploy both services after changing env vars.
4. Because auth uses cookies, make sure both sides are using HTTPS in production.

### 5. Test the production flows

1. Visit the Vercel URL.
2. Create an account or sign in with the seeded demo account.
3. Open the dashboard and verify:
   - inbox loads
   - reply preview works
   - follow-up sends
   - settings persist
   - mobile layout works

## Demo credentials

If `AUTO_MIGRATE=true`, the backend seeds a demo user:

- Email: `demo@replyflow.ai`
- Password: `Demo@12345`

You can also sign up a new user from the landing page.

## Notes

- `STORAGE_MODE=mock` keeps everything in memory for a quick preview.
- `STORAGE_MODE=postgres` enables hosted persistence.
- The frontend no longer hardcodes localhost API calls. It reads from `NEXT_PUBLIC_BACKEND_URL`.
- The backend no longer hardcodes a port. It reads from `PORT`.

## Verification note

I prepared the code and deployment config here, but this environment does not currently have project dependencies installed, so I could not run a real `npm install` or `npm run build` inside the workspace. The backend code was kept conservative and modular for deployment, and the README includes the exact production steps.

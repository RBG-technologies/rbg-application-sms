# Free Cloud Deployment Guide (Vercel + Render/Koyeb + Supabase)

This repository is pre-configured for **100% free-tier cloud hosting** across all three tiers:

| Tier | Platform | Plan | Target / Identifier |
| :--- | :--- | :--- | :--- |
| **Frontend (React + Vite)** | Vercel | Hobby (Free) | Project `rbg-institute-sms` |
| **Backend (Spring Boot 3.3 / Java 21)** | Render or Koyeb | Free Tier (Docker) | `backend/Dockerfile` + `SPRING_PROFILES_ACTIVE=postgres` |
| **Database (PostgreSQL 17)** | Supabase | Free Tier | Project `rbg-institute-sms` (`sbareisapirnaizftxuj`, `ap-south-1`) |

---

## 1. Database (Supabase PostgreSQL 17) — Already Provisioned

A free Supabase PostgreSQL 17 project **`rbg-institute-sms`** (`sbareisapirnaizftxuj`) has already been created in `ap-south-1`.

1. Open [Supabase Dashboard](https://supabase.com/dashboard/project/sbareisapirnaizftxuj/settings/database) and copy or reset your **Database Password**.
2. Click **Connect** at the top of the Supabase project and select **Session pooler** (IPv4-compatible, port `5432`, required for Render/Koyeb):
   - **Host**: `aws-0-ap-south-1.pooler.supabase.com` *(verify exact `aws-0` / `aws-1` host in the Connect dialog)*
   - **Port**: `5432`
   - **Database**: `postgres`
   - **Username**: `postgres.sbareisapirnaizftxuj`

On first backend startup with `SPRING_PROFILES_ACTIVE=postgres`, Flyway automatically applies `backend/src/main/resources/db/migration-pg/V1` through `V28` (including `V28__supabase_security_rls.sql`, which enables RLS and locks down `anon`/`authenticated` Data API access) and seeds default roles, permissions, courses, and users.

---

## 2. Backend (Free Docker Hosting: Render, Koyeb, Railway, or Fly.io)

Pre-configured deployment files are included at the repository root:
- **Render**: [`render.yaml`](../render.yaml) (Free Docker Web Service, `healthCheckPath: /actuator/health`)
- **Railway**: [`railway.toml`](../railway.toml) (`backend/Dockerfile`, `/actuator/health`)
- **Fly.io**: [`fly.toml`](../fly.toml) (`backend/Dockerfile`, `bom` region, 512 MB RAM)
- **Health Endpoints**: Both `/` and `/health` (plus `/actuator/health`) return HTTP `200 OK` without authentication.

### Render Blueprint Steps (Recommended)

1. Push this repository to **GitHub**:
   ```bash
   git add .
   git commit -m "Add PostgreSQL/Supabase support and free-tier hosting config"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin master
   ```
2. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint** → select your GitHub repository.
3. Render detects [`render.yaml`](../render.yaml) automatically. When prompted:
   - Set **`DB_PASSWORD`** to your Supabase database password.
   - Verify **`DB_HOST`** matches the **Session pooler** host shown in Supabase Connect.
   - Verify **`APP_FRONTEND_URL`** matches your live Vercel URL (e.g., `https://rbg-institute-sms.vercel.app`).
4. Click **Apply** and wait for the Docker build & Flyway migration (`V1`–`V28`) to complete.
5. Verify health check: `https://<your-render-service>.onrender.com/actuator/health` returns `{"status":"UP"}`.

> **Alternative (Koyeb / Railway / Fly.io):** Create a Docker Web Service from the same GitHub repo with Root Directory `backend` (or using `railway.toml` / `fly.toml`), Port `8080`, and the environment variables listed in [`.env.example`](../.env.example).

---

## 3. Deploy & Connect Frontend (Vercel)

A Vercel project **`rbg-institute-sms`** (`prj_lmxfOZwDhdD2gviEV71siKxLuqGr`) has already been created on your Vercel Hobby team with:
- Framework: `vite`, Build: `npm run build`, Output: `dist`
- SPA rewrite rules in [`frontend/vercel.json`](../frontend/vercel.json)
- `VITE_API_BASE_URL` pre-configured to `https://rbg-institute-backend.onrender.com/api`

### Option A: Deploy directly from `frontend/` using Vercel CLI
```bash
cd frontend
npx vercel login
npx vercel link --project rbg-institute-sms --yes
npx vercel --prod
```

### Option B: Auto-deploy from GitHub
1. Open your Vercel project **`rbg-institute-sms`** → **Settings** → **General** → set **Root Directory** to `frontend`.
2. Go to **Settings** → **Git** and connect your GitHub repository.
3. Under **Settings** → **Environment Variables**, update **`VITE_API_BASE_URL`** to your live backend API URL:
   ```
   https://<your-render-service>.onrender.com/api
   ```
4. Trigger a **Redeploy** in Vercel (**Deployments** → **⋯** → **Redeploy**) so Vite bakes the live backend URL into the production bundle.

---

## 4. Default Login Credentials (when `SEED_DEMO_USERS=true`)

- **Super Admin**: `admin` / `Admin@123` *(change immediately in production or set `INITIAL_ADMIN_PASSWORD`)*
- **Trainer**: `john` / `Admin@123`
- **Accounts**: `priya` / `Admin@123`
- **Placement**: `rahul` / `Admin@123`
- **Student**: `student01` / `Admin@123`

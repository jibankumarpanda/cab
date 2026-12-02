# Uber Cab Booking System (Full-Stack)

A full-stack Uber-style Cab Booking System implementing all 14 functional requirements from the system specification (`User Registration & Login`, `Cab Search`, `Cab Booking`, `Fare Calculation`, `Driver & Cab Management`, `Driver Assignment`, `Booking Cancellation`, `Payment Management`, `Booking History`, `Feedback & Rating`, `Notifications`, and `Admin Dashboard & Reports`).

## Project Structure
- `frontend/` — Next.js 14 (App Router), Tailwind CSS (Uber Base design system), Leaflet + OpenStreetMap + OSRM routing (deployable to **Vercel**)
- `backend/` — Node.js, Express, Prisma ORM, **Neon PostgreSQL** with automatic schema sync (deployable to **Render**)

## Automatic Schema Sync (No Manual Schema Changes)
`backend/package.json` runs `prisma generate && prisma db push --accept-data-loss` during build and `prisma db push --skip-generate --accept-data-loss` on start, and `backend/src/index.js` automatically seeds initial cabs, drivers, and demo accounts (`admin@uberclone.com` / `admin123`, `rider@uberclone.com` / `rider123`) if the database is empty.

## Local Setup
1. **Backend:**
   ```bash
   cd backend
   cp .env.example .env   # add your Neon DATABASE_URL
   npm install
   npm run build
   npm run dev
   ```
2. **Frontend:**
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```

## Deployment
- **Backend (Render):** Connect the repo, set Root Directory to `backend` (or use `backend/render.yaml`), set `DATABASE_URL` (Neon Postgres), `JWT_SECRET`, and `FRONTEND_URL` (your Vercel URL).
- **Frontend (Vercel):** Connect the repo, set Root Directory to `frontend`, and set `NEXT_PUBLIC_API_URL` to your Render backend URL.

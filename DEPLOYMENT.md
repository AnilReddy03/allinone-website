# Live deployment

The application uses a public Angular UI and Spring Boot API, with PostgreSQL hosted by Neon. Keep database credentials in Render's environment settings; the browser talks to the API and must never receive database credentials.

## 1. Deploy the UI to Vercel

1. Import `AnilReddy03/allinone-website` from GitHub.
2. Set **Root Directory** to `allinone-website`.
3. Use the `feature/anil` branch as the **Production Branch**.
4. Set the build command to `npm run build:vercel` and the output directory to `dist/allinone`.
5. Add `API_BASE_URL` as a Production environment variable. For the first deployment, use `https://placeholder.invalid`; replace it with the Render API origin after step 2.
6. Deploy and note the Vercel production URL.

The initial UI deployment will not be able to call the API until `API_BASE_URL` is updated in step 3.

## 2. Deploy the API to Render

1. Create a Blueprint from this repository and select the `feature/anil` branch. Render reads the root `render.yaml`.
2. Add the existing Neon connection values when prompted:
   - `DB_URL`: pooled PostgreSQL JDBC URL, for example `jdbc:postgresql://HOST/DBNAME?sslmode=require&channel_binding=require`
   - `DB_USERNAME`
   - `DB_PASSWORD`
   - `JOB_CODE_SECRET`: a stable random secret; do not reuse the database password
   - `CORS_ALLOWED_ORIGINS`: the exact Vercel production origin from step 1 (scheme and host only, no trailing slash)
3. Leave `DEMO_LOGIN_ENABLED=false`. The API applies its Flyway migrations at startup; because this database is intended to be empty/test data, confirm it is the intended Neon database before deploying.
4. Wait for Render's health check at `/api/health` to pass and note the API service origin, such as `https://allinone-api.onrender.com`.

The free Render service is suitable for a preview, not production: it spins down after 15 minutes without traffic and its next request can take about a minute. Upgrade the API plan before relying on it for real users.

## 3. Connect the UI to the API

1. In Vercel, change the Production `API_BASE_URL` value to the Render API origin from step 2.
2. Redeploy the `feature/anil` production deployment.
3. Confirm the UI loads, then try registration/login and job search. The UI sends API requests to the configured HTTPS API origin.

If you change the Vercel production URL, update Render's `CORS_ALLOWED_ORIGINS` to that exact origin and redeploy the API.

## Database access and credentials

The hosted database is online but should not be exposed as an unauthenticated public service. The API connects to Neon; manage the database through the Neon Console. If direct SQL-client access is needed later, restrict it to authorized IPs and use TLS. Never commit a real `.env` file or paste database credentials into chat.

## Current deployment limitations

- The API runs on Render's free preview tier; it is not intended for production availability and may cold-start after inactivity.
- Mobile numbers are not verified and there is no password-reset flow; use test data until these are addressed.
- The default IP-based login limiter is in-memory and is not shared across API instances.

# AllInOne

- `allinone-website/`: Angular 22 UI
- `backend/`: Java 25, Spring Boot API, Flyway, PostgreSQL (Neon)

## Run locally (PowerShell)

API terminal, using your PostgreSQL details:

```powershell
cd backend
$env:DB_URL="jdbc:postgresql://HOST/DBNAME?sslmode=require&channel_binding=require"
$env:DB_USERNAME="USER"
$env:DB_PASSWORD="PASSWORD"
$env:JOB_CODE_SECRET="YOUR_STABLE_RANDOM_SECRET"
$env:DEMO_LOGIN_ENABLED="true"
mvn test
mvn spring-boot:run
```

H2 is used only by the isolated integration tests. The running API requires `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.

UI terminal:

```powershell
cd allinone-website
npm ci
npm start
```

## Login

Mobile number and password (`/api/auth/register`, `/api/auth/login`). OTP login has been removed.

The demo account is available only when `DEMO_LOGIN_ENABLED=true`. Anyone can use it, so keep this option disabled for a real launch.

## Before a public launch

- Mobile numbers are not verified; someone could register another person's number.
- There is no password reset.
- Accounts created earlier with OTP have no password and cannot log in.
- The login IP limit works for a single API instance only.
- Configure HTTPS, a trusted proxy, database backups, monitoring, and a privacy review.

Deployment variables are listed in `backend/.env.example`; it contains placeholders, not usable credentials.

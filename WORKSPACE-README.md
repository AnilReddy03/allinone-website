# AllInOne Full-Stack Workspace

The repository root contains the Angular website. The Spring Boot API and Docker Compose configuration are in `backend/` and `docker-compose.yml`.

## Run locally (PowerShell)

The API uses PostgreSQL. Set your database connection values in the shell or through your local environment; do not commit credentials:

```powershell
cd backend
$env:DB_URL="jdbc:postgresql://HOST/DBNAME?sslmode=require"
$env:DB_USERNAME="USER"
$env:DB_PASSWORD="PASSWORD"
$env:JOB_CODE_SECRET="YOUR_STABLE_RANDOM_SECRET"
$env:DEMO_LOGIN_ENABLED="true"
mvn test
mvn spring-boot:run
```

H2 is used only by the isolated integration tests; the running API requires PostgreSQL settings.

In another terminal, from the repository root:

```powershell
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

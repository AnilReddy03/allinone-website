# AllInOne API database setup

The backend uses Spring Boot 3.5.9, Java 25, Spring Data JPA, PostgreSQL JDBC, and Flyway. The job-request workflow uses versioned tables and migrations alongside the existing API tables.

## Database profiles

- The default `production` profile requires `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` from the environment. Production does not fall back to H2.
- Runtime database connections use PostgreSQL only. H2 is available only to the isolated integration tests.
- Hibernate uses `ddl-auto: validate`; it will not create, update, or drop tables. Flyway runs only the existing versioned migrations. Flyway clean is disabled.
- All application tables use the `aio_` prefix. Migration V5 renames existing tables in place, preserving their data; `aio_user` already had the required prefix.
- Signup stores a normalized, unique email on `aio_user`. Migration V4 leaves email nullable for accounts created before email collection. The email is captured for recovery, but an email delivery/password-reset flow is not implemented yet.

The PostgreSQL JDBC driver and Flyway PostgreSQL module are already in `pom.xml`, along with Spring Data JPA. No extra database dependencies are required.

## Job requests and assignment workflow

- Public job search shows only other owners' open jobs. A signed-in worker can request a job; the owner reviews the worker profile and can chat with them before accepting.
- Acceptance assigns one worker and shares the owner's registered phone and an in-app six-digit arrival code with that worker. The code is encrypted in the database; set `JOB_CODE_SECRET` to a stable secret in production. If it is unset, the configured `DB_PASSWORD` is used as the encryption key.
- The job stays `ASSIGNED` until the owner verifies the code the worker shares on arrival. Verification changes the job to `IN_PROGRESS` and starts the owner-agreed duration. A scheduled backend check marks it `COMPLETED` at the deadline.
- Owners can edit open or assigned jobs. A selected worker can submit an amount proposal, which the owner must accept before it becomes the confirmed amount.
- Exact GPS coordinates are captured for in-person posts and are returned only to the owner and selected worker; public search exposes the approximate location only.
- Job chat is closed by the API one hour after the scheduled completion time. The My Work page refreshes status and chat periodically; browser notifications are shown only if permission was already granted.
- The My Work page offers posted/requested views, accepted-request counts, completed worker activities, and earnings based on confirmed or original fixed amounts.
- Flyway migration V6 adds job requests, chat, assignment details, and encrypted arrival codes; V7 adds amount proposals and completion timestamps. Hibernate remains in schema-validation mode.

## Configure Neon on Windows 11

1. In the Neon dashboard, get the connection details for the database and role. Use the pooled endpoint (`-pooler` in the hostname) for the application.
2. Set `DB_URL` to a JDBC URL with no username or password in it. For example, replace the endpoint and database name in:

   ```text
   jdbc:postgresql://ep-your-endpoint-pooler.region.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```

3. Open **Start → Settings → System → About → Advanced system settings → Environment Variables**. Under **User variables**, add:
   - `DB_URL` — the JDBC URL above
   - `DB_USERNAME` — the Neon database role
   - `DB_PASSWORD` — that role's password
   - `JOB_CODE_SECRET` — a stable, randomly generated secret used to encrypt worker arrival codes
   - `SPRING_PROFILES_ACTIVE` — `production`
4. Save the variables and open a new PowerShell window; processes only receive environment variables when they start.
5. Keep these values in Windows environment variables or a secrets manager. Do not put credentials in source code, command history, logs, or a committed `.env` file.

Spring Boot does **not** load `.env` files by default. `.env.example` contains placeholders only and is documentation, not an active configuration file. This project intentionally does not add a dotenv dependency.

The sample URL uses the Neon pooled hostname and requires TLS (`sslmode=require`). Keep the username and password in their separate environment variables rather than embedding them in the URL. The pool is limited to five application connections with no minimum idle connections to limit usage against Neon connection limits.

## Build, test, and run

From PowerShell:

```powershell
cd backend
mvn clean compile
mvn test
mvn spring-boot:run
```

With the default profile, the app requires `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`. Flyway applies the versioned API migrations, including the job request workflow. Hibernate only validates the schema.

## Troubleshooting

- **Missing DB variables:** check that all three variables are defined, the production profile is active (it is the default), and you opened a new terminal after setting them.
- **Connection refused or timeout:** confirm the endpoint, database name, user, password, and outbound network access. The pooled endpoint host includes `-pooler`.
- **SSL connection error:** ensure the JDBC URL includes `sslmode=require`; do not remove it.
- **Flyway migration/locking errors with the pooled endpoint:** Neon poolers use transaction pooling. Check Neon’s current connection guidance; use the direct endpoint for schema migrations if required, while retaining the pooled endpoint for application traffic.
- **Schema validation error:** the current Flyway migrations must have completed and the database schema must match those existing API entities. Do not change Hibernate to `create`, `create-drop`, or `update` to work around a mismatch.
- **Maven reports `JAVA_HOME` is not defined correctly:** set the Windows user variable `JAVA_HOME` to the installed JDK 25 directory, add `%JAVA_HOME%\bin` to `Path`, and open a new terminal.

Database failure logs should not include a password because credentials are configured separately from the JDBC URL. Do not share unredacted connection strings or logs containing private endpoint details.

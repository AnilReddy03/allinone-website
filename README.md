# AllInOne Angular 22 Company Website

Complete source project with the enhanced 15-section homepage and 12 informational pages, plus error and 404 routes.

## Setup

Node.js 26 and Angular CLI 22 are compatible. In the project directory:

```powershell
npm install
npm run build
npm start
```

Open http://localhost:4200.

## What was fixed
- Restored the `src/app/features/home/page.ts` lazy-route component and its `page.html` and `page.scss` files.
- Included both `public/images/allinone-hero.webp` and `public/images/india-to-world.webp`.
- Updated `anyComponentStyle` budget to 10 KB warning / 14 KB error for the enhanced homepage.
- Kept all routes, standalone architecture, SCSS, validation-only forms and responsive styling.

## Deployment checklist
- Replace `https://example.com` in `public/sitemap.xml` with your real domain.
- Configure secure contact and email subscription providers before collecting any personal information.
- Have draft Privacy and Terms pages legally reviewed.
- Configure HTTPS and additional security headers at your hosting provider.
- Test mobile, tablet, keyboard accessibility, forms and every route before production release.
- Static SPA routing is configured for Netlify and Vercel. For strong SEO, consider Angular SSR/prerendering.

**Payments and identity verification are not implemented. Account and job APIs require a running Spring Boot service; real OTP delivery requires provider credentials.**

Visuals in this file were generated with Microsoft Copilot.

## Voice assistant (Angular 22)

The application includes a guided AllInOne voice assistant. On each fresh application load, users choose Voice Mode or Normal Mode. Voice Mode supports English (India), Telugu (India), and Hindi (India), asks one question at a time, and currently supports guided job search and job posting. Users can repeat a question, go back, cancel, or type an answer when speech recognition is unavailable. Job posting requires login and explicit confirmation before saving.

### Run locally

- Use Node.js `22.22.3` or newer (required by the Angular 22.3 toolchain in this project).
- Run `npm ci`.
- Start the sibling Java API first (instructions in [`WORKSPACE-README.md`](WORKSPACE-README.md)), then run `npm start`.
- Open the site in a supported browser such as current Chrome and grant microphone permission when prompted. Microphone access requires localhost or HTTPS.

### Current data limitation

Accounts, OTP verification, job searches, job posting, contact reveal, and owner status tracking use the sibling Spring Boot API. The frontend keeps the authenticated session for the current browser tab. Local development uses H2 and logs OTP codes in the API terminal; production requires PostgreSQL and a configured SMS/WhatsApp provider. See the workspace-level `README.md`.

The authenticated header displays the signed-in name and provides Posted/Requested shortcuts under My Work. In-person job posting captures high-accuracy browser coordinates; exact coordinates are shown to the owner and selected worker, while public search shows the approximate area. Workers can submit an amount proposal for owner approval, review completed activities, and see completed-job earnings. Chat access expires one hour after the scheduled job completion time.

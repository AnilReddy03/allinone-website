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

**Marketplace registration, posting, payments and verification are planned, not live.**

Visuals in this file were generated with Microsoft Copilot.

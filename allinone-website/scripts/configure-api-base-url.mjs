import { writeFile } from 'node:fs/promises';

const apiBaseUrl = (process.env.API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const required = process.argv.includes('--required');

if (required && !apiBaseUrl) {
  throw new Error('Set API_BASE_URL to the deployed HTTPS API origin before building for Vercel.');
}

if (apiBaseUrl) {
  const apiUrl = new URL(apiBaseUrl);
  if (apiUrl.username || apiUrl.password || apiUrl.pathname !== '/' || apiUrl.search || apiUrl.hash) {
    throw new Error('API_BASE_URL must be an origin only, without credentials, path, query, or fragment.');
  }
  if (required && apiUrl.protocol !== 'https:') {
    throw new Error('API_BASE_URL must use HTTPS for a Vercel production build.');
  }
}

const apiOrigin = apiBaseUrl ? new URL(apiBaseUrl).origin : '';
const generatedFile = new URL('../src/app/core/api/api-base-url.generated.ts', import.meta.url);
await writeFile(generatedFile, `export const API_BASE_URL = ${JSON.stringify(apiOrigin)};\n`, 'utf8');

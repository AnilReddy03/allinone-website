import { signal } from '@angular/core';

// DEMO ONLY: data stays in this browser. Login, sharing, limits and alerts need a backend.
export type Job = { id: number; title: string; details?: string; type: string; area: string; amount: number; date: string; phone?: string; mine?: boolean; closed?: boolean; status?:'OPEN'|'ASSIGNED'|'IN_PROGRESS'|'COMPLETED'|'CLOSED'; workMode?:string; priceMode?:string; minBudget?:number|null; maxBudget?:number|null; latitude?:number|null; longitude?:number|null; assignedDurationMinutes?:number|null; scheduledEndAt?:string|null };
export const TYPES = ['Delivery and errands', 'Event help', 'Plumbing', 'Electrical', 'Cleaning', 'Tutoring', 'Design and IT', 'Other'];
export const AREAS = ['Madhapur', 'Gachibowli', 'Kondapur', 'Kukatpally', 'Serilingampally', 'Other'];
export const today = () => new Date().toLocaleDateString('en-CA');

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T; } catch { return fallback; }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
}
export const jobs = signal<Job[]>([]);
export function setJobs(next: Job[]) { jobs.set(next); }
export const alerts = signal(load('aio-alerts', { on: false, types: [] as string[], areas: [] as string[] }));
export const used = signal(load('aio-used', { day: '', ids: [] as number[] }));
export const blocked = signal(load<string[]>('aio-blocked', []));
export { load };

export const PICS: Record<string, string> = { 'Delivery and errands': '0% 0%', 'Event help': '100% 0%', 'Plumbing': '45% 0%', 'Electrical': '45% 0%', 'Cleaning': '45% 0%', 'Tutoring': '100% 100%', 'Design and IT': '0% 100%', 'Other': '50% 60%' };
export const isMatch = (j: Job) => { const a = alerts(); return a.on && !j.mine && !j.closed && j.date >= today() && a.types.includes(j.type) && a.areas.includes(j.area); };

// Job icon: title keywords first, then work type, then a general briefcase.
const KEYWORDS: [RegExp, string][] = [
  [/plumb|tap\b|leak|pipe|ప్లంబ|प्लंब/i, '🚰'], [/electric|wiring|\bfan\b|\blight|కరెంట్|बिजली/i, '💡'],
  [/paint/i, '🎨'], [/clean|wash|సఫాయి|क्लीन|सफाई/i, '🧹'], [/cook|food|catering|వంట|खाना/i, '🍳'],
  [/deliver|courier|parcel|డెలివరీ|डिलीवरी/i, '📦'], [/driv|\bcar\b|డ్రైవర్|ड्राइवर/i, '🚗'],
  [/tutor|teach|tuition|ట్యూషన్|ट्यूशन/i, '📚'], [/website|software|computer|laptop|\bapp\b/i, '💻'],
  [/photo|video/i, '📷'], [/garden|plant/i, '🌱'], [/event|function|wedding|party/i, '🎉'],
];
const TYPE_ICONS: Record<string, string> = { 'Delivery and errands': '📦', 'Event help': '🎉', 'Plumbing': '🚰', 'Electrical': '💡', 'Cleaning': '🧹', 'Tutoring': '📚', 'Design and IT': '💻' };
export const iconFor = (title: string, type: string) => KEYWORDS.find(([pattern]) => pattern.test(title))?.[1] ?? TYPE_ICONS[type] ?? '💼';

// Job types list. New names wait for admin approval (demo: stored in this browser).
export type Suggestion = { name: string; jobId: number };
export const suggestions = signal(load<Suggestion[]>('aio-suggestions', []));
const addType = (name: string) => { if (!TYPES.some(t => t.toLowerCase() === name.toLowerCase())) TYPES.splice(TYPES.indexOf('Other'), 0, name); };
load<string[]>('aio-types', []).forEach(addType);

const TYPE_WORDS: [RegExp, string][] = [
  [/plumb|leak|pipe|ప్లంబ|प्लंब/i, 'Plumbing'], [/electric|wiring|\bfan\b|కరెంట్|बिजली/i, 'Electrical'], [/clean|क्लीन|सफाई/i, 'Cleaning'],
  [/deliver|courier|parcel|డెలివరీ|डिलीवरी/i, 'Delivery and errands'], [/tutor|tuition|teach|ట్యూషన్|ट्यूशन/i, 'Tutoring'],
  [/website|software|computer|laptop/i, 'Design and IT'], [/event|function|wedding|party/i, 'Event help'],
];
export const findType = (title: string) =>
  TYPES.find(t => t !== 'Other' && title.toLowerCase().includes(t.toLowerCase())) ?? TYPE_WORDS.find(([p]) => p.test(title))?.[1];

function setSuggestions(next: Suggestion[]) { suggestions.set(next); save('aio-suggestions', next); }
export function suggestType(title: string, jobId: number) {
  if (!suggestions().some(s => s.name.toLowerCase() === title.toLowerCase())) setSuggestions([...suggestions(), { name: title, jobId }]);
}
export function approveType(s: Suggestion, name: string) {
  const clean = name.trim();
  if (!clean) return;
  addType(clean);
  const type = TYPES.find(t => t.toLowerCase() === clean.toLowerCase())!;
  save('aio-types', [...new Set([...load<string[]>('aio-types', []), type])]);
  setJobs(jobs().map(j => j.id === s.jobId ? { ...j, type } : j));
  rejectType(s);
}
export function rejectType(s: Suggestion) { setSuggestions(suggestions().filter(x => x !== s)); }

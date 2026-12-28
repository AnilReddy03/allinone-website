import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { user } from './auth';
import { iconFor, PICS, AREAS, TYPES, Job, alerts, blocked, jobs, save, setJobs, today, used } from './store';

// Spoken Telugu and Hindi words mapped to the English words used in jobs.
const WORDS: Record<string, string> = { 'ప్లంబర్': 'plumbing', 'प्लंबर': 'plumbing', 'కరెంట్': 'electrical', 'बिजली': 'electrical', 'డెలివరీ': 'delivery', 'डिलीवरी': 'delivery', 'క్లీనింగ్': 'cleaning', 'सफाई': 'cleaning', 'ట్యూషన్': 'tutoring', 'ट्यूशन': 'tutoring', 'మాదాపూర్': 'madhapur', 'माधापुर': 'madhapur', 'కొండాపూర్': 'kondapur', 'कोंडापुर': 'kondapur' };
const SKIP = ['job', 'jobs', 'work', 'need', 'find', 'show', 'near', 'the', 'for', 'want'];
function found(j: Job, query: string) {
  const text = `${j.title} ${j.type} ${j.area}`.toLowerCase();
  let q = query.toLowerCase();
  for (const [spoken, english] of Object.entries(WORDS)) q = q.replaceAll(spoken, ` ${english} `);
  const words = q.split(/[\s.,?]+/).filter(w => w.length > 2 && !SKIP.includes(w));
  if (words.includes('plumber')) words.push('plumbing');
  if (words.includes('electrician')) words.push('electrical');
  return !words.length || words.some(w => text.includes(w));
}

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section"><div class="container market">
  <div class="banner"><div><h1>Find work near you</h1><p>Search or speak, then contact the owner directly.</p></div></div>
  <p class="notice">Demo with sample data. You pay or get paid directly. AllInOne does not handle job money or guarantee work or payment.</p>
  <p><a class="btn btn-primary" routerLink="/post">Post a job</a> <a class="btn btn-outline" routerLink="/alerts">Job alerts</a></p>
  <div class="filters">
  <div class="search"><input type="search" aria-label="Search jobs" placeholder="Search work or area" [ngModel]="q()" (ngModelChange)="q.set($event)">
  <select aria-label="Voice language" [(ngModel)]="lang"><option value="en-IN">English</option><option value="te-IN">తెలుగు</option><option value="hi-IN">हिन्दी</option></select>
  <button type="button" class="btn btn-primary" (click)="voice()">🎤 {{ listening() ? 'Listening…' : 'Voice search' }}</button></div>
  <label>Work type <select [ngModel]="type()" (ngModelChange)="type.set($event)"><option value="">All</option>@for (t of types; track t) {<option>{{t}}</option>}</select></label>
  <label>Area <select [ngModel]="area()" (ngModelChange)="area.set($event)"><option value="">All</option>@for (a of areas; track a) {<option>{{a}}</option>}</select></label>
  </div><div class="job-grid">
  <p role="status">{{message()}}</p>
  @for (j of list(); track j.id) {
    <article class="info-card">
      <div class="pic" aria-hidden="true" [style.background-position]="pics[j.type]"></div><h3><span aria-hidden="true">{{iconFor(j.title, j.type)}}</span> {{j.title}}</h3>@if (j.details) {<p>{{j.details}}</p>}
      <p>{{j.type}} in {{j.area}}<br><strong>₹{{j.amount}}</strong>, needed by {{j.date}}@if (matches(j)) {<br><strong>Matches your alerts</strong>}</p>
      <button type="button" (click)="listen(j)">🔊 Listen</button>
      @if (j.mine) { <button type="button" (click)="close(j)">Mark closed</button> }
      @else {
        <button type="button" (click)="contact(j)">Contact</button>
        <button type="button" (click)="report(j)">Report</button>
        <button type="button" (click)="block(j)">Block owner</button>
        @if (shown(j)) { <a [href]="'tel:' + j.phone">Call {{j.phone}} (sample number)</a> }
      }
    </article>
  } @empty { <p>No open jobs match. Change the filters or post a job.</p> }</div>
</div></section>` })
export class JobsPage {
  constructor(private router: Router) {}
  iconFor = iconFor; pics = PICS; types = TYPES; areas = AREAS;
  q = signal(''); type = signal(''); area = signal(''); message = signal('');
  list = computed(() => jobs().filter(j => !j.closed && j.date >= today() && !blocked().includes(j.phone)
    && (!this.type() || j.type === this.type()) && (!this.area() || j.area === this.area())
    && found(j, this.q())));
  lang = 'en-IN'; listening = signal(false);
  voice() {
    const w = window as any;
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) { this.message.set('Voice search is not supported in this browser. Try Chrome, or type.'); return; }
    if (this.listening()) return;
    const r = new Recognition();
    r.lang = this.lang;
    r.onresult = (e: any) => { const heard = e.results[0][0].transcript; this.q.set(heard); this.message.set(`Searching for: ${heard}`); };
    r.onerror = () => this.message.set('Could not hear you. Allow the microphone and try again.');
    r.onend = () => this.listening.set(false);
    this.listening.set(true);
    r.start();
  }
  matches(j: Job) { const a = alerts(); return a.on && !j.mine && a.types.includes(j.type) && a.areas.includes(j.area); }
  shown(j: Job) { return used().day === today() && used().ids.includes(j.id); }
  contact(j: Job) {
    if (!user()) { this.router.navigateByUrl('/login'); return; }
    const u = used().day === today() ? used() : { day: today(), ids: [] };
    if (!u.ids.includes(j.id) && u.ids.length >= 5) { this.message.set('You can view 5 numbers a day. Try again tomorrow.'); return; }
    const next = { day: u.day, ids: [...new Set([...u.ids, j.id])] };
    used.set(next); save('aio-used', next);
  }
  close(j: Job) { setJobs(jobs().map(x => x.id === j.id ? { ...x, closed: true } : x)); this.message.set('Job closed.'); }
  report(j: Job) { this.message.set(`Demo: a report for "${j.title}" would go to an admin. Nothing was sent.`); }
  block(j: Job) { blocked.set([...blocked(), j.phone]); save('aio-blocked', blocked()); this.message.set('Owner blocked.'); }
  listen(j: Job) {
    if (!('speechSynthesis' in window)) { this.message.set('This browser cannot read aloud.'); return; }
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(`${j.title}. ${j.area}. ${j.amount} rupees. ${j.date}`));
  }
}

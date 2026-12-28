import { LowerCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api/api.service';
import { user } from './auth';
import { iconFor, PICS, AREAS, TYPES, Job, alerts, blocked, jobs, setJobs, today } from './store';

// Spoken Telugu and Hindi words mapped to the English words used in jobs.
const WORDS: Record<string, string> = { 'ప్లంబర్': 'plumbing', 'प्लंबर': 'plumbing', 'కరెంట్': 'electrical', 'बिजली': 'electrical', 'డెలివరీ': 'delivery', 'डिलीवरी': 'delivery', 'క్లీనింగ్': 'cleaning', 'सफाई': 'cleaning', 'ట్యూషన్': 'tutoring', 'ट्यूशन': 'tutoring', 'మాదాపూర్': 'madhapur', 'माधापुर': 'madhapur', 'కొండాపూర్': 'kondapur', 'कोंडापुर': 'kondapur' };
const SKIP = ['job', 'jobs', 'work', 'need', 'find', 'show', 'near', 'the', 'for', 'want', 'please', 'search'];
function normalize(value: string) {
  let text = value.toLowerCase();
  for (const [spoken, english] of Object.entries(WORDS)) text = text.replaceAll(spoken, ` ${english} `);
  return text.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function found(j: Job, query: string) {
  const text = normalize(`${j.title} ${j.type} ${j.area}`);
  const q = normalize(query);
  const words = q.split(/[\s.,?]+/).filter(w => w.length > 2 && !SKIP.includes(w));
  if (words.includes('plumber')) words.push('plumbing');
  if (words.includes('electrician')) words.push('electrical');
  return !words.length || words.some(w => text.includes(w));
}

@Component({ standalone: true, imports: [FormsModule, RouterLink, LowerCasePipe], template: `
<section class="section"><div class="container market">
  <div class="banner"><div><h1>Find work near you</h1><p>Request a job, review the details together in chat, and share contact information only after acceptance.</p></div></div>
  <p class="notice">Your own posts are kept under <a routerLink="/my-work">My Work</a>; this feed shows other owners' open jobs.</p>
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
      @if (requestStatuses()[j.id]) {
        <p role="status">Request {{requestStatuses()[j.id] | lowercase}}. <a routerLink="/my-work">Open My Work</a> to chat or track it.</p>
      } @else if (user()) {
        <button type="button" class="btn btn-primary" (click)="request(j)">I'm ready to do this</button>
      } @else { <a class="btn btn-primary" routerLink="/login">Log in to request this job</a> }
    </article>
  } @empty { <p>No open jobs match. Change the filters or post a job.</p> }</div>
</div></section>` })
export class JobsPage {
  private readonly api = inject(ApiService);
  readonly user = user;
  constructor(private router: Router, route: ActivatedRoute) {
    route.queryParamMap.subscribe(params => {
      const query = params.get('q'); const area = params.get('area');
      if (query !== null) this.q.set(query);
      if (area !== null) this.area.set(AREAS.find(a => a.toLowerCase() === area.toLowerCase()) || area);
    });
    this.refreshJobs();
  }
  iconFor = iconFor; pics = PICS; types = TYPES; areas = AREAS;
  q = signal(''); type = signal(''); area = signal(''); message = signal('');
  requestStatuses = signal<Record<number,string>>({});
  list = computed(() => jobs().filter(j => !j.mine && !j.closed && j.status === 'OPEN' && j.date >= today() && (!j.phone || !blocked().includes(j.phone))
    && (!this.type() || j.type === this.type()) && (!this.area() || normalize(j.area).includes(normalize(this.area())) || normalize(this.area()).includes(normalize(j.area)))
    && found(j, this.q())));
  lang = 'en-IN'; listening = signal(false);
  refreshJobs() {
    this.api.searchJobs().subscribe({
      next: rows => {
        const mapped: Job[] = rows.map(row => ({...row,amount:Number(row.amount ?? row.maxBudget ?? 0),phone:undefined,closed:row.status !== 'OPEN'}));
        setJobs(mapped);
        this.message.set(mapped.length ? '' : 'No active work listings are available yet.');
        if (user()) this.refreshRequests();
      },
      error: error => this.message.set(this.errorMessage(error,'Could not load jobs. Make sure the Java API is running.'))
    });
  }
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
  request(j: Job) {
    if (!user()) { this.router.navigateByUrl('/login'); return; }
    this.api.requestJob(j.id).subscribe({
      next: result => {
        this.requestStatuses.update(current => ({...current,[j.id]:result.status}));
        this.message.set('Request sent. The owner can review your profile and chat with you before accepting.');
      },
      error: error => this.message.set(this.errorMessage(error,'Could not request this job.'))
    });
  }
  refreshRequests() {
    this.api.myRequests().subscribe({
      next: requests => this.requestStatuses.set(Object.fromEntries(requests.map(request => [request.jobId,request.status]))),
      error: error => this.message.set(this.errorMessage(error,'Could not load your job requests.'))
    });
  }
  private errorMessage(error:unknown,fallback:string):string {
    if(error instanceof HttpErrorResponse) return error.error?.detail || error.error?.message || fallback;
    return fallback;
  }
  listen(j: Job) {
    if (!('speechSynthesis' in window)) { this.message.set('This browser cannot read aloud.'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${j.title}. ${j.area}. ${j.amount} rupees. ${j.date}`);
    u.lang = this.lang;
    u.volume = 1;
    u.rate = this.lang === 'te-IN' ? 0.86 : this.lang === 'hi-IN' ? 0.9 : 0.94;
    const locale = this.lang.toLowerCase();
    const prefix = locale.slice(0, 2);
    const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase() === locale)
      ?? speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
    if (!voice) { this.message.set(this.lang === 'te-IN' ? 'ఈ భాషకు వాయిస్ లేదు.' : this.lang === 'hi-IN' ? 'इस भाषा के लिए आवाज उपलब्ध नहीं है।' : 'No matching voice is installed.'); return; }
    u.voice = voice;
    speechSynthesis.resume();
    speechSynthesis.speak(u);
  }
}

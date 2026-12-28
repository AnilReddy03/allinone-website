import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api/api.service';
import { user } from './auth';
import { iconFor, PICS, Job, AREAS, TYPES, today } from './store';

// Ask a native speaker to check these prompts before launch.
const LANGS = [
  { code: 'en-IN', name: 'English', title: 'What work do you need?', amount: 'How much will you pay?' },
  { code: 'te-IN', name: 'తెలుగు', title: 'మీకు ఏ పని కావాలి?', amount: 'మీరు ఎంత ఇస్తారు?' },
  { code: 'hi-IN', name: 'हिन्दी', title: 'आपको क्या काम चाहिए?', amount: 'आप कितने पैसे देंगे?' },
  { code: 'ur-IN', name: 'اردو', title: 'آپ کو کیا کام چاہیے؟', amount: 'آپ کتنے پیسے دیں گے؟' },
];

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section tinted"><div class="container market split-page">
 <div class="panel">
  <h1>Post a job</h1>
  @if (voiceSession()) {<div class="info-card" role="status"><h3>Voice session answers restored</h3><p>Your answers have been copied into this form. Review or edit them before posting.</p>@for (line of voiceSession()!.conversation; track $index) {<p><strong>{{line.from === 'user' ? 'You' : 'AllInOne'}}:</strong> {{line.text}}</p>}</div>}
  <h3>1. Choose the work</h3>
  <div class="tiles">@for (t of types; track t) {<button type="button" [class.on]="type === t" [attr.aria-pressed]="type === t" (click)="type = t"><span class="pic" [style.background-position]="pics[t]"></span>{{t}}</button>}</div>
  <h3>2. Describe it</h3>
  <label>Voice language <select [(ngModel)]="lang">@for (l of langs; track l.code) {<option [ngValue]="l">{{l.name}}</option>}</select></label>
  <label>Job title <input [ngModel]="title()" (ngModelChange)="title.set($event)" maxlength="120" placeholder="Example: Fix a leaking kitchen tap"></label>
  <button type="button" (click)="ask('title')">🎤 Say the work</button>
  <label>Details (optional) <textarea [ngModel]="details()" (ngModelChange)="details.set($event)" maxlength="300" rows="3" placeholder="Timing, tools needed, number of people"></textarea></label>
  <h3>3. Where, when and how much</h3>
  <label>Work mode <select [(ngModel)]="workMode"><option>Online</option><option>Offline</option><option>Hybrid</option></select></label>
  <label>Area <select [(ngModel)]="area">@for (a of areas; track a) {<option>{{a}}</option>}</select></label>
  <label>Location / landmark <input type="text" [(ngModel)]="locationText" placeholder="Area or GPS coordinates"></label>
  <button type="button" (click)="captureCurrentLocation()">Use my current exact location</button>
  @if (latitude !== null && longitude !== null) {<p role="status">GPS location captured: {{latitude}}, {{longitude}}</p>}
  <label>Pricing method <select [(ngModel)]="priceMode"><option value="FIXED">Fixed price</option><option value="PROPOSAL">Worker proposals</option><option value="RANGE">Budget range</option></select></label>
  @if (priceMode === 'FIXED') {<label>Fixed amount (₹) <input type="number" min="1" [ngModel]="amount()" (ngModelChange)="amount.set($event)"></label>
    <div class="chips">@for (v of quick; track v) {<button type="button" (click)="amount.set(v)">₹{{v}}</button>}<button type="button" (click)="ask('amount')">🎤 Say the amount</button></div>}
  @if (priceMode === 'RANGE') {<div class="form-row"><label>Minimum budget (₹) <input type="number" min="1" [ngModel]="minBudget()" (ngModelChange)="minBudget.set($event)"></label><label>Maximum budget (₹) <input type="number" min="1" [ngModel]="maxBudget()" (ngModelChange)="maxBudget.set($event)"></label></div>}
  @if (priceMode === 'PROPOSAL') {<p>Workers can suggest their own price for this work.</p>}
  <label>Needed by <input type="date" [min]="min" [ngModel]="date()" (ngModelChange)="date.set($event)"></label>
  <div class="chips"><button type="button" (click)="day(0)">Today</button><button type="button" (click)="day(1)">Tomorrow</button></div>
  <label class="check"><input type="checkbox" [(ngModel)]="consent"> I agree that my registered mobile number is shared only with a worker I accept for this job.</label>
  <p role="alert">{{message()}}</p>
  <button type="button" class="btn btn-outline" (click)="readBack()">🔊 Read it back</button>
  <button type="button" class="btn btn-primary" (click)="post()">Post job</button>
  <p><small>Speech may be processed by your browser provider. AllInOne does not store audio.</small></p>
 </div>
 <aside>
  <div class="info-card"><h3>Preview</h3><div class="pic" [style.background-position]="pics[type]"></div><h3><span aria-hidden="true">{{iconFor(title(), type)}}</span> {{title() || 'Your job title'}}</h3><p>{{details()}}</p><p>{{type}}, {{workMode}}, {{locationText || area}}<br><strong>@if (priceMode === 'FIXED') {₹{{amount() || 0}}} @else if (priceMode === 'RANGE') {₹{{minBudget() || 0}} – ₹{{maxBudget() || 0}}} @else {Worker proposals welcome}</strong> {{date() ? 'by ' + date() : ''}}</p></div>
  <div class="info-card tracking-card"><h3>Your posted jobs</h3><p>See worker requests, chat, confirmation codes, and live status in <a routerLink="/my-work">My Work</a>.</p>@for (j of mine(); track j.id) {<article><div><strong>{{j.title}}</strong><span>{{j.status}}</span></div><p>{{j.area}} · ₹{{j.amount}} · due {{j.date}}</p>@if (j.status === 'OPEN') {<button type="button" (click)="close(j.id)">Close listing</button>}<button type="button" (click)="reuse(j)">Post similar work</button></article>} @empty {<p>Your posted work will appear here after it is submitted.</p>}</div>
 </aside>
</div></section>` })
export class PostPage {
  private readonly api = inject(ApiService);
  langs = LANGS; types = TYPES; areas = AREAS; min = today();
  lang = LANGS[0]; type = TYPES[0]; area = AREAS[0]; consent = false;
  workMode = 'Offline';
  locationText = '';
  latitude: number|null = null;
  longitude: number|null = null;
  priceMode: 'FIXED'|'PROPOSAL'|'RANGE' = 'FIXED';
  title = signal(''); amount = signal<number | null>(null); date = signal('');
  minBudget = signal<number|null>(null); maxBudget = signal<number|null>(null);
  message = signal('');
  voiceSession = signal<{conversation:{from:'assistant'|'user';text:string}[];language:string}|null>(null);
  iconFor = iconFor; pics = PICS; quick = [300, 500, 1000, 2000]; details = signal('');
  mine = signal<Job[]>([]);
  constructor(private router: Router) {
    if (user()) this.loadMine();
    try {
      const raw=sessionStorage.getItem('aio-voice-draft');
      if(raw){
        const saved=JSON.parse(raw) as {draft:Partial<Job> & {workMode?: string; extra?: string};conversation:{from:'assistant'|'user';text:string}[];language:string};
        const d=saved.draft||{};
        if(d.title)this.title.set(d.title);
        if(d.details)this.details.set(d.details);
        if((d as any).extra) this.details.set([d.details, (d as any).extra].filter(Boolean).join('\n'));
        if((d as any).workMode) this.workMode = (d as any).workMode === 'hybrid' ? 'Hybrid' : (d as any).workMode === 'online' ? 'Online' : 'Offline';
        if((d as any).locationText) this.locationText = (d as any).locationText;
        if((d as any).priceMode) this.priceMode = (d as any).priceMode.toUpperCase() as 'FIXED'|'PROPOSAL'|'RANGE';
        if((d as any).minBudget) this.minBudget.set((d as any).minBudget);
        if((d as any).maxBudget) this.maxBudget.set((d as any).maxBudget);
        if(d.amount && d.amount > 0)this.amount.set(d.amount);
        if(d.area)this.area=d.area;
        if(d.date)this.date.set(d.date);
        this.consent=(d as any).consent===true;
        if(d.type&&this.types.includes(d.type))this.type=d.type;
        this.voiceSession.set({conversation:saved.conversation||[],language:saved.language||'en-IN'});
        sessionStorage.removeItem('aio-voice-draft');
      }
    } catch { this.message.set('Could not restore the voice session. Please review the form manually.'); }
  }
  day(offset: number) { this.date.set(new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA')); }
  loadMine() {
    this.api.myJobs().subscribe({
      next: rows => this.mine.set(rows.map(row => ({...row,amount:Number(row.amount ?? row.maxBudget ?? 0),phone:undefined,closed:row.status !== 'OPEN'}))),
      error: error => this.message.set(this.errorMessage(error,'Could not load your posted jobs.'))
    });
  }
  close(id: number) {
    this.api.setJobStatus(id,'CLOSED').subscribe({
      next: () => { this.mine.update(rows => rows.map(job => job.id === id ? {...job,status:'CLOSED',closed:true} : job)); this.message.set('Job listing closed.'); },
      error: error => this.message.set(this.errorMessage(error,'Could not update the job status.'))
    });
  }
  reuse(j: Job) { this.title.set(j.title); this.details.set(j.details ?? ''); this.amount.set(j.amount); this.type = j.type; this.area = j.area; this.date.set(''); this.priceMode='FIXED'; this.workMode=j.workMode==='ONLINE'?'Online':j.workMode==='HYBRID'?'Hybrid':'Offline'; }

  private locate(): Promise<void> {
    if (!navigator.geolocation) {
      this.message.set('Location is not supported by this browser.');
      return Promise.reject(new Error('Location is not supported by this browser.'));
    }
    return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(position => {
      this.latitude = position.coords.latitude;
      this.longitude = position.coords.longitude;
      this.locationText = `Current location (${this.latitude.toFixed(6)}, ${this.longitude.toFixed(6)})`;
      this.message.set('Exact current location captured.');
      resolve();
    }, error => {
      const message = error.code === error.PERMISSION_DENIED
        ? 'Location permission was denied. Allow location access or select Online work.'
        : 'Could not get your exact location. Check location services and try again.';
      this.message.set(message);
      reject(new Error(message));
    }, {enableHighAccuracy:true, timeout:15000, maximumAge:0}));
  }
  captureCurrentLocation() { void this.locate().catch(() => undefined); }

  private say(text: string, done?: () => void) {
    if (!('speechSynthesis' in window)) { done?.(); return; }
    speechSynthesis.cancel();
    speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.lang.code;
    u.volume = 1;
    u.rate = this.lang.code === 'te-IN' ? 0.86 : this.lang.code === 'hi-IN' ? 0.9 : 0.94;
    const locale = this.lang.code.toLowerCase();
    const prefix = locale.slice(0, 2);
    const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase() === locale)
      ?? speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
    if (!voice) { this.message.set(this.lang.code === 'te-IN' ? 'ఈ భాషకు సరిపోయే వాయిస్ లేదు. తెలుగు వాయిస్ ఇన్‌స్టాల్ చేయండి లేదా టైప్ చేయండి.' : this.lang.code === 'hi-IN' ? 'इस भाषा के लिए आवाज उपलब्ध नहीं है। हिंदी आवाज़ इंस्टॉल करें या टाइप करें।' : 'No matching voice is installed for this language. Type to continue.'); done?.(); return; }
    u.voice = voice;
    u.onend = u.onerror = () => done?.();
    speechSynthesis.resume();
    speechSynthesis.speak(u);
  }
  ask(field: 'title' | 'amount') {
    const w = window as any;
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) { this.message.set('Voice input is not supported here. Please type.'); return; }
    this.say(this.lang[field], () => {
      const r = new Recognition();
      r.lang = this.lang.code;
      r.onresult = (e: any) => {
        const heard: string = e.results[0][0].transcript;
        if (field === 'title') this.title.set(heard);
        else this.amount.set(Number(heard.replace(/[^0-9]/g, '')) || null);
        this.message.set(`Heard: ${heard}. Check it before posting.`);
      };
      r.onerror = () => this.message.set('Could not hear you. Try again or type.');
      this.message.set('Listening…');
      r.start();
    });
  }
  readBack() { this.say(`${this.title()}. ${this.area}. ₹${this.amount() ?? ''}. ${this.date()}`); }
  async post() {
    const amount = Number(this.amount());
    const invalidPrice = this.priceMode==='FIXED' && !(amount>0)
      || this.priceMode==='RANGE' && (!(Number(this.minBudget())>0) || Number(this.maxBudget())<Number(this.minBudget()));
    if (!this.title().trim() || invalidPrice || this.date() < this.min || !this.consent) {
      this.message.set('Add a work title, valid price details, a date from today, and tick the contact consent box.');
      return;
    }
    if (this.workMode !== 'Online' && (this.latitude === null || this.longitude === null)) {
      try { await this.locate(); }
      catch { return; }
    }
    const title = this.title().trim();
    const payload = {
      title, details:this.details().trim(), workType:this.type, workMode:this.workMode.toUpperCase() as 'ONLINE'|'OFFLINE'|'HYBRID',
      location:this.workMode === 'Online' ? 'Online' : (this.latitude !== null ? this.area : (this.locationText.trim() || this.area)),
      latitude:this.workMode === 'Online' ? undefined : this.latitude!, longitude:this.workMode === 'Online' ? undefined : this.longitude!,
      priceMode:this.priceMode, amount:this.priceMode==='FIXED'?amount:null,
      minBudget:this.priceMode==='RANGE'?Number(this.minBudget()):null,
      maxBudget:this.priceMode==='RANGE'?Number(this.maxBudget()):null,
      dueDate:this.date(), contactConsent:this.consent
    };
    try {
      const created = await firstValueFrom(this.api.createJob(payload));
      const mapped:Job={...created,amount:Number(created.amount ?? 0),phone:undefined,mine:true,closed:false};
      this.mine.update(rows => [mapped,...rows]);
      this.router.navigateByUrl('/my-work');
    } catch (error) {
      this.message.set(this.errorMessage(error,'Job could not be posted. Confirm that you are logged in and the API is available.'));
    }
  }
  private errorMessage(error:unknown,fallback:string):string {
    if(error instanceof HttpErrorResponse) return error.error?.detail || error.error?.message || fallback;
    return fallback;
  }
}

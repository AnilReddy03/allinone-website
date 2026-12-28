import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { user } from './auth';
import { findType, suggestType, iconFor, PICS, Job, AREAS, TYPES, jobs, setJobs, today } from './store';

// Ask a native speaker to check these prompts before launch.
const LANGS = [
  { code: 'en-IN', name: 'English', title: 'What work do you need?', amount: 'How much will you pay?' },
  { code: 'te-IN', name: 'తెలుగు', title: 'మీకు ఏ పని కావాలి?', amount: 'మీరు ఎంత ఇస్తారు?' },
  { code: 'hi-IN', name: 'हिन्दी', title: 'आपको क्या काम चाहिए?', amount: 'आप कितने पैसे देंगे?' },
  { code: 'ur-IN', name: 'اردو', title: 'آپ کو کیا کام چاہیے؟', amount: 'آپ کتنے پیسے دیں گے؟' },
];

@Component({ standalone: true, imports: [FormsModule], template: `
<section class="section tinted"><div class="container market split-page">
 <div class="panel">
  <h1>Post a job</h1>
  <h3>1. Choose the work</h3>
  <div class="tiles">@for (t of types; track t) {<button type="button" [class.on]="type === t" [attr.aria-pressed]="type === t" (click)="type = t"><span class="pic" [style.background-position]="pics[t]"></span>{{t}}</button>}</div>
  <h3>2. Describe it</h3>
  <label>Voice language <select [(ngModel)]="lang">@for (l of langs; track l.code) {<option [ngValue]="l">{{l.name}}</option>}</select></label>
  <label>Job title <input [ngModel]="title()" (ngModelChange)="title.set($event)" maxlength="120" placeholder="Example: Fix a leaking kitchen tap"></label>
  <button type="button" (click)="ask('title')">🎤 Say the work</button>
  <label>Details (optional) <textarea [ngModel]="details()" (ngModelChange)="details.set($event)" maxlength="300" rows="3" placeholder="Timing, tools needed, number of people"></textarea></label>
  <h3>3. Where, when and how much</h3>
  <label>Area <select [(ngModel)]="area">@for (a of areas; track a) {<option>{{a}}</option>}</select></label>
  <label>Amount (₹) <input type="number" min="1" [ngModel]="amount()" (ngModelChange)="amount.set($event)"></label>
  <div class="chips">@for (v of quick; track v) {<button type="button" (click)="amount.set(v)">₹{{v}}</button>}<button type="button" (click)="ask('amount')">🎤 Say the amount</button></div>
  <label>Needed by <input type="date" [min]="min" [ngModel]="date()" (ngModelChange)="date.set($event)"></label>
  <div class="chips"><button type="button" (click)="day(0)">Today</button><button type="button" (click)="day(1)">Tomorrow</button></div>
  <label>Your mobile number <input type="tel" [ngModel]="phone()" (ngModelChange)="phone.set($event)" maxlength="10"></label>
  <label class="check"><input type="checkbox" [(ngModel)]="consent"> Show my number to people who tap Contact</label>
  <p role="alert">{{message()}}</p>
  <button type="button" class="btn btn-outline" (click)="readBack()">🔊 Read it back</button>
  <button type="button" class="btn btn-primary" (click)="post()">Post job</button>
  <p><small>Speech may be processed by your browser provider. AllInOne does not store audio.</small></p>
 </div>
 <aside>
  <div class="info-card"><h3>Preview</h3><div class="pic" [style.background-position]="pics[type]"></div><h3><span aria-hidden="true">{{iconFor(title(), type)}}</span> {{title() || 'Your job title'}}</h3><p>{{details()}}</p><p>{{type}} in {{area}}<br><strong>₹{{amount() || 0}}</strong> {{date() ? 'by ' + date() : ''}}</p></div>
  <div class="info-card"><h3>Your posted jobs</h3>@for (j of mine(); track j.id) {<p><strong>{{j.title}}</strong><br>₹{{j.amount}}, {{j.closed ? 'closed' : 'open'}} @if (!j.closed) {<button type="button" (click)="close(j.id)">Close</button>}<button type="button" (click)="reuse(j)">Use again</button></p>} @empty {<p>Jobs you post appear here.</p>}</div>
 </aside>
</div></section>` })
export class PostPage {
  langs = LANGS; types = TYPES; areas = AREAS; min = today();
  lang = LANGS[0]; type = TYPES[0]; area = AREAS[0]; consent = false;
  title = signal(''); amount = signal<number | null>(null); date = signal(''); phone = signal(user()?.phone ?? '');
  message = signal('');
  iconFor = iconFor; pics = PICS; quick = [300, 500, 1000, 2000]; details = signal('');
  mine = computed(() => jobs().filter(j => j.mine));
  constructor(private router: Router) {}
  day(offset: number) { this.date.set(new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA')); }
  close(id: number) { setJobs(jobs().map(j => j.id === id ? { ...j, closed: true } : j)); }
  reuse(j: Job) { this.title.set(j.title); this.details.set(j.details ?? ''); this.amount.set(j.amount); this.type = j.type; this.area = j.area; this.date.set(''); }

  private say(text: string, done?: () => void) {
    if (!('speechSynthesis' in window)) { done?.(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.lang.code;
    u.onend = u.onerror = () => done?.();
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
  post() {
    const amount = Number(this.amount());
    if (!this.title().trim() || !(amount > 0) || this.date() < this.min || !/^[6-9]\d{9}$/.test(this.phone()) || !this.consent) {
      this.message.set('Add the work, amount, a date from today, a 10-digit mobile number, and tick the consent box.');
      return;
    }
    const id = Date.now(), title = this.title().trim();
    if (this.type === 'Other') {
      const match = findType(title);
      if (match) this.type = match; else suggestType(title, id);
    }
    setJobs([{ id, title, details: this.details().trim(), type: this.type, area: this.area, amount, date: this.date(), phone: this.phone(), mine: true }, ...jobs()]);
    this.router.navigateByUrl('/jobs');
  }
}

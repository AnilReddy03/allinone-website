import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DEMO_OTP, accounts, signIn } from './auth';
import { AREAS, TYPES, alerts, save } from './store';

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section tinted"><div class="container market auth">
  <h1>Create your account</h1>
  <p>One account to post jobs and take jobs.</p>
  <form (ngSubmit)="next()">
    <label>Full name <input name="name" autocomplete="name" maxlength="60" [(ngModel)]="name"></label>
    <label>Mobile number <input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" [(ngModel)]="phone" [readonly]="sent()"></label>
    <label>Area <select name="area" [(ngModel)]="area">@for (a of areas; track a) {<option>{{a}}</option>}</select></label>
    <label>Language <select name="lang" [(ngModel)]="lang"><option>English</option><option>తెలుగు</option><option>हिन्दी</option><option>اردو</option></select></label>
    <fieldset><legend>Work you can do (optional)</legend>
      @for (t of types; track t) {<label class="check"><input type="checkbox" [checked]="picked.has(t)" (change)="pick(t)"> {{t}}</label>}
    </fieldset>
    <label class="check"><input name="adult" type="checkbox" [(ngModel)]="adult"> I am 18 or older</label>
    <label class="check"><input name="agree" type="checkbox" [(ngModel)]="agree"> I accept the terms and privacy policy</label>
    <p><a routerLink="/terms">Read terms</a> and <a routerLink="/privacy">privacy policy</a></p>
    @if (sent()) {
      <label>6-digit OTP <input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" [(ngModel)]="otp"></label>
      <p>Demo OTP: <strong>123456</strong>. No SMS is sent.</p>
    }
    <p role="alert">{{error()}}</p>
    <button class="btn btn-primary">{{ sent() ? 'Create account' : 'Get OTP' }}</button>
  </form>
  <button type="button" disabled>Verify ID (coming soon)</button>
  <p>Already registered? <a routerLink="/login"><strong>Log in</strong></a></p>
</div></section>` })
export class SignupPage {
  private router = inject(Router);
  areas = AREAS; types = TYPES; picked = new Set<string>();
  name = ''; phone = ''; area = AREAS[0]; lang = 'English'; otp = ''; adult = false; agree = false;
  sent = signal(false); error = signal('');
  pick(t: string) { this.picked.has(t) ? this.picked.delete(t) : this.picked.add(t); }
  next() {
    this.error.set('');
    if (!this.name.trim() || !/^[6-9]\d{9}$/.test(this.phone) || !this.adult || !this.agree) this.error.set('Enter your name and a 10-digit mobile number, and tick both boxes.');
    else if (accounts()[this.phone]) this.error.set('This number already has an account. Log in instead.');
    else if (!this.sent()) this.sent.set(true);
    else if (this.otp !== DEMO_OTP) this.error.set('Wrong OTP. Use the demo OTP.');
    else {
      const types = [...this.picked];
      signIn({ name: this.name.trim(), phone: this.phone, area: this.area, lang: this.lang, types });
      const next = { on: types.length > 0, types, areas: [this.area] };
      alerts.set(next); save('aio-alerts', next);
      this.router.navigateByUrl('/jobs');
    }
  }
}

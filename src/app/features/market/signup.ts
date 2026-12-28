import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api/api.service';
import { signIn } from './auth';
import { AREAS, TYPES, alerts, save } from './store';

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section tinted"><div class="container market auth">
  <h1>Create your account</h1>
  <p>One account to post jobs and take jobs.</p>
  <form (ngSubmit)="next()">
    <label>Full name <input name="name" autocomplete="name" maxlength="60" [(ngModel)]="name"></label>
    <label>Mobile number <input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" [(ngModel)]="phone"></label>
    <label>Email address (for password recovery) <input name="email" type="email" autocomplete="email" maxlength="254" required [(ngModel)]="email"></label>
    <label>Area <select name="area" [(ngModel)]="area">@for (a of areas; track a) {<option>{{a}}</option>}</select></label>
    <label>Language <select name="lang" [(ngModel)]="lang"><option>English</option><option>తెలుగు</option><option>हिन्दी</option><option>اردو</option></select></label>
    <label>Password (8 characters or more) <input name="password" type="password" autocomplete="new-password" maxlength="64" [(ngModel)]="password"></label>
    <fieldset><legend>Work you can do (optional)</legend>
      @for (t of types; track t) {<label class="check"><input type="checkbox" [checked]="picked.has(t)" (change)="pick(t)"> {{t}}</label>}
    </fieldset>
    <label class="check"><input name="adult" type="checkbox" [(ngModel)]="adult"> I am 18 or older</label>
    <label class="check"><input name="agree" type="checkbox" [(ngModel)]="agree"> I accept the terms and privacy policy</label>
    <p><a routerLink="/terms">Read terms</a> and <a routerLink="/privacy">privacy policy</a></p>
    <p role="alert">{{error()}}</p>
    <button class="btn btn-primary" [disabled]="requesting()">{{ requesting() ? 'Creating account…' : 'Create account' }}</button>
  </form>
  <p>Already registered? <a routerLink="/login"><strong>Log in</strong></a></p>
</div></section>` })
export class SignupPage {
  private router = inject(Router);
  private readonly api = inject(ApiService);
  areas = AREAS; types = TYPES; picked = new Set<string>();
  name = ''; phone = ''; email = ''; password = ''; area = AREAS[0]; lang = 'English'; adult = false; agree = false;
  error = signal(''); requesting = signal(false);
  pick(t: string) { this.picked.has(t) ? this.picked.delete(t) : this.picked.add(t); }
  async next() {
    this.error.set('');
    if (this.requesting()) return;
    const email = this.email.trim().toLowerCase();
    if (!this.name.trim() || !/^[6-9]\d{9}$/.test(this.phone) || !email || !this.adult || !this.agree) {
      this.error.set('Enter your name, a valid email address, and a 10-digit mobile number, and tick both boxes.'); return;
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error.set('Enter a valid email address (maximum 254 characters).'); return;
    }
    if (this.password.length < 8 || this.password.includes(this.phone)) {
      this.error.set('Use a password of at least 8 characters that does not contain your mobile number.'); return;
    }
    this.requesting.set(true);
    try {
      const types = [...this.picked];
      const result = await firstValueFrom(this.api.register({
        phone: this.phone, email, name: this.name.trim(), area: this.area, language: this.lang, workTypes: types, password: this.password
      }));
      signIn(result.user, result.accessToken);
      const next = { on: types.length > 0, types, areas: [this.area] };
      alerts.set(next); save('aio-alerts', next);
      this.router.navigateByUrl(sessionStorage.getItem('aio-voice-login-return') === '1' ? '/' : '/jobs');
    } catch (error) {
      this.error.set((error instanceof HttpErrorResponse && error.error?.detail) || 'Registration failed. Please try again.');
    } finally {
      this.requesting.set(false);
    }
  }
}

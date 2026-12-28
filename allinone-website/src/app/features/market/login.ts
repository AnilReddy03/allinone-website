import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService, AuthClientConfig } from '../../core/api/api.service';
import { signIn } from './auth';

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section tinted"><div class="container market auth">
  <h1>Log in</h1>
  <p>Use your mobile number and password.</p>
  @if (config()?.demoLoginEnabled) {
    <div class="notice"><strong>Demo login</strong><br>Mobile: {{config()?.demoPhone}}<br>Password: 123456<br>
      <button type="button" (click)="useDemo()">Fill demo details</button></div>
  }
  <form (ngSubmit)="login()">
    <label>Mobile number <input name="phone" type="tel" inputmode="numeric" autocomplete="username" maxlength="10" [(ngModel)]="phone"></label>
    <label>Password <input name="password" type="password" autocomplete="current-password" maxlength="64" [(ngModel)]="password"></label>
    <p role="alert">{{error()}}</p>
    <button class="btn btn-primary" [disabled]="requesting()">{{ requesting() ? 'Logging in…' : 'Log in' }}</button>
  </form>
  <hr><p>Don’t have an account?</p>
  <a class="btn btn-outline" routerLink="/signup">Sign up</a>
</div></section>` })
export class LoginPage {
  private router = inject(Router);
  private readonly api = inject(ApiService);
  phone = ''; password = ''; error = signal(''); requesting = signal(false);
  config = signal<AuthClientConfig|null>(null);

  constructor() {
    // Without the config the form still works; only the demo hint is hidden.
    this.api.authConfig().subscribe({ next: c => this.config.set(c), error: () => this.config.set(null) });
  }

  useDemo() { this.phone = this.config()?.demoPhone ?? ''; this.password = '123456'; }

  async login() {
    this.error.set('');
    if (this.requesting()) return;
    if (!/^[6-9]\d{9}$/.test(this.phone) || !this.password) { this.error.set('Enter your 10-digit mobile number and password.'); return; }
    this.requesting.set(true);
    try {
      const result = await firstValueFrom(this.api.login(this.phone, this.password));
      signIn(result.user, result.accessToken);
      this.router.navigateByUrl(sessionStorage.getItem('aio-voice-login-return') === '1' ? '/' : '/jobs');
    } catch (error) {
      this.error.set((error instanceof HttpErrorResponse && error.error?.detail) || 'Could not log in. Please try again.');
    } finally {
      this.requesting.set(false);
    }
  }
}

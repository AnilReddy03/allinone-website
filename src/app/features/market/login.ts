import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DEMO_OTP, accounts, signIn } from './auth';

@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
<section class="section tinted"><div class="container market auth">
  <h1>Log in</h1>
  <form (ngSubmit)="next()">
    <label>Mobile number <input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" [(ngModel)]="phone" [readonly]="sent()"></label>
    @if (sent()) {
      <label>6-digit OTP <input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" [(ngModel)]="otp"></label>
      <p>Demo OTP: <strong>123456</strong>. No SMS is sent.</p>
    }
    <p role="alert">{{error()}}</p>
    <button class="btn btn-primary">{{ sent() ? 'Log in' : 'Get OTP' }}</button>
  </form>
  @if (sent()) { <button type="button" (click)="sent.set(false)">Change number</button> }
  <hr><p>Don’t have an account?</p>
  <a class="btn btn-outline" routerLink="/signup">Sign up</a>
</div></section>` })
export class LoginPage {
  private router = inject(Router);
  phone = ''; otp = ''; sent = signal(false); error = signal('');
  next() {
    this.error.set('');
    const account = accounts()[this.phone];
    if (!/^[6-9]\d{9}$/.test(this.phone)) this.error.set('Enter a 10-digit mobile number.');
    else if (!account) this.error.set('No account for this number. Create one first.');
    else if (!this.sent()) this.sent.set(true);
    else if (this.otp !== DEMO_OTP) this.error.set('Wrong OTP. Use the demo OTP.');
    else { signIn(account); this.router.navigateByUrl('/jobs'); }
  }
}

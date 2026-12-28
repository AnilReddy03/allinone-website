import { inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { load, save } from './store';

// DEMO ONLY: fake OTP, accounts stay in this browser. Replace with a backend and SMS provider.
export type User = { name: string; phone: string; area: string; lang: string; types: string[] };
export const DEMO_OTP = '123456';
export const accounts = () => load<Record<string, User>>('aio-accounts', {});
export const user = signal<User | null>(load('aio-user', null));
export function signIn(u: User) { save('aio-accounts', { ...accounts(), [u.phone]: u }); save('aio-user', u); user.set(u); }
export function signOut() { save('aio-user', null); user.set(null); }
export const loggedIn: CanActivateFn = () => user() ? true : inject(Router).createUrlTree(['/login']);

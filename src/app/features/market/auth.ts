import { inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserProfile } from '../../core/api/api.types';

export type User = UserProfile;
const storedToken = sessionStorage.getItem('aio-access-token') ?? '';
const storedUser = (() => {
  try { return JSON.parse(sessionStorage.getItem('aio-user') ?? 'null') as User | null; }
  catch { return null; }
})();
export const accessToken = signal(storedToken);
export const user = signal<User | null>(storedToken ? storedUser : null);
localStorage.removeItem('aio-access-token');
localStorage.removeItem('aio-user');
export function signIn(u: User, token: string) {
  const resumeVoice = sessionStorage.getItem('aio-voice-login-return') === '1';
  accessToken.set(token);
  sessionStorage.setItem('aio-access-token', token);
  sessionStorage.setItem('aio-user', JSON.stringify(u));
  user.set(u);
  try {
    sessionStorage.removeItem('aio-voice-session');
    sessionStorage.removeItem('aio-voice-draft');
    if (resumeVoice) sessionStorage.setItem('aio-voice-login-fresh', '1');
    else sessionStorage.removeItem('aio-voice-login-fresh');
  } catch {}
}
export function signOut() { accessToken.set(''); sessionStorage.removeItem('aio-access-token'); sessionStorage.removeItem('aio-user'); user.set(null); }
export const loggedIn: CanActivateFn = () => user() && accessToken() ? true : inject(Router).createUrlTree(['/login']);

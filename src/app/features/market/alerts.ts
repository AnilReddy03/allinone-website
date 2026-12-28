import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AREAS, TYPES, PICS, iconFor, alerts, isMatch, jobs, save } from './store';

@Component({ standalone: true, imports: [RouterLink], template: `
<section class="section tinted"><div class="container market split-page">
  <div class="panel">
    <h1>Job alerts</h1>
    <label class="check"><input type="checkbox" [checked]="alerts().on" (change)="flip()"> <strong>Alerts {{ alerts().on ? 'on' : 'off' }}</strong></label>
    <h3>Work you want</h3>
    <div class="tiles">@for (t of types; track t) {<button type="button" [class.on]="alerts().types.includes(t)" [attr.aria-pressed]="alerts().types.includes(t)" (click)="pick('types', t)"><span class="pic" [style.background-position]="pics[t]"></span>{{t}}</button>}</div>
    <h3>Your areas</h3>
    <div class="chips">@for (a of areas; track a) {<button type="button" [class.on]="alerts().areas.includes(a)" [attr.aria-pressed]="alerts().areas.includes(a)" (click)="pick('areas', a)">{{a}}</button>}</div>
    <button type="button" class="btn btn-outline" (click)="allow()">Allow browser notifications</button>
    <p role="status">{{message()}}</p>
  </div>
  <aside>
    <div class="info-card"><h3>{{matching().length}} matching jobs</h3>
      @for (j of matching(); track j.id) {<p><strong>{{iconFor(j.title, j.type)}} {{j.title}}</strong><br>{{j.area}}, ₹{{j.amount}}, by {{j.date}}</p>}
      @empty {<p>Turn alerts on and pick at least one work type and area.</p>}
      <a class="btn btn-primary" routerLink="/jobs">View all jobs</a></div>
    <div class="info-card"><div class="pic" [style.background-position]="'0% 0%'"></div><p>In this demo, notifications arrive only when a job is posted from another tab in this browser.</p></div>
  </aside>
</div></section>` })
export class AlertsPage {
  types = TYPES; areas = AREAS; iconFor = iconFor; pics = PICS; alerts = alerts; message = signal('');
  matching = computed(() => jobs().filter(isMatch));
  private update(next: ReturnType<typeof alerts>) { alerts.set(next); save('aio-alerts', next); this.message.set('Saved.'); }
  flip() { this.update({ ...alerts(), on: !alerts().on }); }
  pick(key: 'types' | 'areas', value: string) {
    const list = alerts()[key];
    this.update({ ...alerts(), [key]: list.includes(value) ? list.filter(v => v !== value) : [...list, value] });
  }
  async allow() {
    if (!('Notification' in window)) { this.message.set('This browser does not support notifications.'); return; }
    this.message.set(await Notification.requestPermission() === 'granted' ? 'Notifications allowed.' : 'Notifications are blocked in your browser settings.');
  }
}

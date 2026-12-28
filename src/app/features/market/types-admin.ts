import { Component } from '@angular/core';
import { TYPES, approveType, rejectType, suggestions } from './store';

// DEMO ONLY: anyone can open this page. Protect it with an admin role in the backend.
@Component({ standalone: true, template: `
<section class="section tinted"><div class="container narrow market">
  <h1>New job types</h1>
  <p>Edit the name, then approve it. Use an existing name to merge. Reject anything unlawful.</p>
  @for (s of suggestions(); track s.name) {
    <article class="info-card">
      <label>Type name <input #name [value]="s.name" maxlength="40"></label>
      <button type="button" class="btn btn-primary" (click)="approve(s, name.value)">Approve</button>
      <button type="button" (click)="reject(s)">Reject</button>
    </article>
  } @empty { <p>No new suggestions.</p> }
  <h3>Current types</h3>
  <p>{{types.join(', ')}}</p>
</div></section>` })
export class TypesAdminPage { types = TYPES; suggestions = suggestions; approve = approveType; reject = rejectType; }

import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api/api.service';
import { EditJob } from '../../core/api/api.service';
import { Job, JobApplicant, JobMessage, WorkerRequest } from '../../core/api/api.types';

type Conversation = { jobId:number; applicationId:number; title:string; otherName:string; completedAt:string|null };

@Component({
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
<section class="section tinted"><div class="container market">
  <div class="banner"><div><h1>My Work</h1><p>Manage your job posts and requests, chat safely, and follow assignments through completion.</p></div></div>
  <nav class="work-tabs" aria-label="My work lists">
    <button type="button" [class.selected]="view() === 'posted'" (click)="selectView('posted')">Posted</button>
    <button type="button" [class.selected]="view() === 'requested'" (click)="selectView('requested')">Requested</button>
  </nav>
  <div class="work-summary">
    <p><strong>{{myJobs().length}}</strong> posted · <strong>{{acceptedJobCount()}}</strong> accepted by workers</p>
    <p><strong>{{myRequests().length}}</strong> requested · <strong>{{workerCompletedCount()}}</strong> completed · <strong>₹{{totalEarnings()}}</strong> earned</p>
  </div>
  @if (reminder()) {
    <aside class="notice" role="alert">
      <strong>Time reminder:</strong> “{{reminder()!.title}}” is due to finish within five minutes.
      Want to extend the time? Discuss the amount and new end time with the worker.
      <button type="button" (click)="chatWithSelected(reminder()!)">Discuss in chat</button>
      <button type="button" (click)="reminder.set(null)">Dismiss</button>
    </aside>
  }
  <p role="status" aria-live="polite">{{message()}}</p>

  @if (view() === 'posted') {<section aria-labelledby="posted-heading">
    <h2 id="posted-heading">Jobs I posted</h2>
    @for (job of myJobs(); track job.id) {
      <article class="info-card workflow-card">
        <div class="workflow-heading"><div><h3>{{job.title}}</h3><p>{{job.area}} · Needed by {{job.date}}</p>
          @if (job.latitude !== null && job.longitude !== null) {<a target="_blank" rel="noopener" [href]="mapLink(job.latitude,job.longitude)">Exact job location · open map</a>}
        </div>
          <span class="workflow-status" [class.status-progress]="job.status === 'IN_PROGRESS'"
            [class.status-complete]="job.status === 'COMPLETED'" [class.status-assigned]="job.status === 'ASSIGNED'">{{job.status}}</span>
        </div>
        <p class="accepted-notice" role="status">🔔 {{acceptedCount(job.id)}} worker{{acceptedCount(job.id) === 1 ? '' : 's'}} accepted this job · {{(applicants()[job.id] ?? []).length}} request{{(applicants()[job.id] ?? []).length === 1 ? '' : 's'}} received</p>
        @if (job.status === 'OPEN' || job.status === 'ASSIGNED') {
          <button type="button" (click)="startEditing(job)">{{editingJob()?.id === job.id ? 'Cancel edit' : 'Edit job'}}</button>
        }
        @if (editingJob()?.id === job.id) {
          <form class="edit-job-form" (ngSubmit)="saveEdit(job)">
            <label>Title <input [(ngModel)]="editTitle" name="editTitle" maxlength="120" required></label>
            <label>Details <textarea [(ngModel)]="editDetails" name="editDetails" maxlength="2000" rows="2"></textarea></label>
            <label>Needed by <input type="date" [(ngModel)]="editDate" name="editDate" required></label>
            @if (job.priceMode === 'FIXED') {<label>Amount (₹) <input type="number" min="1" [(ngModel)]="editAmount" name="editAmount" required></label>}
            <button type="submit" class="btn btn-primary">Save changes</button>
          </form>
        }
        @if (job.status === 'OPEN') {
          <p>Review worker profiles and chat before selecting one. Your number stays private until you accept a worker.</p>
        }
        @if (job.status === 'ASSIGNED') {
          <p>The accepted worker has your contact details and arrival code. Enter the code they share with you to start the timer.</p>
          <label>Worker's arrival code
            <input inputmode="numeric" maxlength="6" [ngModel]="arrivalCodes()[job.id] ?? ''"
              (ngModelChange)="setArrivalCode(job.id, $event)" aria-label="Worker's arrival code">
          </label>
          <button type="button" (click)="confirmArrival(job)">Verify code and start work</button>
        }
        @if (job.status === 'IN_PROGRESS' && job.scheduledEndAt) {
          <p>In progress until {{job.scheduledEndAt | date:'medium'}} · agreed duration {{durationLabel(job.assignedDurationMinutes)}}</p>
        }
        @if (job.status === 'COMPLETED') {
          <p class="completed-note">Work completed automatically at the agreed end time.</p>
        }

        @if ((applicants()[job.id] ?? []).length) {
          <h4>Worker requests</h4>
          @for (applicant of applicants()[job.id]; track applicant.id) {
            <div class="applicant-row">
              <div><strong>{{applicant.name}}</strong> · {{applicant.area}}<p>Skills: {{applicant.skills || 'Not listed'}}</p>
                <span>{{applicant.status}}</span>
                @if (applicant.workerAmount !== null) {
                  <p>Worker amount: ₹{{applicant.workerAmount}} · {{applicant.amountConfirmed ? 'Owner accepted' : 'Awaiting owner approval'}}</p>
                  @if (!applicant.amountConfirmed && applicant.selected) {<button type="button" class="btn btn-primary" (click)="confirmAmount(job.id,applicant.id)">Accept amount</button>}
                }
              </div>
              <div class="workflow-actions">
                <button type="button" [disabled]="isJobChatClosed(job)" (click)="openChat(job.id, applicant.id, job.title, applicant.name, job.completedAt)">Chat</button>
                @if (job.status === 'OPEN' && applicant.status === 'REQUESTED') {
                  <label>Agreed time (minutes)
                    <input type="number" min="1" max="10080" [ngModel]="durations()[job.id] ?? 60"
                      (ngModelChange)="setDuration(job.id, $event)">
                  </label>
                  <button type="button" class="btn btn-primary" (click)="accept(job, applicant)">Accept worker</button>
                }
              </div>
            </div>
          }
        } @else if (job.status === 'OPEN') { <p>No worker requests yet.</p> }
      </article>
    } @empty { <p>You have not posted a job yet. <a routerLink="/post">Post a job</a></p> }
  </section>}

  @if (view() === 'requested') {<section aria-labelledby="requests-heading">
    <h2 id="requests-heading">Jobs I requested</h2>
    @if (workerCompletedCount() > 0) {
      <section class="info-card completed-work" aria-labelledby="completed-work-heading">
        <h3 id="completed-work-heading">Completed work</h3>
        <p>{{workerCompletedCount()}} completed activit{{workerCompletedCount() === 1 ? 'y' : 'ies'}} · total earnings ₹{{totalEarnings()}}</p>
        @for (completed of myRequests(); track completed.id) {
          @if (completed.status === 'ACCEPTED' && completed.jobStatus === 'COMPLETED') {
            <p><strong>{{completed.title}}</strong> ·
              @if (completed.amountConfirmed || completed.workerAmount === null) {₹{{completed.amount ?? 0}}}
              @else {amount pending owner approval}
            </p>
          }
        }
      </section>
    }
    @for (request of myRequests(); track request.id) {
      <article class="info-card workflow-card">
        <div class="workflow-heading"><div><h3>{{request.title}}</h3><p>{{request.area}}</p>
          @if (request.status === 'ACCEPTED' && request.latitude !== null && request.longitude !== null) {<a target="_blank" rel="noopener" [href]="mapLink(request.latitude,request.longitude)">Exact job location · open map</a>}
        </div>
          <span class="workflow-status" [class.status-progress]="request.jobStatus === 'IN_PROGRESS'"
            [class.status-complete]="request.jobStatus === 'COMPLETED'" [class.status-assigned]="request.jobStatus === 'ASSIGNED'">
            {{request.status === 'ACCEPTED' ? request.jobStatus : request.status}}</span>
        </div>
        @if (request.status === 'ACCEPTED' && request.confirmationCode) {
          <p>Your request was accepted. Share this arrival code with the owner when you arrive:</p>
          <p class="confirmation-code" aria-label="Arrival confirmation code">{{request.confirmationCode}}</p>
          <p>Agreed work time: {{durationLabel(request.durationMinutes)}}. The timer starts after the owner verifies your code.</p>
        }
        @if (request.status === 'ACCEPTED' && request.ownerPhone) {
          <p>Owner contact: <a [href]="'tel:' + request.ownerPhone">{{request.ownerPhone}}</a></p>
        }
        @if (request.status === 'ACCEPTED' && !request.amountConfirmed) {
          <label>Your amount proposal (₹)
            <input type="number" min="1" [ngModel]="workerAmounts()[request.id] ?? request.workerAmount ?? ''"
              (ngModelChange)="setWorkerAmount(request.id,$event)" [name]="'amount-' + request.id">
          </label>
          <button type="button" (click)="submitAmount(request)">Submit amount to owner</button>
          @if (request.workerAmount !== null) {<p>Submitted ₹{{request.workerAmount}} · waiting for owner approval.</p>}
        }
        @if (request.status === 'ACCEPTED' && request.amountConfirmed) {<p class="completed-note">Owner-confirmed amount: ₹{{request.amount}}</p>}
        @if (request.status === 'ACCEPTED' && request.jobStatus === 'IN_PROGRESS' && request.endsAt) {
          <p>Work is in progress until {{request.endsAt | date:'medium'}}.</p>
        }
        @if (request.jobStatus === 'COMPLETED') { <p class="completed-note">This assignment is completed.</p> }
        @if (request.status === 'DECLINED') { <p>The owner did not select this request.</p> }
        @if (request.status !== 'DECLINED') {
          <button type="button" [disabled]="isRequestChatClosed(request)" (click)="openChat(request.jobId, request.id, request.title, 'Job owner', request.completedAt)">Open chat with owner</button>
          @if (isRequestChatClosed(request)) {<p class="completed-note">Chat closed one hour after completion.</p>}
        }
      </article>
    } @empty { <p>You have not requested any jobs yet. Browse <a routerLink="/jobs">open jobs</a>.</p> }
  </section>}

  @if (conversation(); as chat) {
    <section class="info-card chat-panel" aria-label="Job chat">
      <div class="workflow-heading"><div><h2>Chat · {{chat.title}}</h2><p>With {{chat.otherName}}</p></div>
        <button type="button" (click)="closeChat()">Close chat</button></div>
      <div class="chat-messages" aria-live="polite">
        @for (entry of messages(); track entry.id) {
          <p [class.my-message]="entry.mine"><span>{{entry.mine ? 'You' : chat.otherName}}</span><br>{{entry.text}}<small>{{entry.createdAt | date:'short'}}</small></p>
        } @empty { <p>Start the conversation. Do not send sensitive account or payment details.</p> }
      </div>
      @if (chatClosed()) {<p class="completed-note" role="status">Chat closed one hour after job completion.</p>}
      @else {<form (ngSubmit)="sendMessage()">
        <label>Message <textarea maxlength="2000" rows="3" [ngModel]="draft()" (ngModelChange)="draft.set($event)" name="message"></textarea></label>
        <button type="submit" class="btn btn-primary" [disabled]="!draft().trim()">Send message</button>
      </form>}
    </section>
  }
</div></section>
<style>
  .workflow-card{margin:1rem 0}.workflow-heading,.workflow-actions{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
  .workflow-heading h3,.workflow-heading p{margin:.25rem 0}.workflow-status{display:inline-block;padding:.35rem .7rem;border-radius:999px;background:#e5e7eb;font-weight:700}
  .status-assigned{background:#dbeafe;color:#1e40af}.status-progress{background:#fff3cd;color:#735c0f}.status-complete{background:#d1fae5;color:#065f46}
  .applicant-row{display:flex;justify-content:space-between;gap:1rem;align-items:center;padding:1rem 0;border-top:1px solid #e5e7eb}
  .applicant-row p{margin:.25rem 0}.applicant-row label{display:block}.confirmation-code{font-size:1.75rem;font-weight:800;letter-spacing:.25rem}
  .completed-note{color:#065f46;font-weight:700}.chat-panel{margin-top:2rem}.chat-messages{max-height:24rem;overflow:auto;padding:.75rem;background:#f8fafc}
  .chat-messages p{max-width:80%;padding:.75rem;border-radius:.75rem;background:white}.chat-messages p.my-message{margin-left:auto;background:#e0f2fe}
  .chat-messages span,.chat-messages small{font-size:.8rem;color:#475569}.chat-messages small{display:block;margin-top:.4rem}
  .work-tabs{display:flex;gap:.5rem;margin:1.5rem 0}.work-tabs button{padding:.75rem 1.25rem;border:1px solid #cbd5e1;border-radius:8px;background:white}.work-tabs button.selected{background:#1d4ed8;color:white}
  .work-summary{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem;padding:1rem;background:#eff6ff;border-radius:10px}.work-summary p{margin:0}
  .accepted-notice{padding:.65rem .8rem;background:#fef3c7;border-radius:8px;font-weight:700}.edit-job-form{display:grid;gap:.5rem;max-width:36rem;padding:1rem;background:#f8fafc;border-radius:10px}.edit-job-form label{font-weight:700}
  @media(max-width:600px){.applicant-row{align-items:flex-start;flex-direction:column}}
</style>`
})
export class MyWorkPage implements OnDestroy {
  private readonly api = inject(ApiService);
  private refreshTimer = 0;
  private chatTimer = 0;
  private readonly warnedJobs = new Set<number>();
  myJobs = signal<Job[]>([]);
  myRequests = signal<WorkerRequest[]>([]);
  applicants = signal<Record<number,JobApplicant[]>>({});
  durations = signal<Record<number,number>>({});
  arrivalCodes = signal<Record<number,string>>({});
  conversation = signal<Conversation | null>(null);
  messages = signal<JobMessage[]>([]);
  draft = signal('');
  reminder = signal<Job | null>(null);
  message = signal('');
  view = signal<'posted'|'requested'>('posted');
  editingJob = signal<Job|null>(null);
  workerAmounts = signal<Record<number,number>>({});
  clock = signal(Date.now());
  editTitle = '';
  editDetails = '';
  editDate = '';
  editAmount = 0;
  private readonly knownAccepts = new Map<number,number>();
  private readonly initializedApplicants = new Set<number>();

  constructor(private readonly route:ActivatedRoute, private readonly router:Router) {
    this.route.queryParamMap.subscribe(params => {
      this.view.set(params.get('view') === 'requested' ? 'requested' : 'posted');
    });
    this.refresh();
    this.refreshTimer = window.setInterval(() => this.refresh(), 30000);
    this.chatTimer = window.setInterval(() => {
      this.clock.set(Date.now());
      if (this.conversation() && !this.chatClosed()) this.loadMessages();
    }, 5000);
  }

  selectView(view:'posted'|'requested') {
    this.router.navigate([], {relativeTo:this.route,queryParams:{view},queryParamsHandling:'merge'});
  }

  acceptedCount(jobId:number) {
    return (this.applicants()[jobId] ?? []).filter(applicant => applicant.status === 'ACCEPTED').length;
  }
  acceptedJobCount() { return Object.values(this.applicants()).reduce((count, rows) => count + rows.filter(row => row.status === 'ACCEPTED').length, 0); }
  workerCompletedCount() { return this.myRequests().filter(request => request.status === 'ACCEPTED' && request.jobStatus === 'COMPLETED').length; }
  totalEarnings() {
    return this.myRequests().filter(request => request.status === 'ACCEPTED' && request.jobStatus === 'COMPLETED'
      && (request.amountConfirmed || request.workerAmount === null) && request.amount !== null)
      .reduce((total, request) => total + Number(request.amount), 0);
  }
  mapLink(latitude:number,longitude:number) { return `https://www.google.com/maps?q=${latitude},${longitude}`; }
  isJobChatClosed(job:Job) { return this.chatClosedAt(job.completedAt ?? job.scheduledEndAt); }
  isRequestChatClosed(request:WorkerRequest) {
    return this.chatClosedAt(request.completedAt ?? request.endsAt);
  }
  chatClosed() {
    this.clock();
    const chat = this.conversation();
    if (!chat) return false;
    const job = this.myJobs().find(row => row.id === chat.jobId);
    const request = this.myRequests().find(row => row.jobId === chat.jobId && row.id === chat.applicationId);
    return this.chatClosedAt(chat.completedAt ?? job?.completedAt ?? job?.scheduledEndAt
      ?? request?.completedAt ?? request?.endsAt ?? null);
  }
  private chatClosedAt(completedAt:string|null) {
    return !!completedAt && Date.now() >= new Date(completedAt).getTime() + 60 * 60 * 1000;
  }

  ngOnDestroy() {
    window.clearInterval(this.refreshTimer);
    window.clearInterval(this.chatTimer);
  }

  refresh() {
    this.api.myJobs().subscribe({
      next: rows => {
        this.myJobs.set(rows.map(row => ({...row,amount:Number(row.amount ?? row.maxBudget ?? 0)})));
        rows.forEach(job => this.loadApplicants(job.id));
        this.checkReminder(rows);
      },
      error: error => this.message.set(this.errorMessage(error,'Could not load your posted jobs.'))
    });
    this.api.myRequests().subscribe({
      next: rows => this.myRequests.set(rows),
      error: error => this.message.set(this.errorMessage(error,'Could not load your job requests.'))
    });
    if (this.conversation()) this.loadMessages();
  }

  private loadApplicants(jobId:number) {
    this.api.applicants(jobId).subscribe({
      next: rows => {
        const accepted = rows.filter(row => row.status === 'ACCEPTED').length;
        const previous = this.knownAccepts.get(jobId);
        if (this.initializedApplicants.has(jobId) && previous !== undefined && accepted > previous) {
          const jobTitle = this.myJobs().find(job => job.id === jobId)?.title ?? 'Your posted job';
          this.message.set(`Worker accepted “${jobTitle}”.`);
          if ('Notification' in window && Notification.permission === 'granted')
            new Notification('Worker accepted your job', {body:jobTitle});
        }
        this.initializedApplicants.add(jobId);
        this.knownAccepts.set(jobId,accepted);
        this.applicants.update(current => ({...current,[jobId]:rows}));
      },
      error: error => this.message.set(this.errorMessage(error,'Could not load worker requests.'))
    });
  }

  startEditing(job:Job) {
    if (this.editingJob()?.id === job.id) {
      this.editingJob.set(null);
      return;
    }
    this.editingJob.set(job);
    this.editTitle = job.title;
    this.editDetails = job.details ?? '';
    this.editDate = job.date;
    this.editAmount = Number(job.amount || 0);
  }

  saveEdit(job:Job) {
    const priceMode = job.priceMode === 'PROPOSAL' ? 'PROPOSAL'
      : job.priceMode === 'RANGE' ? 'RANGE' : 'FIXED';
    const request:EditJob = {
      title:this.editTitle.trim(),details:this.editDetails.trim(),location:job.area,
      dueDate:this.editDate,priceMode,
      amount:priceMode === 'FIXED' ? Number(this.editAmount) : null,
      minBudget:job.minBudget,maxBudget:job.maxBudget
    };
    this.api.editJob(job.id,request).subscribe({
      next: updated => {
        this.myJobs.update(rows => rows.map(row => row.id === job.id
          ? {...updated,amount:Number(updated.amount ?? updated.maxBudget ?? 0)} : row));
        this.editingJob.set(null);
        this.message.set('Job details updated.');
      },
      error: error => this.message.set(this.errorMessage(error,'Could not update this job.'))
    });
  }

  setWorkerAmount(requestId:number,value:number) {
    this.workerAmounts.update(current => ({...current,[requestId]:Number(value)}));
  }

  submitAmount(request:WorkerRequest) {
    const amount = this.workerAmounts()[request.id] ?? Number(request.workerAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      this.message.set('Enter a valid amount greater than zero.');
      return;
    }
    this.api.submitWorkerAmount(request.jobId,request.id,amount).subscribe({
      next: () => { this.message.set('Amount submitted to the owner for approval.'); this.refresh(); },
      error: error => this.message.set(this.errorMessage(error,'Could not submit the amount.'))
    });
  }

  confirmAmount(jobId:number,applicationId:number) {
    this.api.confirmWorkerAmount(jobId,applicationId).subscribe({
      next: () => { this.message.set('Worker amount accepted.'); this.refresh(); },
      error: error => this.message.set(this.errorMessage(error,'Could not accept the worker amount.'))
    });
  }

  setDuration(jobId:number,value:number) {
    this.durations.update(current => ({...current,[jobId]:Number(value)}));
  }

  setArrivalCode(jobId:number,value:string) {
    this.arrivalCodes.update(current => ({...current,[jobId]:value.replace(/\D/g,'').slice(0,6)}));
  }

  accept(job:Job, applicant:JobApplicant) {
    const duration = this.durations()[job.id] ?? 60;
    this.api.acceptApplicant(job.id,applicant.id,duration).subscribe({
      next: () => { this.message.set('Worker accepted. Their in-app request now includes your contact details and the arrival code.'); this.refresh(); },
      error: error => this.message.set(this.errorMessage(error,'Could not accept this worker.'))
    });
  }

  confirmArrival(job:Job) {
    const code = this.arrivalCodes()[job.id] ?? '';
    this.api.confirmArrival(job.id,code).subscribe({
      next: () => { this.message.set('Arrival code verified. The job is now in progress.'); this.setArrivalCode(job.id,''); this.refresh(); },
      error: error => this.message.set(this.errorMessage(error,'Could not verify the arrival code.'))
    });
  }

  openChat(jobId:number,applicationId:number,title:string,otherName:string,completedAt:string|null = null) {
    if (this.chatClosedAt(completedAt)) {
      this.message.set('Chat closed one hour after job completion.');
      return;
    }
    this.conversation.set({jobId,applicationId,title,otherName,completedAt});
    this.messages.set([]);
    this.loadMessages();
  }

  closeChat() { this.conversation.set(null); this.messages.set([]); }

  private loadMessages() {
    const chat = this.conversation();
    if (!chat) return;
    this.api.jobMessages(chat.jobId,chat.applicationId).subscribe({
      next: rows => this.messages.set(rows),
      error: error => this.message.set(this.errorMessage(error,'Could not load this conversation.'))
    });
  }

  sendMessage() {
    const chat = this.conversation();
    const text = this.draft().trim();
    if (!chat || !text) return;
    if (this.chatClosed()) {
      this.message.set('Chat closed one hour after job completion.');
      return;
    }
    this.api.sendJobMessage(chat.jobId,chat.applicationId,text).subscribe({
      next: saved => {
        this.messages.update(rows => rows.some(row => row.id === saved.id) ? rows : [...rows,saved]);
        this.draft.set('');
      },
      error: error => this.message.set(this.errorMessage(error,'Could not send this message.'))
    });
  }

  chatWithSelected(job:Job) {
    const selected = this.applicants()[job.id]?.find(applicant => applicant.selected);
    if (selected) this.openChat(job.id,selected.id,job.title,selected.name,job.completedAt);
    else this.message.set('The selected worker conversation is not available.');
  }

  durationLabel(minutes:number | null) {
    if (!minutes) return 'not set';
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    return [hours ? `${hours} hr${hours === 1 ? '' : 's'}` : '',remaining ? `${remaining} min` : ''].filter(Boolean).join(' ');
  }

  private checkReminder(jobs:Job[]) {
    const now = Date.now();
    const upcoming = jobs.find(job => job.status === 'IN_PROGRESS' && job.scheduledEndAt
      && new Date(job.scheduledEndAt).getTime() > now
      && new Date(job.scheduledEndAt).getTime() - now <= 5 * 60 * 1000
      && !this.warnedJobs.has(job.id));
    if (upcoming) {
      this.warnedJobs.add(upcoming.id);
      this.reminder.set(upcoming);
      if ('Notification' in window && Notification.permission === 'granted')
        new Notification('Work time is nearly up', {body:`${upcoming.title} is due to finish within five minutes.`});
    }
    if (this.reminder() && jobs.some(job => job.id === this.reminder()!.id && job.status !== 'IN_PROGRESS'))
      this.reminder.set(null);
  }

  private errorMessage(error:unknown,fallback:string):string {
    if (error instanceof HttpErrorResponse) return error.error?.detail || error.error?.message || fallback;
    return fallback;
  }
}

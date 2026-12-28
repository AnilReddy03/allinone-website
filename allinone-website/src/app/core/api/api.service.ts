import { HttpClient, HttpParams, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { accessToken } from '../../features/market/auth';
import { API_BASE_URL } from './api-base-url.generated';
import { Job, JobApplicant, JobMessage, UserProfile, WorkerRequest } from './api.types';

export const apiAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const token = accessToken();
  const url = request.url.startsWith('/api/') ? `${API_BASE_URL}${request.url}` : request.url;
  const apiRequest = url === request.url ? request : request.clone({url});
  const authorized = token ? apiRequest.clone({setHeaders: {Authorization: `Bearer ${token}`}}) : apiRequest;
  return next(authorized);
};

@Injectable({providedIn:'root'})
export class ApiService {
  private readonly http = inject(HttpClient);

  authConfig(): Observable<AuthClientConfig> { return this.http.get<AuthClientConfig>('/api/auth/config'); }
  login(phone:string, password:string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', {phone, password});
  }
  register(profile:RegistrationProfile): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', profile);
  }
  me(): Observable<AuthResponse> { return this.http.get<AuthResponse>('/api/auth/me'); }
  logout(): Observable<void> { return this.http.post<void>('/api/auth/logout', {}); }
  searchJobs(filters: {q?:string;area?:string;type?:string;mode?:string} = {}): Observable<Job[]> {
    let params = new HttpParams();
    for (const [key,value] of Object.entries(filters)) if (value) params = params.set(key,value);
    return this.http.get<Job[]>('/api/jobs',{params});
  }
  myJobs(): Observable<Job[]> { return this.http.get<Job[]>('/api/jobs/mine'); }
  createJob(job:CreateJob): Observable<Job> { return this.http.post<Job>('/api/jobs',job); }
  editJob(id:number,job:EditJob): Observable<Job> { return this.http.patch<Job>(`/api/jobs/${id}`,job); }
  setJobStatus(id:number,status:'CLOSED'): Observable<Job> {
    return this.http.patch<Job>(`/api/jobs/${id}/status`,{status});
  }
  revealContact(id:number): Observable<{phone:string}> { return this.http.post<{phone:string}>(`/api/jobs/${id}/contact`,{}); }
  myRequests(): Observable<WorkerRequest[]> { return this.http.get<WorkerRequest[]>('/api/jobs/requests'); }
  requestJob(id:number): Observable<{id:number;jobId:number;status:string}> {
    return this.http.post<{id:number;jobId:number;status:string}>(`/api/jobs/${id}/requests`,{});
  }
  applicants(id:number): Observable<JobApplicant[]> { return this.http.get<JobApplicant[]>(`/api/jobs/${id}/requests`); }
  acceptApplicant(jobId:number,applicationId:number,durationMinutes:number): Observable<{jobId:number;applicationId:number;status:string;durationMinutes:number}> {
    return this.http.post<{jobId:number;applicationId:number;status:string;durationMinutes:number}>(
      `/api/jobs/${jobId}/requests/${applicationId}/accept`,{durationMinutes});
  }
  submitWorkerAmount(jobId:number,applicationId:number,amount:number): Observable<Job> {
    return this.http.post<Job>(`/api/jobs/${jobId}/requests/${applicationId}/amount`,{amount});
  }
  confirmWorkerAmount(jobId:number,applicationId:number): Observable<Job> {
    return this.http.patch<Job>(`/api/jobs/${jobId}/requests/${applicationId}/amount`,{});
  }
  confirmArrival(jobId:number,code:string): Observable<Job> {
    return this.http.post<Job>(`/api/jobs/${jobId}/confirm-arrival`,{code});
  }
  jobMessages(jobId:number,applicationId:number): Observable<JobMessage[]> {
    return this.http.get<JobMessage[]>(`/api/jobs/${jobId}/requests/${applicationId}/messages`);
  }
  sendJobMessage(jobId:number,applicationId:number,text:string): Observable<JobMessage> {
    return this.http.post<JobMessage>(`/api/jobs/${jobId}/requests/${applicationId}/messages`,{text});
  }
}

export type AuthClientConfig = {demoLoginEnabled:boolean;demoPhone:string|null};
export type AuthResponse = {accessToken:string;user:UserProfile};
export type RegistrationProfile = {phone:string;email:string;name:string;area:string;language:string;workTypes:string[];password:string};
export type CreateJob = {
  title:string;details:string;workType:string;workMode:'ONLINE'|'OFFLINE'|'HYBRID';location:string;
  latitude?:number;longitude?:number;priceMode:'FIXED'|'PROPOSAL'|'RANGE';
  amount?:number|null;minBudget?:number|null;maxBudget?:number|null;dueDate:string;contactConsent:boolean;
};
export type EditJob = Pick<CreateJob,'title'|'details'|'location'|'priceMode'|'amount'|'minBudget'|'maxBudget'|'dueDate'>;

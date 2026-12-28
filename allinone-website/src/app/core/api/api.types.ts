export type UserProfile = {name:string;phone:string;email:string|null;area:string;lang:string;types:string[]};
export type Job = {
  id:number;title:string;details:string;type:string;workMode:string;area:string;latitude:number|null;longitude:number|null;
  priceMode:string;amount:number|null;minBudget:number|null;maxBudget:number|null;date:string;
  status:'OPEN'|'ASSIGNED'|'IN_PROGRESS'|'COMPLETED'|'CLOSED';createdAt:string;mine:boolean;
  assignedDurationMinutes:number|null;scheduledEndAt:string|null;completedAt:string|null;
  workerAmount:number|null;amountConfirmed:boolean;phone?:string;
};
export type WorkerRequest = {
  id:number;jobId:number;title:string;area:string;status:'REQUESTED'|'ACCEPTED'|'DECLINED';
  jobStatus:Job['status'];ownerPhone:string|null;confirmationCode:string|null;
  durationMinutes:number|null;endsAt:string|null;amount:number|null;workerAmount:number|null;
  amountConfirmed:boolean;latitude:number|null;longitude:number|null;completedAt:string|null;
};
export type JobApplicant = {
  id:number;name:string;area:string;skills:string;status:'REQUESTED'|'ACCEPTED'|'DECLINED';selected:boolean;
  workerAmount:number|null;amountConfirmed:boolean;
};
export type JobMessage = {id:number;text:string;mine:boolean;createdAt:string};

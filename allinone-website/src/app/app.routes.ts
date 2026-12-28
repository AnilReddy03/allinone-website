import { Routes } from '@angular/router';
import { loggedIn } from './features/market/auth';
export const routes: Routes = [
{path:"",data:{title:"Every Work. Every Skill. One Platform."},loadComponent:()=>import('./features/home/page').then(m=>m.Page)},
{path:"about",data:{title:"About Us"},loadComponent:()=>import('./features/about/page').then(m=>m.Page)},
{path:"how-it-works",data:{title:"How It Works"},loadComponent:()=>import('./features/how-it-works/page').then(m=>m.Page)},
{path:"workers",data:{title:"For Workers"},loadComponent:()=>import('./features/workers/page').then(m=>m.Page)},
{path:"customers",data:{title:"For Customers"},loadComponent:()=>import('./features/customers/page').then(m=>m.Page)},
{path:"features",data:{title:"Planned Features"},loadComponent:()=>import('./features/features/page').then(m=>m.Page)},
{path:"safety",data:{title:"Safety & Trust"},loadComponent:()=>import('./features/safety/page').then(m=>m.Page)},
{path:"faq",data:{title:"Frequently Asked Questions"},loadComponent:()=>import('./features/faq/page').then(m=>m.Page)},
{path:"contact",data:{title:"Contact Us"},loadComponent:()=>import('./features/contact/page').then(m=>m.Page)},
{path:"privacy",data:{title:"Privacy Policy Draft"},loadComponent:()=>import('./features/privacy/page').then(m=>m.Page)},
{path:"terms",data:{title:"Terms & Conditions Draft"},loadComponent:()=>import('./features/terms/page').then(m=>m.Page)},
{path:"coming-soon",data:{title:"Launch Updates"},loadComponent:()=>import('./features/coming-soon/page').then(m=>m.Page)},
{path:"error",data:{title:"Error"},loadComponent:()=>import('./features/error/page').then(m=>m.Page)},
{path:"jobs",data:{title:"Open Jobs"},loadComponent:()=>import('./features/market/jobs').then(m=>m.JobsPage)},
{path:"my-work",canActivate:[loggedIn],data:{title:"My Work"},loadComponent:()=>import('./features/market/my-work').then(m=>m.MyWorkPage)},
{path:"post",canActivate:[loggedIn],data:{title:"Post a Job"},loadComponent:()=>import('./features/market/post').then(m=>m.PostPage)},
{path:"alerts",data:{title:"Job Alerts"},loadComponent:()=>import('./features/market/alerts').then(m=>m.AlertsPage)},
{path:"login",data:{title:"Log In"},loadComponent:()=>import('./features/market/login').then(m=>m.LoginPage)},
{path:"signup",data:{title:"Sign Up"},loadComponent:()=>import('./features/market/signup').then(m=>m.SignupPage)},
{path:"admin/types",data:{title:"New Job Types"},loadComponent:()=>import('./features/market/types-admin').then(m=>m.TypesAdminPage)},
{path:'**',loadComponent:()=>import('./features/not-found/page').then(m=>m.Page)}
];

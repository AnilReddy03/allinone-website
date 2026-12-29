import { Routes } from '@angular/router';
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
{path:"privacy",data:{title:"Privacy Policy"},loadComponent:()=>import('./features/privacy/page').then(m=>m.Page)},
{path:"terms",data:{title:"Terms & Conditions"},loadComponent:()=>import('./features/terms/page').then(m=>m.Page)},
{path:"login",data:{title:"Mobile App Coming Soon"},loadComponent:()=>import('./features/login/page').then(m=>m.Page)},
{path:"coming-soon",redirectTo:"login"},
{path:"jobs",data:{title:"Jobs"},loadComponent:()=>import('./features/jobs/page').then(m=>m.Page)},
{path:"post",redirectTo:"login"},
{path:"signup",redirectTo:"login"},
{path:'**',loadComponent:()=>import('./features/not-found/page').then(m=>m.Page)}
];

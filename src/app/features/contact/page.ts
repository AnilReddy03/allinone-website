import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Banner } from '../../shared/ui';
@Component({standalone:true,imports:[Banner,RouterLink],template:`<aio-banner eyebrow="CONTACT US" title="Let’s connect." description="Partnerships, business enquiries or ideas: we would like to hear from you."/><section class="section"><div class="container founder"><img src="/images/founder.webp" width="1000" height="1000" alt="Anil Kumar Reddy Vasantham, Founder of AllInOne"><div><h2>Anil Kumar Reddy Vasantham</h2><p class="lead">Founder &amp; Owner, AllInOne</p><p>AllInOne is being built to help people who need work done find people with the skills to do it, starting in India.</p><p><strong>Location:</strong> Hyderabad, India</p><p><strong>Email and phone:</strong> to be announced</p><a class="btn btn-primary" routerLink="/login">About the mobile app</a></div></div></section>`})
export class Page {}

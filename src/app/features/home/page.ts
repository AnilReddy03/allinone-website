import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cards, Trades } from '../../shared/ui';

@Component({
  standalone: true,
  imports: [RouterLink, Cards, Trades],
  templateUrl: './page.html',
  styleUrl: './page.scss',
})
export class Page {
  readonly openFaq = signal<number | null>(0);
  readonly highlights = ['Post Any Lawful Work', 'Discover Different Skills', 'Connect Online or Offline'];
  readonly reasons = [
    ['Universal Work Opportunities', 'Discover different types of lawful work without being restricted to a single professional category.'],
    ['Online and Offline Work', 'Connect through remote opportunities as well as local, in-person assignments.'],
    ['Clear Amounts', 'Set an amount for your job. You and the worker agree and pay each other directly.'],
    ['One Account, Two Roles', 'Use one account to post work as a customer and discover opportunities as a worker.'],
    ['Direct Communication', 'Discuss requirements, clarify expectations and agree terms directly.'],
    ['Flexible Connections', 'Bring individuals, professionals and businesses together.'],
  ];
  readonly customerSteps = ['Create an Account', 'Post Your Work', 'Get Calls from Workers', 'Choose a Worker', 'Agree Terms Directly', 'Complete the Work'];
  readonly workerSteps = ['Create an Account', 'Showcase Your Skills', 'Discover Opportunities', 'Contact the Owner', 'Get Selected', 'Complete the Assignment'];
  readonly pricing = [
    { label: 'DIRECT PAYMENT', title: 'Show Your Amount', description: 'Set an amount for your job. You and the worker agree and pay each other directly.', icon: '◎' },
  ];
  readonly categories = ['Home and Household Assistance', 'Technology and IT Services', 'Education and Tutoring', 'Creative and Design', 'Business Support', 'Delivery and Local Assistance', 'Event and Personal Assistance', 'Online Freelance Projects', 'Professional Services', 'Other Lawful Work'];
  readonly customerBenefits = ['Flexible work posting', 'Amount shown on every job', 'Compare worker profiles', 'Agree requirements directly', 'Select the right person'];
  readonly workerBenefits = ['Discover different types of work', 'Showcase skills and experience', 'Contact job owners directly', 'Build your professional profile', 'Develop your work history'];
  readonly plannedFeatures = ['Flexible Work Posting', 'Online and Offline Opportunities', 'Dual-Role User Accounts', 'Amount on Every Job', 'Direct Contact', 'Voice Posting', 'Location-Based Discovery', 'User Profiles', 'Identity Verification', 'Ratings and Reviews', 'Communication', 'Work Progress Tracking', 'Notifications', 'Dispute Resolution'];
  readonly safety = ['Identity Verification', 'User Profiles', 'Ratings and Reviews', 'Secure Communication', 'Privacy Protection', 'Reporting and Blocking', 'Dispute Resolution'];
  readonly faqs: [string, string][] = [
    ['What is AllInOne?', 'AllInOne is an upcoming universal work marketplace designed to connect people who need work done with people who have the skills to help.'],
    ['What types of work can be posted?', 'The vision includes a wide range of lawful everyday, professional, creative, business and technology-related work.'],
    ['Can I post both online and offline work?', 'Yes. Supporting remote projects and local assignments is part of the plan.'],
    ['Can I use one account as both customer and worker?', 'Yes. One account with two roles is a planned platform capability.'],
    ['How does the pricing system work?', 'Each job shows the amount the owner is offering.'],
    ['Can workers propose their own prices?', 'Workers can discuss the price directly with the owner.'],
    ['Can customers negotiate prices?', 'Yes, directly with the worker.'],
    ['Can businesses use AllInOne?', 'Yes. The vision includes individuals, small businesses, startups and organizations.'],
    ['Will identity verification be available?', 'Appropriate identity verification measures are planned but are not currently operational.'],
    ['Will payments happen through AllInOne?', 'No. You pay each other directly. AllInOne does not handle job payments.'],
    ['Will AllInOne be available internationally?', 'The vision begins in India, with an ambition to expand internationally.'],
    ['When will the platform launch?', 'No launch date has been announced.'],
    ['How can I receive launch updates?', 'Visit the Launch Updates page. Subscription delivery will be available after a secure provider is configured.'],
  ];
  toggleFaq(index: number): void { this.openFaq.update(current => current === index ? null : index); }
}

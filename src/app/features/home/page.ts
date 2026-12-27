import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cards } from '../../shared/ui';

@Component({
  standalone: true,
  imports: [RouterLink, Cards],
  templateUrl: './page.html',
  styleUrl: './page.scss',
})
export class Page {
  readonly openFaq = signal<number | null>(0);
  readonly highlights = ['Post Any Lawful Work', 'Discover Different Skills', 'Connect Online or Offline'];
  readonly reasons = [
    ['Universal Work Opportunities', 'Discover different types of lawful work without being restricted to a single professional category.'],
    ['Online and Offline Work', 'Connect through remote opportunities as well as local, in-person assignments.'],
    ['Flexible Pricing', 'Choose a fixed price, receive worker proposals or define your budget range.'],
    ['One Account, Two Roles', 'Use one account to post work as a customer and discover opportunities as a worker.'],
    ['Direct Communication', 'Discuss requirements, clarify expectations and negotiate terms.'],
    ['Flexible Connections', 'Bring individuals, professionals and businesses together.'],
  ];
  readonly customerSteps = ['Create an Account', 'Post Your Work', 'Receive Applications', 'Compare Profiles and Proposals', 'Negotiate and Select', 'Complete the Work'];
  readonly workerSteps = ['Create an Account', 'Showcase Your Skills', 'Discover Opportunities', 'Submit Your Proposal', 'Get Selected', 'Complete the Assignment'];
  readonly pricing = [
    { label: '01 / FIXED PRICE', title: 'Set Your Price', description: 'The customer specifies the amount they are willing to pay for the work.', icon: '◎' },
    { label: '02 / WORKER PROPOSAL', title: 'Let Workers Propose', description: 'The customer describes the work without specifying a fixed price. Interested workers submit their expected prices.', icon: '↗' },
    { label: '03 / BUDGET RANGE', title: 'Define Your Budget', description: 'The customer provides a minimum and maximum budget. Workers can submit proposals for consideration.', icon: '◈' },
  ];
  readonly categories = ['Home and Household Assistance', 'Technology and IT Services', 'Education and Tutoring', 'Creative and Design', 'Business Support', 'Delivery and Local Assistance', 'Event and Personal Assistance', 'Online Freelance Projects', 'Professional Services', 'Other Lawful Work'];
  readonly customerBenefits = ['Flexible work posting', 'Multiple pricing options', 'Compare worker profiles', 'Negotiate requirements', 'Select the right person'];
  readonly workerBenefits = ['Discover different types of work', 'Showcase skills and experience', 'Submit price proposals', 'Build your professional profile', 'Develop your work history'];
  readonly plannedFeatures = ['Flexible Work Posting', 'Online and Offline Opportunities', 'Dual-Role User Accounts', 'Multiple Pricing Methods', 'Worker Applications', 'Price Negotiation', 'Location-Based Discovery', 'User Profiles', 'Identity Verification', 'Ratings and Reviews', 'Communication', 'Work Progress Tracking', 'Payment Integration', 'Notifications', 'Dispute Resolution'];
  readonly safety = ['Identity Verification', 'User Profiles', 'Ratings and Reviews', 'Secure Communication', 'Privacy Protection', 'Payment Partner Integration', 'Reporting and Blocking', 'Dispute Resolution'];
  readonly faqs: [string, string][] = [
    ['What is AllInOne?', 'AllInOne is an upcoming universal work marketplace designed to connect people who need work done with people who have the skills to help.'],
    ['What types of work can be posted?', 'The vision includes a wide range of lawful everyday, professional, creative, business and technology-related work.'],
    ['Can I post both online and offline work?', 'Yes. Supporting remote projects and local assignments is part of the plan.'],
    ['Can I use one account as both customer and worker?', 'Yes. One account with two roles is a planned platform capability.'],
    ['How does the pricing system work?', 'The proposed options are fixed prices, worker proposals and budget ranges.'],
    ['Can workers propose their own prices?', 'Yes. Workers will be able to propose an expected price under the planned proposal model.'],
    ['Can customers negotiate prices?', 'Negotiation between customers and workers is part of the intended workflow.'],
    ['Can businesses use AllInOne?', 'Yes. The vision includes individuals, small businesses, startups and organizations.'],
    ['Will identity verification be available?', 'Appropriate identity verification measures are planned but are not currently operational.'],
    ['Will payments happen through AllInOne?', 'Payment partner integration is planned. No payment service is currently live.'],
    ['Will AllInOne be available internationally?', 'The vision begins in India, with an ambition to expand internationally.'],
    ['When will the platform launch?', 'No launch date has been announced.'],
    ['How can I receive launch updates?', 'Visit the Launch Updates page. Subscription delivery will be available after a secure provider is configured.'],
  ];
  toggleFaq(index: number): void { this.openFaq.update(current => current === index ? null : index); }
}

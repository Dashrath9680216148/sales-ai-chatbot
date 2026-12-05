import type {
  ConversationSession,
  LeadRecord,
  ObjectionHandler,
  ProductTier,
  SalesBotConfig,
} from '../types/sales';

export const ADVISOR_AVATAR_URL =
  '/src/assets/images/avatar_sales_advisor_1796451511335.jpg';

export const DEFAULT_BOT_CONFIG: SalesBotConfig = {
  companyName: 'Meridian Cloud',
  agentName: 'Daniel Mercer',
  agentTitle: 'Senior Solutions Advisor',
  tone: 'Consultative',
  bookingUrl: 'https://cal.meridiancloud.example/architecture-demo',
  greeting:
    'Welcome to Meridian Cloud. I can help you compare plans, size seats for your revenue team, or schedule a technical walkthrough. What are you looking to solve this quarter?',
  qualificationGoal:
    'Uncover team seat count, CRM/workflow bottleneck, deployment timeline, and recommend the best-fit plan.',
};

export const DEFAULT_CATALOG: ProductTier[] = [
  {
    id: 'tier-starter',
    name: 'Growth Team',
    audience: 'For early-stage sales teams',
    monthlyPrice: 149,
    annualPrice: 119,
    seatLimit: 'Up to 10 seats · 5,000 tracked leads/mo',
    highlights:
      'CRM bi-directional sync (HubSpot & Pipedrive), automated BANT lead qualification, email follow-up drafts, standard SLA.',
  },
  {
    id: 'tier-scale',
    name: 'Scale Revenue',
    audience: 'For scaling revenue operations',
    monthlyPrice: 420,
    annualPrice: 349,
    seatLimit: 'Up to 50 seats · 25,000 tracked leads/mo',
    highlights:
      'Salesforce & HubSpot routing, custom objection playbooks, multi-region workspaces, role-based access, priority onboarding.',
  },
  {
    id: 'tier-enterprise',
    name: 'Enterprise Core',
    audience: 'For global multi-team orgs',
    monthlyPrice: 1250,
    annualPrice: 990,
    seatLimit: 'Unlimited seats · Custom lead volume',
    highlights:
      'SOC 2 Type II compliance pack, SAML SSO, dedicated solutions engineer, custom webhook pipelines, 99.95% uptime SLA.',
  },
];

export const DEFAULT_OBJECTIONS: ObjectionHandler[] = [
  {
    id: 'obj-budget',
    objection: 'Your pricing feels high compared to basic live chat widgets.',
    response:
      'Basic chat widgets only log transcripts for manual follow-up. Meridian qualifies BANT criteria automatically, maps prospects to the right tier, and drafts CRM-ready follow-ups—typically paying for itself with two recovered qualified demos per month. Annual billing also reduces monthly spend by 20%.',
  },
  {
    id: 'obj-security',
    objection: 'We have strict infosec and SOC 2 compliance requirements.',
    response:
      'Scale and Enterprise plans isolate tenant data cleanly, support SAML SSO on Enterprise Core, and include our SOC 2 Type II security documentation package for your infosec review.',
  },
  {
    id: 'obj-migration',
    objection: 'Our team already uses HubSpot or Salesforce and cannot afford a long rollout.',
    response:
      'Native connectors for HubSpot and Salesforce deploy in under 30 minutes without engineering lift, syncing qualified leads and conversation summaries straight to existing deal stages.',
  },
];

export const INITIAL_LEADS: LeadRecord[] = [
  {
    id: 'lead-101',
    contactName: 'Claire Vance',
    company: 'Northstar Logistics',
    email: 'cvance@northstarfreight.io',
    stage: 'Demo Ready',
    recommendedPlan: 'Scale Revenue',
    estimatedAcv: 4188,
    painPoint: 'Inbound website leads wait 14+ hours for SDR triage across three regions.',
    budgetSignal: 'Approved $400/mo tooling line item',
    timeline: 'Targeting rollout within 30 days',
    nextBestAction: 'Send architecture demo calendar link and HubSpot sync checklist.',
    followUpEmailDraft:
      'Hi Claire,\n\nThanks for walking through Northstar Logistics’ inbound routing goals today. Based on your 32-rep regional structure and HubSpot workflow, Scale Revenue ($349/mo billed annually) covers your seat count and automated triage.\n\nYou can pick a slot for our technical walkthrough here: https://cal.meridiancloud.example/architecture-demo\n\nBest regards,\nDaniel Mercer',
    updatedAt: '2026-12-04 18:40',
    transcript: [
      {
        id: 'm1',
        role: 'user',
        content:
          'Hi, I lead RevOps at Northstar Logistics. We have 32 SDRs on HubSpot and our inbound leads are sitting overnight without qualification.',
        timestamp: '18:36',
      },
      {
        id: 'm2',
        role: 'assistant',
        content:
          'Welcome, Claire. With 32 reps on HubSpot, Scale Revenue ($349/mo annual, up to 50 seats) gives you native HubSpot routing and instant BANT qualification so overnight leads are scored before morning handoff. Are you aiming to launch this quarter?',
        timestamp: '18:37',
      },
      {
        id: 'm3',
        role: 'user',
        content:
          'Yes, within 30 days. Budget around $400/mo is already approved. My email is cvance@northstarfreight.io — let’s set up a demo.',
        timestamp: '18:39',
      },
    ],
  },
  {
    id: 'lead-102',
    contactName: 'Marcus Chen',
    company: 'Kestrel BioLabs',
    email: 'mchen@kestrelbiolabs.com',
    stage: 'Qualified',
    recommendedPlan: 'Enterprise Core',
    estimatedAcv: 11880,
    painPoint: 'Needs SAML SSO and SOC 2 Type II documentation before deploying AI chat on procurement portal.',
    budgetSignal: 'Enterprise procurement cycle ($10k–$15k/yr)',
    timeline: 'Q1 2027 security review',
    nextBestAction: 'Share SOC 2 Type II summary and schedule infosec review call.',
    followUpEmailDraft:
      'Hi Marcus,\n\nFollowing up on our discussion regarding Kestrel BioLabs’ security requirements. Enterprise Core ($990/mo annual) includes SAML SSO and our SOC 2 Type II compliance pack.\n\nLet me know when your security lead is available for a brief review.\n\nBest,\nDaniel Mercer',
    updatedAt: '2026-12-04 15:12',
    transcript: [
      {
        id: 'm4',
        role: 'user',
        content:
          'We need an AI sales assistant on our B2B procurement portal, but infosec requires SAML SSO and SOC 2 Type II.',
        timestamp: '15:10',
      },
      {
        id: 'm5',
        role: 'assistant',
        content:
          'Enterprise Core ($990/mo billed annually) includes SAML SSO, SOC 2 Type II documentation, and unlimited seats. What timeline is your infosec team working toward?',
        timestamp: '15:11',
      },
    ],
  },
  {
    id: 'lead-103',
    contactName: 'Hannah Brooks',
    company: 'SignalFrame Studio',
    email: 'hannah@signalframe.co',
    stage: 'Discovery',
    recommendedPlan: 'Growth Team',
    estimatedAcv: 1428,
    painPoint: 'Evaluating chat automation for a 6-person outbound/inbound agency team.',
    budgetSignal: 'Comparing against $100/mo widgets',
    timeline: 'Exploring options',
    nextBestAction: 'Send ROI comparison highlighting automated BANT qualification vs basic widgets.',
    followUpEmailDraft:
      'Hi Hannah,\n\nGreat speaking with you about SignalFrame Studio. For a 6-person team, Growth Team ($119/mo annual) covers up to 10 seats and Pipedrive sync.\n\nHappy to share a short breakdown of how automated qualification compares to standard chat widgets.\n\nBest,\nDaniel Mercer',
    updatedAt: '2026-12-03 11:05',
    transcript: [
      {
        id: 'm6',
        role: 'user',
        content:
          'We are a 6-person team using Pipedrive. Is Growth Team overkill compared to a $99 chat widget?',
        timestamp: '11:03',
      },
    ],
  },
];

export const STARTER_PROMPTS = [
  'Compare Growth Team vs Scale Revenue for a 22-person sales team',
  'We use HubSpot and need faster inbound lead qualification before Q1',
  'Your pricing seems higher than basic chat widgets — why switch?',
  'Do you support SAML SSO and SOC 2 Type II for enterprise procurement?',
];

export function createInitialSession(greeting: string): ConversationSession {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  return {
    id: `conv-${Date.now()}`,
    title: 'New Prospect Conversation',
    createdAt: timeStr,
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: greeting,
        timestamp: timeStr,
      },
    ],
    qualification: null,
  };
}

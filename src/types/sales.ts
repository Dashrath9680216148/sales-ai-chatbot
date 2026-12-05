export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
}

export type LeadStage = 'Unqualified' | 'Discovery' | 'Qualified' | 'Demo Ready';

export interface LeadQualification {
  contactName: string;
  company: string;
  email: string;
  stage: LeadStage;
  recommendedPlan: string;
  estimatedAcv: number;
  painPoint: string;
  budgetSignal: string;
  timeline: string;
  nextBestAction: string;
  followUpEmailDraft: string;
}

export interface LeadRecord extends LeadQualification {
  id: string;
  updatedAt: string;
  transcript: ChatMessage[];
}

export interface ProductTier {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: number;
  annualPrice: number;
  seatLimit: string;
  highlights: string;
}

export interface ObjectionHandler {
  id: string;
  objection: string;
  response: string;
}

export type SalesTone = 'Consultative' | 'Direct & Concise' | 'Executive';

export interface SalesBotConfig {
  companyName: string;
  agentName: string;
  agentTitle: string;
  tone: SalesTone;
  bookingUrl: string;
  greeting: string;
  qualificationGoal: string;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
  qualification: LeadQualification | null;
}

export type WorkspaceTab = 'chat' | 'leads' | 'catalog' | 'setup';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  platformPlan: 'Free' | 'Basic' | 'Premium' | 'Enterprise';
  planInterval: 'monthly' | 'quarterly' | 'yearly';
  planStatus: 'active' | 'canceled' | 'past_due' | 'unpaid';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  registeredAt: string;
  nextRenewalDate?: string;
}

export type AppCategory = 'Entertainment' | 'Productivity' | 'Development' | 'Utilities' | 'SaaS' | 'Other';

export interface ServiceAccountDetails {
  id: string;
  emailOrUsername: string;
  password?: string;
  cookie?: string;
  apiToken?: string;
  notes?: string;
  
  // Business fields for each individual sub-account
  isForSale?: boolean;
  price?: number;
  status?: 'available' | 'sold';
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  startDate?: string;
  endDate?: string;
  salesNotes?: string;
}

export interface SalesRecord {
  id: string;
  slotId: string;
  slotName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  price: number;
  startDate: string;
  endDate: string;
  soldAt: string;
  notes?: string;
}

export interface AppAccountSlot {
  id: string;
  slotName: string;
  price: number;
  status: 'available' | 'sold';
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export interface AppAccount {
  id: string;
  userId: string;
  appName: string; // e.g. Netflix, Spotify, ChatGPT, GitHub Copilot
  accountEmail: string; // login email for that app
  category: AppCategory;
  cost: number;
  interval: 'monthly' | 'quarterly' | 'yearly' | 'daily' | 'lifetime' | string;
  status: 'active' | 'expired' | 'renewing';
  autoRenew: boolean;
  nextBillingDate: string;
  notes?: string;
  createdAt: string;
  serviceUrl?: string; // direct link to service page
  accountsList?: ServiceAccountDetails[]; // list of sub-accounts
  isForSale?: boolean; // serving selling purposes or not
  slots?: AppAccountSlot[]; // slots for buyers
  salesHistory?: SalesRecord[]; // history of all sales transactions for this service account
}

export interface NotificationLog {
  id: string;
  userId: string;
  appName: string;
  type: 'email' | 'sms' | 'in_app';
  title: string;
  message: string;
  sentAt: string;
  billingDate: string;
  read: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planName: string;
  amount: number;
  interval: 'monthly' | 'quarterly' | 'yearly';
  status: 'success' | 'failed' | 'pending';
  stripePaymentId: string;
  createdAt: string;
}

export interface PlanDetails {
  name: 'Free' | 'Basic' | 'Premium' | 'Enterprise';
  priceMonthly: number;
  priceQuarterly: number;
  priceYearly: number;
  features: string[];
}

export const PLATFORM_PLANS: PlanDetails[] = [
  {
    name: 'Basic',
    priceMonthly: 0,
    priceQuarterly: 0,
    priceYearly: 0,
    features: ['Up to 5 App Accounts (MIỄN PHÍ)', 'Standard Cost Tracking Dashboard', 'E-mail reminders 3 days before renewal', 'Single device support'],
  },
  {
    name: 'Premium',
    priceMonthly: 30,
    priceQuarterly: 79,
    priceYearly: 240,
    features: ['Unlimited App Accounts', 'Advanced Realtime Analytics', 'Custom remind schedules (1-7 days)', 'Priority support', 'Multi-device sync'],
  },
  {
    name: 'Enterprise',
    priceMonthly: 75,
    priceQuarterly: 199,
    priceYearly: 600,
    features: ['All Premium features', 'Custom application integrations', 'API Access', 'Dedicated account manager', 'SLA 99.9% uptime'],
  },
];

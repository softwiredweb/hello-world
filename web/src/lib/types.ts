export type Role = 'ADMIN' | 'CLIENT';

export interface Me {
  id: string;
  email: string;
  role: Role;
  clientId: string | null;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  companyName: string | null;
  status: string;
  stripeCustomerId: string | null;
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  amountCents: number;
  currency: string;
  interval: 'MONTH' | 'YEAR';
  stripePriceId: string | null;
}

export interface Subscription {
  id: string;
  status: string;
  currentPeriodEnd: string | null;
  client?: Client;
  plan: Plan;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  amountCents: number;
}

export interface Invoice {
  id: string;
  number: string;
  status: string;
  currency: string;
  totalCents: number;
  issueDate: string;
  client?: Client;
  lineItems?: InvoiceLineItem[];
}

export interface ReportSummary {
  activeClients: number;
  activeSubscriptions: number;
  mrrCents: number;
  arrCents: number;
  collectedCents: number;
  outstandingCents: number;
}

export interface PortalAccount extends Client {
  billingConnected: boolean;
}

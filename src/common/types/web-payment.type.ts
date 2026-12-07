import type { PlanTier, PlanWebPeriod, PlanWebType } from './web-plan.type';

export enum PaymentWebKind {
  /** The purchase itself. */
  Initial = 'initial',
  /** A rebill of a subscription. */
  Renewal = 'renewal',
}

export enum PaymentWebReversal {
  Refund = 'refund',
  Chargeback = 'chargeback',
  Void = 'void',
}

export interface IWebPayment {
  id: string;
  kind: PaymentWebKind;
  /** null: given before the payment systems, no money taken. */
  provider: string | null;
  /** USD. */
  amount: number;
  credits: number;
  externalTransactionId: string | null;
  /** The sale in the payment system: a purchase and its renewals share it. */
  externalSubscriptionId: string | null;
  invoiceId: string;
  reversedAt: string | null;
  reversal: PaymentWebReversal | null;
  canRefund: boolean;
  createdAt: string;
  user: { id: string; username: string | null; email: string | null } | null;
  plan: {
    id: string;
    type: PlanWebType;
    period: PlanWebPeriod | null;
    tier: PlanTier;
  } | null;
}

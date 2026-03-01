/**
 * Billing Organ Interfaces
 * WebWaka Organ Layer - Finance Domain
 */

import { Subscription, Invoice } from '@webwaka/tissue-fin-subscription';
import { Transaction } from '@webwaka/cell-fin-transaction';

/**
 * MLAS Hierarchy (Multi-Level Affiliate System)
 */
export interface MLASHierarchy {
  level1?: string; // Partner
  level2?: string; // Tenant Admin
  level3?: string; // Affiliate 1
  level4?: string; // Affiliate 2
  level5?: string; // Affiliate 3
}

/**
 * Revenue Split Configuration
 */
export interface SplitConfig {
  platformPercentage: number;
  level1Percentage: number;
  level2Percentage: number;
  level3Percentage: number;
  level4Percentage: number;
  level5Percentage: number;
}

/**
 * Split Result
 */
export interface SplitResult {
  totalAmount: number;
  platformAmount: number;
  splits: Array<{
    accountId: string;
    amount: number;
    level: number;
  }>;
}

/**
 * Payment Request with Split
 */
export interface PaymentRequest {
  subscriptionId: string;
  amount: number;
  currency: string;
  paymentMethodId: string;
  mlasHierarchy: MLASHierarchy;
}

/**
 * Event Bridge Interface
 */
export interface IEventBridge {
  publish(topic: string, payload: any): Promise<void>;
  subscribe(topic: string, handler: (payload: any) => Promise<void>): void;
}

/**
 * Revenue Splitter Interface
 */
export interface IRevenueSplitter {
  calculateSplit(amount: number, hierarchy: MLASHierarchy, config?: SplitConfig): SplitResult;
}

/**
 * Billing Engine Interface
 */
export interface IBillingEngine {
  processPaymentWithSplit(request: PaymentRequest): Promise<{
    transaction: Transaction;
    invoice: Invoice;
    splitResult: SplitResult;
  }>;
  processRenewals(): Promise<void>;
  handleFailedPayment(invoiceId: string): Promise<void>;
}

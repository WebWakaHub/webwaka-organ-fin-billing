/**
 * Billing Engine Implementation
 * WebWaka Organ Layer - Finance Domain
 */

import { ISubscriptionManager, IInvoiceGenerator, SubscriptionStatus } from '@webwaka/tissue-fin-subscription';
import { ITransactionManager, TransactionStatus } from '@webwaka/cell-fin-transaction';
import { IBillingEngine, IRevenueSplitter, IEventBridge, PaymentRequest, SplitResult } from './interfaces';

/**
 * Billing Engine
 * Orchestrates the complete billing lifecycle
 */
export class BillingEngine implements IBillingEngine {
  private subscriptionManager: ISubscriptionManager;
  private invoiceGenerator: IInvoiceGenerator;
  private transactionManager: ITransactionManager;
  private revenueSplitter: IRevenueSplitter;
  private eventBridge: IEventBridge;

  constructor(
    subscriptionManager: ISubscriptionManager,
    invoiceGenerator: IInvoiceGenerator,
    transactionManager: ITransactionManager,
    revenueSplitter: IRevenueSplitter,
    eventBridge: IEventBridge
  ) {
    this.subscriptionManager = subscriptionManager;
    this.invoiceGenerator = invoiceGenerator;
    this.transactionManager = transactionManager;
    this.revenueSplitter = revenueSplitter;
    this.eventBridge = eventBridge;
  }

  /**
   * Process a payment with MLAS revenue split
   */
  async processPaymentWithSplit(request: PaymentRequest) {
    // 1. Get subscription
    const subscription = await this.subscriptionManager.getSubscription(request.subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription ${request.subscriptionId} not found`);
    }

    // 2. Calculate MLAS split
    const splitResult = this.revenueSplitter.calculateSplit(
      request.amount, 
      request.mlasHierarchy
    );

    // 3. Initialize transaction with split data
    // In a real implementation, we would pass the split data to the gateway
    const transaction = await this.transactionManager.initializeTransaction({
      amount: request.amount,
      currency: request.currency,
      customerId: subscription.customerId,
      metadata: {
        subscriptionId: subscription.id,
        splitResult: JSON.stringify(splitResult)
      }
    });

    // 4. Generate invoice
    // Mock plan for now, in reality we'd fetch it from PlanRegistry
    const mockPlan = {
      id: subscription.planId,
      name: 'Plan',
      description: 'Plan',
      amount: request.amount,
      currency: request.currency,
      interval: 'MONTHLY' as any,
      features: []
    };
    
    const invoice = await this.invoiceGenerator.generateInvoice(subscription, mockPlan);

    // 5. Publish event
    await this.eventBridge.publish('billing.payment_initiated', {
      transactionId: transaction.id,
      invoiceId: invoice.id,
      subscriptionId: subscription.id,
      splitResult
    });

    return {
      transaction,
      invoice,
      splitResult
    };
  }

  /**
   * Process automated renewals
   */
  async processRenewals(): Promise<void> {
    // In a real implementation, this would query for subscriptions due for renewal
    // and process them in batches
    await this.eventBridge.publish('billing.renewals_processed', {
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Handle failed payment
   */
  async handleFailedPayment(invoiceId: string): Promise<void> {
    const invoice = await this.invoiceGenerator.getInvoice(invoiceId);
    if (!invoice) {
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    const subscription = await this.subscriptionManager.getSubscription(invoice.subscriptionId);
    if (subscription) {
      // Update subscription status to past due
      // In a real implementation, we would have a specific method for this
      await this.eventBridge.publish('billing.payment_failed', {
        invoiceId,
        subscriptionId: subscription.id,
        customerId: subscription.customerId
      });
    }
  }
}

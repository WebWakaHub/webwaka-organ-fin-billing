/**
 * Unit tests for Billing Organ Implementations
 */

import { RevenueSplitter } from '../splitter';
import { LocalEventBridge } from '../eventbridge';
import { BillingEngine } from '../engine';

describe('RevenueSplitter', () => {
  let splitter: RevenueSplitter;

  beforeEach(() => {
    splitter = new RevenueSplitter();
  });

  it('should calculate correct splits for full hierarchy', () => {
    const amount = 10000; // 10,000 NGN
    const hierarchy = {
      level1: 'partner_1',
      level2: 'tenant_1',
      level3: 'affiliate_1',
      level4: 'affiliate_2',
      level5: 'affiliate_3'
    };

    const result = splitter.calculateSplit(amount, hierarchy);

    expect(result.totalAmount).toBe(10000);
    expect(result.platformAmount).toBe(3000); // 30%
    expect(result.splits).toHaveLength(5);
    
    // Level 1: 20%
    expect(result.splits[0].accountId).toBe('partner_1');
    expect(result.splits[0].amount).toBe(2000);
    
    // Level 5: 5%
    expect(result.splits[4].accountId).toBe('affiliate_3');
    expect(result.splits[4].amount).toBe(500);
  });

  it('should roll up missing levels to platform', () => {
    const amount = 10000;
    const hierarchy = {
      level1: 'partner_1',
      // Missing level 2 (20%)
      level3: 'affiliate_1'
      // Missing level 4 (10%)
      // Missing level 5 (5%)
    };

    const result = splitter.calculateSplit(amount, hierarchy);

    expect(result.totalAmount).toBe(10000);
    // Platform: 30% + 20% (L2) + 10% (L4) + 5% (L5) = 65%
    expect(result.platformAmount).toBe(6500); 
    expect(result.splits).toHaveLength(2);
  });

  it('should throw if config percentages do not total 100', () => {
    const amount = 10000;
    const hierarchy = { level1: 'partner_1' };
    const badConfig = {
      platformPercentage: 50,
      level1Percentage: 50,
      level2Percentage: 10, // Total 110%
      level3Percentage: 0,
      level4Percentage: 0,
      level5Percentage: 0
    };

    expect(() => splitter.calculateSplit(amount, hierarchy, badConfig)).toThrow(/must total 100%/);
  });
});

describe('LocalEventBridge', () => {
  let eventBridge: LocalEventBridge;

  beforeEach(() => {
    eventBridge = new LocalEventBridge();
  });

  it('should publish and subscribe to events', async () => {
    const handler = jest.fn().mockResolvedValue(undefined);
    
    eventBridge.subscribe('test.topic', handler);
    await eventBridge.publish('test.topic', { data: 'test' });

    expect(handler).toHaveBeenCalledWith({ data: 'test' });
  });

  it('should handle multiple subscribers', async () => {
    const handler1 = jest.fn().mockResolvedValue(undefined);
    const handler2 = jest.fn().mockResolvedValue(undefined);
    
    eventBridge.subscribe('test.topic', handler1);
    eventBridge.subscribe('test.topic', handler2);
    
    await eventBridge.publish('test.topic', { data: 'test' });

    expect(handler1).toHaveBeenCalledWith({ data: 'test' });
    expect(handler2).toHaveBeenCalledWith({ data: 'test' });
  });
});

describe('BillingEngine', () => {
  let engine: BillingEngine;
  let mockSubManager: any;
  let mockInvoiceGen: any;
  let mockTxManager: any;
  let mockSplitter: any;
  let mockEventBridge: any;

  beforeEach(() => {
    mockSubManager = {
      getSubscription: jest.fn()
    };
    mockInvoiceGen = {
      generateInvoice: jest.fn(),
      getInvoice: jest.fn()
    };
    mockTxManager = {
      initializeTransaction: jest.fn()
    };
    mockSplitter = {
      calculateSplit: jest.fn()
    };
    mockEventBridge = {
      publish: jest.fn()
    };

    engine = new BillingEngine(
      mockSubManager,
      mockInvoiceGen,
      mockTxManager,
      mockSplitter,
      mockEventBridge
    );
  });

  it('should process payment with split', async () => {
    // Setup mocks
    mockSubManager.getSubscription.mockResolvedValue({
      id: 'sub_123',
      customerId: 'cust_123',
      planId: 'plan_123'
    });

    const mockSplitResult = { totalAmount: 10000, platformAmount: 3000, splits: [] };
    mockSplitter.calculateSplit.mockReturnValue(mockSplitResult);

    const mockTx = { id: 'tx_123', status: 'pending' };
    mockTxManager.initializeTransaction.mockResolvedValue(mockTx);

    const mockInvoice = { id: 'inv_123', status: 'draft' };
    mockInvoiceGen.generateInvoice.mockResolvedValue(mockInvoice);

    // Execute
    const result = await engine.processPaymentWithSplit({
      subscriptionId: 'sub_123',
      amount: 10000,
      currency: 'NGN',
      paymentMethodId: 'pm_123',
      mlasHierarchy: { level1: 'partner_1' }
    });

    // Verify
    expect(result.transaction).toBe(mockTx);
    expect(result.invoice).toBe(mockInvoice);
    expect(result.splitResult).toBe(mockSplitResult);

    expect(mockEventBridge.publish).toHaveBeenCalledWith(
      'billing.payment_initiated',
      expect.objectContaining({
        transactionId: 'tx_123',
        invoiceId: 'inv_123'
      })
    );
  });

  it('should throw if subscription not found', async () => {
    mockSubManager.getSubscription.mockResolvedValue(null);

    await expect(engine.processPaymentWithSplit({
      subscriptionId: 'sub_123',
      amount: 10000,
      currency: 'NGN',
      paymentMethodId: 'pm_123',
      mlasHierarchy: {}
    })).rejects.toThrow(/not found/);
  });
});

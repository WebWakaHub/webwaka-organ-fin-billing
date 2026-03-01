# webwaka-organ-fin-billing

**Layer:** Organ (Complete Domain Engine)
**Domain:** Finance
**Purpose:** Complete billing engine, MLAS revenue split, and EventBridge integration

## Overview

This is the Organ layer for the WebWaka billing system. It builds upon the `tissue-fin-subscription` to provide a complete billing engine. It introduces the 5-level MLAS (Multi-Level Affiliate System) revenue split logic and integrates with the platform's EventBridge for cross-domain communication.

## Architecture

### Core Components

1. **BillingEngine**
   - Orchestrates the entire billing lifecycle
   - Handles automated renewals and dunning processes
   - Interfaces with the Tissue layer for subscriptions and invoices

2. **RevenueSplitter (MLAS)**
   - Implements the 5-level revenue split logic
   - Calculates commissions for Partners, Tenant Admins, and Affiliates
   - Generates split transactions for the gateway

3. **BillingEventBridge**
   - Publishes billing events (e.g., `subscription.created`, `invoice.paid`)
   - Subscribes to platform events (e.g., `user.created`)
   - Ensures decoupled cross-domain communication

## Installation

```bash
npm install @webwaka/organ-fin-billing
```

## Usage

```typescript
import { BillingEngine, RevenueSplitter, BillingEventBridge } from '@webwaka/organ-fin-billing';
import { SubscriptionManager, InvoiceGenerator, PlanRegistry } from '@webwaka/tissue-fin-subscription';
import { TransactionManager, OfflineQueue } from '@webwaka/cell-fin-transaction';
import { PaymentGatewayFactory } from '@webwaka/organelle-fin-gateway';

// Initialize dependencies (Organelle -> Cell -> Tissue)
const gateway = PaymentGatewayFactory.createGateway('paystack', { apiKey: '...' });
const queue = new OfflineQueue();
const transactionManager = new TransactionManager(gateway, queue);
const planRegistry = new PlanRegistry();
const subscriptionManager = new SubscriptionManager(transactionManager, planRegistry);
const invoiceGenerator = new InvoiceGenerator();

// Initialize Organ components
const eventBridge = new BillingEventBridge();
const revenueSplitter = new RevenueSplitter();
const billingEngine = new BillingEngine(
  subscriptionManager,
  invoiceGenerator,
  transactionManager,
  revenueSplitter,
  eventBridge
);

// Process a payment with MLAS split
await billingEngine.processPaymentWithSplit({
  subscriptionId: 'sub_123',
  amount: 10000,
  mlasHierarchy: {
    level1: 'partner_1',
    level2: 'tenant_1',
    level3: 'affiliate_1'
  }
});
```

## Governance Compliance

- ✓ Doctrine 1: Build Once, Use Infinitely (reusable billing engine)
- ✓ Doctrine 4: Offline First (inherits offline capabilities)
- ✓ Biological Dependency Law: Depends ONLY on `tissue-fin-subscription` (and transitively Cell/Organelle)
- ✓ PCAM-01 Compliance: Strict composition model

## Dependencies

- `@webwaka/tissue-fin-subscription` (Strict biological dependency)
- `@webwaka/cell-fin-transaction` (Peer dependency)
- TypeScript 5.3+

## Testing

```bash
npm test
```

Coverage target: 85%+

## Maintainers

- webwakaagent6 (Release Management)

## License

MIT

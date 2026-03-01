/**
 * Revenue Splitter Implementation
 * WebWaka Organ Layer - Finance Domain
 */

import { IRevenueSplitter, MLASHierarchy, SplitConfig, SplitResult } from './interfaces';

/**
 * Default MLAS Split Configuration
 * Platform: 30%
 * Level 1 (Partner): 20%
 * Level 2 (Tenant): 20%
 * Level 3 (Affiliate 1): 15%
 * Level 4 (Affiliate 2): 10%
 * Level 5 (Affiliate 3): 5%
 */
const DEFAULT_SPLIT_CONFIG: SplitConfig = {
  platformPercentage: 30,
  level1Percentage: 20,
  level2Percentage: 20,
  level3Percentage: 15,
  level4Percentage: 10,
  level5Percentage: 5
};

/**
 * Revenue Splitter
 * Implements the 5-level MLAS revenue split logic
 */
export class RevenueSplitter implements IRevenueSplitter {
  /**
   * Calculate revenue split based on MLAS hierarchy
   */
  calculateSplit(amount: number, hierarchy: MLASHierarchy, config: SplitConfig = DEFAULT_SPLIT_CONFIG): SplitResult {
    // Validate config totals 100%
    const totalPercentage = 
      config.platformPercentage + 
      config.level1Percentage + 
      config.level2Percentage + 
      config.level3Percentage + 
      config.level4Percentage + 
      config.level5Percentage;

    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new Error('Split configuration percentages must total 100%');
    }

    const splits: Array<{ accountId: string; amount: number; level: number }> = [];
    let platformAmount = (amount * config.platformPercentage) / 100;

    // Helper to process a level
    const processLevel = (accountId: string | undefined, percentage: number, level: number) => {
      if (accountId) {
        splits.push({
          accountId,
          amount: (amount * percentage) / 100,
          level
        });
      } else {
        // If no account at this level, the percentage rolls up to the platform
        platformAmount += (amount * percentage) / 100;
      }
    };

    processLevel(hierarchy.level1, config.level1Percentage, 1);
    processLevel(hierarchy.level2, config.level2Percentage, 2);
    processLevel(hierarchy.level3, config.level3Percentage, 3);
    processLevel(hierarchy.level4, config.level4Percentage, 4);
    processLevel(hierarchy.level5, config.level5Percentage, 5);

    return {
      totalAmount: amount,
      platformAmount,
      splits
    };
  }
}

import { describe, it, expect } from 'vitest';
import { PlanResponse } from '../src/types';

interface CachedPlanEntry {
  plan: PlanResponse;
  city: string;
  cachedAt: number;
}

const MAX_PLAN_CACHE_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

function isPlanCacheValid(
  rawJson: string | null,
  currentCity: string,
  now: number = Date.now()
): { valid: boolean; plan: PlanResponse | null; reason?: string } {
  if (!rawJson) return { valid: false, plan: null, reason: 'No cache' };

  try {
    const parsed = JSON.parse(rawJson);
    const plan: PlanResponse | null = parsed.plan || (parsed.routine ? parsed : null);
    const cachedCity: string = parsed.city || '';
    const cachedAt: number = parsed.cachedAt || 0;

    if (!plan) return { valid: false, plan: null, reason: 'Corrupt plan' };

    // Never cache or accept rule-based plans
    if (plan.generatedBy === 'rule-based') {
      return { valid: false, plan: null, reason: 'Rule-based plan must not be cached' };
    }

    // Reject plans older than 6 hours
    if (!cachedAt || now - cachedAt > MAX_PLAN_CACHE_AGE_MS) {
      return { valid: false, plan: null, reason: 'Cache expired (>6h)' };
    }

    // Reject plans for different city
    if (cachedCity && currentCity && cachedCity.toLowerCase() !== currentCity.toLowerCase()) {
      return { valid: false, plan: null, reason: 'Different city' };
    }

    return { valid: true, plan };
  } catch {
    return { valid: false, plan: null, reason: 'JSON parse error' };
  }
}

describe('Plan Cache Policy & Validation', () => {
  const mockGeminiPlan: PlanResponse = {
    routine: [{ action: 'Seal windows', why: 'Why', impact: '50%', protects: 'Kids', effort: 'Low', cost: 'Free' }],
    indoorHacks: [],
    swaps: [],
    householdHealthSummary: 'Hazardous air',
    generatedBy: 'gemini',
  };

  const mockRuleBasedPlan: PlanResponse = {
    ...mockGeminiPlan,
    generatedBy: 'rule-based',
  };

  it('rejects cached plans whose generatedBy is rule-based', () => {
    const entry: CachedPlanEntry = {
      plan: mockRuleBasedPlan,
      city: 'Delhi',
      cachedAt: Date.now(),
    };
    const res = isPlanCacheValid(JSON.stringify(entry), 'Delhi');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('Rule-based');
  });

  it('rejects cached plans older than 6 hours', () => {
    const sevenHoursAgo = Date.now() - 7 * 60 * 60 * 1000;
    const entry: CachedPlanEntry = {
      plan: mockGeminiPlan,
      city: 'Delhi',
      cachedAt: sevenHoursAgo,
    };
    const res = isPlanCacheValid(JSON.stringify(entry), 'Delhi');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('expired');
  });

  it('rejects cached plans for a different city', () => {
    const entry: CachedPlanEntry = {
      plan: mockGeminiPlan,
      city: 'Mumbai',
      cachedAt: Date.now(),
    };
    const res = isPlanCacheValid(JSON.stringify(entry), 'Delhi');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('Different city');
  });

  it('accepts valid Gemini plan cached within 6 hours for matching city', () => {
    const oneHourAgo = Date.now() - 1 * 60 * 60 * 1000;
    const entry: CachedPlanEntry = {
      plan: mockGeminiPlan,
      city: 'Delhi',
      cachedAt: oneHourAgo,
    };
    const res = isPlanCacheValid(JSON.stringify(entry), 'Delhi');
    expect(res.valid).toBe(true);
    expect(res.plan?.generatedBy).toBe('gemini');
  });
});

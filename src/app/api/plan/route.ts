import { NextRequest, NextResponse } from 'next/server';
import { PlanApiRequestSchema } from '@/lib/schemas';
import { generateGeminiPlan } from '@/lib/gemini';
import { generateRuleBasedPlan } from '@/lib/fallback-planner';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { PLAN_ROUTE_TIMEOUT_MS, RATE_LIMITS } from '@/lib/constants';
import { apiErrorResponse, ApiErrorResponseBody } from '@/lib/api-result';
import { logger } from '@/lib/logger';
import { PlanResponse } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Generate a personalized, severity-scaled daily smog management plan.
 */
export async function POST(
  req: NextRequest
): Promise<NextResponse<PlanResponse | ApiErrorResponseBody>> {
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(
      `plan-${ip}`,
      RATE_LIMITS.plan.maxRequests,
      RATE_LIMITS.plan.windowMs
    );
    if (!rateLimit.allowed) {
      return apiErrorResponse(
        'RATE_LIMITED',
        'Rate limit exceeded. Please wait a moment.',
        429,
        undefined,
        { 'Retry-After': String(Math.ceil(rateLimit.resetMs / 1000)) }
      );
    }

    const rawBody: unknown = await req.json();
    const parseResult = PlanApiRequestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return apiErrorResponse(
        'VALIDATION_ERROR',
        'Invalid plan request format',
        400,
        parseResult.error.format()
      );
    }

    const { profile, hourly, current } = parseResult.data;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Gemini API timeout after ${PLAN_ROUTE_TIMEOUT_MS}ms`)),
        PLAN_ROUTE_TIMEOUT_MS
      )
    );

    try {
      const plan = await Promise.race([
        generateGeminiPlan(profile, hourly, current),
        timeoutPromise,
      ]);

      return NextResponse.json(plan, { status: 200 });
    } catch (aiError: unknown) {
      logger.error('PlanAPI', 'Gemini failed, executing rule-based fallback', aiError);
      const fallbackPlan = generateRuleBasedPlan(profile, hourly, current);
      return NextResponse.json(fallbackPlan, { status: 200 });
    }
  } catch (error: unknown) {
    logger.error('PlanAPI', 'Unhandled error in /api/plan', error);
    return apiErrorResponse(
      'INTERNAL_ERROR',
      'Internal server error while generating plan',
      500
    );
  }
}

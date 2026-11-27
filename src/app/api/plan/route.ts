import { NextRequest, NextResponse } from 'next/server';
import { PlanApiRequestSchema } from '@/lib/schemas';
import { generateGeminiPlan } from '@/lib/gemini';
import { generateRuleBasedPlan } from '@/lib/fallback-planner';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(`plan-${ip}`, 15, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(rateLimit.resetMs / 1000)) } }
      );
    }

    const rawBody = await req.json();
    const parseResult = PlanApiRequestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid plan request format', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { profile, hourly, current } = parseResult.data;

    // Timeout promise for Gemini generation (25 seconds)
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini API timeout after 25s')), 25000)
    );

    try {
      const plan = await Promise.race([
        generateGeminiPlan(profile, hourly, current),
        timeoutPromise,
      ]);

      return NextResponse.json(plan, { status: 200 });
    } catch (aiError: any) {
      console.error('[Plan API Server Error] Gemini failed:', aiError?.message || aiError);
      console.warn('[Plan API] Executing rule-based clinical fallback...');
      const fallbackPlan = generateRuleBasedPlan(profile, hourly, current);
      return NextResponse.json(fallbackPlan, { status: 200 });
    }
  } catch (error: any) {
    console.error('Unhandled error in /api/plan:', error);
    return NextResponse.json(
      { error: 'Internal server error while generating plan' },
      { status: 500 }
    );
  }
}

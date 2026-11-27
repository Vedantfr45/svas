import { NextRequest, NextResponse } from 'next/server';
import { ChatApiRequestSchema } from '@/lib/schemas';
import { generateGeminiChat } from '@/lib/gemini';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(`chat-${ip}`, 25, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(rateLimit.resetMs / 1000)) } }
      );
    }

    const rawBody = await req.json();
    const parseResult = ChatApiRequestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid chat request format', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { message, history, profile, current } = parseResult.data;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Chat generation timeout after 25s')), 25000)
    );

    try {
      const reply = await Promise.race([
        generateGeminiChat(message, history, profile, current),
        timeoutPromise,
      ]);

      return NextResponse.json({ reply }, { status: 200 });
    } catch (aiError: any) {
      console.error('[Chat API Server Error] Gemini failed:', aiError?.message || aiError);
      return NextResponse.json(
        {
          reply:
            'I experienced a temporary connection delay with the AI service. If smog is severe in your area, please ensure all doors and windows are sealed, use N95 respirators outdoors, avoid all incense or combustion, and consult a physician if any breathing distress occurs.',
        },
        { status: 200 }
      );
    }
  } catch (error: any) {
    console.error('Unhandled error in /api/chat:', error);
    return NextResponse.json(
      { error: 'Internal server error while processing chat' },
      { status: 500 }
    );
  }
}

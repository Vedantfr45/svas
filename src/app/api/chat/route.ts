import { NextRequest, NextResponse } from 'next/server';
import { ChatApiRequestSchema } from '@/lib/schemas';
import { generateGeminiChat } from '@/lib/gemini';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { CHAT_ROUTE_TIMEOUT_MS, RATE_LIMITS } from '@/lib/constants';
import { apiErrorResponse, ApiErrorResponseBody } from '@/lib/api-result';
import { logger } from '@/lib/logger';
import { generateOfflineChatReply } from '@/lib/offline-chat';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Chat API response payload. */
export interface ChatApiSuccessResponse {
  reply: string;
}

/**
 * Handle conversational smog advisory queries with Gemini Flash and offline fallback.
 */
export async function POST(
  req: NextRequest
): Promise<NextResponse<ChatApiSuccessResponse | ApiErrorResponseBody>> {
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(
      `chat-${ip}`,
      RATE_LIMITS.chat.maxRequests,
      RATE_LIMITS.chat.windowMs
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
    const parseResult = ChatApiRequestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return apiErrorResponse(
        'VALIDATION_ERROR',
        'Invalid chat request format',
        400,
        parseResult.error.format()
      );
    }

    const { message, history, profile, current } = parseResult.data;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Chat generation timeout after ${CHAT_ROUTE_TIMEOUT_MS}ms`)),
        CHAT_ROUTE_TIMEOUT_MS
      )
    );

    try {
      const reply = await Promise.race([
        generateGeminiChat(message, history, profile, current),
        timeoutPromise,
      ]);

      return NextResponse.json({ reply }, { status: 200 });
    } catch (aiError: unknown) {
      logger.error('ChatAPI', 'Gemini chat failed, using offline fallback', aiError);
      return NextResponse.json(
        { reply: generateOfflineChatReply(message, profile, current) },
        { status: 200 }
      );
    }
  } catch (error: unknown) {
    logger.error('ChatAPI', 'Unhandled error in /api/chat', error);
    return apiErrorResponse(
      'INTERNAL_ERROR',
      'Internal server error while processing chat',
      500
    );
  }
}

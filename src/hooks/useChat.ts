import { useState, useCallback, useEffect } from 'react';
import { ChatMessage, CurrentAirData, UserProfile } from '@/types';
import { logger } from '@/lib/logger';

/** Quick-start prompts shown above the chat input. */
export const CHAT_QUICK_PROMPTS: readonly string[] = [
  'Can I jog outside today?',
  'When should I open windows?',
  'How to build a DIY box fan?',
  'Best mask for kids?',
];

/** Create the initial assistant greeting message for a given city. */
export function buildWelcomeMessage(city?: string): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    content: `Hello! I'm SVAS. I'm tracking live winter atmospheric conditions in ${city || 'your area'}. Ask me about ventilation windows, safe commute times, family protection, or DIY air filtration.`,
    timestamp: new Date().toISOString(),
  };
}

/** Return value of the `useChat` hook. */
export interface UseChatResult {
  messages: ChatMessage[];
  input: string;
  setInput: (value: string) => void;
  isLoading: boolean;
  sendMessage: (messageText: string) => Promise<void>;
}

/**
 * Manage Ask SVAS conversation state, quick prompt consumption, and `/api/chat`
 * requests with resilient fallback messaging.
 */
export function useChat(
  profile: UserProfile | null,
  currentAir: CurrentAirData | null,
  initialPrompt?: string | null,
  onPromptConsumed?: () => void
): UseChatResult {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(profile?.city),
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(
    async (messageText: string): Promise<void> => {
      const text = messageText.trim();
      if (!text || isLoading) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInput('');
      setIsLoading(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: messages,
            profile,
            current: currentAir,
          }),
        });

        if (!res.ok) {
          throw new Error(`Chat API error: ${res.status}`);
        }

        const data = (await res.json()) as { reply?: string };
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'No response generated.',
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: unknown) {
        logger.error('ChatHook', 'Chat request failed', err);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content:
              'I encountered a temporary connection issue. If smog is severe in your city, seal window gaps with damp towels, keep indoor air cleaners running, and avoid outdoor exertion during early morning inversion peaks.',
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [currentAir, isLoading, messages, profile]
  );

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void sendMessage(initialPrompt);
      onPromptConsumed?.();
    }
  }, [initialPrompt, onPromptConsumed, sendMessage]);

  return { messages, input, setInput, isLoading, sendMessage };
}

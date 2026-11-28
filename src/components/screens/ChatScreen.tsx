'use client';

import React, { useRef, useEffect } from 'react';
import { UserProfile, CurrentAirData } from '@/types';
import { Send, Bot, User } from 'lucide-react';
import { getCpcbAccent } from '@/lib/aqi';
import { SafeMarkdown } from '@/components/ui/SafeMarkdown';
import { CHAT_QUICK_PROMPTS, useChat } from '@/hooks/useChat';

interface ChatScreenProps {
  profile: UserProfile | null;
  currentAir: CurrentAirData | null;
  initialPrompt?: string | null;
  onPromptConsumed?: () => void;
}

/**
 * Interactive Ask SVAS chat screen supporting quick prompts, localized
 * responses, and safe Markdown rendering.
 */
export function ChatScreen({
  profile,
  currentAir,
  initialPrompt,
  onPromptConsumed,
}: ChatScreenProps): React.ReactElement {
  const { messages, input, setInput, isLoading, sendMessage } = useChat(
    profile,
    currentAir,
    initialPrompt,
    onPromptConsumed
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const accent = getCpcbAccent(currentAir?.cpcb_category);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div
      id="demo-ask-chat"
      className="flex flex-col h-[72vh] max-h-[760px] glass-card overflow-hidden animate-fadeIn"
    >
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 rounded-full animate-subtle-pulse shrink-0"
            style={{ backgroundColor: accent.hex, boxShadow: `0 0 8px ${accent.glow}` }}
          />
          <span className="text-sm font-normal text-white">Ask SVAS assistant</span>
        </div>
        <div className="text-xs font-light text-zinc-400">
          Language:{' '}
          <span className="text-zinc-200 uppercase">{profile?.preferredLanguage || 'en'}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={m.id}
              className={`flex gap-3 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div
                className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border border-white/10 ${
                  isUser ? 'bg-white/10 text-white' : 'bg-white/5 text-zinc-300'
                }`}
              >
                {isUser ? (
                  <User className="h-3.5 w-3.5" strokeWidth={1.25} />
                ) : (
                  <Bot className="h-3.5 w-3.5" strokeWidth={1.25} />
                )}
              </div>

              <div
                className={`rounded-[20px] px-4 py-3 text-xs sm:text-sm font-light leading-relaxed glass-surface ${
                  isUser ? 'bg-white/[0.08] text-white' : 'text-zinc-200'
                }`}
              >
                {isUser ? (
                  <div className="whitespace-pre-wrap">{m.content}</div>
                ) : (
                  <SafeMarkdown content={m.content} />
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 max-w-md mr-auto">
            <div className="h-7 w-7 rounded-full bg-white/5 border border-white/10 text-zinc-300 flex items-center justify-center shrink-0">
              <Bot className="h-3.5 w-3.5" strokeWidth={1.25} />
            </div>
            <div className="rounded-[20px] px-4 py-3 bg-white/[0.04] border border-white/10 text-xs font-light text-zinc-400 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.2s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.4s]" />
              <span className="ml-1">Consulting forecast...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="px-4 py-2.5 border-t border-white/10 overflow-x-auto flex gap-2 no-scrollbar">
        {CHAT_QUICK_PROMPTS.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => void sendMessage(p)}
            disabled={isLoading}
            className="shrink-0 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 text-xs font-light text-zinc-300 transition-colors disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 sm:p-4 border-t border-white/10 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder={`Ask about smog mitigation in ${profile?.city || 'your city'}...`}
          aria-label="Ask SVAS chat input"
          className="flex-1 rounded-full bg-white/5 border border-white/10 px-4 py-2.5 text-xs sm:text-sm text-white placeholder-zinc-500 font-light focus:outline-none focus:border-white/25"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label="Send message"
          className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition-colors disabled:opacity-30 shrink-0"
        >
          <Send className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </form>
    </div>
  );
}

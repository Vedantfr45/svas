'use client';

import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, CurrentAirData, ChatMessage } from '@/types';
import { Send, Bot, User } from 'lucide-react';
import { getCpcbAccent } from '@/lib/aqi';
import { SafeMarkdown } from '@/components/ui/SafeMarkdown';

interface ChatScreenProps {
  profile: UserProfile | null;
  currentAir: CurrentAirData | null;
  initialPrompt?: string | null;
  onPromptConsumed?: () => void;
}

export function ChatScreen({ profile, currentAir, initialPrompt, onPromptConsumed }: ChatScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I'm SVAS. I'm tracking live winter atmospheric conditions in ${profile?.city || 'your area'}. Ask me about ventilation windows, safe commute times, family protection, or DIY air filtration.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const accent = getCpcbAccent(currentAir?.cpcb_category);

  const quickPrompts = [
    'Can I jog outside today?',
    'When should I open windows?',
    'How to build a DIY box fan?',
    'Best mask for kids?',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSend(initialPrompt);
      onPromptConsumed?.();
    }
  }, [initialPrompt]);

  const handleSend = async (messageText: string) => {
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

      const data = await res.json();
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'No response generated.',
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error('Chat error:', err);
      const fallbackMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content:
          'I encountered a temporary connection issue. If smog is severe in your city, seal window gaps with damp towels, keep indoor air cleaners running, and avoid outdoor exertion during early morning inversion peaks.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, fallbackMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      id="demo-ask-chat"
      className="flex flex-col h-[72vh] max-h-[760px] glass-card overflow-hidden animate-fadeIn"
    >
      {/* Top Banner */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 rounded-full animate-subtle-pulse shrink-0"
            style={{
              backgroundColor: accent.hex,
              boxShadow: `0 0 8px ${accent.glow}`,
            }}
          />
          <span className="text-sm font-normal text-white">
            Ask SVAS assistant
          </span>
        </div>
        <div className="text-xs font-light text-zinc-400">
          Language: <span className="text-zinc-200 uppercase">{profile?.preferredLanguage || 'en'}</span>
        </div>
      </div>

      {/* Messages Feed */}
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
                {isUser ? <User className="h-3.5 w-3.5" strokeWidth={1.25} /> : <Bot className="h-3.5 w-3.5" strokeWidth={1.25} />}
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

      {/* Quick Prompt Pills */}
      <div className="px-4 py-2.5 border-t border-white/10 overflow-x-auto flex gap-2 no-scrollbar">
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(p)}
            disabled={isLoading}
            className="shrink-0 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 text-xs font-light text-zinc-300 transition-colors disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="p-3 sm:p-4 border-t border-white/10 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about smog mitigation in ${profile?.city || 'your city'}...`}
          disabled={isLoading}
          className="flex-1 rounded-full glass-surface px-5 py-2.5 text-xs sm:text-sm font-light text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/30 transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="rounded-full glass-surface hover:bg-white/[0.09] p-2.5 text-white transition-colors disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 shrink-0"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" strokeWidth={1.25} />
        </button>
      </form>
    </div>
  );
}

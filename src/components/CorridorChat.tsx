import React, { useRef, useState } from 'react';
import { Send, Loader2, ExternalLink } from 'lucide-react';
import type {
  ChatMessage,
  CorridorDossier,
  SupportedLanguage,
} from '../types/corridor.ts';
import { buildServerlessChatReply } from '../lib/clientResearchFallback.ts';
import { getMessages } from '../lib/i18n.ts';

interface CorridorChatProps {
  corridor: CorridorDossier;
  selectedYear: number;
  language: SupportedLanguage;
  messages: ChatMessage[];
  onAppendMessage: (msg: ChatMessage) => void;
}

export const CorridorChat: React.FC<CorridorChatProps> = ({
  corridor,
  selectedYear,
  language,
  messages,
  onAppendMessage,
}) => {
  const msg = getMessages(language).chat;
  const [input, setInput] = useState('');
  const [fastMode, setFastMode] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const suggestedPrompts = [
    msg.suggested1(corridor.targetHub, selectedYear),
    msg.suggested2,
    msg.suggested3,
  ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    onAppendMessage(userMsg);
    setInput('');
    setError(null);
    setSending(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, 50);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          corridor,
          selectedYear,
          fastMode,
          language,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (
        res.status === 404 ||
        res.status === 405 ||
        res.status === 501 ||
        !contentType.includes('application/json')
      ) {
        const reply = buildServerlessChatReply({
          question: trimmed,
          corridor,
          selectedYear,
          language,
        });
        onAppendMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
          modelUsed: 'Serverless Spatial Grounding',
          citations: corridor.citations
            .slice(0, 3)
            .map((c) => ({ title: c.title, url: c.url })),
          timestamp: new Date().toISOString(),
        });
        return;
      }
      const data = (await res.json()) as {
        reply?: string;
        modelUsed?: string;
        citations?: { title: string; url: string }[];
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to reach Corridor Analyst.');
      }
      onAppendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'No response received.',
        modelUsed: data.modelUsed,
        citations: data.citations,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof TypeError) {
        const reply = buildServerlessChatReply({
          question: trimmed,
          corridor,
          selectedYear,
          language,
        });
        onAppendMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
          modelUsed: 'Serverless Spatial Grounding',
          citations: corridor.citations
            .slice(0, 3)
            .map((c) => ({ title: c.title, url: c.url })),
          timestamp: new Date().toISOString(),
        });
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to send chat message.'
        );
      }
    } finally {
      setSending(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }, 60);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Mode selector bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600">
          {msg.modeLabel}
        </span>
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setFastMode(false)}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
              !fastMode
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {msg.modeDeep}
          </button>
          <button
            type="button"
            onClick={() => setFastMode(true)}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
              fastMode
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {msg.modeFast}
          </button>
        </div>
      </div>

      {/* Scrollable multi-turn thread */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
        aria-label="Corridor analyst chat history"
      >
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              {msg.introPrefix}{' '}
              <strong className="font-semibold text-slate-900">
                {corridor.title}
              </strong>{' '}
              ({msg.introMiddle} {selectedYear})
            </p>
            <div className="space-y-1.5">
              {suggestedPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-900 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-800'
              }`}
            >
              {m.content}
            </div>
            {m.role === 'assistant' && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                {m.modelUsed && (
                  <span className="font-mono">{m.modelUsed}</span>
                )}
                {m.citations?.slice(0, 2).map((c) => (
                  <a
                    key={c.url}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                  >
                    <span>{c.title.slice(0, 24)}</span>
                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>{fastMode ? msg.thinkingFast : msg.thinkingDeep}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"
          >
            {error}
          </div>
        )}
      </div>

      {/* Chat Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
      >
        <label htmlFor="corridor-chat-input" className="sr-only">
          {msg.inputPlaceholder}
        </label>
        <input
          id="corridor-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={msg.inputPlaceholder}
          className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label={msg.sendAria}
          className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};

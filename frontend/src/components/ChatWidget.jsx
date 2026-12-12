import React, { useState, useRef, useEffect } from 'react';
import { chatService } from '../services/api';
import { Button } from './ui/Button';
import { MessageSquare, X, Send, Trash2, Sparkles } from 'lucide-react';

const STARTER_PROMPTS = [
  'How does WorkMark grade code submissions?',
  'What are the 7 rubric dimensions?',
  'How do employers verify a certificate?',
];

function cleanAssistantArtifacts(text) {
  return String(text || '')
    .replace(/\$\\rightarrow\$|\\rightarrow|\$\\to\$|\\to\b/g, '→')
    .replace(/^(\s*#{1,4}\s*)\*\*(.+?)\*\*\s*$/gm, '$1$2');
}

function renderInlineMarkdown(text) {
  const tokens = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-surface border border-border/80 font-mono text-[11px] text-foreground break-all"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedAssistantMessage = ({ text }) => {
  const lines = cleanAssistantArtifacts(text).split(/\r?\n/);
  const blocks = [];
  let listBuffer = null;

  const flushList = () => {
    if (!listBuffer) return;
    blocks.push(listBuffer);
    listBuffer = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList();
      blocks.push({ type: 'heading', text: headingMatch[1].replace(/\*\*/g, '') });
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s*(.+)$/);
    if (bulletMatch) {
      if (!listBuffer || listBuffer.type !== 'ul') {
        flushList();
        listBuffer = { type: 'ul', items: [] };
      }
      listBuffer.items.push(bulletMatch[1]);
      continue;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      if (!listBuffer || listBuffer.type !== 'ol') {
        flushList();
        listBuffer = { type: 'ol', items: [] };
      }
      listBuffer.items.push(orderedMatch[1]);
      continue;
    }

    flushList();
    blocks.push({ type: 'p', text: line });
  }
  flushList();

  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed text-foreground/90">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              className="font-display font-bold text-[13px] text-foreground pt-1 first:pt-0"
            >
              {block.text}
            </h4>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-1.5 pl-4 list-disc marker:text-accent-text">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="pl-0.5">
                  {renderInlineMarkdown(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx} className="space-y-1.5 pl-4 list-decimal marker:font-mono marker:text-xs marker:text-accent-text">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="pl-0.5">
                  {renderInlineMarkdown(item)}
                </li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(block.text)}</p>;
      })}
    </div>
  );
};

const ChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Ask anything about WorkMark challenges, GitHub/file submissions, our 7-dimension grading rubric, or verification certificates.',
    },
  ]);
  const [error, setError] = useState('');
  const listEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [open, messages]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendQuery = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;

    setError('');
    const historyToSend = messages.slice(1); // Skip static greeting
    const updatedMessages = [...messages, { role: 'user', text: query }];
    setMessages(updatedMessages);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await chatService.sendMessage(query, historyToSend);
      setMessages((prev) => [...prev, { role: 'model', text: res.reply }]);
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to reach WorkMark Assistant right now.';
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setError('');
    setMessages([
      {
        role: 'model',
        text: 'Ask anything about WorkMark challenges, GitHub/file submissions, our 7-dimension grading rubric, or verification certificates.',
      },
    ]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="WorkMark AI Assistant"
          className="w-[calc(100vw-2.5rem)] sm:w-[420px] rounded-xl bg-surface border border-border shadow-elevated flex flex-col overflow-hidden max-h-[75vh]"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-surface-secondary border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold font-display text-foreground truncate">
                  WorkMark Assistant
                </h2>
                <p className="text-[11px] font-mono text-muted-foreground">Powered by Gemini</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                aria-label="Clear conversation"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 overscroll-contain">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 ${
                    m.role === 'user'
                      ? 'bg-accent text-accent-foreground text-[13px] leading-relaxed whitespace-pre-wrap'
                      : 'bg-surface-secondary border border-border text-foreground'
                  }`}
                >
                  {m.role === 'user' ? (
                    m.text
                  ) : (
                    <FormattedAssistantMessage text={m.text} />
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendQuery(prompt)}
                    className="text-left text-xs px-2.5 py-1.5 rounded-md bg-surface border border-border text-accent-text hover:bg-accent-muted transition-colors duration-150 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-start" aria-live="polite">
                <div className="rounded-lg px-3.5 py-2 bg-surface-secondary border border-border text-xs font-mono text-muted-foreground">
                  Thinking…
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-[#B42318]/10 border border-[#B42318]/30 text-xs text-[#B42318] dark:text-[#F87171]"
              >
                {error}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery();
            }}
            className="p-3 border-t border-border bg-surface flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question…"
              aria-label="Ask WorkMark Assistant"
              maxLength={2000}
              className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              icon={<Send className="w-4 h-4" />}
            />
          </form>
        </div>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setOpen(true)}
          aria-label="Open WorkMark Assistant"
          className="shadow-elevated"
          icon={<MessageSquare className="w-4 h-4" />}
        >
          Ask AI
        </Button>
      )}
    </div>
  );
};

export default ChatWidget;


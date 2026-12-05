import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookmarkCheck,
  Check,
  Copy,
  RefreshCw,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type {
  ChatMessage,
  ConversationSession,
  LeadQualification,
  LeadStage,
  ObjectionHandler,
  ProductTier,
  SalesBotConfig,
} from '../types/sales';
import { ADVISOR_AVATAR_URL, STARTER_PROMPTS } from '../data/defaults';

interface LiveChatViewProps {
  session: ConversationSession;
  config: SalesBotConfig;
  catalog: ProductTier[];
  objections: ObjectionHandler[];
  onUpdateSession: (updated: ConversationSession) => void;
  onSaveLead: (qualification: LeadQualification, transcript: ChatMessage[]) => void;
}

function getStageDisplay(stage: LeadStage): { colorClass: string; label: string } {
  switch (stage) {
    case 'Demo Ready':
      return { colorClass: 'text-emerald-700', label: 'Demo Ready' };
    case 'Qualified':
      return { colorClass: 'text-blue-700', label: 'Qualified' };
    case 'Discovery':
      return { colorClass: 'text-amber-700', label: 'Discovery' };
    default:
      return { colorClass: 'text-slate-600', label: 'Unqualified' };
  }
}

function formatMessageBlocks(content: string): React.ReactNode {
  const lines = content.split('\n');
  return lines.map((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={index} className="h-2" />;
    }
    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
    const displayLine = isBullet ? trimmed.slice(2) : line;

    // Render **bold** spans safely via React nodes
    const parts = displayLine.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={pIdx} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
    });

    if (isBullet) {
      return (
        <div key={index} className="flex items-start gap-2 pl-1">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
          <span>{renderedParts}</span>
        </div>
      );
    }
    return <p key={index}>{renderedParts}</p>;
  });
}

export function LiveChatView({
  session,
  config,
  catalog,
  objections,
  onUpdateSession,
  onSaveLead,
}: LiveChatViewProps) {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isQualifying, setIsQualifying] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [qualifyError, setQualifyError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [leadSavedNotice, setLeadSavedNotice] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.messages, isStreaming]);

  const userMessageCount = session.messages.filter((m) => m.role === 'user').length;

  async function runQualification(messagesToAnalyze: ChatMessage[]) {
    setIsQualifying(true);
    setQualifyError(null);
    try {
      const response = await fetch('/api/qualify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messagesToAnalyze,
          catalog,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to qualify conversation.');
      }
      onUpdateSession({
        ...sessionRef.current,
        messages: messagesToAnalyze,
        qualification: data as LeadQualification,
      });
    } catch (err) {
      setQualifyError(err instanceof Error ? err.message : 'Unable to analyze lead.');
    } finally {
      setIsQualifying(false);
    }
  }

  async function sendMessage(rawText?: string) {
    const content = (rawText ?? input).trim();
    if (!content || isStreaming) return;

    setChatError(null);
    setLeadSavedNotice(false);
    if (!rawText) setInput('');

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: nowTime,
    };

    const assistantMsgId = `msg-assistant-${Date.now() + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: nowTime,
    };

    const updatedTitle =
      session.messages.filter((m) => m.role === 'user').length === 0
        ? content.slice(0, 38) + (content.length > 38 ? '…' : '')
        : session.title;

    const messagesWithUser = [...session.messages, userMsg];
    const messagesWithPlaceholder = [...messagesWithUser, assistantPlaceholder];

    onUpdateSession({
      ...session,
      title: updatedTitle,
      messages: messagesWithPlaceholder,
    });

    setIsStreaming(true);
    let accumulated = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messagesWithUser,
          config,
          catalog,
          objections,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `Request failed with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventChunk of events) {
          const line = eventChunk
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          const dataStr = line.slice(6).trim();
          if (dataStr === '[DONE]') continue;

          const parsed = JSON.parse(dataStr) as { text?: string; error?: string };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.text) {
            accumulated += parsed.text;
            const currentMessages = messagesWithPlaceholder.map((m) =>
              m.id === assistantMsgId ? { ...m, content: accumulated } : m,
            );
            onUpdateSession({
              ...sessionRef.current,
              title: updatedTitle,
              messages: currentMessages,
            });
          }
        }
      }

      const finalMessages = messagesWithPlaceholder.map((m) =>
        m.id === assistantMsgId ? { ...m, content: accumulated } : m,
      );
      setIsStreaming(false);

      if (accumulated.trim().length > 0) {
        void runQualification(finalMessages);
      }
    } catch (err) {
      setIsStreaming(false);
      setChatError(err instanceof Error ? err.message : 'Unable to reach Gemini sales advisor.');
      // Remove empty assistant placeholder on failure
      onUpdateSession({
        ...sessionRef.current,
        title: updatedTitle,
        messages: messagesWithUser,
      });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  function handleCopyFollowUp() {
    if (!session.qualification?.followUpEmailDraft) return;
    navigator.clipboard.writeText(session.qualification.followUpEmailDraft);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  }

  function handleSaveToLeads() {
    if (!session.qualification) return;
    onSaveLead(session.qualification, session.messages);
    setLeadSavedNotice(true);
    setTimeout(() => setLeadSavedNotice(false), 2500);
  }

  const qualification = session.qualification;
  const stageMeta = qualification ? getStageDisplay(qualification.stage) : null;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left/Center Conversational Sales Chatbot */}
      <section
        aria-label="Sales Advisor Conversation"
        className="flex min-h-0 flex-1 flex-col bg-slate-50"
      >
        {/* Advisor Strip */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {!avatarFailed ? (
              <img
                src={ADVISOR_AVATAR_URL}
                alt={config.agentName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-slate-200"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-semibold text-white">
                {config.agentName
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {config.agentName}
              </p>
              <p className="truncate text-xs text-slate-500">
                {config.agentTitle} <span aria-hidden="true">·</span> {config.companyName}{' '}
                <span aria-hidden="true">·</span> {config.tone}
              </p>
            </div>
          </div>
          <a
            href={config.bookingUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Booking Link
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
          </a>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {session.messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {isUser ? 'Prospect' : config.agentName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{message.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-[15px] leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {message.content ? (
                      <div className="space-y-1.5">
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{message.content}</p>
                        ) : (
                          formatMessageBlocks(message.content)
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-sm text-slate-400">
                        Drafting response…
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {userMessageCount === 0 && !isStreaming && (
              <div className="mt-2 border-t border-slate-200 pt-5">
                <p className="mb-3 text-xs font-medium text-slate-500">
                  Try a prospect scenario
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{chatError}</span>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-slate-200 bg-white px-6 py-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="mx-auto flex max-w-3xl items-end gap-3"
          >
            <label htmlFor="sales-chat-input" className="sr-only">
              Message as a prospect
            </label>
            <textarea
              id="sales-chat-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a prospect question about pricing, integrations, or security…"
              className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isStreaming}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              {isStreaming ? 'Sending' : 'Send'}
            </button>
          </form>
        </div>
      </section>

      {/* Right Pane: Real-Time Lead Qualification */}
      <aside
        aria-label="Live Lead Intelligence"
        className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:w-[370px] lg:border-t-0 lg:border-l"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">Lead Qualification</h2>
          </div>
          <button
            type="button"
            disabled={userMessageCount === 0 || isQualifying || isStreaming}
            onClick={() => void runQualification(session.messages)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isQualifying ? 'animate-spin' : ''}`} />
            {isQualifying ? 'Analyzing' : 'Re-analyze'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {qualifyError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{qualifyError}</span>
            </div>
          )}

          {isQualifying && !qualification ? (
            <div className="space-y-4">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-100" />
              <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ) : !qualification ? (
            <div className="py-10 text-center">
              <Sparkles className="mx-auto mb-3 h-6 w-6 text-slate-400" />
              <p className="text-sm font-medium text-slate-900">
                Waiting for prospect conversation
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Send a message as a prospect to automatically extract BANT signals,
                recommended tier, estimated ACV, and a tailored follow-up draft.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs text-slate-500">Qualification Stage</p>
                  <p className={`mt-0.5 text-sm font-semibold ${stageMeta?.colorClass}`}>
                    {stageMeta?.label}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Estimated ACV</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {qualification.estimatedAcv > 0
                      ? `$${qualification.estimatedAcv.toLocaleString()}/yr`
                      : 'Pending'}
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5">
                  <dt className="text-xs text-slate-500">Prospect & Company</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {qualification.contactName} <span aria-hidden="true">·</span>{' '}
                    {qualification.company}
                  </dd>
                  <dd className="mt-0.5 font-mono text-xs text-slate-500">
                    {qualification.email}
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs text-slate-500">Recommended Tier</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {qualification.recommendedPlan}
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs text-slate-500">Identified Need</dt>
                  <dd className="mt-0.5 text-slate-700 leading-relaxed">
                    {qualification.painPoint}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-3 py-2.5">
                  <div>
                    <dt className="text-xs text-slate-500">Budget Signal</dt>
                    <dd className="mt-0.5 text-xs font-medium text-slate-800">
                      {qualification.budgetSignal}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Timeline</dt>
                    <dd className="mt-0.5 text-xs font-medium text-slate-800">
                      {qualification.timeline}
                    </dd>
                  </div>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs text-slate-500">Next Best Action</dt>
                  <dd className="mt-0.5 text-slate-800 leading-relaxed">
                    {qualification.nextBestAction}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-slate-200 pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Follow-Up Email Draft
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyFollowUp}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Draft
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                  {qualification.followUpEmailDraft}
                </pre>
              </div>
            </div>
          )}
        </div>

        {qualification && (
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={handleSaveToLeads}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <BookmarkCheck className="h-4 w-4" />
              {leadSavedNotice ? 'Saved to Leads Pipeline' : 'Save to Leads Pipeline'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

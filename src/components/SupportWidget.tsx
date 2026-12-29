import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mail, Send, X } from 'lucide-react';
import { IconSupportConcierge } from './BrandIcons';
import { TurnstileWidget } from './TurnstileWidget';
import { useI18n } from '../context/I18nContext';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

export function SupportWidget() {
  const { locale, isRtl, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'chat' | 'handoff'>('chat');
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Handoff form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [handoffBusy, setHandoffBusy] = useState(false);
  const [handoffResult, setHandoffResult] = useState<{ sent: boolean; message: string } | null>(null);
  const [turnstileActive, setTurnstileActive] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && mode === 'chat') {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, open, mode, loading]);

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          locale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data.error || t('supportError'),
            isError: true,
          },
        ]);
        return;
      }

      const replyText = data.reply;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: t('supportError'),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const openHandoff = () => {
    setHandoffResult(null);
    if (!note.trim()) {
      const lastUser = [...messages].reverse().find((m) => m.role === 'user');
      if (lastUser) setNote(lastUser.text);
    }
    setMode('handoff');
  };

  const submitHandoff = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !note.trim() || handoffBusy) return;
    if (turnstileActive && !turnstileToken) {
      setHandoffResult({
        sent: false,
        message: 'Please complete the human verification check before sending.',
      });
      return;
    }
    setHandoffBusy(true);
    setHandoffResult(null);

    try {
      const transcript = messages
        .filter((m) => !m.isError)
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/support/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          question: note.trim(),
          locale,
          transcript,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        sent?: boolean;
        message?: string;
        error?: string;
      };
      setHandoffResult({
        sent: Boolean(data.sent),
        message: data.message || data.error || t('supportHandoffDone'),
      });
      if (data.sent) {
        setName('');
        setEmail('');
        setNote('');
      }
    } catch {
      setHandoffResult({
        sent: false,
        message: t('supportError'),
      });
    } finally {
      setHandoffBusy(false);
      setTurnstileReset((n) => n + 1);
    }
  };

  const posClass = isRtl ? 'left-4 sm:left-6' : 'right-4 sm:right-6';

  return (
    <div className={`fixed bottom-4 sm:bottom-6 ${posClass} z-50 flex flex-col items-end`}>
      {open && (
        <section
          aria-label={t('supportTitle')}
          className="mb-3 flex h-[30rem] max-h-[75vh] w-[calc(100vw-2rem)] max-w-[360px] flex-col border border-[#D2AD5C]/40 bg-[#2C231F] text-[#F3EDE2] shadow-2xl animate-page-settle"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#D2AD5C]/20 px-4 py-3.5 bg-[#241C19]">
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-medium text-[#D2AD5C] leading-tight">
                {mode === 'chat' ? t('supportTitle') : t('supportHandoffTitle')}
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-[#C9BFAF]">
                {t('supportSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="press-effect inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#D2AD5C]/25 text-[#C9BFAF] hover:border-[#D2AD5C] hover:text-[#F3EDE2] cursor-pointer"
              aria-label="Close support"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          {mode === 'chat' ? (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 text-sm leading-relaxed">
                <div className="border border-[#D2AD5C]/20 bg-[#3F342F]/70 px-3.5 py-2.5 text-[#F3EDE2]">
                  {t('supportWelcome')}
                </div>

                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`px-3.5 py-2.5 whitespace-pre-wrap break-words ${
                      m.role === 'user'
                        ? 'ms-8 border border-[#D2AD5C]/45 bg-[#3F342F] text-[#F3EDE2]'
                        : m.isError
                          ? 'me-6 border border-[#B85A4A]/50 bg-[#3B2622] text-[#F3EDE2]'
                          : 'me-6 border border-[#D2AD5C]/15 bg-[#241C19] text-[#E6DDD0]'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}

                {loading && (
                  <div className="me-6 border border-[#D2AD5C]/15 bg-[#241C19] px-3.5 py-2.5 text-xs text-[#C9BFAF]">
                    {t('supportThinking')}
                  </div>
                )}
                <div ref={listEndRef} />
              </div>

              {/* Handoff trigger */}
              <div className="border-t border-[#D2AD5C]/15 px-4 py-2 bg-[#241C19]">
                <button
                  type="button"
                  onClick={openHandoff}
                  className="press-effect inline-flex w-full items-center justify-center gap-2 py-1.5 text-xs font-medium text-[#D2AD5C] hover:text-[#DFBF75] cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                  <span>{t('supportHandoffBtn')}</span>
                </button>
              </div>

              {/* Composer */}
              <form
                onSubmit={sendMessage}
                className="flex items-center gap-2 border-t border-[#D2AD5C]/20 p-3 bg-[#2C231F]"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={1000}
                  placeholder={t('supportPlaceholder')}
                  className="min-w-0 flex-1 border border-[#D2AD5C]/30 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/60 focus:border-[#D2AD5C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="press-effect inline-flex h-[38px] shrink-0 items-center gap-1.5 bg-[#D2AD5C] px-3.5 text-xs font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-50 cursor-pointer"
                  aria-label={t('supportSend')}
                >
                  <Send className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">{t('supportSend')}</span>
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={submitHandoff} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
              <div className="space-y-1">
                <label className="text-xs text-[#C9BFAF]" htmlFor="sa-handoff-name">
                  {t('supportHandoffName')}
                </label>
                <input
                  id="sa-handoff-name"
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#D2AD5C]/30 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#C9BFAF]" htmlFor="sa-handoff-email">
                  {t('supportHandoffEmail')}
                </label>
                <input
                  id="sa-handoff-email"
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#D2AD5C]/30 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
                />
              </div>

              <div className="space-y-1 flex-1 flex flex-col">
                <label className="text-xs text-[#C9BFAF]" htmlFor="sa-handoff-note">
                  {t('supportHandoffNote')}
                </label>
                <textarea
                  id="sa-handoff-note"
                  required
                  maxLength={2000}
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full flex-1 border border-[#D2AD5C]/30 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none resize-none"
                />
              </div>

              {handoffResult && (
                <div
                  className={`border px-3 py-2 text-xs leading-relaxed ${
                    handoffResult.sent
                      ? 'border-[#D2AD5C]/50 bg-[#3F342F] text-[#F3EDE2]'
                      : 'border-[#D2AD5C]/30 bg-[#241C19] text-[#E3DACB]'
                  }`}
                >
                  {handoffResult.message}
                </div>
              )}

              <TurnstileWidget
                onToken={setTurnstileToken}
                onActiveChange={setTurnstileActive}
                resetSignal={turnstileReset}
                size="compact"
              />

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={handoffBusy}
                  className="press-effect flex-1 min-h-[40px] bg-[#D2AD5C] px-4 py-2 text-xs font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-50 cursor-pointer"
                >
                  {t('supportHandoffSubmit')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('chat')}
                  className="press-effect min-h-[40px] border border-[#D2AD5C]/35 px-3 py-2 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
                >
                  {t('supportHandoffCancel')}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="press-effect inline-flex min-h-[48px] items-center gap-2.5 border border-[#D2AD5C]/65 bg-[#2C231F] px-4.5 py-2.5 text-sm font-medium text-[#F3EDE2] shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:border-[#D2AD5C] hover:bg-[#3F342F] cursor-pointer"
        aria-expanded={open}
        aria-label={t('supportButtonLabel')}
      >
        {open ? (
          <X className="h-[18px] w-[18px] text-[#D2AD5C]" strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <IconSupportConcierge className="h-5 w-5 text-[#D2AD5C]" />
        )}
        <span>{t('supportButtonLabel')}</span>
      </button>
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "./api";

/* Floating AI Tutor chatbot. Chat history lives only in component state
   (this browser session) — nothing is saved on the server except a daily
   question count for the rate limit. */

interface Msg { role: "user" | "assistant"; text: string }

const SUGGESTIONS = [
  "What is SIEM?",
  "Explain Event ID 4625 simply",
  "How to stop brute force?",
  "What is MITRE ATT&CK?",
  "TCP vs UDP?",
  "Give me one interview question",
];

export function AiTutor(props: {
  token: string | null;
  userName?: string;
  onLogin?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"ai" | "offline" | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  useEffect(() => {
    if (open && props.token) inputRef.current?.focus();
  }, [open, props.token]);

  const ask = async (raw: string) => {
    const question = raw.trim();
    if (!question || busy || !props.token) return;
    const history = messages.slice(-8);
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setBusy(true);
    try {
      const res = await api.askTutor({ token: props.token, question, history });
      setMode(res.mode);
      setRemaining(res.remainingToday);
      setMessages((m) => [...m, { role: "assistant", text: res.answer }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong. Try again.";
      setMessages((m) => [...m, { role: "assistant", text: `⚠️ ${msg}` }]);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close AI Tutor chat" : "Open AI Tutor chat — ask SOC doubts in simple English"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-[60] flex min-h-14 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 font-bold text-[var(--on-accent)] shadow-[0_0_18px_rgba(34,211,238,0.35)] ring-1 ring-black/10 transition-transform hover:scale-105"
      >
        <span aria-hidden="true" className="text-2xl leading-none">{open ? "✕" : "🤖"}</span>
        <span className="hidden min-[430px]:inline">{open ? "Close" : "AI Tutor"}</span>
      </button>

      {open && (
        <section
          aria-label="AI Tutor chat"
          className="fixed right-4 bottom-24 z-[60] flex h-[min(34rem,calc(100dvh-8.5rem))] w-[min(24.5rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl bg-[var(--surface)] text-[var(--text)] shadow-2xl ring-1 ring-[var(--border)]"
        >
          <header className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-xl">🤖</span>
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-bold">AI Tutor</p>
              <p className="text-xs text-[var(--dim)]">SOC doubts, very simple English</p>
            </div>
            {mode && (
              <span
                aria-label={mode === "ai" ? "Answer mode: live AI" : "Answer mode: offline tutor"}
                className="shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--dim)] ring-1 ring-[var(--border)]"
              >
                {mode === "ai" ? "✨ AI live" : "📚 Offline tutor"}
              </span>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                aria-label="Clear chat"
                onClick={() => { setMessages([]); setMode(null); }}
                className="shrink-0 rounded-full px-2.5 py-1.5 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Close AI Tutor"
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base ring-1 ring-[var(--border)]"
            >
              ✕
            </button>
          </header>

          {!props.token ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span aria-hidden="true" className="text-5xl">🤖</span>
              <p className="font-bold">Login to ask the AI Tutor</p>
              <p className="text-sm leading-relaxed text-[var(--dim)]">
                The tutor answers your SOC doubts in simple English. Login with your free
                account first, so your questions stay yours.
              </p>
              <button
                type="button"
                aria-label="Login to use AI Tutor"
                onClick={() => { setOpen(false); props.onLogin?.(); }}
                className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]"
              >
                Login — ask a doubt ▶
              </button>
            </div>
          ) : (
            <>
              <div ref={scrollRef} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-[var(--surface-2)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                  {`Hello${props.userName ? ` ${props.userName.split(" ")[0]}` : ""}! 👋 Ask me any SOC doubt. I explain in very simple English, with examples.`}
                </div>
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={
                      m.role === "user"
                        ? "ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-[var(--accent)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-[var(--on-accent)]"
                        : "max-w-[88%] rounded-2xl rounded-bl-md bg-[var(--surface-2)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                    }
                  >
                    {m.text}
                  </div>
                ))}
                {busy && (
                  <div aria-label="AI Tutor is typing" className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-[var(--surface-2)] px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--dim)]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--dim)] [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--dim)] [animation-delay:300ms]" />
                  </div>
                )}
                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-label={`Ask: ${s}`}
                        disabled={busy}
                        onClick={() => void ask(s)}
                        className="rounded-full px-3 py-2 text-[13px] font-semibold ring-1 ring-[var(--border)] hover:ring-2 hover:ring-[var(--accent)] disabled:opacity-50"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={onSubmit} className="border-t border-[var(--border)] px-3 py-3 pb-safe">
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={500}
                    placeholder="Ask your doubt… e.g. What is DNS?"
                    aria-label="Type your question for the AI Tutor"
                    className="min-h-12 min-w-0 flex-1 rounded-full bg-[var(--surface-2)] px-4 text-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    aria-label="Send question"
                    disabled={busy || input.trim().length < 2}
                    className="min-h-12 shrink-0 rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--on-accent)] disabled:opacity-50"
                  >
                    {busy ? "…" : "Send"}
                  </button>
                </div>
                <p className="mt-2 px-1 text-[11px] text-[var(--dim)]">
                  {remaining != null
                    ? `${remaining} tutor questions left today. Chat is not saved.`
                    : "30 tutor questions per day. Chat is not saved."}
                </p>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}

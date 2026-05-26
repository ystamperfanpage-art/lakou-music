import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { lakouAIChat } from "@/lib/lakou-ai.functions";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Who is trending this week?",
  "Find me Kompa artists in Miami",
  "Recommend new Haitian artists",
  "Who should I follow?",
];

export function LakouAIChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hey 👋 I'm Lakou AI. Ask me about trending Haitian artists, genres, or who to follow." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chat = useServerFn(lakouAIChat);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await chat({ data: { messages: next.slice(-10) } });
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", content: e?.message || "Something went wrong. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Lakou AI chat"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-gold to-amber-500 px-5 py-3 text-sm font-bold text-gold-foreground shadow-[0_8px_30px_-6px_rgba(200,151,42,0.7)] hover:scale-105 transition"
        >
          <Sparkles className="h-4 w-4" /> Ask Lakou AI
        </button>
      )}

      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-[min(380px,calc(100vw-2rem))] h-[min(560px,calc(100vh-3rem))] flex flex-col rounded-2xl border border-gold/30 bg-card shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-gold/10 to-transparent">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-gold-foreground" />
              </div>
              <div>
                <div className="font-display text-sm font-bold">Lakou AI</div>
                <div className="text-[10px] text-muted-foreground">Your Haitian music guide</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close" className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-gold text-gold-foreground"
                      : "bg-background/60 border border-border text-foreground"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-background/60 border border-border px-3.5 py-2 text-sm text-muted-foreground">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-gold animate-bounce [animation-delay:0.15s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-gold animate-bounce [animation-delay:0.3s]" />
                  </span>
                </div>
              </div>
            )}
            {messages.length <= 1 && (
              <div className="pt-2 space-y-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="block w-full text-left text-xs rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 hover:bg-gold/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-border p-2 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              maxLength={500}
              disabled={loading}
              className="flex-1 rounded-full bg-background/60 border border-border px-3 py-2 text-sm focus:outline-none focus:border-gold/50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-full bg-gold p-2 text-gold-foreground disabled:opacity-40"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

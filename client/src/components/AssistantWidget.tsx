import { useState, useRef, useEffect } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

import { useText, useError } from "./ui";
import { useLocation } from "react-router-dom";
import { assistantService } from "../services/assistant";

function formatMessage(text: string) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} style={{ height: 6 }} />;

    const isBullet = /^[-*•]\s+/.test(trimmed);
    const content = isBullet ? trimmed.replace(/^[-*•]\s+/, "") : trimmed;

    const parts = content.split(/(\*\*.*?\*\*)/g).map((part, j) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      return <span key={j}>{part}</span>;
    });

    if (isBullet) {
      return (
        <div key={i} style={{ display: "flex", gap: 6, paddingLeft: 4 }}>
          <span>•</span>
          <span>{parts}</span>
        </div>
      );
    }

    return (
      <p key={i} style={{ margin: 0 }}>
        {parts}
      </p>
    );
  });
}

export function AssistantWidget() {
  const { tr } = useText();
  const { pathname } = useLocation();
  const workspace = pathname.startsWith("/app/") || pathname === "/app";
  return (
    <Chat
      key={String(workspace) + String(tr)}
      workspace={workspace}
      lang={tr ? "tr" : "en"}
    />
  );
}
function Chat({ lang, workspace }: { lang: "en" | "tr"; workspace: boolean }) {
  const error = useError();
  const [includeAccount, share] = useState(false);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        lang === "tr"
          ? "Merhaba! Ben Finora asistanıyım. Bütçen, harcamaların veya yatırım simülasyonu hakkında bana soru sorabilirsin."
          : "Hi! I'm the Finora assistant. Ask me anything about your budget, expenses, or investment simulation.",
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const data = await assistantService.ask({
        question: text,
        language: lang,
        includeAccount,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (cause) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: error(cause) },
      ]);
      setInput((current) => current || text);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      {open && (
        <div
          style={{
            marginBottom: 12,
            width: "min(360px, calc(100vw - 40px))",
            height: "min(490px, calc(100dvh - 115px))",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#0f172a",
            color: "#f8fafc",
            borderRadius: 16,
            border: "1px solid #334155",
            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.4)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              backgroundColor: "#1e293b",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            <span>
              {lang === "tr" ? "Finora AI Asistan" : "Finora AI Assistant"}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                background: "transparent",
                border: "none",
                color: "#cbd5e1",
                cursor: "pointer",
                fontSize: 16,
              }}
            >
              ✕
            </button>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              fontSize: 13.5,
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "82%",
                  padding: "8px 12px",
                  borderRadius: 12,
                  lineHeight: 1.45,
                  backgroundColor: m.role === "user" ? "#2563eb" : "#1e293b",
                  color: "#f8fafc",
                }}
              >
                {m.role === "assistant" ? (
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 4 }}
                  >
                    {formatMessage(m.content)}
                  </div>
                ) : (
                  m.content
                )}
              </div>
            ))}
            {loading && (
              <div
                style={{
                  alignSelf: "flex-start",
                  padding: "8px 12px",
                  borderRadius: 12,
                  backgroundColor: "#1e293b",
                  color: "#94a3b8",
                }}
              >
                {lang === "tr" ? "Yazıyor..." : "Thinking..."}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <small
            style={{ fontSize: 11, color: "#bfcee0", padding: "8px 12px" }}
          >
            {lang === "tr"
              ? "Sorunu OpenRouter işler. Kişisel bilgi yazma."
              : "OpenRouter processes your question. Omit personal details."}
            {workspace && (
              <label style={{ flexDirection: "row", alignItems: "center" }}>
                <input
                  type="checkbox"
                  style={{ minHeight: 16 }}
                  checked={includeAccount}
                  onChange={(e) => share(e.target.checked)}
                />
                {lang === "tr"
                  ? "Bakiye, son işlemler, bütçe, hedef ve portföy özetimi de paylaş"
                  : "Also share my balance, recent transactions, budgets, goals and holdings"}
              </label>
            )}
          </small>
          <form
            onSubmit={handleSend}
            style={{
              display: "flex",
              gap: 8,
              padding: 10,
              borderTop: "1px solid #334155",
              backgroundColor: "#0f172a",
            }}
          >
            <input
              type="text"
              maxLength={800}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === "tr" ? "Bir soru yaz..." : "Ask a question..."
              }
              style={{
                flex: 1,
                minWidth: 0,
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #475569",
                backgroundColor: "#1e293b",
                color: "#f8fafc",
                outline: "none",
                fontSize: 13,
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                padding: "8px 14px",
                borderRadius: 10,
                border: "none",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
                opacity: loading || !input.trim() ? 0.5 : 1,
              }}
            >
              {lang === "tr" ? "Gönder" : "Send"}
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: 52,
          height: 52,
          borderRadius: "50%",
          border: "none",
          backgroundColor: "#2563eb",
          color: "#ffffff",
          fontSize: 22,
          cursor: "pointer",
          boxShadow: "0 10px 20px rgba(37,99,235,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        aria-label={lang === "tr" ? "AI Asistan" : "AI Assistant"}
        aria-expanded={open}
        title={lang === "tr" ? "AI Asistan" : "AI Assistant"}
      >
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
}

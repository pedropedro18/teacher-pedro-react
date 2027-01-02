import { useEffect, useRef, useState } from "react";
import "./AICenter.css";

export default function AICenter({ token }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    if (messages.length) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages.length, loading]);

  async function send() {
    const content = input.trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ assistant: "tutor", messages: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        throw new Error(data.error || data.erro || `Erro ${res.status}`);
      }
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="aic">
      <header className="aic-head">
        <h1>Assistente de inglês</h1>
        <p>Tira dúvidas de gramática ou pede para corrigir um texto.</p>
      </header>

      <div className="aic-chat">
        <div className="aic-msgs" aria-live="polite">
          <div className="aic-msg bot">Olá! Em que posso ajudar no teu inglês?</div>
          {messages.map((m, i) => (
            <div key={i} className={`aic-msg ${m.role === "user" ? "me" : "bot"}`}>
              {m.content}
            </div>
          ))}
          {loading && <div className="aic-msg bot aic-wait">A escrever…</div>}
          {error && <div className="aic-error">{error}</div>}
          <div ref={endRef} />
        </div>

        <div className="aic-input">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Escreve a tua pergunta ou cola um texto"
            maxLength={2000}
          />
          <button className="aic-send" onClick={send} disabled={loading || !input.trim()}>
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
import "./AICenter.css";

const ASSISTANTS = [
  {
    id: "tutor",
    name: "AI Tutor",
    tag: "Aprende inglês",
    icon: "🎓",
    intro: "Olá! Sou o teu tutor. Pergunta-me o que quiseres sobre inglês.",
    placeholder: "Ex.: Qual a diferença entre make e do?",
  },
  {
    id: "speaking",
    name: "Speaking",
    tag: "Pratica a falar",
    icon: "🎙️",
    intro: "Hi! Let's talk. Tell me about your day. (Podes carregar no microfone.)",
    placeholder: "Escreve ou usa o microfone",
    voice: true,
  },
  {
    id: "grammar",
    name: "Grammar",
    tag: "Dúvidas de gramática",
    icon: "📘",
    intro: "Diz-me o tema de gramática que queres perceber.",
    placeholder: "Ex.: present perfect",
  },
  {
    id: "writing",
    name: "Writing",
    tag: "Melhora a escrita",
    icon: "✍️",
    intro: "Cola aqui o teu texto em inglês e eu corrijo-o.",
    placeholder: "Cola o teu texto",
  },
];

export default function AICenter({ token }) {
  const [active, setActive] = useState(null);
  const [chats, setChats] = useState({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const endRef = useRef(null);

  const messages = active ? chats[active.id] || [] : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    window.speechSynthesis.speak(u);
  }

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading || !active) return;
    const id = active.id;
    const next = [...(chats[id] || []), { role: "user", content }];
    setChats((c) => ({ ...c, [id]: next }));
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
        body: JSON.stringify({ assistant: id, messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao contactar a IA.");
      setChats((c) => ({
        ...c,
        [id]: [...next, { role: "assistant", content: data.reply }],
      }));
      if (active.voice) speak(data.reply);
    } catch (e) {
      setError(e.message || "Não foi possível obter resposta. Tenta outra vez.");
    } finally {
      setLoading(false);
    }
  }

  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError("O teu navegador não suporta reconhecimento de voz. Escreve a mensagem.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (e) => send(e.results[0][0].transcript);
    rec.start();
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="aic">
      {!active && (
        <>
          <header className="aic-head">
            <h1>English AI Center</h1>
            <p>Assistentes de IA para estudares inglês quando quiseres.</p>
          </header>
          <div className="aic-grid">
            {ASSISTANTS.map((a) => (
              <button key={a.id} className="aic-tile" onClick={() => setActive(a)}>
                <span className="aic-ico" aria-hidden="true">{a.icon}</span>
                <strong>{a.name}</strong>
                <span>{a.tag}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {active && (
        <div className="aic-chat">
          <div className="aic-bar">
            <button
              className="aic-back"
              onClick={() => {
                setActive(null);
                setError("");
                window.speechSynthesis?.cancel();
              }}
            >
              Voltar
            </button>
            <div>
              <strong>{active.name}</strong>
              <span>{active.tag}</span>
            </div>
          </div>

          <div className="aic-msgs" aria-live="polite">
            <div className="aic-msg bot">{active.intro}</div>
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
              placeholder={active.placeholder}
              maxLength={2000}
            />
            {active.voice && (
              <button
                className={`aic-mic ${listening ? "on" : ""}`}
                onClick={startListening}
                aria-label="Falar"
                disabled={loading}
              >
                🎤
              </button>
            )}
            <button className="aic-send" onClick={() => send()} disabled={loading || !input.trim()}>
              Enviar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
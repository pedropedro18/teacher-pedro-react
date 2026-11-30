import { useState, useEffect, useCallback } from "react";

const BASE = import.meta.env.VITE_API_URL || "";
const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const CRITERIOS = ["Fala", "Escuta", "Leitura", "Escrita"];

const caixa = {
  background: "rgba(255,255,255,0.12)",
  borderRadius: 12,
  padding: 16,
  boxSizing: "border-box",
  marginBottom: 14,
  maxWidth: 760,
};
const campo = { display: "block", width: "100%", boxSizing: "border-box", margin: "6px 0 10px", padding: 8 };

const formatar = (iso) =>
  new Date(iso).toLocaleString("pt-PT", {
    timeZone: "Africa/Luanda",
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

// Chamadas à API do professor (todas com token)
async function chamar(token, caminho, metodo = "GET", corpo) {
  const res = await fetch(`${BASE}/api/professor${caminho}`, {
    method: metodo,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (!res.ok) {
    let msg = "Erro " + res.status;
    try {
      const d = await res.json();
      msg = d.erro || d.error || d.message || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

/* ---------------- AULAS ---------------- */
function GestaoAulas({ token, alunos }) {
  const [aulas, setAulas] = useState([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({ aluno: "", data: "", nivel: "A1", tema: "", link: "" });

  const carregar = useCallback(async () => {
    try {
      const d = await chamar(token, "/aulas");
      setAulas(
        (Array.isArray(d) ? d : []).sort((a, b) => new Date(b.data) - new Date(a.data))
      );
    } catch (e) {
      setMsg(e.message);
    }
  }, [token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const mudar = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const criar = async () => {
    setMsg("");
    if (!form.aluno || !form.data || !form.tema.trim()) {
      setMsg("Escolhe o aluno, a data e escreve o tema.");
      return;
    }
    try {
      await chamar(token, "/aulas", "POST", {
        aluno: form.aluno.trim().toLowerCase(),
        data: new Date(form.data).toISOString(),
        nivel: form.nivel,
        tema: form.tema.trim(),
        link: form.link.trim() || null,
      });
      setForm({ ...form, data: "", tema: "", link: "" });
      carregar();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const alternar = async (a) => {
    try {
      await chamar(token, `/aulas/${a.id}`, "PUT", { concluida: !a.concluida });
      carregar();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const apagar = async (a) => {
    if (!window.confirm("Apagar esta aula?")) return;
    try {
      await chamar(token, `/aulas/${a.id}`, "DELETE");
      carregar();
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div>
      <div style={caixa}>
        <h3 style={{ marginTop: 0 }}>Marcar aula</h3>
        <label>
          Aluno
          <select value={form.aluno} onChange={mudar("aluno")} style={campo}>
            <option value="">— escolher —</option>
            {alunos.map((al) => (
              <option key={al.id} value={al.nome}>
                {al.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Data e hora
          <input type="datetime-local" value={form.data} onChange={mudar("data")} style={campo} />
        </label>
        <label>
          Nível
          <select value={form.nivel} onChange={mudar("nivel")} style={campo}>
            {NIVEIS.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Tema
          <input value={form.tema} onChange={mudar("tema")} placeholder="Ex.: Família" style={campo} />
        </label>
        <label>
          Link da aula (Meet/Zoom, opcional)
          <input value={form.link} onChange={mudar("link")} placeholder="https://..." style={campo} />
        </label>
        <button onClick={criar}>Marcar aula</button>
        {msg && <p style={{ color: "#ff8a8a" }}>{msg}</p>}
      </div>

      <h3>Todas as aulas</h3>
      {aulas.length === 0 && <p>Ainda não há aulas.</p>}
      {aulas.map((a) => (
        <div key={a.id} style={caixa}>
          <strong>{formatar(a.data)}</strong> · Nível {a.nivel}
          <div>
            {a.tema} — <em>{a.aluno}</em>
          </div>
          <div style={{ margin: "6px 0" }}>{a.concluida ? "✅ Concluída" : "🕒 Agendada"}</div>
          <button onClick={() => alternar(a)}>
            {a.concluida ? "Reabrir" : "Marcar como concluída"}
          </button>{" "}
          <button onClick={() => apagar(a)}>Apagar</button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- AVALIAÇÕES ---------------- */
function Avaliacoes({ token, alunos }) {
  const [aluno, setAluno] = useState("");
  const [lista, setLista] = useState([]);
  const [msg, setMsg] = useState("");
  const [notas, setNotas] = useState({ Fala: "", Escuta: "", Leitura: "", Escrita: "" });
  const [comentario, setComentario] = useState("");

  const carregar = useCallback(async () => {
    if (!aluno) {
      setLista([]);
      return;
    }
    try {
      const d = await chamar(token, `/avaliacoes?aluno=${encodeURIComponent(aluno)}`);
      setLista(
        (Array.isArray(d) ? d : []).sort((a, b) => new Date(b.data) - new Date(a.data))
      );
    } catch (e) {
      setMsg(e.message);
    }
  }, [token, aluno]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const guardar = async () => {
    setMsg("");
    const valores = {};
    for (const c of CRITERIOS) {
      const n = Number(notas[c]);
      if (notas[c] === "" || Number.isNaN(n) || n < 0 || n > 10) {
        setMsg(`Nota de "${c}" inválida (0 a 10).`);
        return;
      }
      valores[c] = n;
    }
    try {
      await chamar(token, "/avaliacoes", "POST", {
        aluno,
        data: new Date().toISOString(),
        notas: valores,
        comentario: comentario.trim(),
      });
      setNotas({ Fala: "", Escuta: "", Leitura: "", Escrita: "" });
      setComentario("");
      carregar();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const apagar = async (a) => {
    if (!window.confirm("Apagar esta avaliação?")) return;
    try {
      await chamar(token, `/avaliacoes/${a.id}`, "DELETE");
      carregar();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const media = (n) => {
    const v = Object.values(n || {}).map(Number);
    return v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1) : "—";
  };

  return (
    <div>
      <div style={caixa}>
        <h3 style={{ marginTop: 0 }}>Nova avaliação</h3>
        <label>
          Aluno
          <select value={aluno} onChange={(e) => setAluno(e.target.value)} style={campo}>
            <option value="">— escolher —</option>
            {alunos.map((al) => (
              <option key={al.id} value={al.nome.trim().toLowerCase()}>
                {al.nome}
              </option>
            ))}
          </select>
        </label>

        {aluno && (
          <>
            {CRITERIOS.map((c) => (
              <label key={c}>
                {c} (0–10)
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={notas[c]}
                  onChange={(e) => setNotas({ ...notas, [c]: e.target.value })}
                  style={campo}
                />
              </label>
            ))}
            <label>
              Comentário
              <textarea
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                rows={3}
                style={campo}
              />
            </label>
            <button onClick={guardar}>Guardar avaliação</button>
          </>
        )}
        {msg && <p style={{ color: "#ff8a8a" }}>{msg}</p>}
      </div>

      {aluno && <h3>Histórico</h3>}
      {aluno && lista.length === 0 && <p>Ainda não há avaliações para este aluno.</p>}
      {lista.map((a) => (
        <div key={a.id} style={caixa}>
          <strong>{formatar(a.data)}</strong> · Média {media(a.notas)}
          <div style={{ margin: "6px 0" }}>
            {CRITERIOS.map((c) => `${c}: ${a.notas?.[c] ?? "—"}`).join(" · ")}
          </div>
          {a.comentario && <div>{a.comentario}</div>}
          <button onClick={() => apagar(a)} style={{ marginTop: 8 }}>
            Apagar
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- PÁGINA ---------------- */
export default function Professor() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem("prof_token") || "";
    } catch {
      return "";
    }
  });
  const [alunos, setAlunos] = useState([]);
  const [aba, setAba] = useState("aulas");

  const sair = () => {
    setToken("");
    setPassword("");
    try {
      sessionStorage.removeItem("prof_token");
    } catch {}
  };

  useEffect(() => {
    if (!token) return;
    chamar(token, "/alunos")
      .then((d) => setAlunos(Array.isArray(d) ? d : []))
      .catch((e) => {
        console.error(e);
        if (/401|403/.test(e.message)) sair();
      });
  }, [token]);

  const entrar = async () => {
    setErro("");
    try {
      const res = await fetch(`${BASE}/api/professor/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setErro(data.erro || data.error || "Email ou palavra-passe inválidos.");
        return;
      }
      setToken(data.token);
      try {
        sessionStorage.setItem("prof_token", data.token);
      } catch {}
    } catch (e) {
      setErro("Erro ao entrar: " + e.message);
    }
  };

  if (!token) {
    return (
      <div style={{ padding: "90px 20px 20px", color: "#fff", maxWidth: 400 }}>
        <h2>Área do professor</h2>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          style={campo}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Palavra-passe"
          onKeyDown={(e) => e.key === "Enter" && entrar()}
          style={campo}
        />
        <button onClick={entrar}>Entrar</button>
        {erro && <p style={{ color: "#ff8a8a" }}>{erro}</p>}
      </div>
    );
  }

  return (
    <div style={{ padding: "90px 20px 20px", color: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: 0 }}>Área do professor</h2>
        <button onClick={sair}>Sair</button>
      </div>

      <div style={{ margin: "16px 0" }}>
        <button onClick={() => setAba("aulas")} disabled={aba === "aulas"}>
          📅 Aulas
        </button>{" "}
        <button onClick={() => setAba("avaliacoes")} disabled={aba === "avaliacoes"}>
          📝 Avaliações
        </button>
      </div>

      {aba === "aulas" ? (
        <GestaoAulas token={token} alunos={alunos} />
      ) : (
        <Avaliacoes token={token} alunos={alunos} />
      )}
    </div>
  );
}
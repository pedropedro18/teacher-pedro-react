import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import AgendaAluno from "./AgendaAluno";
import DashboardAluno from "./DashboardAluno";
import "./Aluno.css";
import Percurso from "./Percurso";
import AICenter from "./AICenter";
const ORDEM = ["A1", "A2", "B1", "B2", "C1", "C2"];

const AULAS = {
  A1: [
    { titulo: "Aula 1 - Apresentação", texto: "My name is Ana. I live in Lisbon.", audio: "/audio/aula1.mp3" },
    { titulo: "Aula 2 - Família", texto: "I have a brother. He is ten years old." },
    { titulo: "Aula 3 - Cores e objetos", texto: "This is a red book. That is a blue pen." },
    { titulo: "Aula 4 - Rotina diária", texto: "I wake up at seven. I eat breakfast and go to school." },
    { titulo: "Aula 5 - Comida", texto: "I like rice and chicken. I do not like fish." },
  ],
  A2: [
    { titulo: "Aula 1 - Passado simples", texto: "Yesterday I went to the market and bought some fruit." },
    { titulo: "Aula 2 - Planos futuros", texto: "I am going to visit my grandmother next weekend." },
    { titulo: "Aula 3 - Comparações", texto: "My house is bigger than yours, but your garden is more beautiful." },
    { titulo: "Aula 4 - Direções", texto: "Turn left at the bank, then walk straight for two minutes." },
    { titulo: "Aula 5 - Compras", texto: "How much is this shirt? Can I try it on, please?" },
  ],
  B1: [
    { titulo: "Aula 1 - Present perfect continuous", texto: "I have been learning English for two years, and I think I am improving." },
    { titulo: "Aula 2 - Primeira condicional", texto: "If it rains tomorrow, we will stay at home." },
    { titulo: "Aula 3 - Segunda condicional", texto: "If I had more free time, I would travel around the world." },
    { titulo: "Aula 4 - Voz passiva", texto: "The bridge was built in 1998 and is visited by thousands of people every year." },
    { titulo: "Aula 5 - Discurso indireto", texto: "She said that she was tired and wanted to go home early." },
  ],
  B2: [
    { titulo: "Aula 1 - Contraste", texto: "Although the exam was difficult, I managed to finish it on time." },
    { titulo: "Aula 2 - Past perfect", texto: "By the time she arrived, we had already left." },
    { titulo: "Aula 3 - Terceira condicional", texto: "If I had studied harder, I would have passed the test." },
    { titulo: "Aula 4 - Phrasal verbs", texto: "We had to put off the meeting because the manager was held up in traffic." },
    { titulo: "Aula 5 - Opinião e argumento", texto: "In my view, remote work increases productivity, provided that clear goals are set." },
  ],
  C1: [
    { titulo: "Aula 1 - Condicional invertida", texto: "Had I known about the delay, I would have taken another route." },
    { titulo: "Aula 2 - Orações relativas", texto: "The project, which was long overdue, was finally approved." },
    { titulo: "Aula 3 - Estruturas causativas", texto: "She had her car repaired before the long journey." },
    { titulo: "Aula 4 - Expressões idiomáticas", texto: "It's a long shot, but it's worth a try; nothing ventured, nothing gained." },
    { titulo: "Aula 5 - Coesão textual", texto: "Nevertheless, the results, albeit preliminary, suggest a significant trend." },
  ],
  C2: [
    { titulo: "Aula 1 - Inversão enfática", texto: "Not only did she solve the problem, but she also anticipated its recurrence." },
    { titulo: "Aula 2 - Estilo formal", texto: "Seldom does one encounter such a nuanced argument." },
    { titulo: "Aula 3 - Subjuntivo", texto: "It is imperative that he be informed of the changes immediately." },
    { titulo: "Aula 4 - Nuances e ironia", texto: "One could hardly say the negotiations went smoothly, to put it mildly." },
    { titulo: "Aula 5 - Escrita académica", texto: "The findings, whilst compelling, warrant further scrutiny before any conclusions are drawn." },
  ],
};

const ouvir = (texto) => {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = "en-GB";
  speechSynthesis.speak(u);
};

// Repete o pedido se o servidor falhar (erro 5xx ou sem ligação)
const fetchComRepeticao = async (url, opcoes, tentativas = 3) => {
  let ultimo;
  for (let i = 0; i < tentativas; i++) {
    try {
      const r = await fetch(url, opcoes);
      if (r.status < 500) return r; // sucesso ou erro normal (401, 429...)
      ultimo = r;
    } catch (e) {
      ultimo = e;
    }
    if (i < tentativas - 1) await new Promise((ok) => setTimeout(ok, 2000));
  }
  if (ultimo instanceof Response) return ultimo;
  throw ultimo;
};

// Extrai o id, o tempo de início (t / start) e o tempo de fim (end) de um link do YouTube
const lerYoutube = (url) => {
  try {
    const u = new URL(url);
    let id = null;
    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.slice(1);
    } else if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else {
        const m = u.pathname.match(/\/(embed|shorts)\/([^/?]+)/);
        if (m) id = m[2];
      }
    }
    if (!id) return null;
    const start = parseInt(u.searchParams.get("t") || u.searchParams.get("start") || "0", 10) || 0;
    const end = parseInt(u.searchParams.get("end") || "0", 10) || 0;
    return { id, start, end };
  } catch {
    return null;
  }
};

// Extrai o id de um link do Google Drive
const lerDrive = (url) => {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("drive.google.com")) return null;
    const m = u.pathname.match(/\/file\/d\/([^/]+)/);
    if (m) return m[1];
    return u.searchParams.get("id");
  } catch {
    return null;
  }
};

// PDF dentro do site
function PdfEmbed({ url, titulo }) {
  const id = lerDrive(url);
  if (!id) {
    return (
      <p style={{ margin: "0 0 8px" }}>
        <a href={url} target="_blank" rel="noreferrer" style={{ color: "#ffd27a", fontWeight: 600 }}>
          Abrir PDF
        </a>
      </p>
    );
  }
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 720,
        height: 520,
        borderRadius: 10,
        overflow: "hidden",
        background: "#fff",
        marginBottom: 10,
      }}
    >
      <iframe
        src={`https://drive.google.com/file/d/${id}/preview`}
        title={titulo ? `PDF - ${titulo}` : "PDF"}
        style={{ width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}

// Carrega a API do leitor do YouTube uma única vez
function carregarYTApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (window.__ytPromise) return window.__ytPromise;
  window.__ytPromise = new Promise((resolve) => {
    const anterior = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (anterior) anterior();
      resolve(window.YT);
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  });
  return window.__ytPromise;
}

// Vídeo dentro do site. Pára antes do fim e tapa o leitor
function VideoEmbed({ url, titulo }) {
  const yt = lerYoutube(url);
  const caixa = useRef(null);
  const player = useRef(null);
  const vigia = useRef(null);
  const [terminou, setTerminou] = useState(false);

  const idVideo = yt ? yt.id : null;
  const inicio = yt ? yt.start : 0;
  const fim = yt ? yt.end : 0;

  useEffect(() => {
    if (!idVideo || !caixa.current) return;
    let morto = false;
    setTerminou(false);

    const pararVigia = () => {
      if (vigia.current) {
        clearInterval(vigia.current);
        vigia.current = null;
      }
    };

    const acabar = () => {
      pararVigia();
      try {
        player.current.pauseVideo();
      } catch {}
      setTerminou(true);
    };

    const iniciarVigia = () => {
      pararVigia();
      vigia.current = setInterval(() => {
        try {
          const p = player.current;
          if (!p || !p.getDuration) return;
          const dur = p.getDuration();
          const t = p.getCurrentTime();
          const limite = fim > 0 ? fim : dur - 1.5;
          if (dur > 0 && t >= limite) acabar();
        } catch {}
      }, 400);
    };

    carregarYTApi().then((YT) => {
      if (morto || !caixa.current) return;
      const alvo = document.createElement("div");
      caixa.current.innerHTML = "";
      caixa.current.appendChild(alvo);

      player.current = new YT.Player(alvo, {
        videoId: idVideo,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          iv_load_policy: 3,
          start: inicio,
          origin: window.location.origin,
        },
        events: {
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.PLAYING) iniciarVigia();
            if (e.data === YT.PlayerState.ENDED) acabar();
          },
        },
      });
    });

    return () => {
      morto = true;
      pararVigia();
      try {
        player.current && player.current.destroy();
      } catch {}
      player.current = null;
    };
  }, [idVideo, inicio, fim]);

  const verOutraVez = () => {
    setTerminou(false);
    try {
      player.current.seekTo(inicio, true);
      player.current.playVideo();
    } catch {}
  };

  if (!yt) {
    return (
      <p style={{ margin: 0 }}>
        <a href={url} target="_blank" rel="noreferrer" style={{ color: "#ffd27a", fontWeight: 600 }}>
          Ver vídeo
        </a>
      </p>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 720,
        aspectRatio: "16 / 9",
        borderRadius: 10,
        overflow: "hidden",
        background: "#000",
      }}
    >
      <div
        ref={caixa}
        title={titulo || "Vídeo"}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
      {terminou && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#0b1a5c",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            zIndex: 5,
          }}
        >
          <strong>Vídeo terminado</strong>
          <button onClick={verOutraVez}>Ver outra vez</button>
        </div>
      )}
    </div>
  );
}

export default function Aluno() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [aEntrar, setAEntrar] = useState(false);
  const [aluno, setAluno] = useState(null);
  const [token, setToken] = useState("");
  const [materiais, setMateriais] = useState([]);
  const [erroMateriais, setErroMateriais] = useState("");
  const [testes, setTestes] = useState([]);
  const [resultados, setResultados] = useState([]);
  const [aulasConcluidas, setAulasConcluidas] = useState([]);
  const [aulasVistas, setAulasVistas] = useState([]);
  const [mostrarAI, setMostrarAI] = useState(false);

  // Carrega os materiais do aluno depois do login
  useEffect(() => {
    if (!aluno) return;
    if (!token) {
      setErroMateriais("Sessão sem token. Tenta entrar de novo.");
      return;
    }

    setErroMateriais("");
    fetch("/api/materiais/aluno", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (!r.ok) throw new Error("Erro " + r.status);
        return r.json();
      })
      .then((d) => setMateriais(Array.isArray(d) ? d : []))
      .catch((e) => {
        console.error(e);
        setMateriais([]);
        setErroMateriais("Não foi possível carregar os materiais. (" + e.message + ")");
      });
  }, [aluno, token]);

  // Carrega os testes do nível do aluno e os resultados anteriores
  useEffect(() => {
    if (!aluno) return;
    const nome = aluno.nome || aluno.aluno || "";

    if (aluno.nivel_cefr) {
      fetch(`/api/testes?nivel=${encodeURIComponent(aluno.nivel_cefr)}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setTestes(Array.isArray(d) ? d : []))
        .catch(() => setTestes([]));
    }

    if (nome) {
      fetch(`/api/testes/resultados?aluno=${encodeURIComponent(nome)}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setResultados(Array.isArray(d) ? d : []))
        .catch(() => setResultados([]));
    }
  }, [aluno]);

  // Carrega as aulas concluídas do aluno
  const carregarConcluidas = async () => {
    if (!token) return;
    try {
      const r = await fetch("/api/aulas-concluidas", {
        headers: { Authorization: 
          `Bearer ${token}` },
      });
      if (!r.ok) {
        console.error("GET aulas-concluidas:", r.status);
        return;
      }
      const d = await r.json();
      setAulasConcluidas(Array.isArray(d) ? d : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (aluno) carregarConcluidas();
  }, [aluno, token]);

  // Carrega as aulas vistas (ouviu a leitura ou o áudio)
  const carregarVistas = async () => {
    if (!token) return;
    try {
      const r = await fetch("/api/aulas-concluidas/vistas", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) {
        console.error("GET aulas vistas:", r.status);
        return;
      }
      const d = await r.json();
      setAulasVistas(Array.isArray(d) ? d : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (aluno) carregarVistas();
  }, [aluno, token]);

  // Regista que o aluno viu a aula (ouviu a leitura ou o áudio)
  const marcarVista = async (nivel, aula) => {
    const jaVista = aulasVistas.some(
      (v) => String(v.nivel).toUpperCase() === String(nivel).toUpperCase() && v.aula === aula
    );
    if (jaVista) return;
    setAulasVistas((v) => [...v, { nivel, aula }]);
    try {
      await fetch("/api/aulas-concluidas/vista", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nivel, aula }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Marca ou desmarca uma aula como concluída
  const alternarAula = async (nivel, aula, feita) => {
    try {
      const r = await fetch("/api/aulas-concluidas", {
        method: feita ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nivel, aula }),
      });
      console.log("aulas-concluidas:", r.status);

      if (!feita && !r.ok) {
        const d = await r.json().catch(() => ({}));
        alert(d.erro || "Não foi possível marcar a aula.");
        return;
      }

      if (!feita && r.ok) {
        const d = await r.json();
        if (d.subiu) {
          setAluno((a) => ({ ...a, nivel_cefr: d.novoNivel }));
          alert(`Parabéns! Subiste para o nível ${d.novoNivel}!`);
        }
      }
      await carregarConcluidas();
    } catch (e) {
      console.error(e);
    }
  };

  const entrar = async () => {
    if (aEntrar) return;
    setErro("");
    setAEntrar(true);
    try {
      const res = await fetchComRepeticao("/api/aluno/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.log("login status:", res.status, data);
        setErro(
          (data.erro || data.error || data.message || "Email ou palavra-passe inválidos.") +
            " (" + res.status + ")"
        );
        return;
      }
      const dadosAluno = data.aluno || data;
      setToken(data.token || data.aluno?.token || "");
      setAluno(dadosAluno);
      // O componente TesteAluno usa este nome para guardar os resultados
      localStorage.setItem("aluno_nome", dadosAluno.nome || dadosAluno.aluno || "");
    } catch (e) {
      console.error(e);
      setErro("Erro ao entrar: " + e.message);
    } finally {
      setAEntrar(false);
    }
  };

  const sair = () => {
    setAluno(null);
    setToken("");
    setMateriais([]);
    setTestes([]);
    setResultados([]);
    setAulasConcluidas([]);
    setAulasVistas([]);
    setPassword("");
    setMostrarAI(false);
    localStorage.removeItem("aluno_nome");
  };

  if (!aluno) {
    return (
      <div className="aluno-container">
        <h2>Área do aluno</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            entrar();
          }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Palavra-passe"
            required
          />
          {erro && <p className="aluno-erro">{erro}</p>}
          <button type="submit" disabled={aEntrar}>
            {aEntrar ? "A entrar..." : "Entrar"}
          </button>
        </form>
      </div>
    );
  }

  const nomeAluno = aluno.nome || aluno.aluno || "";
  const nivelAluno = String(aluno.nivel_cefr || "A1").toUpperCase();
  const niveis = ORDEM.filter((n) => n === nivelAluno);

  // Melhor nota de cada teste
  const melhorNota = {};
  resultados.forEach((r) => {
    const chave = `${r.competencia}|${r.titulo}`;
    if (melhorNota[chave] === undefined || r.nota > melhorNota[chave]) {
      melhorNota[chave] = r.nota;
    }
  });

  // Aulas concluídas do nível atual
  const feitas = aulasConcluidas
    .filter((a) => String(a.nivel).toUpperCase() === nivelAluno)
    .map((a) => a.aula);
  const concluidas = feitas.length;

  // Aulas vistas do nível atual
  const vistasNivel = aulasVistas
    .filter((a) => String(a.nivel).toUpperCase() === nivelAluno)
    .map((a) => a.aula);

  const cartao = {
    display: "block",
    width: "100%",
    maxWidth: 760,
    boxSizing: "border-box",
    background: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  };

  return (
    <div style={{ padding: "90px 20px 20px", color: "#fff", display: "block" }}>
      <DashboardAluno
        aluno={{ ...aluno, nome: nomeAluno }}
        token={token}
        totalMateriais={materiais.length}
        onSair={sair}
      />

      <div className="ai-box">
        <button className="ai-toggle" onClick={() => setMostrarAI((v) => !v)}>
          {mostrarAI ? "Fechar English AI Center" : "🤖 Abrir English AI Center"}
        </button>

        {mostrarAI && (
          <div className="ai-panel">
            <AICenter token={token} />
          </div>
        )}
      </div>

      <AgendaAluno nomeAluno={nomeAluno} />

      <Percurso
        nivel={nivelAluno}
        concluidas={concluidas}
        total={(AULAS[nivelAluno] || []).length}
      />

      <section style={{ display: "block", marginBottom: 24 }}>
        <h3>Testes</h3>
        {testes.length === 0 && <p>Ainda não há testes para o teu nível.</p>}
        {testes.map((t) => {
          const nota = melhorNota[`${t.competencia}|${t.titulo}`];
          return (
            <div key={t.id} style={cartao}>
              <h4 style={{ margin: "0 0 6px" }}>
                {t.competencia}: {t.titulo} ({t.nivel})
              </h4>
              <p style={{ margin: "0 0 8px" }}>
                {nota === undefined
                  ? "Ainda não fizeste este teste."
                  : `Melhor nota: ${nota}%${nota >= t.nota_minima ? " (aprovado)" : ""}`}
              </p>
              <Link to={`/teste/${t.id}`} style={{ color: "#ffd27a", fontWeight: 600 }}>
                {nota === undefined ? "Fazer teste" : "Repetir teste"}
              </Link>
            </div>
          );
        })}
      </section>

      <section style={{ display: "block", marginBottom: 24 }}>
        <h3>Materiais</h3>
        {erroMateriais && <p style={{ color: "#ff8a8a" }}>{erroMateriais}</p>}
        {!erroMateriais && materiais.length === 0 && <p>Ainda não tens materiais.</p>}
        {materiais.map((m) => (
          <div key={m.id} style={cartao}>
            <h4 style={{ margin: "0 0 6px" }}>
              {m.titulo} {m.nivel ? `(${m.nivel})` : ""}
            </h4>
            {m.descricao && <p style={{ margin: "0 0 8px" }}>{m.descricao}</p>}
            {m.link_pdf && <PdfEmbed url={m.link_pdf} titulo={m.titulo} />}
            {m.link_video && <VideoEmbed url={m.link_video} titulo={m.titulo} />}
          </div>
        ))}
      </section>

      {niveis.length === 0 && <p>Ainda não tens níveis atribuídos.</p>}
      {niveis.map((n) => (
        <section key={n} style={{ display: "block", marginBottom: 24 }}>
          <h3>Nível {n}</h3>
          {(AULAS[n] || []).map((a) => {
            const feita = feitas.includes(a.titulo);
            const vista = vistasNivel.includes(a.titulo);
            const bloqueado = !feita && !vista;
            return (
              <div key={a.titulo} style={cartao}>
                <h4 style={{ margin: "0 0 6px" }}>
                  {feita ? "✅ " : ""}
                  {a.titulo}
                </h4>
                <p style={{ margin: "0 0 8px" }}>{a.texto}</p>
                <button
                  onClick={() => {
                    marcarVista(n, a.titulo);
                    ouvir(a.texto);
                  }}
                >
                  Ouvir leitura
                </button>{" "}
                <button
                  disabled={bloqueado}
                  title={bloqueado ? "Ouve a leitura ou o áudio primeiro" : ""}
                  style={{ opacity: bloqueado ? 0.5 : 1, cursor: bloqueado ? "not-allowed" : "pointer" }}
                  onClick={() => alternarAula(n, a.titulo, feita)}
                >
                  {feita ? "Desmarcar" : "Marcar como concluída"}
                </button>
                {a.audio && (
                  <audio
                    controls
                    src={a.audio}
                    onPlay={() => marcarVista(n, a.titulo)}
                    style={{ display: "block", marginTop: 8 }}
                  />
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
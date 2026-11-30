import BotaoAula from "./BotaoAula";
import { useEffect, useState } from "react";

const DURACAO_MIN = 60;
const AVISO_MIN = 60;

const formatar = (d) =>
  d.toLocaleString("pt-PT", {
    timeZone: "Africa/Luanda",
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function AgendaAluno({ nomeAluno }) {
  const [aulas, setAulas] = useState([]);
  const [agora, setAgora] = useState(Date.now());
  const [erro, setErro] = useState("");

  useEffect(() => {
    const nome = String(nomeAluno || "").trim().toLowerCase();
    if (!nome) return;

    let ativo = true;
    (async () => {
      try {
        const base = import.meta.env.VITE_API_URL || "";
        const res = await fetch(`${base}/api/aulas?aluno=${encodeURIComponent(nome)}`);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const dados = await res.json();
        const lista = (Array.isArray(dados) ? dados : [])
          .map((a) => ({ ...a, data: new Date(a.data) }))
          .sort((a, b) => a.data - b.data);
        if (ativo) {
          setErro("");
          setAulas(lista);
        }
      } catch (e) {
        console.error(e);
        if (ativo) setErro("Não foi possível carregar a agenda.");
      }
    })();

    const relogio = setInterval(() => setAgora(Date.now()), 30000);
    return () => {
      ativo = false;
      clearInterval(relogio);
    };
  }, [nomeAluno]);

  const proximas = aulas.filter((a) => a.data.getTime() + DURACAO_MIN * 60000 > agora);

  const aviso = (a) => {
    const falta = Math.ceil((a.data.getTime() - agora) / 60000);
    if (falta <= 0) return "🟢 Aula a decorrer";
    if (falta <= AVISO_MIN) return `🔔 Começa em ${falta} min`;
    return null;
  };

  return (
    <section style={{ display: "block", width: "100%", marginBottom: 24 }}>
      <h3 style={{ display: "block", margin: "0 0 12px" }}>📅 As minhas aulas</h3>
      {erro && <p style={{ color: "#ff8a8a" }}>{erro}</p>}
      {!erro && proximas.length === 0 && <p>Ainda não tens aulas marcadas.</p>}
      {proximas.map((a) => (
        <div
          key={a.id}
          style={{
            display: "block",
            width: "100%",
            maxWidth: 760,
            boxSizing: "border-box",
            marginBottom: 10,
            padding: 12,
            borderRadius: 8,
            background: "rgba(255,255,255,0.1)",
          }}
        >
          {aviso(a) && <p style={{ margin: "0 0 6px", fontWeight: "bold" }}>{aviso(a)}</p>}
          <div>
            <strong>{formatar(a.data)}</strong> · Nível {a.nivel}
          </div>
          <div>{a.tema}</div>
          {a.link && <BotaoAula aula={a} />}
        </div>
      ))}
    </section>
  );
}
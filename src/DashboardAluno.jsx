import { useState, useEffect } from "react";

const DURACAO_MIN = 60;

const caixa = {
  background: "rgba(255,255,255,0.12)",
  borderRadius: 12,
  padding: 16,
  boxSizing: "border-box",
};

function Cartao({ icone, titulo, valor, extra }) {
  return (
    <div style={{ ...caixa, flex: "1 1 200px", minWidth: 180 }}>
      <div style={{ fontSize: 13, opacity: 0.8 }}>
        {icone} {titulo}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, margin: "6px 0 2px" }}>{valor}</div>
      {extra && <div style={{ fontSize: 13, opacity: 0.85 }}>{extra}</div>}
    </div>
  );
}

export default function DashboardAluno({ aluno, token, totalMateriais, onSair }) {
  const [aulas, setAulas] = useState(null); // null = a carregar
  const [agora, setAgora] = useState(Date.now());

  useEffect(() => {
    const nome = String(aluno?.nome || "").trim().toLowerCase();
    if (!nome) return;

    let ativo = true;
    const base = import.meta.env.VITE_API_URL || "";
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch(`${base}/api/aulas?aluno=${encodeURIComponent(nome)}`, { headers })
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((d) => {
        if (ativo) setAulas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        console.error("Erro ao carregar aulas do painel:", e);
        if (ativo) setAulas([]);
      });

    const relogio = setInterval(() => setAgora(Date.now()), 30000);
    return () => {
      ativo = false;
      clearInterval(relogio);
    };
  }, [aluno?.nome, token]);

  const lista = aulas || [];
  const concluidas = lista.filter((a) => a.concluida).length;

  // Próxima aula: não concluída e que ainda não terminou (igual à agenda)
  const proxima = lista
    .filter((a) => !a.concluida && new Date(a.data).getTime() + DURACAO_MIN * 60000 > agora)
    .sort((a, b) => new Date(a.data) - new Date(b.data))[0];

  const dataProxima = proxima
    ? new Date(proxima.data).toLocaleString("pt-PT", {
        timeZone: "Africa/Luanda",
        weekday: "long",
        day: "2-digit",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const progresso = lista.length ? Math.round((concluidas / lista.length) * 100) : 0;

  return (
    <div style={{ marginBottom: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Olá, {aluno.nome}!</h2>
          <p style={{ margin: "4px 0 0", opacity: 0.8 }}>O teu painel de aluno</p>
        </div>
        <button onClick={onSair}>Sair</button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
        <Cartao icone="🎓" titulo="Nível" valor={aluno.nivel_cefr || "—"} extra="CEFR" />
        <Cartao
          icone="📅"
          titulo="Próxima aula"
          valor={aulas === null ? "…" : proxima ? proxima.tema || "Aula" : "Sem aulas marcadas"}
          extra={dataProxima}
        />
        <Cartao
          icone="✅"
          titulo="Aulas concluídas"
          valor={aulas === null ? "…" : `${concluidas}/${lista.length}`}
        />
        <Cartao icone="📚" titulo="Materiais" valor={totalMateriais} extra="disponíveis" />
      </div>

      <div style={caixa}>
        <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 8 }}>Progresso das aulas</div>
        <div style={{ height: 10, borderRadius: 6, background: "rgba(255,255,255,0.2)" }}>
          <div
            style={{
              width: `${progresso}%`,
              height: "100%",
              borderRadius: 6,
              background: "#ffd27a",
              transition: "width .4s",
            }}
          />
        </div>
        <div style={{ fontSize: 13, marginTop: 6 }}>{progresso}% concluído</div>
      </div>
    </div>
  );
}
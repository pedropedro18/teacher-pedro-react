import { useState, useEffect } from "react";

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

  useEffect(() => {
    if (!token) return;
    fetch("/api/aulas", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setAulas(Array.isArray(d) ? d : []))
      .catch(() => setAulas([]));
  }, [token]);

  const agora = new Date();
  const lista = aulas || [];
  const concluidas = lista.filter((a) => a.concluida).length;
  const proxima = lista
    .filter((a) => !a.concluida && new Date(a.data) >= agora)
    .sort((a, b) => new Date(a.data) - new Date(b.data))[0];

  const dataProxima = proxima
    ? new Date(proxima.data).toLocaleString("pt-PT", {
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
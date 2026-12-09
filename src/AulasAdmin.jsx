import { useState, useEffect } from "react";

const headers = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export default function AulasAdmin({ alunos }) {
  const [nome, setNome] = useState("");
  const [aulas, setAulas] = useState([]);
  const [erro, setErro] = useState("");

  const carregar = async (n = nome) => {
    if (!n) return setAulas([]);
    try {
      const r = await fetch(`/api/aulas?aluno=${encodeURIComponent(n.toLowerCase())}`, {
        headers: headers(),
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      setAulas(await r.json());
      setErro("");
    } catch (e) {
      setErro(e.message);
    }
  };

  useEffect(() => {
    carregar();
  }, [nome]);

  const alternar = async (a) => {
    const r = await fetch(`/api/aulas/${a.id}/concluida`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({ concluida: !a.concluida }),
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      return alert(d.erro || "Não foi possível atualizar a aula.");
    }
    carregar();
  };

  return (
    <section style={{ marginTop: 24 }}>
      <h3>Aulas dos alunos</h3>
      <select value={nome} onChange={(e) => setNome(e.target.value)}>
        <option value="">Escolhe o aluno</option>
        {alunos.map((al) => (
          <option key={al.id} value={al.nome}>{al.nome}</option>
        ))}
      </select>
      {erro && <p style={{ color: "#ff8a8a" }}>{erro}</p>}
      {nome && aulas.length === 0 && !erro && <p>Sem aulas marcadas.</p>}
      {aulas.map((a) => (
        <div key={a.id} style={{ margin: "8px 0" }}>
          {a.concluida ? "✅ " : ""}
          {new Date(a.data).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" })} — {a.tema || "Aula"} ({a.nivel}){" "}
          <button onClick={() => alternar(a)}>
            {a.concluida ? "Desmarcar" : "Marcar como dada"}
          </button>
        </div>
      ))}
    </section>
  );
}
import { useState, useEffect } from "react";
import "./Biblioteca.css";

const API = import.meta.env.VITE_API_URL ?? "";
const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export default function Biblioteca() {
  const [materiais, setMateriais] = useState([]);
  const [filtro, setFiltro] = useState("");
  const [erro, setErro] = useState("");
  const [aEnviar, setAEnviar] = useState(false);
  const [form, setForm] = useState({ titulo: "", nivel: "A1", descricao: "" });
  const [ficheiro, setFicheiro] = useState(null);

  // AJUSTA: o nome da chave onde guardas o token do professor/admin
  const token = localStorage.getItem("token");

  const carregar = async () => {
    try {
      const url = `${API}/api/biblioteca${filtro ? `?nivel=${filtro}` : ""}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro);
      setMateriais(data);
      setErro("");
    } catch {
      setErro("Não foi possível carregar a biblioteca.");
    }
  };

  useEffect(() => {
    carregar();
  }, [filtro]);

  const atualizar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (!ficheiro) return setErro("Escolhe um ficheiro PDF.");
    setAEnviar(true);
    setErro("");

    const dados = new FormData();
    dados.append("titulo", form.titulo);
    dados.append("nivel", form.nivel);
    dados.append("descricao", form.descricao);
    dados.append("ficheiro", ficheiro);

    try {
      const res = await fetch(`${API}/api/biblioteca`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: dados,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Erro ao enviar.");
      setForm({ titulo: "", nivel: "A1", descricao: "" });
      setFicheiro(null);
      e.target.reset();
      carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setAEnviar(false);
    }
  };

  const apagar = async (id) => {
    if (!window.confirm("Apagar este material?")) return;
    await fetch(`${API}/api/biblioteca/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    carregar();
  };

  return (
    <section className="bib">
      <h1>Biblioteca digital</h1>
      <p className="bib-sub">Fichas, ebooks e materiais em PDF para estudares ao teu ritmo.</p>

      <div className="bib-filtros">
        <button className={!filtro ? "ativo" : ""} onClick={() => setFiltro("")}>
          Todos
        </button>
        {NIVEIS.map((n) => (
          <button key={n} className={filtro === n ? "ativo" : ""} onClick={() => setFiltro(n)}>
            {n}
          </button>
        ))}
      </div>

      {erro && <p className="bib-erro" role="alert">{erro}</p>}

      <div className="bib-grelha">
        {materiais.map((m) => (
          <article key={m.id} className="bib-cartao">
            <span className="bib-nivel">{m.nivel}</span>
            <h3>{m.titulo}</h3>
            {m.descricao && <p>{m.descricao}</p>}
            <div className="bib-acoes">
              <a
                href={`${API}/api/biblioteca/${m.id}/ficheiro`}
                target="_blank"
                rel="noopener noreferrer"
                className="bib-btn"
              >
                Abrir PDF
              </a>
              {token && (
                <button className="bib-apagar" onClick={() => apagar(m.id)}>
                  Apagar
                </button>
              )}
            </div>
          </article>
        ))}
        {!materiais.length && !erro && <p>Ainda não há materiais neste nível.</p>}
      </div>

      {token && (
        <form className="bib-form" onSubmit={enviar}>
          <h2>Adicionar material</h2>
          <input
            placeholder="Título"
            value={form.titulo}
            onChange={atualizar("titulo")}
            required
          />
          <select value={form.nivel} onChange={atualizar("nivel")}>
            {NIVEIS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <textarea
            placeholder="Descrição (opcional)"
            value={form.descricao}
            onChange={atualizar("descricao")}
          />
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFicheiro(e.target.files[0])}
          />
          <button type="submit" className="bib-btn" disabled={aEnviar}>
            {aEnviar ? "A enviar…" : "Enviar PDF"}
          </button>
        </form>
      )}
    </section>
  );
}
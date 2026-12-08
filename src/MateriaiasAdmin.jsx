import { useEffect, useState } from "react";

const NIVEIS = ["", "A1", "A2", "B1", "B2", "C1", "C2"];
const VAZIO = { titulo: "", descricao: "", link_pdf: "", link_video: "", nivel: "" };

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("tokenAdmin") || "";

export default function MateriaisAdmin() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(VAZIO);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");

  const headers = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  });

  const carregar = async () => {
    try {
      const r = await fetch("/api/materiais", { headers: headers() });
      if (!r.ok) throw new Error("Erro " + r.status);
      const d = await r.json();
      setLista(Array.isArray(d) ? d : []);
      setMsg("");
    } catch (e) {
      setMsg("Não foi possível carregar os materiais (" + e.message + ")");
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setMsg("");
    if (!form.titulo.trim()) {
      setMsg("O título é obrigatório.");
      return;
    }
    try {
      const r = await fetch(editId ? `/api/materiais/${editId}` : "/api/materiais", {
        method: editId ? "PUT" : "POST",
        headers: headers(),
        body: JSON.stringify(form),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMsg(d.erro || "Erro ao guardar (" + r.status + ")");
        return;
      }
      const eraEdicao = !!editId;
      setForm(VAZIO);
      setEditId(null);
      await carregar();
      setMsg(eraEdicao ? "Material atualizado." : "Material adicionado.");
    } catch (e) {
      setMsg("Erro de ligação: " + e.message);
    }
  };

  const editar = (m) => {
    setEditId(m.id);
    setForm({
      titulo: m.titulo || "",
      descricao: m.descricao || "",
      link_pdf: m.link_pdf || "",
      link_video: m.link_video || "",
      nivel: m.nivel || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const apagar = async (id) => {
    if (!window.confirm("Apagar este material?")) return;
    try {
      const r = await fetch(`/api/materiais/${id}`, {
        method: "DELETE",
        headers: headers(),
      });
      if (!r.ok) {
        setMsg("Erro ao apagar (" + r.status + ")");
        return;
      }
      carregar();
    } catch (e) {
      setMsg("Erro de ligação: " + e.message);
    }
  };

  const cancelar = () => {
    setEditId(null);
    setForm(VAZIO);
  };

  const secao = {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    width: "100%",
    flex: "0 0 100%",
    maxWidth: 640,
    boxSizing: "border-box",
    margin: "32px auto",
    textAlign: "left",
  };

  const campo = {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    marginBottom: 8,
    padding: 8,
  };

  const cartao = {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    background: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  };

  return (
    <section style={secao}>
      <h2 style={{ margin: "0 0 12px" }}>
        {editId ? "Editar material" : "Adicionar material"}
      </h2>

      <form
        onSubmit={guardar}
        style={{ display: "block", width: "100%", boxSizing: "border-box" }}
      >
        <input
          style={campo}
          placeholder="Título *"
          value={form.titulo}
          onChange={mudar("titulo")}
        />
        <textarea
          style={campo}
          placeholder="Descrição"
          rows={3}
          value={form.descricao}
          onChange={mudar("descricao")}
        />
        <input
          style={campo}
          placeholder="Link do PDF (Google Drive)"
          value={form.link_pdf}
          onChange={mudar("link_pdf")}
        />
        <input
          style={campo}
          placeholder="Link do vídeo (YouTube)"
          value={form.link_video}
          onChange={mudar("link_video")}
        />
        <select style={campo} value={form.nivel} onChange={mudar("nivel")}>
          {NIVEIS.map((n) => (
            <option key={n} value={n}>
              {n === "" ? "Todos os níveis" : n}
            </option>
          ))}
        </select>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">
            {editId ? "Guardar alterações" : "Adicionar material"}
          </button>
          {editId && (
            <button type="button" onClick={cancelar}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {msg && <p style={{ margin: "12px 0 0" }}>{msg}</p>}

      <h3 style={{ margin: "24px 0 12px" }}>Materiais ({lista.length})</h3>
      {lista.length === 0 && <p style={{ margin: 0 }}>Ainda não há materiais.</p>}
      {lista.map((m) => (
        <div key={m.id} style={cartao}>
          <strong>
            {m.titulo} {m.nivel ? `(${m.nivel})` : "(todos)"}
          </strong>
          {m.descricao && <p style={{ margin: "4px 0" }}>{m.descricao}</p>}
          <small>
            {m.link_pdf ? "PDF ✓ " : ""}
            {m.link_video ? "Vídeo ✓" : ""}
          </small>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={() => editar(m)}>Editar</button>
            <button onClick={() => apagar(m.id)}>Apagar</button>
          </div>
        </div>
      ))}
    </section>
  );
}
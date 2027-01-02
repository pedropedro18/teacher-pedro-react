import { useEffect, useState } from "react";

const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const TESTE_VAZIO = { titulo: "", nivel: "A2", competencia: "Grammar", nota_minima: 60, perguntas: [] };
const campo = { display: "block", width: "100%", margin: "4px 0 12px", padding: 8, boxSizing: "border-box" };

// "chave" identifica cada pergunta no ecrã; não é enviada para a API.
const paraFormulario = (q) => ({ ...q, chave: crypto.randomUUID(), linhas: (q.opcoes || []).join("\n") });

const paraApi = ({ chave, linhas, ...q }) => ({
  ...q,
  opcoes: (linhas || "").split("\n").map((s) => s.trim()).filter(Boolean),
});

function Campo({ rotulo, valor, onChange, as: Tag = "input", ...resto }) {
  return (
    <label>
      {rotulo}
      <Tag style={campo} value={valor ?? ""} onChange={(e) => onChange(e.target.value)} {...resto} />
    </label>
  );
}

export default function EditorTestes({ token }) {
  const [lista, setLista] = useState([]);
  const [teste, setTeste] = useState(null);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function pedir(url, opcoes = {}) {
    const r = await fetch("/api/testes" + url, {
      ...opcoes,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
    // Algumas respostas (por exemplo, ao apagar) podem vir sem corpo.
    const dados = await r.json().catch(() => null);
    if (!r.ok) throw new Error(dados?.erro || dados?.error || `Erro no pedido (${r.status})`);
    return dados;
  }

  async function executar(acao) {
    setMsg("");
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setMsg(e.message);
      window.alert(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const carregarLista = async () => setLista(await pedir(""));

  useEffect(() => {
    executar(carregarLista);
  }, [token]);

  const abrir = (id) =>
    executar(async () => {
      const t = await pedir(`/${id}/editar`);
      setTeste({ ...t, perguntas: t.perguntas.map(paraFormulario) });
    });

  const mudar = (chave, valor) => setTeste((t) => ({ ...t, [chave]: valor }));

  const mudarPergunta = (id, nome, valor) =>
    setTeste((t) => ({
      ...t,
      perguntas: t.perguntas.map((q) => (q.chave === id ? { ...q, [nome]: valor } : q)),
    }));

  const adicionarPergunta = () =>
    setTeste((t) => ({
      ...t,
      perguntas: [...t.perguntas, paraFormulario({ tipo: t.perguntas[0]?.tipo || "" })],
    }));

  const removerPergunta = (id) =>
    setTeste((t) => ({ ...t, perguntas: t.perguntas.filter((q) => q.chave !== id) }));

  const guardar = () =>
    executar(async () => {
      const resposta = await pedir(teste.id ? `/${teste.id}` : "", {
        method: teste.id ? "PUT" : "POST",
        body: JSON.stringify({ ...teste, perguntas: teste.perguntas.map(paraApi) }),
      });
      setTeste((t) => ({ ...t, id: resposta?.id ?? t.id }));
      await carregarLista();
      setMsg("Teste guardado.");
      window.alert("Teste guardado");
    });

  const apagar = () => {
    if (!window.confirm("Apagar este teste?")) return;
    executar(async () => {
      await pedir(`/${teste.id}`, { method: "DELETE" });
      setTeste(null);
      await carregarLista();
      setMsg("Teste apagado.");
    });
  };

  return (
      <section style={{ display: "block", maxWidth: 600, margin: "0 auto", padding: "120px 16px 16px" }}>
     <h2>Editar testes</h2>
      {lista.map((t) => (
        <button key={t.id} disabled={ocupado} onClick={() => abrir(t.id)}>
          {t.titulo} ({t.nivel})
        </button>
      ))}
      <button disabled={ocupado} onClick={() => { setMsg(""); setTeste(TESTE_VAZIO); }}>
        Novo teste
      </button>

      <p role="status">{msg}</p>

      {teste && (
        <div>
          <Campo rotulo="Título" valor={teste.titulo} onChange={(v) => mudar("titulo", v)} />
          <Campo rotulo="Competência" valor={teste.competencia} onChange={(v) => mudar("competencia", v)} />
          <Campo
            rotulo="Nota mínima (%)"
            type="number"
            min="0"
            max="100"
            valor={teste.nota_minima}
            onChange={(v) => mudar("nota_minima", v === "" ? "" : Number(v))}
          />

          <label>
            Nível
            <select style={campo} value={teste.nivel} onChange={(e) => mudar("nivel", e.target.value)}>
              {NIVEIS.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>

          {teste.perguntas.map((q, i) => {
            const props = (nome) => ({ valor: q[nome], onChange: (v) => mudarPergunta(q.chave, nome, v) });
            return (
              <fieldset key={q.chave}>
                <legend>Pergunta {i + 1}</legend>
                <Campo rotulo="Tipo (igual ao dos testes atuais)" {...props("tipo")} />
                <Campo rotulo="Enunciado" as="textarea" {...props("enunciado")} />
                <Campo rotulo="Opções, uma por linha (vazio = resposta escrita)" as="textarea" {...props("linhas")} />
                <Campo rotulo="Resposta certa (alternativas separadas por |)" {...props("resposta_certa")} />
                <Campo rotulo="Explicação" {...props("explicacao")} />
                <button onClick={() => removerPergunta(q.chave)}>Remover</button>
              </fieldset>
            );
          })}

          <button onClick={adicionarPergunta}>Adicionar pergunta</button>
          <button disabled={ocupado} onClick={guardar}>Guardar teste</button>
          {teste.id && <button disabled={ocupado} onClick={apagar}>Apagar teste</button>}
        </div>
      )}
    </section>
  );
}
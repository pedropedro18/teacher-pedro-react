import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "./TesteAluno.css";

// Rota: <Route path="/teste/:id" element={<TesteAluno />} />
// O nome do aluno vem da prop aluno ou de localStorage("aluno_nome") - ajusta à tua Área do Aluno.
export default function TesteAluno({ aluno: alunoProp }) {
  const { id } = useParams();
  const aluno = alunoProp || localStorage.getItem("aluno_nome") || "";

  const [teste, setTeste] = useState(null);
  const [respostas, setRespostas] = useState({});
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    setTeste(null);
    setResultado(null);
    setRespostas({});
    fetch(`/api/testes/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setTeste)
      .catch(() => setErro("Não foi possível carregar o teste."));
  }, [id]);

  const responder = (pid, valor) => setRespostas((r) => ({ ...r, [pid]: valor }));

  const enviar = async () => {
    setAEnviar(true);
    setErro("");
    try {
      const r = await fetch(`/api/testes/${id}/submeter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aluno, respostas }),
      });
      if (!r.ok) throw new Error();
      setResultado(await r.json());
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErro("Erro ao enviar o teste. Tenta outra vez.");
    } finally {
      setAEnviar(false);
    }
  };

  const refazer = () => {
    setResultado(null);
    setRespostas({});
  };

  if (erro && !teste) return <p className="teste-erro">{erro}</p>;
  if (!teste) return <p className="teste-info">A carregar...</p>;

  const porId = resultado
    ? Object.fromEntries(resultado.detalhes.map((d) => [d.id, d]))
    : {};
  const todasRespondidas = teste.perguntas.every((p) => (respostas[p.id] ?? "").trim() !== "");

  return (
    <div className="teste">
      <h2>
        {teste.competencia} {teste.nivel}: {teste.titulo}
      </h2>

      {resultado && (
        <div className={`teste-resultado ${resultado.aprovado ? "ok" : "falhou"}`}>
          <strong>{resultado.nota}%</strong>
          <span>
            {resultado.acertos} de {resultado.total} certas.{" "}
            {resultado.aprovado
              ? "Aprovado!"
              : `Precisas de ${resultado.nota_minima}% para passar. Revê os erros e tenta outra vez.`}
          </span>
        </div>
      )}

      {teste.perguntas.map((p, i) => {
        const d = porId[p.id];
        return (
          <div key={p.id} className={`teste-pergunta ${d ? (d.correta ? "certa" : "errada") : ""}`}>
            <p className="enunciado">
              {i + 1}. {p.enunciado}
            </p>

            {p.tipo === "multipla" ? (
              <div className="opcoes">
                {(p.opcoes || []).map((op) => (
                  <label key={op} className={respostas[p.id] === op ? "sel" : ""}>
                    <input
                      type="radio"
                      name={`p${p.id}`}
                      value={op}
                      disabled={!!resultado}
                      checked={respostas[p.id] === op}
                      onChange={() => responder(p.id, op)}
                    />
                    {op}
                  </label>
                ))}
              </div>
            ) : (
              <input
                type="text"
                className="campo"
                placeholder="Escreve a resposta"
                disabled={!!resultado}
                value={respostas[p.id] ?? ""}
                onChange={(e) => responder(p.id, e.target.value)}
              />
            )}

            {d && (
              <div className="feedback">
                {d.correta ? (
                  <span>Correto.</span>
                ) : (
                  <span>
                    Resposta certa: <strong>{d.resposta_certa}</strong>
                  </span>
                )}
                {d.explicacao && <small>{d.explicacao}</small>}
              </div>
            )}
          </div>
        );
      })}

      {erro && <p className="teste-erro">{erro}</p>}

      {resultado ? (
        <button className="teste-btn" onClick={refazer}>
          Refazer o teste
        </button>
      ) : (
        <button className="teste-btn" onClick={enviar} disabled={!todasRespondidas || aEnviar}>
          {aEnviar ? "A corrigir..." : "Submeter"}
        </button>
      )}
    </div>
  );
}
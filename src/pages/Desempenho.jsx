import { useEffect, useState } from "react";

export default function Desempenho() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("Token"); // ajuste a chave
    fetch("/api/desempenho", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setDados)
      .catch((s) => setErro(s === 401 ? "Sessão expirada. Entre de novo." : "Erro ao carregar."));
  }, []);

  if (erro) return <p>{erro}</p>;
  if (!dados) return <p>A carregar...</p>;

  return (
    
    <div>
      <h2 style={{ color: "yellow" }}>TESTE DESEMPENHO</h2>
      <h2>Desempenho dos alunos</h2>
      <table>
        <thead>
          <tr><th>Aluno</th><th>Tentativas</th><th>Média</th><th>Última</th></tr>
        </thead>
        <tbody>
          {dados.alunos.map((a) => (
            <tr key={a.id}>
              <td>{a.nome}</td>
              <td>{a.tentativas}</td>
              <td>{a.media != null ? `${a.media}%` : "—"}</td>
              <td>{a.ultimo ? new Date(a.ultimo).toLocaleDateString("pt-PT") : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Tópicos mais fracos</h3>
      <ul>
        {dados.topicosFracos.map((t) => (
          <li key={t.topico}>{t.topico}: {t.media}% ({t.tentativas} tentativas)</li>
        ))}
      </ul>
    </div>
  );
}
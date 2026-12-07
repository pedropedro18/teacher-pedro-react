const NIVEIS = [
  { id: "A1", nome: "Iniciante" },
  { id: "A2", nome: "Elementar" },
  { id: "B1", nome: "Intermédio" },
  { id: "B2", nome: "Intermédio-avançado" },
  { id: "C1", nome: "Avançado" },
  { id: "C2", nome: "Proficiente" },
];

export default function Percurso({ nivel = "A1", concluidas = 0, total = 0 }) {
  const nivelAtual = String(nivel).toUpperCase();
  const pct = total > 0 ? Math.round((concluidas / total) * 100) : 0;
  const idx = Math.max(0, NIVEIS.findIndex((n) => n.id === nivelAtual));
  const proximo = NIVEIS[idx + 1]
    ? `Próximo objetivo: ${NIVEIS[idx + 1].id}`
    : "Chegaste ao nível máximo. Parabéns!";

  return (
    <div id="percurso">
      <h2 className="percurso-titulo">🗺️ O meu percurso</h2>
      <ul className="percurso-lista">
        {NIVEIS.map((n, i) => {
          const estado = i < idx ? "feito" : i === idx ? "atual" : "por-fazer";
          const icone = i < idx ? "✅" : i === idx ? "📍" : "🔒";
          return (
            <li key={n.id} className={`percurso-etapa ${estado}`}>
              <span className="percurso-icone">{icone}</span>
              <strong>{n.id}</strong> <span>{n.nome}</span>
            </li>
          );
        })}
      </ul>
      <div className="percurso-barra">
        <div className="percurso-barra-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="percurso-texto">
        {pct}% do nível {nivelAtual} concluído ({concluidas}/{total} aulas)
      </p>
      <p className="percurso-texto">{proximo}</p>
    </div>
  );
}
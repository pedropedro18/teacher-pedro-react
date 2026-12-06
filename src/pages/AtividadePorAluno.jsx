import { useEffect, useState } from 'react';

const lerToken = () =>
  localStorage.getItem('tokenAdmin') ||
  localStorage.getItem('tokenProfessor') ||
  localStorage.getItem('token');

const chave = (nome) => String(nome || '').trim().toLowerCase();

function AtividadePorAluno({ alunos = [], submissoes = [] }) {
  const [resultados, setResultados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(null);

  useEffect(() => {
    const carregar = async () => {
      const token = lerToken();
      if (!token) {
        setErro('Sem sessão de professor. Sai e entra de novo.');
        setCarregando(false);
        return;
      }
      try {
        const res = await fetch('/api/resultados-testes', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const dados = await res.json();
        if (!res.ok || !Array.isArray(dados)) {
          setErro((dados && dados.erro) || `Erro ao carregar (${res.status}).`);
          return;
        }
        setResultados(dados);
      } catch (e) {
        console.error(e);
        setErro('Erro de ligação ao servidor.');
      } finally {
        setCarregando(false);
      }
    };
    carregar();
  }, []);

  // Junta tudo por nome do aluno (os testes só trazem o nome)
  const mapa = new Map();
  const obter = (nome, nivel) => {
    const k = chave(nome);
    if (!k) return null;
    if (!mapa.has(k)) mapa.set(k, { nome, nivel: nivel || '', testes: [], exercicios: [] });
    const item = mapa.get(k);
    if (!item.nivel && nivel) item.nivel = nivel;
    return item;
  };

  alunos.forEach((a) => obter(a.nome, a.nivel_cefr));
  resultados.forEach((r) => obter(r.aluno)?.testes.push(r));
  submissoes.forEach((s) => obter(s.aluno_nome)?.exercicios.push(s));

  const linhas = Array.from(mapa.values())
    .map((l) => {
      const media = l.testes.length
        ? Math.round(l.testes.reduce((soma, t) => soma + Number(t.nota || 0), 0) / l.testes.length)
        : null;
      const pendentes = l.exercicios.filter((e) => !e.corrigido).length;
      return { ...l, media, pendentes };
    })
    .sort((a, b) => b.pendentes - a.pendentes || a.nome.localeCompare(b.nome, 'pt'));

  const td = { padding: '8px' };

  if (carregando) return <p>A carregar atividade dos alunos...</p>;

  return (
    <div style={{ marginTop: '2rem' }}>
      <h2>Atividade por aluno ({linhas.length})</h2>
      {erro && <p style={{ color: '#ff8a8a' }}>{erro}</p>}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left' }}>
              <th style={td}>Aluno</th>
              <th style={td}>Nível</th>
              <th style={td}>Testes</th>
              <th style={td}>Exercícios escritos</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const k = chave(l.nome);
              const expandido = aberto === k;
              return (
                <FragmentoLinha key={k}>
                  <tr
                    onClick={() => setAberto(expandido ? null : k)}
                    style={{ borderTop: '1px solid #444', cursor: 'pointer' }}
                    aria-expanded={expandido}
                  >
                    <td style={td}>
                      <strong>{l.nome}</strong>
                    </td>
                    <td style={td}>{l.nivel || '—'}</td>
                    <td style={td}>
                      {l.testes.length === 0
                        ? 'Nenhum'
                        : `${l.testes.length} (média ${l.media}%)`}
                    </td>
                    <td style={td}>
                      {l.exercicios.length === 0 ? (
                        'Nenhum'
                      ) : (
                        <>
                          {l.exercicios.length}
                          {l.pendentes > 0 && (
                            <span style={{ color: '#ffd166' }}> ({l.pendentes} por corrigir)</span>
                          )}
                        </>
                      )}
                    </td>
                  </tr>

                  {expandido && (
                    <tr>
                      <td colSpan={4} style={{ ...td, background: 'rgba(0,0,0,0.2)' }}>
                        <h3 style={{ margin: '4px 0' }}>Testes</h3>
                        {l.testes.length === 0 ? (
                          <p>Ainda não fez nenhum teste.</p>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                            {l.testes.map((t) => (
                              <li key={t.id}>
                                {t.competencia}: {t.titulo} ({t.nivel}) — {t.nota}% ({t.acertos}/
                                {t.total}),{' '}
                                <span
                                  style={{ color: t.nota >= t.nota_minima ? '#7CFC00' : '#ff8a8a' }}
                                >
                                  {t.nota >= t.nota_minima ? 'Aprovado' : 'Não aprovado'}
                                </span>
                                , {new Date(t.criado_em).toLocaleString('pt-PT')}
                              </li>
                            ))}
                          </ul>
                        )}

                        <h3 style={{ margin: '12px 0 4px' }}>Exercícios escritos</h3>
                        {l.exercicios.length === 0 ? (
                          <p>Ainda não enviou nenhum exercício.</p>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                            {l.exercicios.map((e) => (
                              <li key={e.id}>
                                {e.titulo_exercicio} ({e.nivel}) —{' '}
                                {e.corrigido
                                  ? `corrigido, nota ${e.nota ?? '—'}`
                                  : 'por corrigir'}
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  )}
                </FragmentoLinha>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Agrupa as duas linhas (resumo + detalhe) sem warnings de key
function FragmentoLinha({ children }) {
  return <>{children}</>;
}

export default AtividadePorAluno;
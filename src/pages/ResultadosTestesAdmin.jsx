import { useEffect, useState } from 'react';

const lerToken = () =>
  localStorage.getItem('tokenAdmin') ||
  localStorage.getItem('tokenProfessor') ||
  localStorage.getItem('token');

function ResultadosTestesAdmin() {
  const [resultados, setResultados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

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

  if (carregando) return <p>A carregar resultados dos testes...</p>;

  return (
    <div style={{ marginTop: '2rem' }}>
      <h2>Resultados dos testes ({resultados.length})</h2>
      {erro && <p style={{ color: '#ff8a8a' }}>{erro}</p>}
      {!erro && resultados.length === 0 && <p>Nenhum teste feito por enquanto.</p>}

      {resultados.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th style={{ padding: '8px' }}>Aluno</th>
                <th style={{ padding: '8px' }}>Teste</th>
                <th style={{ padding: '8px' }}>Nota</th>
                <th style={{ padding: '8px' }}>Acertos</th>
                <th style={{ padding: '8px' }}>Estado</th>
                <th style={{ padding: '8px' }}>Data</th>
              </tr>
            </thead>
            <tbody>
              {resultados.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid #444' }}>
                  <td style={{ padding: '8px' }}>{r.aluno}</td>
                  <td style={{ padding: '8px' }}>
                    {r.competencia}: {r.titulo} ({r.nivel})
                  </td>
                  <td style={{ padding: '8px' }}>
                    <strong>{r.nota}%</strong>
                  </td>
                  <td style={{ padding: '8px' }}>
                    {r.acertos}/{r.total}
                  </td>
                  <td
                    style={{
                      padding: '8px',
                      color: r.nota >= r.nota_minima ? '#7CFC00' : '#ff8a8a',
                    }}
                  >
                    {r.nota >= r.nota_minima ? 'Aprovado' : 'Não aprovado'}
                  </td>
                  <td style={{ padding: '8px' }}>
                    {new Date(r.criado_em).toLocaleString('pt-PT')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ResultadosTestesAdmin;
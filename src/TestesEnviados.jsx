import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

// Ajusta se o teu login do aluno guardar o token com outro nome
const lerToken = () => localStorage.getItem('tokenAluno') || localStorage.getItem('token');

function TestesEnviados() {
  const [testes, setTestes] = useState([]);

  useEffect(() => {
    const token = lerToken();
    if (!token) return;
    const nome = localStorage.getItem('aluno_nome') || '';
    fetch(`/api/testes-atribuidos/meus?aluno=${encodeURIComponent(nome)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setTestes(Array.isArray(d) ? d : []))
      .catch(() => setTestes([]));
  }, []);

  // Sem testes enviados, a secção não aparece
  if (testes.length === 0) return null;

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <h2>Enviado pelo professor</h2>
      {testes.map((t) => (
        <div
          key={t.id}
          style={{
            background: 'rgba(255,255,255,0.12)',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '8px',
          }}
        >
          <strong>
            {t.competencia ? `${t.competencia}: ` : ''}
            {t.titulo} ({t.nivel})
          </strong>
          <p style={{ margin: '4px 0' }}>
            Enviado em {new Date(t.atribuido_em).toLocaleDateString('pt-PT')}
          </p>
          <Link to={`/teste/${t.teste_id}`}>Fazer teste</Link>
        </div>
      ))}
    </div>
  );
}

export default TestesEnviados;
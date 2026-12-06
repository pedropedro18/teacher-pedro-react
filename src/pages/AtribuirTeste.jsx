import { useEffect, useState } from 'react';

const lerToken = () =>
  localStorage.getItem('tokenAdmin') ||
  localStorage.getItem('tokenProfessor') ||
  localStorage.getItem('token');

const td = { padding: '8px' };

function AtribuirTeste({ alunos = [] }) {
  const [testes, setTestes] = useState([]);
  const [atribuicoes, setAtribuicoes] = useState([]);
  const [aluno, setAluno] = useState('');
  const [testeId, setTesteId] = useState('');
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${lerToken()}`,
  });

  async function carregar() {
    try {
      const [rt, ra] = await Promise.all([
        fetch('/api/testes', { headers: headers() }),
        fetch('/api/testes-atribuidos', { headers: headers() }),
      ]);
      const dt = await rt.json();
      const da = await ra.json();
      setTestes(Array.isArray(dt) ? dt : []);
      setAtribuicoes(Array.isArray(da) ? da : []);
      if (!ra.ok) setErro(da.erro || `Erro ao carregar (${ra.status}).`);
    } catch (e) {
      console.error(e);
      setErro('Erro de ligação ao servidor.');
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function atribuir() {
    if (!aluno || !testeId) {
      setErro('Escolhe o aluno e o teste.');
      return;
    }
    setAEnviar(true);
    setErro('');
    try {
      const res = await fetch('/api/testes-atribuidos', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ aluno, teste_id: testeId }),
      });
      const dados = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dados.erro || 'Erro ao atribuir');
      setTesteId('');
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setAEnviar(false);
    }
  }

  async function cancelar(id) {
    if (!window.confirm('Cancelar este teste enviado?')) return;
    await fetch(`/api/testes-atribuidos/${id}`, { method: 'DELETE', headers: headers() });
    carregar();
  }

  // Link do WhatsApp com o endereço do teste (assume Angola, +244, se vier sem indicativo)
  function linkWhatsapp(a) {
    const dados = alunos.find((x) => x.nome?.toLowerCase() === a.aluno?.toLowerCase());
    let tel = String(dados?.telefone || '').replace(/\D/g, '');
    if (!tel) return null;
    if (tel.length === 9) tel = '244' + tel;
    const texto = `Olá ${a.aluno}, tens um novo teste: ${a.titulo}. Faz aqui: ${window.location.origin}/teste/${a.teste_id}`;
    return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  }

  return (
    <div style={{ marginTop: '2rem' }}>
      <h2>Enviar teste a um aluno</h2>
      {erro && <p style={{ color: '#ff8a8a' }}>{erro}</p>}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <select value={aluno} onChange={(e) => setAluno(e.target.value)}>
          <option value="">Aluno</option>
          {alunos.map((a) => (
            <option key={a.id} value={a.nome}>
              {a.nome} {a.nivel_cefr ? `(${a.nivel_cefr})` : ''}
            </option>
          ))}
        </select>

        <select value={testeId} onChange={(e) => setTesteId(e.target.value)}>
          <option value="">Teste</option>
          {testes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.competencia ? `${t.competencia}: ` : ''}
              {t.titulo} {t.nivel ? `(${t.nivel})` : ''}
            </option>
          ))}
        </select>

        <button type="button" onClick={atribuir} disabled={aEnviar}>
          {aEnviar ? 'A enviar...' : 'Enviar teste'}
        </button>
      </div>

      {atribuicoes.length === 0 ? (
        <p>Nenhum teste enviado por enquanto.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th style={td}>Aluno</th>
                <th style={td}>Teste</th>
                <th style={td}>Enviado em</th>
                <th style={td}>Estado</th>
                <th style={td}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {atribuicoes.map((a) => {
                const wa = linkWhatsapp(a);
                return (
                  <tr key={a.id} style={{ borderTop: '1px solid #444' }}>
                    <td style={td}>{a.aluno}</td>
                    <td style={td}>
                      {a.titulo} ({a.nivel})
                    </td>
                    <td style={td}>{new Date(a.atribuido_em).toLocaleString('pt-PT')}</td>
                    <td style={{ ...td, color: a.feito ? '#7CFC00' : '#ffd166' }}>
                      {a.feito ? 'Feito' : 'Por fazer'}
                    </td>
                    <td style={td}>
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" style={{ color: '#7CFC00' }}>
                      WhatsApp

                        </a>
                      )}{' '}
                      <button type="button" onClick={() => cancelar(a.id)}>
                        Cancelar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AtribuirTeste;
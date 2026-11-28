import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Materiais() {
  const [materiais, setMateriais] = useState([]);
  const [erro, setErro] = useState('');
  const [aCarregar, setACarregar] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('tokenAluno');
    if (!token) {
      navigate('/Aluno');
      return;
    }

    fetch('/api/materiais/aluno', {
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          navigate('/Aluno');
          throw new Error('Sessão expirada');
        }
        if (!res.ok) throw new Error('Erro ao carregar materiais');
        return res.json();
      })
      .then(setMateriais)
      .catch((e) => setErro(e.message))
      .finally(() => setACarregar(false));
  }, [navigate]);

  if (aCarregar) return <p>A carregar...</p>;
  if (erro) return <p>{erro}</p>;
  if (materiais.length === 0) return <p>Ainda não há materiais.</p>;

  return (
    <div className="materiais">
      <h2>Materiais</h2>
      {materiais.map((m) => (
        <div key={m.id} className="material-card">
          <h3>
            {m.titulo} {m.nivel && <small>({m.nivel})</small>}
          </h3>
          {m.descricao && <p>{m.descricao}</p>}
          {m.link_pdf && (
            <a href={m.link_pdf} target="_blank" rel="noreferrer">PDF</a>
          )}{' '}
          {m.link_video && (
            <a href={m.link_video} target="_blank" rel="noreferrer">Vídeo</a>
          )}
        </div>
      ))}
    </div>
  );
}
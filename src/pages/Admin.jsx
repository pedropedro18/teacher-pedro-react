import React, { useEffect, useState } from 'react';
import './Admin.css';
import './AdminTabs.css';
import GestaoProfessores from '../GestaoProfessores';
import ResultadosTestesAdmin from './ResultadosTestesAdmin';
import AtividadePorAluno from './AtividadePorAluno';
import AtribuirTeste from './AtribuirTeste';
import MateriaisAdmin from '../MateriaisAdmin';
import InscricoesAdmin from './InscricoesAdmin';
import AulasAdmin from '../AulasAdmin';
import GestaoAdmins from '../GestaoAdmins';
import Admins from './Admins.jsx';

const API_URL = '/api/alunos';
const LOGIN_PATH = '/login';
const NIVEIS_CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const CAMPOS_VAZIOS = { nome: '', email: '', nivel_cefr: '', telefone: '' };

// Lê o payload do JWT (com padding base64 e suporte a UTF-8)
function lerPayloadToken() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    let b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    const json = decodeURIComponent(
      atob(b)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Aceita papel / role / perfil / tipo e normaliza para minúsculas
function getPapel() {
  const p = lerPayloadToken();
  if (!p) return null;
  return String(p.papel || p.role || p.perfil || p.tipo || '').trim().toLowerCase();
}

function isAdminPapel(papel) {
  return ['admin', 'administrador', 'administrator', 'superadmin'].includes(papel);
}

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { ...(options.headers || {}), ...getAuthHeaders() },
  });
  if (res.status === 401) {
    throw new Error('401: a API recusou o token. Faz login novamente.');
  }
  return res;
}

export default function Admin() {
  const isAdmin = isAdminPapel(getPapel());
  const isGestor = lerPayloadToken()?.gestor === true;
  const [aba, setAba] = useState('resumo');
  const [alunos, setAlunos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [semToken, setSemToken] = useState(false);
  const [form, setForm] = useState(CAMPOS_VAZIOS);
  const [editandoId, setEditandoId] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [busca, setBusca] = useState('');
  const [submissoes, setSubmissoes] = useState([]);
  const [notaTemp, setNotaTemp] = useState({});
  const [feedbackTemp, setFeedbackTemp] = useState({});

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setSemToken(true);
      setErro('SEM TOKEN: o login não guardou "token" no localStorage.');
      setCarregando(false);
      return;
    }
    buscarAlunos();
    carregarSubmissoes();
  }, []);

  async function buscarAlunos() {
    setCarregando(true);
    setErro('');
    try {
      const res = await apiFetch(API_URL);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.erro || `Falha ao carregar alunos (status ${res.status})`);
      }
      const data = await res.json();
      setAlunos(Array.isArray(data) ? data : []);
    } catch (err) {
      setErro(err.message);
      setAlunos([]);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarSubmissoes() {
    try {
      const res = await apiFetch('/api/submissoes');
      if (!res.ok) throw new Error(`Falha ao carregar submissões (status ${res.status})`);
      const data = await res.json();
      setSubmissoes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erro ao carregar submissões:', err);
      setSubmissoes([]);
    }
  }

  async function handleCorrigir(id) {
    try {
      const res = await apiFetch(`/api/submissoes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nota: notaTemp[id], feedback: feedbackTemp[id] }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.erro || data.error || 'Erro ao corrigir');
        return;
      }
      carregarSubmissoes();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function sugerirComIA(id, resposta, nivel) {
    try {
      const res = await apiFetch('/api/corrigir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: resposta, nivel }),
      });
      const dados = await res.json();
      if (dados.corrected_text) {
        setFeedbackTemp((prev) => ({ ...prev, [id]: dados.feedback }));
      }
    } catch (err) {
      setErro(err.message);
    }
  }

  async function apagarSubmissao(id) {
    if (!window.confirm('Tens a certeza que queres apagar esta submissão?')) return;
    try {
      const res = await apiFetch(`/api/submissoes/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.erro || data.error || 'Erro ao apagar submissão');
        return;
      }
      setSubmissoes((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setErro(err.message);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function iniciarEdicao(aluno) {
    setEditandoId(aluno.id);
    setForm({
      nome: aluno.nome || '',
      email: aluno.email || '',
      nivel_cefr: aluno.nivel_cefr || '',
      telefone: aluno.telefone || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(CAMPOS_VAZIOS);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.nome.trim() || !form.email.trim()) {
      setErro('Nome e email são obrigatórios');
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      const url = editandoId ? `${API_URL}/${editandoId}` : API_URL;
      const res = await apiFetch(url, {
        method: editandoId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.erro || data.error || 'Erro ao guardar aluno');
      }
      await buscarAlunos();
      cancelarEdicao();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function apagarAluno(id) {
    if (!window.confirm('Tens a certeza que queres apagar este aluno?')) return;
    setErro('');
    try {
      const res = await apiFetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao apagar aluno');
      setAlunos((prev) => prev.filter((a) => a.id !== id));
      if (editandoId === id) cancelarEdicao();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function definirPassword(id) {
    const password = window.prompt('Nova password para este aluno:');
    if (!password) return;
    setErro('');
    try {
      const res = await apiFetch(`${API_URL}/${id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) throw new Error('Erro ao definir password');
      alert('Password definida com sucesso!');
    } catch (err) {
      setErro(err.message);
    }
  }

  function sair() {
    localStorage.removeItem('token');
    window.location.href = LOGIN_PATH;
  }

  const termo = busca.toLowerCase();
  const alunosFiltrados = alunos.filter((a) =>
    [a.nome, a.email, a.nivel_cefr].some((v) => (v || '').toLowerCase().includes(termo))
  );
  const porCorrigir = submissoes.filter((s) => !s.corrigido).length;

  const abas = [
    ['resumo', 'Resumo'],
    ['alunos', 'Alunos'],
    ['inscricoes', 'Inscrições'],
    ['aulas', 'Aulas e materiais'],
    ['testes', 'Testes'],
    ['submissoes', `Submissões (${porCorrigir})`],
     ['admin' && isGestor && <GestaoAdmins />],
    ...(isAdmin ? [['professores', 'Professores']] : []),
    ...(isGestor ? [['admins', 'Admins']] : []),
  ];

  return (
    <div className="admin-page">
      <div className="admin-topo">
        <h1>{isAdmin ? 'Painel de Administração' : 'Painel do Professor'}</h1>
        <button type="button" onClick={sair} className="btn-cancelar">Sair</button>
      </div>

      <nav className="admin-abas">
        {abas.map(([id, nome]) => (
          <button
            key={id}
            type="button"
            className={aba === id ? 'ativa' : ''}
            onClick={() => setAba(id)}
          >
            {nome}
          </button>
        ))}
      </nav>

      {erro && (
        <div className="admin-erro">
          {erro}
          {semToken && <p><a href={LOGIN_PATH}>Ir para o login</a></p>}
        </div>
      )}

      {aba === 'resumo' && (
        <div className="admin-resumo">
          <button type="button" onClick={() => setAba('alunos')}>
            <strong>{carregando ? '...' : alunos.length}</strong>
            Alunos registados
          </button>
          <button type="button" onClick={() => setAba('submissoes')}>
            <strong>{porCorrigir}</strong>
            Submissões por corrigir
          </button>
        </div>
      )}

      {aba === 'alunos' && (
        <>
          <form onSubmit={handleSubmit} className="admin-form">
            <h2>{editandoId ? 'Editar aluno' : 'Adicionar novo aluno'}</h2>
            <div className="admin-form-grid">
              <input type="text" name="nome" placeholder="Nome" value={form.nome} onChange={handleChange} required />
              <input type="email" name="email" placeholder="Email" value={form.email} onChange={handleChange} required />
              <select name="nivel_cefr" value={form.nivel_cefr} onChange={handleChange}>
                <option value="">Nível CEFR</option>
                {NIVEIS_CEFR.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <input type="tel" name="telefone" placeholder="Telefone" value={form.telefone} onChange={handleChange} />
            </div>
            <div className="admin-form-botoes">
              <button type="submit" disabled={enviando}>
                {enviando ? 'A guardar...' : editandoId ? 'Guardar alterações' : 'Adicionar aluno'}
              </button>
              {editandoId && (
                <button type="button" onClick={cancelarEdicao} className="btn-cancelar">Cancelar</button>
              )}
            </div>
          </form>

          <div className="admin-lista-header">
            <h2>Alunos ({alunos.length})</h2>
            <input
              type="text"
              placeholder="Pesquisar por nome, email ou nível..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="admin-busca"
            />
          </div>

          {carregando ? (
            <p>A carregar alunos...</p>
          ) : alunosFiltrados.length === 0 ? (
            <p>Nenhum aluno encontrado.</p>
          ) : (
            <div className="admin-tabela-scroll">
              <table className="admin-tabela">
                <thead>
                  <tr><th>Nome</th><th>Email</th><th>Nível</th><th>Telefone</th><th>Ações</th></tr>
                </thead>
                <tbody>
                  {alunosFiltrados.map((aluno) => (
                    <tr key={aluno.id}>
                      <td>{aluno.nome}</td>
                      <td>{aluno.email}</td>
                      <td>{aluno.nivel_cefr}</td>
                      <td>{aluno.telefone}</td>
                      <td className="admin-acoes">
                        <button onClick={() => iniciarEdicao(aluno)}>Editar</button>
                        <button onClick={() => definirPassword(aluno.id)}>Definir password</button>
                        <button onClick={() => apagarAluno(aluno.id)} className="btn-apagar">Apagar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {aba === 'inscricoes' && <InscricoesAdmin />}

      {aba === 'aulas' && (
        <>
          <AulasAdmin alunos={alunos} />
          <MateriaisAdmin />
        </>
      )}

      {aba === 'testes' && (
        <>
          <AtribuirTeste alunos={alunos} />
          <ResultadosTestesAdmin />
          <AtividadePorAluno alunos={alunos} submissoes={submissoes} />
        </>
      )}

      {aba === 'submissoes' && (
        <div className="admin-submissoes">
          <h2>Submissões dos alunos ({submissoes.length})</h2>
          {submissoes.length === 0 ? (
            <p>Nenhuma submissão por enquanto.</p>
          ) : (
            <ul className="lista-submissoes-admin">
              {submissoes.map((s) => (
                <li key={s.id} className="submissao-item">
                  <p><strong>{s.aluno_nome}</strong> — {s.titulo_exercicio} ({s.nivel})</p>
                  <p className="submissao-resposta">Resposta: {s.resposta}</p>
                  {s.corrigido ? (
                    <p className="submissao-corrigida">
                      Nota: {s.nota ?? '—'} | Feedback: {s.feedback || 'sem comentário'}
                    </p>
                  ) : (
                    <div className="submissao-form-correcao">
                      <input
                        type="number"
                        placeholder="Nota"
                        value={notaTemp[s.id] ?? ''}
                        onChange={(e) => setNotaTemp({ ...notaTemp, [s.id]: e.target.value })}
                      />
                      <textarea
                        placeholder="Feedback"
                        value={feedbackTemp[s.id] ?? ''}
                        onChange={(e) => setFeedbackTemp({ ...feedbackTemp, [s.id]: e.target.value })}
                      />
                      <button onClick={() => sugerirComIA(s.id, s.resposta, s.nivel)}>Sugerir com IA</button>
                      <button onClick={() => handleCorrigir(s.id)}>Corrigir</button>
                    </div>
                  )}
                  <button onClick={() => apagarSubmissao(s.id)} className="btn-apagar">Apagar</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {aba === 'professores' && isAdmin && <GestaoProfessores />}
      {aba === 'admins' && isAdmin && <Admins />}
    </div>
  );
}
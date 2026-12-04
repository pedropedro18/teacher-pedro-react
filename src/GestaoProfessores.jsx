import { useEffect, useState } from 'react';

const H = () => ({ 'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function GestaoProfessores() {
  const [lista, setLista] = useState([]);
  const [f, setF] = useState({ nome: '', email: '', password: '' });

  const carregar = async () => {
    const r = await fetch('/api/professores', { headers: H() });
    setLista(r.ok ? await r.json() : []);
  };
  useEffect(() => { carregar(); }, []);

  async function criar(e) {
    e.preventDefault();
    const r = await fetch('/api/professores', { method: 'POST', headers: H(), body: JSON.stringify(f) });
    if (r.ok) { setF({ nome: '', email: '', password: '' }); carregar(); }
    else alert('Erro ao criar professor');
  }
  async function mudarPass(id) {
    const password = window.prompt('Nova palavra-passe:');
    if (!password) return;
    await fetch(`/api/professores/${id}/password`, { method: 'PUT', headers: H(), body: JSON.stringify({ password }) });
  }
  async function apagar(id) {
    if (!window.confirm('Eliminar este professor?')) return;
    await fetch(`/api/professores/${id}`, { method: 'DELETE', headers: H() });
    carregar();
  }

  return (
    <div className="admin-submissoes">
      <h2>Professores ({lista.length})</h2>
      <form onSubmit={criar} className="admin-form-grid">
        <input placeholder="Nome" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} required />
        <input type="email" placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required />
        <input type="password" placeholder="Palavra-passe" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required />
        <button type="submit">Criar professor</button>
      </form>
      <table className="admin-tabela">
        <thead><tr><th>Nome</th><th>Email</th><th>Ações</th></tr></thead>
        <tbody>
          {lista.map(p => (
            <tr key={p.id}>
              <td>{p.nome}</td><td>{p.email}</td>
              <td className="admin-acoes">
                <button onClick={() => mudarPass(p.id)}>Palavra-passe</button>
                <button className="btn-apagar" onClick={() => apagar(p.id)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
import { useEffect, useState } from 'react';

const vazio = { nome: '', email: '', password: '' };

export default function GestaoAdmins() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(vazio);
  const [erro, setErro] = useState('');

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
    return data;
  }

  const carregar = () => api('/api/admins').then(setLista).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);

  async function adicionar(e) {
    e.preventDefault();
    setErro('');
    try {
      await api('/api/admins', { method: 'POST', body: JSON.stringify(form) });
      setForm(vazio);
      carregar();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function remover(id) {
    if (!window.confirm('Remover este admin?')) return;
    try {
      await api(`/api/admins/${id}`, { method: 'DELETE' });
      carregar();
    } catch (err) {
      setErro(err.message);
    }
  }

  const mudar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div>
      <h2>Admins ({lista.length})</h2>
      {erro && <div className="admin-erro">{erro}</div>}
      <form onSubmit={adicionar} className="admin-form">
        <input name="nome" placeholder="Nome" value={form.nome} onChange={mudar} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={mudar} required />
        <input name="password" type="password" placeholder="Palavra-passe (mínimo 8)" value={form.password} onChange={mudar} required />
        <button type="submit">Adicionar admin</button>
      </form>
      <ul>
        {lista.map((a) => (
          <li key={a.id}>
            {a.nome} ({a.email}){' '}
            <button onClick={() => remover(a.id)} className="btn-apagar">Remover</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
import { useState } from 'react';
import Admin from './Admin';

function tokenValido() {
  try {
    const t = localStorage.getItem('token');
    if (!t) return false;
    const base64 = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const p = JSON.parse(atob(base64));
    return ['professor', 'admin'].includes(p.papel) && p.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function Professor() {
  const [logado, setLogado] = useState(tokenValido);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState('');

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    try {
      const r = await fetch('/api/professor/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const dados = await r.json();
      if (!r.ok) return setErro(dados.error || 'Credenciais inválidas');
      localStorage.setItem('token', dados.token);
      setLogado(true);
    } catch {
      setErro('Erro de ligação ao servidor');
    }
  }

  if (logado) return <Admin />;

  return (
    <div style={{ maxWidth: 360, margin: '120px auto', padding: 24, color: '#fff' }}>
      <h2>Área do Professor</h2>
      <form onSubmit={entrar} style={{ display: 'grid', gap: 12 }}>
        <input type="email" placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Palavra-passe" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {erro && <p style={{ color: '#ffb4b4' }}>{erro}</p>}
        <button type="submit">Entrar</button>
      </form>
    </div>
  );
}
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.error || 'Erro ao entrar');
        return;
      }

      const papel = String(data.papel || '').toLowerCase();

      localStorage.setItem('token', data.token);
      localStorage.setItem('papel', papel);
      localStorage.setItem('gestor', String(data.gestor === true));
      if (data.nome) localStorage.setItem('nome', data.nome);

const destinos = {
  aluno: '/aluno',
  admin: '/admin',
  professor: '/professor',
};

const destino = destinos[papel];
if (!destino) {
  `setErro(Papel desconhecido: ${papel});`
  return;
}
navigate(destino);
    } catch (err) {
      setErro('Erro de ligação ao servidor');
    }
  }

  return (
    <div className="login-container">
      <h1>Entrar</h1>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {erro && <p className="login-erro">{erro}</p>}
        <button type="submit">Entrar</button>
      </form>
    </div>
  );
}

export default Login;
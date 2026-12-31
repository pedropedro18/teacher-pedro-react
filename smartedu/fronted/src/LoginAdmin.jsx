import { useState } from "react";

const ROTA_LOGIN = "/api/login";

export default function LoginAdmin({ onEntrar }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");

  async function entrar(e) {
    e.preventDefault();
    setErro("");
    try {
      const res = await fetch(ROTA_LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha: password }),
      });
      const dados = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErro(dados.error || `Erro ${res.status} ao entrar`);
      } else if (dados.utilizador?.papel !== "admin") {
        setErro("Esta conta não é de administrador");
      } else {
        localStorage.setItem("tokenAdmin", dados.token);
        onEntrar(dados.token);
      }
    } catch {
      setErro("Sem ligação ao servidor");
    }
  }

  return (
    <form
      onSubmit={entrar}
      style={{ display: "grid", gap: 12, maxWidth: 320, margin: "60px auto" }}
    >
      <h1>Smartedu</h1>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Palavra-passe"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {erro && <p style={{ color: "red" }}>{erro}</p>}
      <button>Entrar</button>
    </form>
  );
}
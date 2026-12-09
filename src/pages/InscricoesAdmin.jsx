import React, { useEffect, useState } from 'react';

function headers() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function InscricoesAdmin() {
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  const [erro, setErro] = useState('');

  async function carregar() {
    try {
      const res = await fetch('/api/inscricoes', { headers: headers() });
      if (!res.ok) throw new Error(`Falha ao carregar inscrições (status ${res.status})`);
      const data = await res.json();
      setLista(Array.isArray(data) ? data : []);
      setErro('');
    } catch (e) {
      setErro(e.message);
    }
  }

  useEffect(() => { carregar(); }, []);

  async function marcarPago(id) {
    if (!window.confirm('Confirmar que o pagamento foi recebido?')) return;
    const res = await fetch(`/api/inscricoes/${id}/pagar`, { method: 'PUT', headers: headers() });
    if (!res.ok) { setErro('Erro ao marcar como pago'); return; }
    carregar();
  }

  const visiveis = lista.filter((i) => filtro === 'todas' || i.estado === filtro);

  return (
    <div className="admin-submissoes">
      <h2>Inscrições ({lista.length})</h2>
      <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
        <option value="todas">Todas</option>
        <option value="pendente">Pendentes</option>
        <option value="pago">Pagas</option>
      </select>
      {erro && <div className="admin-erro">{erro}</div>}
      {visiveis.length === 0 ? (
        <p>Nenhuma inscrição.</p>
      ) : (
        <table className="admin-tabela">
          <thead>
            <tr>
              <th>Referência</th><th>Nome</th><th>Email</th><th>Telefone</th>
              <th>Nível</th><th>Valor</th><th>Estado</th><th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((i) => (
              <tr key={i.id}>
                <td>{i.referencia}</td>
                <td>{i.nome}</td>
                <td>{i.email}</td>
                <td>{i.telefone}</td>
                <td>{i.nivel}</td>
                <td>{(i.valor_cents / 100).toFixed(2)} KZ</td>
                <td>{i.estado}</td>
                <td className="admin-acoes">
                  {i.estado !== 'pago' && (
                    <button onClick={() => marcarPago(i.id)}>Marcar como pago</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
import { useState } from 'react';
import './TeacherAssistant.css';
import ReactMarkdown from 'react-markdown';
export default function TeacherAssistant() {
  const [task, setTask] = useState('Criar teste');
  const [level, setLevel] = useState('A2');
  const [topic, setTopic] = useState('');
  const [out, setOut] = useState('');
  const [loading, setLoading] = useState(false);

  async function gerar() {
  setLoading(true);
  try {
    const r = await fetch('/api/teacher-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + localStorage.getItem('token'),
      },
      body: JSON.stringify({ task, level, topic }),
    });
    const d = await r.json();
    setOut(d.result || d.error || 'Sem resposta');
  } catch (e) {
    setOut('Erro: ' + e.message);
  } finally {
    setLoading(false);
  }
}
 return (
  <div className="teacher-assistant">
    <h2>Teacher Assistant</h2>

    <select value={task} onChange={e => setTask(e.target.value)}>
      <option>Criar teste</option>
      <option>Criar exercícios</option>
      <option>Criar plano de aula</option>
    </select>

    <select value={level} onChange={e => setLevel(e.target.value)}>
      {['A1', 'A2', 'B1', 'B2', 'C1'].map(l => (
        <option key={l}>{l}</option>
      ))}
    </select>

    <input
      placeholder="Tema (ex: Past Simple)"
      value={topic}
      onChange={e => setTopic(e.target.value)}
    />

    <button onClick={gerar} disabled={loading}>
      {loading ? 'Gerando...' : 'Gerar'}
    </button>

    <div className="resultado">
      <ReactMarkdown>{out}</ReactMarkdown>
    </div>
  </div>
);
}
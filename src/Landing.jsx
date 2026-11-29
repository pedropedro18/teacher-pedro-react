import { useState } from "react";
import "./Landing.css";

// Troca pelo teu número, com indicativo e sem + (ex.: 351912345678)
const WHATSAPP = "244923030010";

const NIVEIS = [
  { cod: "A1", nome: "Iniciante", desc: "Apresentações, verbo to be, números e frases do dia a dia.", semanas: "8 a 12 semanas" },
  { cod: "A2", nome: "Elementar", desc: "Rotinas, passado simples, compras e conversas curtas.", semanas: "8 a 12 semanas" },
  { cod: "B1", nome: "Intermédio", desc: "Contar experiências, dar opiniões e viajar com confiança.", semanas: "8 a 12 semanas" },
  { cod: "B2", nome: "Intermédio avançado", desc: "Debates, textos mais longos e inglês para o trabalho.", semanas: "8 a 12 semanas" },
  { cod: "C1", nome: "Avançado", desc: "Fluência, vocabulário preciso e escrita formal.", semanas: "8 a 12 semanas" },
  { cod: "C2", nome: "Proficiente", desc: "Domínio total da língua, nuances e preparação para exames.", semanas: "8 a 12 semanas" },
];

export default function Landing() {
  const [form, setForm] = useState({ nome: "", contacto: "", nivel: "A1", mensagem: "" });
  const [erro, setErro] = useState("");

  const atualizar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const escolherNivel = (cod) => {
    setForm((f) => ({ ...f, nivel: cod }));
    document.getElementById("inscricao")?.scrollIntoView({ behavior: "smooth" });
  };

  const enviar = (e) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.contacto.trim()) {
      setErro("Preenche o nome e o contacto para te podermos responder.");
      return;
    }
    setErro("");
    const texto =
      `Olá, quero inscrever-me nas aulas de inglês.\n` +
      `Nome: ${form.nome}\nContacto: ${form.contacto}\nNível: ${form.nivel}` +
      (form.mensagem ? `\nMensagem: ${form.mensagem}` : "");
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };

  return (
    <div className="lp">
        <h1 style={{ color: "red", background: "#fff", padding: 20 }}>TESTE LANDING</h1>
      {/* Hero */}
      <div className="lp-hero" id="inicio">
        <div className="lp-wrap">
          <div>
            <span className="lp-selo">✓ Ensino certificado Maple Bear</span>
            <h1>Aprenda inglês com o Teacher Pedro</h1>
            <p className="lp-sub">
              Aulas para todos os níveis, do A1 ao C2, adaptadas ao teu ritmo e aos teus objetivos.
            </p>
            <div className="lp-acoes">
              <a className="lp-btn lp-btn-amarelo" href="#inscricao">Inscrever-me</a>
              <a className="lp-btn lp-btn-contorno" href="#cursos">Ver cursos</a>
            </div>
          </div>
          <div className="lp-resumo" aria-label="Resumo do curso">
            <div><strong>A1 a C2</strong><span>Percurso completo</span></div>
            <div><strong>8 a 12 semanas</strong><span>Por nível</span></div>
            <div><strong>100%</strong><span>Aulas personalizadas</span></div>
          </div>
        </div>
      </div>

      {/* Apresentação */}
      <section className="lp-secao" id="apresentacao">
        <div className="lp-wrap lp-sobre">
          <div>
            <h2>Um professor, um plano feito para ti</h2>
            <p>
              O Teacher Pedro ensina inglês com formação certificada Maple Bear. Cada aluno começa com um
              ponto de partida claro e segue um plano por níveis, com explicações simples em português
              e muita prática em inglês.
            </p>
            <p>
              Tens vídeos, fichas em PDF e exercícios na Área do Aluno para estudar entre as aulas.
            </p>
          </div>
          <ul className="lp-pontos">
            <li><b>Aulas personalizadas</b><span>O conteúdo acompanha o teu nível e o teu objetivo.</span></li>
            <li><b>Materiais sempre à mão</b><span>Vídeos, PDF e exercícios na Área do Aluno.</span></li>
            <li><b>Do zero à fluência</b><span>Seis níveis, de A1 a C2, com progressão clara.</span></li>
          </ul>
        </div>
      </section>

      {/* Cursos */}
      <section className="lp-secao lp-cursos" id="cursos">
        <div className="lp-wrap">
          <h2>Cursos por nível</h2>
          <p className="lp-intro">Escolhe o teu nível e inscreve-te. Não sabes qual é? Indica-o na inscrição e ajudamos-te a descobrir.</p>
          <ul className="lp-niveis">
            {NIVEIS.map((n) => (
              <li className="lp-nivel" key={n.cod}>
                <span className="lp-cod">{n.cod}</span>
                <div>
                  <h3>{n.nome}</h3>
                  <p>{n.desc}</p>
                </div>
                <span className="lp-duracao">{n.semanas}</span>
                <button className="lp-btn lp-btn-azul" onClick={() => escolherNivel(n.cod)}>
                  Inscrever no {n.cod}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Como funciona */}
      <section className="lp-secao" id="como-funciona">
        <div className="lp-wrap">
          <h2>Como funciona a inscrição</h2>
          <p className="lp-intro">Três passos simples para começares.</p>
          <ol className="lp-passos">
            <li><h3>Preenche a inscrição</h3><p>Diz-nos o teu nome, contacto e o nível que pretendes.</p></li>
            <li><h3>Falamos contigo</h3><p>Respondemos no WhatsApp para confirmar o nível e combinar o horário.</p></li>
            <li><h3>Começas a aprender</h3><p>Recebes acesso à Área do Aluno e marcas a primeira aula.</p></li>
          </ol>
        </div>
      </section>

      {/* Inscrição */}
      <section className="lp-secao lp-inscricao" id="inscricao">
        <div className="lp-wrap">
          <div>
            <h2>Inscreve-te hoje</h2>
            <p className="lp-intro">
              Preenche o formulário e a tua mensagem segue diretamente para o WhatsApp do Teacher Pedro.
            </p>
          </div>
          <form className="lp-form" onSubmit={enviar} noValidate>
            <label>
              Nome completo
              <input value={form.nome} onChange={atualizar("nome")} autoComplete="name" />
            </label>
            <label>
              WhatsApp ou email
              <input value={form.contacto} onChange={atualizar("contacto")} autoComplete="email" />
            </label>
            <label>
              Nível
              <select value={form.nivel} onChange={atualizar("nivel")}>
                {NIVEIS.map((n) => (
                  <option key={n.cod} value={n.cod}>{n.cod} – {n.nome}</option>
                ))}
                <option value="Não sei">Não sei o meu nível</option>
              </select>
            </label>
            <label>
              Mensagem (opcional)
              <textarea value={form.mensagem} onChange={atualizar("mensagem")} />
            </label>
            {erro && <p className="lp-erro" role="alert">{erro}</p>}
            <button type="submit" className="lp-btn lp-btn-azul">Enviar inscrição</button>
            <p className="lp-nota">Vais abrir o WhatsApp com a mensagem já escrita. Só tens de enviar.</p>
          </form>
        </div>
      </section>

      <footer className="lp-rodape">
        <div className="lp-wrap">Teacher Pedro – Aulas de Inglês</div>
      </footer>
    </div>
  );
}
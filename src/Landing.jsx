import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Landing.css";
import Contacto from "./pages/Contacto";

// WhatsApp do Teacher Pedro (indicativo, sem +). Usado para enviar o comprovativo.
const WHATSAPP = "244923030010";
const API = import.meta.env.VITE_API_URL ?? "";

// Usado no formulário de inscrição e nos botões da secção de cursos
const NIVEIS = [
  { cod: "A1", nome: "Iniciante" },
  { cod: "A2", nome: "Elementar" },
  { cod: "B1", nome: "Intermédio" },
  { cod: "B2", nome: "Intermédio avançado" },
  { cod: "C1", nome: "Avançado" },
  { cod: "C2", nome: "Proficiente" },
];

const FORM_INICIAL = {
  nome: "",
  email: "",
  telefone: "",
  nivel: "A1",
  mensagem: "",
  website: "", // honeypot: fica escondido
};

export default function Landing() {
  const [form, setForm] = useState(FORM_INICIAL);
  const [erro, setErro] = useState("");
  const [estado, setEstado] = useState("idle"); // idle | enviando | ok
  const [pagamento, setPagamento] = useState(null);
  const [jaExistia, setJaExistia] = useState(false);
  const [copiado, setCopiado] = useState("");
  const { hash } = useLocation();

  // Quando a página abre com #inscricao (vindo de /cursos), desce até à secção
  useEffect(() => {
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }, 50);
    }
  }, [hash]);

  const atualizar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (estado === "enviando") return;

    if (!form.nome.trim() || !form.email.trim()) {
      setErro("Preenche o nome e o email para podermos confirmar a tua inscrição.");
      return;
    }

    setErro("");
    setEstado("enviando");

    try {
      const res = await fetch(`${API}/api/inscricoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErro(data.erro || "Não foi possível enviar. Tenta novamente.");
        setEstado("idle");
        return;
      }

      setPagamento(data.pagamento || null);
      setJaExistia(Boolean(data.jaExistia));
      setEstado("ok");
    } catch {
      setErro("Sem ligação ao servidor. Verifica a internet e tenta novamente.");
      setEstado("idle");
    }
  };

  const copiar = async (chave, texto) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(chave);
      setTimeout(() => setCopiado(""), 1500);
    } catch {
      /* o utilizador pode copiar à mão */
    }
  };

  const novaInscricao = () => {
    setForm(FORM_INICIAL);
    setPagamento(null);
    setJaExistia(false);
    setEstado("idle");
  };

  const linkComprovativo = pagamento
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
        `Olá, fiz a transferência da inscrição ${pagamento.referencia}. Envio o comprovativo.\nNome: ${form.nome}`
      )}`
    : "";

  const dadosPagamento = pagamento
    ? [
        ["iban", "IBAN", pagamento.iban],
        ["titular", "Titular", pagamento.titular],
        ["valor", "Valor", `${pagamento.valor} ${pagamento.moeda || ""}`.trim()],
        ["referencia", "Referência", pagamento.referencia],
      ]
    : [];

  return (
    <div className="lp">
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
              <Link className="lp-btn lp-btn-contorno" to="/cursos?vista=programa">Ver cursos</Link>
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
      <section className="lp-secao" id="sobre">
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
          <h2>Cursos do A1 ao C2</h2>
          <p className="lp-intro">
            Seis níveis, com durações de 8 a 12 semanas. Vê os detalhes e os preços de cada um.
          </p>
          <div className="lp-niveis">
            {NIVEIS.map((n) => (
              <Link key={n.cod} to="/cursos?vista=programa" className="lp-nivel-chip">
                {n.cod} · {n.nome}
              </Link>
            ))}
          </div>
          <Link className="lp-btn lp-btn-azul" to="/cursos?vista=precos">Ver cursos e preços</Link>
        </div>
      </section>

      {/* Como funciona */}
      <section className="lp-secao" id="como-funciona">
        <div className="lp-wrap">
          <h2>Como funciona a inscrição</h2>
          <p className="lp-intro">Três passos simples para começares.</p>
          <ol className="lp-passos">
            <li><h3>Preenche a inscrição</h3><p>Diz-nos o teu nome, email e o nível que pretendes.</p></li>
            <li><h3>Faz a transferência</h3><p>Recebes o IBAN e uma referência. Depois envias o comprovativo no WhatsApp.</p></li>
            <li><h3>Começas a aprender</h3><p>Confirmamos o pagamento, damos-te acesso à Área do Aluno e marcamos a primeira aula.</p></li>
          </ol>
        </div>
      </section>

      {/* Inscrição */}
      <section className="lp-secao lp-inscricao" id="inscricao">
        <div className="lp-wrap">
          <div>
            <h2>{estado === "ok" ? "Inscrição recebida" : "Inscreve-te hoje"}</h2>
            <p className="lp-intro">
              {estado === "ok"
                ? "Falta só o pagamento para confirmares a tua vaga."
                : "Preenche o formulário e recebes os dados para pagar por transferência bancária."}
            </p>
          </div>

          {estado === "ok" ? (
            <div className="lp-form lp-sucesso">
              {jaExistia && (
                <p className="lp-nota">
                  Já tinhas uma inscrição pendente com este email. Estes são os dados para pagar.
                </p>
              )}

              {pagamento && (
                <dl className="lp-pagamento">
                  {dadosPagamento.map(([chave, rotulo, valor]) => (
                    <div key={chave} className="lp-pagamento-linha">
                      <dt>{rotulo}</dt>
                      <dd>{valor}</dd>
                      <button type="button" onClick={() => copiar(chave, String(valor))}>
                        {copiado === chave ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  ))}
                </dl>
              )}

              <p className="lp-nota">
                Usa a referência na descrição da transferência. Depois envia o comprovativo no WhatsApp.
              </p>

              <a className="lp-btn lp-btn-azul" href={linkComprovativo} target="_blank" rel="noopener noreferrer">
                Enviar comprovativo no WhatsApp
              </a>
              <button type="button" className="lp-btn lp-btn-contorno" onClick={novaInscricao}>
                Fazer outra inscrição
              </button>
            </div>
          ) : (
            <form className="lp-form" onSubmit={enviar} noValidate>
              <label>
                Nome completo
                <input value={form.nome} onChange={atualizar("nome")} autoComplete="name" />
              </label>
              <label>
                Email
                <input type="email" value={form.email} onChange={atualizar("email")} autoComplete="email" />
              </label>
              <label>
                WhatsApp (opcional)
                <input type="tel" value={form.telefone} onChange={atualizar("telefone")} autoComplete="tel" />
              </label>
              <label>
                Nível
                <select value={form.nivel} onChange={atualizar("nivel")}>
                  {NIVEIS.map((n) => (
                    <option key={n.cod} value={n.cod}>{n.cod} – {n.nome}</option>
                  ))}
                  <option value="nao-sei">Não sei o meu nível</option>
                </select>
              </label>
              <label>
                Mensagem (opcional)
                <textarea value={form.mensagem} onChange={atualizar("mensagem")} maxLength={1000} />
              </label>

              {/* Honeypot: escondido de pessoas, bots preenchem */}
              <input
                name="website"
                value={form.website}
                onChange={atualizar("website")}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: "absolute", left: "-9999px" }}
              />

              {erro && <p className="lp-erro" role="alert">{erro}</p>}

              <button type="submit" className="lp-btn lp-btn-azul" disabled={estado === "enviando"}>
                {estado === "enviando" ? "A enviar…" : "Enviar inscrição"}
              </button>
              <p className="lp-nota">Depois de enviares, mostramos o IBAN e a referência para pagares.</p>
            </form>
          )}
        </div>
      </section>

      {/* Contacto */}
      <div className="lp-contacto">
        <Contacto />
      </div>

      <footer className="lp-rodape">
        <div className="lp-wrap">Teacher Pedro – Aulas de Inglês</div>
      </footer>
    </div>
  );
}
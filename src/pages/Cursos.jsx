import { Link, useSearchParams } from "react-router-dom";
import useScrollAnimation from "./pages/hooks/useScrollAnimation";

const NIVEIS = [
  {
    id: 'a1', label: 'A1', nome: 'Iniciante', duracao: '8 semanas', preco: '15.000',
    objetivo: 'Apresentar-te, cumprimentar e usar frases básicas do dia a dia.',
    conteudos: ['Alfabeto e pronúncia', 'Verbo to be', 'Números, cores e família', 'Rotina diária'],
  },
  {
    id: 'a2', label: 'A2', nome: 'Elementar', duracao: '8 semanas', preco: '15.000',
    objetivo: 'Falar de rotina, compras e passado simples.',
    conteudos: ['Present simple e continuous', 'Past simple', 'Compras e restaurantes', 'Direções e transportes'],
  },
  {
    id: 'b1', label: 'B1', nome: 'Intermédio', duracao: '10 semanas', preco: '18.000',
    objetivo: 'Conversar sobre temas conhecidos e contar experiências.',
    conteudos: ['Present perfect', 'Futuro (will e going to)', 'Condicionais 0 e 1', 'Conversação sobre viagens e trabalho'],
  },
  {
    id: 'b2', label: 'B2', nome: 'Intermédio Alto', duracao: '10 semanas', preco: '18.000', destaque: true,
    objetivo: 'Dar opiniões, debater e compreender textos mais complexos.',
    conteudos: ['Condicionais 2 e 3', 'Voz passiva', 'Discurso indireto', 'Debates e escrita de emails formais'],
  },
  {
    id: 'c1', label: 'C1', nome: 'Avançado', duracao: '12 semanas', preco: '22.000',
    objetivo: 'Expressar-te com fluência em contextos profissionais.',
    conteudos: ['Estruturas avançadas', 'Phrasal verbs e idioms', 'Apresentações e reuniões', 'Escrita académica e profissional'],
  },
  {
    id: 'c2', label: 'C2', nome: 'Proficiente', duracao: '12 semanas', preco: '22.000',
    objetivo: 'Dominar o inglês com precisão e naturalidade.',
    conteudos: ['Nuances e registo de linguagem', 'Compreensão de textos literários', 'Argumentação avançada', 'Preparação para exames (IELTS, Cambridge)'],
  },
];

export default function Cursos() {
  const [ref, isVisible] = useScrollAnimation();
  const [params] = useSearchParams();
  const vistaPrecos = params.get("vista") === "precos";

  return (
    <section
      ref={ref}
      id="cursos"
      className={`courses ${isVisible ? 'fade-in-visible' : 'fade-in-hidden'}`}
    >
      <h2>{vistaPrecos ? "Cursos e preços" : "Cursos disponíveis"}</h2>
      <p className="courses-subtitle">
        {vistaPrecos
          ? "Vê quanto custa cada nível e inscreve-te."
          : "Escolhe o teu nível segundo o CEFR e vê o que vais aprender."}
      </p>

      <div className="course-grid">
        {NIVEIS.map((nivel) => (
          <div
            key={nivel.id}
            className={`course-card ${nivel.destaque ? 'course-card--destaque' : ''}`}
          >
            {nivel.destaque && <span className="course-badge">Mais procurado</span>}
            <span className="course-nivel">{nivel.label}</span>
            <h3>{nivel.nome}</h3>
            <span className="course-duracao">{nivel.duracao}</span>

            {vistaPrecos ? (
              <>
                <span className="course-preco">
                  A partir de <strong>Kz {nivel.preco}</strong>/mês
                </span>
                <Link to="/#inscricao" className="btn-primary">Inscrever</Link>
              </>
            ) : (
              <>
                <p className="course-objetivo">{nivel.objetivo}</p>
                <ul className="course-conteudos">
                  {nivel.conteudos.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <Link to="/cursos?vista=precos" className="btn-primary">Ver preço</Link>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
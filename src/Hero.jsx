export default function Hero() {
  return (
    <section id="inicio" className="hero">
      <div className="hero-content">
        <span className="hero-badge">✓ Professor com formação Maple Bear</span>

        <h1 className="hero-title">SmartEdu</h1>

        <p className="hero-subtitle">
          Aprende, pratica e evolui. Inglês do A1 ao C2, Excel e
          programação com o Teacher Pedro.
        </p>

        <div className="hero-buttons">
          <a href="/#inscricao" className="btn-primary">Inscrever-me</a>
          <a href="/login" className="btn-secondary">Entrar</a>
        </div>
      </div>

      <div className="hero-card">
        <div className="hero-stat">
          <span className="hero-stat-number">A1 → C2</span>
          <span className="hero-stat-label">Percurso de inglês</span>
        </div>
        <div className="hero-stat">
          <span className="hero-stat-number">8-12 semanas</span>
          <span className="hero-stat-label">Por nível de inglês</span>
        </div>
        <div className="hero-stat">
          <span className="hero-stat-number">3 áreas</span>
          <span className="hero-stat-label">Inglês, Excel e programação</span>
        </div>
      </div>
    </section>
  );
}
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './header-additions.css';

// Ajusta os itens (linhas 10-15 do teu ficheiro)
const RESOURCES = [
  { label: 'Materiais', path: '/materiais' },
  { label: 'Agenda', path: '/agenda' },
];

const NAV = [
  { id: 'inicio', label: 'Início' },
  { id: 'sobre', label: 'Sobre' },
  { id: 'contacto', label: 'Contacto' },
];

export default function Header() {
  const [active, setActive] = useState('inicio');
  const [open, setOpen] = useState(false);
  const [resOpen, setResOpen] = useState(false);
  const resRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const closeAll = () => {
    setOpen(false);
    setResOpen(false);
  };

  const scrollToId = (id) => {
    if (id === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Fecha o dropdown de recursos ao clicar fora
  useEffect(() => {
    const onClickOutside = (e) => {
      if (resRef.current && !resRef.current.contains(e.target)) {
        setResOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Depois de navegar para a Home, faz o scroll pedido
  useEffect(() => {
    const id = location.state?.scrollTo;
    if (location.pathname === '/' && id) {
      const t = setTimeout(() => scrollToId(id), 150);
      return () => clearTimeout(t);
    }
  }, [location]);

  const handleNavClick = (id) => (e) => {
    e.preventDefault();
    closeAll();
    setActive(id);

    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: id } });
    } else {
      scrollToId(id);
    }
  };

  const handleResClick = (path) => (e) => {
    e.preventDefault();
    closeAll();
    setActive('recursos');
    navigate(path);
  };

  return (
    <header className="header">
      <a href="/" className="logo" onClick={handleNavClick('inicio')}>
        Pedro Tomás
      </a>

      <button
        className="menu-toggle"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ☰
      </button>

      <nav className={`nav ${open ? 'open' : ''}`}>
        {NAV.map(({ id, label }) => (
          <a
            key={id}
            href={id === 'contacto' ? '/contacto' : `/#${id}`}
            className={active === id ? 'active' : ''}
            onClick={handleNavClick(id)}
          >
            {label}
          </a>
        ))}

        <div className="dropdown" ref={resRef}>
          <button
            className={active === 'recursos' ? 'active' : ''}
            aria-expanded={resOpen}
            onClick={() => setResOpen(!resOpen)}
          >
            Recursos ▾
          </button>

          {resOpen && (
            <ul className="dropdown-menu">
              {RESOURCES.map(({ label, path }) => (
                <li key={path}>
                  <a href={path} onClick={handleResClick(path)}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>
    </header>
  );
}
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';

const LINKS = [
  { id: 'inicio', label: 'Início' },
  { id: 'inscricao', label: 'Contacto' },
];

const RESOURCES = [
  { to: '/exercicios-ingles', label: 'Exercícios' },
  { to: '/exercicios-temas', label: 'Temas' },
  { to: '/fichas', label: 'Fichas' },
  { to: '/aulas', label: 'Aulas' },
];

const NOMES_PAPEL = {
  admin: 'Admin',
  professor: 'Professor',
  aluno: 'Aluno',
};

export default function Header() {
  const [active, setActive] = useState('inicio');
  const [open, setOpen] = useState(false);
  const [resOpen, setResOpen] = useState(false);
  const resRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const papel = localStorage.getItem('papel');

  const closeAll = () => {
    setOpen(false);
    setResOpen(false);
  };

  const sair = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('papel');
    closeAll();
    navigate('/login');
  };

  const handleNavClick = (id) => (e) => {
    e.preventDefault();
    closeAll();

    if (id === 'cursos' || id === 'contacto') {
      navigate('/' + id);
      return;
    }

    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: id } });
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onClick = (e) => {
      if (resRef.current && !resRef.current.contains(e.target)) {
        setResOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    const target = location.state?.scrollTo;
    if (location.pathname === '/' && target) {
      const timer = setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, location.state]);

  useEffect(() => {
    if (location.pathname !== '/') {
      setActive('');
      return;
    }

    const sections = LINKS.map((l) => document.getElementById(l.id));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );

    sections.forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  const resourceActive = RESOURCES.some((r) =>
    location.pathname.startsWith(r.to)
  );

  return (
    <header className={`site-header ${open ? 'open' : ''}`}>
      <Link to="/" className="logo" onClick={closeAll}>
        Tp
      </Link>

      <nav>
        <ul>
          {LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={link.id === 'cursos' || link.id === 'contacto' ? `/${link.id}` : `/#${link.id}`}
                className={active === link.id ? 'active' : ''}
                onClick={handleNavClick(link.id)}
              >
                {link.label}
              </a>
            </li>
          ))}

          <li>
            <Link to="/blog" onClick={closeAll}>
              Blog
            </Link>
          </li>

          <li className={`dropdown ${resOpen ? 'open' : ''}`} ref={resRef}>
            <button
              type="button"
              className={`dropdown-toggle ${resourceActive ? 'active' : ''}`}
              onClick={() => setResOpen(!resOpen)}
              aria-haspopup="true"
              aria-expanded={resOpen}
            >
              Recursos <span className="caret">▾</span>
            </button>
            <ul className="dropdown-menu">
              {RESOURCES.map((r) => (
                <li key={r.to}>
                  <Link to={r.to} onClick={closeAll}>
                    {r.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>

          {papel === 'admin' && (
            <li>
              <Link to="/admin" onClick={closeAll}>
                Admin
              </Link>
            </li>
          )}

          {(papel === 'professor' || papel === 'admin') && (
            <li>
              <Link to="/professor" onClick={closeAll}>
                Área do Professor
              </Link>
            </li>
          )}

          {papel === 'aluno' && (
            <li>
              <Link to="/aluno" onClick={closeAll}>
                Área do Aluno
              </Link>
            </li>
          )}

          {papel ? (
            <li>
              <button type="button" className="dropdown-toggle" onClick={sair}>
                Sair ({NOMES_PAPEL[papel] || papel})
              </button>
            </li>
          ) : (
            <li>
              <Link to="/login" onClick={closeAll}>
                Entrar
              </Link>
            </li>
          )}
        </ul>
      </nav>

      <button
        className="menu-toggle"
        onClick={() => setOpen(!open)}
        aria-label="Abrir menu"
        aria-expanded={open}
      >
        ☰
      </button>
    </header>
  );
}
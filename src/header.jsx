import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';

const SECTIONS = [
  { id: 'inicio', label: 'Início' },
  { id: 'inscricao', label: 'Inscrição' },
  { id: 'contacto', label: 'Contacto' },
];

const RESOURCES = [
  { to: '/exercicios-ingles', label: 'Exercícios' },
  { to: '/exercicios-temas', label: 'Temas' },
  { to: '/biblioteca', label: 'Biblioteca' },
];

const ROLE_LABELS = {
  admin: 'Admin',
  professor: 'Professor',
  aluno: 'Aluno',
};

/* ---------- Helpers ---------- */

const readRole = () => {
  try {
    return localStorage.getItem('papel');
  } catch {
    return null;
  }
};

const clearSession = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('papel');
  } catch {
    /* ignora erros de storage */
  }
};

const scrollToId = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/* ---------- Hooks ---------- */

// Papel do utilizador: atualiza a cada rota e quando outro separador muda o storage
function useRole() {
  const location = useLocation();
  const [role, setRole] = useState(readRole);

  useEffect(() => {
    setRole(readRole());
  }, [location.key]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'papel' || e.key === null) setRole(readRole());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return [role, setRole];
}

// Chama o handler quando se clica fora do elemento
function useClickOutside(ref, handler) {
  useEffect(() => {
    const onMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [ref, handler]);
}

// Devolve o id da secção visível; tenta de novo se as secções ainda não existirem
function useActiveSection(ids, enabled) {
  const [active, setActive] = useState(ids[0] ?? '');

  useEffect(() => {
    if (!enabled) {
      setActive('');
      return;
    }

    const MAX_RETRIES = 10;
    let observer;
    let timer;
    let retries = 0;

    const observe = () => {
      const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);

      if (elements.length < ids.length && retries < MAX_RETRIES) {
        retries += 1;
        timer = setTimeout(observe, 100);
        return;
      }

     observer = new IntersectionObserver(
  (entries) => {
    const visiveis = entries
      .filter((e) => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (visiveis.length) setActive(visiveis[0].target.id);
  },
  { rootMargin: '-40% 0px -55% 0px' }
     );
      elements.forEach((el) => observer.observe(el));
    };

    observe();

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [ids, enabled]);

  return active;
}

/* ---------- Componente ---------- */

const SECTION_IDS = SECTIONS.map((s) => s.id);

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [role, setRole] = useRole();

  const dropdownRef = useRef(null);
  const toggleRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const active = useActiveSection(SECTION_IDS, isHome);

  const closeAll = useCallback(() => {
    setMenuOpen(false);
    setResourcesOpen(false);
  }, []);

  const closeResources = useCallback(() => setResourcesOpen(false), []);

  useClickOutside(dropdownRef, closeResources);

  // Fecha os menus ao mudar de rota
  useEffect(closeAll, [location.pathname, closeAll]);

  // Escape fecha o dropdown (devolvendo o foco ao botão) e o menu mobile
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (resourcesOpen) {
        setResourcesOpen(false);
        toggleRef.current?.focus();
      }
      if (menuOpen) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [resourcesOpen, menuOpen]);

  // Scroll para a secção pedida depois de navegar para "/"
  const scrollTarget = location.state?.scrollTo;
  useEffect(() => {
    if (!isHome || !scrollTarget) return;
    const timer = setTimeout(() => scrollToId(scrollTarget), 50);
    return () => clearTimeout(timer);
  }, [isHome, scrollTarget]);

  const handleSectionClick = (id) => (e) => {
    e.preventDefault();
    closeAll();
    if (isHome) {
      scrollToId(id);
    } else {
      navigate('/', { state: { scrollTo: id } });
    }
  };

  const handleLogout = () => {
    clearSession();
    setRole(null);
    closeAll();
    navigate('/login');
  };

  const isResourceActive = RESOURCES.some((r) => location.pathname.startsWith(r.to));
  const isStaff = role === 'professor' || role === 'admin';

  return (
    <header className={`site-header ${menuOpen ? 'open' : ''}`}>
      <Link to="/" className="logo" onClick={closeAll}>
        SmartEdu
      </Link>

      <nav>
        <ul>
          {SECTIONS.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`/#${id}`}
                className={active === id ? 'active' : ''}
                onClick={handleSectionClick(id)}
              >
                {label}
              </a>
            </li>
          ))}

          <li>
            <Link to="/blog" onClick={closeAll}>
              Blog
            </Link>
          </li>

          <li className={`dropdown ${resourcesOpen ? 'open' : ''}`} ref={dropdownRef}>
            <button
              ref={toggleRef}
              type="button"
              className={`dropdown-toggle ${isResourceActive ? 'active' : ''}`}
              onClick={() => setResourcesOpen((v) => !v)}
              aria-haspopup="true"
              aria-expanded={resourcesOpen}
            >
              Recursos <span className="caret">▾</span>
            </button>
            <ul className="dropdown-menu">
              {RESOURCES.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} onClick={closeAll}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>

     {role === 'admin' && (
  <li>
    <Link to="/admin" onClick={closeAll}>
      {localStorage.getItem('gestor') === 'true' ? 'Gestor' : 'Admin'}
    </Link>
  </li>
)}

 {isStaff && localStorage.getItem('gestor') !== 'true' && (
  <>
    <li>
      <Link to="/professor" onClick={closeAll}>Área do Professor</Link>
    </li>
    <li>
      <Link to="/professor/teacher-assistant" onClick={closeAll}>Teacher Assistant</Link>
    </li>
  </>
)}

          {role === 'aluno' && (
            <li>
              <Link to="/aluno" onClick={closeAll}>
                Área do Aluno
              </Link>
            </li>
          )}

          <li>
            {role ? (
              <button type="button" className="dropdown-toggle" onClick={handleLogout}>
                Sair ({role === 'admin' && localStorage.getItem('gestor') === 'true' ? 'Gestor' : ROLE_LABELS[role] || role})
              </button>
            ) : (
              <Link to="/login" onClick={closeAll}>
                Entrar
              </Link>
            )}
          </li>
        </ul>
      </nav>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Abrir menu"
        aria-expanded={menuOpen}
      >
        ☰
      </button>
    </header>
  );
}
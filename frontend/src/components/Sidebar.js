import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CHURCH_NAME, SLOGAN_PARTS } from '../config';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';
import {
  MINISTRY_AREA_LINKS,
  SECRETARIA_PORTAL_LINKS,
  SIDEBAR_THEME_KEYS,
  areaLabel,
  escalaPathForArea,
} from '../ministryNav';

/** Links da seção “Igreja (geral)” no menu admin. */
const ADMIN_GERAL_LINKS = [
  { to: '/app/calendario', label: 'Calendário' },
  { to: '/app/conheca', label: 'Conheça-nos' },
  { to: '/app/acao-social', label: 'Ação social' },
  { to: '/app/celulas', label: 'Células' },
  { to: '/app/missoes', label: 'Missões' },
  { to: '/app/lideres', label: 'Líderes' },
  { to: '/app/ajude-nos', label: 'Ajude-nos' },
  { to: '/app/secretaria', label: 'Portal da secretaria' },
  { to: '/app/escala', label: 'Escala (todas as áreas)' },
];

function parseAreaFromPath(to) {
  try {
    const u = new URL(to, window.location.origin);
    if (!u.pathname.includes('/app/escala')) return undefined;
    const a = u.searchParams.get('area');
    return a && String(a).trim() ? String(a).trim() : null;
  } catch {
    return undefined;
  }
}

/** Páginas abertas a visitantes (comunidade). */
const NAV_COMMUNITY = [
  { to: '/app/calendario', label: 'Calendário' },
  { to: '/app/conheca', label: 'Conheça-nos' },
  { to: '/app/acao-social', label: 'Ação social' },
  { to: '/app/celulas', label: 'Células' },
  { to: '/app/missoes', label: 'Missões' },
  { to: '/app/coreografia', label: 'Coreografia (dança)' },
  { to: '/app/lideres', label: 'Líderes' },
  { to: '/app/ajude-nos', label: 'Ajude-nos' },
];

/** Extras após login. Relatórios permanece em `/app/relatorios` mas fora do menu lateral. */
const NAV_AUTHENTICATED = [{ to: '/app/escala', label: 'Escala' }];

const ROLE_LABELS = {
  ADMIN: 'Administrador',
  LEADER: 'Líder de Ministério',
  MEMBER: 'Membro',
  lider_MinisterioDança: 'Líder · Ministério de Dança',
};

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export default function Sidebar({ onRequestClose, sidebarExpanded = true } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    nome,
    role,
    areas,
    activeArea,
    isAdmin,
    canPatrimony,
    canRelatoriosPage,
    canSecretariaPortal,
    logout,
    setActiveArea,
    photoUrl,
  } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState('login');
  const [ministryMenuOpen, setMinistryMenuOpen] = useState(false);
  const ministryDropdownRef = useRef(null);
  const pathCloseRanOnceRef = useRef(false);
  /** Acordeão do menu lateral — só admin (`null` = tudo fechado). */
  const [adminNavOpenKey, setAdminNavOpenKey] = useState(null);
  const [narrowViewport, setNarrowViewport] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
  );

  const areaList = useMemo(() => (Array.isArray(areas) ? areas : []), [areas]);
  const hasMinistryAreas = areaList.length > 0;

  /** Navegação de visitante. */
  const guestNavLinks = useMemo(() => NAV_COMMUNITY, []);

  /** Utilizador autenticado (não admin): links principais + cauda (patrimônio, relatórios). Atalhos da secretaria vão no bloco dedicado. */
  const memberNavParts = useMemo(() => {
    if (!isAuthenticated || isAdmin) return null;
    const main = [...NAV_COMMUNITY, ...NAV_AUTHENTICATED];
    if (areaList.includes('MIN_LOUVOR')) {
      main.push({ to: '/app/banco-de-musicas', label: 'Banco de músicas (Louvor)' });
    }
    const patrimonyLabel = canPatrimony ? 'Itens da igreja (patrimônio)' : 'Pedido ao patrimônio';
    const tail = [{ to: '/app/patrimonio', label: patrimonyLabel }];
    if (canRelatoriosPage) {
      tail.push({ to: '/app/admin/relatorios', label: 'Relatórios' });
    }
    return { main, tail };
  }, [isAuthenticated, isAdmin, canPatrimony, canRelatoriosPage, areaList]);

  const adminAdministrationLinks = useMemo(() => {
    const patrimonyLabel = canPatrimony ? 'Itens da igreja (patrimônio)' : 'Pedido ao patrimônio';
    const links = [{ to: '/app/patrimonio', label: patrimonyLabel }];
    if (canRelatoriosPage) {
      links.push({ to: '/app/admin/relatorios', label: 'Relatórios' });
    }
    links.push(
      { to: '/app/admin/visao-geral', label: 'Visão geral (admin)' },
      { to: '/app/admin/usuarios', label: 'Gestão de usuários' }
    );
    return links;
  }, [canPatrimony, canRelatoriosPage]);

  const adminMinistryLinks = useCallback(
    (code) => {
      const out = [{ to: escalaPathForArea(code), label: 'Escala deste ministério' }];
      if (code === 'MIN_DANCA') {
        out.push({ to: '/app/coreografia', label: 'Coreografias' });
      }
      if (code === 'MIN_LOUVOR') {
        out.push({ to: '/app/banco-de-musicas', label: 'Banco de músicas' });
      }
      if (code === 'CDL_SECRETARIA') {
        out.push({ to: '/app/secretaria', label: 'Portal da secretaria' });
        SECRETARIA_PORTAL_LINKS.forEach((l) => out.push({ to: l.to, label: l.label }));
      }
      return out;
    },
    []
  );

  const onAdminSidebarLinkClick = useCallback(
    (to) => {
      setAdminNavOpenKey(null);
      const area = parseAreaFromPath(to);
      if (area != null) {
        setActiveArea(area);
      } else if (String(to).startsWith('/app/escala')) {
        setActiveArea(null);
      } else if (String(to) === '/app/secretaria') {
        setActiveArea('CDL_SECRETARIA');
      }
    },
    [setActiveArea]
  );

  const toggleAdminNavGroup = useCallback((key) => {
    setAdminNavOpenKey((prev) => (prev === key ? null : key));
  }, []);

  const isSidebarLinkActive = useCallback(
    (to) => {
      const t = String(to);
      if (t.includes('?')) {
        return `${location.pathname}${location.search}` === t;
      }
      if (t === '/app/escala') {
        return location.pathname === '/app/escala' && location.search === '';
      }
      return location.pathname === t;
    },
    [location.pathname, location.search]
  );

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setAdminNavOpenKey(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isAuthenticated, isAdmin]);

  const onEscala = location.pathname === '/app/escala';
  const areaQuery = onEscala ? new URLSearchParams(location.search).get('area') : null;
  const effectiveArea = areaQuery || activeArea || null;

  const dockLinks = isAdmin
    ? [{ code: null, short: 'Todos', label: 'Todos', emoji: '◇', dockMod: 'todos' }, ...MINISTRY_AREA_LINKS]
    : MINISTRY_AREA_LINKS.filter((l) => areaList.includes(l.code));

  const showMinistryDock = isAuthenticated && (isAdmin || hasMinistryAreas);

  const selectArea = useCallback(
    (code) => {
      if (!isAdmin && code != null && !areaList.includes(code)) {
        return;
      }
      setActiveArea(code);
      if (location.pathname === '/app/escala') {
        navigate(code == null ? '/app/escala' : escalaPathForArea(code), { replace: true });
      }
      setMinistryMenuOpen(false);
    },
    [setActiveArea, location.pathname, navigate, isAdmin, areaList]
  );

  useEffect(() => {
    if (!ministryMenuOpen) return undefined;
    const onDocMouseDown = (e) => {
      const el = ministryDropdownRef.current;
      if (el && !el.contains(e.target)) {
        setMinistryMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMinistryMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [ministryMenuOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 768px)');
    const fn = () => setNarrowViewport(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const onRequestCloseRef = useRef(onRequestClose);
  useEffect(() => {
    onRequestCloseRef.current = onRequestClose;
  }, [onRequestClose]);

  const narrowViewportRef = useRef(narrowViewport);
  useEffect(() => {
    narrowViewportRef.current = narrowViewport;
  }, [narrowViewport]);

  useEffect(() => {
    if (!pathCloseRanOnceRef.current) {
      pathCloseRanOnceRef.current = true;
      return undefined;
    }
    if (!narrowViewportRef.current) return undefined;
    onRequestCloseRef.current?.();
  }, [location.pathname, location.search]);

  const isDockItemActive = (code) => {
    if (code == null) {
      return isAdmin && !effectiveArea;
    }
    if (effectiveArea === code) return true;
    return (
      !areaQuery
      && !activeArea
      && areaList.length === 1
      && areaList[0] === code
    );
  };

  const currentAreaDescription = useMemo(() => {
    if (!isAuthenticated) return '';
    if (isAdmin) {
      return effectiveArea ? `Ministério: ${areaLabel(effectiveArea)}` : 'Visão geral (todas as áreas)';
    }
    if (hasMinistryAreas) {
      const label = effectiveArea ? areaLabel(effectiveArea) : areaLabel(areaList[0]);
      return label ? `Ministério: ${label}` : '';
    }
    return ROLE_LABELS[role] || role || '';
  }, [isAuthenticated, isAdmin, hasMinistryAreas, effectiveArea, areaList, role]);

  /** Texto do botão do seletor de ministério (cadastro / filtro da escala). */
  const ministryDockTriggerSummary = useMemo(() => {
    if (!isAuthenticated) return 'Ministérios';
    if (effectiveArea) return areaLabel(effectiveArea) || String(effectiveArea);
    if (isAdmin) return 'Todas as áreas';
    if (hasMinistryAreas && areaList[0]) return areaLabel(areaList[0]) || areaList[0];
    return 'Ministérios';
  }, [isAuthenticated, effectiveArea, isAdmin, hasMinistryAreas, areaList]);

  const sidebarTheme = useMemo(() => {
    if (!isAuthenticated) return SIDEBAR_THEME_KEYS.GUEST;
    if (effectiveArea) {
      const known = MINISTRY_AREA_LINKS.some((l) => l.code === effectiveArea);
      const allowed = isAdmin || areaList.includes(effectiveArea);
      if (known && allowed) return effectiveArea;
    }
    if (isAdmin) return SIDEBAR_THEME_KEYS.ADMIN_ALL;
    if (hasMinistryAreas) return areaList[0];
    return SIDEBAR_THEME_KEYS.NEUTRAL;
  }, [isAuthenticated, effectiveArea, isAdmin, hasMinistryAreas, areaList]);

  return (
    <>
      <aside
        className="sidebar"
        data-sidebar-area={sidebarTheme}
        aria-hidden={sidebarExpanded ? undefined : true}
      >
        <div className="sidebar-header-row">
          <Link to="/" className="sidebar-brand sidebar-brand-link">
            <img src="/church-logo.png" alt="" className="sidebar-logo" />
            <div>
              <strong>{CHURCH_NAME}</strong>
              <p className="sidebar-slogan">{SLOGAN_PARTS.join(' · ')}</p>
            </div>
          </Link>
          {typeof onRequestClose === 'function' && (
            <button
              type="button"
              className="sidebar-collapse-btn"
              aria-label="Esconder menu lateral"
              title="Esconder menu lateral"
              onClick={onRequestClose}
            >
              <span className="sidebar-collapse-btn-icon" aria-hidden="true">
                ⟨⟨
              </span>
            </button>
          )}
        </div>

        <nav
          className={`sidebar-nav${isAuthenticated && isAdmin ? ' sidebar-nav--admin-groups' : ''}`}
          aria-label={isAuthenticated && isAdmin ? 'Menu por ministério' : 'Navegação principal'}
        >
          {isAuthenticated && isAdmin ? (
            <>
              <div className="sidebar-admin-group">
                <button
                  type="button"
                  className={`sidebar-admin-group-trigger${adminNavOpenKey === 'geral' ? ' is-open' : ''}`}
                  aria-expanded={adminNavOpenKey === 'geral'}
                  aria-controls="sidebar-admin-panel-geral"
                  id="sidebar-admin-trigger-geral"
                  onClick={() => toggleAdminNavGroup('geral')}
                >
                  <span className="sidebar-admin-group-title">Igreja (geral)</span>
                  <span className="sidebar-admin-group-chevron" aria-hidden="true">
                    {adminNavOpenKey === 'geral' ? '▲' : '▼'}
                  </span>
                </button>
                {adminNavOpenKey === 'geral' && (
                  <div className="sidebar-admin-group-panel" id="sidebar-admin-panel-geral" role="region">
                    {ADMIN_GERAL_LINKS.map((l) => (
                      <NavLink
                        key={l.to}
                        to={l.to}
                        onClick={() => onAdminSidebarLinkClick(l.to)}
                        className={
                          isSidebarLinkActive(l.to) ? 'nav-link nav-link--nested active' : 'nav-link nav-link--nested'
                        }
                      >
                        {l.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>

              {MINISTRY_AREA_LINKS.map((m) => (
                <div key={m.code} className="sidebar-admin-group">
                  <button
                    type="button"
                    className={`sidebar-admin-group-trigger sidebar-admin-group-trigger--${m.dockMod}${
                      adminNavOpenKey === m.code ? ' is-open' : ''
                    }`}
                    aria-expanded={adminNavOpenKey === m.code}
                    aria-controls={`sidebar-admin-panel-${m.code}`}
                    id={`sidebar-admin-trigger-${m.code}`}
                    onClick={() => toggleAdminNavGroup(m.code)}
                  >
                    <span className="sidebar-admin-group-emoji" aria-hidden="true">
                      {m.emoji}
                    </span>
                    <span className="sidebar-admin-group-title">{m.label}</span>
                    <span className="sidebar-admin-group-chevron" aria-hidden="true">
                      {adminNavOpenKey === m.code ? '▲' : '▼'}
                    </span>
                  </button>
                  {adminNavOpenKey === m.code && (
                    <div
                      className="sidebar-admin-group-panel"
                      id={`sidebar-admin-panel-${m.code}`}
                      role="region"
                      aria-labelledby={`sidebar-admin-trigger-${m.code}`}
                    >
                      {adminMinistryLinks(m.code).map((l) => (
                        <NavLink
                          key={l.to}
                          to={l.to}
                          onClick={() => onAdminSidebarLinkClick(l.to)}
                          className={
                            isSidebarLinkActive(l.to) ? 'nav-link nav-link--nested active' : 'nav-link nav-link--nested'
                          }
                        >
                          {l.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="sidebar-admin-group">
                <button
                  type="button"
                  className={`sidebar-admin-group-trigger${adminNavOpenKey === 'admin' ? ' is-open' : ''}`}
                  aria-expanded={adminNavOpenKey === 'admin'}
                  aria-controls="sidebar-admin-panel-admin"
                  id="sidebar-admin-trigger-admin"
                  onClick={() => toggleAdminNavGroup('admin')}
                >
                  <span className="sidebar-admin-group-title">Administração</span>
                  <span className="sidebar-admin-group-chevron" aria-hidden="true">
                    {adminNavOpenKey === 'admin' ? '▲' : '▼'}
                  </span>
                </button>
                {adminNavOpenKey === 'admin' && (
                  <div className="sidebar-admin-group-panel" id="sidebar-admin-panel-admin" role="region">
                    {adminAdministrationLinks.map((l) => (
                      <NavLink
                        key={l.to}
                        to={l.to}
                        onClick={() => onAdminSidebarLinkClick(l.to)}
                        className={
                          isSidebarLinkActive(l.to) ? 'nav-link nav-link--nested active' : 'nav-link nav-link--nested'
                        }
                      >
                        {l.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : !isAuthenticated ? (
            guestNavLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                {l.label}
              </NavLink>
            ))
          ) : (
            <>
              {(memberNavParts?.main || []).map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  {l.label}
                </NavLink>
              ))}
              {canSecretariaPortal ? (
                <div className="sidebar-secretaria-group" aria-labelledby="sidebar-secretaria-heading">
                  <p id="sidebar-secretaria-heading" className="sidebar-secretaria-label">
                    Secretaria
                  </p>
                  <NavLink
                    to="/app/secretaria"
                    className={({ isActive }) =>
                      isActive ? 'nav-link nav-link--secretaria-portal active' : 'nav-link nav-link--secretaria-portal'
                    }
                  >
                    Portal da secretaria
                  </NavLink>
                  {SECRETARIA_PORTAL_LINKS.map((l) => (
                    <NavLink
                      key={`sec-${l.to}`}
                      to={l.to}
                      className={({ isActive }) =>
                        isActive ? 'nav-link nav-link--nested active' : 'nav-link nav-link--nested'
                      }
                    >
                      {l.label}
                    </NavLink>
                  ))}
                </div>
              ) : null}
              {(memberNavParts?.tail || []).map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  {l.label}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {showMinistryDock && (
          <div
            className="sidebar-ministry-dock sidebar-ministry-dock--below-nav"
            aria-label="Ministérios do seu cadastro"
          >
            <span className="sidebar-ministry-dock-label">Área da escala (cadastro)</span>
            <div className="ministry-dock-dropdown" ref={ministryDropdownRef}>
              <button
                type="button"
                className={`ministry-dock-link ministry-dock-trigger${ministryMenuOpen ? ' is-open' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={ministryMenuOpen}
                aria-controls="sidebar-ministry-menu"
                id="sidebar-ministry-trigger"
                title="Abre a lista completa de ministérios para filtrar a escala"
                onClick={() => setMinistryMenuOpen((o) => !o)}
              >
                <span className="ministry-dock-trigger-text">
                  <span className="ministry-dock-trigger-summary">{ministryDockTriggerSummary}</span>
                  <span className="ministry-dock-trigger-hint">Toque para ver todos e escolher</span>
                </span>
                <span className="ministry-dock-trigger-chevron" aria-hidden="true">
                  {ministryMenuOpen ? '▲' : '▼'}
                </span>
              </button>
              {ministryMenuOpen && (
                <div
                  className="ministry-dock-menu ministry-dock-menu--scroll"
                  id="sidebar-ministry-menu"
                  role="listbox"
                  aria-multiselectable="false"
                  aria-labelledby="sidebar-ministry-trigger"
                >
                  {dockLinks.map((item) => {
                    const code = item.code;
                    const active = isDockItemActive(code);
                    const mod = item.dockMod || (code == null ? 'todos' : '');
                    const title = code == null ? 'Ver todas as áreas (admin)' : `${item.label} — ${item.code}`;
                    return (
                      <button
                        key={code || 'todos'}
                        type="button"
                        role="option"
                        aria-selected={active}
                        title={title}
                        onClick={() => selectArea(code)}
                        className={`ministry-dock-link ministry-dock-menu-item ministry-dock-link--${mod}${active ? ' is-active' : ''}`}
                      >
                        <span className="ministry-dock-emoji" aria-hidden="true">{item.emoji}</span>
                        <span className="ministry-dock-text">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="sidebar-auth">
          {isAuthenticated ? (
            <>
              <div className="sidebar-user-card">
                <div className="sidebar-user-avatar-wrap">
                  {photoUrl ? (
                    <img src={photoUrl} alt="" className="sidebar-user-avatar" />
                  ) : (
                    <span className="sidebar-user-avatar-fallback" aria-hidden="true">
                      {initialsFromName(nome)}
                    </span>
                  )}
                </div>
                <div className="sidebar-user-text">
                  <div className="sidebar-user-name">{nome}</div>
                  <div className="sidebar-user-area">{currentAreaDescription}</div>
                </div>
              </div>

              <button type="button" className="btn ghost stretch" onClick={logout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn primary stretch"
                onClick={() => {
                  setAuthTab('login');
                  setAuthOpen(true);
                }}
              >
                Entrar
              </button>
              <button
                type="button"
                className="btn ghost stretch"
                onClick={() => {
                  setAuthTab('register');
                  setAuthOpen(true);
                }}
              >
                Cadastrar-se
              </button>
            </>
          )}
        </div>
      </aside>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialTab={authTab} />
    </>
  );
}

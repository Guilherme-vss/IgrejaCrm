import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CHURCH_NAME, SLOGAN_PARTS } from '../config';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

const links = [
  { to: '/app/calendario', label: 'Calendário' },
  { to: '/app/escala', label: 'Escala' },
  { to: '/app/conheca', label: 'Conheça-nos' },
  { to: '/app/acao-social', label: 'Ação social' },
  { to: '/app/celulas', label: 'Células' },
  { to: '/app/lideres', label: 'Líderes' },
  { to: '/app/relatorios', label: 'Relatórios' },
];

export default function Sidebar() {
  const { isAuthenticated, nome, role, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState('login');

  const roleLabel = {
    ADMIN: 'Administrador',
    LEADER: 'Líder de Ministério',
    MEMBER: 'Membro'
  };

  return (
    <>
      <aside className="sidebar">
        <Link to="/" className="sidebar-brand sidebar-brand-link">
          <img src={`${process.env.PUBLIC_URL}/church-logo.svg`} alt="" className="sidebar-logo" />
          <div>
            <strong>{CHURCH_NAME}</strong>
            <p className="sidebar-slogan">{SLOGAN_PARTS.join(' · ')}</p>
          </div>
        </Link>

        <nav className="sidebar-nav">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-auth">
          {isAuthenticated ? (
            <>
              <div className="user-info">
                <p className="user-greet">Olá, {nome}</p>
                <span className="user-role">{roleLabel[role] || role}</span>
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

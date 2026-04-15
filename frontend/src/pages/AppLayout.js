import React, { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { apiPost } from '../api/client';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

function readInitialSidebarOpen() {
  if (typeof window === 'undefined') return true;
  try {
    const v = window.localStorage.getItem('igreja_sidebar_open');
    if (v === '0') return false;
    if (v === '1') return true;
  } catch {
    /* ignore */
  }
  return window.matchMedia('(min-width: 769px)').matches;
}

export default function AppLayout() {
  const { activeArea } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(readInitialSidebarOpen);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  useEffect(() => {
    try {
      window.localStorage.setItem('igreja_sidebar_open', sidebarOpen ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [sidebarOpen]);

  useEffect(() => {
    try {
      let sid = sessionStorage.getItem('igreja_visit_sid');
      if (!sid) {
        sid = `v${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
        sessionStorage.setItem('igreja_visit_sid', sid);
      }
      apiPost('/api/public/site-hit', { sessionKey: sid }, null).catch(() => {});
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className={`app-shell${sidebarOpen ? '' : ' app-shell--sidebar-hidden'}`}>
      <Sidebar onRequestClose={closeSidebar} sidebarExpanded={sidebarOpen} />
      <main
        className={`app-main${sidebarOpen ? '' : ' app-main--sidebar-collapsed'}`}
        data-active-area={activeArea || ''}
      >
        {!sidebarOpen && (
          <button
            type="button"
            className="sidebar-open-fab"
            aria-label="Mostrar menu lateral"
            title="Mostrar menu lateral"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sidebar-open-fab-icon" aria-hidden="true">
              ☰
            </span>
          </button>
        )}
        <Outlet />
      </main>
    </div>
  );
}


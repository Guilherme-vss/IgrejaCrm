import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminOverviewPage() {
  const { token, isAuthenticated, isAdmin } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoading(true);
    setErr('');
    try {
      const d = await apiGet(`/api/admin/analytics/dashboard?days=${days}`, token);
      setData(d);
    } catch (e) {
      setErr(e.message || 'Erro ao carregar.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, days]);

  useEffect(() => {
    load();
  }, [load]);

  if (!isAuthenticated) return <Navigate to="/app/calendario" replace />;
  if (!isAdmin) return <Navigate to="/app" replace />;

  return (
    <div className="page admin-hub-page">
      <header className="admin-hub-hero">
        <p className="admin-hub-eyebrow">Administração</p>
        <h1>Visão geral</h1>
        <p className="admin-hub-lead muted">
          Indicadores recentes de engajamento no site, visitas declaradas ao culto e pedidos de célula. Os números
          dependem do registro automático de acessos e dos formulários públicos (células e visita).
        </p>
        <div className="admin-hub-toolbar">
          <label className="admin-hub-period">
            Período
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
            </select>
          </label>
          <button type="button" className="btn outline sm" onClick={load} disabled={loading}>
            Atualizar
          </button>
        </div>
      </header>

      {err && (
        <p className="notice form-error" role="alert">
          {err}
        </p>
      )}

      <div className="admin-hub-stats">
        <article className="card admin-hub-stat">
          <h2>Acessos ao site</h2>
          <p className="admin-hub-stat-value">{loading ? '…' : data?.siteHitsTotal ?? '—'}</p>
          <p className="muted admin-hub-stat-note">Total de registros de página (inclui recarregamentos).</p>
        </article>
        <article className="card admin-hub-stat">
          <h2>Sessões distintas</h2>
          <p className="admin-hub-stat-value">{loading ? '…' : data?.siteHitsDistinctSessions ?? '—'}</p>
          <p className="muted admin-hub-stat-note">Estimativa por navegador (chave de sessão no aparelho).</p>
        </article>
        <article className="card admin-hub-stat">
          <h2>Visitas à igreja</h2>
          <p className="admin-hub-stat-value">{loading ? '…' : data?.churchVisitRegistrations ?? '—'}</p>
          <p className="muted admin-hub-stat-note">Pessoas que registraram presença em culto no período.</p>
        </article>
        <article className="card admin-hub-stat">
          <h2>Pedidos de célula</h2>
          <p className="admin-hub-stat-value">{loading ? '…' : data?.cellInterestLeads ?? '—'}</p>
          <p className="muted admin-hub-stat-note">Formulários “Quero uma célula” enviados pela página de Células.</p>
        </article>
      </div>

      <section className="card admin-hub-hints" aria-labelledby="admin-hub-hints-title">
        <h2 id="admin-hub-hints-title">Como melhorar estes dados</h2>
        <ul className="admin-hub-hint-list">
          <li>
            <strong>Site:</strong> cada visita ao aplicativo envia um registro leve (uma vez por sessão no
            navegador).
          </li>
          <li>
            <strong>Igreja:</strong> incentive visitantes a preencher o formulário rápido na página de Células ou
            compartilhe o link da secretaria.
          </li>
          <li>
            <strong>Célula:</strong> o pedido online complementa o e-mail; acompanhe a lista e responda em até 48 h.
          </li>
        </ul>
        <p className="muted" style={{ marginTop: '1rem' }}>
          Relatórios de culto, ofertas, dízimos e lançamentos administrativos (cestas, cobertores):{' '}
          <Link to="/app/admin/relatorios">Relatórios</Link>.
        </p>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ReportsPage() {
  const { token, isAuthenticated } = useAuth();
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  async function refresh() {
    if (!token) {
      setList([]);
      return;
    }
    setLoading(true);
    setErr('');
    try {
      const data = await apiGet('/api/reports/mine', token);
      setList(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setErr('');
    try {
      await apiPost('/api/reports', { title, body }, token);
      setTitle('');
      setBody('');
      await refresh();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <h1>Relatórios</h1>
      <p className="page-lead">
        Compartilhe testemunhos, pedidos de oração ou relatórios de ministério (visível só para você
        após login).
      </p>

      {!isAuthenticated && (
        <p className="notice">Entre ou cadastre-se pela barra lateral para enviar e ver seus relatórios.</p>
      )}

      {isAuthenticated && (
        <form className="report-form card" onSubmit={handleSubmit}>
          <h2>Novo relatório</h2>
          <label>
            Título
            <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          </label>
          <label>
            Mensagem
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              rows={5}
              maxLength={8000}
            />
          </label>
          {err && <p className="form-error">{err}</p>}
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      )}

      {isAuthenticated && (
        <section className="report-list-section">
          <h2>Meus envios</h2>
          {loading && <p>Carregando…</p>}
          <ul className="card-list">
            {list.map((r) => (
              <li key={r.id} className="card">
                <h3>{r.title}</h3>
                <p className="muted">
                  {new Date(r.createdAt).toLocaleString('pt-BR')} · {r.authorName}
                </p>
                <p className="report-body">{r.body}</p>
              </li>
            ))}
          </ul>
          {!loading && list.length === 0 && <p>Nenhum relatório ainda.</p>}
        </section>
      )}
    </div>
  );
}

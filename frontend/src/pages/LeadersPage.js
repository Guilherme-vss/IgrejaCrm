import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function normalizeLeaderRow(raw) {
  if (!raw) return null;
  const photoUrl = raw.photoUrl || '';
  return {
    id: raw.id,
    userId: raw.userId != null ? raw.userId : null,
    department: raw.department || 'Equipe',
    name: raw.name,
    roleTitle: raw.roleTitle || raw.roleKey || 'Função',
    workSummary: raw.workSummary || raw.roleSubtitle || '',
    photoUrl,
    source: raw.source || 'TABLE',
    sortOrder: raw.sortOrder != null ? raw.sortOrder : 0,
  };
}

function normalizeClassicLeader(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    userId: null,
    department: raw.department || 'Equipe',
    name: raw.name,
    roleTitle: raw.roleTitle || 'Função',
    workSummary: raw.department ? `Departamento: ${raw.department}` : '',
    photoUrl: raw.photoUrl || '',
    source: 'TABLE',
    sortOrder: raw.sortOrder != null ? raw.sortOrder : 0,
  };
}

const emptyTableEdit = {
  id: null,
  name: '',
  department: '',
  roleTitle: '',
  photoUrl: '',
  sortOrder: '0',
};

export default function LeadersPage() {
  const navigate = useNavigate();
  const { token, isAdmin } = useAuth();
  const [rows, setRows] = useState([]);
  const [source, setSource] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [tableEdit, setTableEdit] = useState(null);
  const [tableDraft, setTableDraft] = useState(emptyTableEdit);
  const [tableSaving, setTableSaving] = useState(false);
  const [tableErr, setTableErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const byRoles = await apiGet('/api/leaders/by-roles');
        if (!cancelled && Array.isArray(byRoles) && byRoles.length > 0) {
          setRows(byRoles.map(normalizeLeaderRow).filter(Boolean));
          setSource('ROLE');
          return;
        }
        const classic = await apiGet('/api/leaders');
        if (!cancelled) {
          setRows((Array.isArray(classic) ? classic : []).map(normalizeClassicLeader).filter(Boolean));
          setSource('TABLE');
        }
      } catch (e) {
        if (!cancelled) setErr(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const byDept = useMemo(() => {
    const m = new Map();
    rows.forEach((l) => {
      const d = l.department || 'Equipe';
      if (!m.has(d)) m.set(d, []);
      m.get(d).push(l);
    });
    return m;
  }, [rows]);

  const deptEntries = useMemo(() => [...byDept.entries()], [byDept]);

  const openTableEdit = (l) => {
    setTableErr('');
    setTableEdit(l);
    setTableDraft({
      id: l.id,
      name: l.name || '',
      department: l.department || '',
      roleTitle: l.roleTitle || '',
      photoUrl: l.photoUrl || '',
      sortOrder: String(l.sortOrder != null ? l.sortOrder : 0),
    });
  };

  const closeTableEdit = () => {
    setTableEdit(null);
    setTableErr('');
  };

  const saveTableEdit = async () => {
    if (!tableEdit || !token) return;
    setTableSaving(true);
    setTableErr('');
    try {
      const body = {
        name: tableDraft.name.trim(),
        department: tableDraft.department.trim(),
        roleTitle: tableDraft.roleTitle.trim(),
        photoUrl: tableDraft.photoUrl.trim(),
        sortOrder: parseInt(String(tableDraft.sortOrder), 10) || 0,
      };
      const updated = await apiPut(`/api/admin/leaders/${tableEdit.id}`, body, token);
      setRows((prev) =>
        prev.map((r) =>
          r.id === tableEdit.id && r.source === 'TABLE'
            ? normalizeClassicLeader({
                ...updated,
                department: updated.department,
              })
            : r
        )
      );
      closeTableEdit();
    } catch (e) {
      setTableErr(e.message || 'Erro ao salvar.');
    } finally {
      setTableSaving(false);
    }
  };

  return (
    <div className="page-paint page-paint--leaders">
      <div className="page leaders-page">
        <header className="leaders-hero">
          <div className="leaders-hero-ribbon" aria-hidden="true" />
          <p className="leaders-hero-kicker">Quem serve conosco</p>
          <h1>Líderes</h1>
          <p className="leaders-hero-lead">
            {source === 'ROLE'
              ? 'Todos os perfis de liderança cadastrados no sistema: foto, nome, função e onde cada pessoa atua.'
              : 'Equipe cadastrada manualmente. Conecte o backend com usuários por função para ver a lista completa automática.'}
          </p>
        </header>

        {loading && <p className="leaders-loading">Carregando…</p>}
        {err && <p className="form-error">{err}</p>}

        {deptEntries.map(([dept, list]) => (
          <section key={dept} className="dept-section leaders-dept-section">
            <h2 className="leaders-dept-title">{dept}</h2>
            <div className="leaders-grid">
              {list.map((l) => (
                <article
                  key={l.id}
                  className={`leader-card${l.source === 'ROLE' ? ' leader-card--from-role' : ''}`}
                >
                  <div className="leader-photo-wrap">
                    {l.photoUrl ? (
                      <img
                        className="leader-photo-img"
                        src={l.photoUrl}
                        alt={l.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const wrap = e.currentTarget.parentElement;
                          const el = wrap?.querySelector('.leader-photo-initials');
                          if (el) el.classList.add('leader-photo-initials--show');
                        }}
                      />
                    ) : null}
                    <div
                      className={`leader-photo-initials${!l.photoUrl ? ' leader-photo-initials--show' : ''}`}
                      aria-hidden={!!l.photoUrl}
                    >
                      {initialsFromName(l.name)}
                    </div>
                  </div>
                  <h3 className="leader-name">{l.name}</h3>
                  <p className="leader-role-line">{l.roleTitle}</p>
                  <p className="leader-work-line">
                    <span className="leader-work-label">Atua em</span>
                    {l.workSummary || '—'}
                  </p>
                  {isAdmin && (
                    <div className="leader-card-footer">
                      {l.source === 'ROLE' && l.userId != null ? (
                        <button
                          type="button"
                          className="btn outline sm stretch"
                          onClick={() => navigate(`/app/admin/usuarios?userId=${l.userId}`)}
                        >
                          Editar cadastro
                        </button>
                      ) : l.source === 'TABLE' ? (
                        <button type="button" className="btn outline sm stretch" onClick={() => openTableEdit(l)}>
                          Editar
                        </button>
                      ) : null}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}

        {!loading && rows.length === 0 && !err && (
          <p className="leaders-empty">Nenhum líder cadastrado no momento.</p>
        )}

        {tableEdit && (
          <div className="leader-edit-backdrop" role="presentation" onClick={closeTableEdit}>
            <div
              className="leader-edit-modal card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="leader-edit-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="admin-user-modal-x" onClick={closeTableEdit} aria-label="Fechar">
                ×
              </button>
              <h2 id="leader-edit-title">Editar líder</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                Ajuste nome, departamento, função, foto (URL) e ordem de exibição.
              </p>
              {tableErr && <p className="form-error">{tableErr}</p>}
              <label className="admin-user-field">
                <span>Nome</span>
                <input
                  type="text"
                  value={tableDraft.name}
                  onChange={(e) => setTableDraft((d) => ({ ...d, name: e.target.value }))}
                  autoComplete="off"
                />
              </label>
              <label className="admin-user-field">
                <span>Departamento</span>
                <input
                  type="text"
                  value={tableDraft.department}
                  onChange={(e) => setTableDraft((d) => ({ ...d, department: e.target.value }))}
                  autoComplete="off"
                />
              </label>
              <label className="admin-user-field">
                <span>Função / título</span>
                <input
                  type="text"
                  value={tableDraft.roleTitle}
                  onChange={(e) => setTableDraft((d) => ({ ...d, roleTitle: e.target.value }))}
                  autoComplete="off"
                />
              </label>
              <label className="admin-user-field">
                <span>URL da foto</span>
                <input
                  type="url"
                  value={tableDraft.photoUrl}
                  onChange={(e) => setTableDraft((d) => ({ ...d, photoUrl: e.target.value }))}
                  placeholder="https://…"
                  autoComplete="off"
                />
              </label>
              <label className="admin-user-field">
                <span>Ordem (número)</span>
                <input
                  type="number"
                  value={tableDraft.sortOrder}
                  onChange={(e) => setTableDraft((d) => ({ ...d, sortOrder: e.target.value }))}
                />
              </label>
              <div className="admin-user-modal-actions" style={{ marginTop: '1rem' }}>
                <button type="button" className="btn ghost" onClick={closeTableEdit} disabled={tableSaving}>
                  Cancelar
                </button>
                <button type="button" className="btn primary" onClick={saveTableEdit} disabled={tableSaving}>
                  {tableSaving ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

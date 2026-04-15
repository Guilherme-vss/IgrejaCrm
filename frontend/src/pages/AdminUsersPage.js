import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { apiGet, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MINISTRY_AREA_LINKS, areaLabel } from '../ministryNav';

const KNOWN_ROLES = [
  'MEMBER',
  'LEADER',
  'ROLE_ADMIN',
  'ADMIN',
  'SECRETARIA',
  'PASTORES',
  'VICE_PRESIDENTE',
  'LIDER_DIACONATO',
  'DIRETOR_PATRIMONIO',
  'TESOUREIRO',
  'LIDER_LOUVOR',
  'LIDER_MIDIA',
  'LIDER_JUNIKIDS',
  'lider_MinisterioDança',
  'LIDER_INTERCESSAO',
  'LIDER_JOVENS_ADOLESCENTES',
  'LIDER_CASAIS',
  'LIDER_CELULA_MISSOES',
  'LIDER_GRUPO_HOMENS',
  'LIDER_GRUPO_MULHERES',
];

const ROLE_LABELS = {
  MEMBER: 'Membro',
  LEADER: 'Líder de ministério',
  ROLE_ADMIN: 'Administrador(a)',
  ADMIN: 'Administrador(a)',
  SECRETARIA: 'Secretaria',
  PASTORES: 'Pastores',
  VICE_PRESIDENTE: 'Vice-presidente',
  LIDER_DIACONATO: 'Líder de diaconato',
  DIRETOR_PATRIMONIO: 'Diretor de patrimônio',
  TESOUREIRO: 'Tesoureiro(a)',
  LIDER_LOUVOR: 'Líder de louvor',
  LIDER_MIDIA: 'Líder de mídia',
  LIDER_JUNIKIDS: 'Líder Junikids',
  lider_MinisterioDança: 'Líder · Ministério de dança',
  LIDER_INTERCESSAO: 'Líder de intercessão',
  LIDER_JOVENS_ADOLESCENTES: 'Líder de jovens e adolescentes',
  LIDER_CASAIS: 'Líder de casais',
  LIDER_CELULA_MISSOES: 'Líder · Célula de missões',
  LIDER_GRUPO_HOMENS: 'Líder · Grupo de homens',
  LIDER_GRUPO_MULHERES: 'Líder · Grupo de mulheres',
};

function roleLabel(key) {
  if (!key) return '';
  return ROLE_LABELS[key] || key;
}

function roleOptionsFromUsers(users) {
  const set = new Set(KNOWN_ROLES);
  (users || []).forEach((u) => {
    if (u.role && String(u.role).trim()) set.add(String(u.role).trim());
    (u.extraRoles || []).forEach((r) => {
      if (r && String(r).trim()) set.add(String(r).trim());
    });
    (u.roles || []).forEach((r) => {
      if (r && String(r).trim()) set.add(String(r).trim());
    });
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function rolesOrderedFromUser(u) {
  if (Array.isArray(u.roles) && u.roles.length > 0) {
    return u.roles.map((x) => String(x).trim()).filter(Boolean);
  }
  const primary = u.role ? String(u.role).trim() : 'MEMBER';
  const extras = Array.isArray(u.extraRoles) ? u.extraRoles.map((x) => String(x).trim()).filter(Boolean) : [];
  const out = [primary];
  extras.forEach((e) => {
    if (e && !out.includes(e)) out.push(e);
  });
  return out;
}

function formatUserRolesLine(u) {
  return rolesOrderedFromUser(u)
    .map(roleLabel)
    .join(' · ');
}

function formatUserAreasLine(u) {
  if (!Array.isArray(u.areas) || u.areas.length === 0) return 'Sem ministérios na escala';
  return u.areas.map(areaLabel).join(' · ');
}

function toggleInSet(set, code) {
  const next = new Set(set);
  if (next.has(code)) next.delete(code);
  else next.add(code);
  return next;
}

function birthDateForInput(u) {
  if (!u || u.birthDate == null || u.birthDate === '') return '';
  const s = String(u.birthDate);
  if (s.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return '';
}

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function normalizeUserList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (data && Array.isArray(data.users)) return data.users;
  return [];
}

export default function AdminUsersPage() {
  const { token, isAuthenticated, isAdmin, email: myEmail, mergeSessionFields } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState('');
  const [editing, setEditing] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [draftPrimary, setDraftPrimary] = useState('MEMBER');
  const [draftExtraRoles, setDraftExtraRoles] = useState(() => new Set());
  const [draftAreas, setDraftAreas] = useState(() => new Set());
  const [draftNome, setDraftNome] = useState('');
  const [draftPhotoUrl, setDraftPhotoUrl] = useState('');
  const [draftBirthDate, setDraftBirthDate] = useState('');

  const sortedUsers = useMemo(
    () =>
      [...users].sort((a, b) =>
        String(a.nome || '')
          .toLowerCase()
          .localeCompare(String(b.nome || '').toLowerCase(), 'pt-BR')
      ),
    [users]
  );

  const roleOptions = useMemo(() => {
    const list = roleOptionsFromUsers(users);
    if (draftPrimary && !list.includes(draftPrimary)) {
      return [...list, draftPrimary].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }
    return list;
  }, [users, draftPrimary]);

  const extraRoleCandidates = useMemo(
    () => roleOptions.filter((r) => r && r !== draftPrimary),
    [roleOptions, draftPrimary]
  );

  useEffect(() => {
    if (!token || !isAdmin) {
      setUsers([]);
      setErr('');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    (async () => {
      setLoading(true);
      setErr('');
      try {
        const data = await apiGet('/api/management/users', token);
        if (!cancelled) {
          setUsers(normalizeUserList(data));
        }
      } catch (e) {
        if (!cancelled) {
          setErr(e.message || 'Não foi possível carregar os usuários.');
          setUsers([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, isAdmin]);

  const openEditForUser = (u) => {
    if (!u) return;
    setEditing(u);
    const ordered = rolesOrderedFromUser(u);
    setDraftPrimary(ordered[0] || 'MEMBER');
    setDraftExtraRoles(new Set(ordered.slice(1)));
    setDraftAreas(new Set(Array.isArray(u.areas) ? u.areas : []));
    setDraftNome(String(u.nome || '').trim());
    setDraftPhotoUrl(String(u.photoUrl || '').trim());
    setDraftBirthDate(birthDateForInput(u));
    setSelectedUserId(String(u.id));
    setInfo('');
    setErr('');
  };

  useEffect(() => {
    const uid = searchParams.get('userId');
    if (!uid || loading || users.length === 0) return undefined;
    const id = parseInt(uid, 10);
    if (!Number.isFinite(id)) return undefined;
    const u = users.find((x) => x.id === id);
    if (u) {
      openEditForUser(u);
      const next = new URLSearchParams(searchParams);
      next.delete('userId');
      setSearchParams(next, { replace: true });
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- abre modal uma vez ao carregar ?userId=
  }, [loading, users, searchParams, setSearchParams]);

  const refresh = () => {
    if (!token || !isAdmin) return;
    setLoading(true);
    setErr('');
    apiGet('/api/management/users', token)
      .then((data) => setUsers(normalizeUserList(data)))
      .catch((e) => setErr(e.message || 'Erro ao atualizar.'))
      .finally(() => setLoading(false));
  };

  const closeEdit = () => {
    setEditing(null);
  };

  const onSelectUserChange = (e) => {
    setSelectedUserId(e.target.value);
  };

  const selectUserRow = (u) => {
    if (!u) return;
    setSelectedUserId(String(u.id));
  };

  const saveEdit = async () => {
    if (!editing || !token) return;
    const nomeTrim = String(draftNome || '').trim();
    if (!nomeTrim) {
      setErr('Informe o nome completo para salvar.');
      return;
    }
    setSaving(true);
    setErr('');
    setInfo('');
    const extras = Array.from(draftExtraRoles).filter((x) => x && x !== draftPrimary);
    const rolesPayload = [draftPrimary, ...extras];
    const birthPayload = draftBirthDate.trim() ? draftBirthDate.trim() : null;
    try {
      const updated = await apiPut(
        `/api/admin/users/${editing.id}`,
        {
          nome: nomeTrim,
          photoUrl: draftPhotoUrl.trim(),
          birthDate: birthPayload,
          roles: rolesPayload,
          areas: Array.from(draftAreas),
        },
        token
      );
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)));
      const self = editing.email && myEmail && editing.email.toLowerCase() === myEmail.toLowerCase();
      if (self && mergeSessionFields) {
        mergeSessionFields({
          nome: updated.nome,
          photoUrl: updated.photoUrl,
          role: updated.role,
          areas: updated.areas,
        });
      }
      closeEdit();
      if (self) {
        setInfo(
          'Suas alterações foram salvas. Nome e foto já aparecem neste aparelho; se alterou cargos ou ministérios, faça login de novo para refletir em todo o sistema.'
        );
      } else {
        setInfo('Cadastro atualizado: dados pessoais, cargos e ministérios foram salvos.');
      }
    } catch (e) {
      setErr(e.message || 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const selectedPreview = useMemo(() => {
    if (!selectedUserId) return null;
    return users.find((x) => String(x.id) === selectedUserId) || null;
  }, [selectedUserId, users]);

  if (!isAuthenticated) {
    return <Navigate to="/app/calendario" replace />;
  }
  if (!isAdmin) {
    return <Navigate to="/app" replace />;
  }

  return (
    <div className="page admin-users-page">
      <header className="admin-users-hero">
        <div className="admin-users-hero-text">
          <p className="admin-users-eyebrow">Administração</p>
          <h1>Gestão de usuários</h1>
          <p className="admin-users-lead">
            Use a <strong>visão geral</strong> para ver todos os cadastros de uma vez; o menu à direita (ou abaixo no
            celular) permite ir direto a alguém. Na edição você altera nome, foto e aniversário, depois o perfil
            principal, cargos adicionais e ministérios da escala — use <strong>Salvar alterações</strong> no fim do
            formulário.
          </p>
        </div>
        <div className="admin-users-hero-aside">
          <div className="admin-users-stat" aria-live="polite">
            <span className="admin-users-stat-value">{loading ? '…' : users.length}</span>
            <span className="admin-users-stat-label">cadastros</span>
          </div>
          <button type="button" className="btn outline admin-users-refresh" onClick={refresh} disabled={loading}>
            Atualizar lista
          </button>
        </div>
      </header>

      {info && <p className="notice notice-info admin-users-banner">{info}</p>}
      {err && !editing && (
        <div className="admin-users-error card" role="alert">
          <strong>Não foi possível carregar a lista</strong>
          <p className="muted" style={{ margin: '0.35rem 0 0' }}>
            {err}
          </p>
          <p className="muted" style={{ margin: '0.5rem 0 0', fontSize: '0.85rem' }}>
            Confirme se o backend está no ar, se você está logado como administrador e se o token não expirou.
          </p>
          <button type="button" className="btn primary sm" style={{ marginTop: '0.75rem' }} onClick={refresh}>
            Tentar de novo
          </button>
        </div>
      )}

      {loading && users.length === 0 ? (
        <div className="admin-users-skeleton-grid" aria-busy="true" aria-label="Carregando usuários">
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <div key={k} className="admin-user-skeleton-card" />
          ))}
        </div>
      ) : (
        <div className="admin-users-split">
          <section className="admin-users-overview card" aria-labelledby="admin-users-overview-title">
            <div className="admin-users-overview-head">
              <h2 id="admin-users-overview-title">Visão geral</h2>
              <p className="admin-users-overview-sub muted">
                {users.length} usuário{users.length === 1 ? '' : 's'} — clique na linha para destacar; use
                &quot;Editar&quot; para alterar o cadastro completo.
              </p>
            </div>
            <div className="admin-users-table-scroll">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th scope="col" className="admin-users-th admin-users-th--avatar">
                      <span className="visually-hidden">Foto</span>
                    </th>
                    <th scope="col" className="admin-users-th">
                      Nome
                    </th>
                    <th scope="col" className="admin-users-th">
                      E-mail
                    </th>
                    <th scope="col" className="admin-users-th">
                      Cargos
                    </th>
                    <th scope="col" className="admin-users-th">
                      Ministérios
                    </th>
                    <th scope="col" className="admin-users-th admin-users-th--action">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedUsers.map((u) => (
                    <tr
                      key={u.id}
                      className={`admin-users-tr${String(u.id) === selectedUserId ? ' admin-users-tr--selected' : ''}`}
                      onClick={() => selectUserRow(u)}
                    >
                      <td className="admin-users-td admin-users-td--avatar">
                        <span className="admin-users-table-avatar" aria-hidden="true">
                          {u.photoUrl ? <img src={u.photoUrl} alt="" /> : initialsFromName(u.nome)}
                        </span>
                      </td>
                      <td className="admin-users-td admin-users-td--name">{u.nome || '—'}</td>
                      <td className="admin-users-td admin-users-td--email muted">{u.email || '—'}</td>
                      <td className="admin-users-td admin-users-td--roles">{formatUserRolesLine(u)}</td>
                      <td className="admin-users-td admin-users-td--areas">
                        {Array.isArray(u.areas) && u.areas.length > 0 ? (
                          <span className="admin-users-table-areas">{formatUserAreasLine(u)}</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="admin-users-td admin-users-td--action">
                        <button
                          type="button"
                          className="btn primary sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditForUser(u);
                          }}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <aside className="admin-user-picker-panel card" aria-label="Acesso rápido por lista">
            <h2 className="admin-user-picker-section-title">Acesso rápido</h2>
            <p className="muted admin-user-picker-hint">Menu suspenso com o mesmo critério da tabela.</p>
            <label className="admin-user-picker-label" htmlFor="admin-user-select">
              Localizar usuário
            </label>
            <select
              id="admin-user-select"
              className="admin-user-picker-select"
              value={selectedUserId}
              onChange={onSelectUserChange}
            >
              <option value="">— Nenhum destacado —</option>
              {sortedUsers.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.nome || 'Sem nome'} — {formatUserRolesLine(u)}
                </option>
              ))}
            </select>
            {selectedPreview ? (
              <div className="admin-user-picker-preview">
                <p className="admin-user-picker-email muted">{selectedPreview.email}</p>
                <p className="admin-user-picker-roles">
                  <strong>Cargos:</strong> {formatUserRolesLine(selectedPreview)}
                </p>
                <p className="admin-user-picker-areas muted">
                  <strong>Ministérios:</strong> {formatUserAreasLine(selectedPreview)}
                </p>
                <button
                  type="button"
                  className="btn primary sm admin-user-picker-edit"
                  onClick={() => openEditForUser(selectedPreview)}
                >
                  Editar cadastro
                </button>
              </div>
            ) : (
              <p className="muted admin-user-picker-empty">Selecione alguém na tabela ou no menu acima.</p>
            )}
          </aside>
        </div>
      )}

      {!loading && users.length === 0 && !err && (
        <div className="admin-users-empty card">
          <p>Nenhum usuário retornado pela API.</p>
          <button type="button" className="btn outline sm" onClick={refresh}>
            Recarregar
          </button>
        </div>
      )}

      {editing && (
        <div className="admin-user-modal-backdrop" role="presentation" onClick={closeEdit}>
          <div
            className="admin-user-modal card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="admin-user-modal-x" onClick={closeEdit} aria-label="Fechar">
              ×
            </button>
            <div className="admin-user-modal-header">
              <div className="admin-user-modal-avatar" aria-hidden="true">
                {draftPhotoUrl ? (
                  <img src={draftPhotoUrl} alt="" />
                ) : (
                  initialsFromName(draftNome || editing.nome)
                )}
              </div>
              <div>
                <h2 id="admin-user-modal-title">Editar cadastro</h2>
                <p className="admin-user-modal-sub muted">{draftNome || editing.nome || '—'}</p>
                <p className="admin-user-modal-email muted">{editing.email}</p>
              </div>
            </div>

            {err && <p className="form-error">{err}</p>}

            <section className="admin-user-modal-section" aria-labelledby="admin-user-section-profile">
              <h3 id="admin-user-section-profile" className="admin-user-modal-section-title">
                Dados pessoais
              </h3>
              <p className="muted admin-user-section-lead">
                Estes dados aparecem no calendário e nos perfis. A URL da foto pode ser um link público (por exemplo de
                rede social ou hospedagem de imagem).
              </p>
              <label className="admin-user-field">
                <span>Nome completo</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={draftNome}
                  onChange={(e) => setDraftNome(e.target.value)}
                  placeholder="Nome como deve aparecer na igreja"
                />
              </label>
              <label className="admin-user-field">
                <span>URL da foto (opcional)</span>
                <input
                  type="url"
                  autoComplete="off"
                  value={draftPhotoUrl}
                  onChange={(e) => setDraftPhotoUrl(e.target.value)}
                  placeholder="https://…"
                />
              </label>
              <label className="admin-user-field">
                <span>Data de nascimento (opcional)</span>
                <input type="date" value={draftBirthDate} onChange={(e) => setDraftBirthDate(e.target.value)} />
              </label>
            </section>

            <section className="admin-user-modal-section" aria-labelledby="admin-user-section-roles">
              <h3 id="admin-user-section-roles" className="admin-user-modal-section-title">
                Cargos e permissões
              </h3>
              <p className="muted admin-user-section-lead">
                O perfil principal define o acesso principal no sistema; os cargos extras somam outras funções. Mudanças
                profundas de permissão podem exigir um novo login.
              </p>
              <label className="admin-user-field">
                <span>Perfil principal</span>
                <select
                  value={draftPrimary}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDraftPrimary(v);
                    setDraftExtraRoles((prev) => {
                      const next = new Set(prev);
                      next.delete(v);
                      return next;
                    });
                  }}
                >
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
              </label>
            </section>

            <fieldset className="admin-user-roles-fieldset">
              <legend>Cargos adicionais</legend>
              <p className="muted admin-user-areas-hint">
                Marque outras funções exercidas por esta pessoa. O perfil principal acima não se repete aqui.
              </p>
              <div className="admin-user-role-extra-grid">
                {extraRoleCandidates.map((r) => {
                  const on = draftExtraRoles.has(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      className={`admin-user-role-extra-tile${on ? ' is-on' : ''}`}
                      aria-pressed={on}
                      onClick={() => setDraftExtraRoles((prev) => toggleInSet(prev, r))}
                    >
                      {roleLabel(r)}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="admin-user-areas-fieldset">
              <legend>Ministérios na escala</legend>
              <p className="muted admin-user-areas-hint">
                Toque para marcar ou desmarcar. Cada opção corresponde a uma área da escala de serviço.
              </p>
              <div className="admin-user-area-tiles">
                {MINISTRY_AREA_LINKS.map((m) => {
                  const on = draftAreas.has(m.code);
                  return (
                    <button
                      key={m.code}
                      type="button"
                      className={`admin-user-area-tile admin-user-area-tile--${m.dockMod}${on ? ' is-on' : ''}`}
                      aria-pressed={on}
                      onClick={() => setDraftAreas((prev) => toggleInSet(prev, m.code))}
                    >
                      <span className="admin-user-area-tile-emoji" aria-hidden="true">
                        {m.emoji}
                      </span>
                      <span className="admin-user-area-tile-label">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="admin-user-modal-actions">
              <p className="muted admin-user-save-hint" style={{ flex: '1 1 200px', margin: 0, fontSize: '0.9rem' }}>
                Nada é gravado até você clicar em salvar.
              </p>
              <div className="admin-user-modal-actions-buttons">
                <button type="button" className="btn ghost" onClick={closeEdit} disabled={saving}>
                  Fechar sem salvar
                </button>
                <button type="button" className="btn primary" onClick={saveEdit} disabled={saving}>
                  {saving ? 'Salvando…' : 'Salvar alterações'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

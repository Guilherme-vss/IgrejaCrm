import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiDelete, apiGet, apiPost, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';

function normalizeRoleKey(role) {
  return String(role || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/_/g, '');
}

function isAdminRoleKey(roleKey) {
  return roleKey === 'roleadmin' || roleKey === 'admin';
}

function toIsoDateOnly(value) {
  if (!value) return '';
  const s = String(value);
  if (s.length >= 10) return s.slice(0, 10);
  return '';
}

function compareStrings(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'pt-BR', { sensitivity: 'base' });
}

export default function MusicBankPage() {
  const { token, isAuthenticated, role, areas } = useAuth();
  const navigate = useNavigate();
  const roleKey = normalizeRoleKey(role);
  const isAdmin = isAdminRoleKey(roleKey);
  const hasLouvorArea = Array.isArray(areas) && areas.includes('MIN_LOUVOR');

  const canView = isAuthenticated && (isAdmin || hasLouvorArea || ['ministro', 'liderlouvor', 'liderdelouvor'].includes(roleKey));
  const canWrite = isAuthenticated && (isAdmin || ['ministro', 'liderlouvor', 'liderdelouvor', 'lidermidia', 'liderdemidia'].includes(roleKey));

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('date-desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedSongId, setExpandedSongId] = useState(null);
  const [editingSongId, setEditingSongId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    artist: '',
    version: '',
    bpm: '',
    songKey: '',
    youtubeUrl: '',
    chordUrl: '',
  });
  const [editingSaving, setEditingSaving] = useState(false);
  const [deletingSongId, setDeletingSongId] = useState(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewErr, setPreviewErr] = useState('');

  const [draft, setDraft] = useState({
    title: '',
    artist: '',
    version: 'Original',
    bpm: '',
    songKey: '',
    youtubeUrl: '',
    chordUrl: '',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setErr('');
      setLoading(true);
      const data = await apiGet('/api/schedule/library-songs', token);
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!canView) return;
    void load();
  }, [canView, load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const from = dateFrom ? String(dateFrom) : '';
    const to = dateTo ? String(dateTo) : '';

    const list = rows
      .filter((r) => {
        const title = String(r?.title || '');
        const artist = String(r?.artist || '');
        const okSearch = !query || `${title} ${artist}`.toLowerCase().includes(query);
        if (!okSearch) return false;
        if (!from && !to) return true;
        const day = toIsoDateOnly(r?.createdAt);
        if (!day) return true;
        if (from && day < from) return false;
        if (to && day > to) return false;
        return true;
      })
      .slice();

    list.sort((a, b) => {
      if (sortKey === 'title-asc') return compareStrings(a?.title, b?.title);
      if (sortKey === 'title-desc') return compareStrings(b?.title, a?.title);
      if (sortKey === 'artist-asc') return compareStrings(a?.artist, b?.artist);
      if (sortKey === 'artist-desc') return compareStrings(b?.artist, a?.artist);
      if (sortKey === 'date-asc') return compareStrings(a?.createdAt, b?.createdAt);
      return compareStrings(b?.createdAt, a?.createdAt);
    });

    return list;
  }, [rows, search, sortKey, dateFrom, dateTo]);

  const onPreviewFromUrl = useCallback(async () => {
    const url = String(previewUrl || '').trim();
    if (!url) return;
    try {
      setPreviewErr('');
      setPreviewLoading(true);
      const data = await apiGet(`/api/schedule/song-preview?url=${encodeURIComponent(url)}`, token);
      const title = String(data?.title || '').trim();
      const artist = String(data?.artist || '').trim();
      const songKey = String(data?.songKey || '').trim();
      setDraft((prev) => ({
        ...prev,
        title: title || prev.title,
        artist: artist || prev.artist,
        songKey: songKey || prev.songKey,
        chordUrl: url,
      }));
    } catch (e) {
      setPreviewErr(e.message);
    } finally {
      setPreviewLoading(false);
    }
  }, [previewUrl, token]);

  const onSave = useCallback(async () => {
    if (!token) return;
    if (!canWrite) return;
    const payload = {
      title: String(draft.title || '').trim(),
      artist: String(draft.artist || '').trim(),
      version: String(draft.version || '').trim(),
      bpm: draft.bpm === '' ? null : Number(draft.bpm),
      songKey: String(draft.songKey || '').trim(),
      youtubeUrl: String(draft.youtubeUrl || '').trim(),
      chordUrl: String(draft.chordUrl || '').trim(),
    };
    if (!payload.title) return;
    try {
      setSaving(true);
      setErr('');
      await apiPost('/api/schedule/library-songs', payload, token);
      setDraft({
        title: '',
        artist: '',
        version: 'Original',
        bpm: '',
        songKey: '',
        youtubeUrl: '',
        chordUrl: '',
      });
      setPreviewUrl('');
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }, [token, canWrite, draft, load]);

  const startEditSong = useCallback((song) => {
    const rowId = song?.id || `${String(song?.title || '')}-${String(song?.version || '')}`;
    setExpandedSongId(rowId);
    setEditingSongId(rowId);
    setEditDraft({
      title: String(song?.title || ''),
      artist: String(song?.artist || ''),
      version: String(song?.version || 'Original'),
      bpm: song?.bpm == null ? '' : String(song.bpm),
      songKey: String(song?.songKey || ''),
      youtubeUrl: String(song?.youtubeUrl || ''),
      chordUrl: String(song?.chordUrl || ''),
    });
  }, []);

  const cancelEditSong = useCallback(() => {
    setEditingSongId(null);
  }, []);

  const saveEditSong = useCallback(async (song) => {
    if (!token || !song?.id || !canWrite) return;
    const payload = {
      title: String(editDraft.title || '').trim(),
      artist: String(editDraft.artist || '').trim(),
      version: String(editDraft.version || '').trim(),
      bpm: editDraft.bpm === '' ? null : Number(editDraft.bpm),
      songKey: String(editDraft.songKey || '').trim(),
      youtubeUrl: String(editDraft.youtubeUrl || '').trim(),
      chordUrl: String(editDraft.chordUrl || '').trim(),
    };
    if (!payload.title) {
      setErr('Nome da música é obrigatório.');
      return;
    }
    try {
      setEditingSaving(true);
      setErr('');
      await apiPut(`/api/schedule/library-songs/${song.id}`, payload, token);
      setEditingSongId(null);
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setEditingSaving(false);
    }
  }, [token, canWrite, editDraft, load]);

  const deleteSong = useCallback(async (song) => {
    if (!token || !song?.id || !canWrite) return;
    if (!window.confirm(`Deseja remover "${String(song.title || 'esta música')}" do banco?`)) return;
    try {
      setDeletingSongId(song.id);
      setErr('');
      await apiDelete(`/api/schedule/library-songs/${song.id}`, token);
      if (expandedSongId === song.id) setExpandedSongId(null);
      if (editingSongId === song.id) setEditingSongId(null);
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setDeletingSongId(null);
    }
  }, [token, canWrite, expandedSongId, editingSongId, load]);

  if (!isAuthenticated) {
    return (
      <div className="page">
        <h1>Banco de músicas</h1>
        <p className="page-lead">Faça login para ver o banco de músicas do Louvor.</p>
        <button type="button" className="btn primary" onClick={() => navigate('/app/escala')}>
          Ir para login
        </button>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="page">
        <h1>Banco de músicas</h1>
        <p className="page-lead">Seu perfil não possui acesso a esta página.</p>
      </div>
    );
  }

  return (
    <div className="page music-bank-page">
      <h1>Banco de músicas (Louvor)</h1>
      <p className="page-lead">
        Pesquise e organize louvores. Use os filtros para encontrar rápido e, se tiver permissão, adicione novas músicas.
      </p>

      {err && <p className="form-error">{err}</p>}

      <div className="music-bank-toolbar">
        <div className="music-bank-toolbar-row">
          <label className="music-bank-field">
            <span className="music-bank-label">Buscar</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Digite o nome ou autor..."
            />
          </label>

          <label className="music-bank-field">
            <span className="music-bank-label">Ordenar</span>
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
              <option value="date-desc">Data (recentes)</option>
              <option value="date-asc">Data (antigas)</option>
              <option value="title-asc">A-Z</option>
              <option value="title-desc">Z-A</option>
              <option value="artist-asc">Autor A-Z</option>
              <option value="artist-desc">Autor Z-A</option>
            </select>
          </label>

          <label className="music-bank-field">
            <span className="music-bank-label">Data (de)</span>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </label>

          <label className="music-bank-field">
            <span className="music-bank-label">Data (até)</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </label>
        </div>
      </div>

      {canWrite && (
        <div className="music-bank-add">
          <h2 className="music-bank-section-title">Adicionar música</h2>

          <div className="music-bank-preview-row">
            <label className="music-bank-field music-bank-field--grow">
              <span className="music-bank-label">Link da cifra (opcional)</span>
              <input
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                placeholder="Cole aqui um link (ex.: Cifra Club) para preencher automaticamente"
              />
            </label>
            <button
              type="button"
              className="btn sm"
              disabled={!previewUrl.trim() || previewLoading}
              onClick={() => void onPreviewFromUrl()}
            >
              {previewLoading ? 'Buscando…' : 'Preencher'}
            </button>
          </div>

          {previewErr && <p className="form-error">{previewErr}</p>}

          <div className="music-bank-form-grid">
            <label className="music-bank-field music-bank-field--span2">
              <span className="music-bank-label">Nome da música</span>
              <input
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex.: Porque Ele Vive"
              />
            </label>

            <label className="music-bank-field">
              <span className="music-bank-label">Autor</span>
              <input
                value={draft.artist}
                onChange={(e) => setDraft((p) => ({ ...p, artist: e.target.value }))}
                placeholder="Ex.: Harpa Cristã"
              />
            </label>

            <label className="music-bank-field">
              <span className="music-bank-label">Versão</span>
              <input
                value={draft.version}
                onChange={(e) => setDraft((p) => ({ ...p, version: e.target.value }))}
                placeholder="Original"
              />
            </label>

            <label className="music-bank-field">
              <span className="music-bank-label">Tom</span>
              <input
                value={draft.songKey}
                onChange={(e) => setDraft((p) => ({ ...p, songKey: e.target.value }))}
                placeholder="Ex.: G"
              />
            </label>

            <label className="music-bank-field">
              <span className="music-bank-label">BPM</span>
              <input
                inputMode="numeric"
                value={draft.bpm}
                onChange={(e) => setDraft((p) => ({ ...p, bpm: e.target.value }))}
                placeholder="Ex.: 76"
              />
            </label>

            <label className="music-bank-field music-bank-field--span2">
              <span className="music-bank-label">YouTube (opcional)</span>
              <input
                value={draft.youtubeUrl}
                onChange={(e) => setDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
                placeholder="Cole o link do YouTube"
              />
            </label>

            <label className="music-bank-field music-bank-field--span2">
              <span className="music-bank-label">Cifra (opcional)</span>
              <input
                value={draft.chordUrl}
                onChange={(e) => setDraft((p) => ({ ...p, chordUrl: e.target.value }))}
                placeholder="Cole o link da cifra"
              />
            </label>
          </div>

          <div className="music-bank-actions">
            <button
              type="button"
              className="btn primary"
              disabled={saving || !String(draft.title || '').trim()}
              onClick={() => void onSave()}
            >
              {saving ? 'Salvando…' : 'Adicionar ao banco'}
            </button>
          </div>
        </div>
      )}

      <div className="music-bank-list-header">
        <h2 className="music-bank-section-title">Músicas</h2>
        <span className="music-bank-count">{filtered.length}</span>
      </div>

      {loading ? <p className="muted">Carregando…</p> : null}

      {!loading && filtered.length === 0 ? (
        <div className="notice-info" style={{ padding: '1.25rem' }}>
          <p>Nenhuma música encontrada com estes filtros.</p>
        </div>
      ) : null}

      <div className="music-bank-grid">
        {filtered.map((s) => {
          const rowId = s?.id ?? `${String(s?.title || '')}-${String(s?.version || '')}`;
          const isExpanded = expandedSongId === rowId;
          const isEditing = editingSongId === rowId;
          const createdDay = toIsoDateOnly(s?.createdAt);
          const title = String(s?.title || '');
          const artist = String(s?.artist || '');
          const version = String(s?.version || '');
          const songKey = String(s?.songKey || '');
          const bpm = s?.bpm == null ? '' : String(s.bpm);
          const youtubeUrl = String(s?.youtubeUrl || '');
          const chordUrl = String(s?.chordUrl || '');

          return (
            <div
              key={rowId}
              className={`music-bank-card ${isExpanded ? 'is-expanded' : ''}`}
              role="button"
              tabIndex={0}
              aria-expanded={isExpanded}
              onClick={() => setExpandedSongId((prev) => (prev === rowId ? null : rowId))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedSongId((prev) => (prev === rowId ? null : rowId));
                }
              }}
            >
              <div className="music-bank-card-top">
                <div className="music-bank-card-main">
                  <h3 className="music-bank-card-title">{title || '—'}</h3>
                  <p className="music-bank-card-sub">
                    {artist ? <span>{artist}</span> : <span>Autor não informado</span>}
                    {version ? <span className="music-bank-dot">·</span> : null}
                    {version ? <span>{version}</span> : null}
                  </p>
                </div>
                <div className="music-bank-card-meta">
                  {songKey ? <span className="music-bank-chip">Tom {songKey}</span> : null}
                  {bpm ? <span className="music-bank-chip">{bpm} BPM</span> : null}
                  <span className="music-bank-card-toggle" aria-hidden="true">{isExpanded ? '▲' : '▼'}</span>
                </div>
              </div>

              {isExpanded && (
                <div className="music-bank-card-expanded" onClick={(e) => e.stopPropagation()}>
                  {isEditing ? (
                    <>
                      <div className="music-bank-form-grid music-bank-form-grid--compact">
                        <label className="music-bank-field music-bank-field--span2">
                          <span className="music-bank-label">Nome da música</span>
                          <input
                            value={editDraft.title}
                            onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field">
                          <span className="music-bank-label">Autor</span>
                          <input
                            value={editDraft.artist}
                            onChange={(e) => setEditDraft((p) => ({ ...p, artist: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field">
                          <span className="music-bank-label">Versão</span>
                          <input
                            value={editDraft.version}
                            onChange={(e) => setEditDraft((p) => ({ ...p, version: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field">
                          <span className="music-bank-label">Tom</span>
                          <input
                            value={editDraft.songKey}
                            onChange={(e) => setEditDraft((p) => ({ ...p, songKey: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field">
                          <span className="music-bank-label">BPM</span>
                          <input
                            inputMode="numeric"
                            value={editDraft.bpm}
                            onChange={(e) => setEditDraft((p) => ({ ...p, bpm: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field music-bank-field--span2">
                          <span className="music-bank-label">YouTube</span>
                          <input
                            value={editDraft.youtubeUrl}
                            onChange={(e) => setEditDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
                          />
                        </label>
                        <label className="music-bank-field music-bank-field--span2">
                          <span className="music-bank-label">Cifra</span>
                          <input
                            value={editDraft.chordUrl}
                            onChange={(e) => setEditDraft((p) => ({ ...p, chordUrl: e.target.value }))}
                          />
                        </label>
                      </div>
                      <div className="music-bank-card-actions">
                        <button
                          type="button"
                          className="btn primary sm"
                          disabled={editingSaving}
                          onClick={() => void saveEditSong(s)}
                        >
                          {editingSaving ? 'Salvando…' : 'Salvar edição'}
                        </button>
                        <button
                          type="button"
                          className="btn sm"
                          disabled={editingSaving}
                          onClick={cancelEditSong}
                        >
                          Cancelar
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="music-bank-card-links">
                        {youtubeUrl ? (
                          <a href={youtubeUrl} target="_blank" rel="noreferrer" className="music-bank-link">
                            YouTube
                          </a>
                        ) : (
                          <span className="music-bank-link music-bank-link--muted">YouTube</span>
                        )}
                        {chordUrl ? (
                          <a href={chordUrl} target="_blank" rel="noreferrer" className="music-bank-link">
                            Cifra
                          </a>
                        ) : (
                          <span className="music-bank-link music-bank-link--muted">Cifra</span>
                        )}
                        {createdDay ? <span className="music-bank-created">{createdDay}</span> : null}
                      </div>
                      {canWrite && (
                        <div className="music-bank-card-actions">
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => startEditSong(s)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn sm"
                            disabled={deletingSongId === s.id}
                            onClick={() => void deleteSong(s)}
                          >
                            {deletingSongId === s.id ? 'Deletando…' : 'Deletar'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

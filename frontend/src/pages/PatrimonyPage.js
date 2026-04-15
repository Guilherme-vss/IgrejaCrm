import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiDelete, apiDownloadBlob, apiGet, apiPatch, apiPost, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTS = [
  { value: 'OPEN', label: 'Aberto' },
  { value: 'REVIEW', label: 'Em análise' },
  { value: 'DONE', label: 'Atendido' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

function statusLabel(s) {
  return STATUS_OPTS.find((o) => o.value === s)?.label || s;
}

/** Resumo: totais e por categoria (nome + quantidade por linha de cadastro). */
function buildInventorySummary(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  let totalUnits = 0;
  const byCategory = new Map();
  list.forEach((it) => {
    const q = Number(it.quantity) || 0;
    totalUnits += q;
    const cat = (it.category && String(it.category).trim()) || 'Sem categoria';
    if (!byCategory.has(cat)) {
      byCategory.set(cat, { lines: [], units: 0 });
    }
    const block = byCategory.get(cat);
    block.units += q;
    block.lines.push({ id: it.id, name: it.name || '—', quantity: q });
  });
  const categories = Array.from(byCategory.entries()).sort((a, b) =>
    a[0].localeCompare(b[0], 'pt-BR', { sensitivity: 'base' })
  );
  return { totalUnits, totalLines: list.length, categories };
}

export default function PatrimonyPage() {
  const { token, isAuthenticated, canPatrimony, nome, email } = useAuth();
  const showInventory = canPatrimony;
  const [items, setItems] = useState([]);
  const [itemOptions, setItemOptions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [itemForm, setItemForm] = useState({
    id: null,
    name: '',
    category: '',
    quantity: 1,
    location: '',
    notes: '',
  });
  const [reqForm, setReqForm] = useState({
    title: '',
    description: '',
    coMinistries: '',
    linkedItemId: '',
  });
  const [savingItem, setSavingItem] = useState(false);
  const [savingReq, setSavingReq] = useState(false);
  const [inventoryPdfLoading, setInventoryPdfLoading] = useState(false);

  const linkSource = showInventory ? items : itemOptions;

  const inventorySummary = useMemo(() => buildInventorySummary(items), [items]);

  useEffect(() => {
    if (!token || !isAuthenticated || showInventory) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const opts = await apiGet('/api/patrimony/item-options', token);
        if (!cancelled) setItemOptions(Array.isArray(opts) ? opts : []);
      } catch {
        if (!cancelled) setItemOptions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, isAuthenticated, showInventory]);

  const refresh = useCallback(async () => {
    if (!token || !showInventory) return;
    setLoading(true);
    setErr('');
    try {
      const [it, rq] = await Promise.all([apiGet('/api/patrimony/items', token), apiGet('/api/patrimony/requests', token)]);
      setItems(Array.isArray(it) ? it : []);
      setRequests(Array.isArray(rq) ? rq : []);
    } catch (e) {
      setErr(e.message || 'Erro ao carregar.');
    } finally {
      setLoading(false);
    }
  }, [token, showInventory]);

  async function downloadInventoryPdf() {
    if (!token || !showInventory) return;
    setInventoryPdfLoading(true);
    setErr('');
    try {
      const blob = await apiDownloadBlob('/api/patrimony/inventory/pdf', token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'patrimonio-inventario.pdf';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e.message || 'Não foi possível baixar o relatório em PDF.');
    } finally {
      setInventoryPdfLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [refresh]);

  function editItem(row) {
    setItemForm({
      id: row.id,
      name: row.name || '',
      category: row.category || '',
      quantity: row.quantity ?? 1,
      location: row.location || '',
      notes: row.notes || '',
    });
  }

  function newItem() {
    setItemForm({ id: null, name: '', category: '', quantity: 1, location: '', notes: '' });
  }

  async function saveItem(e) {
    e.preventDefault();
    if (!token) return;
    setSavingItem(true);
    setErr('');
    try {
      const body = {
        name: itemForm.name.trim(),
        category: itemForm.category.trim() || null,
        quantity: Number(itemForm.quantity) || 0,
        location: itemForm.location.trim() || null,
        notes: itemForm.notes.trim() || null,
      };
      if (itemForm.id) {
        await apiPut(`/api/patrimony/items/${itemForm.id}`, body, token);
      } else {
        await apiPost('/api/patrimony/items', body, token);
      }
      newItem();
      await refresh();
    } catch (e2) {
      setErr(e2.message || 'Erro ao salvar item.');
    } finally {
      setSavingItem(false);
    }
  }

  async function removeItem(id) {
    if (!token || !window.confirm('Excluir este item do inventário?')) return;
    setErr('');
    try {
      await apiDelete(`/api/patrimony/items/${id}`, token);
      if (itemForm.id === id) newItem();
      await refresh();
    } catch (e2) {
      setErr(e2.message || 'Erro ao excluir.');
    }
  }

  async function submitRequest(e) {
    e.preventDefault();
    if (!token) return;
    setSavingReq(true);
    setErr('');
    try {
      const payload = {
        title: reqForm.title.trim(),
        description: reqForm.description.trim(),
        coMinistries: reqForm.coMinistries.trim() || null,
      };
      if (reqForm.linkedItemId) {
        payload.linkedItemId = parseInt(reqForm.linkedItemId, 10);
      }
      await apiPost('/api/patrimony/requests', payload, token);
      setReqForm({ title: '', description: '', coMinistries: '', linkedItemId: '' });
      if (showInventory) await refresh();
    } catch (e2) {
      setErr(e2.message || 'Erro ao enviar pedido.');
    } finally {
      setSavingReq(false);
    }
  }

  async function patchRequestStatus(id, status) {
    if (!token) return;
    setErr('');
    try {
      await apiPatch(`/api/patrimony/requests/${id}/status`, { status }, token);
      await refresh();
    } catch (e2) {
      setErr(e2.message || 'Erro ao atualizar status.');
    }
  }

  function linkedItemSelect(onChangeValue) {
    return (
      <label className="patrimony-linked-field">
        <span className="patrimony-linked-label">Item do inventário (vínculo)</span>
        <span className="patrimony-linked-hint muted">
          Escolha o cadastro que mais se aproxima do que deseja comprar ou manter. Se não existir, deixe em branco e
          descreva no texto.
        </span>
        <select
          value={reqForm.linkedItemId}
          onChange={(e) => setReqForm((f) => ({ ...f, linkedItemId: e.target.value }))}
          aria-label="Item do inventário relacionado ao pedido"
        >
          <option value="">Outro / ainda não cadastrado</option>
          {linkSource.map((it) => (
            <option key={it.id} value={String(it.id)}>
              {(it.category && `${it.category} · `) || ''}
              {it.name}
              {it.quantity != null ? ` (${it.quantity} em estoque)` : ''}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (!isAuthenticated) return <Navigate to="/app/calendario" replace />;

  if (!showInventory) {
    return (
      <div className="page admin-hub-page patrimony-page patrimony-page--request-only">
        <header className="admin-hub-hero">
          <p className="admin-hub-eyebrow">Patrimônio</p>
          <h1>Pedido ao patrimônio</h1>
          <p className="admin-hub-lead muted">
            Indique qual item do inventário o pedido refere (quando houver cadastro). O diretor de patrimônio acompanha
            pela área interna. Logado como <strong>{nome || email}</strong>.
          </p>
        </header>
        {err && (
          <p className="notice form-error" role="alert">
            {err}
          </p>
        )}
        <section className="card patrimony-panel patrimony-panel--solo">
          <h2>Novo pedido</h2>
          <form className="patrimony-req-form" onSubmit={submitRequest}>
            {linkedItemSelect()}
            <label>
              Título do pedido
              <input
                value={reqForm.title}
                onChange={(e) => setReqForm((f) => ({ ...f, title: e.target.value }))}
                required
                maxLength={200}
              />
            </label>
            <label>
              Descrição
              <textarea
                rows={4}
                value={reqForm.description}
                onChange={(e) => setReqForm((f) => ({ ...f, description: e.target.value }))}
                required
                maxLength={2000}
              />
            </label>
            <label>
              Ministérios em conjunto (opcional)
              <input
                value={reqForm.coMinistries}
                onChange={(e) => setReqForm((f) => ({ ...f, coMinistries: e.target.value }))}
                placeholder="Ex.: Louvor + Mídia"
                maxLength={400}
              />
            </label>
            <button type="submit" className="btn primary" disabled={savingReq}>
              {savingReq ? 'Enviando…' : 'Enviar pedido'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="page admin-hub-page patrimony-page">
      <header className="patrimony-page-head">
        <div>
          <p className="admin-hub-eyebrow">Patrimônio</p>
          <h1>Itens da igreja</h1>
          <p className="admin-hub-lead muted">
            Inventário, visão por categoria e pedidos de compra ou manutenção. Vincule cada pedido a um item cadastrado
            quando fizer sentido. <strong>{nome || email}</strong>
          </p>
        </div>
        <div className="patrimony-page-head-actions">
          <button type="button" className="btn outline sm" onClick={refresh} disabled={loading}>
            Atualizar
          </button>
          <button
            type="button"
            className="btn primary sm"
            disabled={loading || inventoryPdfLoading}
            onClick={() => void downloadInventoryPdf()}
          >
            {inventoryPdfLoading ? 'Gerando…' : 'Baixar relatório PDF'}
          </button>
        </div>
      </header>

      {err && (
        <p className="notice form-error" role="alert">
          {err}
        </p>
      )}

      <div className="patrimony-layout-main">
        <div className="patrimony-col patrimony-col--list">
          <section className="card patrimony-panel patrimony-panel--flush">
            <div className="patrimony-section-head">
              <h2>Itens cadastrados</h2>
              <p className="muted patrimony-section-sub">Cada linha é um tipo de bem e a quantidade em estoque.</p>
            </div>
            {loading ? (
              <p>Carregando…</p>
            ) : (
              <ul className="patrimony-item-list">
                {items.map((it) => (
                  <li key={it.id} className="patrimony-item-row">
                    <div className="patrimony-item-main">
                      <strong>{it.name}</strong>
                      <p className="muted patrimony-item-meta">
                        <span className="patrimony-item-cat">{it.category || 'Sem categoria'}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="patrimony-item-qty">Qtd. {it.quantity}</span>
                        {it.location ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            {it.location}
                          </>
                        ) : null}
                      </p>
                      {it.notes && <p className="patrimony-item-notes">{it.notes}</p>}
                    </div>
                    <div className="patrimony-item-actions">
                      <button type="button" className="btn ghost sm" onClick={() => editItem(it)}>
                        Editar
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => removeItem(it.id)}>
                        Excluir
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {!loading && inventorySummary && (
              <div className="patrimony-summary-block">
                <h3 className="patrimony-summary-title">Visão geral do inventário</h3>
                <div className="patrimony-summary-kpis">
                  <div className="patrimony-kpi">
                    <span className="patrimony-kpi-value">{inventorySummary.totalUnits}</span>
                    <span className="patrimony-kpi-label">unidades no total</span>
                  </div>
                  <div className="patrimony-kpi">
                    <span className="patrimony-kpi-value">{inventorySummary.totalLines}</span>
                    <span className="patrimony-kpi-label">cadastros (tipos de item)</span>
                  </div>
                  <div className="patrimony-kpi">
                    <span className="patrimony-kpi-value">{inventorySummary.categories.length}</span>
                    <span className="patrimony-kpi-label">categorias</span>
                  </div>
                </div>
                <div className="patrimony-category-grid">
                  {inventorySummary.categories.map(([cat, data]) => (
                    <article key={cat} className="patrimony-category-card">
                      <h4 className="patrimony-category-name">{cat}</h4>
                      <p className="patrimony-category-total">
                        <strong>{data.units}</strong> unidades · {data.lines.length} tipo
                        {data.lines.length === 1 ? '' : 's'}
                      </p>
                      <ul className="patrimony-category-lines">
                        {data.lines.map((line) => (
                          <li key={line.id}>
                            <span className="patrimony-line-name">{line.name}</span>
                            <span className="patrimony-line-qty">{line.quantity}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="patrimony-col patrimony-col--form">
          <form className="card patrimony-item-form patrimony-sticky-form" onSubmit={saveItem}>
            <h2>{itemForm.id ? 'Editar item' : 'Novo cadastro'}</h2>
            <p className="muted patrimony-form-tip">Use categorias consistentes (ex.: Som, Mídia) para o resumo acima.</p>
            <label>
              Nome do item
              <input value={itemForm.name} onChange={(e) => setItemForm((f) => ({ ...f, name: e.target.value }))} required />
            </label>
            <label>
              Categoria
              <input
                value={itemForm.category}
                onChange={(e) => setItemForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Som, Mídia, Mobiliário…"
              />
            </label>
            <label>
              Quantidade em estoque
              <input
                type="number"
                min={0}
                value={itemForm.quantity}
                onChange={(e) => setItemForm((f) => ({ ...f, quantity: e.target.value }))}
              />
            </label>
            <label>
              Local
              <input value={itemForm.location} onChange={(e) => setItemForm((f) => ({ ...f, location: e.target.value }))} />
            </label>
            <label>
              Observações
              <textarea rows={2} value={itemForm.notes} onChange={(e) => setItemForm((f) => ({ ...f, notes: e.target.value }))} />
            </label>
            <div className="patrimony-form-actions">
              {itemForm.id && (
                <button type="button" className="btn ghost" onClick={newItem}>
                  Novo (limpar)
                </button>
              )}
              <button type="submit" className="btn primary" disabled={savingItem}>
                {savingItem ? 'Salvando…' : itemForm.id ? 'Salvar' : 'Cadastrar'}
              </button>
            </div>
          </form>
        </aside>
      </div>

      <section className="card patrimony-panel patrimony-requests-section">
        <div className="patrimony-section-head">
          <h2>Pedidos de aquisição / manutenção</h2>
          <p className="muted patrimony-section-sub">
            Vincule ao item do inventário quando o pedido for sobre aquele bem (ex.: comprar mais unidades ou substituir).
          </p>
        </div>

        <div className="patrimony-requests-split">
          <form className="patrimony-req-form patrimony-req-form--boxed" onSubmit={submitRequest}>
            <h3 className="patrimony-req-form-title">Abrir pedido</h3>
            {linkedItemSelect()}
            <label>
              Título
              <input
                value={reqForm.title}
                onChange={(e) => setReqForm((f) => ({ ...f, title: e.target.value }))}
                required
                maxLength={200}
              />
            </label>
            <label>
              Descrição (modelo, urgência, quantidade desejada…)
              <textarea
                rows={4}
                value={reqForm.description}
                onChange={(e) => setReqForm((f) => ({ ...f, description: e.target.value }))}
                required
                maxLength={2000}
              />
            </label>
            <label>
              Ministérios em conjunto (opcional)
              <input
                value={reqForm.coMinistries}
                onChange={(e) => setReqForm((f) => ({ ...f, coMinistries: e.target.value }))}
                placeholder="Ex.: Louvor + Mídia"
                maxLength={400}
              />
            </label>
            <button type="submit" className="btn primary" disabled={savingReq}>
              {savingReq ? 'Enviando…' : 'Enviar pedido'}
            </button>
          </form>

          <div className="patrimony-req-list-wrap">
            <h3 className="patrimony-req-list-title">Pedidos registrados</h3>
            {loading ? (
              <p>Carregando…</p>
            ) : (
              <ul className="patrimony-req-cards">
                {requests.map((r) => (
                  <li key={r.id} className="patrimony-req-card">
                    <div className="patrimony-req-card-head">
                      <strong>{r.title}</strong>
                      <span className="patrimony-req-status">{statusLabel(r.status)}</span>
                    </div>
                    {r.linkedItemId ? (
                      <p className="patrimony-req-linkline">
                        <span className="patrimony-req-linkbadge">Vínculo</span>
                        {r.linkedItemCategory ? `${r.linkedItemCategory} · ` : ''}
                        <strong>{r.linkedItemName}</strong>
                        {r.linkedItemQuantity != null ? (
                          <span className="muted"> (estoque atual: {r.linkedItemQuantity})</span>
                        ) : null}
                      </p>
                    ) : (
                      <p className="patrimony-req-linkline muted">Sem vínculo a item cadastrado</p>
                    )}
                    <p className="muted patrimony-req-meta">
                      {r.requesterName || r.requesterEmail} · {r.createdAt ? new Date(r.createdAt).toLocaleString('pt-BR') : ''}
                    </p>
                    {r.coMinistries && <p className="patrimony-req-co">Conjunto: {r.coMinistries}</p>}
                    <p className="patrimony-req-desc">{r.description}</p>
                    <label className="patrimony-status-field">
                      Status
                      <select
                        value={r.status}
                        onChange={(e) => patchRequestStatus(r.id, e.target.value)}
                        aria-label={`Status do pedido ${r.title}`}
                      >
                        {STATUS_OPTS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {!loading && requests.length === 0 && <p className="muted">Nenhum pedido ainda.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

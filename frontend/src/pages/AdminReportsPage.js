import React, { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiDownloadBlob, apiGet, apiPatch, apiPost } from '../api/client';
import { useAuth } from '../context/AuthContext';

const KIND_OPTIONS = [
  { value: 'CESTA', label: 'Cestas básicas (unidades)' },
  { value: 'COBERTOR', label: 'Cobertores (unidades)' },
  { value: 'DIZIMO', label: 'Dízimo — pessoas / lançamentos' },
  { value: 'OFERTA', label: 'Oferta — pessoas / lançamentos' },
];

function kindLabel(k) {
  return KIND_OPTIONS.find((o) => o.value === k)?.label || k;
}

function parseDecimal(str) {
  if (str == null || String(str).trim() === '') return null;
  const n = Number(String(str).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function cultDateKey(d) {
  if (d == null || d === '') return '';
  return String(d).slice(0, 10);
}

function todayIsoDate() {
  const t = new Date();
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, '0');
  const da = String(t.getDate()).padStart(2, '0');
  return `${y}-${m}-${da}`;
}

const emptyTreasuryFormState = () => ({
  offeringCash: '',
  offeringPix: '',
  offeringCard: '',
  offeringTotal: '',
  offeringTotalConfirmed: false,
});

const emptyCultForm = () => ({
  cultDate: '',
  pastorsPresent: '',
  adults: '',
  children: '',
  visitors: '',
  totalAttendees: '',
  preacher: '',
  spiritBaptisms: '',
  conversions: '',
  childrenPresented: '',
  waterBaptisms: '',
  deaconsPresent: '',
});

export default function AdminReportsPage() {
  const {
    token,
    isAuthenticated,
    isAdmin,
    nome,
    email,
    canRelatoriosPage,
    canFillCultDiaconate,
    canFillTreasury,
  } = useAuth();

  const [cultList, setCultList] = useState([]);
  /** Data do culto (yyyy-mm-dd) à qual os lançamentos do tesoureiro se referem. */
  const [treasuryCultDate, setTreasuryCultDate] = useState(todayIsoDate);
  const [treasurySessionLoading, setTreasurySessionLoading] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState('');
  const [reportDetail, setReportDetail] = useState(null);
  const [cultForm, setCultForm] = useState(emptyCultForm);
  const [cultSaving, setCultSaving] = useState(false);
  const [treasuryForm, setTreasuryForm] = useState({
    offeringCash: '',
    offeringPix: '',
    offeringCard: '',
    offeringTotal: '',
    offeringTotalConfirmed: false,
  });
  const [treasurySaving, setTreasurySaving] = useState(false);
  const [titheDraft, setTitheDraft] = useState({ personName: '', amount: '', paymentCash: true });
  /** Linhas de dízimo ainda não gravadas — vão junto com ofertas no mesmo “Salvar”. */
  const [pendingTithes, setPendingTithes] = useState([]);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const [summaryDays, setSummaryDays] = useState(365);
  const [listDays, setListDays] = useState(120);
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [givingLoading, setGivingLoading] = useState(false);
  const [givingForm, setGivingForm] = useState({
    kind: 'CESTA',
    quantity: 1,
    amountReais: '',
    notes: '',
    serviceDate: '',
  });
  const [givingSaving, setGivingSaving] = useState(false);
  const [pdfDownloadingId, setPdfDownloadingId] = useState(null);
  const [givingPdfLoading, setGivingPdfLoading] = useState(false);

  const loadCultList = useCallback(async () => {
    if (!token || !canRelatoriosPage) return;
    const data = await apiGet('/api/cult-reports', token);
    setCultList(Array.isArray(data) ? data : []);
  }, [token, canRelatoriosPage]);

  const loadReportDetail = useCallback(
    async (id) => {
      if (!token || !id) {
        setReportDetail(null);
        return;
      }
      const d = await apiGet(`/api/cult-reports/${id}`, token);
      setReportDetail(d);
      setTreasuryForm({
        offeringCash: d.offeringCash != null ? String(d.offeringCash).replace('.', ',') : '',
        offeringPix: d.offeringPix != null ? String(d.offeringPix).replace('.', ',') : '',
        offeringCard: d.offeringCard != null ? String(d.offeringCard).replace('.', ',') : '',
        offeringTotal: d.offeringTotal != null ? String(d.offeringTotal).replace('.', ',') : '',
        offeringTotalConfirmed: Boolean(d.offeringTotalConfirmed),
      });
    },
    [token]
  );

  useEffect(() => {
    if (!token || !canRelatoriosPage) return undefined;
    let cancelled = false;
    (async () => {
      try {
        await loadCultList();
      } catch (e) {
        if (!cancelled) setErr(e.message || 'Erro ao carregar relatórios.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, canRelatoriosPage, loadCultList]);

  const applyTreasuryDetailToForm = useCallback((d) => {
    setTreasuryForm({
      offeringCash: d.offeringCash != null ? String(d.offeringCash).replace('.', ',') : '',
      offeringPix: d.offeringPix != null ? String(d.offeringPix).replace('.', ',') : '',
      offeringCard: d.offeringCard != null ? String(d.offeringCard).replace('.', ',') : '',
      offeringTotal: d.offeringTotal != null ? String(d.offeringTotal).replace('.', ',') : '',
      offeringTotalConfirmed: Boolean(d.offeringTotalConfirmed),
    });
  }, []);

  /** Abre ou reutiliza o registro do culto na data informada (tesoureiro/admin). */
  const openTreasurySession = useCallback(async () => {
    if (!token || !canFillTreasury || !treasuryCultDate) return null;
    const d = await apiPost('/api/cult-reports/open-for-date', { cultDate: treasuryCultDate }, token);
    const id = String(d.id);
    setSelectedReportId(id);
    setReportDetail(d);
    applyTreasuryDetailToForm(d);
    return id;
  }, [token, canFillTreasury, treasuryCultDate, applyTreasuryDetailToForm]);

  useEffect(() => {
    if (!canFillTreasury || !token) return undefined;
    if (!treasuryCultDate) {
      setTreasurySessionLoading(false);
      setSelectedReportId('');
      setReportDetail(null);
      setTreasuryForm(emptyTreasuryFormState());
      return undefined;
    }
    let cancelled = false;
    setTreasurySessionLoading(true);
    setPendingTithes([]);
    (async () => {
      try {
        const d = await apiPost('/api/cult-reports/open-for-date', { cultDate: treasuryCultDate }, token);
        if (cancelled) return;
        setSelectedReportId(String(d.id));
        setReportDetail(d);
        applyTreasuryDetailToForm(d);
        setErr('');
      } catch (e) {
        if (!cancelled) {
          setErr(e.message || 'Não foi possível preparar o lançamento para esta data. Verifique permissão (tesoureiro ou admin) e se o backend está atualizado.');
          setSelectedReportId('');
          setReportDetail(null);
        }
      } finally {
        if (!cancelled) setTreasurySessionLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [treasuryCultDate, canFillTreasury, token, applyTreasuryDetailToForm]);

  /** Diaconato + tesoureiro: mesma data no relatório e na tesouraria. */
  useEffect(() => {
    if (!canFillCultDiaconate || !canFillTreasury || !cultForm.cultDate) return;
    if (treasuryCultDate !== cultForm.cultDate) {
      setTreasuryCultDate(cultForm.cultDate);
    }
  }, [canFillCultDiaconate, canFillTreasury, cultForm.cultDate, treasuryCultDate]);

  const treasuryFieldsReady = Boolean(treasuryCultDate && selectedReportId && !treasurySessionLoading);

  const saveDiaconateAndTreasury = useCallback(
    async (reportId) => {
      const body = {
        offeringCash: parseDecimal(treasuryForm.offeringCash),
        offeringPix: parseDecimal(treasuryForm.offeringPix),
        offeringCard: parseDecimal(treasuryForm.offeringCard),
        offeringTotal: parseDecimal(treasuryForm.offeringTotal),
        offeringTotalConfirmed: treasuryForm.offeringTotalConfirmed,
      };
      await apiPatch(`/api/cult-reports/${reportId}/treasury`, body, token);
      for (const line of pendingTithes) {
        await apiPost(
          `/api/cult-reports/${reportId}/tithes`,
          {
            personName: line.personName.trim(),
            amount: line.amount,
            paymentCash: line.paymentCash,
          },
          token
        );
      }
    },
    [token, treasuryForm, pendingTithes]
  );

  const refreshGiving = useCallback(async () => {
    if (!token || !isAdmin) return;
    setGivingLoading(true);
    try {
      const [s, r] = await Promise.all([
        apiGet(`/api/admin/giving/summary?days=${summaryDays}`, token),
        apiGet(`/api/admin/giving/records?days=${listDays}`, token),
      ]);
      setSummary(s);
      setRecords(Array.isArray(r) ? r : []);
    } catch {
      /* ignore */
    } finally {
      setGivingLoading(false);
    }
  }, [token, isAdmin, summaryDays, listDays]);

  useEffect(() => {
    refreshGiving();
  }, [refreshGiving]);

  async function submitCultReport(e) {
    e.preventDefault();
    if (!token || !canFillCultDiaconate) return;
    if (canFillTreasury) {
      setErr('Use o botão no final da tesouraria para salvar o relatório do culto junto com ofertas e dízimos.');
      return;
    }
    setCultSaving(true);
    setErr('');
    setInfo('');
    try {
      const payload = {
        cultDate: cultForm.cultDate,
        pastorsPresent: cultForm.pastorsPresent.trim() || null,
        adults: cultForm.adults === '' ? null : parseInt(cultForm.adults, 10),
        children: cultForm.children === '' ? null : parseInt(cultForm.children, 10),
        visitors: cultForm.visitors === '' ? null : parseInt(cultForm.visitors, 10),
        totalAttendees: cultForm.totalAttendees === '' ? null : parseInt(cultForm.totalAttendees, 10),
        preacher: cultForm.preacher.trim() || null,
        spiritBaptisms: cultForm.spiritBaptisms === '' ? null : parseInt(cultForm.spiritBaptisms, 10),
        conversions: cultForm.conversions === '' ? null : parseInt(cultForm.conversions, 10),
        childrenPresented: cultForm.childrenPresented === '' ? null : parseInt(cultForm.childrenPresented, 10),
        waterBaptisms: cultForm.waterBaptisms === '' ? null : parseInt(cultForm.waterBaptisms, 10),
        deaconsPresent: cultForm.deaconsPresent.trim() || null,
      };
      const saved = await apiPost('/api/cult-reports', payload, token);
      setInfo('Relatório de culto salvo.');
      setCultForm(emptyCultForm());
      await loadCultList();
      if (saved?.cultDate) {
        setTreasuryCultDate(cultDateKey(saved.cultDate));
      }
    } catch (e2) {
      setErr(e2.message || 'Erro ao salvar relatório.');
    } finally {
      setCultSaving(false);
    }
  }

  function addTitheToPending(e) {
    e.preventDefault();
    if (!canFillTreasury) return;
    if (!treasuryFieldsReady) {
      setErr('Aguarde o lançamento desta data ou use “Atualizar data”.');
      return;
    }
    const amt = parseDecimal(titheDraft.amount);
    if (!titheDraft.personName.trim() || amt == null || amt <= 0) {
      setErr('Informe nome e valor válidos para o dízimo.');
      return;
    }
    setErr('');
    setPendingTithes((rows) => [
      ...rows,
      { personName: titheDraft.personName.trim(), amount: amt, paymentCash: titheDraft.paymentCash },
    ]);
    setTitheDraft({ personName: '', amount: '', paymentCash: true });
    setInfo('Dízimo incluído na lista — será gravado ao salvar no final.');
  }

  function removePendingTithe(idx) {
    setPendingTithes((rows) => rows.filter((_, i) => i !== idx));
  }

  async function submitTreasuryOnly() {
    if (!token || !canFillTreasury) return;
    if (!treasuryCultDate) {
      setErr('Informe a data do culto.');
      return;
    }
    setTreasurySaving(true);
    setErr('');
    setInfo('');
    try {
      let reportId = selectedReportId;
      if (!reportId) {
        reportId = await openTreasurySession();
      }
      if (!reportId) {
        setErr('Não foi possível identificar o lançamento. Tente o botão “Atualizar data”.');
        return;
      }
      await saveDiaconateAndTreasury(reportId);
      setPendingTithes([]);
      setInfo('Ofertas e dízimos salvos.');
      await loadCultList();
      await loadReportDetail(reportId);
    } catch (e2) {
      setErr(e2.message || 'Erro ao salvar ofertas e dízimos.');
    } finally {
      setTreasurySaving(false);
    }
  }

  async function submitCombinedCultAndTreasury() {
    if (!token || !canFillCultDiaconate || !canFillTreasury) return;
    if (!cultForm.cultDate) {
      setErr('Informe a data do culto no relatório.');
      return;
    }
    if (!treasuryCultDate || cultForm.cultDate !== treasuryCultDate) {
      setErr('A data do relatório e a da tesouraria precisam ser a mesma.');
      return;
    }
    setTreasurySaving(true);
    setCultSaving(true);
    setErr('');
    setInfo('');
    try {
      const payload = {
        cultDate: cultForm.cultDate,
        pastorsPresent: cultForm.pastorsPresent.trim() || null,
        adults: cultForm.adults === '' ? null : parseInt(cultForm.adults, 10),
        children: cultForm.children === '' ? null : parseInt(cultForm.children, 10),
        visitors: cultForm.visitors === '' ? null : parseInt(cultForm.visitors, 10),
        totalAttendees: cultForm.totalAttendees === '' ? null : parseInt(cultForm.totalAttendees, 10),
        preacher: cultForm.preacher.trim() || null,
        spiritBaptisms: cultForm.spiritBaptisms === '' ? null : parseInt(cultForm.spiritBaptisms, 10),
        conversions: cultForm.conversions === '' ? null : parseInt(cultForm.conversions, 10),
        childrenPresented: cultForm.childrenPresented === '' ? null : parseInt(cultForm.childrenPresented, 10),
        waterBaptisms: cultForm.waterBaptisms === '' ? null : parseInt(cultForm.waterBaptisms, 10),
        deaconsPresent: cultForm.deaconsPresent.trim() || null,
      };
      const saved = await apiPost('/api/cult-reports', payload, token);
      const reportId = String(saved.id);
      setSelectedReportId(reportId);
      await saveDiaconateAndTreasury(reportId);
      setPendingTithes([]);
      setInfo('Relatório do culto, ofertas e dízimos salvos.');
      setCultForm(emptyCultForm());
      if (saved?.cultDate) {
        setTreasuryCultDate(cultDateKey(saved.cultDate));
      }
      await loadCultList();
      await loadReportDetail(reportId);
    } catch (e2) {
      setErr(e2.message || 'Erro ao salvar relatório e tesouraria.');
    } finally {
      setTreasurySaving(false);
      setCultSaving(false);
    }
  }

  async function downloadGivingAdministrativePdf() {
    if (!token || !isAdmin) return;
    setGivingPdfLoading(true);
    setErr('');
    setInfo('');
    try {
      const d = Math.min(3650, Math.max(1, Number(listDays) || 120));
      const blob = await apiDownloadBlob(`/api/admin/giving/pdf?days=${d}`, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `doacoes-administrativas-ultimos-${d}d.pdf`;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e2) {
      setErr(e2.message || 'Não foi possível baixar o PDF de doações.');
    } finally {
      setGivingPdfLoading(false);
    }
  }

  async function downloadCultReportPdf(c) {
    if (!token || !c?.id) return;
    setPdfDownloadingId(c.id);
    setErr('');
    setInfo('');
    try {
      const blob = await apiDownloadBlob(`/api/cult-reports/${c.id}/pdf`, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const d = c.cultDate ? String(c.cultDate).slice(0, 10) : `id-${c.id}`;
      a.download = `relatorio-culto-${d}.pdf`;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e2) {
      setErr(e2.message || 'Não foi possível baixar o PDF.');
    } finally {
      setPdfDownloadingId(null);
    }
  }

  async function handleGivingAdd(e) {
    e.preventDefault();
    if (!token || !isAdmin) return;
    setGivingSaving(true);
    setErr('');
    try {
      const payload = {
        kind: givingForm.kind,
        quantity: Number(givingForm.quantity) || 1,
        notes: givingForm.notes.trim() || null,
        serviceDate: givingForm.serviceDate || null,
      };
      if (givingForm.amountReais.trim()) {
        const amt = Number(givingForm.amountReais.replace(',', '.'));
        if (!Number.isFinite(amt)) {
          setErr('Valor em reais inválido.');
          setGivingSaving(false);
          return;
        }
        payload.amountReais = amt;
      }
      await apiPost('/api/admin/giving/records', payload, token);
      setGivingForm((f) => ({ ...f, quantity: 1, amountReais: '', notes: '', serviceDate: '' }));
      await refreshGiving();
    } catch (e2) {
      setErr(e2.message || 'Erro ao salvar lançamento.');
    } finally {
      setGivingSaving(false);
    }
  }

  if (!isAuthenticated) return <Navigate to="/app/calendario" replace />;
  if (!canRelatoriosPage) return <Navigate to="/app" replace />;

  return (
    <div className="page admin-hub-page admin-reports-page">
      <header className="admin-hub-hero">
        <p className="admin-hub-eyebrow">Igreja</p>
        <h1>Relatórios</h1>
        <p className="admin-hub-lead muted">
          Relatório de cada culto (diaconato) e lançamento de ofertas e dízimos (tesoureiro). Administradores também
          acessam o consolidado de doações da ação social.
        </p>
      </header>

      {info && <p className="notice notice-info">{info}</p>}
      {err && (
        <p className="notice form-error" role="alert">
          {err}
        </p>
      )}

      {canFillCultDiaconate && (
        <section className="card cult-report-card" aria-labelledby="cult-report-title">
          <h2 id="cult-report-title">Relatório culto</h2>
          <p className="cult-report-filler muted">
            Preenchido por: <strong>{nome || '—'}</strong>
            {email ? (
              <>
                {' '}
                (<span className="cult-report-email">{email}</span>)
              </>
            ) : null}
          </p>
          <form
            className="cult-report-form"
            onSubmit={(e) => {
              if (canFillTreasury) {
                e.preventDefault();
                return;
              }
              void submitCultReport(e);
            }}
          >
            <label>
              Data do culto
              <input
                type="date"
                required
                value={cultForm.cultDate}
                onChange={(e) => setCultForm((f) => ({ ...f, cultDate: e.target.value }))}
              />
            </label>
            <label>
              Pastores presentes
              <textarea
                rows={2}
                value={cultForm.pastorsPresent}
                onChange={(e) => setCultForm((f) => ({ ...f, pastorsPresent: e.target.value }))}
                placeholder="Nomes ou observações"
              />
            </label>
            <div className="cult-report-grid-4">
              <label>
                Adultos
                <input
                  type="number"
                  min={0}
                  value={cultForm.adults}
                  onChange={(e) => setCultForm((f) => ({ ...f, adults: e.target.value }))}
                />
              </label>
              <label>
                Crianças
                <input
                  type="number"
                  min={0}
                  value={cultForm.children}
                  onChange={(e) => setCultForm((f) => ({ ...f, children: e.target.value }))}
                />
              </label>
              <label>
                Visitantes
                <input
                  type="number"
                  min={0}
                  value={cultForm.visitors}
                  onChange={(e) => setCultForm((f) => ({ ...f, visitors: e.target.value }))}
                />
              </label>
              <label>
                Total
                <input
                  type="number"
                  min={0}
                  value={cultForm.totalAttendees}
                  onChange={(e) => setCultForm((f) => ({ ...f, totalAttendees: e.target.value }))}
                />
              </label>
            </div>
            <label>
              Pregador
              <input
                value={cultForm.preacher}
                onChange={(e) => setCultForm((f) => ({ ...f, preacher: e.target.value }))}
                placeholder="Nome do pregador"
              />
            </label>
            <div className="cult-report-grid-4">
              <label>
                Batismo c/ Espírito Santo
                <input
                  type="number"
                  min={0}
                  value={cultForm.spiritBaptisms}
                  onChange={(e) => setCultForm((f) => ({ ...f, spiritBaptisms: e.target.value }))}
                />
              </label>
              <label>
                Conversões
                <input
                  type="number"
                  min={0}
                  value={cultForm.conversions}
                  onChange={(e) => setCultForm((f) => ({ ...f, conversions: e.target.value }))}
                />
              </label>
              <label>
                Crianças apresentadas
                <input
                  type="number"
                  min={0}
                  value={cultForm.childrenPresented}
                  onChange={(e) => setCultForm((f) => ({ ...f, childrenPresented: e.target.value }))}
                />
              </label>
              <label>
                Batismo nas águas
                <input
                  type="number"
                  min={0}
                  value={cultForm.waterBaptisms}
                  onChange={(e) => setCultForm((f) => ({ ...f, waterBaptisms: e.target.value }))}
                />
              </label>
            </div>
            <label>
              Diáconos (quem serviu neste culto)
              <textarea
                rows={3}
                value={cultForm.deaconsPresent}
                onChange={(e) => setCultForm((f) => ({ ...f, deaconsPresent: e.target.value }))}
                placeholder="Nomes dos diáconos na recepção, salão, etc."
              />
            </label>
            {canFillTreasury ? (
              <p className="muted cult-report-combined-hint">
                Você também pode lançar tesouraria: preencha a tesouraria abaixo e use o botão <strong>Salvar tudo</strong> no
                final para gravar o relatório do culto, ofertas e dízimos de uma vez.
              </p>
            ) : null}
            {!canFillTreasury ? (
              <button type="submit" className="btn primary" disabled={cultSaving}>
                {cultSaving ? 'Salvando…' : 'Salvar relatório do culto'}
              </button>
            ) : null}
          </form>
        </section>
      )}

      {canFillTreasury && (
        <section className="card cult-treasury-panel" aria-labelledby="treasury-panel-title">
          <header className="cult-treasury-panel-head">
            <p className="cult-treasury-banner">A partir daqui somente o tesoureiro preenche</p>
            <h2 id="treasury-panel-title" className="cult-treasury-panel-title">
              Tesouraria — ofertas e dízimos
            </h2>
            <p className="muted cult-treasury-panel-lead">
              Preencha ofertas e dízimos; use um único <strong>Salvar tudo</strong> ao terminar (ofertas e dízimos vão
              juntos). Administradores também podem usar esta área.
            </p>
          </header>

          <div className="cult-treasury-step">
            <span className="cult-treasury-step-num">1</span>
            <div className="cult-treasury-step-body">
              <h3 className="cult-treasury-step-title">Data do culto</h3>
              {canFillCultDiaconate && canFillTreasury ? (
                <p className="muted cult-treasury-date-sync-note">
                  A data segue o campo <strong>Data do culto</strong> do relatório acima (
                  {treasuryCultDate
                    ? new Date(`${treasuryCultDate}T12:00:00`).toLocaleDateString('pt-BR')
                    : '—'}
                  ).
                </p>
              ) : null}
              <div className="cult-treasury-date-toolbar">
                <label className="cult-treasury-date-block">
                  <span className="cult-treasury-date-label">Data do culto</span>
                  <input
                    type="date"
                    className="cult-treasury-date-native"
                    value={treasuryCultDate}
                    onChange={(e) => setTreasuryCultDate(e.target.value)}
                    aria-label="Data do culto"
                    disabled={Boolean(canFillCultDiaconate && canFillTreasury)}
                  />
                </label>
                <button
                  type="button"
                  className="btn outline cult-treasury-date-refresh"
                  disabled={!treasuryCultDate || treasurySessionLoading || (canFillCultDiaconate && canFillTreasury)}
                  onClick={async () => {
                    if (!token || !canFillTreasury || !treasuryCultDate) return;
                    setTreasurySessionLoading(true);
                    setErr('');
                    try {
                      await openTreasurySession();
                    } catch (e) {
                      setErr(e.message || 'Erro ao atualizar esta data.');
                    } finally {
                      setTreasurySessionLoading(false);
                    }
                  }}
                >
                  Atualizar data
                </button>
              </div>
              <p className="cult-treasury-status" role="status">
                {treasurySessionLoading && <span className="cult-treasury-status-loading">Carregando lançamento…</span>}
                {!treasurySessionLoading && treasuryFieldsReady && (
                  <span className="cult-treasury-status-ok">
                    Pronto para lançar em{' '}
                    {treasuryCultDate
                      ? new Date(`${treasuryCultDate}T12:00:00`).toLocaleDateString('pt-BR')
                      : '—'}
                  </span>
                )}
                {!treasurySessionLoading && treasuryCultDate && !selectedReportId && (
                  <span className="cult-treasury-status-warn">
                    Ainda sem sessão para esta data — use &quot;Atualizar data&quot; ou aguarde.
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className={`cult-treasury-step ${!treasuryFieldsReady ? 'is-disabled' : ''}`}>
            <span className="cult-treasury-step-num">2</span>
            <div className="cult-treasury-step-body">
              <h3 className="cult-treasury-step-title">Ofertas</h3>
              <div className="cult-offering-form cult-treasury-offer-form">
                <div className="cult-report-grid-4">
                  <label>
                    Dinheiro
                    <input
                      inputMode="decimal"
                      value={treasuryForm.offeringCash}
                      onChange={(e) => setTreasuryForm((f) => ({ ...f, offeringCash: e.target.value }))}
                      placeholder="0,00"
                      disabled={!treasuryFieldsReady}
                    />
                  </label>
                  <label>
                    Pix
                    <input
                      inputMode="decimal"
                      value={treasuryForm.offeringPix}
                      onChange={(e) => setTreasuryForm((f) => ({ ...f, offeringPix: e.target.value }))}
                      placeholder="0,00"
                      disabled={!treasuryFieldsReady}
                    />
                  </label>
                  <label>
                    Cartão
                    <input
                      inputMode="decimal"
                      value={treasuryForm.offeringCard}
                      onChange={(e) => setTreasuryForm((f) => ({ ...f, offeringCard: e.target.value }))}
                      placeholder="0,00"
                      disabled={!treasuryFieldsReady}
                    />
                  </label>
                </div>
                <div className="cult-offering-total-row">
                  <label className="cult-offering-total-field">
                    Total
                    <input
                      inputMode="decimal"
                      value={treasuryForm.offeringTotal}
                      onChange={(e) => setTreasuryForm((f) => ({ ...f, offeringTotal: e.target.value }))}
                      placeholder="0,00"
                      disabled={!treasuryFieldsReady}
                    />
                  </label>
                  <label className="cult-checkbox-total cult-offering-total-check">
                    <input
                      type="checkbox"
                      checked={treasuryForm.offeringTotalConfirmed}
                      onChange={(e) => setTreasuryForm((f) => ({ ...f, offeringTotalConfirmed: e.target.checked }))}
                      disabled={!treasuryFieldsReady}
                    />
                    <span>Total conferido</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className={`cult-treasury-step ${!treasuryFieldsReady ? 'is-disabled' : ''}`}>
            <span className="cult-treasury-step-num">3</span>
            <div className="cult-treasury-step-body">
              <h3 className="cult-treasury-step-title">Dízimos</h3>
              <div className="cult-tithe-form cult-tithe-form-grid">
                <label className="cult-tithe-field-nome">
                  Nome
                  <input
                    value={titheDraft.personName}
                    onChange={(e) => setTitheDraft((f) => ({ ...f, personName: e.target.value }))}
                    placeholder="Nome do dizimista"
                    disabled={!treasuryFieldsReady}
                  />
                </label>
                <label className="cult-tithe-field-valor">
                  Valor
                  <input
                    inputMode="decimal"
                    value={titheDraft.amount}
                    onChange={(e) => setTitheDraft((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0,00"
                    disabled={!treasuryFieldsReady}
                  />
                </label>
                <fieldset className="cult-tithe-forma-segment cult-tithe-field-forma">
                  <legend>Forma</legend>
                  <div className="cult-tithe-forma-segment-inner" role="radiogroup" aria-label="Forma do pagamento">
                    <label
                      className={`cult-tithe-forma-segment-option${titheDraft.paymentCash ? ' is-active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="tithe-payment"
                        checked={titheDraft.paymentCash}
                        onChange={() => setTitheDraft((f) => ({ ...f, paymentCash: true }))}
                        disabled={!treasuryFieldsReady}
                      />
                      Dinheiro
                    </label>
                    <label
                      className={`cult-tithe-forma-segment-option${!titheDraft.paymentCash ? ' is-active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="tithe-payment"
                        checked={!titheDraft.paymentCash}
                        onChange={() => setTitheDraft((f) => ({ ...f, paymentCash: false }))}
                        disabled={!treasuryFieldsReady}
                      />
                      Pix
                    </label>
                  </div>
                </fieldset>
                <div className="cult-tithe-field-inserir">
                  <button type="button" className="btn outline" disabled={!treasuryFieldsReady} onClick={addTitheToPending}>
                    Adicionar à lista
                  </button>
                </div>
              </div>

              {(Array.isArray(reportDetail?.tithes) && reportDetail.tithes.length > 0) || pendingTithes.length > 0 ? (
                <div className="admin-users-table-scroll cult-tithe-table-wrap">
                  <p className="cult-tithe-list-caption muted">
                    Dízimos já salvos nesta data e linhas na lista (gravadas ao salvar no final)
                  </p>
                  <table className="admin-users-table">
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>Valor</th>
                        <th>Forma</th>
                        <th aria-label="Remover" />
                      </tr>
                    </thead>
                    <tbody>
                      {(reportDetail?.tithes || []).map((t) => (
                        <tr key={`saved-${t.id}`}>
                          <td>{t.personName}</td>
                          <td>
                            {t.amount != null
                              ? Number(t.amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                              : '—'}
                          </td>
                          <td>{t.paymentCash ? 'Dinheiro' : 'Pix'}</td>
                          <td />
                        </tr>
                      ))}
                      {pendingTithes.map((t, idx) => (
                        <tr key={`pending-${idx}`} className="cult-tithe-row-pending">
                          <td>{t.personName}</td>
                          <td>
                            {Number(t.amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                          <td>{t.paymentCash ? 'Dinheiro' : 'Pix'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn outline sm"
                              onClick={() => removePendingTithe(idx)}
                              disabled={treasurySaving}
                            >
                              Remover
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <div className="cult-treasury-final-save">
                <button
                  type="button"
                  className="btn primary cult-treasury-save-all"
                  disabled={
                    treasurySaving ||
                    cultSaving ||
                    !treasuryFieldsReady ||
                    (canFillCultDiaconate && canFillTreasury && !cultForm.cultDate)
                  }
                  onClick={() => {
                    if (canFillCultDiaconate && canFillTreasury) {
                      void submitCombinedCultAndTreasury();
                    } else {
                      void submitTreasuryOnly();
                    }
                  }}
                >
                  {treasurySaving || cultSaving
                    ? 'Salvando…'
                    : canFillCultDiaconate && canFillTreasury
                      ? 'Salvar relatório do culto, ofertas e dízimos'
                      : 'Salvar ofertas e dízimos'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="card cult-report-list-card" aria-labelledby="cult-list-title">
        <h2 id="cult-list-title">Relatórios de culto recentes</h2>
        <div className="admin-users-table-scroll">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>Data culto</th>
                <th>Preenchido por</th>
                <th>Pregador</th>
                <th>Total</th>
                <th>Dízimos (linhas)</th>
                <th>Relatório</th>
              </tr>
            </thead>
            <tbody>
              {cultList.map((c) => (
                <tr key={c.id}>
                  <td>{c.cultDate ? new Date(c.cultDate + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}</td>
                  <td>{c.filledByName || c.filledByEmail || '—'}</td>
                  <td>{c.preacher || '—'}</td>
                  <td>{c.totalAttendees ?? '—'}</td>
                  <td>{c.titheLinesCount ?? 0}</td>
                  <td>
                    <button
                      type="button"
                      className="btn outline sm cult-report-pdf-btn"
                      disabled={pdfDownloadingId === c.id}
                      onClick={() => void downloadCultReportPdf(c)}
                      aria-label={`Baixar relatório em PDF do culto de ${c.cultDate ? new Date(c.cultDate + 'T12:00:00').toLocaleDateString('pt-BR') : 'data'}`}
                    >
                      {pdfDownloadingId === c.id ? '…' : 'Baixar PDF'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cultList.length === 0 && <p className="muted">Nenhum relatório ainda.</p>}
      </section>

      {isAdmin && (
        <section className="card admin-giving-admin-section" aria-labelledby="giving-admin-title">
          <h2 id="giving-admin-title">Lançamentos administrativos (cestas, cobertores, consolidado)</h2>
          <p className="muted">
            Uso da secretaria / administração — não confundir com o relatório de culto acima. O PDF usa o mesmo período
            da opção <strong>Tabela (dias)</strong> abaixo.
          </p>
          <div className="admin-giving-summary-toolbar">
            <label className="admin-hub-period">
              Resumo (dias)
              <select value={summaryDays} onChange={(e) => setSummaryDays(Number(e.target.value))}>
                <option value={30}>30</option>
                <option value={90}>90</option>
                <option value={365}>365</option>
                <option value={3650}>Tudo</option>
              </select>
            </label>
            <label className="admin-hub-period">
              Tabela (dias)
              <select value={listDays} onChange={(e) => setListDays(Number(e.target.value))}>
                <option value={30}>30</option>
                <option value={90}>90</option>
                <option value={120}>120</option>
                <option value={365}>365</option>
              </select>
            </label>
            <button type="button" className="btn outline sm" onClick={refreshGiving} disabled={givingLoading}>
              Atualizar
            </button>
            <button
              type="button"
              className="btn primary sm admin-giving-pdf-btn"
              disabled={givingLoading || givingPdfLoading}
              onClick={() => void downloadGivingAdministrativePdf()}
            >
              {givingPdfLoading ? 'Gerando…' : 'Baixar PDF (doações)'}
            </button>
          </div>
          <div className="admin-hub-stats admin-giving-summary-cards">
            <article className="card admin-hub-stat">
              <h3>Cestas</h3>
              <p className="admin-hub-stat-value">{givingLoading ? '…' : summary?.cestas ?? '—'}</p>
            </article>
            <article className="card admin-hub-stat">
              <h3>Cobertores</h3>
              <p className="admin-hub-stat-value">{givingLoading ? '…' : summary?.cobertores ?? '—'}</p>
            </article>
            <article className="card admin-hub-stat">
              <h3>Dízimo (qtd.)</h3>
              <p className="admin-hub-stat-value">{givingLoading ? '…' : summary?.dizimoPessoas ?? '—'}</p>
            </article>
            <article className="card admin-hub-stat">
              <h3>Oferta (qtd.)</h3>
              <p className="admin-hub-stat-value">{givingLoading ? '…' : summary?.ofertaPessoas ?? '—'}</p>
            </article>
          </div>
          <div className="admin-giving-grid">
            <form className="card admin-giving-form" onSubmit={handleGivingAdd}>
              <h3>Novo lançamento</h3>
              <label>
                Tipo
                <select value={givingForm.kind} onChange={(e) => setGivingForm((f) => ({ ...f, kind: e.target.value }))}>
                  {KIND_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantidade
                <input
                  type="number"
                  min={1}
                  value={givingForm.quantity}
                  onChange={(e) => setGivingForm((f) => ({ ...f, quantity: e.target.value }))}
                />
              </label>
              <label>
                Valor R$ (opcional)
                <input
                  value={givingForm.amountReais}
                  onChange={(e) => setGivingForm((f) => ({ ...f, amountReais: e.target.value }))}
                />
              </label>
              <label>
                Data (opcional)
                <input
                  type="date"
                  value={givingForm.serviceDate}
                  onChange={(e) => setGivingForm((f) => ({ ...f, serviceDate: e.target.value }))}
                />
              </label>
              <label>
                Observações
                <textarea rows={2} value={givingForm.notes} onChange={(e) => setGivingForm((f) => ({ ...f, notes: e.target.value }))} />
              </label>
              <button type="submit" className="btn primary" disabled={givingSaving}>
                {givingSaving ? '…' : 'Registrar'}
              </button>
            </form>
            <div className="card admin-giving-table-wrap">
              <h3>Histórico</h3>
              <div className="admin-users-table-scroll">
                <table className="admin-users-table admin-giving-table">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Tipo</th>
                      <th>Qtd</th>
                      <th>Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td>{r.createdAt ? new Date(r.createdAt).toLocaleString('pt-BR') : '—'}</td>
                        <td>{kindLabel(r.kind)}</td>
                        <td>{r.quantity}</td>
                        <td>{r.amountReais != null ? Number(r.amountReais).toLocaleString('pt-BR') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

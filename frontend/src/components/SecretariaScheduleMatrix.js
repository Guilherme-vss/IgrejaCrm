import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../api/client';

/** Colunas alinhadas ao exemplo da escala (títulos na UI; role/ministry como na página Escala). */
const MATRIX_BLOCKS = [
  {
    id: 'louvor',
    title: 'Louvor, dança e instrumentos',
    columns: [
      { colId: 'lv-min', header: 'Ministro', roleTitle: 'Diretor Musical', ministryName: 'Louvor' },
      { colId: 'lv-dan', header: 'Dança', roleTitle: 'Ministra de Dança', ministryName: 'Dança' },
      { colId: 'lv-tec', header: 'Teclado', roleTitle: 'Teclado', ministryName: 'Louvor' },
      { colId: 'lv-bat', header: 'Bateria', roleTitle: 'Bateria', ministryName: 'Louvor' },
      { colId: 'lv-baix', header: 'Baixo', roleTitle: 'Baixo', ministryName: 'Louvor' },
      { colId: 'lv-gt', header: 'Guitarra', roleTitle: 'Guitarra', ministryName: 'Louvor' },
      { colId: 'lv-viol', header: 'Violão', roleTitle: 'Violão', ministryName: 'Louvor' },
    ],
  },
  {
    id: 'midia',
    title: 'Mídia e áudio-visual',
    columns: [
      { colId: 'md-trans', header: 'Transmissão', roleTitle: 'Transmissão', ministryName: 'Mídia' },
      { colId: 'md-mesa', header: 'Mesa', roleTitle: 'Operador de Som', ministryName: 'Mídia' },
      { colId: 'md-tel', header: 'Telão', roleTitle: 'Operador de Projeção', ministryName: 'Mídia' },
      { colId: 'md-redes', header: 'Rede', roleTitle: 'Redes sociais', ministryName: 'Mídia' },
    ],
  },
  {
    id: 'apoio',
    title: 'Palavra, diáconos e crianças',
    columns: [
      { colId: 'ap-pal', header: 'Palavra', roleTitle: 'Ministração', ministryName: 'Pregação' },
      { colId: 'ap-dia', header: 'Diáconos', roleTitle: 'Recepção', ministryName: 'Diaconato' },
      { colId: 'ap-prof', header: 'Professora', roleTitle: 'Professor(a) Infantil', ministryName: 'Salinhas das Crianças' },
      { colId: 'ap-aux', header: 'Auxiliar', roleTitle: 'Auxiliar Infantil', ministryName: 'Salinhas das Crianças' },
    ],
  },
];

const WEEK_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIsoDate(y, m0, day) {
  return `${y}-${pad2(m0 + 1)}-${pad2(day)}`;
}

function parseLocalDate(iso) {
  const [yy, mm, dd] = String(iso).split('-').map(Number);
  return new Date(yy, mm - 1, dd);
}

function eventLocalDate(ev) {
  const raw = ev.startAt || ev.start_at;
  if (!raw) return null;
  const s = String(raw);
  const d = s.indexOf('T') >= 0 ? s.slice(0, 10) : s.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return d;
}

function cellKey(dateIso, colId) {
  return `${dateIso}::${colId}`;
}

export default function SecretariaScheduleMatrix({ token, onToast }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [includeWedFri, setIncludeWedFri] = useState(true);
  const [cultRows, setCultRows] = useState([]);
  const [manualExtras, setManualExtras] = useState([]);
  const [cellMap, setCellMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [specialDate, setSpecialDate] = useState('');
  const [specialPreset, setSpecialPreset] = useState('FAMILIA');
  const [specialCustom, setSpecialCustom] = useState('');

  const monthLabel = useMemo(
    () =>
      new Date(year, month - 1, 1).toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
      }),
    [year, month]
  );

  const allColIds = useMemo(
    () => MATRIX_BLOCKS.flatMap((b) => b.columns.map((c) => c.colId)),
    []
  );

  const colById = useMemo(() => {
    const m = {};
    MATRIX_BLOCKS.forEach((b) => {
      b.columns.forEach((c) => {
        m[c.colId] = c;
      });
    });
    return m;
  }, []);

  const buildRows = useCallback((evList, y, m, wedFri, extras) => {
      const dates = new Set();
      (Array.isArray(evList) ? evList : []).forEach((ev) => {
        const d = eventLocalDate(ev);
        if (d) dates.add(d);
      });
      extras.forEach((e) => {
        if (e.date) dates.add(e.date);
      });
      if (wedFri) {
        const last = new Date(y, m, 0).getDate(); /* m = 1–12: último dia desse mês civil */
        for (let day = 1; day <= last; day++) {
          const dt = new Date(y, m - 1, day);
          const w = dt.getDay();
          if (w === 3 || w === 5) {
            dates.add(toIsoDate(y, m - 1, day));
          }
        }
      }
      const sorted = Array.from(dates).sort();
      return sorted.map((iso) => {
        const dt = parseLocalDate(iso);
        const dnum = dt.getDate();
        const w = dt.getDay();
        const base = WEEK_SHORT[w];
        const ex = extras.find((e) => e.date === iso);
        const line2 = ex ? ex.label : '';
        const isSpecial = Boolean(ex);
        return {
          dateIso: iso,
          dayNum: dnum,
          line1: base,
          line2,
          isSpecial,
        };
      });
  }, []);

  const reload = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const last = new Date(year, month, 0);
      const from = toIsoDate(year, month - 1, 1);
      const to = toIsoDate(year, month - 1, last.getDate());
      const [evs, sched] = await Promise.all([
        apiGet(`/api/events/month?year=${year}&month=${month}`, token),
        apiGet(`/api/schedule/range?from=${from}&to=${to}`, token),
      ]);
      const rows = buildRows(evs, year, month, includeWedFri, manualExtras);
      setCultRows(rows);
      const nextMap = {};
      (Array.isArray(sched) ? sched : []).forEach((s) => {
        const d = s.serviceDate;
        if (!d) return;
        const dateIso = String(d).slice(0, 10);
        allColIds.forEach((cid) => {
          const col = colById[cid];
          if (!col) return;
          if (
            String(s.ministryName || '').toLowerCase() === col.ministryName.toLowerCase() &&
            String(s.roleTitle || '').toLowerCase() === col.roleTitle.toLowerCase()
          ) {
            nextMap[cellKey(dateIso, cid)] = s.personName || '';
          }
        });
      });
      setCellMap(nextMap);
    } catch (e) {
      onToast?.(e.message || 'Erro ao carregar calendário/escala.', null);
    } finally {
      setLoading(false);
    }
  }, [token, year, month, includeWedFri, manualExtras, buildRows, allColIds, colById, onToast]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setCell = (dateIso, colId, value) => {
    const k = cellKey(dateIso, colId);
    setCellMap((prev) => ({ ...prev, [k]: value }));
  };

  const getCell = (dateIso, colId) => cellMap[cellKey(dateIso, colId)] || '';

  const serviceNameForRow = (row) => {
    if (row.line2) return `${row.line1} · ${row.line2}`;
    return `Culto · ${row.line1}`;
  };

  const saveMatrix = async () => {
    setSaving(true);
    onToast?.(null, null);
    const assignments = [];
    cultRows.forEach((row) => {
      const sn = serviceNameForRow(row);
      MATRIX_BLOCKS.forEach((block) => {
        block.columns.forEach((col) => {
          const name = String(getCell(row.dateIso, col.colId) || '').trim();
          if (!name) return;
          assignments.push({
            serviceDate: row.dateIso,
            serviceName: sn.length > 120 ? sn.slice(0, 120) : sn,
            ministryName: col.ministryName,
            roleTitle: col.roleTitle,
            personName: name.length > 120 ? name.slice(0, 120) : name,
          });
        });
      });
    });
    if (assignments.length === 0) {
      onToast?.('Preenche pelo menos um nome numa célula antes de guardar.', null);
      setSaving(false);
      return;
    }
    const localDup = detectLocalDuplicate(assignments);
    if (localDup) {
      onToast?.(localDup, null);
      setSaving(false);
      return;
    }
    try {
      const res = await apiPost('/api/secretaria/schedule-matrix', { assignments }, token);
      onToast?.(
        null,
        `${res.message || 'Guardado.'} ${res.created != null ? `(${res.created} novas linhas)` : ''}${res.skippedDuplicates ? ` · ${res.skippedDuplicates} já existiam` : ''}`
      );
      await reload();
    } catch (e) {
      onToast?.(e.message || 'Erro ao guardar.', null);
    } finally {
      setSaving(false);
    }
  };

  const addSpecialCult = () => {
    if (!specialDate || !/^\d{4}-\d{2}-\d{2}$/.test(specialDate)) {
      onToast?.('Escolhe uma data válida.', null);
      return;
    }
    let label = specialPreset;
    if (specialPreset === 'OUTRO') {
      label = (specialCustom || '').trim() || 'ESPECIAL';
    }
    if (manualExtras.some((e) => e.date === specialDate && e.label === label)) {
      setSpecialOpen(false);
      return;
    }
    setManualExtras((prev) => [...prev, { date: specialDate, label: label.toUpperCase() }]);
    setSpecialOpen(false);
    setSpecialCustom('');
  };

  return (
    <div className="secretaria-matrix">
      <div className="secretaria-matrix-toolbar">
        <label className="secretaria-matrix-field">
          <span>Mês</span>
          <input
            type="month"
            className="secretaria-input"
            value={`${year}-${pad2(month)}`}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              const [y, mo] = v.split('-').map(Number);
              setYear(y);
              setMonth(mo);
            }}
          />
        </label>
        <label className="secretaria-matrix-check">
          <input
            type="checkbox"
            checked={includeWedFri}
            onChange={(e) => setIncludeWedFri(e.target.checked)}
          />
          <span>Incluir quartas e sextas do mês (mesmo sem evento no calendário)</span>
        </label>
        <button type="button" className="btn ghost" onClick={() => setSpecialOpen(true)}>
          Inserir culto especial
        </button>
        <button type="button" className="btn primary" disabled={saving || loading} onClick={saveMatrix}>
          {saving ? 'A guardar…' : 'Guardar na escala'}
        </button>
      </div>
      <p className="secretaria-matrix-hint">
        As linhas vêm dos <strong>eventos aprovados no calendário</strong> desse mês (uma data por dia com culto) e das
        quartas/sexta se marcares a opção. Cultos especiais (família, ceia, missões…) usam o botão acima. A mesma pessoa
        não pode aparecer em duas funções no mesmo dia — o sistema bloqueia ao guardar.
      </p>
      {loading ? <p className="muted">A carregar calendário e escala…</p> : null}
      <h3 className="secretaria-matrix-title">Escala de {monthLabel}</h3>

      {MATRIX_BLOCKS.map((block) => (
        <div key={block.id} className="secretaria-matrix-block">
          <h4 className="secretaria-matrix-block-title">{block.title}</h4>
          <div className="secretaria-matrix-scroll">
            <table className="secretaria-matrix-table">
              <thead>
                <tr>
                  <th className="secretaria-matrix-th-day">Dia</th>
                  <th className="secretaria-matrix-th-data">Data / culto</th>
                  {block.columns.map((c) => (
                    <th key={c.colId} className="secretaria-matrix-th-role">
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cultRows.map((row) => (
                  <tr
                    key={`${block.id}-${row.dateIso}`}
                    className={row.isSpecial ? 'secretaria-matrix-tr--special' : ''}
                  >
                    <td className="secretaria-matrix-td-day">{row.dayNum}</td>
                    <td className="secretaria-matrix-td-data">
                      <span className="secretaria-matrix-data-l1">{row.line1}</span>
                      {row.line2 ? <span className="secretaria-matrix-data-l2">{row.line2}</span> : null}
                    </td>
                    {block.columns.map((c) => (
                      <td key={c.colId}>
                        <input
                          type="text"
                          className="secretaria-matrix-cell"
                          value={getCell(row.dateIso, c.colId)}
                          onChange={(e) => setCell(row.dateIso, c.colId, e.target.value)}
                          placeholder="—"
                          aria-label={`${row.dateIso} ${c.header}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {specialOpen ? (
        <div className="secretaria-matrix-modal-backdrop" role="presentation" onClick={() => setSpecialOpen(false)}>
          <div
            className="secretaria-matrix-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="smodal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="smodal-title">Inserir culto especial</h3>
            <p className="muted">A data passa a aparecer na grelha com o tipo escolhido (linha destacada).</p>
            <label className="secretaria-field secretaria-field--wide">
              <span>Data</span>
              <input type="date" className="secretaria-input" value={specialDate} onChange={(e) => setSpecialDate(e.target.value)} />
            </label>
            <label className="secretaria-field secretaria-field--wide">
              <span>Tipo</span>
              <select className="secretaria-input" value={specialPreset} onChange={(e) => setSpecialPreset(e.target.value)}>
                <option value="FAMILIA">Família</option>
                <option value="SANTA CEIA">Santa ceia</option>
                <option value="MISSOES">Missões</option>
                <option value="OUTRO">Outro (texto)</option>
              </select>
            </label>
            {specialPreset === 'OUTRO' ? (
              <label className="secretaria-field secretaria-field--wide">
                <span>Descrição curta</span>
                <input
                  className="secretaria-input"
                  value={specialCustom}
                  onChange={(e) => setSpecialCustom(e.target.value)}
                  placeholder="Ex.: Vigília"
                />
              </label>
            ) : null}
            <div className="secretaria-matrix-modal-actions">
              <button type="button" className="btn ghost" onClick={() => setSpecialOpen(false)}>
                Cancelar
              </button>
              <button type="button" className="btn primary" onClick={addSpecialCult}>
                Adicionar à grelha
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function detectLocalDuplicate(assignments) {
  const map = new Map();
  for (const a of assignments) {
    const person = normalizeName(a.personName);
    if (!person) continue;
    const key = `${a.serviceDate}|${person}`;
    if (!map.has(key)) {
      map.set(key, a.roleTitle);
    } else if (String(map.get(key)).toLowerCase() !== String(a.roleTitle).toLowerCase()) {
      return `Na matriz, a mesma pessoa está em funções diferentes no dia ${a.serviceDate} ("${map.get(key)}" e "${a.roleTitle}").`;
    }
  }
  return null;
}

function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9ç\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

import React, { useEffect, useState } from 'react';
import { apiGet } from '../api/client';

export default function CellsPage() {
  const [cells, setCells] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/cells');
        if (!cancelled) setCells(data);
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

  return (
    <div className="page">
      <h1>Células</h1>
      <p className="page-lead">Encontros em casas para comunhão, palavra e oração.</p>
      {loading && <p>Carregando…</p>}
      {err && <p className="form-error">{err}</p>}
      <ul className="card-list">
        {cells.map((c) => (
          <li key={c.id} className="card">
            <h2>{c.name}</h2>
            <p>
              <strong>Líder:</strong> {c.leaderName}
            </p>
            <p>
              <strong>Quando:</strong> {c.meetingDay} {c.meetingTime && `às ${c.meetingTime}`}
            </p>
            {c.location && (
              <p>
                <strong>Onde:</strong> {c.location}
              </p>
            )}
          </li>
        ))}
      </ul>
      {!loading && cells.length === 0 && <p>Nenhuma célula cadastrada.</p>}
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../api/client';

export default function LeadersPage() {
  const [leaders, setLeaders] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/leaders');
        if (!cancelled) setLeaders(data);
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
    leaders.forEach((l) => {
      if (!m.has(l.department)) m.set(l.department, []);
      m.get(l.department).push(l);
    });
    return m;
  }, [leaders]);

  return (
    <div className="page">
      <h1>Líderes</h1>
      <p className="page-lead">Quem cuida de cada departamento — troque fotos reais no painel / API.</p>
      {loading && <p>Carregando…</p>}
      {err && <p className="form-error">{err}</p>}
      {[...byDept.entries()].map(([dept, list]) => (
        <section key={dept} className="dept-section">
          <h2>{dept}</h2>
          <div className="leaders-grid">
            {list.map((l) => (
              <article key={l.id} className="leader-card">
                <div
                  className="leader-photo"
                  style={
                    l.photoUrl
                      ? { backgroundImage: `url(${l.photoUrl})` }
                      : { background: 'linear-gradient(135deg,#3d2b1f,#8b6914)' }
                  }
                  role="img"
                  aria-label={l.name}
                />
                <h3>{l.name}</h3>
                <p className="muted">{l.roleTitle}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
      {!loading && leaders.length === 0 && <p>Nenhum líder cadastrado.</p>}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { apiGet } from '../api/client';

export default function SocialPage() {
  const [projects, setProjects] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/social/projects');
        if (!cancelled) setProjects(data);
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
      <h1>Ação social</h1>
      <p className="page-lead">Projetos e campanhas que levam o amor de Cristo à prática.</p>
      {loading && <p>Carregando…</p>}
      {err && <p className="form-error">{err}</p>}
      <div className="social-grid">
        {projects.map((p) => (
          <article key={p.id} className="social-card">
            {p.imageUrl && (
              <div
                className="social-card-img"
                style={{ backgroundImage: `url(${p.imageUrl})` }}
                role="img"
                aria-label={p.title}
              />
            )}
            <div className="social-card-body">
              <h2>{p.title}</h2>
              {p.eventDate && (
                <p className="muted">
                  {new Date(p.eventDate).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              )}
              <p>{p.description}</p>
            </div>
          </article>
        ))}
      </div>
      {!loading && projects.length === 0 && <p>Nenhum projeto cadastrado.</p>}
    </div>
  );
}

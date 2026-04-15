import React, { useMemo, useState } from 'react';
import { CHURCH_NAME } from '../config';
import { CHOREOGRAPHY_VIDEOS } from '../data/choreographyVideos';

const DANCE_THUMB_FALLBACK =
  'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?w=640&h=360&fit=crop';

function youtubeVideoId(url) {
  const s = String(url || '');
  const m =
    s.match(/[?&]v=([\w-]{11})/) ||
    s.match(/youtu\.be\/([\w-]{11})/) ||
    s.match(/embed\/([\w-]{11})/);
  return m ? m[1] : null;
}

function thumbForUrl(url) {
  const id = youtubeVideoId(url);
  if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  return DANCE_THUMB_FALLBACK;
}

export default function ChoreographyPage() {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return CHOREOGRAPHY_VIDEOS;
    return CHOREOGRAPHY_VIDEOS.filter(
      (v) =>
        String(v.title).toLowerCase().includes(t) ||
        String(v.subtitle || '')
          .toLowerCase()
          .includes(t)
    );
  }, [q]);

  return (
    <div className="page choreography-page">
      <header className="choreography-hero">
        <p className="choreography-kicker">Ministério de dança</p>
        <h1>Coreografias</h1>
        <p className="choreography-lead muted">
          Vídeos de referência com <strong>nome da música</strong>, miniatura e link direto para assistir ou ensaiar. Use a
          busca para achar uma coreografia rápido — em celular, toque no card para abrir o vídeo.
        </p>
        <div className="choreography-search-wrap">
          <label className="choreography-search-label" htmlFor="choreography-search">
            Buscar por música ou descrição
          </label>
          <input
            id="choreography-search"
            type="search"
            className="choreography-search-input"
            placeholder="Ex.: graça, santo, ensaio…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </div>
      </header>

      {filtered.length === 0 ? (
        <p className="notice muted choreography-empty">Nenhum resultado para &ldquo;{q}&rdquo;. Limpe a busca ou tente outra palavra.</p>
      ) : (
        <ul className="choreography-grid">
          {filtered.map((v) => {
            const thumb = thumbForUrl(v.videoUrl);
            return (
              <li key={v.id} className="choreography-card">
                <a
                  href={v.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="choreography-card-link"
                  aria-label={`Abrir vídeo: ${v.title}`}
                >
                  <div className="choreography-thumb-wrap">
                    <img src={thumb} alt="" className="choreography-thumb" loading="lazy" width={640} height={360} />
                    <span className="choreography-play-badge" aria-hidden="true">
                      ▶ Assistir
                    </span>
                  </div>
                  <div className="choreography-card-body">
                    <h2 className="choreography-card-title">{v.title}</h2>
                    {v.subtitle ? <p className="choreography-card-sub muted">{v.subtitle}</p> : null}
                    <span className="choreography-card-cta">Abrir em nova aba</span>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <section className="card choreography-note">
        <h2 className="choreography-note-title">Para líderes e equipe</h2>
        <p className="muted">
          Os links acima são exemplos de layout. Edite o arquivo <code>src/data/choreographyVideos.js</code> com os
          vídeos reais da {CHURCH_NAME} (YouTube recomendado para miniaturas automáticas).
        </p>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { apiGet } from '../api/client';

const INITIATIVES = [
  {
    id: 'cestas',
    title: 'Cestas básicas de alimentos',
    icon: '🧺',
    imgClass: 'social-card-img--cestas',
    body: (
      <>
        <p>
          Entregamos <strong>cestas básicas</strong> com alimentos essenciais para pessoas e
          famílias em situação de vulnerabilidade. É uma forma simples e direta de mostrar o cuidado
          de Cristo na prática, respeitando a dignidade de quem recebe.
        </p>
      </>
    ),
    tags: [{ label: 'Doação alimentar', mod: '' }],
  },
  {
    id: 'cobertores',
    title: 'Cobertores',
    icon: '🛏️',
    imgClass: 'social-card-img--cobertores',
    body: (
      <>
        <p>
          Distribuímos <strong>cobertores</strong> para quem precisa se aquecer com mais dignidade
          nos dias frios. Pequeno gesto, grande acolhimento — especialmente para idosos e quem mora
          em situação precária.
        </p>
      </>
    ),
    tags: [{ label: 'Acolhimento', mod: '' }],
  },
  {
    id: 'saude',
    title: 'Campanhas de saúde e conscientização',
    icon: '💛',
    imgClass: 'social-card-img--saude',
    body: (
      <>
        <p>
          Promovemos <strong>eventos e campanhas ligadas à saúde</strong> da comunidade, com
          informação e cuidado. Entre elas estão o <strong>Setembro Amarelo</strong> (prevenção ao
          suicídio e valorização da saúde mental) e iniciativas de conscientização sobre{' '}
          <strong>câncer de mama</strong>, como o <strong>Outubro Rosa</strong>, sempre com foco em
          prevenção, apoio e respeito a cada história.
        </p>
      </>
    ),
    tags: [
      { label: 'Setembro Amarelo', mod: 'social-tag-yellow' },
      { label: 'Outubro Rosa', mod: 'social-tag-pink' },
      { label: 'Saúde da comunidade', mod: '' },
    ],
  },
];

const PULSE_ITEMS = ['Cestas básicas', 'Cobertores', 'Setembro Amarelo', 'Outubro Rosa', 'Saúde'];

export default function SocialPage() {
  const [apiProjects, setApiProjects] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/social/projects');
        if (!cancelled) setApiProjects(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setApiProjects([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="page-paint page-paint--social">
      <div className="page social-page">
        <header className="social-hero">
          <div className="social-hero-ribbon" aria-hidden="true" />
          <p className="social-hero-kicker">Amor em ação</p>
          <h1>Ação social</h1>
          <p className="social-hero-lead">
            Por enquanto, nossas ações são objetivas: ajuda com alimentos e aquecimento, e eventos
            que lembram a cuidar da vida e da saúde de quem está ao nosso redor.
          </p>
          <div className="social-hero-pills" role="list" aria-label="Frentes de atuação">
            {PULSE_ITEMS.map((label) => (
              <span key={label} className="social-hero-pill" role="listitem">
                {label}
              </span>
            ))}
          </div>
        </header>

        <p className="social-page-intro">
          Tudo isso nasce do evangelho: servir o próximo com amor, sem barulho desnecessário, mas com
          constância. Se você quiser participar como voluntário ou indicar alguém que precise de
          ajuda, fale com a liderança da igreja ou com a secretaria.
        </p>

        {apiProjects.length > 0 ? (
          <div className="social-api-block" aria-labelledby="social-api-title">
            <h2 id="social-api-title">Iniciativas e datas (secretaria)</h2>
            <p className="muted" style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '0.92rem' }}>
              Projetos registados pela equipa — incluindo campanhas e visitas agendadas.
            </p>
            <div className="social-api-grid">
              {apiProjects.map((p) => (
                <article key={p.id} className="social-api-card">
                  <h3>{p.title}</h3>
                  {p.eventDate ? (
                    <p className="muted" style={{ margin: '0.25rem 0', fontSize: '0.82rem' }}>
                      <strong>Data:</strong>{' '}
                      {new Date(`${p.eventDate}T12:00:00`).toLocaleDateString('pt-BR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  ) : null}
                  {p.description ? <p>{p.description}</p> : null}
                </article>
              ))}
            </div>
          </div>
        ) : null}

        <div className="social-grid">
          {INITIATIVES.map((item, index) => (
            <article
              key={item.id}
              className="social-card"
              style={{ '--social-delay': `${0.08 + index * 0.09}s` }}
            >
              <div className={`social-card-visual ${item.imgClass}`} aria-hidden="true">
                <span className="social-card-blob" />
                <span className="social-card-icon">{item.icon}</span>
              </div>
              <div className="social-card-body">
                <h2>{item.title}</h2>
                {item.body}
                {item.tags?.length > 0 && (
                  <ul className="social-card-tags">
                    {item.tags.map((t) => (
                      <li key={t.label} className={t.mod || undefined}>
                        {t.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

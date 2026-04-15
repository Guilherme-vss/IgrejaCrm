import React, { useCallback, useEffect, useRef, useState } from 'react';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1400&h=875&fit=crop&auto=format&q=85';

/** Brasil + fé (até foto oficial da Aimee); Cristo Redentor — gratidão ao país e missão. */
const FALLBACK_AIMEE_STORY =
  'https://images.unsplash.com/photo-1535189043414-2421c3b39235?w=1400&h=875&fit=crop&auto=format&q=85';

const chapters = [
  {
    id: 'origens',
    title: 'Raízes do avivamento',
    kicker: 'Pentecostes até hoje',
    image:
      'https://images.unsplash.com/photo-1507692049640-3499587f1b12?w=1400&h=875&fit=crop&auto=format&q=85',
    imageAlt: 'Bíblia aberta com luz suave — Palavra de Deus e a mesma convicção de Atos 2',
    text: (
      <>
        <p>
          O avivamento pentecostal moderno ganhou força após{' '}
          <strong>1906</strong>, com a reunião na <strong>Rua Azusa</strong>, em Los Angeles, onde
          centenas experimentaram uma nova dimensão da presença de Deus, línguas e cura. Essa chama
          atravessou oceanos e chegou ao Brasil nas primeiras décadas do século XX, por meio de
          missionários e publicações, plantando entre nós a convicção de que o Espírito Santo
          continua atuando como em Atos 2.
        </p>
        <p>
          Em todo o país, pequenas congregações nasceram em salas, fundos de lojas e templos
          simples — sempre com a Bíblia aberta, o louvor vibrante e a expectativa de sinais que
          acompanham a pregação do evangelho. É nessa mesma linha que a{' '}
          <strong>Igreja do Evangelho Quadrangular</strong> caminha no mundo.
        </p>
      </>
    ),
    imageLeft: true,
    accent: 'red',
  },
  {
    id: 'fundacao',
    title: 'O sonho dos fundadores',
    kicker: 'Comunidade e Palavra',
    image:
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1400&h=875&fit=crop&auto=format&q=85',
    imageAlt: 'Equipe reunida em conversa — discipulado, acolhimento e vida em comunidade',
    text: (
      <>
        <p>
          Nossa comunidade local surgiu do desejo de <strong>fazer discípulos</strong>, servir o
          próximo sem distinção e guardar a mensagem central: <em>Jesus Salva, Jesus Cura, Jesus
          Batiza com o Espírito Santo</em>, e que Ele é o Rei que <strong>breve voltará</strong>.
        </p>
        <p>
          Os fundadores reuniram famílias, ensinaram a Palavra com fidelidade e abriram as portas
          para quem buscava esperança. Cada culto era também um compromisso com a cidade: comida,
          visitas, escuta e oração.
        </p>
      </>
    ),
    imageLeft: false,
    accent: 'yellow',
  },
  {
    id: 'aimee',
    title: 'Aimee e a bandeira da fé',
    kicker: 'Memória viva',
    image: '/aimee-bandeira.jpg',
    imageFallback: FALLBACK_AIMEE_STORY,
    imageAlt:
      'Aimee com a bandeira — se a foto não carregar, mostramos uma imagem ilustrativa de fé e Brasil',
    text: (
      <>
        <p>
          <strong>Aimee</strong> faz parte da memória viva desta casa: em um momento marcante,
          segurando a <strong>bandeira</strong>, ela representou o compromisso de adorar a Deus com
          gratidão ao país e de levar Cristo a cada bairro. Quando houver a foto oficial, ela
          aparecerá aqui em destaque.
        </p>
        <p>
          Esse gesto lembra que nossa identidade não é só cultural — é espiritual: somos povo
          enviado, sal da terra e luz do mundo, sob a mesma bandeira do amor de Cristo.
        </p>
      </>
    ),
    imageLeft: true,
    accent: 'blue',
  },
  {
    id: 'hoje',
    title: 'Hoje e o que vem',
    kicker: 'IEQ em movimento',
    image:
      'https://images.unsplash.com/photo-1559027615-cd462890f831?w=1400&h=875&fit=crop&auto=format&q=85',
    imageAlt: 'Voluntários servindo refeições — ação social, cuidado com o próximo e missão na cidade',
    text: (
      <>
        <p>
          Seguimos em <strong>células</strong>, <strong>ação social</strong>, formação de líderes e
          cultos de celebração. Acreditamos que o melhor capítulo da nossa história ainda está por
          vir — até o retorno de Jesus, continuamos firmes na missão.
        </p>
        <p>Você é convidado a caminhar conosco. Há lugar para você nesta família.</p>
      </>
    ),
    imageLeft: false,
    accent: 'purple',
  },
];

function ChapterBlock({ chapter, isActive, chapterRef }) {
  const imgRef = useRef(null);
  const [src, setSrc] = useState(chapter.image);

  useEffect(() => {
    setSrc(chapter.image);
  }, [chapter.image]);

  const layoutClass =
    chapter.imageLeft === true
      ? 'history-chapter history-chapter--img-left'
      : 'history-chapter history-chapter--img-right';

  const accent = chapter.accent || 'blue';

  const handleImgError = () => {
    if (chapter.imageFallback && src !== chapter.imageFallback) {
      setSrc(chapter.imageFallback);
      return;
    }
    if (src !== FALLBACK_IMAGE) setSrc(FALLBACK_IMAGE);
  };

  const aimeeClass = chapter.id === 'aimee' ? ' history-chapter--aimee' : '';

  return (
    <article
      ref={chapterRef}
      className={`${layoutClass}${isActive ? ' history-chapter--active' : ''} history-chapter--accent-${accent}${aimeeClass}`}
      data-chapter-id={chapter.id}
    >
      <div className="history-text">
        <p className="history-chapter-kicker">{chapter.kicker}</p>
        <h3>{chapter.title}</h3>
        <div className="history-body">{chapter.text}</div>
      </div>
      <figure className="history-figure">
        <div className="history-figure-frame">
          <img
            ref={imgRef}
            src={src}
            alt={chapter.imageAlt}
            loading={chapter.id === 'origens' ? 'eager' : 'lazy'}
            decoding="async"
            sizes="(max-width: 900px) 100vw, min(520px, 45vw)"
            onError={handleImgError}
          />
        </div>
      </figure>
    </article>
  );
}

export default function ChurchHistoryScroll() {
  const [active, setActive] = useState(chapters[0].id);
  const rootRef = useRef(null);
  const chapterRefs = useRef({});

  const setChapterRef = useCallback((id, el) => {
    if (el) chapterRefs.current[id] = el;
    else delete chapterRefs.current[id];
  }, []);

  const scrollToChapter = useCallback((id) => {
    const el = chapterRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const els = root.querySelectorAll('[data-chapter-id]');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const id = en.target.getAttribute('data-chapter-id');
            if (id) setActive(id);
          }
        });
      },
      { root: null, threshold: 0.38, rootMargin: '-6% 0px -6% 0px' }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="history-root" ref={rootRef}>
      <header className="history-intro">
        <div className="history-intro-badge" aria-hidden="true">
          Jesus Salva · Cura · Batiza · Voltará
        </div>
        <h2>Nossa história</h2>
        <p className="history-intro-lead">
          Quatro momentos que conectam o avivamento pentecostal à vida da nossa igreja. Role a página
          ou toque nas fotos abaixo para ir direto a cada capítulo — as imagens acompanham o que
          você está lendo.
        </p>

        <nav className="history-filmstrip" aria-label="Capítulos da história">
          {chapters.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`history-filmstrip-item${active === c.id ? ' history-filmstrip-item--active' : ''}`}
              onClick={() => scrollToChapter(c.id)}
              aria-current={active === c.id ? 'true' : undefined}
              aria-label={`Ir para: ${c.title}`}
            >
              <span className="history-filmstrip-thumb">
                <img
                  src={c.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const step = el.getAttribute('data-img-err') || '0';
                    if (step === '2') return;
                    if (step === '0') {
                      el.setAttribute('data-img-err', '1');
                      el.src = c.imageFallback || FALLBACK_IMAGE;
                      return;
                    }
                    el.setAttribute('data-img-err', '2');
                    el.src = FALLBACK_IMAGE;
                  }}
                />
              </span>
              <span className="history-filmstrip-label">{c.title}</span>
            </button>
          ))}
        </nav>

        <div className="history-progress" role="tablist" aria-label="Progresso na história">
          {chapters.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active === c.id}
              className={`history-dot history-dot--${i + 1}${active === c.id ? ' active' : ''}`}
              onClick={() => scrollToChapter(c.id)}
              aria-label={`Capítulo ${i + 1}: ${c.title}`}
            />
          ))}
        </div>
      </header>
      <div className="history-track">
        {chapters.map((c) => (
          <ChapterBlock
            key={c.id}
            chapter={c}
            isActive={active === c.id}
            chapterRef={(el) => setChapterRef(c.id, el)}
          />
        ))}
      </div>
    </div>
  );
}

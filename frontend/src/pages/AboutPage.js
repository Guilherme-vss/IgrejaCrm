import React from 'react';
import ChurchHistoryScroll from '../components/ChurchHistoryScroll';
import { CHURCH_NAME, SLOGAN_PARTS, SLOGAN_COLORS } from '../config';
import { MINISTRY_AREA_LINKS } from '../ministryNav';

/** Trechos institucionais por ministério (página pública). */
const MINISTRY_INTROS = {
  MIN_MIDIA:
    'Somos responsáveis pela transmissão, som, imagens e comunicação visual nos cultos — para que a mensagem chegue com clareza a quem está na igreja e em casa, com excelência e sensibilidade ao Espírito.',
  MIN_LOUVOR:
    'Preparamos os momentos de adoração com reverência e alegria, cuidando do repertório, ensaios e da sensibilidade espiritual de cada culto, para que todos possam encontrar a presença de Deus.',
  MIN_DANCA:
    'Expressamos a fé também pelo corpo, em coreografias que honram a Deus e ajudam a congregação a entrar em um clima de adoração — arte a serviço do evangelho.',
  MIN_JUNIKIDS:
    'Acolhemos as crianças com ensino bíblico lúdico, segurança e carinho, para que as famílias possam cultuar com tranquilidade e os pequenos cresçam amando a Palavra.',
  CDL_SECRETARIA:
    'Somos o ponto de contato com informações, cadastros, eventos e apoio prático — organizando com ordem e acolhimento para que ninguém se perca no meio do caminho.',
};

/** Frase curta por ministério (visual). */
const MINISTRY_TAGS = {
  MIN_MIDIA: 'Comunicação que conecta',
  MIN_LOUVOR: 'Adoração em espírito e verdade',
  MIN_DANCA: 'Corpo e coração rendidos',
  MIN_JUNIKIDS: 'O futuro da igreja hoje',
  CDL_SECRETARIA: 'Porta aberta, resposta humana',
};

/** Fotos que ilustram cada ministério (Unsplash). */
const MINISTRY_IMAGES = {
  MIN_MIDIA:
    'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&h=450&fit=crop&auto=format&q=82',
  MIN_LOUVOR:
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&h=450&fit=crop&auto=format&q=82',
  MIN_DANCA:
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=450&fit=crop&auto=format&q=82',
  MIN_JUNIKIDS:
    'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&h=450&fit=crop&auto=format&q=82',
  CDL_SECRETARIA:
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&h=450&fit=crop&auto=format&q=82',
};

const MINISTRY_IMAGE_ALT = {
  MIN_MIDIA: 'Mesa com equipamento de vídeo e edição — transmissão e mídia',
  MIN_LOUVOR: 'Microfone em estúdio — música e adoração',
  MIN_DANCA: 'Ensaio de dança em grupo — movimento e arte a serviço da adoração',
  MIN_JUNIKIDS: 'Criança lendo com atenção — ensino e acolhimento',
  CDL_SECRETARIA: 'Aperto de mãos em ambiente de trabalho — acolhimento e organização',
};

const HIGHLIGHTS = [
  {
    icon: '🤝',
    title: 'Um só corpo',
    text: 'Diferentes dons, mesma fé — cada pessoa importa na construção da comunidade.',
  },
  {
    icon: '🏠',
    title: 'Casa acolhedora',
    text: 'Queremos que você se sinta em casa: visitantes e membros são bem-vindos.',
  },
  {
    icon: '✨',
    title: 'Vida com propósito',
    text: 'Culto, serviço e discipulado para viver o evangelho no dia a dia.',
  },
];

const FALLBACK_MINISTRY_IMG =
  'https://images.unsplash.com/photo-1438232992991-995705bdcfc6?w=800&h=450&fit=crop&auto=format&q=82';

export default function AboutPage() {
  return (
    <div className="page-paint page-paint--about">
      <div className="page about-page-root">
      <section className="about-hero" aria-labelledby="about-hero-title">
        <div className="about-hero-glow" aria-hidden="true" />
        <div className="about-hero-pattern" aria-hidden="true" />
        <div className="about-hero-inner">
          <p className="about-hero-kicker">Igreja viva · Convite aberto</p>
          <h1 id="about-hero-title">Conheça-nos</h1>
          <p className="about-hero-lead">
            A <strong>{CHURCH_NAME}</strong> existe para glorificar a Deus, edificar pessoas e
            servir nossa cidade. Somos uma família de fé que caminha junta — e adoraríamos
            conhecê-lo melhor.
          </p>
          <div className="about-hero-slogans" role="list" aria-label="Nosso lema">
            {SLOGAN_PARTS.map((part, i) => (
              <span
                key={part}
                className="about-hero-chip"
                style={{ '--chip-color': SLOGAN_COLORS[i] || SLOGAN_COLORS[0] }}
                role="listitem"
              >
                {part}
              </span>
            ))}
          </div>
          <blockquote className="about-quote">
            <p>
              “Assim, nós, que somos muitos, formamos um só corpo em Cristo, e individualmente
              somos membros uns dos outros.”
            </p>
            <footer>— Romanos 12:5</footer>
          </blockquote>
          <p className="about-public-note about-public-note--hero">
            Esta página é pública: você pode explorar nossa história e nossos ministérios com ou
            sem cadastro na plataforma.
          </p>
        </div>
      </section>

      <div className="about-page">
        <section className="about-highlights" aria-label="Destaques">
          <ul className="about-highlight-grid">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="about-highlight-card">
                <span className="about-highlight-icon" aria-hidden="true">
                  {h.icon}
                </span>
                <h2>{h.title}</h2>
                <p>{h.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="about-ministries" aria-labelledby="about-ministries-title">
          <div className="about-ministries-head">
            <h2 id="about-ministries-title">Nossos ministérios</h2>
            <p className="about-ministries-sub">Cinco braços que sustentam o culto e o cuidado</p>
          </div>
          <p className="about-ministries-lead">
            Cada área contribui para uma igreja acolhedora, organizada e voltada ao evangelho. Abaixo,
            um pouco do que fazemos — e como você pode se identificar com quem serve por amor a
            Cristo.
          </p>
          <div className="about-ministry-grid">
            {MINISTRY_AREA_LINKS.map((m) => (
              <article
                key={m.code}
                className={`about-ministry-card about-ministry-card--${m.dockMod}`}
              >
                <div className="about-ministry-card-shine" aria-hidden="true" />
                <div className="about-ministry-card-media">
                  <img
                    src={MINISTRY_IMAGES[m.code]}
                    alt={MINISTRY_IMAGE_ALT[m.code]}
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 320px"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_MINISTRY_IMG;
                    }}
                  />
                </div>
                <div className="about-ministry-card-body">
                  <div className="about-ministry-card-head">
                    <span className="about-ministry-emoji" aria-hidden="true">
                      {m.emoji}
                    </span>
                    <div className="about-ministry-titles">
                      <h3>{m.label}</h3>
                      <p className="about-ministry-tag">{MINISTRY_TAGS[m.code]}</p>
                    </div>
                  </div>
                  <p className="about-ministry-text">{MINISTRY_INTROS[m.code]}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <ChurchHistoryScroll />
      </div>
    </div>
  );
}

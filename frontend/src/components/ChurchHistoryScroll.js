import React, { useEffect, useRef, useState } from 'react';

const FALLBACK_AIMEE =
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=600&fit=crop';

const chapters = [
  {
    id: 'origens',
    title: 'Raízes do avivamento',
    image: 'https://images.unsplash.com/photo-1438232992991-995705bdcfc6?w=900&h=600&fit=crop',
    imageAlt: 'Multidão em culto ao ar livre',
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
          acompanham a pregação do evangelho.
        </p>
      </>
    ),
    imageLeft: true,
  },
  {
    id: 'fundacao',
    title: 'O sonho dos fundadores',
    image: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=900&h=600&fit=crop',
    imageAlt: 'Mãos unidas em oração',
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
  },
  {
    id: 'aimee',
    title: 'Aimee e a bandeira da fé',
    image: '/aimee-bandeira.jpg',
    imageAlt: 'Aimee segurando a bandeira — substitua por /public/aimee-bandeira.jpg',
    text: (
      <>
        <p>
          <strong>Aimee</strong> faz parte da memória viva desta casa: em um momento marcante,
          segurando a <strong>bandeira</strong>, ela representou o compromisso de adorar a Deus com
          gratidão ao país e de levar Cristo a cada bairro. (Coloque aqui a foto real da Aimee; até
          lá usamos uma imagem ilustrativa.)
        </p>
        <p>
          Esse gesto lembra que nossa identidade não é só cultural — é espiritual: somos povo
          enviado, sal da terra e luz do mundo, sob a mesma bandeira do amor de Cristo.
        </p>
      </>
    ),
    imageLeft: true,
  },
  {
    id: 'hoje',
    title: 'Hoje e o que vem',
    image: 'https://images.unsplash.com/photo-1515165562835-c4ebb6d2e502?w=900&h=600&fit=crop',
    imageAlt: 'Igreja reunida',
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
  },
];

function ChapterBlock({ chapter, isActive }) {
  const imgRef = useRef(null);
  const [src, setSrc] = useState(chapter.image);

  useEffect(() => {
    setSrc(chapter.image);
  }, [chapter.image]);

  const layoutClass =
    chapter.imageLeft === true
      ? 'history-chapter history-chapter--img-left'
      : 'history-chapter history-chapter--img-right';

  return (
    <article
      className={`${layoutClass}${isActive ? ' history-chapter--active' : ''}`}
      data-chapter-id={chapter.id}
    >
      <div className="history-text">
        <h3>{chapter.title}</h3>
        <div className="history-body">{chapter.text}</div>
      </div>
      <figure className="history-figure">
        <img
          ref={imgRef}
          src={src}
          alt={chapter.imageAlt}
          onError={() => setSrc(FALLBACK_AIMEE)}
        />
      </figure>
    </article>
  );
}

export default function ChurchHistoryScroll() {
  const [active, setActive] = useState(chapters[0].id);
  const rootRef = useRef(null);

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
      { root: null, threshold: 0.35 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="history-root" ref={rootRef}>
      <header className="history-intro">
        <h2>Nossa história</h2>
        <p>
          Role a página: a cada etapa, o texto e a foto alternam de lado, destacando o capítulo em
          foco.
        </p>
        <div className="history-progress" aria-hidden="true">
          {chapters.map((c) => (
            <span key={c.id} className={active === c.id ? 'dot active' : 'dot'} />
          ))}
        </div>
      </header>
      <div className="history-track">
        {chapters.map((c) => (
          <ChapterBlock key={c.id} chapter={c} isActive={active === c.id} />
        ))}
      </div>
    </div>
  );
}

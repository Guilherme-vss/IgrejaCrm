import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import { CHURCH_NAME } from '../config';
import { useAuth } from '../context/AuthContext';

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Terceiro domingo do mês (ano `y`, mês `m` 0–11), ou null. */
function thirdSundayOfMonth(y, m) {
  let sundays = 0;
  for (let day = 1; day <= 31; day++) {
    const t = new Date(y, m, day);
    if (t.getMonth() !== m) break;
    if (t.getDay() === 0) {
      sundays += 1;
      if (sundays === 3) return t;
    }
  }
  return null;
}

/** Próximo culto de missões (terceiro domingo) a partir de hoje, inclusive. */
function nextThirdSunday(from = new Date()) {
  const today = startOfDay(from);
  let y = today.getFullYear();
  let m = today.getMonth();
  for (let i = 0; i < 18; i++) {
    const third = thirdSundayOfMonth(y, m);
    if (third && startOfDay(third).getTime() >= today.getTime()) {
      return third;
    }
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return null;
}

const QUADRANGULAR_COUNTRIES = [
  { name: 'Brasil', note: 'Um dos maiores campos missionários da IEQ.' },
  { name: 'Estados Unidos', note: 'Sede mundial e envio de missionários.' },
  { name: 'Filipinas', note: 'Forte presença e formação de obreiros.' },
  { name: 'México', note: 'Igrejas e projetos sociais em comunidades.' },
  { name: 'Papua-Nova Guiné', note: 'Tradição missionária de longa data.' },
  { name: 'Nigéria', note: 'Crescimento e evangelização em regiões urbanas.' },
  { name: 'Índia', note: 'Ação em diversos estados e línguas.' },
  { name: 'Colômbia', note: 'Plantio de igrejas e cuidado com famílias.' },
];

export default function MissionsPage() {
  const { canSecretariaPortal } = useAuth();
  const [missionBriefs, setMissionBriefs] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/public/mission-brief');
        if (!cancelled) setMissionBriefs(Array.isArray(data?.items) ? data.items : []);
      } catch {
        if (!cancelled) setMissionBriefs([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const nextMissionSunday = useMemo(() => nextThirdSunday(), []);
  const nextLabel = nextMissionSunday
    ? nextMissionSunday.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div className="page missions-page">
      <header className="missions-hero">
        <p className="missions-kicker">Células · evangelismo · mundo</p>
        <h1>Missões</h1>
        <p className="missions-lead muted">
          A missão da igreja não é só um programa: é o coração do evangelho — levar a Cristo quem ainda não O conhece,
          perto e longe. Na {CHURCH_NAME}, células e missões caminham juntas para formar discípulos e apoiar o que Deus
          faz pelo mundo.
        </p>
      </header>

      <section className="card missions-highlight" aria-labelledby="missions-third-title">
        <div className="missions-highlight-inner">
          <div>
            <h2 id="missions-third-title">3º domingo do mês — culto de missões</h2>
            <p>
              Reservamos o <strong>terceiro domingo de cada mês</strong> para um culto especial voltado a missões: com
              informações do campo, testemunhos, ofertas direcionadas e, muitas vezes, um momento único (homenagem,
              vídeo do missionário, ceia com foco missionário, apresentação de projeto etc.). É o dia em que a igreja
              reafirma: <em>“não somos só nós — somos parte do corpo de Cristo no mundo.”</em>
            </p>
            {nextLabel ? (
              <p className="missions-next-date">
                <strong>Próximo terceiro domingo:</strong> {nextLabel}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {missionBriefs.length > 0 ? (
        <section className="card missions-secretaria-brief" aria-labelledby="missions-brief-title">
          <h2 id="missions-brief-title">Informações do culto de missões (secretaria)</h2>
          {canSecretariaPortal ? (
            <p className="muted" style={{ marginTop: 0 }}>
              Para editar tema, vestimenta e liderança, usa o{' '}
              <Link to="/app/secretaria">Portal da secretaria</Link>.
            </p>
          ) : null}
          {missionBriefs.map((b) => (
            <article key={b.id || b.missionDate} className="missions-brief-item">
              <p className="missions-brief-date">
                {b.missionDate
                  ? new Date(`${b.missionDate}T12:00:00`).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'Data a definir'}
              </p>
              {b.theme ? (
                <p className="missions-brief-row">
                  <strong>Tema:</strong> {b.theme}
                </p>
              ) : null}
              {b.dressCode ? (
                <p className="missions-brief-row">
                  <strong>Vestimenta:</strong> {b.dressCode}
                </p>
              ) : null}
              {b.leaderInfo ? (
                <p className="missions-brief-row">
                  <strong>Liderança / pregação:</strong> {b.leaderInfo}
                </p>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      <div className="missions-two-col">
        <section className="card missions-block" aria-labelledby="missions-why-title">
          <h2 id="missions-why-title">Por que missões importam</h2>
          <p>
            Missões colocam o foco fora de nós mesmos: lembramos dos que ouvirão o evangelho pela primeira vez, dos que
            sofrem carência, da igreja plantada em outro idioma e cultura. Quando oramos, damos e vamos, participamos da
            obra que Jesus começou e prometeu concluir.
          </p>
          <ul className="missions-list">
            <li>Desperta a compaixão e a generosidade da igreja local.</li>
            <li>Conecta células e ministérios a um propósito maior que o culto de domingo.</li>
            <li>Forma obreiros e missionários dentro da própria comunidade.</li>
          </ul>
        </section>

        <section className="card missions-block missions-block--scripture" aria-labelledby="missions-bible-title">
          <h2 id="missions-bible-title">A base bíblica: o Ide</h2>
          <blockquote className="missions-quote">
            <p>
              &ldquo;Portanto, ide, fazei discípulos de todas as nações, batizando-os em nome do Pai, e do Filho, e do
              Espírito Santo; ensinando-os a guardar todas as coisas que eu vos tenho mandado. E eis que eu estou
              convosco todos os dias, até à consumação dos séculos.&rdquo;
            </p>
            <footer>— Mateus 28:19–20</footer>
          </blockquote>
          <p className="muted">
            O mandamento não é opcional: <strong>ide</strong> (em grego, um imperativo) envia a igreja a ir, batizar e
            ensinar — em Jerusalém, na Judeia, na Samaria e <em>até os confins da terra</em> (Atos 1:8). Missões são a
            resposta prática desse mandamento hoje.
          </p>
        </section>
      </div>

      <section className="card missions-world" aria-labelledby="missions-world-title">
        <h2 id="missions-world-title">A Igreja do Evangelho Quadrangular no mundo</h2>
        <p className="muted missions-world-intro">
          A IEQ atua em dezenas de países, com igrejas locais, escolas bíblicas, ação social e missionários enviados.
          Alguns exemplos (lista ilustrativa — o campo muda e cresce):
        </p>
        <ul className="missions-country-grid">
          {QUADRANGULAR_COUNTRIES.map((c) => (
            <li key={c.name} className="missions-country-card">
              <h3>{c.name}</h3>
              <p className="muted">{c.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card missions-closing">
        <h2>Como participar</h2>
        <p className="muted">
          Ore pelo mapa missionário, participe do <strong>3º domingo</strong>, converse com seu líder de célula sobre
          projetos locais e ofertas designadas, e informe-se na secretaria sobre missionários apoiados pela sua
          região.
        </p>
      </section>
    </div>
  );
}

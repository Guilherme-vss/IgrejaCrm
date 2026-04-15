import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPost } from '../api/client';
import { CELL_LEADER_WHATSAPP, CELL_SCHEDULE_EMAIL, CHURCH_NAME } from '../config';
import { useAuth } from '../context/AuthContext';

function digitsOnly(s) {
  return String(s || '').replace(/\D/g, '');
}

/** Monta URL wa.me a partir de dígitos (com ou sem DDI; assume BR se curto). */
function whatsAppUrl(phoneDigits, text) {
  let d = digitsOnly(phoneDigits);
  if (!d) return null;
  if (d.length <= 11 && !d.startsWith('55')) {
    d = `55${d}`;
  }
  const q = text != null && String(text).trim() ? `?text=${encodeURIComponent(String(text).trim())}` : '';
  return `https://wa.me/${d}${q}`;
}

function scheduleAtHomeMessage(leaderName) {
  const who = leaderName ? ` com ${leaderName}` : '';
  return (
    `Olá! Gostaria de agendar uma célula (encontro em grupo) na minha casa${who}.\n\n` +
    `Nome: \nTelefone / WhatsApp: \nBairro: \nMelhor dia da semana: \n\n` +
    `Observações:\n\n` +
    `Abraços`
  );
}

function scheduleCellMailto() {
  const subject = encodeURIComponent('Agendar célula em minha casa');
  const body = encodeURIComponent(scheduleAtHomeMessage(''));
  return `mailto:${CELL_SCHEDULE_EMAIL}?subject=${subject}&body=${body}`;
}

export default function CellsPage() {
  const { token, canSecretariaPortal } = useAuth();
  const [cells, setCells] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [cellForm, setCellForm] = useState({ nome: '', email: '', telefone: '', mensagem: '' });
  const [visitForm, setVisitForm] = useState({ visitorName: '', visitDate: '', notes: '' });
  const [cellMsg, setCellMsg] = useState('');
  const [visitMsg, setVisitMsg] = useState('');
  const [cellSaving, setCellSaving] = useState(false);
  const [visitSaving, setVisitSaving] = useState(false);
  const [cellLeads, setCellLeads] = useState([]);
  const [leadsErr, setLeadsErr] = useState('');

  useEffect(() => {
    if (!canSecretariaPortal || !token) {
      setCellLeads([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/secretaria/cell-interests', token);
        if (!cancelled) setCellLeads(Array.isArray(data) ? data.slice(0, 30) : []);
      } catch (e) {
        if (!cancelled) setLeadsErr(e.message || '');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canSecretariaPortal, token]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/cells');
        if (!cancelled) setCells(Array.isArray(data) ? data : []);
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

  const storyCells = useMemo(
    () =>
      cells.filter(
        (c) =>
          (c.photoUrl && String(c.photoUrl).trim()) ||
          (c.testimonyStory && String(c.testimonyStory).trim())
      ),
    [cells]
  );

  /** Primeiro número de líder vindo da API; senão variável de ambiente. */
  const primaryLeaderWhatsapp = useMemo(() => {
    const withWa = cells.find((c) => digitsOnly(c.leaderWhatsapp));
    return digitsOnly(withWa?.leaderWhatsapp) || digitsOnly(CELL_LEADER_WHATSAPP) || null;
  }, [cells]);

  const primaryLeaderName = useMemo(() => {
    const withWa = cells.find((c) => digitsOnly(c.leaderWhatsapp));
    return withWa?.leaderName || null;
  }, [cells]);

  const scheduleWhatsAppHref = useMemo(() => {
    if (!primaryLeaderWhatsapp) return null;
    return whatsAppUrl(primaryLeaderWhatsapp, scheduleAtHomeMessage(primaryLeaderName || ''));
  }, [primaryLeaderWhatsapp, primaryLeaderName]);

  return (
    <div className="page-paint page-paint--cells">
      <div className="page cells-page">
        <header className="cells-hero">
          <p className="cells-hero-kicker">Comunhão em casa</p>
          <h1>Células</h1>
          <p className="cells-hero-lead">
            Pequenos grupos que se reúnem em lares para adorar, estudar a Bíblia, orar e cuidar uns
            dos outros — estendendo a igreja ao bairro.
          </p>
        </header>

        {canSecretariaPortal && (cellLeads.length > 0 || leadsErr) ? (
          <section className="card cells-secretaria-panel" aria-labelledby="cells-sec-leads">
            <h2 id="cells-sec-leads">Pedidos recentes (visão secretaria)</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Lista resumida dos contactos pedindo célula. Vê o histórico completo no{' '}
              <Link to="/app/secretaria">Portal da secretaria</Link>.
            </p>
            {leadsErr ? <p className="notice form-error">{leadsErr}</p> : null}
            {cellLeads.length > 0 ? (
              <ul className="cells-lead-list">
                {cellLeads.map((r) => (
                  <li key={r.id} className="cells-lead-item">
                    <strong>{r.nome}</strong> — <a href={`mailto:${r.email}`}>{r.email}</a>
                    {r.telefone ? <span> · {r.telefone}</span> : null}
                    {r.mensagem ? <div className="cells-lead-msg">{r.mensagem}</div> : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section className="cells-importance" aria-labelledby="cells-importance-title">
          <h2 id="cells-importance-title">Por que a célula importa?</h2>
          <p>
            A célula é um espaço onde a fé deixa de ser só um momento no templo e passa a moldar a
            vida cotidiana. Em um ambiente acolhedor, as pessoas podem fazer perguntas, compartilhar
            lutas e celebrar vitórias com mais confiança — e é muitas vezes nesse contexto que o
            evangelho ganha rosto e voz, próximo de quem ainda não conhece a Jesus.
          </p>
          <p>
            Quando a Palavra é vivida em comunidade, o cuidado pastoral se multiplica: visitas,
            oração pela família, discipulado e convites naturais ao lar. Assim, a igreja cresce em
            qualidade espiritual e em alcance missionário, uma casa de cada vez.
          </p>
        </section>

        <div className="cells-cta-wrap">
          {scheduleWhatsAppHref ? (
            <a
              className="btn primary cells-cta-whatsapp"
              href={scheduleWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              Agendar célula em casa (WhatsApp)
            </a>
          ) : (
            <a className="btn primary" href={scheduleCellMailto()}>
              Agendar célula em casa (e-mail)
            </a>
          )}
          <p className="cells-cta-note">
            {scheduleWhatsAppHref ? (
              <>
                Você será direcionado ao <strong>WhatsApp do líder de célula</strong>
                {primaryLeaderName ? (
                  <>
                    {' '}
                    (<strong>{primaryLeaderName}</strong>)
                  </>
                ) : null}{' '}
                para combinar dia, horário e visita no seu lar. Se preferir e-mail:{' '}
                <a href={scheduleCellMailto()}>{CELL_SCHEDULE_EMAIL}</a>.
              </>
            ) : (
              <>
                Envie um e-mail para <strong>{CELL_SCHEDULE_EMAIL}</strong> ou configure o número em{' '}
                <code>REACT_APP_CELL_LEADER_WHATSAPP</code> / cadastro da célula no sistema.
              </>
            )}
          </p>
        </div>

        <section className="cells-forms card" aria-labelledby="cells-forms-title">
          <h2 id="cells-forms-title">Registro online</h2>
          <p className="muted cells-forms-lead">
            Pedido de célula e registro de visita ao culto. Os dados são enviados com segurança para a{' '}
            <strong>{CHURCH_NAME}</strong> (acompanhamento na visão geral do admin).
          </p>
          <div className="cells-forms-grid">
            <form
              className="cells-inline-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setCellSaving(true);
                setCellMsg('');
                const nome = cellForm.nome.trim();
                const email = cellForm.email.trim().toLowerCase();
                if (!nome || !email) {
                  setCellMsg('Preencha nome e e-mail.');
                  setCellSaving(false);
                  return;
                }
                const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
                if (!emailOk) {
                  setCellMsg('Digite um e-mail válido (ex.: nome@email.com).');
                  setCellSaving(false);
                  return;
                }
                try {
                  await apiPost(
                    '/api/public/cell-interest',
                    {
                      nome,
                      email,
                      telefone: cellForm.telefone.trim() || undefined,
                      mensagem: cellForm.mensagem.trim() || undefined,
                    },
                    null
                  );
                  setCellMsg('Recebemos seu pedido! Em breve a secretaria entra em contato.');
                  setCellForm({ nome: '', email: '', telefone: '', mensagem: '' });
                } catch (ex) {
                  setCellMsg(ex.message || 'Não foi possível enviar. Verifique o e-mail e sua conexão.');
                } finally {
                  setCellSaving(false);
                }
              }}
            >
              <h3>Quero uma célula</h3>
              <label>
                Nome completo
                <input
                  name="nome"
                  autoComplete="name"
                  value={cellForm.nome}
                  onChange={(ev) => setCellForm((f) => ({ ...f, nome: ev.target.value }))}
                  required
                />
              </label>
              <label>
                E-mail
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={cellForm.email}
                  onChange={(ev) => setCellForm((f) => ({ ...f, email: ev.target.value }))}
                  required
                />
              </label>
              <label>
                Telefone / WhatsApp (opcional)
                <input
                  name="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="(11) 99999-0000"
                  value={cellForm.telefone}
                  onChange={(ev) => setCellForm((f) => ({ ...f, telefone: ev.target.value }))}
                />
              </label>
              <label>
                Mensagem (opcional)
                <textarea
                  rows={4}
                  name="mensagem"
                  placeholder="Bairro, melhor horário para contato, etc."
                  value={cellForm.mensagem}
                  onChange={(ev) => setCellForm((f) => ({ ...f, mensagem: ev.target.value }))}
                />
              </label>
              {cellMsg && <p className={cellMsg.startsWith('Recebemos') ? 'notice' : 'form-error'}>{cellMsg}</p>}
              <button type="submit" className="btn primary" disabled={cellSaving}>
                {cellSaving ? 'Enviando…' : 'Enviar pedido'}
              </button>
            </form>

            <form
              className="cells-inline-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!visitForm.visitDate) {
                  setVisitMsg('Informe a data da visita.');
                  return;
                }
                setVisitSaving(true);
                setVisitMsg('');
                try {
                  await apiPost(
                    '/api/public/church-visit',
                    {
                      visitorName: visitForm.visitorName.trim() || undefined,
                      visitDate: visitForm.visitDate,
                      notes: visitForm.notes.trim() || undefined,
                    },
                    null
                  );
                  setVisitMsg('Obrigado por registrar sua visita!');
                  setVisitForm({ visitorName: '', visitDate: '', notes: '' });
                } catch (ex) {
                  setVisitMsg(ex.message || 'Não foi possível enviar.');
                } finally {
                  setVisitSaving(false);
                }
              }}
            >
              <h3>Visitei o culto</h3>
              <label>
                Seu nome (opcional)
                <input
                  name="visitor"
                  autoComplete="name"
                  value={visitForm.visitorName}
                  onChange={(ev) => setVisitForm((f) => ({ ...f, visitorName: ev.target.value }))}
                />
              </label>
              <label>
                Data da visita
                <input
                  type="date"
                  name="visitDate"
                  value={visitForm.visitDate}
                  onChange={(ev) => setVisitForm((f) => ({ ...f, visitDate: ev.target.value }))}
                  required
                />
              </label>
              <label>
                Observações (opcional)
                <textarea rows={3} value={visitForm.notes} onChange={(ev) => setVisitForm((f) => ({ ...f, notes: ev.target.value }))} />
              </label>
              {visitMsg && <p className={visitMsg.startsWith('Obrigado') ? 'notice' : 'form-error'}>{visitMsg}</p>}
              <button type="submit" className="btn outline" disabled={visitSaving}>
                {visitSaving ? 'Enviando…' : 'Registrar visita'}
              </button>
            </form>
          </div>
        </section>

        {loading && <p className="cells-loading">Carregando…</p>}
        {err && <p className="form-error cells-page-error">{err}</p>}

        {!loading && storyCells.length > 0 && (
          <section className="cells-gallery" aria-labelledby="cells-stories-title">
            <h2 id="cells-stories-title" className="cells-section-title">
              Histórias nas casas — vidas tocadas por Jesus
            </h2>
            <div className="cells-gallery-grid">
              {storyCells.map((c) => (
                <article key={c.id} className="cells-story-card">
                  {c.photoUrl ? (
                    <img src={c.photoUrl} alt="" loading="lazy" />
                  ) : (
                    <div className="cells-story-card-img-placeholder" aria-hidden />
                  )}
                  <div className="cells-story-body">
                    <h3>{c.name}</h3>
                    {c.testimonyStory ? (
                      <p className="cells-story-quote">{c.testimonyStory}</p>
                    ) : (
                      <p className="cells-story-quote">
                        Célula ativa em nossa comunidade — participe de um encontro e conheça mais
                        histórias de fé.
                      </p>
                    )}
                    <span className="cells-story-badge">Decisão e discipulado</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {!loading && cells.length > 0 && (
          <section className="cells-schedule" aria-labelledby="cells-when-title">
            <h2 id="cells-when-title" className="cells-section-title">
              Onde e quando
            </h2>
            <div className="cells-schedule-grid">
              {cells.map((c) => {
                const wa = digitsOnly(c.leaderWhatsapp);
                const waHref = wa ? whatsAppUrl(wa, scheduleAtHomeMessage(c.leaderName)) : null;
                return (
                  <article key={c.id} className="cells-schedule-card">
                    <h3>{c.name}</h3>
                    <dl>
                      <dt>Líder</dt>
                      <dd>{c.leaderName}</dd>
                      {waHref ? (
                        <>
                          <dt>Contato</dt>
                          <dd>
                            <a className="cells-schedule-wa" href={waHref} target="_blank" rel="noopener noreferrer">
                              WhatsApp do líder
                            </a>
                          </dd>
                        </>
                      ) : null}
                      <dt>Dia e horário</dt>
                      <dd>
                        {c.meetingDay}
                        {c.meetingTime ? ` às ${c.meetingTime}` : ''}
                      </dd>
                      {c.location ? (
                        <>
                          <dt>Local</dt>
                          <dd>{c.location}</dd>
                        </>
                      ) : null}
                    </dl>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!loading && cells.length === 0 && !err && (
          <p className="cells-empty">Nenhuma célula cadastrada no momento. Use o registro online acima para manifestar interesse.</p>
        )}
      </div>
    </div>
  );
}

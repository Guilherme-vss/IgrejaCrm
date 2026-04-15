import React, { useEffect, useState, useRef } from 'react';
import { apiGet } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function formatTimeRange(ev) {
  const start = new Date(ev.startAt);
  const startStr = start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (!ev.endAt) return startStr;
  const end = new Date(ev.endAt);
  if (Number.isNaN(end.getTime())) return startStr;
  return `${startStr} – ${end.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function formatLongDate(d, m, y) {
  const dt = new Date(y, m, d);
  return dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** Modal estilo agenda: detalhe de um evento ou lista do dia. */
function CalendarAgendaModal({ mode, event, dayContext, onClose, onPickEvent }) {
  const titleId = 'calendar-agenda-modal-title';

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const mapsHref = (loc) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc || '')}`;

  return (
    <div className="calendar-agenda-backdrop" role="presentation" onClick={onClose}>
      <div
        className="calendar-agenda-popover"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="calendar-agenda-close" onClick={onClose} aria-label="Fechar">
          ×
        </button>

        {mode === 'event' && event && (
          <>
            <div
              className={`calendar-agenda-accent calendar-agenda-accent--${String(event.classification || 'LOCAL').toLowerCase()}`}
              aria-hidden="true"
            />
            <div className="calendar-agenda-body">
              <p className="calendar-agenda-date-line" id={titleId}>
                {new Date(event.startAt).toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
              <p className="calendar-agenda-time-block">{formatTimeRange(event)}</p>
              {event.classification && (
                <span className={`event-classification-tag tag-${String(event.classification).toLowerCase()}`}>
                  {event.classification}
                </span>
              )}
              <h3 className="calendar-agenda-title">{event.title}</h3>
              {event.description ? (
                <p className="calendar-agenda-desc">{event.description}</p>
              ) : (
                <p className="calendar-agenda-desc muted">Sem descrição adicional.</p>
              )}
              {event.location && (
                <p className="calendar-agenda-location">
                  <strong>Local</strong>
                  <br />
                  {event.location}
                </p>
              )}
              {event.classification !== 'LOCAL' && event.location && (
                <a
                  href={mapsHref(event.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="maps-link"
                >
                  Ver no Maps →
                </a>
              )}
            </div>
          </>
        )}

        {mode === 'day' && dayContext && (
          <div className="calendar-agenda-body calendar-agenda-body--day">
            <h3 className="calendar-agenda-day-heading" id={titleId}>
              {formatLongDate(dayContext.day, dayContext.month, dayContext.year)}
            </h3>
            {dayContext.birthdays.length > 0 && (
              <div className="calendar-agenda-day-section">
                <h4 className="calendar-agenda-subheading">Aniversários</h4>
                <ul className="calendar-agenda-bday-list">
                  {dayContext.birthdays.map((b) => (
                    <li key={b.nome}>🎂 {b.nome}</li>
                  ))}
                </ul>
              </div>
            )}
            {dayContext.events.length === 0 ? (
              <p className="muted calendar-agenda-empty">Nenhum evento neste dia.</p>
            ) : (
              <div className="calendar-agenda-day-section">
                <h4 className="calendar-agenda-subheading">Agenda</h4>
                <ul className="calendar-agenda-slot-list">
                  {dayContext.events.map((ev) => (
                    <li key={ev.id}>
                      <button
                        type="button"
                        className={`calendar-agenda-slot-btn calendar-agenda-slot-btn--${String(ev.classification || 'local').toLowerCase()}`}
                        onClick={() => onPickEvent(ev)}
                      >
                        <span className="calendar-agenda-slot-time">{formatTimeRange(ev)}</span>
                        <span className="calendar-agenda-slot-title">{ev.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CalendarPage() {
  const { isLeader } = useAuth();
  const [items, setItems] = useState([]);
  const [birthdays, setBirthdays] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [curr, setCurr] = useState(new Date());
  /** null | { mode: 'event', event } | { mode: 'day', dayContext } */
  const [agendaModal, setAgendaModal] = useState(null);

  // Ref para sincronizar a altura
  const gridRef = useRef(null);
  const [gridHeight, setGridHeight] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [evs, bdays] = await Promise.all([
          apiGet('/api/events'),
          apiGet(`/api/users/birthdays?month=${curr.getMonth() + 1}`)
        ]);
        if (!cancelled) {
          setItems(evs);
          setBirthdays(bdays);
        }
      } catch (e) {
        if (!cancelled) setErr(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [curr]);

  // Efeito para medir a altura da grade do calendário
  useEffect(() => {
    const updateHeight = () => {
      if (gridRef.current) {
        setGridHeight(gridRef.current.offsetHeight);
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    
    // Pequeno delay para garantir que o DOM renderizou
    const timer = setTimeout(updateHeight, 100);
    
    return () => {
      window.removeEventListener('resize', updateHeight);
      clearTimeout(timer);
    };
  }, [items, birthdays, curr]); // Re-calcula se os dados ou mês mudarem

  const year = curr.getFullYear();
  const month = curr.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => setCurr(new Date(year, month - 1, 1));
  const nextMonth = () => setCurr(new Date(year, month + 1, 1));

  const calendarDays = [];
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = firstDay - 1; i >= 0; i--) {
    calendarDays.push({ day: prevMonthDays - i, month: month - 1, year, current: false });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({ day: i, month, year, current: true });
  }
  const remaining = 42 - calendarDays.length;
  for (let i = 1; i <= remaining; i++) {
    calendarDays.push({ day: i, month: month + 1, year, current: false });
  }

  const isToday = (d, m, y) => {
    const t = new Date();
    return d === t.getDate() && m === t.getMonth() && y === t.getFullYear();
  };

  const currentMonthEvents = items
    .filter(ev => {
      const d = new Date(ev.startAt);
      return d.getMonth() === month && d.getFullYear() === year;
    })
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

  const openEventModal = (ev) => setAgendaModal({ mode: 'event', event: ev });
  const closeAgendaModal = () => setAgendaModal(null);

  return (
    <div className="calendar-full-bg">
      <div className="calendar-bg-overlay" />
      <div className="calendar-bg-content">
        <div className="page calendar-page-on-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <div className="calendar-page-title-wrap" style={{ marginBottom: '1.5rem' }}>
            <h1>Calendário</h1>
            <p className="page-lead" style={{ marginBottom: '0.5rem' }}>Confira a programação completa da nossa igreja.</p>
            {isLeader && (
              <button className="btn primary sm" onClick={() => alert('Em breve: Criar Evento')}>
                + Novo Evento
              </button>
            )}
          </div>

          <div className="calendar-stage">
            <div className="calendar-page-layout">
              <div 
                className="calendar-details-panel" 
                style={{ maxHeight: gridHeight > 0 ? `${gridHeight}px` : '700px' }}
              >
                <h2 className="calendar-section-title">Próximos Eventos</h2>
                
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {currentMonthEvents.length === 0 && !loading && <p className="muted">Nenhum evento para este mês.</p>}
                  
                  {currentMonthEvents.map(ev => (
                    <div
                      key={ev.id}
                      role="button"
                      tabIndex={0}
                      className={`event-detail-card ${ev.classification?.toLowerCase()}`}
                      onClick={() => openEventModal(ev)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEventModal(ev);
                        }
                      }}
                    >
                      <span className={`event-classification-tag tag-${ev.classification?.toLowerCase()}`}>
                        {ev.classification}
                      </span>
                      <h3 style={{ fontSize: '1.2rem', marginBottom: '0.4rem', color: 'var(--blue-dark)' }}>{ev.title}</h3>
                      <p className="muted" style={{ fontSize: '0.85rem', marginBottom: '0.6rem', fontWeight: '500' }}>
                        📅 {new Date(ev.startAt).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
                        <br />
                        ⏰ {new Date(ev.startAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <p style={{ fontSize: '0.9rem', lineHeight: '1.5', color: '#444', marginBottom: '0.8rem' }}>{ev.description}</p>
                      <p className="location" style={{ fontSize: '0.9rem', fontWeight: '700' }}>📍 {ev.location}</p>
                      
                      {ev.classification !== 'LOCAL' && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="maps-link"
                          style={{ marginTop: '1rem' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          Ver no Maps →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="calendar-grid-panel" ref={gridRef}>
                <h2 className="calendar-section-title">Visão Mensal</h2>
                <div className="calendar-container" style={{ marginTop: 0 }}>
                  <div className="calendar-header">
                    <h2 style={{ fontSize: '1.4rem', fontWeight: '800' }}>{MONTHS[month]} {year}</h2>
                    <div className="calendar-controls">
                      <button className="btn outline sm" onClick={prevMonth}>&lt;</button>
                      <button className="btn outline sm" onClick={() => setCurr(new Date())}>Hoje</button>
                      <button className="btn outline sm" onClick={nextMonth}>&gt;</button>
                    </div>
                  </div>

                  <div className="calendar-grid">
                    {DAYS.map(d => <div key={d} className="calendar-day-head">{d}</div>)}
                    {calendarDays.map((cd, i) => {
                      const dayEvents = items.filter(ev => {
                        const d = new Date(ev.startAt);
                        return d.getDate() === cd.day && d.getMonth() === cd.month && d.getFullYear() === cd.year;
                      });
                      const dayBirthdays = birthdays.filter(b => b.day === cd.day && cd.current);

                      const sortedDayEvents = [...dayEvents].sort(
                        (a, b) => new Date(a.startAt) - new Date(b.startAt)
                      );

                      return (
                        <div
                          key={i}
                          className={`calendar-day calendar-day--open-day ${!cd.current ? 'other-month' : ''} ${isToday(cd.day, cd.month, cd.year) ? 'today' : ''}`}
                          onClick={() => {
                            setAgendaModal({
                              mode: 'day',
                              dayContext: {
                                day: cd.day,
                                month: cd.month,
                                year: cd.year,
                                events: sortedDayEvents,
                                birthdays: dayBirthdays,
                              },
                            });
                          }}
                        >
                          <div className="day-number">{cd.day}</div>
                          <div className="calendar-day-content">
                            {dayBirthdays.map((b, idx) => (
                              <div key={idx} className="calendar-birthday" title={`Aniversário de ${b.nome}`}>
                                {b.nome.split(' ')[0]}
                              </div>
                            ))}
                            {sortedDayEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                className={`calendar-event ${ev.classification?.toLowerCase()}`}
                                title={`${ev.title} — ${formatTimeRange(ev)}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEventModal(ev);
                                }}
                              >
                                <span className="calendar-event-time" aria-hidden="true">
                                  {new Date(ev.startAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                                <span className="calendar-event-title-text">{ev.title}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <footer className="footer-simple calendar-footer-on-bg">
            <p>© {new Date().getFullYear()} Todos os direitos reservados — Equipe Jardim Lourdes</p>
          </footer>

          {err && <p className="form-error" style={{ marginTop: '1rem', textAlign: 'center' }}>{err}</p>}
          {loading && <p style={{ marginTop: '1rem', textAlign: 'center', color: 'rgba(255,255,255,0.85)' }}>Sincronizando...</p>}
        </div>
      </div>

      {agendaModal && (
        <CalendarAgendaModal
          mode={agendaModal.mode}
          event={agendaModal.mode === 'event' ? agendaModal.event : null}
          dayContext={agendaModal.mode === 'day' ? agendaModal.dayContext : null}
          onClose={closeAgendaModal}
          onPickEvent={openEventModal}
        />
      )}
    </div>
  );
}

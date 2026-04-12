import React, { useEffect, useRef, useState } from 'react';
import { apiGet, apiPost } from '../api/client';
import { useAuth } from '../context/AuthContext';

const MINISTRIES = ['Mídia', 'Louvor', 'Diaconato', 'Pregação'];

const SONG_LIBRARY = [
  {
    title: "Aquieta Minh'alma",
    version: 'Ao Vivo',
    artist: 'Ministério Zoe',
    bpm: 68,
    songKey: 'D',
    youtubeUrl: 'https://www.youtube.com/watch?v=1sN0o6yZ7uQ',
    chordUrl: 'https://www.cifraclub.com.br/ministerio-zoe/aquieta-minhalma/',
  },
  {
    title: 'Ousado Amor',
    version: 'Original',
    artist: 'Isaias Saad',
    bpm: 76,
    songKey: 'G',
    youtubeUrl: 'https://www.youtube.com/watch?v=V9V0Zt8b6dU',
    chordUrl: 'https://www.cifraclub.com.br/isaias-saad/ousado-amor/',
  },
  {
    title: 'Rei do Meu Coração',
    version: 'Ao Vivo',
    artist: 'Aline Barros',
    bpm: 74,
    songKey: 'C',
    youtubeUrl: 'https://www.youtube.com/watch?v=0m4n0rVqXq8',
    chordUrl: 'https://www.cifraclub.com.br/aline-barros/rei-do-meu-coracao/',
  },
  {
    title: 'Porque Ele Vive',
    version: 'Harpa',
    artist: 'Clássico',
    bpm: 72,
    songKey: 'A',
    youtubeUrl: 'https://www.youtube.com/results?search_query=porque+ele+vive+hino',
    chordUrl: 'https://www.cifraclub.com.br/hinos-da-harpa-crista/porque-ele-vive/',
  },
];

const PARTICIPANT_FUNCTIONS = [
  { ministryName: 'Mídia', roleTitle: 'Operador de Projeção' },
  { ministryName: 'Mídia', roleTitle: 'Câmera' },
  { ministryName: 'Mídia', roleTitle: 'Operador de Som' },
  { ministryName: 'Louvor', roleTitle: 'Ministro de Louvor' },
  { ministryName: 'Louvor', roleTitle: 'Vocal' },
  { ministryName: 'Louvor', roleTitle: 'Guitarrista' },
  { ministryName: 'Louvor', roleTitle: 'Violonista' },
  { ministryName: 'Louvor', roleTitle: 'Tecladista' },
  { ministryName: 'Louvor', roleTitle: 'Baterista' },
  { ministryName: 'Diaconato', roleTitle: 'Recepção' },
  { ministryName: 'Pregação', roleTitle: 'Ministração' },
];

/** API espera YYYY-MM-DD; o backend pode serializar LocalDate como array [ano, mês, dia]. */
function toIsoDateString(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'string') {
    const t = v.trim();
    const m = t.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
    return t;
  }
  if (Array.isArray(v) && v.length >= 3) {
    const y = Number(v[0]);
    const mo = Number(v[1]);
    const d = Number(v[2]);
    if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) return '';
    return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return String(v);
}

function normalizeRoleKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function ScheduleShell({ children }) {
  return (
    <div className="schedule-full-bg">
      <div className="schedule-bg-overlay" />
      <div className="schedule-bg-content">{children}</div>
    </div>
  );
}

export default function SchedulePage() {
  const { nome, role, token, isAuthenticated } = useAuth();
  const [rows, setRows] = useState([]);
  const [allSchedules, setAllSchedules] = useState([]); // Todas para participantes
  const [events, setEvents] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null); // Para o detalhe do dia
  const [activeTab, setActiveTab] = useState('details');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatErr, setChatErr] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatThreadRef = useRef(null);
  const shouldStickChatToBottomRef = useRef(true);
  const chatNextScrollBehaviorRef = useRef('auto');
  const [songs, setSongs] = useState([]);
  const [songsLoading, setSongsLoading] = useState(false);
  const [songsErr, setSongsErr] = useState('');
  const [songExpandedId, setSongExpandedId] = useState(null);
  const [songModalOpen, setSongModalOpen] = useState(false);
  const [songPickerOpen, setSongPickerOpen] = useState(false);
  const [songSearch, setSongSearch] = useState('');
  const [songAddingKey, setSongAddingKey] = useState(null);
  const songAddInFlightRef = useRef(false);
  const [ministers, setMinisters] = useState([]);
  const [participantsModalOpen, setParticipantsModalOpen] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersErr, setMembersErr] = useState('');
  const [members, setMembers] = useState([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [selectedMemberName, setSelectedMemberName] = useState('');
  const [selectedParticipantFunction, setSelectedParticipantFunction] = useState(PARTICIPANT_FUNCTIONS[0].roleTitle);
  const [participantSaving, setParticipantSaving] = useState(false);
  const [songDraft, setSongDraft] = useState({
    title: '',
    version: '',
    artist: '',
    bpm: '',
    songKey: '',
    keysByMinister: {},
    youtubeUrl: '',
    chordUrl: '',
  });

  const parseLocalDate = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    const [y, m, d] = parts;
    return new Date(y, m - 1, d);
  };

  const roleKey = normalizeRoleKey(role);
  const isAdminRole = roleKey === 'roleadmin' || roleKey === 'admin';
  const canWriteSongs = isAdminRole || ['ministro', 'liderlouvor', 'liderdelouvor', 'lidermidia', 'liderdemidia']
    .includes(roleKey);
  const canWriteParticipants = isAdminRole || ['lidermidia', 'liderdemidia', 'liderlouvor', 'liderdelouvor', 'secretaria']
    .includes(roleKey);
  const canAccess = isAuthenticated && (
    MINISTRIES.includes(role) ||
    role === 'ADMIN' ||
    role === 'LEADER' ||
    role === 'MEMBER' ||
    isAdminRole ||
    canWriteSongs ||
    canWriteParticipants
  );

  useEffect(() => {
    if (!canAccess) return;

    let cancelled = false;
    (async () => {
      try {
        const [scheduleData, eventsData] = await Promise.all([
          apiGet('/api/schedule'),
          apiGet('/api/events')
        ]);

        if (!cancelled) {
          const cultEvents = (eventsData || []).filter(e => {
            const isLocal = (e.classification || '').toUpperCase() === 'LOCAL';
            const title = (e.title || '').toLowerCase();
            return isLocal && title.includes('culto') && e.startAt;
          });
          const dateToTitle = new Map(cultEvents.map(e => [e.startAt.split('T')[0], e.title]));
          const cultDates = new Set(cultEvents.map(e => e.startAt.split('T')[0]));

          const normalized = (scheduleData || []).map((s) => {
            const d = toIsoDateString(s.serviceDate);
            return {
              ...s,
              serviceDate: d,
              serviceName: dateToTitle.get(d) || s.serviceName,
            };
          });
          const scheduleOnCultDays = cultDates.size > 0
            ? normalized.filter(s => cultDates.has(s.serviceDate))
            : normalized;

          setAllSchedules(scheduleOnCultDays);
          // If role is a ministry, only show that ministry.
          // If ADMIN or LEADER, show all.
          // If MEMBER, only show their own.
          let filtered = scheduleOnCultDays;
          if (MINISTRIES.includes(role)) {
            filtered = scheduleOnCultDays.filter(r => r.ministryName === role || r.personName === nome);
          } else if (role === 'MEMBER') {
            filtered = scheduleOnCultDays.filter(r => r.personName === nome);
          }

          setRows(filtered);
          setEvents(eventsData);
        }
      } catch (e) {
        if (!cancelled) setErr(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canAccess, role, nome]);

  const getCultName = (dateStr) => {
    if (!dateStr || !events || events.length === 0) return 'Culto';
    try {
      const d = new Date(dateStr).toISOString().split('T')[0];
      const evt = events.find(e => e.startAt && e.startAt.split('T')[0] === d);
      return evt ? evt.title : 'Culto';
    } catch (e) {
      return 'Culto';
    }
  };

  const getEventByDate = (dateStr) => {
    if (!dateStr || !events || events.length === 0) return null;
    try {
      const d = new Date(dateStr).toISOString().split('T')[0];
      return events.find(e => e.startAt && e.startAt.split('T')[0] === d);
    } catch (e) {
      return null;
    }
  };

  const getRoleEmoji = (roleTitle) => {
    const t = (roleTitle || '').toLowerCase();
    if (!t) return '🛠️';
    if (t.includes('microfone') || t.includes('ministro') || t.includes('vocal') || t.includes('cantor')) return '🎤';
    if (t.includes('violino') || t.includes('violinista')) return '🎻';
    if (t.includes('violao') || t.includes('violão') || t.includes('guitarra') || t.includes('guitar')) return '🎸';
    if (t.includes('teclado') || t.includes('piano')) return '🎹';
    if (t.includes('bateria') || t.includes('baterista')) return '🥁';
    if (t.includes('camera') || t.includes('câmera') || t.includes('film')) return '🎥';
    if (t.includes('projecao') || t.includes('projeção') || t.includes('slide')) return '🖥️';
    if (t.includes('som') || t.includes('audio') || t.includes('áudio')) return '🎚️';
    if (t.includes('recepcao') || t.includes('recepção')) return '🤝';
    if (t.includes('ministração') || t.includes('ministracao') || t.includes('preg') || t.includes('palavra')) return '📖';
    return '🛠️';
  };

  const fetchChatForSelectedDay = React.useCallback(async () => {
    const dateParam = toIsoDateString(selectedDay?.serviceDate);
    if (!dateParam || !token) return [];
    const data = await apiGet(`/api/schedule/chat?date=${encodeURIComponent(dateParam)}`, token);
    return Array.isArray(data) ? data : [];
  }, [selectedDay?.serviceDate, token]);

  useEffect(() => {
    if (!selectedDay || activeTab !== 'chat' || !token) return;
    let cancelled = false;
    (async () => {
      try {
        setChatErr('');
        setChatLoading(true);
        chatNextScrollBehaviorRef.current = 'auto';
        const list = await fetchChatForSelectedDay();
        if (!cancelled) setChatMessages(list);
      } catch (e) {
        if (!cancelled) setChatErr(e.message);
      } finally {
        if (!cancelled) setChatLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDay?.serviceDate, activeTab, token, fetchChatForSelectedDay]);

  useEffect(() => {
    if (activeTab !== 'chat') return;
    shouldStickChatToBottomRef.current = true;
    chatNextScrollBehaviorRef.current = 'auto';
  }, [selectedDay?.serviceDate, activeTab]);

  const isChatNearBottom = React.useCallback(() => {
    const el = chatThreadRef.current;
    if (!el) return true;
    const threshold = 60;
    return (el.scrollHeight - el.scrollTop - el.clientHeight) <= threshold;
  }, []);

  const scrollChatToBottom = React.useCallback((behavior = 'auto') => {
    const el = chatThreadRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleChatThreadScroll = React.useCallback(() => {
    shouldStickChatToBottomRef.current = isChatNearBottom();
  }, [isChatNearBottom]);

  useEffect(() => {
    if (activeTab !== 'chat') return;
    if (!shouldStickChatToBottomRef.current && !chatSending) return;
    const behavior = chatNextScrollBehaviorRef.current;
    requestAnimationFrame(() => {
      scrollChatToBottom(behavior);
      chatNextScrollBehaviorRef.current = 'smooth';
    });
  }, [chatMessages, chatSending, activeTab, scrollChatToBottom]);

  useEffect(() => {
    if (!selectedDay || activeTab !== 'songs') return;

    let cancelled = false;
    (async () => {
      try {
        setSongsErr('');
        setSongsLoading(true);
        const dateParam = toIsoDateString(selectedDay.serviceDate);
        const data = await apiGet(`/api/schedule/songs?date=${encodeURIComponent(dateParam)}`, token);
        if (!cancelled) setSongs(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) setSongsErr(e.message);
      } finally {
        if (!cancelled) setSongsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDay?.serviceDate, activeTab, token]);

  const refreshSongs = async (serviceDate, expandLast = false) => {
    const dateParam = toIsoDateString(serviceDate);
    if (!dateParam) return;
    try {
      setSongsErr('');
      setSongsLoading(true);
      const data = await apiGet(`/api/schedule/songs?date=${encodeURIComponent(dateParam)}`, token);
      const list = Array.isArray(data) ? data : [];
      setSongs(list);
      if (expandLast && list.length > 0) {
        setSongExpandedId(list[list.length - 1].id);
      }
    } catch (e) {
      setSongsErr(e.message);
    } finally {
      setSongsLoading(false);
    }
  };

  const songIdentity = (title, version) => {
    const t = String(title || '').trim().toLowerCase();
    const v = String(version || '').trim().toLowerCase();
    return `${t}|${v}`;
  };

  const isSongAlreadyInRepertoire = (title, version) => {
    const key = songIdentity(title, version);
    return songs.some(s => songIdentity(s.title, s.version || '') === key);
  };

  useEffect(() => {
    if (!selectedDay || activeTab !== 'songs') return;

    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/leaders');
        if (cancelled) return;
        const louvor = (Array.isArray(data) ? data : [])
          .filter(l => String(l.department || '').toLowerCase() === 'louvor')
          .map(l => String(l.name || '').trim())
          .filter(Boolean);
        setMinisters(louvor);
      } catch {
        if (!cancelled) setMinisters([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDay, activeTab]);

  useEffect(() => {
    if (!participantsModalOpen || !token) return;
    let cancelled = false;
    (async () => {
      try {
        setMembersErr('');
        setMembersLoading(true);
        const data = await apiGet('/api/users/members', token);
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setMembers(list);
        setSelectedMemberName((prev) => prev || (list.length > 0 ? String(list[0].nome || '') : ''));
      } catch (e) {
        if (!cancelled) setMembersErr(e.message || 'Não foi possível carregar a lista de membros.');
      } finally {
        if (!cancelled) setMembersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [participantsModalOpen, token]);

  const parseKeysByMinister = (json) => {
    if (!json) return {};
    try {
      const v = typeof json === 'string' ? JSON.parse(json) : json;
      if (!v || typeof v !== 'object') return {};
      return v;
    } catch {
      return {};
    }
  };

  const formatChatTime = (createdAt) => {
    if (!createdAt) return '';
    const d = new Date(createdAt);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const sendChatNow = React.useCallback(async () => {
    if (!selectedDay?.serviceDate || !token) return;
    const msg = (chatText || '').trim();
    if (!msg) return;
    try {
      setChatSending(true);
      setChatErr('');
      const dateParam = toIsoDateString(selectedDay.serviceDate);
      await apiPost(`/api/schedule/chat?date=${encodeURIComponent(dateParam)}`, { message: msg }, token);
      setChatText('');
      chatNextScrollBehaviorRef.current = 'smooth';
      const list = await fetchChatForSelectedDay();
      setChatMessages(list);
    } catch (e) {
      setChatErr(e.message);
    } finally {
      setChatSending(false);
    }
  }, [selectedDay?.serviceDate, token, chatText, fetchChatForSelectedDay]);

  function handleSendChat(e) {
    e.preventDefault();
    void sendChatNow();
  }

  function openSongModal() {
    setSongDraft({
      title: '',
      version: '',
      artist: '',
      bpm: '',
      songKey: '',
      keysByMinister: {},
      youtubeUrl: '',
      chordUrl: '',
    });
    setSongModalOpen(true);
  }

  function openSongPicker() {
    if (!canWriteSongs) {
      setSongsErr('Apenas Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas.');
      return;
    }
    setSongSearch('');
    setSongAddingKey(null);
    setSongPickerOpen(true);
  }

  function closeSongPicker() {
    setSongPickerOpen(false);
  }

  function closeSongModal() {
    setSongModalOpen(false);
  }

  function openParticipantsModal() {
    if (!canWriteParticipants) {
      setErr('Apenas Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.');
      return;
    }
    setParticipantSearch('');
    setMembersErr('');
    setParticipantsModalOpen(true);
  }

  function closeParticipantsModal() {
    setParticipantsModalOpen(false);
  }

  async function addSongFromTemplate(tpl) {
    if (!selectedDay) return;
    if (!canWriteSongs) {
      setSongsErr('Apenas Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas.');
      return;
    }
    if (!token) {
      setSongsErr('Faça login novamente para adicionar músicas.');
      return;
    }
    const dateParam = toIsoDateString(selectedDay.serviceDate);
    if (!dateParam) {
      setSongsErr('Data da escala inválida.');
      return;
    }
    if (isSongAlreadyInRepertoire(tpl.title, tpl.version)) {
      setSongsErr('Esta música já está no repertório desta escala.');
      return;
    }
    if (songAddInFlightRef.current) return;
    const rowKey = songIdentity(tpl.title, tpl.version);
    songAddInFlightRef.current = true;
    try {
      setSongAddingKey(rowKey);
      setSongsErr('');
      const keysByMinister = {};
      if (ministers.length > 0) {
        ministers.forEach((m) => {
          keysByMinister[m] = tpl.songKey || '';
        });
      }
      const payload = {
        title: tpl.title,
        version: tpl.version || '',
        artist: tpl.artist || '',
        bpm: tpl.bpm ?? null,
        songKey: tpl.songKey || '',
        keysByMinister,
        youtubeUrl: tpl.youtubeUrl || '',
        chordUrl: tpl.chordUrl || '',
      };
      await apiPost(
        `/api/schedule/songs?date=${encodeURIComponent(dateParam)}`,
        payload,
        token
      );
      await refreshSongs(dateParam, true);
      closeSongPicker();
    } catch (e) {
      setSongsErr(e.message || 'Não foi possível adicionar a música.');
    } finally {
      songAddInFlightRef.current = false;
      setSongAddingKey(null);
    }
  }

  async function handleAddSong(e) {
    e.preventDefault();
    if (!canWriteSongs) {
      setSongsErr('Apenas Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas.');
      return;
    }
    if (!selectedDay || !token) return;
    const dateParam = toIsoDateString(selectedDay.serviceDate);
    if (!dateParam) {
      setSongsErr('Data da escala inválida.');
      return;
    }

    const bpmValue = songDraft.bpm === '' ? null : Number(songDraft.bpm);
    if (songDraft.bpm !== '' && (Number.isNaN(bpmValue) || !Number.isFinite(bpmValue))) {
      setSongsErr('BPM inválido.');
      return;
    }

    const payload = {
      title: (songDraft.title || '').trim(),
      version: (songDraft.version || '').trim(),
      artist: (songDraft.artist || '').trim(),
      bpm: songDraft.bpm === '' ? null : bpmValue,
      songKey: (songDraft.songKey || '').trim(),
      keysByMinister: songDraft.keysByMinister || {},
      youtubeUrl: (songDraft.youtubeUrl || '').trim(),
      chordUrl: (songDraft.chordUrl || '').trim(),
    };

    if (isSongAlreadyInRepertoire(payload.title, payload.version)) {
      setSongsErr('Esta música já está no repertório desta escala.');
      return;
    }

    if (songAddInFlightRef.current) return;
    songAddInFlightRef.current = true;
    try {
      setSongsErr('');
      await apiPost(
        `/api/schedule/songs?date=${encodeURIComponent(dateParam)}`,
        payload,
        token
      );
      await refreshSongs(dateParam, true);
      closeSongModal();
    } catch (e) {
      setSongsErr(e.message || 'Não foi possível adicionar a música.');
    } finally {
      songAddInFlightRef.current = false;
    }
  }

  async function handleConfirm(e, id) {
    e.stopPropagation();
    try {
      await apiPost(`/api/schedule/${id}/confirm`, null, token);
      setRows(prev => prev.map(r => r.id === id ? { ...r, confirmed: true, declined: false } : r));
      alert('Presença confirmada! O líder do departamento foi notificado.');
    } catch (e) {
      alert('Erro ao confirmar: ' + e.message);
    }
  }

  async function handleDecline(e, id) {
    e.stopPropagation();
    if (!window.confirm('Tem certeza que não poderá participar desta escala?')) return;
    try {
      await apiPost(`/api/schedule/${id}/decline`, null, token);
      setRows(prev => prev.map(r => r.id === id ? { ...r, confirmed: false, declined: true } : r));
      alert('Recusa registrada. O líder será avisado.');
    } catch (e) {
      alert('Erro ao registrar recusa: ' + e.message);
    }
  }

  async function handleAddParticipantToSchedule() {
    if (!selectedDay || !token) return;
    if (!canWriteParticipants) {
      setMembersErr('Apenas Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.');
      return;
    }

    const personName = String(selectedMemberName || '').trim();
    if (!personName) {
      setMembersErr('Selecione um membro.');
      return;
    }

    const selectedFn = PARTICIPANT_FUNCTIONS.find(f => f.roleTitle === selectedParticipantFunction);
    if (!selectedFn) {
      setMembersErr('Selecione uma função válida.');
      return;
    }

    const existsInDay = allSchedules.some(
      (s) =>
        toIsoDateString(s.serviceDate) === toIsoDateString(selectedDay.serviceDate) &&
        String(s.personName || '').toLowerCase() === personName.toLowerCase() &&
        String(s.roleTitle || '').toLowerCase() === selectedFn.roleTitle.toLowerCase()
    );
    if (existsInDay) {
      setMembersErr('Este participante já está escalado nesta função para este dia.');
      return;
    }

    try {
      setParticipantSaving(true);
      setMembersErr('');
      const dateParam = toIsoDateString(selectedDay.serviceDate);
      const saved = await apiPost(
        `/api/schedule/participants?date=${encodeURIComponent(dateParam)}`,
        {
          personName,
          roleTitle: selectedFn.roleTitle,
          ministryName: selectedFn.ministryName,
          serviceName: selectedDay.serviceName || getCultName(selectedDay.serviceDate),
        },
        token
      );
      const normalizedSaved = {
        ...saved,
        serviceDate: toIsoDateString(saved?.serviceDate || dateParam),
      };
      setAllSchedules(prev => [...prev, normalizedSaved]);
      setRows(prev => {
        if (role === 'ADMIN' || role === 'LEADER') return [...prev, normalizedSaved];
        if (MINISTRIES.includes(role)) {
          if (normalizedSaved.ministryName === role || normalizedSaved.personName === nome) {
            return [...prev, normalizedSaved];
          }
        } else if (role === 'MEMBER' && normalizedSaved.personName === nome) {
          return [...prev, normalizedSaved];
        }
        return prev;
      });
      closeParticipantsModal();
    } catch (e) {
      setMembersErr(e.message || 'Não foi possível inserir o participante.');
    } finally {
      setParticipantSaving(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <ScheduleShell>
        <div className="page schedule-page-container centered-layout schedule-page-bg">
          <div className="schedule-content-wrapper">
            <h1>Minhas Escalas</h1>
            <div className="schedule-stage">
              <p className="notice">Por favor, faça login para acessar as escalas de trabalho.</p>
            </div>
          </div>
        </div>
      </ScheduleShell>
    );
  }

  if (!canAccess) {
    return (
      <ScheduleShell>
        <div className="page schedule-page-container centered-layout schedule-page-bg">
          <div className="schedule-content-wrapper">
            <h1>Minhas Escalas</h1>
            <div className="schedule-stage">
              <p className="notice">Seu perfil não possui acesso às escalas de trabalho.</p>
            </div>
          </div>
        </div>
      </ScheduleShell>
    );
  }

  // Visualização de Detalhes
  if (selectedDay) {
    const daySchedules = allSchedules.filter(s => s.serviceDate === selectedDay.serviceDate);
    const event = getEventByDate(selectedDay.serviceDate);
    const cultName = selectedDay.serviceName || getCultName(selectedDay.serviceDate);

    return (
      <ScheduleShell>
        <div className="page schedule-page-container schedule-page-bg">
          <button className="btn sm mb-1" style={{ borderRadius: '12px' }} onClick={() => setSelectedDay(null)}>← Voltar para escalas</button>
          <div className="schedule-detail-header">
            <h1>{cultName}</h1>
            <p className="page-lead" style={{ fontSize: '1.2rem', fontWeight: '600', color: 'var(--blue)' }}>
              {(parseLocalDate(selectedDay.serviceDate) || new Date(selectedDay.serviceDate)).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </p>
          </div>

          <div className="tab-container">
            <div className="tabs">
              <button className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Detalhes</button>
              <button className={`tab-btn ${activeTab === 'songs' ? 'active' : ''}`} onClick={() => setActiveTab('songs')}>Músicas</button>
              <button className={`tab-btn ${activeTab === 'participants' ? 'active' : ''}`} onClick={() => setActiveTab('participants')}>Participantes</button>
              <button className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>Chat</button>
            </div>

            <div className={`tab-content ${activeTab === 'chat' ? 'is-chat' : ''}`}>
              {activeTab === 'details' && (
                <div className="tab-pane">
                  <h2>Informações do Culto</h2>
                  <div className="info-box">
                    <div className="cult-info-row">
                      <span className="cult-info-label">🕒 Horário</span>
                      <span className="cult-info-value">
                        {event
                          ? `${new Date(event.startAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - ${new Date(event.endAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                          : '18:30 - 20:30'}
                      </span>
                    </div>
                    <div className="cult-info-row">
                      <span className="cult-info-label">⛪ Local</span>
                      <span className="cult-info-value">{event ? event.location : 'Igreja Local'}</span>
                    </div>
                    <div className="cult-info-row">
                      <span className="cult-info-label">📝 Descrição</span>
                      <span className="cult-info-value">{event ? event.description : 'Culto de celebração e louvor.'}</span>
                    </div>
                  </div>
                </div>
              )}

            {activeTab === 'songs' && (
              <div className="tab-pane songs-pane">
                {songsLoading && <p className="muted">Carregando músicas...</p>}
                {songsErr && <p className="form-error">{songsErr}</p>}

                {!songsLoading && !songsErr && songs.length === 0 && (
                  <div className="notice-info">
                    <p>Nenhuma música cadastrada para este dia.</p>
                  </div>
                )}

                <div className="songs-list">
                  {songs.map(s => {
                    const expanded = songExpandedId === s.id;
                    const keysByMinister = parseKeysByMinister(s.keysByMinisterJson);
                    return (
                      <div
                        key={s.id}
                        className={`song-card ${expanded ? 'expanded' : ''}`}
                        onClick={() => setSongExpandedId(expanded ? null : s.id)}
                      >
                        <div className="song-card-top">
                          <div className="song-title-wrap">
                            <div className="song-title">{s.title}</div>
                            <div className="song-version">{s.version || '—'}</div>
                          </div>
                          <div className="song-chevron">{expanded ? '▲' : '▼'}</div>
                        </div>

                        {expanded && (
                          <div className="song-details">
                            <div className="song-detail-row">
                              <span className="song-detail-label">Artista</span>
                              <span className="song-detail-value">{s.artist || '—'}</span>
                            </div>
                            <div className="song-detail-row">
                              <span className="song-detail-label">BPM</span>
                              <span className="song-detail-value">{s.bpm ?? '—'}</span>
                            </div>
                            {ministers.length > 0 ? (
                              <div className="song-keys">
                                {ministers.map((m) => (
                                  <div key={m} className="song-detail-row">
                                    <span className="song-detail-label">Tom: {m}</span>
                                    <span className="song-detail-value">{keysByMinister[m] || '—'}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="song-detail-row">
                                <span className="song-detail-label">Tom</span>
                                <span className="song-detail-value">{s.songKey || '—'}</span>
                              </div>
                            )}
                            <div className="song-links">
                              {s.youtubeUrl && (
                                <a className="song-link" href={s.youtubeUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                                  YouTube
                                </a>
                              )}
                              {s.chordUrl && (
                                <a className="song-link" href={s.chordUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                                  Cifra
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="tab-pane-actions">
                  {!canWriteSongs && (
                    <p className="muted">
                      Somente Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas.
                    </p>
                  )}
                  {canWriteSongs && (
                    <button className="songs-fab" type="button" onClick={openSongPicker} aria-label="Adicionar música">
                      +
                    </button>
                  )}
                </div>

                {songPickerOpen && (
                  <div className="songs-modal-overlay" onClick={closeSongPicker}>
                    <div className="songs-modal songs-picker" onClick={(e) => e.stopPropagation()}>
                      <div className="songs-modal-head">
                        <div className="songs-modal-title">Escolha uma música</div>
                        <button className="songs-modal-close" type="button" onClick={closeSongPicker}>×</button>
                      </div>
                      <div className="songs-picker-body">
                        {songsErr && <p className="form-error">{songsErr}</p>}
                        <input
                          className="songs-picker-search"
                          placeholder="Buscar música..."
                          value={songSearch}
                          onChange={(e) => setSongSearch(e.target.value)}
                        />
                        <div className="songs-picker-list">
                          {SONG_LIBRARY
                            .filter(s => {
                              const q = songSearch.trim().toLowerCase();
                              if (!q) return true;
                              return (s.title || '').toLowerCase().includes(q) || (s.artist || '').toLowerCase().includes(q);
                            })
                            .map((s) => {
                              const alreadyAdded = isSongAlreadyInRepertoire(s.title, s.version);
                              const rowKey = songIdentity(s.title, s.version);
                              const adding = songAddingKey === rowKey;
                              return (
                                <button
                                  key={`${s.title}-${s.version}`}
                                  type="button"
                                  className={`songs-picker-item ${alreadyAdded || adding ? 'disabled' : ''}`}
                                  onClick={() => {
                                    if (alreadyAdded || adding) return;
                                    void addSongFromTemplate(s);
                                  }}
                                  disabled={alreadyAdded || adding}
                                >
                                  <div className="songs-picker-title">
                                    {s.title}
                                    {adding ? ' …' : ''}
                                  </div>
                                  <div className="songs-picker-sub">
                                    {s.version || '—'} • {s.artist || '—'}
                                    {alreadyAdded ? ' • Já no repertório' : ''}
                                  </div>
                                </button>
                              );
                            })}
                        </div>
                        <div className="songs-picker-actions">
                          <button className="btn sm" type="button" onClick={() => { closeSongPicker(); openSongModal(); }}>
                            Adicionar manualmente
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {songModalOpen && (
                  <div className="songs-modal-overlay" onClick={closeSongModal}>
                    <div className="songs-modal" onClick={(e) => e.stopPropagation()}>
                      <div className="songs-modal-head">
                        <div className="songs-modal-title">Adicionar Música</div>
                        <button className="songs-modal-close" type="button" onClick={closeSongModal}>×</button>
                      </div>
                      <form className="songs-form" onSubmit={handleAddSong}>
                        <div className="songs-form-row">
                          <label>Nome da Música</label>
                          <input value={songDraft.title} onChange={(e) => setSongDraft(v => ({ ...v, title: e.target.value }))} required />
                        </div>
                        <div className="songs-form-row">
                          <label>Versão</label>
                          <input value={songDraft.version} onChange={(e) => setSongDraft(v => ({ ...v, version: e.target.value }))} placeholder="Ex: Original / Ao Vivo / Cover" />
                        </div>
                        <div className="songs-form-row">
                          <label>Artista</label>
                          <input value={songDraft.artist} onChange={(e) => setSongDraft(v => ({ ...v, artist: e.target.value }))} />
                        </div>
                        <div className="songs-form-grid">
                          <div className="songs-form-row">
                            <label>BPM</label>
                            <input inputMode="numeric" value={songDraft.bpm} onChange={(e) => setSongDraft(v => ({ ...v, bpm: e.target.value }))} placeholder="Ex: 120" />
                          </div>
                          <div className="songs-form-row">
                            <label>Tom (geral)</label>
                            <input value={songDraft.songKey} onChange={(e) => setSongDraft(v => ({ ...v, songKey: e.target.value }))} placeholder="Opcional" />
                          </div>
                        </div>
                        {ministers.length > 0 && (
                          <div className="songs-form-row">
                            <label>Tons por Ministro</label>
                            <div className="songs-keys-grid">
                              {ministers.map((m) => (
                                <div key={m} className="songs-form-row">
                                  <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Tom: {m}</label>
                                  <input
                                    value={songDraft.keysByMinister[m] || ''}
                                    onChange={(e) => setSongDraft(v => ({ ...v, keysByMinister: { ...(v.keysByMinister || {}), [m]: e.target.value } }))}
                                    placeholder="Ex: C / Dm / G"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="songs-form-row">
                          <label>Link do YouTube</label>
                          <input value={songDraft.youtubeUrl} onChange={(e) => setSongDraft(v => ({ ...v, youtubeUrl: e.target.value }))} placeholder="https://..." />
                        </div>
                        <div className="songs-form-row">
                          <label>Link da Cifra</label>
                          <input value={songDraft.chordUrl} onChange={(e) => setSongDraft(v => ({ ...v, chordUrl: e.target.value }))} placeholder="https://..." />
                        </div>
                        <div className="songs-form-actions">
                          <button className="btn sm" type="button" onClick={closeSongModal}>Cancelar</button>
                          <button className="btn primary sm" type="submit">Adicionar</button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'participants' && (
              <div className="tab-pane participants-pane">
                <div className="participants-list">
                  {daySchedules.map(s => (
                    <div key={s.id} className="participant-item">
                      <div className="participant-avatar">{s.personName[0]}</div>
                      <div className="participant-info">
                        <span className="participant-name">{s.personName}</span>
                        <span className="participant-role">{s.roleTitle || 'Função'}</span>
                      </div>
                      <div className="participant-right">
                        <span className="participant-role-emoji">{getRoleEmoji(s.roleTitle)}</span>
                        <div className="participant-status">
                          {s.confirmed && <span className="status-confirmed">✓</span>}
                          {s.declined && <span className="status-declined">✗</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="tab-pane-actions">
                  {!canWriteParticipants && (
                    <p className="muted">
                      Somente Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.
                    </p>
                  )}
                  <button
                    className={`participants-fab ${!canWriteParticipants ? 'disabled' : ''}`}
                    type="button"
                    onClick={openParticipantsModal}
                    aria-label="Adicionar participante"
                    disabled={!canWriteParticipants}
                    title={!canWriteParticipants ? 'Somente Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.' : 'Adicionar participante'}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="tab-pane chat-pane">
                <h2>Mural de Informações</h2>
                <div className="chat-box">
                  <div className="chat-thread" ref={chatThreadRef} onScroll={handleChatThreadScroll}>
                    {chatLoading && <p className="muted">Carregando mensagens...</p>}
                    {chatErr && <p className="form-error">{chatErr}</p>}
                    {!chatLoading && !chatErr && chatMessages.length === 0 && (
                      <p className="muted">Seja o primeiro a enviar uma mensagem.</p>
                    )}
                    {chatMessages.map(m => (
                      <div key={m.id} className={`chat-message ${m.authorName === nome ? 'mine' : ''}`}>
                        <div className="chat-meta">
                          <span className="chat-author">{m.authorName}</span>
                          <span className="chat-time">{formatChatTime(m.createdAt)}</span>
                        </div>
                        <div className="chat-text">{m.message}</div>
                      </div>
                    ))}
                  </div>
                  <form className="chat-input-area" onSubmit={handleSendChat}>
                    <textarea
                      placeholder="Escreva uma mensagem..."
                      value={chatText}
                      onChange={(e) => {
                        setChatText(e.target.value);
                        e.target.style.height = '48px';
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void sendChatNow();
                          e.target.style.height = '48px';
                        }
                      }}
                      maxLength={2000}
                      rows={1}
                      disabled={chatSending}
                    />
                    <button className="btn primary sm chat-send-btn" type="submit" disabled={chatSending || !chatText.trim()}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                      </svg>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {participantsModalOpen && (
              <div className="songs-modal-overlay" onClick={closeParticipantsModal}>
                <div className="songs-modal songs-picker participants-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="songs-modal-head">
                    <div className="songs-modal-title">Adicionar participante</div>
                    <button className="songs-modal-close" type="button" onClick={closeParticipantsModal}>×</button>
                  </div>
                  <div className="songs-picker-body">
                    {membersErr && <p className="form-error">{membersErr}</p>}
                    <input
                      className="songs-picker-search"
                      placeholder="Buscar membro..."
                      value={participantSearch}
                      onChange={(e) => setParticipantSearch(e.target.value)}
                    />
                    {membersLoading ? (
                      <p className="muted">Carregando membros...</p>
                    ) : (
                      <div className="songs-picker-list">
                        {members
                          .filter((m) => {
                            const q = participantSearch.trim().toLowerCase();
                            if (!q) return true;
                            return String(m.nome || '').toLowerCase().includes(q);
                          })
                          .map((m) => (
                            <button
                              key={String(m.id)}
                              type="button"
                              className={`songs-picker-item ${selectedMemberName === m.nome ? 'active' : ''}`}
                              onClick={() => setSelectedMemberName(String(m.nome || ''))}
                            >
                              <div className="songs-picker-title">{m.nome}</div>
                              <div className="songs-picker-sub">{m.role || 'MEMBER'}</div>
                            </button>
                          ))}
                      </div>
                    )}
                    <div className="songs-form-row" style={{ marginTop: '0.75rem' }}>
                      <label>Função na escala</label>
                      <select
                        value={selectedParticipantFunction}
                        onChange={(e) => setSelectedParticipantFunction(e.target.value)}
                      >
                        {PARTICIPANT_FUNCTIONS.map((f) => (
                          <option key={`${f.ministryName}-${f.roleTitle}`} value={f.roleTitle}>
                            {f.ministryName} - {f.roleTitle}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="songs-picker-actions">
                      <button className="btn sm" type="button" onClick={closeParticipantsModal}>Cancelar</button>
                      <button
                        className="btn primary sm"
                        type="button"
                        disabled={participantSaving || !selectedMemberName}
                        onClick={handleAddParticipantToSchedule}
                      >
                        {participantSaving ? 'Adicionando...' : 'Adicionar'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </ScheduleShell>
    );
  }

  return (
    <ScheduleShell>
      <div className="page schedule-page-container centered-layout schedule-page-bg">
        <div className="schedule-content-wrapper">
          <h1>Minhas Escalas</h1>
          <p className="page-lead">Confira suas escalas e confirme sua participação.</p>
          
          <div className="schedule-stage">
            {loading && <p>Carregando escalas…</p>}
            {err && <p className="form-error">{err}</p>}

            {!loading && rows.length === 0 && (
              <div className="notice-info" style={{ padding: '2rem' }}>
                <p>Você não possui escalas de trabalho atribuídas no momento.</p>
              </div>
            )}

            <div className={`schedule-horizontal-scroll ${rows.length <= 3 ? 'justify-center' : ''}`}>
              {rows.map((r) => {
                const isMine = r.personName === nome;
                const cultName = r.serviceName || getCultName(r.serviceDate);
                const dateObj = parseLocalDate(r.serviceDate) || new Date(r.serviceDate);
                const formattedDate = dateObj.toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                });

                return (
                  <div 
                    key={r.id} 
                    className={`schedule-card-horizontal ${isMine ? 'is-mine' : ''}`}
                    onClick={() => setSelectedDay(r)}
                  >
                  <div className="schedule-card-header">
                    <span className="schedule-date">{formattedDate}</span>
                    <span className="schedule-ministry-tag">{r.ministryName}</span>
                  </div>
                  
                  <h3 className="schedule-cult-name">{cultName}</h3>
                  
                  <div className="schedule-info-row">
                    <strong>👤 Função:</strong> {r.roleTitle || '—'}
                  </div>
                  
                  <div className="schedule-info-row">
                    <strong>📍 Responsável:</strong> {r.personName}
                    {isMine && <span className="tag-local" style={{ fontSize: '0.6rem', marginLeft: '0.5rem', padding: '0.2rem 0.6rem', borderRadius: '8px' }}>VOCÊ</span>}
                  </div>

                     <div className="schedule-status-badge">
                       {r.confirmed ? (
                         <span className="status-confirmed">✓ Confirmado</span>
                       ) : r.declined ? (
                         <span className="status-declined">✗ Não participará</span>
                       ) : (
                         <span className="status-pending">⌛ Pendente</span>
                       )}
                     </div>

                     {isMine && !r.confirmed && !r.declined && (
                       <div className="schedule-footer" style={{ display: 'flex', gap: '0.5rem' }}>
                         <button 
                           className="btn primary sm" 
                           style={{ flex: 1 }}
                           onClick={(e) => handleConfirm(e, r.id)}
                         >
                           Confirmar
                         </button>
                         <button 
                           className="btn sm" 
                           style={{ flex: 1, backgroundColor: '#f5f5f5', color: '#666' }}
                           onClick={(e) => handleDecline(e, r.id)}
                         >
                           Não participarei
                         </button>
                       </div>
                     )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ScheduleShell>
  );
}

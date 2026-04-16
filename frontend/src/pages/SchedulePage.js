import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiDelete, apiGet, apiPost, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  GROUP_KEY_TO_TONE,
  MINISTRY_AREA_LINKS,
  coerceActiveArea,
  toneClassFromAreaCode,
} from '../ministryNav';

const MINISTRIES = ['Mídia', 'Louvor', 'Diaconato', 'Pregação'];

const BASE_SONG_LIBRARY = [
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
  { ministryName: 'Mídia', roleTitle: 'Operador de Projeção', emoji: '📽️' },
  { ministryName: 'Mídia', roleTitle: 'Câmera', emoji: '📸' },
  { ministryName: 'Mídia', roleTitle: 'Operador de Som', emoji: '🎛️' },
  { ministryName: 'Louvor', roleTitle: 'Bateria', emoji: '🥁' },
  { ministryName: 'Louvor', roleTitle: 'Teclado', emoji: '🎹' },
  { ministryName: 'Louvor', roleTitle: 'Voz/Microfone', emoji: '🎙️' },
  { ministryName: 'Louvor', roleTitle: 'Diretor Musical', emoji: '🧑‍🎼' },
  { ministryName: 'Louvor', roleTitle: 'Baixo', emoji: '🎸' },
  { ministryName: 'Louvor', roleTitle: 'Guitarra', emoji: '🎸' },
  { ministryName: 'Louvor', roleTitle: 'Violão', emoji: '🎸' },
  { ministryName: 'Dança', roleTitle: 'Ministra de Dança', emoji: '💃' },
  { ministryName: 'Dança', roleTitle: 'Coreógrafo', emoji: '🩰' },
  { ministryName: 'Salinhas das Crianças', roleTitle: 'Professor(a) Infantil', emoji: '🧑‍🏫' },
  { ministryName: 'Salinhas das Crianças', roleTitle: 'Auxiliar Infantil', emoji: '🧸' },
  { ministryName: 'Diaconato', roleTitle: 'Recepção', emoji: '🤝' },
  { ministryName: 'Pregação', roleTitle: 'Ministração', emoji: '📖' },
];

function normalizeRoleTitleKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const ROLE_EMOJI_MAP = new Map(
  PARTICIPANT_FUNCTIONS.map((f) => [normalizeRoleTitleKey(f.roleTitle), f.emoji])
);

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

function normalizeMinistryKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Compara nomes na escala (mesmo dia, ministérios diferentes). */
function normalizeSchedulePersonKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ç\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ministryNameForAreaCode(areaCode) {
  if (areaCode === 'MIN_MIDIA') return 'Mídia';
  if (areaCode === 'MIN_LOUVOR') return 'Louvor';
  if (areaCode === 'MIN_DANCA') return 'Dança';
  if (areaCode === 'MIN_JUNIKIDS') return 'Salinhas das Crianças';
  return null;
}

function getMinistryGroup(ministryName) {
  const key = normalizeMinistryKey(ministryName);
  if (key.includes('midia') || key.includes('louvor') || key.includes('danca')) {
    return {
      key: 'worship-media-dance',
      label: 'Louvor',
    };
  }
  if (key.includes('diacon')) {
    return {
      key: 'diaconato',
      label: 'Diaconato',
    };
  }
  if (key.includes('preg')) {
    return {
      key: 'pregacao',
      label: 'Pregação',
    };
  }
  if (key.includes('salinha') || key.includes('crianc') || key.includes('infantil') || key.includes('kids')) {
    return {
      key: 'kids-room',
      label: 'Salinhas das Crianças',
    };
  }
  return {
    key: key || 'geral',
    label: ministryName || 'Geral',
  };
}

function normalizeSongTemplate(song) {
  return {
    title: String(song?.title || '').trim(),
    version: String(song?.version || '').trim(),
    artist: String(song?.artist || '').trim(),
    bpm: song?.bpm == null || song?.bpm === '' ? null : Number(song.bpm),
    songKey: String(song?.songKey || '').trim(),
    youtubeUrl: String(song?.youtubeUrl || '').trim(),
    chordUrl: String(song?.chordUrl || '').trim(),
  };
}

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function splitSongTitleAndArtist(rawTitle) {
  const cleaned = String(rawTitle || '')
    .replace(/\s*\|\s*YouTube\s*$/i, '')
    .replace(/\s*-\s*YouTube\s*$/i, '')
    .trim();
  if (!cleaned) return { title: '', artist: '' };
  const separators = [' - ', ' | ', ' — ', ' – '];
  for (const sep of separators) {
    const parts = cleaned.split(sep).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return { artist: parts[0], title: parts.slice(1).join(' - ') };
    }
  }
  return { title: cleaned, artist: '' };
}

function detectSongVersion(rawTitle) {
  const source = String(rawTitle || '').trim();
  if (!source) return 'Original';
  const normalized = source
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const coverByMatch = source.match(/cover(?:\s+by|\s+de|\s+do|\s+da)?\s+([^|()[\]-]{2,})/i);
  if (coverByMatch && coverByMatch[1]) {
    return `Cover (${coverByMatch[1].trim()})`;
  }
  if (/\bcover\b/i.test(source)) return 'Cover';

  const versionByMatch = source.match(/vers[aã]o\s+(?:de|do|da)\s+([^|()[\]-]{2,})/i);
  if (versionByMatch && versionByMatch[1]) {
    return `Versão de ${versionByMatch[1].trim()}`;
  }

  if (normalized.includes('ao vivo') || /\blive\b/i.test(source)) return 'Ao Vivo';
  if (normalized.includes('estudio') || /\bstudio\b/i.test(source)) return 'Estúdio';
  if (normalized.includes('acustico') || normalized.includes('acustica')) return 'Acústico';
  if (normalized.includes('playback')) return 'Playback';
  if (normalized.includes('karaoke')) return 'Karaokê';

  return 'Original';
}

function cleanSongTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/\s*\|\s*YouTube\s*$/i, '')
    .replace(/\s*-\s*YouTube\s*$/i, '')
    .replace(/\((?:ao vivo|live|estúdio|estudio|studio|cover|acústico|acustico|playback|karaokê|karaoke)[^)]*\)/gi, '')
    .replace(/\[(?:ao vivo|live|estúdio|estudio|studio|cover|acústico|acustico|playback|karaokê|karaoke)[^\]]*\]/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function titleFromUrlPath(link) {
  try {
    const parsed = new URL(link);
    const slug = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '');
    if (!slug) return '';
    return slug
      .replace(/[-_]+/g, ' ')
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    return '';
  }
}

function toDisplayNameFromSlug(slug) {
  return String(slug || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function parseCifraFromUrl(link) {
  try {
    const parsed = new URL(link);
    const host = parsed.hostname.toLowerCase();
    const isCifraClub = host.includes('cifraclub');
    if (!isCifraClub) return null;

    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length >= 2) {
      const songSlug = segments[segments.length - 1];
      const artistSlug = segments[segments.length - 2];
      return {
        title: toDisplayNameFromSlug(songSlug),
        artist: toDisplayNameFromSlug(artistSlug),
      };
    }

    if (segments.length === 1) {
      return {
        title: toDisplayNameFromSlug(segments[0]),
        artist: '',
      };
    }
  } catch {
    return null;
  }
  return null;
}

function ScheduleShell({ children, toneClass = 'schedule-tone-neutral' }) {
  return (
    <div className={`schedule-full-bg ${toneClass}`}>
      <div className="schedule-bg-overlay" />
      <div className="schedule-bg-content">{children}</div>
    </div>
  );
}

export default function SchedulePage() {
  const { nome, role, token, isAuthenticated, activeArea, areas, setActiveArea } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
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
  const [songFilterArtist, setSongFilterArtist] = useState('all');
  const [songSort, setSongSort] = useState('title-asc');
  const [songAddingKey, setSongAddingKey] = useState(null);
  const [songDeletingId, setSongDeletingId] = useState(null);
  const [editingSongId, setEditingSongId] = useState(null);
  const [songDraftOrigin, setSongDraftOrigin] = useState('manual');
  const [librarySongs, setLibrarySongs] = useState([]);
  const [internetSearchOpen, setInternetSearchOpen] = useState(false);
  const [internetSongUrl, setInternetSongUrl] = useState('');
  const [internetSongLoading, setInternetSongLoading] = useState(false);
  const [internetSongErr, setInternetSongErr] = useState('');
  const songAddInFlightRef = useRef(false);
  const [songCountsByDate, setSongCountsByDate] = useState({});
  const songCountsInFlightRef = useRef(new Set());
  const [ministers, setMinisters] = useState([]);
  const [participantsModalOpen, setParticipantsModalOpen] = useState(false);
  const [membersDirectory, setMembersDirectory] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersErr, setMembersErr] = useState('');
  const [members, setMembers] = useState([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [selectedMemberName, setSelectedMemberName] = useState('');
  const [selectedParticipantFunction, setSelectedParticipantFunction] = useState(PARTICIPANT_FUNCTIONS[0].roleTitle);
  const [participantSaving, setParticipantSaving] = useState(false);
  const [participantOverlapModal, setParticipantOverlapModal] = useState(null);
  const overlapSavePayloadRef = useRef(null);
  const [supportMaterials, setSupportMaterials] = useState([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportErr, setSupportErr] = useState('');
  const [supportSaving, setSupportSaving] = useState(false);
  const [detailsNotes, setDetailsNotes] = useState('');
  const [detailsSaving, setDetailsSaving] = useState(false);
  const [detailsNotice, setDetailsNotice] = useState('');
  const [supportDraft, setSupportDraft] = useState({
    topic: '',
    title: '',
    fileUrl: '',
    notes: '',
  });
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
  const selectedServiceDate = selectedDay?.serviceDate;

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
  const canWriteParticipants = isAdminRole || ['lidermidia', 'liderdemidia', 'liderlouvor', 'liderdelouvor', 'secretaria', 'liderministeriodanca']
    .includes(roleKey);
  const isDanceMinistryLeader = roleKey === 'liderministeriodanca';
  const canAccess = isAuthenticated && (
    MINISTRIES.includes(role) ||
    role === 'ADMIN' ||
    role === 'LEADER' ||
    role === 'MEMBER' ||
    isAdminRole ||
    canWriteSongs ||
    canWriteParticipants ||
    isDanceMinistryLeader
  );

  const shellToneClass = useMemo(() => {
    if (!isAuthenticated || !canAccess) return 'schedule-tone-neutral';
    if (selectedDay?.ministryGroupKey) {
      return GROUP_KEY_TO_TONE[selectedDay.ministryGroupKey] || 'schedule-tone-neutral';
    }
    const q = searchParams.get('area');
    const code = q || activeArea || (Array.isArray(areas) && areas.length === 1 ? areas[0] : '');
    return code ? toneClassFromAreaCode(code) : 'schedule-tone-neutral';
  }, [isAuthenticated, canAccess, selectedDay, searchParams, activeArea, areas]);

  useEffect(() => {
    if (!canAccess) return;
    const raw = searchParams.get('area');
    if (raw == null || raw === '') {
      return;
    }
    const known = MINISTRY_AREA_LINKS.some((x) => x.code === raw);
    if (!known) {
      if (location.pathname === '/app/escala') {
        navigate('/app/escala', { replace: true });
      }
      return;
    }
    if (!isAdminRole) {
      const allowed = Array.isArray(areas) && areas.includes(raw);
      if (!allowed) {
        const fixed = coerceActiveArea(areas, role, null);
        setActiveArea(fixed);
        if (location.pathname === '/app/escala') {
          if (fixed) {
            navigate(`/app/escala?area=${encodeURIComponent(fixed)}`, { replace: true });
          } else {
            navigate('/app/escala', { replace: true });
          }
        }
        return;
      }
    }
    if (raw !== activeArea) setActiveArea(raw);
  }, [canAccess, searchParams, isAdminRole, areas, activeArea, setActiveArea, navigate, role, location.pathname]);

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
          const ministryName = ministryNameForAreaCode(activeArea);
          let filtered = scheduleOnCultDays;
          if (isAdminRole) {
            filtered = ministryName
              ? scheduleOnCultDays.filter((r) => r.ministryName === ministryName || r.personName === nome)
              : scheduleOnCultDays;
          } else if (activeArea) {
            if (ministryName) {
              filtered = scheduleOnCultDays.filter((r) => r.ministryName === ministryName || r.personName === nome);
            } else if (role === 'MEMBER') {
              filtered = scheduleOnCultDays.filter((r) => r.personName === nome);
            }
          } else if (isDanceMinistryLeader) {
            filtered = scheduleOnCultDays.filter((r) => r.ministryName === 'Dança' || r.personName === nome);
          } else if (role === 'MEMBER') {
            filtered = scheduleOnCultDays.filter((r) => r.personName === nome);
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
  }, [canAccess, role, nome, activeArea, isAdminRole, isDanceMinistryLeader]);

  useEffect(() => {
    if (!canAccess || !token) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet('/api/users/members', token);
        if (!cancelled) {
          setMembersDirectory(Array.isArray(data) ? data : []);
        }
      } catch {
        if (!cancelled) setMembersDirectory([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canAccess, token]);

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
    const key = normalizeRoleTitleKey(roleTitle);
    return ROLE_EMOJI_MAP.get(key) || '🛠️';
  };

  const fetchChatForSelectedDay = React.useCallback(async () => {
    const dateParam = toIsoDateString(selectedServiceDate);
    if (!dateParam || !token) return [];
    const data = await apiGet(`/api/schedule/chat?date=${encodeURIComponent(dateParam)}`, token);
    return Array.isArray(data) ? data : [];
  }, [selectedServiceDate, token]);

  useEffect(() => {
    if (!selectedServiceDate || activeTab !== 'chat' || !token) return;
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
  }, [selectedServiceDate, activeTab, token, fetchChatForSelectedDay]);

  useEffect(() => {
    if (activeTab !== 'chat') return;
    shouldStickChatToBottomRef.current = true;
    chatNextScrollBehaviorRef.current = 'auto';
  }, [selectedServiceDate, activeTab]);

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
    if (!selectedServiceDate || activeTab !== 'songs') return;

    let cancelled = false;
    (async () => {
      try {
        setSongsErr('');
        setSongsLoading(true);
        setSongExpandedId(null);
        const dateParam = toIsoDateString(selectedServiceDate);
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
  }, [selectedServiceDate, activeTab, token]);

  const refreshSongs = async (serviceDate) => {
    const dateParam = toIsoDateString(serviceDate);
    if (!dateParam) return;
    try {
      setSongsErr('');
      setSongsLoading(true);
      const data = await apiGet(`/api/schedule/songs?date=${encodeURIComponent(dateParam)}`, token);
      const list = Array.isArray(data) ? data : [];
      setSongs(list);
      // Mantém cards de música fechados após atualização da lista.
      setSongExpandedId(null);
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

  const allSongTemplates = useMemo(() => {
    const merged = [...librarySongs, ...songs, ...BASE_SONG_LIBRARY];
    const unique = new Map();
    merged.forEach((song) => {
      const normalized = normalizeSongTemplate(song);
      const key = songIdentity(normalized.title, normalized.version);
      if (!normalized.title || unique.has(key)) return;
      unique.set(key, normalized);
    });
    return Array.from(unique.values());
  }, [librarySongs, songs]);

  const songArtists = useMemo(() => {
    const artists = Array.from(new Set(
      allSongTemplates
        .map((song) => String(song.artist || '').trim())
        .filter(Boolean)
    ));
    artists.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return artists;
  }, [allSongTemplates]);

  const filteredSongTemplates = useMemo(() => {
    const query = songSearch.trim().toLowerCase();
    const list = allSongTemplates.filter((song) => {
      const bySearch = !query || [song.title, song.artist, song.version]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
      const byArtist = songFilterArtist === 'all' || song.artist === songFilterArtist;
      return bySearch && byArtist;
    });

    list.sort((a, b) => {
      if (songSort === 'title-desc') return b.title.localeCompare(a.title, 'pt-BR');
      if (songSort === 'artist-asc') return String(a.artist || '').localeCompare(String(b.artist || ''), 'pt-BR');
      if (songSort === 'artist-desc') return String(b.artist || '').localeCompare(String(a.artist || ''), 'pt-BR');
      return a.title.localeCompare(b.title, 'pt-BR');
    });

    return list;
  }, [allSongTemplates, songFilterArtist, songSearch, songSort]);

  const groupedRows = useMemo(() => {
    const grouped = new Map();
    rows.forEach((r) => {
      const group = getMinistryGroup(r.ministryName);
      const key = `${r.serviceDate}|${group.key}`;
      const entry = grouped.get(key) || {
        key,
        serviceDate: r.serviceDate,
        serviceName: r.serviceName,
        ministryGroupKey: group.key,
        ministryGroupLabel: group.label,
        items: [],
      };
      entry.items.push(r);
      grouped.set(key, entry);
    });
    return Array.from(grouped.values()).sort((a, b) => {
      if (a.serviceDate === b.serviceDate) {
        return a.ministryGroupLabel.localeCompare(b.ministryGroupLabel, 'pt-BR');
      }
      return String(a.serviceDate).localeCompare(String(b.serviceDate));
    });
  }, [rows]);

  useEffect(() => {
    if (!token || groupedRows.length === 0) return;

    let cancelled = false;
    const uniqueDates = Array.from(new Set(
      groupedRows
        .filter((g) => g.ministryGroupKey === 'worship-media-dance')
        .map((g) => String(g.serviceDate || ''))
        .filter(Boolean)
    ));
    const missingDates = uniqueDates.filter((d) => songCountsByDate[d] == null && !songCountsInFlightRef.current.has(d));
    if (missingDates.length === 0) return;

    missingDates.forEach((dateParam) => {
      songCountsInFlightRef.current.add(dateParam);
      (async () => {
        try {
          const data = await apiGet(`/api/schedule/songs?date=${encodeURIComponent(dateParam)}`, token);
          if (cancelled) return;
          const count = Array.isArray(data) ? data.length : 0;
          setSongCountsByDate((prev) => ({ ...prev, [dateParam]: count }));
        } catch {
          if (!cancelled) {
            setSongCountsByDate((prev) => ({ ...prev, [dateParam]: 0 }));
          }
        } finally {
          songCountsInFlightRef.current.delete(dateParam);
        }
      })();
    });

    return () => {
      cancelled = true;
    };
  }, [token, groupedRows, songCountsByDate]);

  useEffect(() => {
    if (!selectedDay) {
      setDetailsNotes('');
      setDetailsNotice('');
      return;
    }
    const sameGroupSchedules = allSchedules.filter((s) => (
      s.serviceDate === selectedDay.serviceDate
      && getMinistryGroup(s.ministryName).key === selectedDay.ministryGroupKey
    ));
    const firstNote = sameGroupSchedules.find((s) => String(s.notes || '').trim())?.notes || '';
    setDetailsNotes(firstNote);
    setDetailsNotice('');
  }, [selectedDay, allSchedules]);

  const visibleTabs = useMemo(() => {
    const groupKey = selectedDay?.ministryGroupKey;
    if (groupKey === 'worship-media-dance') return ['details', 'songs', 'participants', 'chat'];
    if (groupKey === 'kids-room') return ['details', 'materials', 'participants', 'chat'];
    if (groupKey === 'diaconato') return ['details', 'participants', 'chat'];
    if (groupKey === 'pregacao') return ['details', 'participants'];
    return ['details', 'participants', 'chat'];
  }, [selectedDay?.ministryGroupKey]);

  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab('details');
    }
  }, [visibleTabs, activeTab]);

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

  const refreshSupportMaterials = useCallback(async (serviceDate, groupKey) => {
    const dateParam = toIsoDateString(serviceDate);
    if (!dateParam || !groupKey) return;
    try {
      setSupportErr('');
      setSupportLoading(true);
      const data = await apiGet(`/api/schedule/resources?date=${encodeURIComponent(dateParam)}&group=${encodeURIComponent(groupKey)}`, token);
      setSupportMaterials(Array.isArray(data) ? data : []);
    } catch (e) {
      setSupportErr(e.message || 'Não foi possível carregar os materiais de apoio.');
    } finally {
      setSupportLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!selectedDay || activeTab !== 'materials') return;
    void refreshSupportMaterials(selectedDay.serviceDate, selectedDay.ministryGroupKey);
  }, [selectedDay, activeTab, refreshSupportMaterials]);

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

  function openSongModal(songToEdit = null, origin = 'manual') {
    const keysByMinister = songToEdit ? parseKeysByMinister(songToEdit.keysByMinisterJson) : {};
    setSongDraft({
      title: songToEdit?.title || '',
      version: songToEdit?.version || '',
      artist: songToEdit?.artist || '',
      bpm: songToEdit?.bpm ?? '',
      songKey: songToEdit?.songKey || '',
      keysByMinister,
      youtubeUrl: songToEdit?.youtubeUrl || '',
      chordUrl: songToEdit?.chordUrl || '',
    });
    setEditingSongId(songToEdit?.id || null);
    setSongDraftOrigin(songToEdit ? 'edit' : origin);
    setSongModalOpen(true);
  }

  const fetchLibrarySongs = useCallback(async () => {
    try {
      const data = await apiGet('/api/schedule/library-songs', token);
      setLibrarySongs(Array.isArray(data) ? data : []);
    } catch {
      setLibrarySongs([]);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !canWriteSongs) return;
    void fetchLibrarySongs();
  }, [token, canWriteSongs, fetchLibrarySongs]);

  function openSongPicker() {
    if (!canWriteSongs) {
      setSongsErr('Apenas Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas.');
      return;
    }
    setSongSearch('');
    setSongFilterArtist('all');
    setSongSort('title-asc');
    setSongAddingKey(null);
    setInternetSongUrl('');
    setInternetSongErr('');
    setInternetSearchOpen(false);
    void fetchLibrarySongs();
    setSongPickerOpen(true);
  }

  function closeSongPicker() {
    setSongPickerOpen(false);
  }

  async function handleSongInternetSearch() {
    const url = String(internetSongUrl || '').trim();
    if (!url) {
      setInternetSongErr('Cole um link para pesquisar a música.');
      return;
    }

    try {
      setInternetSongLoading(true);
      setInternetSongErr('');
      let draft = {
        title: '',
        version: 'Internet',
        artist: '',
        bpm: '',
        songKey: '',
        keysByMinister: {},
        youtubeUrl: '',
        chordUrl: '',
      };

      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      const isYouTube = host.includes('youtube.com') || host.includes('youtu.be');

      if (isYouTube) {
        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
        if (res.ok) {
          const data = await res.json();
          const rawFetchedTitle = String(data?.title || '');
          const split = splitSongTitleAndArtist(cleanSongTitle(rawFetchedTitle));
          const inferredVersion = detectSongVersion(rawFetchedTitle);
          draft = {
            ...draft,
            title: split.title || titleFromUrlPath(url) || 'Música da internet',
            artist: split.artist || '',
            version: inferredVersion,
            youtubeUrl: url,
          };
        } else {
          draft = {
            ...draft,
            title: titleFromUrlPath(url) || 'Música da internet',
            version: 'Original',
            youtubeUrl: url,
          };
        }
      } else {
        const inferredVersion = detectSongVersion(url);
        const cifraParsed = parseCifraFromUrl(url);
        let fetchedKey = '';
        try {
          const preview = await apiGet(`/api/schedule/song-preview?url=${encodeURIComponent(url)}`, token);
          fetchedKey = String(preview?.songKey || '').trim();
        } catch {
          fetchedKey = '';
        }
        draft = {
          ...draft,
          title: cifraParsed?.title || titleFromUrlPath(url) || 'Música da internet',
          artist: cifraParsed?.artist || '',
          version: inferredVersion,
          songKey: fetchedKey,
          chordUrl: url,
        };
      }

      closeSongPicker();
      openSongModal(null, 'internet');
      setSongDraft((prev) => ({
        ...prev,
        ...draft,
        keysByMinister: prev.keysByMinister || {},
      }));
    } catch {
      setInternetSongErr('Não foi possível buscar a música por esse link.');
    } finally {
      setInternetSongLoading(false);
    }
  }

  function closeSongModal() {
    setEditingSongId(null);
    setSongDraftOrigin('manual');
    setSongModalOpen(false);
  }

  function openParticipantsModal() {
    if (!canWriteParticipants) {
      setErr('Apenas Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.');
      return;
    }
    setParticipantSearch('');
    setMembersErr('');
    const allowed = PARTICIPANT_FUNCTIONS.filter(
      (f) => getMinistryGroup(f.ministryName).key === selectedDay?.ministryGroupKey
    );
    if (allowed.length > 0) {
      setSelectedParticipantFunction(allowed[0].roleTitle);
    }
    setParticipantsModalOpen(true);
  }

  function closeParticipantsModal() {
    setParticipantsModalOpen(false);
    setParticipantOverlapModal(null);
    overlapSavePayloadRef.current = null;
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
      await refreshSongs(dateParam);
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

    if (!editingSongId && isSongAlreadyInRepertoire(payload.title, payload.version)) {
      setSongsErr('Esta música já está no repertório desta escala.');
      return;
    }

    if (songAddInFlightRef.current) return;
    songAddInFlightRef.current = true;
    try {
      setSongsErr('');
      if (editingSongId) {
        await apiPut(`/api/schedule/songs/${editingSongId}`, payload, token);
      } else {
        await apiPost(
          `/api/schedule/songs?date=${encodeURIComponent(dateParam)}`,
          payload,
          token
        );
        if (songDraftOrigin === 'manual' || songDraftOrigin === 'internet') {
          try {
            await apiPost('/api/schedule/library-songs', payload, token);
            await fetchLibrarySongs();
          } catch (libraryError) {
            const msg = String(libraryError?.message || '');
            if (!msg.toLowerCase().includes('já existe')) {
              setSongsErr(`Música salva no dia, mas falhou ao salvar na biblioteca: ${msg || 'erro desconhecido'}`);
            }
          }
        }
      }
      await refreshSongs(dateParam);
      closeSongModal();
    } catch (e) {
      setSongsErr(e.message || 'Não foi possível adicionar a música.');
    } finally {
      songAddInFlightRef.current = false;
    }
  }

  async function handleRemoveSong(song) {
    if (!song?.id || !selectedDay || !token) return;
    if (!canWriteSongs) {
      setSongsErr('Apenas Ministro, Líder de Louvor e Líder Mídia podem remover músicas.');
      return;
    }
    try {
      setSongsErr('');
      setSongDeletingId(song.id);
      await apiDelete(`/api/schedule/songs/${song.id}`, token);
      await refreshSongs(selectedDay.serviceDate);
    } catch (e) {
      setSongsErr(e.message || 'Não foi possível remover a música.');
    } finally {
      setSongDeletingId(null);
    }
  }

  async function handleConfirmGroup(e, group) {
    e.stopPropagation();
    const minePending = group.items.filter((item) => item.personName === nome && !item.confirmed && !item.declined);
    if (minePending.length === 0) return;
    try {
      await Promise.all(minePending.map((item) => apiPost(`/api/schedule/${item.id}/confirm`, null, token)));
      const pendingIds = new Set(minePending.map((item) => item.id));
      setRows((prev) => prev.map((r) => (
        pendingIds.has(r.id) ? { ...r, confirmed: true, declined: false } : r
      )));
      setAllSchedules((prev) => prev.map((r) => (
        pendingIds.has(r.id) ? { ...r, confirmed: true, declined: false } : r
      )));
      alert('Presença confirmada! O líder do departamento foi notificado.');
    } catch (errConfirm) {
      alert(`Erro ao confirmar: ${errConfirm.message}`);
    }
  }

  async function handleDeclineGroup(e, group) {
    e.stopPropagation();
    const minePending = group.items.filter((item) => item.personName === nome && !item.confirmed && !item.declined);
    if (minePending.length === 0) return;
    if (!window.confirm('Tem certeza que não poderá participar desta escala?')) return;
    try {
      await Promise.all(minePending.map((item) => apiPost(`/api/schedule/${item.id}/decline`, null, token)));
      const pendingIds = new Set(minePending.map((item) => item.id));
      setRows((prev) => prev.map((r) => (
        pendingIds.has(r.id) ? { ...r, confirmed: false, declined: true } : r
      )));
      setAllSchedules((prev) => prev.map((r) => (
        pendingIds.has(r.id) ? { ...r, confirmed: false, declined: true } : r
      )));
      alert('Recusa registrada. O líder será avisado.');
    } catch (errDecline) {
      alert(`Erro ao registrar recusa: ${errDecline.message}`);
    }
  }

  async function runParticipantPost(payload) {
    const { personName, roleTitle, ministryName, serviceName, dateParam } = payload;
    const saved = await apiPost(
      `/api/schedule/participants?date=${encodeURIComponent(dateParam)}`,
      {
        personName,
        roleTitle,
        ministryName,
        serviceName,
      },
      token
    );
    const normalizedSaved = {
      ...saved,
      serviceDate: toIsoDateString(saved?.serviceDate || dateParam),
    };
    setAllSchedules((prev) => [...prev, normalizedSaved]);
    setRows((prev) => {
      if (role === 'ADMIN' || role === 'LEADER') return [...prev, normalizedSaved];
      if (MINISTRIES.includes(role)) {
        if (normalizedSaved.ministryName === role || normalizedSaved.personName === nome) {
          return [...prev, normalizedSaved];
        }
      } else if (isDanceMinistryLeader) {
        if (normalizedSaved.ministryName === 'Dança' || normalizedSaved.personName === nome) {
          return [...prev, normalizedSaved];
        }
      } else if (role === 'MEMBER' && normalizedSaved.personName === nome) {
        return [...prev, normalizedSaved];
      }
      return prev;
    });
  }

  async function handleSaveParticipantToSchedule() {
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

    const allowedFunctions = PARTICIPANT_FUNCTIONS.filter(
      (f) => getMinistryGroup(f.ministryName).key === selectedDay.ministryGroupKey
    );
    const selectedFn = allowedFunctions.find((f) => f.roleTitle === selectedParticipantFunction);
    if (!selectedFn) {
      setMembersErr('Selecione uma função válida.');
      return;
    }

    const dateParam = toIsoDateString(selectedDay.serviceDate);
    const existsInDay = allSchedules.some(
      (s) =>
        toIsoDateString(s.serviceDate) === dateParam &&
        normalizeSchedulePersonKey(s.personName) === normalizeSchedulePersonKey(personName) &&
        String(s.roleTitle || '').toLowerCase() === String(selectedFn.roleTitle || '').toLowerCase() &&
        normalizeMinistryKey(s.ministryName) === normalizeMinistryKey(selectedFn.ministryName)
    );
    if (existsInDay) {
      setMembersErr('Este participante já está escalado nesta função para este dia.');
      return;
    }

    const otherAssignmentsSameDay = allSchedules.filter((s) => {
      if (toIsoDateString(s.serviceDate) !== dateParam) return false;
      if (normalizeSchedulePersonKey(s.personName) !== normalizeSchedulePersonKey(personName)) return false;
      const sameSlot =
        normalizeMinistryKey(s.ministryName) === normalizeMinistryKey(selectedFn.ministryName) &&
        String(s.roleTitle || '').toLowerCase() === String(selectedFn.roleTitle || '').toLowerCase();
      return !sameSlot;
    });

    if (otherAssignmentsSameDay.length > 0) {
      overlapSavePayloadRef.current = {
        personName,
        roleTitle: selectedFn.roleTitle,
        ministryName: selectedFn.ministryName,
        serviceName: selectedDay.serviceName || getCultName(selectedDay.serviceDate),
        dateParam,
      };
      window.alert(
        'Atenção: esta pessoa já está escalada em outro ministério neste mesmo dia. Confira o aviso na janela seguinte antes de confirmar.'
      );
      setParticipantOverlapModal({
        personName,
        conflicts: otherAssignmentsSameDay.map((c) => ({
          ministryName: c.ministryName,
          roleTitle: c.roleTitle,
        })),
      });
      return;
    }

    try {
      setParticipantSaving(true);
      setMembersErr('');
      await runParticipantPost({
        personName,
        roleTitle: selectedFn.roleTitle,
        ministryName: selectedFn.ministryName,
        serviceName: selectedDay.serviceName || getCultName(selectedDay.serviceDate),
        dateParam,
      });
      closeParticipantsModal();
    } catch (e) {
      setMembersErr(e.message || 'Não foi possível inserir o participante.');
    } finally {
      setParticipantSaving(false);
    }
  }

  function cancelParticipantOverlapSave() {
    setParticipantOverlapModal(null);
    overlapSavePayloadRef.current = null;
  }

  async function confirmParticipantOverlapSave() {
    const payload = overlapSavePayloadRef.current;
    if (!payload || !token) {
      cancelParticipantOverlapSave();
      return;
    }
    try {
      setParticipantSaving(true);
      setMembersErr('');
      await runParticipantPost(payload);
      setParticipantOverlapModal(null);
      overlapSavePayloadRef.current = null;
      closeParticipantsModal();
    } catch (e) {
      setMembersErr(e.message || 'Não foi possível inserir o participante.');
    } finally {
      setParticipantSaving(false);
    }
  }

  async function handleAddSupportMaterial(e) {
    e.preventDefault();
    if (!selectedDay || !token) return;
    if (!canWriteSongs && !canWriteParticipants) {
      setSupportErr('Sem permissão para adicionar material de apoio.');
      return;
    }
    const payload = {
      topic: String(supportDraft.topic || '').trim(),
      title: String(supportDraft.title || '').trim(),
      fileUrl: String(supportDraft.fileUrl || '').trim(),
      notes: String(supportDraft.notes || '').trim(),
    };
    if (!payload.title) {
      setSupportErr('Informe o título do material.');
      return;
    }
    try {
      setSupportErr('');
      setSupportSaving(true);
      const dateParam = toIsoDateString(selectedDay.serviceDate);
      await apiPost(
        `/api/schedule/resources?date=${encodeURIComponent(dateParam)}&group=${encodeURIComponent(selectedDay.ministryGroupKey)}`,
        payload,
        token
      );
      setSupportDraft({ topic: payload.topic, title: '', fileUrl: '', notes: '' });
      await refreshSupportMaterials(selectedDay.serviceDate, selectedDay.ministryGroupKey);
    } catch (e) {
      setSupportErr(e.message || 'Não foi possível salvar o material.');
    } finally {
      setSupportSaving(false);
    }
  }

  async function handleSaveDetailsNotes() {
    if (!selectedDay || !token) return;
    try {
      setDetailsSaving(true);
      setDetailsNotice('');
      const dateParam = toIsoDateString(selectedDay.serviceDate);
      await apiPut(
        `/api/schedule/notes?date=${encodeURIComponent(dateParam)}&group=${encodeURIComponent(selectedDay.ministryGroupKey)}`,
        { notes: detailsNotes },
        token
      );
      setAllSchedules((prev) => prev.map((s) => {
        const sameGroup = s.serviceDate === selectedDay.serviceDate
          && getMinistryGroup(s.ministryName).key === selectedDay.ministryGroupKey;
        return sameGroup ? { ...s, notes: detailsNotes } : s;
      }));
      setRows((prev) => prev.map((s) => {
        const sameGroup = s.serviceDate === selectedDay.serviceDate
          && getMinistryGroup(s.ministryName).key === selectedDay.ministryGroupKey;
        return sameGroup ? { ...s, notes: detailsNotes } : s;
      }));
      setDetailsNotice('Alterações salvas.');
      setTimeout(() => setDetailsNotice(''), 2500);
    } catch (e) {
      setDetailsNotice(e.message || 'Falha ao salvar alterações.');
    } finally {
      setDetailsSaving(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <ScheduleShell toneClass="schedule-tone-neutral">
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
      <ScheduleShell toneClass="schedule-tone-neutral">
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
    const daySchedules = allSchedules.filter((s) => (
      s.serviceDate === selectedDay.serviceDate
      && getMinistryGroup(s.ministryName).key === selectedDay.ministryGroupKey
    ));
    const allowedParticipantFunctions = PARTICIPANT_FUNCTIONS.filter(
      (f) => getMinistryGroup(f.ministryName).key === selectedDay.ministryGroupKey
    );
    const event = getEventByDate(selectedDay.serviceDate);
    const cultName = selectedDay.serviceName || getCultName(selectedDay.serviceDate);

    return (
      <ScheduleShell toneClass={shellToneClass}>
        <div className="page schedule-page-container schedule-page-bg">
          <button className="btn sm mb-1" style={{ borderRadius: '12px' }} onClick={() => setSelectedDay(null)}>← Voltar para escalas</button>
          <div className="schedule-detail-header">
            <h1>{cultName}</h1>
            <p className="page-lead" style={{ fontSize: '1.2rem', fontWeight: '600', color: 'var(--blue)' }}>
              {(parseLocalDate(selectedDay.serviceDate) || new Date(selectedDay.serviceDate)).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </p>
            <p className="page-lead" style={{ marginTop: '-0.5rem', fontWeight: '700' }}>
              Escala: {selectedDay.ministryGroupLabel}
            </p>
          </div>

          <div className="tab-container">
            <div className="tabs">
              {visibleTabs.includes('details') && (
                <button className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Detalhes</button>
              )}
              {visibleTabs.includes('songs') && (
                <button className={`tab-btn ${activeTab === 'songs' ? 'active' : ''}`} onClick={() => setActiveTab('songs')}>Músicas</button>
              )}
              {visibleTabs.includes('materials') && (
                <button className={`tab-btn ${activeTab === 'materials' ? 'active' : ''}`} onClick={() => setActiveTab('materials')}>Material de Apoio</button>
              )}
              {visibleTabs.includes('participants') && (
                <button className={`tab-btn ${activeTab === 'participants' ? 'active' : ''}`} onClick={() => setActiveTab('participants')}>Participantes</button>
              )}
              {visibleTabs.includes('chat') && (
                <button className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
                  {selectedDay.ministryGroupKey === 'diaconato' ? 'Informações adicionais' : 'Chat'}
                </button>
              )}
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
                  <div className="songs-form" style={{ marginTop: '1rem' }}>
                    <div className="songs-form-row">
                      <label>Observações</label>
                      <input
                        value={detailsNotes}
                        onChange={(e) => setDetailsNotes(e.target.value)}
                        placeholder="Ex: orientações gerais, ordem de apoio, observações do culto..."
                      />
                    </div>
                    <div className="songs-form-actions">
                      <button
                        className="btn sm song-save-btn save-main-btn"
                        type="button"
                        disabled={detailsSaving}
                        onClick={() => void handleSaveDetailsNotes()}
                      >
                        {detailsSaving ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </div>
                    {detailsNotice && (
                      <p className="muted" style={{ color: detailsNotice.includes('Falha') ? 'var(--danger)' : 'var(--blue-dark)', fontWeight: 700 }}>
                        {detailsNotice}
                      </p>
                    )}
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

                            {canWriteSongs && (
                              <div className="song-card-right song-card-right-bottom">
                                <div className="song-card-actions">
                                  <button
                                    className="song-card-action-btn edit"
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openSongModal(s);
                                    }}
                                  >
                                    Editar
                                  </button>
                                  <button
                                    className="song-card-action-btn danger"
                                    type="button"
                                    disabled={songDeletingId === s.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleRemoveSong(s);
                                    }}
                                  >
                                    {songDeletingId === s.id ? 'Removendo...' : 'Remover'}
                                  </button>
                                </div>
                              </div>
                            )}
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
                        <div className="songs-picker-filters">
                          <select
                            value={songFilterArtist}
                            onChange={(e) => setSongFilterArtist(e.target.value)}
                          >
                            <option value="all">Todos os artistas</option>
                            {songArtists.map((artist) => (
                              <option key={artist} value={artist}>{artist}</option>
                            ))}
                          </select>
                          <select
                            value={songSort}
                            onChange={(e) => setSongSort(e.target.value)}
                          >
                            <option value="title-asc">Titulo (A-Z)</option>
                            <option value="title-desc">Titulo (Z-A)</option>
                            <option value="artist-asc">Artista (A-Z)</option>
                            <option value="artist-desc">Artista (Z-A)</option>
                          </select>
                        </div>
                        <div className="songs-picker-list">
                          {filteredSongTemplates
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
                                  <div className="songs-picker-meta">
                                    <span className="songs-picker-chip">
                                      BPM: {s.bpm ?? '—'}
                                    </span>
                                    <span className="songs-picker-chip">
                                      Tom: {s.songKey || '—'}
                                    </span>
                                    {s.youtubeUrl && <span className="songs-picker-chip">YouTube</span>}
                                    {s.chordUrl && <span className="songs-picker-chip">Cifra</span>}
                                  </div>
                                </button>
                              );
                            })}
                          {filteredSongTemplates.length === 0 && (
                            <p className="muted">Nenhuma música encontrada com esses filtros.</p>
                          )}
                        </div>
                        <div className="songs-picker-actions">
                          <button
                            className="btn sm"
                            type="button"
                            onClick={() => setInternetSearchOpen((v) => !v)}
                          >
                            🌐 Pesquisar na internet
                          </button>
                          <button className="btn sm song-save-btn" type="button" onClick={() => { closeSongPicker(); openSongModal(null, 'manual'); }}>
                            Adicionar
                          </button>
                        </div>
                        {internetSearchOpen && (
                          <div className="songs-web-search-box">
                            <label className="songs-web-search-label">Cole o link da música</label>
                            <div className="songs-web-search-row">
                              <input
                                value={internetSongUrl}
                                onChange={(e) => setInternetSongUrl(e.target.value)}
                                placeholder="https://youtube.com/... ou link da cifra"
                              />
                              <button
                                className="btn sm song-save-btn"
                                type="button"
                                disabled={internetSongLoading}
                                onClick={() => void handleSongInternetSearch()}
                              >
                                {internetSongLoading ? 'Buscando...' : 'Buscar'}
                              </button>
                            </div>
                            {internetSongErr && <p className="form-error" style={{ marginTop: '0.5rem' }}>{internetSongErr}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {songModalOpen && (
                  <div className="songs-modal-overlay" onClick={closeSongModal}>
                    <div className="songs-modal" onClick={(e) => e.stopPropagation()}>
                      <div className="songs-modal-head">
                        <div className="songs-modal-title">
                          {editingSongId ? 'Editar música' : 'Adicionar música'}
                        </div>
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
                          <button className="btn sm song-save-btn" type="submit">
                            {editingSongId ? 'Salvar alterações' : 'Salvar música'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'materials' && (
              <div className="tab-pane">
                <h2>Material de apoio</h2>
                {supportLoading && <p className="muted">Carregando materiais...</p>}
                {supportErr && <p className="form-error">{supportErr}</p>}

                {supportMaterials.length > 0 && (
                  <div className="songs-list">
                    {supportMaterials.map((m) => (
                      <div key={m.id} className="song-card">
                        <div className="song-title">{m.title}</div>
                        {m.topic && <div className="song-version">Tema: {m.topic}</div>}
                        {m.notes && <p className="muted" style={{ marginTop: '0.6rem' }}>{m.notes}</p>}
                        {m.fileUrl && (
                          <div className="song-links" style={{ marginTop: '0.75rem' }}>
                            <a className="song-link" href={m.fileUrl} target="_blank" rel="noopener noreferrer">
                              Abrir / baixar material
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!supportLoading && supportMaterials.length === 0 && (
                  <p className="muted">Nenhum material de apoio cadastrado para este culto.</p>
                )}

                {(canWriteSongs || canWriteParticipants) && (
                  <form className="songs-form" onSubmit={handleAddSupportMaterial} style={{ marginTop: '1rem' }}>
                    <div className="songs-form-row">
                      <label>Sobre o que será pregado</label>
                      <input
                        value={supportDraft.topic}
                        onChange={(e) => setSupportDraft((v) => ({ ...v, topic: e.target.value }))}
                        placeholder="Tema da aula / ministração infantil"
                      />
                    </div>
                    <div className="songs-form-row">
                      <label>Título do material</label>
                      <input
                        value={supportDraft.title}
                        onChange={(e) => setSupportDraft((v) => ({ ...v, title: e.target.value }))}
                        placeholder="Ex: Atividade para imprimir"
                        required
                      />
                    </div>
                    <div className="songs-form-row">
                      <label>Link da imagem/arquivo</label>
                      <input
                        value={supportDraft.fileUrl}
                        onChange={(e) => setSupportDraft((v) => ({ ...v, fileUrl: e.target.value }))}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="songs-form-row">
                      <label>Observações</label>
                      <input
                        value={supportDraft.notes}
                        onChange={(e) => setSupportDraft((v) => ({ ...v, notes: e.target.value }))}
                        placeholder="Instruções para impressão ou uso em sala"
                      />
                    </div>
                    <div className="songs-form-actions">
                      <button className="btn sm song-save-btn" type="submit" disabled={supportSaving}>
                        {supportSaving ? 'Salvando...' : 'Salvar material'}
                      </button>
                    </div>
                  </form>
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
                <div className="tab-pane-actions participants-tab-actions">
                  {!canWriteParticipants && (
                    <p className="muted">
                      Somente Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.
                    </p>
                  )}
                  {canWriteParticipants ? (
                    <button
                      type="button"
                      className="btn primary schedule-participants-save-btn"
                      onClick={openParticipantsModal}
                    >
                      Salvar na escala
                    </button>
                  ) : null}
                  <button
                    className={`participants-fab ${!canWriteParticipants ? 'disabled' : ''}`}
                    type="button"
                    onClick={openParticipantsModal}
                    aria-label="Adicionar participante"
                    disabled={!canWriteParticipants}
                    title={!canWriteParticipants ? 'Somente Líder Mídia, Líder Louvor e Secretaria podem inserir participantes.' : 'Abrir formulário para salvar na escala'}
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
                        {allowedParticipantFunctions.map((f) => (
                          <option key={`${f.ministryName}-${f.roleTitle}`} value={f.roleTitle}>
                            {f.emoji} {f.ministryName} - {f.roleTitle}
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
                        onClick={handleSaveParticipantToSchedule}
                      >
                        {participantSaving ? 'Salvando…' : 'Salvar na escala'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {participantOverlapModal ? (
              <div
                className="schedule-overlap-modal-overlay"
                role="presentation"
                onClick={cancelParticipantOverlapSave}
              >
                <div
                  className="schedule-overlap-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="schedule-overlap-title"
                  onClick={(e) => e.stopPropagation()}
                >
                  <h3 id="schedule-overlap-title">Escala em dois lugares?</h3>
                  <p>
                    <strong>{participantOverlapModal.personName}</strong> já está escalada(o) neste dia em outro
                    ministério. Tem certeza de que deseja escalar esta pessoa em <strong>dois</strong> lugares no mesmo
                    culto?
                  </p>
                  <ul className="schedule-overlap-list">
                    {participantOverlapModal.conflicts.map((c, idx) => (
                      <li key={`${c.ministryName}-${c.roleTitle}-${idx}`}>
                        {c.ministryName || '—'} — {c.roleTitle || 'Função'}
                      </li>
                    ))}
                  </ul>
                  <div className="schedule-overlap-actions">
                    <button type="button" className="btn sm" onClick={cancelParticipantOverlapSave}>
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="btn primary sm"
                      disabled={participantSaving}
                      onClick={() => void confirmParticipantOverlapSave()}
                    >
                      {participantSaving ? 'Salvando…' : 'Sim, escalar mesmo assim'}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            </div>
          </div>
        </div>
      </ScheduleShell>
    );
  }

  return (
    <ScheduleShell toneClass={shellToneClass}>
      <div className="page schedule-page-container centered-layout schedule-page-bg">
        <div className="schedule-content-wrapper">
          <h1>Minhas Escalas</h1>
          <p className="page-lead">Confira suas escalas e confirme sua participação.</p>

          <div className="schedule-stage">
            {loading && <p>Carregando escalas…</p>}
            {err && <p className="form-error">{err}</p>}

            {!loading && groupedRows.length === 0 && (
              <div className="notice-info" style={{ padding: '2rem' }}>
                <p>Você não possui escalas de trabalho atribuídas no momento.</p>
              </div>
            )}

            <div className={`schedule-horizontal-scroll ${groupedRows.length <= 3 ? 'justify-center' : ''}`}>
              {groupedRows.map((group) => {
                const cultName = group.serviceName || getCultName(group.serviceDate);
                const dateObj = parseLocalDate(group.serviceDate) || new Date(group.serviceDate);
                const formattedDate = dateObj.toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                });
                const myItems = group.items.filter((item) => item.personName === nome);
                const isWorshipGroup = group.ministryGroupKey === 'worship-media-dance';
                const isMine = myItems.length > 0;
                const assignedMembers = Array.from(new Map(
                  group.items.map((item) => {
                    const match = membersDirectory.find(
                      (member) => String(member.nome || '').toLowerCase() === String(item.personName || '').toLowerCase()
                    );
                    return [String(item.personName || '').toLowerCase(), {
                      name: item.personName,
                      photoUrl: match?.photoUrl || '',
                      roleTitle: item.roleTitle || '',
                    }];
                  })
                ).values());
                const maxPreviewAvatars = 6;
                const previewMembers = assignedMembers.slice(0, maxPreviewAvatars);
                const extraMembers = assignedMembers.slice(maxPreviewAvatars);
                const extraMembersTitle = extraMembers.map((m) => m.name).filter(Boolean).join(', ');
                const songCount = Number(songCountsByDate[group.serviceDate]) || 0;
                const confirmedKeys = new Set();
                const declinedKeys = new Set();
                group.items.forEach((item) => {
                  const key = normalizeSchedulePersonKey(item.personName);
                  if (!key) return;
                  if (item.confirmed) confirmedKeys.add(key);
                  if (item.declined) declinedKeys.add(key);
                });
                const confirmedCount = confirmedKeys.size;
                const declinedCount = declinedKeys.size;
                const pendingMine = myItems.filter((item) => !item.confirmed && !item.declined);
                const hasDeclinedMine = myItems.some((item) => item.declined);
                const hasConfirmedMine = myItems.length > 0 && myItems.every((item) => item.confirmed);
                const statusText = hasConfirmedMine
                  ? '✓ Confirmado'
                  : hasDeclinedMine
                    ? '✗ Não participará'
                    : '⌛ Pendente';
                const statusClass = hasConfirmedMine
                  ? 'status-confirmed'
                  : hasDeclinedMine
                    ? 'status-declined'
                    : 'status-pending';

                return (
                  <div
                    key={group.key}
                    className={`schedule-card-horizontal schedule-group-${group.ministryGroupKey} ${isMine ? 'is-mine' : ''}`}
                    onClick={() => setSelectedDay(group)}
                  >
                    <div className="schedule-card-header">
                      <span className="schedule-date">{formattedDate}</span>
                      <span className="schedule-ministry-tag">{group.ministryGroupLabel}</span>
                    </div>

                    <h3 className="schedule-cult-name">{cultName}</h3>

                    <div className="schedule-info-row">
                      <strong>👥 Participantes:</strong>
                      <div className="schedule-assigned-avatars">
                        {previewMembers.map((member, idx) => (
                          member.photoUrl ? (
                            <img
                              key={member.name}
                              className="schedule-assigned-avatar-img"
                              src={member.photoUrl}
                              alt={member.name}
                              title={`${member.name}${member.roleTitle ? ` • ${member.roleTitle}` : ''}`}
                              style={{ zIndex: previewMembers.length - idx }}
                            />
                          ) : (
                            <span
                              key={member.name}
                              className="schedule-assigned-avatar-fallback"
                              title={`${member.name}${member.roleTitle ? ` • ${member.roleTitle}` : ''}`}
                              style={{ zIndex: previewMembers.length - idx }}
                            >
                              {getInitials(member.name)}
                            </span>
                          )
                        ))}
                        {extraMembers.length > 0 && (
                          <span
                            className="schedule-assigned-avatar-more"
                            title={extraMembersTitle || `${extraMembers.length} participantes`}
                            style={{ zIndex: 0 }}
                          >
                            +{extraMembers.length}
                          </span>
                        )}
                      </div>
                      {isMine && <span className="tag-local" style={{ fontSize: '0.6rem', marginLeft: '0.5rem', padding: '0.2rem 0.6rem', borderRadius: '8px' }}>VOCÊ</span>}
                    </div>

                    <div className="schedule-card-stats" aria-label="Resumo do dia">
                      {isWorshipGroup ? (
                        <>
                          <span className="schedule-stat" title="Músicas">
                            <span className="schedule-stat-icon" aria-hidden="true">🎵</span>
                            <span className="schedule-stat-value">{songCount}</span>
                          </span>
                          <span className="schedule-stat" title="Confirmados">
                            <span className="schedule-stat-icon" aria-hidden="true">✅</span>
                            <span className="schedule-stat-value">{confirmedCount}</span>
                          </span>
                          <span className="schedule-stat" title="Não vão comparecer">
                            <span className="schedule-stat-icon" aria-hidden="true">❌</span>
                            <span className="schedule-stat-value">{declinedCount}</span>
                          </span>
                        </>
                      ) : (
                        <span className="schedule-stat" title="Confirmados">
                          <span className="schedule-stat-icon" aria-hidden="true">✅</span>
                          <span className="schedule-stat-value">{confirmedCount}</span>
                        </span>
                      )}
                    </div>

                    {isMine && isWorshipGroup && (
                      <div className="schedule-status-badge">
                        <span className={statusClass}>{statusText}</span>
                      </div>
                    )}

                    {isMine && isWorshipGroup && pendingMine.length > 0 && (
                      <div className="schedule-footer" style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn primary sm"
                          style={{ flex: 1 }}
                          onClick={(e) => void handleConfirmGroup(e, group)}
                        >
                          Confirmar
                        </button>
                        <button
                          className="btn sm"
                          style={{ flex: 1, backgroundColor: '#f5f5f5', color: '#666' }}
                          onClick={(e) => void handleDeclineGroup(e, group)}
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

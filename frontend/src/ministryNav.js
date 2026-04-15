/** Códigos de área/ministério alinhados ao backend e ao AuthContext. */
export const MINISTRY_AREA_LINKS = [
  { code: 'MIN_MIDIA', label: 'Mídia', short: 'Míd.', emoji: '📽️', dockMod: 'midia' },
  { code: 'MIN_LOUVOR', label: 'Louvor', short: 'Louv.', emoji: '🎵', dockMod: 'louvor' },
  { code: 'MIN_DANCA', label: 'Dança', short: 'Dança', emoji: '💃', dockMod: 'danca' },
  { code: 'MIN_JUNIKIDS', label: 'Junikids', short: 'Kids', emoji: '🧸', dockMod: 'junikids' },
  { code: 'CDL_SECRETARIA', label: 'Secretaria', short: 'Secr.', emoji: '📋', dockMod: 'secretaria' },
];

/** Mesmos atalhos do hub do portal da secretaria — reutilizados na sidebar. */
export const SECRETARIA_PORTAL_LINKS = [
  { to: '/app/calendario', label: 'Calendário de eventos' },
  { to: '/app/escala', label: 'Escala (todos os ministérios)' },
  { to: '/app/acao-social', label: 'Ação social' },
  { to: '/app/celulas', label: 'Células' },
  { to: '/app/missoes', label: 'Missões' },
  { to: '/app/ajude-nos', label: 'Ajude-nos' },
];

/** Tons de fundo da página de escala (classe em `.schedule-full-bg`). */
export const AREA_CODE_TO_TONE = {
  MIN_MIDIA: 'schedule-tone-midia',
  MIN_LOUVOR: 'schedule-tone-louvor',
  MIN_DANCA: 'schedule-tone-danca',
  MIN_JUNIKIDS: 'schedule-tone-junikids',
  CDL_SECRETARIA: 'schedule-tone-secretaria',
};

/** Detalhe do culto: cor pela macro-área da escala. */
export const GROUP_KEY_TO_TONE = {
  'worship-media-dance': 'schedule-tone-worship',
  diaconato: 'schedule-tone-diaconato',
  pregacao: 'schedule-tone-pregacao',
  'kids-room': 'schedule-tone-kids',
  geral: 'schedule-tone-neutral',
};

export function escalaPathForArea(areaCode) {
  if (!areaCode) return '/app/escala';
  return `/app/escala?area=${encodeURIComponent(areaCode)}`;
}

export function toneClassFromAreaCode(code) {
  if (!code) return 'schedule-tone-neutral';
  return AREA_CODE_TO_TONE[code] || 'schedule-tone-neutral';
}

/** Rótulo amigável para código de área (sidebar, perfil). */
export function areaLabel(code) {
  if (!code) return '';
  const item = MINISTRY_AREA_LINKS.find((l) => l.code === code);
  return item ? item.label : code;
}

/** Valores válidos para `data-sidebar-area` no tema da sidebar. */
export const SIDEBAR_THEME_KEYS = {
  GUEST: 'guest',
  NEUTRAL: 'neutral',
  ADMIN_ALL: 'admin-all',
};

export const KNOWN_AREA_CODES = MINISTRY_AREA_LINKS.map((l) => l.code);

export function isAdminRole(role) {
  return role === 'ADMIN' || role === 'ROLE_ADMIN';
}

/**
 * Mantém só códigos conhecidos, sem duplicata, na ordem vinda do cadastro (backend).
 */
export function normalizeUserAreas(rawList) {
  const known = new Set(KNOWN_AREA_CODES);
  const seen = new Set();
  const out = [];
  for (const a of rawList || []) {
    const c = String(a || '').trim();
    if (!c || seen.has(c) || !known.has(c)) continue;
    seen.add(c);
    out.push(c);
  }
  return out;
}

/**
 * Admin: null ou qualquer código conhecido.
 * Demais: só códigos presentes em `areas`; se vazio ou inválido, usa o primeiro do cadastro.
 */
export function coerceActiveArea(areas, role, requested) {
  const list = normalizeUserAreas(areas);
  if (isAdminRole(role)) {
    if (requested == null || requested === '') return null;
    const r = String(requested).trim();
    return KNOWN_AREA_CODES.includes(r) ? r : null;
  }
  if (list.length === 0) return null;
  const req = requested == null || requested === '' ? null : String(requested).trim();
  if (req && list.includes(req)) return req;
  return list[0];
}

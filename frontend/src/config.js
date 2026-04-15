export const API_URL = process.env.REACT_APP_API_URL || '';
export const CHURCH_NAME = process.env.REACT_APP_CHURCH_NAME || 'Igreja do Evangelho Quadrangular';
/** E-mail da secretaria (ou coordenação de células) — contato alternativo. */
export const CELL_SCHEDULE_EMAIL =
  process.env.REACT_APP_CELL_SCHEDULE_EMAIL || 'secretaria@igreja.com';

/**
 * WhatsApp padrão (só dígitos, com DDI) para “Agendar célula em casa”, se nenhuma célula da API tiver líder com número.
 * Ex.: 5511999990000 — sobrescreva com REACT_APP_CELL_LEADER_WHATSAPP.
 */
export const CELL_LEADER_WHATSAPP =
  process.env.REACT_APP_CELL_LEADER_WHATSAPP || '5511987654321';
export const SLOGAN_PARTS = [
  'Jesus Salva',
  'Jesus Cura',
  'Jesus Batiza',
  'Breve voltará',
];
export const SLOGAN_COLORS = ['#D32F2F', '#FBC02D', '#1565C0', '#7B1FA2'];

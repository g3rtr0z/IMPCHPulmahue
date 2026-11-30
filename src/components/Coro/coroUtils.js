const DAYS_ES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export const DEFAULT_REHEARSAL_TIME = "17:30";

function toISODateString(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Retorna la fecha actual local en formato YYYY-MM-DD
 */
export function getTodayISO() {
  return toISODateString(new Date());
}

/**
 * Retorna el sábado de ensayo por defecto (si hoy es domingo de culto, retorna el sábado anterior;
 * si es lunes a sábado, retorna el sábado de esta semana).
 */
export function getDefaultRehearsalSaturdayISO() {
  const now = new Date();
  const day = now.getDay(); // 0 = Domingo, 6 = Sábado
  if (day === 0) {
    return toISODateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  }
  const diffToSaturday = 6 - day;
  return toISODateString(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToSaturday)
  );
}

/**
 * Retorna el próximo día sábado a partir de hoy (si hoy es sábado, retorna el sábado siguiente)
 */
export function getNextSaturdayISO() {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 6 ? 7 : (6 - day + 7) % 7;
  return toISODateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff));
}

/**
 * Calcula la fecha de ensayo días antes de la fecha del culto (por defecto el sábado previo al culto).
 */
export function getRehearsalDateBeforeCulto(cultoISO) {
  if (!cultoISO || !/^\d{4}-\d{2}-\d{2}$/.test(cultoISO)) {
    return getDefaultRehearsalSaturdayISO();
  }
  const [y, m, d] = cultoISO.split("-").map(Number);
  const cultoDate = new Date(y, m - 1, d);
  const day = cultoDate.getDay();
  // Buscamos el sábado estrictamente anterior a la fecha del culto (entre 1 y 7 días antes)
  const daysBackToSaturday = day === 6 ? 7 : (day - 6 + 7) % 7;
  const rehearsalDate = new Date(y, m - 1, d - daysBackToSaturday);
  return toISODateString(rehearsalDate);
}

/**
 * Dado un string YYYY-MM-DD, retorna el nombre del día de la semana en español
 */
export function getDayNameFromISO(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return DAYS_ES[dt.getDay()] || "";
}

/**
 * Convierte YYYY-MM-DD a DD/MM/YYYY
 */
export function formatISOToDisplay(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "—";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Ejemplo: "Sábado 28/11/2026"
 */
export function formatFullDateLabel(isoDate) {
  if (!isoDate) return "—";
  const dayName = getDayNameFromISO(isoDate);
  const dmy = formatISOToDisplay(isoDate);
  return dayName ? `${dayName} ${dmy}` : dmy;
}

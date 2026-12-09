// Күн мен уақытқа қатысты көмекші функциялар (жергілікті уақыт, 'YYYY-MM-DD' және 'HH:MM').
// Атаулар таңдалған тілге сай шығады.
import { getLang } from './i18n.js';

const NAMES = {
  kk: {
    weekdays: ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'],
    short: ['Жс', 'Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб'],
    months: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
    today: 'Бүгін', tomorrow: 'Ертең', yesterday: 'Кеше'
  },
  ru: {
    weekdays: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
    short: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    months: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    today: 'Сегодня', tomorrow: 'Завтра', yesterday: 'Вчера'
  }
};
const N = () => NAMES[getLang()] || NAMES.kk;

export const weekdayName = (d) => N().weekdays[d];
export const weekdayShort = (d) => N().short[d];
export const weekdayTitle = (d) => { const w = N().weekdays[d]; return w.charAt(0).toUpperCase() + w.slice(1); };

const pad = (n) => String(n).padStart(2, '0');

export function toISODate(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(iso, days) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISODate(parseISODate(s)) === s;
}

export function isValidTime(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function weekday(iso) {
  return parseISODate(iso).getDay();
}

export function nowTime() {
  const d = new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}

/** Күн мен уақыт қазіргі сәттен кейін бе */
export function isFuture(date, time) {
  const t = todayISO();
  if (date > t) return true;
  if (date < t) return false;
  return time > nowTime();
}

/** «12 желтоқсан, сейсенбі» / «12 декабря, вторник» */
export function formatDate(iso, withWeekday = true) {
  if (!isValidISODate(iso)) return '—';
  const d = parseISODate(iso);
  const base = d.getDate() + ' ' + N().months[d.getMonth()];
  return withWeekday ? base + ', ' + N().weekdays[d.getDay()] : base;
}

/** Салыстырмалы атау: бүгін / ертең / кеше / күн */
export function relativeDay(iso) {
  const t = todayISO();
  if (iso === t) return N().today;
  if (iso === addDays(t, 1)) return N().tomorrow;
  if (iso === addDays(t, -1)) return N().yesterday;
  return formatDate(iso);
}

/** Кесте үшін қысқа түр: бүгін/ертең/кеше немесе «12 желтоқсан» */
export function shortDay(iso) {
  const t = todayISO();
  if (iso === t || iso === addDays(t, 1) || iso === addDays(t, -1)) return relativeDay(iso);
  return formatDate(iso, false);
}

export function formatDateTime(iso, time) {
  return relativeDay(iso) + ' · ' + time;
}

/** Хабарлама уақыты: «Бүгін, 14:05» немесе «8 желтоқсан, 14:05» */
export function formatStamp(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  const time = pad(d.getHours()) + ':' + pad(d.getMinutes());
  const iso = toISODate(d);
  return iso === todayISO() ? N().today + ', ' + time : formatDate(iso, false) + ', ' + time;
}

/** Сағаттық уақыт аралықтары: '09:00'..'16:00' (соңғысы — end-1) */
export function hourSlots(start, end) {
  const out = [];
  const s = Number(start.slice(0, 2));
  const e = Number(end.slice(0, 2));
  for (let h = s; h < e; h++) out.push(pad(h) + ':00');
  return out;
}

/** Жұмыс күндерінің қысқа тізімі дүйсенбіден бастап: «Дс, Сс, Ср» */
export function daysText(days) {
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map(weekdayShort).join(', ');
}

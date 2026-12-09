// Тіл: қазақша (бастапқы мәтін) және орысша.
// t('Қазақша мәтін {n}', { n: 3 }) — орыс тілінде сөздіктен аударманы алады, табылмаса — бастапқы мәтін.
import { RU } from './locales/ru.js';

export const LANG_KEY = 'carelink-lang';
export const LANGS = { kk: 'Қазақша', ru: 'Русский' };
export const LANG_SHORT = { kk: 'ҚАЗ', ru: 'РУС' };

let lang = 'kk';
const listeners = new Set();
const missing = new Set();

function readStored() {
  try { return window.localStorage.getItem(LANG_KEY); } catch (e) { return null; }
}
function persist() {
  try { window.localStorage.setItem(LANG_KEY, lang); } catch (e) { /* сақтау мүмкін емес — жадта қалады */ }
}

/** URL-дегі ?lang=, сосын сақталған таңдау, әйтпесе қазақша */
export function initLang() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  const stored = readStored();
  lang = LANGS[fromUrl] ? fromUrl : (LANGS[stored] ? stored : 'kk');
  persist();
  document.documentElement.lang = lang;
}

export const getLang = () => lang;

export function setLang(next) {
  if (!LANGS[next] || next === lang) return;
  lang = next;
  persist();
  document.documentElement.lang = lang;
  listeners.forEach((fn) => fn(lang));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(source, vars) {
  let out = source;
  if (lang === 'ru') {
    if (Object.prototype.hasOwnProperty.call(RU, source)) out = RU[source];
    else if (source && !missing.has(source)) { missing.add(source); console.warn('[i18n] RU аудармасы жоқ:', source); }
  }
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
  return out;
}

/** Деректер мәні: үлгі деректерде аудармасы болса аударады, пайдаланушы жазған мәтінді өзгертпейді */
export const td = (value) => (value ? t(value) : value);

/** Орыс тіліндегі көпше түр: [1, 2–4, 5+] */
export function plural(n, forms) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export function ageText(n) {
  return lang === 'ru' ? n + ' ' + plural(n, ['год', 'года', 'лет']) : n + ' жаста';
}

export function experienceText(n) {
  return lang === 'ru' ? 'Опыт ' + n + ' ' + plural(n, ['год', 'года', 'лет']) : n + ' жыл тәжірибе';
}

export function yearsText(n) {
  return lang === 'ru' ? n + ' ' + plural(n, ['год', 'года', 'лет']) : n + ' жыл';
}

export function peopleText(n) {
  return lang === 'ru' ? n + ' ' + plural(n, ['человек', 'человека', 'человек']) : n + ' адам';
}

export function specialistsText(n) {
  return lang === 'ru' ? n + ' ' + plural(n, ['специалист', 'специалиста', 'специалистов']) : n + ' маман';
}

export function fieldsToFixText(n) {
  if (lang === 'ru') return n === 1 ? 'Исправьте одно поле.' : 'Исправьте поля: ' + n + '.';
  return n === 1 ? 'Бір өрісті түзету қажет.' : n + ' өрісті түзету қажет.';
}

export function missingKeys() {
  return Array.from(missing);
}

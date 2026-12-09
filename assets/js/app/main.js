// CARELINK демо қосымшасы — іске қосу, маршруттау, тіл және ортақ қаңқа.
import { injectIcons } from './icons.js';
import * as store from './store.js';
import { ROLES } from './config.js';
import { initLang, getLang, setLang, onLangChange, t, LANGS, LANG_SHORT } from './i18n.js';
import { html, icon, toast, confirmDialog, emptyState } from './ui.js';
import * as parent from './views/parent.js';
import * as specialist from './views/specialist.js';
import * as driver from './views/driver.js';
import * as admin from './views/admin.js';
import { installTransitionDelegate } from './views/shared.js';

const VIEWS = { parent, specialist, driver, admin };
const view = document.getElementById('view');
const roleNav = document.getElementById('role-nav');
const subNav = document.getElementById('sub-nav');
let current = { role: '', path: '' };

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/parent';
  const [path, qs = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { role: parts[0], rest: parts.slice(1), query: Object.fromEntries(new URLSearchParams(qs)), path };
}

/* ---------- Қаңқадағы тұрақты мәтіндер (app.html ішіндегі data-i18n) ---------- */
function translateShell() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (!el.dataset.i18nSource) el.dataset.i18nSource = el.textContent.trim();
    el.textContent = t(el.dataset.i18nSource);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    if (!el.dataset.i18nAriaSource) el.dataset.i18nAriaSource = el.getAttribute('aria-label');
    el.setAttribute('aria-label', t(el.dataset.i18nAriaSource));
  });
  // Жоба сайтына қайту сілтемесі таңдалған тілдегі бетке апарады
  document.querySelectorAll('[data-landing-link]').forEach((a) => {
    a.setAttribute('href', getLang() === 'ru' ? 'ru.html' : 'index.html');
  });
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    t('CARELINK интерактивті демо қосымшасы: ата-ана, маман, жүргізуші және әкімші рөлдері. Деректер ойдан құрастырылған және тек браузерде сақталады.'));
  renderLangSwitch();
}

function renderLangSwitch() {
  const box = document.getElementById('lang-switch');
  box.innerHTML = String(html`${Object.keys(LANGS).map((k) => html`<button type="button" class="lang-btn" data-lang="${k}" lang="${k}"
      aria-pressed="${String(k === getLang())}" aria-label="${LANGS[k]}">${LANG_SHORT[k]}</button>`)}`);
}

function renderRoleNav(role) {
  roleNav.innerHTML = String(html`<ul>${Object.entries(ROLES).map(([k, r]) => html`<li>
    <a href="#/${k}" class="role-link" ${k === role ? html`aria-current="page"` : ''}>${icon(r.icon)}<span>${t(r.label)}</span></a></li>`)}</ul>`);
}

function renderSubNav(role, sub) {
  const nav = VIEWS[role].NAV;
  subNav.setAttribute('aria-label', t('{role}: бөлімдер', { role: t(ROLES[role].label) }));
  subNav.innerHTML = String(html`<ul>${nav.map((n) => {
    const active = (sub || '') === n.path;
    const badge = n.badge ? n.badge() : 0;
    return html`<li><a href="#/${role}${n.path ? '/' + n.path : ''}" class="sub-link" ${active ? html`aria-current="page"` : ''}>
      ${icon(n.icon)}<span>${t(n.label)}</span>${badge ? html`<span class="badge" aria-label="${t('{n} жаңа', { n: badge })}">${badge}</span>` : ''}</a></li>`;
  })}</ul>`);
}

function notFound() {
  view.innerHTML = String(html`<div class="page-head"><h1 tabindex="-1" data-page-title>${t('Бет табылмады')}</h1></div>
    ${emptyState({ iconId: 'i-search', title: t('Мұндай бет немесе жазба жоқ'), text: t('Сілтеме ескірген болуы мүмкін немесе демо деректер қалпына келтірілген.'),
      action: html`<a class="btn btn-primary" href="#/${current.role || 'parent'}">${t('Басты бетке оралу')}</a>` })}`);
}

/* ---------- Тіл ауысқанда толтырылып жатқан форманы сақтау ---------- */
function snapshotForm() {
  const form = view.querySelector('form[data-dirty]');
  if (!form) return null;
  return Array.from(form.elements).filter((el) => el.name).map((el) => ({
    name: el.name, type: el.type, value: el.value, checked: el.checked
  }));
}

function restoreForm(snap) {
  const form = view.querySelector('form');
  if (!form || !snap) return;
  // DOM ретімен қалпына келтіреміз: тәуелді тізімдер (қызмет → маман → уақыт) дұрыс толады
  snap.forEach((s) => {
    const els = Array.from(form.elements).filter((el) => el.name === s.name);
    els.forEach((el) => {
      if (el.type === 'checkbox' || el.type === 'radio') {
        if (el.value === s.value) el.checked = s.checked;
      } else if (el.value !== s.value) {
        el.value = s.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });
  form.dataset.dirty = '1';
}

function render({ navigation }) {
  const { role, rest, query, path } = parseHash();
  if (!VIEWS[role]) { location.replace('#/parent'); return; }
  const prevRole = current.role;
  if (navigation && !(role === 'parent' && rest[0] === 'notifications')) parent.leaveNotifications();
  current = { role, path };
  document.body.dataset.role = role;
  renderRoleNav(role);
  renderSubNav(role, rest[0]);

  const scrollY = window.scrollY;
  const ok = VIEWS[role].render(view, rest, query);
  if (ok === false) notFound();

  const title = view.querySelector('[data-page-title]');
  document.title = (title ? title.textContent.trim() + ' — ' : '') + t('CARELINK демо');

  if (navigation) {
    window.scrollTo(0, 0);
    if (title) title.focus({ preventScroll: true });
    if (role === 'parent' && prevRole && prevRole !== 'parent' && store.unreadCount() > 0 && rest[0] !== 'notifications') {
      toast(t('Сізде {n} жаңа хабарлама бар.', { n: store.unreadCount() }), 'info');
    }
  } else {
    window.scrollTo(0, scrollY);
    const dlg = document.getElementById('app-dialog');
    if ((!document.activeElement || document.activeElement === document.body) && !dlg.open && title) {
      title.focus({ preventScroll: true });
    }
  }
}

function boot() {
  initLang();
  injectIcons();
  store.init();
  translateShell();

  const warning = store.takeLoadWarning();
  if (warning) toast(t(warning), 'info');
  if (!store.isPersistent()) {
    document.getElementById('storage-note').hidden = false;
  }

  store.subscribe((info) => {
    if (info.type === 'read') { renderSubNav(current.role, parseHash().rest[0]); return; }
    if (info.external) {
      const dirty = view.querySelector('form[data-dirty]');
      if (dirty) { toast(t('Демо деректер басқа қойындыда өзгерді. Форманы жібергеннен кейін жаңартылады.'), 'info'); return; }
    }
    render({ navigation: false });
  });

  window.addEventListener('hashchange', () => render({ navigation: true }));
  installTransitionDelegate(view, () => current.role);

  // Тіл ауыстыру: қаңқа мен көріністі қайта сызамыз, толтырылған форма мәндерін сақтаймыз
  document.getElementById('lang-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lang]');
    if (btn) setLang(btn.dataset.lang);
  });
  onLangChange(() => {
    const dlg = document.getElementById('app-dialog');
    if (dlg.open) dlg.close();
    const snap = snapshotForm();
    translateShell();
    render({ navigation: false });
    restoreForm(snap);
    document.querySelector('.lang-btn[aria-pressed="true"]')?.focus();
    toast(t('Интерфейс тілі: қазақша.'), 'info');
  });

  document.getElementById('reset-demo').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: t('Демо деректерді қалпына келтіру керек пе?'),
      text: t('Осы браузерде жасалған барлық сұрау, бала профилі және хабарлама өшіп, бастапқы ойдан құрастырылған үлгі қайта жүктеледі.'),
      confirmLabel: t('Иә, қалпына келтіру'), cancelLabel: t('Жоқ, қалдыру'), tone: 'danger'
    });
    if (!ok) return;
    store.reset();
    toast(t('Демо деректер бастапқы күйге қайтарылды.'), 'success');
    if (parseHash().rest.length > 1) location.hash = '#/' + current.role;
  });

  render({ navigation: false });
  view.querySelector('[data-page-title]')?.blur();
}

boot();

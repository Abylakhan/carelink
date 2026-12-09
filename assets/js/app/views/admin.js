// Әкімші рөлі: шолу, сұраулар (іздеу, сүзу, мәлімет, күй өзгерту), мамандар, тасымал.
import { SERVICES, STATUSES, TRANSITIONS, ACTIVE_STATUSES } from '../config.js';
import * as store from '../store.js';
import { avatar } from '../avatars.js';
import { relativeDay, formatDate, todayISO, shortDay, daysText } from '../dates.js';
import { t, td } from '../i18n.js';
import { html, icon, statusBadge, emptyState, pageHead, textField, selectField, readForm } from '../ui.js';
import { requestFacts, historyTimeline, routeSummary, privacyNote, adminStatusDialog, svcLabel, supportLabel } from './shared.js';

export const NAV = [
  { path: '', label: 'Шолу', icon: 'i-chart' },
  { path: 'requests', label: 'Сұраулар', icon: 'i-list' },
  { path: 'specialists', label: 'Мамандар', icon: 'i-users' },
  { path: 'transport', label: 'Тасымал', icon: 'i-car' }
];

const reqFilters = { q: '', type: '', status: '', when: '' };
const specFilters = { q: '', service: '' };

export function render(view, parts, query) {
  const [sub, id] = parts;
  switch (sub || '') {
    case '': return overview(view);
    case 'requests': return id ? detail(view, id) : requests(view, query);
    case 'specialists': return specialists(view);
    case 'transport': return transport(view);
    default: return false;
  }
}

const count = (fn) => store.getState().requests.filter(fn).length;

/* ---------------- Шолу ---------------- */
function overview(view) {
  const s = store.getState();
  const tiles = [
    [t('Барлық сұрау'), s.requests.length, 'i-list', '#/admin/requests?status='],
    [t('Жауап күтуде'), count((r) => r.status === 'pending'), 'i-clock', '#/admin/requests?status=pending'],
    [t('Белсенді'), count((r) => ACTIVE_STATUSES.includes(r.status) && r.status !== 'pending'), 'i-play', '#/admin/requests?status=active'],
    [t('Тасымал сұраулары'), count((r) => r.type === 'transport'), 'i-car', '#/admin/requests?type=transport']
  ];
  const statusRows = Object.keys(STATUSES).map((k) => [k, count((r) => r.status === k)]).filter(([, n]) => n > 0);
  const max = Math.max(1, ...statusRows.map(([, n]) => n));
  const pending = store.sortByDate(s.requests.filter((r) => r.status === 'pending')).slice(0, 5);

  view.innerHTML = String(html`
    ${pageHead({ title: t('Әкімші шолуы'), lead: t('Демо деректер бойынша жалпы көрініс. Сандар тек осы браузердегі үлгі жазбалардан есептеледі.') })}
    <div class="tiles">
      ${tiles.map(([l, n, ic, href]) => html`<a class="tile" href="${href}"><span class="tile-ic">${icon(ic)}</span><b>${n}</b><span>${l}</span></a>`)}
    </div>
    <div class="grid-2">
      <article class="panel">
        <h2 class="panel-title">${icon('i-chart')}${t('Күйлер бойынша')}</h2>
        <ul class="bars">
          ${statusRows.map(([k, n]) => html`<li>
            <a href="#/admin/requests?status=${k}" class="bar-row">
              ${statusBadge(k)}
              <span class="bar-track" aria-hidden="true"><span class="bar-fill bar-${STATUSES[k].tone}" style="width:${Math.round((n / max) * 100)}%"></span></span>
              <b class="bar-num">${n}</b>
            </a></li>`)}
        </ul>
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-clock')}${t('Жауап күтіп тұрған сұраулар')}</h2>
        ${pending.length ? html`<ul class="admin-mini">${pending.map((r) => html`<li>
            <a href="#/admin/requests/${r.id}"><span><b>${r.id}</b> · ${store.requestTitle(r)}</span><span class="muted small">${relativeDay(r.date)}, ${r.time} · ${store.assigneeName(r)}</span></a>
          </li>`)}</ul>`
        : emptyState({ iconId: 'i-check', title: t('Күтудегі сұрау жоқ') })}
      </article>
    </div>
    <div class="grid-2">
      <a class="panel link-panel" href="#/admin/specialists">${icon('i-users')}<span><b>${t('{n} демо маман', { n: s.specialists.length })}</b><small>${t('Кесте және жүктеме')}</small></span>${icon('i-chevron')}</a>
      <a class="panel link-panel" href="#/admin/transport">${icon('i-car')}<span><b>${t('{n} демо жүргізуші', { n: s.drivers.length })}</b><small>${t('Тасымал жұмыстары')}</small></span>${icon('i-chevron')}</a>
    </div>`);
}

/* ---------------- Сұраулар ---------------- */
function matchesFilters(r) {
  const q = reqFilters.q.trim().toLowerCase();
  const child = store.getChild(r.childId);
  // Іздеу екі тілде де жұмыс істейді: аударылған және бастапқы атаулар
  const hay = [r.id, store.requestTitle(r), child?.name, store.assigneeName(r), r.pickup, r.destination, td(r.pickup), td(r.destination),
    r.type === 'session' ? svcLabel(r.service) + ' ' + SERVICES[r.service].label : t('көлік') + ' көлік'].join(' ').toLowerCase();
  const today = todayISO();
  return (!q || hay.includes(q)) &&
    (!reqFilters.type || r.type === reqFilters.type) &&
    (!reqFilters.status || (reqFilters.status === 'active' ? ACTIVE_STATUSES.includes(r.status) && r.status !== 'pending' : r.status === reqFilters.status)) &&
    (!reqFilters.when || (reqFilters.when === 'upcoming' ? r.date >= today : r.date < today));
}

function requestsTable(list) {
  if (!list.length) {
    return emptyState({ iconId: 'i-search', title: t('Сүзгіге сай сұрау табылмады'), text: t('Іздеу сөзін немесе сүзгілерді өзгертіп көріңіз.'),
      action: html`<button type="button" class="btn btn-primary" data-clear>${t('Сүзгілерді тазалау')}</button>` });
  }
  return html`<div class="table-wrap"><table class="table">
    <caption class="sr-only">${t('Демо сұраулар тізімі')}</caption>
    <thead><tr><th scope="col">${t('Нөмір')}</th><th scope="col">${t('Сұрау, бала, орындаушы')}</th><th scope="col">${t('Күні')}</th><th scope="col">${t('Күйі')}</th><th scope="col"><span class="sr-only">${t('Әрекет')}</span></th></tr></thead>
    <tbody>${list.map((r) => html`<tr>
      <td data-label="${t('Нөмір')}"><b>${r.id}</b></td>
      <td data-label="${t('Сұрау')}"><span class="td-main">${store.requestTitle(r)}</span><span class="td-sub">${store.getChild(r.childId)?.name} · ${store.assigneeName(r)}</span></td>
      <td data-label="${t('Күні')}" class="td-nowrap">${shortDay(r.date)}, ${r.time}</td>
      <td data-label="${t('Күйі')}">${statusBadge(r.status)}</td>
      <td class="td-action"><a class="btn btn-ghost btn-sm" href="#/admin/requests/${r.id}" aria-label="${t('{id} сұрауын ашу', { id: r.id })}">${t('Ашу')}</a></td>
    </tr>`)}</tbody></table></div>`;
}

function requests(view, query) {
  // Шолудан келген сілтеме сүзгілерді алдын ала орнатады
  if (query.status !== undefined || query.type !== undefined) {
    Object.assign(reqFilters, { q: '', type: query.type || '', status: query.status || '', when: '' });
    history.replaceState(null, '', '#/admin/requests');
  }
  const list = () => store.sortByDate(store.getState().requests.filter(matchesFilters), true);
  view.innerHTML = String(html`
    ${pageHead({ title: t('Барлық сұраулар'), lead: t('Іздеңіз, сүзіңіз және сұрауды ашып, мәліметін тексеріңіз.') })}
    <form class="filters filters-4" data-filters role="search" aria-label="${t('Сұрауларды іздеу және сүзу')}">
      ${textField({ name: 'q', label: t('Іздеу'), type: 'search', value: reqFilters.q, attrs: 'placeholder="' + t('Нөмір, бала, маман…') + '" autocomplete="off"' })}
      ${selectField({ name: 'type', label: t('Түрі'), value: reqFilters.type, options: [['', t('Барлық түр')], ['session', t('Маман қызметі')], ['transport', t('Көлік')]] })}
      ${selectField({ name: 'status', label: t('Күйі'), value: reqFilters.status, options: [['', t('Барлық күй')], ['active', t('Белсенді (қабылданған)')], ...Object.entries(STATUSES).map(([k, v]) => [k, t(v.label)])] })}
      ${selectField({ name: 'when', label: t('Мерзімі'), value: reqFilters.when, options: [['', t('Кез келген күн')], ['upcoming', t('Алдағы')], ['past', t('Өткен')]] })}
    </form>
    <p class="result-count" role="status" data-count></p>
    <div data-results></div>`);

  const form = view.querySelector('[data-filters]');
  const results = view.querySelector('[data-results]');
  const countEl = view.querySelector('[data-count]');
  const update = () => {
    Object.assign(reqFilters, readForm(form));
    const l = list();
    countEl.textContent = t('Көрсетілді: {n} / {total}', { n: l.length, total: store.getState().requests.length });
    results.innerHTML = String(requestsTable(l));
  };
  update();
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  results.addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear]')) return;
    form.querySelectorAll('input, select').forEach((el) => { el.value = ''; });
    update();
    form.querySelector('input').focus();
  });
}

function detail(view, id) {
  const r = store.getRequest(id);
  if (!r) return false;
  const next = TRANSITIONS[r.type][r.status];
  view.innerHTML = String(html`
    ${pageHead({ title: r.id + ' · ' + store.requestTitle(r), lead: formatDate(r.date) + ', ' + r.time, back: '#/admin/requests' })}
    <div class="detail-status panel">${statusBadge(r.status)}
      <p>${next.length ? t('Рұқсат етілген келесі күйлер: {list}.', { list: next.map((s) => t(STATUSES[s].label)).join(', ') }) : t('Сұрау жабылған — оның күйін өзгерту мүмкін емес.')}</p>
      ${next.length ? html`<div class="detail-actions"><button type="button" class="btn btn-primary" data-change-status>${icon('i-edit')}${t('Күйді өзгерту')}</button></div>` : ''}
    </div>
    <div class="grid-2 detail-grid">
      <article class="panel">
        <h2 class="panel-title">${icon('i-info')}${t('Мәліметтер')}</h2>
        ${privacyNote('admin')}
        ${requestFacts(r, 'admin')}
        ${r.type === 'transport' ? routeSummary(r) : ''}
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-clock')}${t('Күй тарихы')}</h2>
        ${historyTimeline(r)}
      </article>
    </div>`);
  const btn = view.querySelector('[data-change-status]');
  if (btn) btn.addEventListener('click', () => adminStatusDialog(r.id));
}

/* ---------------- Мамандар ---------------- */
function specialistsTable() {
  const q = specFilters.q.trim().toLowerCase();
  const s = store.getState();
  const list = s.specialists.filter((sp) => (!specFilters.service || sp.services.includes(specFilters.service)) &&
    (!q || sp.name.toLowerCase().includes(q) || sp.area.toLowerCase().includes(q) || td(sp.area).toLowerCase().includes(q)));
  if (!list.length) {
    return emptyState({ iconId: 'i-users', title: t('Маман табылмады'), text: t('Іздеу сөзін немесе сүзгіні өзгертіңіз.'),
      action: html`<button type="button" class="btn btn-primary" data-clear>${t('Сүзгілерді тазалау')}</button>` });
  }
  return html`<div class="table-wrap"><table class="table">
    <caption class="sr-only">${t('Демо мамандар')}</caption>
    <thead><tr><th scope="col">${t('Маман')}</th><th scope="col">${t('Мамандығы')}</th><th scope="col">${t('Жұмыс уақыты')}</th><th scope="col">${t('Аймақ')}</th><th scope="col">${t('Күтуде')}</th><th scope="col">${t('Кестеде')}</th></tr></thead>
    <tbody>${list.map((sp) => {
      const mine = s.requests.filter((r) => r.type === 'session' && r.specialistId === sp.id);
      return html`<tr>
        <td data-label="${t('Маман')}"><span class="name-cell">${avatar(sp, 'sm')}<b>${sp.name}</b> <span class="demo-chip">${t('демо')}</span></span></td>
        <td data-label="${t('Мамандығы')}">${sp.services.map(svcLabel).join(', ')}</td>
        <td data-label="${t('Жұмыс уақыты')}">${daysText(sp.days)}, ${sp.hours[0]}–${sp.hours[1]}</td>
        <td data-label="${t('Аймақ')}">${td(sp.area)}</td>
        <td data-label="${t('Күтуде')}">${mine.filter((r) => r.status === 'pending').length}</td>
        <td data-label="${t('Кестеде')}">${mine.filter((r) => ['scheduled', 'in_progress'].includes(r.status)).length}</td>
      </tr>`;
    })}</tbody></table></div>`;
}

function specialists(view) {
  view.innerHTML = String(html`
    ${pageHead({ title: t('Мамандар'), lead: t('Демо мамандардың кестесі мен ағымдағы жүктемесі.') })}
    <form class="filters" data-filters role="search" aria-label="${t('Мамандарды іздеу')}">
      ${textField({ name: 'q', label: t('Іздеу'), type: 'search', value: specFilters.q, attrs: 'placeholder="' + t('Аты немесе аймақ') + '" autocomplete="off"' })}
      ${selectField({ name: 'service', label: t('Мамандығы'), value: specFilters.service, options: [['', t('Барлығы')], ...Object.keys(SERVICES).map((k) => [k, svcLabel(k)])] })}
    </form>
    <div data-results>${specialistsTable()}</div>`);
  const form = view.querySelector('[data-filters]');
  const results = view.querySelector('[data-results]');
  const update = () => { Object.assign(specFilters, readForm(form)); results.innerHTML = String(specialistsTable()); };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  results.addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear]')) return;
    form.querySelectorAll('input, select').forEach((el) => { el.value = ''; });
    update();
  });
}

/* ---------------- Тасымал ---------------- */
function transport(view) {
  const s = store.getState();
  const jobs = store.sortByDate(s.requests.filter((r) => r.type === 'transport' && ACTIVE_STATUSES.includes(r.status)));
  view.innerHTML = String(html`
    ${pageHead({ title: t('Тасымал жұмыстары'), lead: t('Белсенді көлік сұраулары және демо жүргізушілер.'),
      actions: html`<a class="btn btn-ghost" href="#/admin/requests?type=transport">${icon('i-list')}${t('Барлық көлік сұрауы')}</a>` })}
    <div class="driver-grid">
      ${s.drivers.map((d) => {
        const active = s.requests.filter((r) => r.driverId === d.id && ['accepted', 'on_the_way', 'picked_up'].includes(r.status)).length;
        return html`<article class="panel driver-card">
          ${avatar(d, 'lg')}
          <div><h2 class="child-name">${d.name} <span class="demo-chip">${t('демо')}</span></h2>
          <p class="muted">${td(d.vehicle)}</p>
          <div class="chips">${d.features.map((f) => html`<span class="chip">${supportLabel(f)}</span>`)}</div>
          <p class="small">${t('Белсенді сапар')}: <b>${active}</b></p></div>
        </article>`;
      })}
    </div>
    <h2 class="section-title">${t('Белсенді көлік сұраулары')}</h2>
    ${jobs.length ? requestsTable(jobs) : emptyState({ iconId: 'i-car', title: t('Белсенді көлік сұрауы жоқ') })}`);
}

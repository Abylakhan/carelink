// Ата-ана рөлі: тақта, бала профильдері, мамандар, сұраулар, хабарламалар.
import { SERVICES, FORMATS, CHILD_NEEDS, MOBILITY, SUPPORT_NEEDS, ACTIVE_STATUSES } from '../config.js';
import * as store from '../store.js';
import { avatar } from '../avatars.js';
import {
  todayISO, addDays, formatDate, formatDateTime, formatStamp, weekday, hourSlots, parseISODate,
  weekdayShort, weekdayTitle, daysText
} from '../dates.js';
import { t, td, ageText, experienceText, specialistsText } from '../i18n.js';
import {
  html, raw, icon, statusBadge, emptyState, toast, openDialog, pageHead, textField, selectField,
  textareaField, checkboxGroup, readForm, showErrors, bindLiveClear, setBusy, wait
} from '../ui.js';
import {
  requestCard, requestFacts, historyTimeline, routeSummary, actionButtons,
  svcLabel, fmtLabel, needLabel, mobilityLabel
} from './shared.js';

// Мәтіндер — қазақша бастапқы нұсқа; навигация оларды t() арқылы көрсетеді
export const NAV = [
  { path: '', label: 'Басты бет', icon: 'i-home' },
  { path: 'specialists', label: 'Мамандар', icon: 'i-search' },
  { path: 'requests', label: 'Сұраулар', icon: 'i-list' },
  { path: 'transport', label: 'Көлік сұрау', icon: 'i-car' },
  { path: 'children', label: 'Бала профилі', icon: 'i-user' },
  { path: 'notifications', label: 'Хабарламалар', icon: 'i-bell', badge: () => store.unreadCount() }
];

const specFilters = { service: '', day: '', format: '', q: '' };
let reqFilter = 'active';

export function render(view, parts, query) {
  const [sub, id] = parts;
  switch (sub || '') {
    case '': return dashboard(view);
    case 'specialists': return id ? specialistProfile(view, id) : specialists(view);
    case 'book': return bookForm(view, query);
    case 'transport': return transportForm(view, query);
    case 'requests': return id ? requestDetail(view, id) : requests(view);
    case 'children': return children(view);
    case 'notifications': return notifications(view);
    default: return false;
  }
}

const childOption = (c) => [c.id, c.name + ', ' + ageText(c.age)];

/* ------------------------------------------------------------------ */
/* Бала таңдау жолағы                                                   */
/* ------------------------------------------------------------------ */
function childSwitcher() {
  const s = store.getState();
  const c = store.getChild(s.selectedChildId);
  return html`<section class="child-bar" aria-label="${t('Таңдалған бала')}">
    <span class="avatar" aria-hidden="true">${c.name.charAt(0)}</span>
    <div class="child-bar-text">
      <p class="child-bar-name">${c.name}, ${ageText(c.age)} <span class="demo-chip">${t('демо профиль')}</span></p>
      <p class="child-bar-needs">${c.needs.map(needLabel).join(' · ') || t('Қажеттіліктер көрсетілмеген')}</p>
    </div>
    <div class="child-bar-actions">
      ${s.children.length > 1 ? html`<label class="sr-only" for="child-select">${t('Баланы таңдау')}</label>
        <select id="child-select" class="select-compact" data-child-select>
          ${s.children.map((ch) => html`<option value="${ch.id}" ${ch.id === c.id ? raw('selected') : ''}>${ch.name}</option>`)}
        </select>` : ''}
      <a class="btn btn-ghost btn-sm" href="#/parent/children">${icon('i-edit')}${t('Профильдер')}</a>
    </div>
  </section>`;
}

function bindChildSwitcher(view) {
  const sel = view.querySelector('[data-child-select]');
  if (sel) sel.addEventListener('change', () => {
    store.selectChild(sel.value);
    toast(t('{name} таңдалды.', { name: store.getChild(sel.value).name }), 'info');
  });
}

/* ------------------------------------------------------------------ */
/* Тақта                                                               */
/* ------------------------------------------------------------------ */
function upcomingCard(type) {
  const s = store.getState();
  const r = store.nextUpcoming(type, s.selectedChildId);
  const isSession = type === 'session';
  const heading = isSession ? t('Келесі қызмет') : t('Келесі көлік сапары');
  if (!r) {
    return html`<article class="panel next-card">
      <h2 class="panel-title">${icon(isSession ? 'i-calendar' : 'i-car')}${heading}</h2>
      ${emptyState({
        iconId: isSession ? 'i-calendar' : 'i-car',
        title: isSession ? t('Жоспарланған қызмет жоқ') : t('Көлік сұрауы жоқ'),
        text: isSession ? t('Маманды тауып, үйдегі сабаққа сұрау жіберіңіз.') : t('Сабаққа немесе орталыққа бару үшін көлік сұраңыз.'),
        action: isSession
          ? html`<a class="btn btn-primary" href="#/parent/specialists">${icon('i-search')}${t('Маман табу')}</a>`
          : html`<a class="btn btn-primary" href="#/parent/transport">${icon('i-car')}${t('Көлік сұрау')}</a>`
      })}
    </article>`;
  }
  return html`<article class="panel next-card">
    <h2 class="panel-title">${icon(isSession ? 'i-calendar' : 'i-car')}${heading}</h2>
    <div class="next-body">
      <p class="next-when">${formatDateTime(r.date, r.time)}</p>
      <p class="next-what">${store.requestTitle(r)}</p>
      <p class="next-sub ${isSession ? 'with-avatar' : ''}">${isSession ? avatar(store.getSpecialist(r.specialistId), 'sm') : ''}<span>${isSession ? fmtLabel(r.format) + ' · ' + store.assigneeName(r) : td(r.pickup) + ' → ' + td(r.destination)}</span></p>
      <div class="next-status">${statusBadge(r.status)}</div>
    </div>
    <a class="btn btn-ghost" href="#/parent/requests/${r.id}">${t('Толығырақ')}${icon('i-arrow')}</a>
  </article>`;
}

function dashboard(view) {
  const s = store.getState();
  const mine = s.requests.filter((r) => r.childId === s.selectedChildId);
  const active = mine.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;
  const pending = mine.filter((r) => r.status === 'pending').length;
  const recent = s.notifications.slice(0, 3);

  view.innerHTML = String(html`
    ${pageHead({ title: t('Ата-ана кабинеті'), lead: t('Балаңызға қажетті қызметтер мен көлік сапарлары бір жерде.') })}
    ${childSwitcher()}
    <div class="quick">
      <a class="quick-btn" href="#/parent/specialists"><span class="quick-ic ic-teal">${icon('i-search')}</span><span><b>${t('Маман табу')}</b><small>${t('Қызмет түрі мен күні бойынша')}</small></span>${icon('i-chevron', 'quick-arrow')}</a>
      <a class="quick-btn" href="#/parent/book"><span class="quick-ic ic-lilac">${icon('i-home')}</span><span><b>${t('Үйге маман шақыру')}</b><small>${t('Сабақ немесе оңалту сеансы')}</small></span>${icon('i-chevron', 'quick-arrow')}</a>
      <a class="quick-btn" href="#/parent/transport"><span class="quick-ic ic-peach">${icon('i-car')}</span><span><b>${t('Көлік сұрау')}</b><small>${t('Қолжетімді көлік')}</small></span>${icon('i-chevron', 'quick-arrow')}</a>
    </div>
    <div class="grid-2">
      ${upcomingCard('session')}
      ${upcomingCard('transport')}
    </div>
    <div class="grid-2">
      <article class="panel">
        <h2 class="panel-title">${icon('i-list')}${t('Сұраулар қысқаша')}</h2>
        <div class="mini-stats">
          <a href="#/parent/requests" class="mini-stat"><b>${active}</b><span>${t('Белсенді')}</span></a>
          <a href="#/parent/requests" class="mini-stat"><b>${pending}</b><span>${t('Жауап күтуде')}</span></a>
          <a href="#/parent/requests" class="mini-stat"><b>${mine.length}</b><span>${t('Барлығы')}</span></a>
        </div>
        <p class="muted small">${t('Таңдалған бала бойынша: {name}', { name: store.getChild(s.selectedChildId).name })}</p>
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-bell')}${t('Соңғы хабарламалар')}</h2>
        ${recent.length ? html`<ul class="notif-mini">${recent.map((n) => html`<li class="${n.read ? '' : 'is-unread'}">
            <a href="#/parent/requests/${n.requestId}">${n.read ? '' : html`<span class="unread-dot"><span class="sr-only">${t('Жаңа')}: </span></span>`}${store.notificationText(n)}</a>
            <span class="muted small">${formatStamp(n.at)}</span></li>`)}</ul>
          <a class="link-more" href="#/parent/notifications">${t('Барлық хабарламалар')}${icon('i-arrow')}</a>`
        : emptyState({ iconId: 'i-bell', title: t('Хабарлама жоқ'), text: t('Сұрау күйі өзгергенде, хабарлама осында пайда болады.') })}
      </article>
    </div>`);
  bindChildSwitcher(view);
}

/* ------------------------------------------------------------------ */
/* Мамандар тізімі                                                     */
/* ------------------------------------------------------------------ */
function filteredSpecialists() {
  const q = specFilters.q.trim().toLowerCase();
  return store.getState().specialists.filter((sp) =>
    (!specFilters.service || sp.services.includes(specFilters.service)) &&
    (!specFilters.format || sp.formats.includes(specFilters.format)) &&
    (specFilters.day === '' || sp.days.includes(Number(specFilters.day))) &&
    (!q || sp.name.toLowerCase().includes(q) ||
      sp.services.some((x) => svcLabel(x).toLowerCase().includes(q) || SERVICES[x].label.toLowerCase().includes(q))));
}

function specialistCard(sp) {
  return html`<article class="spec-card">
    <div class="spec-top">
      ${avatar(sp, 'lg')}
      <div>
        <h3><a href="#/parent/specialists/${sp.id}">${sp.name}</a></h3>
        <p class="spec-role">${sp.services.map(svcLabel).join(' · ')}</p>
      </div>
    </div>
    <ul class="spec-facts">
      <li>${icon('i-shield')}${experienceText(sp.experience)}</li>
      <li>${icon('i-calendar')}${daysText(sp.days)} · ${sp.hours[0]}–${sp.hours[1]}</li>
      <li>${icon('i-pin')}${td(sp.area)}</li>
    </ul>
    <div class="chips">${sp.formats.map((f) => html`<span class="chip">${fmtLabel(f)}</span>`)}</div>
    <div class="spec-actions">
      <a class="btn btn-ghost btn-sm" href="#/parent/specialists/${sp.id}">${t('Профильді ашу')}</a>
      <a class="btn btn-primary btn-sm" href="#/parent/book?specialist=${sp.id}">${t('Сұрау жіберу')}</a>
    </div>
  </article>`;
}

function specialistResults() {
  const list = filteredSpecialists();
  return html`<p class="result-count" role="status">${list.length ? t('Табылды: {count}', { count: specialistsText(list.length) }) : ''}</p>
    ${list.length ? html`<div class="spec-grid">${list.map(specialistCard)}</div>`
      : emptyState({ iconId: 'i-search', title: t('Сүзгіге сай маман табылмады'),
        text: t('Сүзгілерді өзгертіп немесе тазалап көріңіз.'),
        action: html`<button type="button" class="btn btn-primary" data-clear-filters>${t('Сүзгілерді тазалау')}</button>` })}`;
}

function specialists(view) {
  view.innerHTML = String(html`
    ${pageHead({ title: t('Мамандар'), lead: t('Демо каталог: барлық маман профилі ойдан құрастырылған.') })}
    <form class="filters" data-filters role="search" aria-label="${t('Мамандарды сүзу')}">
      ${textField({ name: 'q', label: t('Іздеу'), value: specFilters.q, type: 'search', attrs: 'placeholder="' + t('Аты немесе мамандығы') + '" autocomplete="off"' })}
      ${selectField({ name: 'service', label: t('Қызмет түрі'), value: specFilters.service,
        options: [['', t('Барлық қызмет')], ...Object.keys(SERVICES).map((k) => [k, svcLabel(k)])] })}
      ${selectField({ name: 'day', label: t('Жұмыс күні'), value: specFilters.day,
        options: [['', t('Кез келген күн')], ...[1, 2, 3, 4, 5, 6, 0].map((d) => [String(d), weekdayTitle(d)])] })}
      ${selectField({ name: 'format', label: t('Формат'), value: specFilters.format,
        options: [['', t('Кез келген формат')], ...Object.keys(FORMATS).map((k) => [k, fmtLabel(k)])] })}
    </form>
    <div data-results>${specialistResults()}</div>`);

  const form = view.querySelector('[data-filters]');
  const results = view.querySelector('[data-results]');
  const update = () => {
    Object.assign(specFilters, readForm(form));
    results.innerHTML = String(specialistResults());
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  results.addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear-filters]')) return;
    form.querySelectorAll('input, select').forEach((el) => { el.value = ''; });
    update();
    form.querySelector('input').focus();
  });
}

/* ------------------------------------------------------------------ */
/* Маман профилі                                                       */
/* ------------------------------------------------------------------ */
function availabilityStrip(sp) {
  const today = todayISO();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  return html`<ul class="avail" aria-label="${t('Алдағы 14 күндегі демо бос уақыт')}">
    ${days.map((d) => {
      const works = sp.days.includes(weekday(d));
      const free = works ? store.freeSlots(sp, d).length : 0;
      const dt = parseISODate(d);
      const label = weekdayShort(dt.getDay()) + ', ' + dt.getDate();
      if (!works) return html`<li class="avail-day is-off"><span class="avail-date">${label}</span><span class="avail-info">${t('Демалыс')}</span></li>`;
      if (!free) return html`<li class="avail-day is-full"><span class="avail-date">${label}</span><span class="avail-info">${t('Бос емес')}</span></li>`;
      return html`<li class="avail-day is-free"><a href="#/parent/book?specialist=${sp.id}&date=${d}" aria-label="${t('{date}: бос уақыт — {n}. Осы күнге сұрау жіберу', { date: formatDate(d), n: free })}">
        <span class="avail-date">${label}</span><span class="avail-info">${t('{n} бос', { n: free })}</span></a></li>`;
    })}
  </ul>`;
}

function specialistProfile(view, id) {
  const sp = store.getSpecialist(id);
  if (!sp) return false;
  view.innerHTML = String(html`
    ${pageHead({ title: sp.name, lead: sp.services.map(svcLabel).join(' · '), back: '#/parent/specialists',
      actions: html`<a class="btn btn-primary" href="#/parent/book?specialist=${sp.id}">${icon('i-plus')}${t('Сұрау жіберу')}</a>` })}
    <p class="demo-inline">${icon('i-info')}${t('Бұл — ойдан құрастырылған демо профиль. Нақты маман емес.')}</p>
    <div class="grid-2 profile-grid">
      <article class="panel">
        <h2 class="panel-title">${icon('i-user')}${t('Маман туралы')}</h2>
        <div class="profile-photo">${avatar(sp, 'xl')}<p class="muted small">${t('Сурет — иллюстрация, нақты адамның фотосы емес.')}</p></div>
        <p>${td(sp.bio)}</p>
        <dl class="facts">
          <div><dt>${t('Мамандығы')}</dt><dd>${sp.services.map(svcLabel).join(', ')}</dd></div>
          <div><dt>${t('Тәжірибесі')}</dt><dd>${experienceText(sp.experience)}</dd></div>
          <div><dt>${t('Жұмыс уақыты')}</dt><dd>${daysText(sp.days)}, ${sp.hours[0]}–${sp.hours[1]}</dd></div>
          <div><dt>${t('Қызмет көрсету аймағы')}</dt><dd>${td(sp.area)}</dd></div>
          <div><dt>${t('Формат')}</dt><dd>${sp.formats.map(fmtLabel).join(', ')}</dd></div>
        </dl>
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-calendar')}${t('Демо бос уақыт')}</h2>
        <p class="muted small">${t('Бос күнді таңдасаңыз, сұрау формасы сол күнмен ашылады.')}</p>
        ${availabilityStrip(sp)}
        <ul class="legend">
          <li><span class="lg lg-free" aria-hidden="true"></span>${t('Бос уақыт бар')}</li>
          <li><span class="lg lg-full" aria-hidden="true"></span>${t('Бос емес')}</li>
          <li><span class="lg lg-off" aria-hidden="true"></span>${t('Демалыс')}</li>
        </ul>
      </article>
    </div>`);
}

/* ------------------------------------------------------------------ */
/* Үйдегі сабаққа сұрау                                                */
/* ------------------------------------------------------------------ */
function bookForm(view, query) {
  const s = store.getState();
  const preSpec = store.getSpecialist(query.specialist);
  const today = todayISO();
  const init = {
    childId: s.selectedChildId,
    service: preSpec ? preSpec.services[0] : '',
    specialistId: preSpec ? preSpec.id : '',
    format: preSpec ? (preSpec.formats.includes('home') ? 'home' : preSpec.formats[0]) : 'home',
    date: query.date || ''
  };
  const back = preSpec ? '#/parent/specialists/' + preSpec.id : '#/parent';

  view.innerHTML = String(html`
    ${pageHead({ title: t('Маман шақыру сұрауы'), lead: t('Үйдегі сабақ немесе оңалту сеансы. Сұрау демо түрінде сақталады.'), back })}
    <form class="panel form" novalidate data-book>
      <div class="form-errors" role="alert" tabindex="-1" hidden></div>
      <div class="form-grid">
        ${selectField({ name: 'childId', label: t('Бала'), required: true, value: init.childId, options: s.children.map(childOption) })}
        ${selectField({ name: 'service', label: t('Қызмет түрі'), required: true, value: init.service, placeholder: t('Қызметті таңдаңыз'),
          options: Object.keys(SERVICES).map((k) => [k, svcLabel(k)]) })}
        ${selectField({ name: 'specialistId', label: t('Маман'), required: true, value: init.specialistId, placeholder: t('Алдымен қызметті таңдаңыз'), options: [] })}
        ${selectField({ name: 'format', label: t('Формат'), required: true, value: init.format, options: Object.keys(FORMATS).map((k) => [k, fmtLabel(k)]) })}
        ${textField({ name: 'date', label: t('Күні'), type: 'date', required: true, value: init.date,
          attrs: 'min="' + today + '" max="' + addDays(today, store.MAX_DAYS_AHEAD) + '"', hint: t('Маманның жұмыс күндерінің бірін таңдаңыз.') })}
        ${selectField({ name: 'time', label: t('Уақыты'), required: true, value: '', placeholder: t('Алдымен күнді таңдаңыз'), options: [] })}
      </div>
      ${textareaField({ name: 'note', label: t('Маманға ескертпе'), hint: t('Мысалы: баланың ыңғайлы уақыты немесе үйге кіру жолы. Нақты медициналық деректерді жазбаңыз.') })}
      <p class="spec-hint" data-spec-hint aria-live="polite"></p>
      <div class="form-actions">
        <a class="btn btn-ghost" href="${back}">${t('Болдырмау')}</a>
        <button type="submit" class="btn btn-primary btn-lg">${icon('i-check')}${t('Сұрауды жіберу')}</button>
      </div>
    </form>`);

  const form = view.querySelector('[data-book]');
  bindLiveClear(form);
  const el = (n) => form.elements[n];

  let preferredSpec = init.specialistId; // бірінші синхрондау кезінде алдын ала таңдалған маман
  function syncSpecialists() {
    const svc = el('service').value;
    const current = el('specialistId').value || preferredSpec;
    preferredSpec = '';
    const list = store.getState().specialists.filter((sp) => !svc || sp.services.includes(svc));
    el('specialistId').innerHTML = String(html`<option value="">${svc ? t('Маманды таңдаңыз') : t('Алдымен қызметті таңдаңыз')}</option>
      ${list.map((sp) => html`<option value="${sp.id}" ${sp.id === current ? raw('selected') : ''}>${sp.name} — ${daysText(sp.days)}, ${sp.hours[0]}–${sp.hours[1]}</option>`)}`);
    el('specialistId').disabled = !svc;
  }
  function syncFormats() {
    const sp = store.getSpecialist(el('specialistId').value);
    const current = el('format').value;
    const formats = sp ? sp.formats : Object.keys(FORMATS);
    el('format').innerHTML = String(html`${formats.map((f) => html`<option value="${f}" ${f === current ? raw('selected') : ''}>${fmtLabel(f)}</option>`)}`);
    if (!formats.includes(current)) el('format').value = formats.includes('home') ? 'home' : formats[0];
  }
  function syncTimes() {
    const sp = store.getSpecialist(el('specialistId').value);
    const date = el('date').value;
    const current = el('time').value;
    const hint = form.querySelector('[data-spec-hint]');
    if (!sp || !date) {
      el('time').innerHTML = String(html`<option value="">${!sp ? t('Алдымен маманды таңдаңыз') : t('Алдымен күнді таңдаңыз')}</option>`);
      el('time').disabled = true;
      hint.textContent = sp ? t('Жұмыс күндері: {days}, {from}–{to}.', { days: daysText(sp.days), from: sp.hours[0], to: sp.hours[1] }) : '';
      return;
    }
    const works = sp.days.includes(weekday(date));
    const free = store.freeSlots(sp, date);
    const all = works ? hourSlots(sp.hours[0], sp.hours[1]) : [];
    el('time').disabled = !free.length;
    el('time').innerHTML = String(html`<option value="">${!works ? t('Бұл күні маман жұмыс істемейді') : (free.length ? t('Уақытты таңдаңыз') : t('Бұл күні бос уақыт жоқ'))}</option>
      ${all.map((tm) => html`<option value="${tm}" ${free.includes(tm) ? '' : raw('disabled')} ${tm === current && free.includes(tm) ? raw('selected') : ''}>${tm}${free.includes(tm) ? '' : ' — ' + t('бос емес')}</option>`)}`);
    const d = formatDate(date);
    hint.textContent = !works
      ? t('{date} — маманның жұмыс күні емес. Жұмыс күндері: {days}.', { date: d, days: daysText(sp.days) })
      : (free.length ? t('{date}: бос уақыт — {n} (демо).', { date: d, n: free.length }) : t('{date}: бос уақыт қалмады. Басқа күнді таңдаңыз.', { date: d }));
  }

  syncSpecialists();
  syncFormats();
  syncTimes();

  form.addEventListener('change', (e) => {
    const n = e.target.name;
    if (n === 'service') { syncSpecialists(); syncFormats(); syncTimes(); }
    if (n === 'specialistId') { syncFormats(); syncTimes(); }
    if (n === 'date') syncTimes();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = readForm(form);
    const errors = store.validateSession(data);
    if (Object.keys(errors).length) { showErrors(form, errors); return; }
    const btn = form.querySelector('[type="submit"]');
    setBusy(btn, true);
    await wait(500); // жіберуді имитациялау (демо)
    try {
      const r = store.createSessionRequest(data);
      delete form.dataset.dirty;
      toast(t('Сұрау жіберілді (демо). Маман жауабын осы жерден көресіз.'), 'success');
      location.hash = '#/parent/requests/' + r.id;
    } catch (err) {
      setBusy(btn, false);
      showErrors(form, err.errors || { _form: err.message });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Көлік сұрауы                                                        */
/* ------------------------------------------------------------------ */
function transportForm(view, query) {
  const s = store.getState();
  const today = todayISO();
  const child = store.getChild(s.selectedChildId);
  const preset = child.mobility === 'wheelchair' ? ['wheelchair', 'ramp'] : (child.needs.includes('sensory') ? ['quiet'] : []);

  view.innerHTML = String(html`
    ${pageHead({ title: t('Қолжетімді көлік сұрауы'), lead: t('Баланы сабаққа, орталыққа немесе емханаға жеткізу үшін. Демо: нақты жүргізушіге жіберілмейді.'), back: '#/parent' })}
    <form class="panel form" novalidate data-transport>
      <div class="form-errors" role="alert" tabindex="-1" hidden></div>
      <div class="form-grid">
        ${selectField({ name: 'childId', label: t('Бала'), required: true, value: child.id, options: s.children.map(childOption) })}
        ${selectField({ name: 'escorts', label: t('Ілесіп жүретін ересек'), required: true, value: '1',
          options: [['0', t('Жоқ')], ['1', t('1 адам')], ['2', t('2 адам')]] })}
        ${textField({ name: 'pickup', label: t('Қайдан алып кету'), required: true, value: query.pickup || '',
          hint: t('Демо үшін нақты мекенжай жазбаңыз, мысалы: «Үй (демо)».'), attrs: 'autocomplete="off" maxlength="80"' })}
        ${textField({ name: 'destination', label: t('Қайда бару'), required: true, value: query.destination || '',
          hint: t('Мысалы: «Оңалту орталығы (демо)».'), attrs: 'autocomplete="off" maxlength="80"' })}
        ${textField({ name: 'date', label: t('Күні'), type: 'date', required: true, value: query.date || '',
          attrs: 'min="' + today + '" max="' + addDays(today, store.MAX_DAYS_AHEAD) + '"' })}
        ${textField({ name: 'time', label: t('Алып кету уақыты'), type: 'time', required: true, value: query.time || '',
          attrs: 'min="07:00" max="21:00" step="900"', hint: t('07:00–21:00 аралығында.') })}
      </div>
      ${checkboxGroup({ name: 'support', legend: t('Жолаушыға қажет қолдау'), values: preset,
        hint: t('Таңдалған баланың профилі бойынша алдын ала белгіленді.'),
        options: Object.keys(SUPPORT_NEEDS).map((k) => [k, t(SUPPORT_NEEDS[k])]) })}
      ${textareaField({ name: 'note', label: t('Жүргізушіге ескертпе'), hint: t('Мысалы: кіреберіс, лифт немесе көмек туралы.') })}
      <div class="form-actions">
        <a class="btn btn-ghost" href="#/parent">${t('Болдырмау')}</a>
        <button type="submit" class="btn btn-primary btn-lg">${icon('i-check')}${t('Көлік сұрауын жіберу')}</button>
      </div>
    </form>`);

  const form = view.querySelector('[data-transport]');
  bindLiveClear(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = readForm(form);
    const errors = store.validateTransport(data);
    if (Object.keys(errors).length) { showErrors(form, errors); return; }
    const btn = form.querySelector('[type="submit"]');
    setBusy(btn, true);
    await wait(500);
    try {
      const r = store.createTransportRequest(data);
      delete form.dataset.dirty;
      toast(t('Көлік сұрауы жіберілді (демо). Жүргізуші жауабын осы жерден көресіз.'), 'success');
      location.hash = '#/parent/requests/' + r.id;
    } catch (err) {
      setBusy(btn, false);
      showErrors(form, err.errors || { _form: err.message });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Сұраулар тізімі және мәліметі                                        */
/* ------------------------------------------------------------------ */
const REQ_TABS = [
  ['active', 'Белсенді'],
  ['done', 'Аяқталған'],
  ['closed', 'Болдырылмаған / қабылданбаған'],
  ['all', 'Барлығы']
];
const inTab = (k, r) => k === 'all' ||
  (k === 'active' && ACTIVE_STATUSES.includes(r.status)) ||
  (k === 'done' && ['completed', 'arrived'].includes(r.status)) ||
  (k === 'closed' && ['declined', 'cancelled'].includes(r.status));

function requests(view) {
  const s = store.getState();
  const list = store.sortByDate(s.requests.filter((r) => inTab(reqFilter, r)), reqFilter !== 'active');

  view.innerHTML = String(html`
    ${pageHead({ title: t('Менің сұрауларым'), lead: t('Барлық балаға жіберілген сұраулар және олардың күйі.'),
      actions: html`<a class="btn btn-ghost" href="#/parent/transport">${icon('i-car')}${t('Көлік сұрау')}</a><a class="btn btn-primary" href="#/parent/book">${icon('i-plus')}${t('Жаңа сұрау')}</a>` })}
    <div class="seg" role="group" aria-label="${t('Сұрауларды сүзу')}">
      ${REQ_TABS.map(([k, l]) => html`<button type="button" class="seg-btn" data-filter="${k}" aria-pressed="${String(k === reqFilter)}">${t(l)}
        <span class="seg-count">${s.requests.filter((r) => inTab(k, r)).length}</span></button>`)}
    </div>
    ${list.length ? html`<div class="req-list">${list.map((r) => requestCard(r, {
      href: '#/parent/requests/' + r.id,
      actions: r.status === 'pending' ? actionButtons(r, 'parent', { compact: true }) : ''
    }))}</div>`
    : emptyState({ iconId: 'i-list', title: t('Бұл бөлімде сұрау жоқ'),
      text: reqFilter === 'active' ? t('Жаңа сұрау жіберсеңіз, ол осында көрінеді.') : t('Басқа сүзгіні таңдап көріңіз.'),
      action: html`<a class="btn btn-primary" href="#/parent/specialists">${icon('i-search')}${t('Маман табу')}</a>` })}`);

  view.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    reqFilter = b.dataset.filter;
    requests(view);
    view.querySelector('[data-filter="' + reqFilter + '"]').focus();
  }));
}

function statusExplain(r) {
  const s = r.type === 'session';
  return t({
    pending: s ? 'Сұрау маманға жіберілді. Маман жауап бергенде, хабарлама аласыз.' : 'Сұрау көлік қызметіне жіберілді. Жүргізуші жауап бергенде, хабарлама аласыз.',
    scheduled: 'Маман сұрауды қабылдады. Сабақ кестеге қосылды.',
    accepted: 'Жүргізуші сапарды қабылдады.',
    in_progress: 'Сабақ қазір жүріп жатыр.',
    on_the_way: 'Жүргізуші алып кету орнына бара жатыр.',
    picked_up: 'Бала көлікте, межелі жерге бара жатыр.',
    completed: 'Сабақ аяқталды.',
    arrived: 'Көлік межелі жерге жетті.',
    declined: 'Сұрау қабылданбады. Басқа маманды немесе уақытты таңдап, жаңа сұрау жіберуге болады.',
    cancelled: 'Бұл сұрау болдырылмады.'
  }[r.status]);
}

function requestDetail(view, id) {
  const r = store.getRequest(id);
  if (!r) return false;
  const canCancel = store.allowedTransitions('parent', r).includes('cancelled');
  view.innerHTML = String(html`
    ${pageHead({ title: store.requestTitle(r), lead: formatDate(r.date) + ', ' + r.time, back: '#/parent/requests' })}
    <div class="detail-status panel">
      <div>${statusBadge(r.status)}</div>
      <p>${statusExplain(r)}</p>
    </div>
    <div class="grid-2 detail-grid">
      <article class="panel">
        <h2 class="panel-title">${icon('i-info')}${t('Мәліметтер')}</h2>
        ${requestFacts(r, 'parent')}
        ${r.type === 'transport' ? routeSummary(r) : ''}
        ${canCancel ? html`<div class="detail-actions">${actionButtons(r, 'parent')}</div>
          <p class="muted small">${t('Сұрауды тек ол қабылданбай тұрып болдырмауға болады.')}</p>` : ''}
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-clock')}${t('Күй тарихы')}</h2>
        ${historyTimeline(r)}
      </article>
    </div>`);
}

/* ------------------------------------------------------------------ */
/* Бала профильдері                                                    */
/* ------------------------------------------------------------------ */
function childFormBody(c = {}) {
  return String(html`
    <p class="demo-inline">${icon('i-info')}${t('Тек ойдан құрастырылған деректерді енгізіңіз. Нақты баланың жеке мәліметін жазбаңыз.')}</p>
    <div class="form-grid">
      ${textField({ name: 'name', label: t('Баланың аты'), required: true, value: c.name || '', attrs: 'maxlength="40" autocomplete="off"' })}
      ${textField({ name: 'age', label: t('Жасы'), type: 'number', required: true, value: c.age ?? '', attrs: 'min="0" max="18" step="1" inputmode="numeric"' })}
    </div>
    ${checkboxGroup({ name: 'needs', legend: t('Қолдау қажет бағыттар'), values: c.needs || [], options: Object.keys(CHILD_NEEDS).map((k) => [k, needLabel(k)]) })}
    ${selectField({ name: 'mobility', label: t('Қозғалыс'), value: c.mobility || 'none', options: Object.keys(MOBILITY).map((k) => [k, mobilityLabel(k)]) })}
    ${textareaField({ name: 'notes', label: t('Мамандарға арналған ескертпе'), value: c.notes ? td(c.notes) : '', hint: t('Мысалы: баланың ыңғайлы уақыты немесе қарым-қатынас ерекшелігі.') })}`);
}

async function editChild(id) {
  const c = id ? store.getChild(id) : null;
  const out = await openDialog({
    title: c ? t('Профильді өңдеу') : t('Жаңа бала профилі'),
    submitLabel: c ? t('Өзгерісті сақтау') : t('Профиль қосу'),
    body: childFormBody(c || {}),
    onSubmit: (form) => {
      const d = readForm(form);
      const errors = store.validateChild(d);
      if (Object.keys(errors).length) return { errors };
      return c ? store.updateChild(c.id, d) : store.createChild(d);
    }
  });
  if (out) toast(c ? t('Профиль жаңартылды.') : t('{name} профилі қосылды және таңдалды.', { name: out.name }), 'success');
}

function children(view) {
  const s = store.getState();
  view.innerHTML = String(html`
    ${pageHead({ title: t('Бала профильдері'), lead: t('Сұрау жіберу үшін баланы таңдаңыз. Мамандар мен жүргізушілер тек қызметке қажет мәліметті көреді.'),
      actions: html`<button type="button" class="btn btn-primary" data-add-child>${icon('i-plus')}${t('Бала қосу')}</button>` })}
    <div class="child-grid">
      ${s.children.map((c) => {
        const selected = c.id === s.selectedChildId;
        const count = s.requests.filter((r) => r.childId === c.id && ACTIVE_STATUSES.includes(r.status)).length;
        return html`<article class="panel child-card ${selected ? 'is-selected' : ''}">
          <div class="child-card-top">
            <span class="avatar avatar-lg" aria-hidden="true">${c.name.charAt(0)}</span>
            <div>
              <h2 class="child-name">${c.name}</h2>
              <p class="muted">${ageText(c.age)} · <span class="demo-chip">${t('демо')}</span></p>
            </div>
            ${selected ? html`<span class="status status-ok">${icon('i-check')}<span>${t('Таңдалған')}</span></span>` : ''}
          </div>
          <dl class="facts facts-compact">
            <div><dt>${t('Қолдау бағыттары')}</dt><dd>${c.needs.map(needLabel).join(', ') || '—'}</dd></div>
            <div><dt>${t('Қозғалыс')}</dt><dd>${mobilityLabel(c.mobility)}</dd></div>
            <div><dt>${t('Ескертпе')}</dt><dd>${td(c.notes) || '—'}</dd></div>
            <div><dt>${t('Белсенді сұраулар')}</dt><dd>${count}</dd></div>
          </dl>
          <div class="card-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-edit-child="${c.id}">${icon('i-edit')}${t('Өңдеу')}</button>
            ${selected ? '' : html`<button type="button" class="btn btn-primary btn-sm" data-select-child="${c.id}">${icon('i-check')}${t('Таңдау')}</button>`}
          </div>
        </article>`;
      })}
    </div>`);

  view.querySelector('[data-add-child]').addEventListener('click', () => editChild(null));
  view.querySelector('.child-grid').addEventListener('click', (e) => {
    const ed = e.target.closest('[data-edit-child]');
    const sel = e.target.closest('[data-select-child]');
    if (ed) editChild(ed.dataset.editChild);
    if (sel) {
      store.selectChild(sel.dataset.selectChild);
      toast(t('{name} таңдалды.', { name: store.getChild(sel.dataset.selectChild).name }), 'info');
    }
  });
}

/* ------------------------------------------------------------------ */
/* Хабарламалар                                                        */
/* ------------------------------------------------------------------ */
let unreadSnapshot = null; // «Жаңа» белгісін тіл ауысқанда да сақтау үшін

function notifications(view) {
  const s = store.getState();
  const nowUnread = s.notifications.filter((n) => !n.read).map((n) => n.id);
  if (nowUnread.length || !unreadSnapshot) unreadSnapshot = new Set(nowUnread);
  const unread = unreadSnapshot;
  view.innerHTML = String(html`
    ${pageHead({ title: t('Хабарламалар'), lead: t('Қосымша ішіндегі демо хабарламалар. SMS, email немесе push жіберілмейді.') })}
    ${s.notifications.length ? html`<ul class="notif-list">
      ${s.notifications.map((n) => {
        const r = store.getRequest(n.requestId);
        return html`<li class="notif ${unread.has(n.id) ? 'is-unread' : ''}">
          <span class="notif-ic">${icon('i-bell')}</span>
          <div>
            <p class="notif-text">${unread.has(n.id) ? html`<span class="new-tag">${t('Жаңа')}</span>` : ''}${store.notificationText(n)}</p>
            <p class="muted small">${formatStamp(n.at)}${r ? ' · ' + r.id : ''}</p>
          </div>
          ${r ? html`<a class="btn btn-ghost btn-sm" href="#/parent/requests/${r.id}">${t('Сұрауды ашу')}</a>` : ''}
        </li>`;
      })}
    </ul>` : emptyState({ iconId: 'i-bell', title: t('Хабарлама жоқ'), text: t('Маман немесе жүргізуші сұрау күйін өзгерткенде, хабарлама осында пайда болады.') })}`);
  // Ашылғаннан кейін оқылды деп белгілейміз («Жаңа» белгісі осы көріністе сақталады)
  if (nowUnread.length) setTimeout(() => store.markAllRead(), 0);
}

/** Басқа бетке өткенде «Жаңа» белгілерінің суретін тазалау */
export function leaveNotifications() { unreadSnapshot = null; }

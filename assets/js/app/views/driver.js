// Жүргізуші / көлік қызметі рөлі: жаңа сапарлар, менің сапарларым, тарих.
import * as store from '../store.js';
import { avatar } from '../avatars.js';
import { relativeDay, formatDate } from '../dates.js';
import { t, td } from '../i18n.js';
import { html, raw, icon, statusBadge, emptyState, pageHead, toast } from '../ui.js';
import { requestCard, requestFacts, historyTimeline, routeSummary, actionButtons, privacyNote, supportLabel } from './shared.js';

const me = () => store.getDriver(store.getState().session.driverId);
const transports = () => store.getState().requests.filter((r) => r.type === 'transport');
const openPool = () => transports().filter((r) => r.status === 'pending' && !r.driverId);
const myTrips = () => transports().filter((r) => r.driverId === me().id);

export const NAV = [
  { path: '', label: 'Жаңа сұраулар', icon: 'i-bell', badge: () => openPool().length },
  { path: 'trips', label: 'Менің сапарларым', icon: 'i-route' },
  { path: 'history', label: 'Тарих', icon: 'i-clock' }
];

export function render(view, parts) {
  const [sub, id] = parts;
  switch (sub || '') {
    case '': return pool(view);
    case 'trips': return trips(view);
    case 'history': return history(view);
    case 'requests': return detail(view, id);
    default: return false;
  }
}

function identityBar() {
  const s = store.getState();
  return html`<div class="identity">
    ${avatar(me(), 'md')}
    <div class="identity-text">
      <label for="identity-select">${t('Демо жүргізуші ретінде көру')}</label>
      <select id="identity-select" class="select-compact" data-identity>
        ${s.drivers.map((d) => html`<option value="${d.id}" ${d.id === me().id ? raw('selected') : ''}>${d.name} — ${td(d.vehicle)}</option>`)}
      </select>
    </div>
  </div>`;
}

function bindIdentity(view) {
  const sel = view.querySelector('[data-identity]');
  sel.addEventListener('change', () => {
    store.setIdentity('driver', sel.value);
    toast(t('Енді {name} ретінде көріп отырсыз (демо).', { name: store.getDriver(sel.value).name }), 'info');
  });
}

function tripCard(r) {
  const c = store.getChild(r.childId);
  const unsupported = r.support.filter((x) => ['wheelchair', 'ramp', 'seat', 'quiet'].includes(x) && !me().features.includes(x));
  const escorts = r.escorts ? t('{n} ересек ілеседі', { n: r.escorts }) : t('ілесетін ересек жоқ');
  return html`<article class="panel incoming">
    <div class="incoming-head">
      <div>
        <h2 class="incoming-title"><a href="#/driver/requests/${r.id}">${relativeDay(r.date)}, ${r.time}</a></h2>
        <p class="incoming-when">${icon('i-user')}${c.name} · ${escorts} · ${r.id}</p>
      </div>
      ${statusBadge(r.status)}
    </div>
    ${routeSummary(r)}
    <div class="chips">${r.support.length ? r.support.map((x) => html`<span class="chip">${supportLabel(x)}</span>`) : html`<span class="chip">${t('Арнайы қолдау көрсетілмеген')}</span>`}</div>
    ${r.note ? html`<p class="trip-note">${icon('i-chat')}${td(r.note)}</p>` : ''}
    ${r.status === 'pending' && unsupported.length ? html`<p class="warn">${icon('i-alert')}${t('Сіздің көлігіңізде жоқ: {list}.', { list: unsupported.map((x) => supportLabel(x).toLowerCase()).join(', ') })}</p>` : ''}
    <div class="card-actions">
      <a class="btn btn-ghost btn-sm" href="#/driver/requests/${r.id}">${t('Толығырақ')}</a>
      ${actionButtons(r, 'driver', { compact: true })}
    </div>
  </article>`;
}

function pool(view) {
  const list = store.sortByDate(openPool());
  view.innerHTML = String(html`
    ${pageHead({ title: t('Жаңа көлік сұраулары'), lead: t('Әлі ешкім қабылдамаған демо сапарлар. Қабылдасаңыз, сапар сізге тағайындалады.') })}
    ${identityBar()}
    ${privacyNote('driver')}
    ${list.length ? html`<div class="incoming-list">${list.map(tripCard)}</div>`
      : emptyState({ iconId: 'i-car', title: t('Жаңа сұрау жоқ'), text: t('Ата-ана көлік сұрағанда, ол осында көрінеді.'),
        action: html`<a class="btn btn-ghost" href="#/driver/trips">${icon('i-route')}${t('Менің сапарларым')}</a>` })}`);
  bindIdentity(view);
}

function trips(view) {
  const list = store.sortByDate(myTrips().filter((r) => ['accepted', 'on_the_way', 'picked_up'].includes(r.status)));
  view.innerHTML = String(html`
    ${pageHead({ title: t('Менің сапарларым'), lead: t('Қабылданған сапарлар. Әр кезеңде күйін жаңартыңыз — ата-ана оны бірден көреді.') })}
    ${identityBar()}
    ${list.length ? html`<div class="incoming-list">${list.map(tripCard)}</div>`
      : emptyState({ iconId: 'i-route', title: t('Белсенді сапар жоқ'), text: t('Жаңа сұрауды қабылдасаңыз, ол осында пайда болады.'),
        action: html`<a class="btn btn-primary" href="#/driver">${t('Жаңа сұрауларды көру')}</a>` })}`);
  bindIdentity(view);
}

function history(view) {
  const list = store.sortByDate(myTrips().filter((r) => ['arrived', 'declined', 'cancelled'].includes(r.status)), true);
  view.innerHTML = String(html`
    ${pageHead({ title: t('Сапарлар тарихы'), lead: t('Аяқталған және жабылған сапарлар.') })}
    ${identityBar()}
    ${list.length ? html`<div class="req-list">${list.map((r) => requestCard(r, { href: '#/driver/requests/' + r.id }))}</div>`
      : emptyState({ iconId: 'i-clock', title: t('Тарих әзірге бос') })}`);
  bindIdentity(view);
}

function detail(view, id) {
  const r = store.getRequest(id);
  if (!r || r.type !== 'transport') return false;
  const visible = (r.status === 'pending' && !r.driverId) || r.driverId === me().id;
  if (!visible) {
    view.innerHTML = String(html`${pageHead({ title: t('Сапар қолжетімсіз'), back: '#/driver' })}
      ${emptyState({ iconId: 'i-lock', title: t('Бұл сапар басқа жүргізушіге тағайындалған'),
        text: t('Жүргізуші тек ашық сұрауларды және өз сапарларын көре алады.'),
        action: html`<a class="btn btn-primary" href="#/driver">${t('Жаңа сұрауларға оралу')}</a>` })}`);
    return;
  }
  const actions = actionButtons(r, 'driver');
  view.innerHTML = String(html`
    ${pageHead({ title: t('Көлік сапары · {id}', { id: r.id }), lead: formatDate(r.date) + ', ' + r.time, back: r.status === 'pending' ? '#/driver' : '#/driver/trips' })}
    <div class="detail-status panel">${statusBadge(r.status)}
      <p>${actions ? t('Келесі кезеңге өткенде күйді жаңартыңыз. Ата-ана өзгерісті бірден көреді.') : t('Бұл сапар жабылған, оның күйін өзгерту мүмкін емес.')}</p>
      ${actions ? html`<div class="detail-actions">${actions}</div>` : ''}
    </div>
    <div class="grid-2 detail-grid">
      <article class="panel">
        <h2 class="panel-title">${icon('i-route')}${t('Маршрут және жолаушы')}</h2>
        ${privacyNote('driver')}
        ${routeSummary(r)}
        ${requestFacts(r, 'driver')}
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-clock')}${t('Күй тарихы')}</h2>
        ${historyTimeline(r)}
      </article>
    </div>`);
}

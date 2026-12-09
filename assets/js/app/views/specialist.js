// Маман рөлі: кіріс сұраулар, кесте, тарих.
import * as store from '../store.js';
import { avatar } from '../avatars.js';
import { relativeDay, formatDate, todayISO } from '../dates.js';
import { t, td, ageText } from '../i18n.js';
import { html, raw, icon, statusBadge, emptyState, pageHead, toast } from '../ui.js';
import { requestCard, requestFacts, historyTimeline, actionButtons, privacyNote, svcLabel, fmtLabel, needLabel } from './shared.js';

const me = () => store.getSpecialist(store.getState().session.specialistId);
const mine = () => store.getState().requests.filter((r) => r.type === 'session' && r.specialistId === me().id);

export const NAV = [
  { path: '', label: 'Кіріс сұраулар', icon: 'i-bell', badge: () => mine().filter((r) => r.status === 'pending').length },
  { path: 'schedule', label: 'Кесте', icon: 'i-calendar' },
  { path: 'history', label: 'Тарих', icon: 'i-clock' }
];

export function render(view, parts) {
  const [sub, id] = parts;
  switch (sub || '') {
    case '': return incoming(view);
    case 'schedule': return schedule(view);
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
      <label for="identity-select">${t('Демо маман ретінде көру')}</label>
      <select id="identity-select" class="select-compact" data-identity>
        ${s.specialists.map((sp) => {
          const n = s.requests.filter((r) => r.type === 'session' && r.specialistId === sp.id && r.status === 'pending').length;
          return html`<option value="${sp.id}" ${sp.id === me().id ? raw('selected') : ''}>${sp.name} — ${sp.services.map(svcLabel).join(', ')}${n ? ' (' + t('{n} жаңа', { n }) + ')' : ''}</option>`;
        })}
      </select>
    </div>
  </div>`;
}

function bindIdentity(view) {
  const sel = view.querySelector('[data-identity]');
  sel.addEventListener('change', () => {
    store.setIdentity('specialist', sel.value);
    toast(t('Енді {name} ретінде көріп отырсыз (демо).', { name: store.getSpecialist(sel.value).name }), 'info');
  });
}

/** Маманға арналған қысқа карточка: бала туралы тек қажетті мәлімет */
function incomingCard(r) {
  const c = store.getChild(r.childId);
  return html`<article class="panel incoming">
    <div class="incoming-head">
      <div>
        <h2 class="incoming-title"><a href="#/specialist/requests/${r.id}">${store.requestTitle(r)}</a></h2>
        <p class="incoming-when">${icon('i-calendar')}${relativeDay(r.date)}, ${r.time} · ${fmtLabel(r.format)}</p>
      </div>
      ${statusBadge(r.status)}
    </div>
    <dl class="facts facts-compact">
      <div><dt>${t('Бала')}</dt><dd>${c.name}, ${ageText(c.age)}</dd></div>
      <div><dt>${t('Қолдау бағыттары')}</dt><dd>${c.needs.map(needLabel).join(', ') || '—'}</dd></div>
      ${r.note ? html`<div><dt>${t('Ата-ананың ескертпесі')}</dt><dd>${td(r.note)}</dd></div>` : ''}
    </dl>
    <div class="card-actions">
      <a class="btn btn-ghost btn-sm" href="#/specialist/requests/${r.id}">${t('Толығырақ')}</a>
      ${actionButtons(r, 'specialist', { compact: true })}
    </div>
  </article>`;
}

function incoming(view) {
  const list = store.sortByDate(mine().filter((r) => r.status === 'pending'));
  view.innerHTML = String(html`
    ${pageHead({ title: t('Кіріс сұраулар'), lead: t('Ата-аналардан келген демо сұраулар. Қабылдасаңыз, сабақ кестеге қосылады.') })}
    ${identityBar()}
    ${privacyNote('specialist')}
    ${list.length ? html`<div class="incoming-list">${list.map(incomingCard)}</div>`
      : emptyState({ iconId: 'i-bell', title: t('Жаңа сұрау жоқ'),
        text: t('Ата-ана осы маманға сұрау жібергенде, ол осында көрінеді. Басқа демо маманды таңдап көруге болады.'),
        action: html`<a class="btn btn-ghost" href="#/specialist/schedule">${icon('i-calendar')}${t('Кестені ашу')}</a>` })}`);
  bindIdentity(view);
}

function schedule(view) {
  const list = store.sortByDate(mine().filter((r) => ['scheduled', 'in_progress'].includes(r.status)));
  const groups = {};
  list.forEach((r) => { (groups[r.date] = groups[r.date] || []).push(r); });
  const today = todayISO();
  view.innerHTML = String(html`
    ${pageHead({ title: t('Кесте'), lead: t('Қабылданған сабақтар. Сабақ басталғанда және аяқталғанда күйін жаңартыңыз.') })}
    ${identityBar()}
    ${list.length ? Object.keys(groups).map((d) => html`<section class="day-group" aria-labelledby="day-${d}">
        <h2 class="day-title" id="day-${d}">${relativeDay(d)}${d < today ? html` <span class="status status-pending">${icon('i-alert')}<span>${t('Өткен күн')}</span></span>` : ''}</h2>
        <div class="req-list">${groups[d].map((r) => requestCard(r, {
          href: '#/specialist/requests/' + r.id,
          actions: actionButtons(r, 'specialist', { compact: true })
        }))}</div>
      </section>`)
    : emptyState({ iconId: 'i-calendar', title: t('Кестеде сабақ жоқ'), text: t('Кіріс сұрауды қабылдасаңыз, ол осында пайда болады.'),
      action: html`<a class="btn btn-primary" href="#/specialist">${t('Кіріс сұрауларды көру')}</a>` })}`);
  bindIdentity(view);
}

function history(view) {
  const list = store.sortByDate(mine().filter((r) => ['completed', 'declined', 'cancelled'].includes(r.status)), true);
  view.innerHTML = String(html`
    ${pageHead({ title: t('Тарих'), lead: t('Аяқталған, қабылданбаған және болдырылмаған сұраулар.') })}
    ${identityBar()}
    ${list.length ? html`<div class="req-list">${list.map((r) => requestCard(r, { href: '#/specialist/requests/' + r.id }))}</div>`
      : emptyState({ iconId: 'i-clock', title: t('Тарих әзірге бос') })}`);
  bindIdentity(view);
}

function detail(view, id) {
  const r = store.getRequest(id);
  if (!r || r.type !== 'session') return false;
  if (r.specialistId !== me().id) {
    view.innerHTML = String(html`${pageHead({ title: t('Сұрау қолжетімсіз'), back: '#/specialist' })}
      ${emptyState({ iconId: 'i-lock', title: t('Бұл сұрау басқа маманға жіберілген'),
        text: t('Маман тек өзіне жіберілген сұрауларды көре алады. Демо маманды ауыстыру үшін «Кіріс сұраулар» бетіндегі тізімді қолданыңыз.'),
        action: html`<a class="btn btn-primary" href="#/specialist">${t('Кіріс сұрауларға оралу')}</a>` })}`);
    return;
  }
  const actions = actionButtons(r, 'specialist');
  const explain = {
    pending: 'Сұрауды қабылдаңыз немесе себебін көрсетіп бас тартыңыз.',
    scheduled: 'Сабақ кестеде. Сабақ басталғанда күйін жаңартыңыз.',
    in_progress: 'Сабақ жүріп жатыр. Аяқталған соң белгілеңіз.'
  }[r.status] || 'Бұл сұрау жабылған, оның күйін өзгерту мүмкін емес.';
  view.innerHTML = String(html`
    ${pageHead({ title: store.requestTitle(r), lead: formatDate(r.date) + ', ' + r.time, back: r.status === 'pending' ? '#/specialist' : '#/specialist/schedule' })}
    <div class="detail-status panel">${statusBadge(r.status)}
      <p>${t(explain)}</p>
      ${actions ? html`<div class="detail-actions">${actions}</div>` : ''}
    </div>
    <div class="grid-2 detail-grid">
      <article class="panel">
        <h2 class="panel-title">${icon('i-info')}${t('Сабақ мәліметтері')}</h2>
        ${privacyNote('specialist')}
        ${requestFacts(r, 'specialist')}
      </article>
      <article class="panel">
        <h2 class="panel-title">${icon('i-clock')}${t('Күй тарихы')}</h2>
        ${historyTimeline(r)}
      </article>
    </div>`);
}

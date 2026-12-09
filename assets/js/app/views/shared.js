// Барлық рөлге ортақ сұрау компоненттері және күй өзгерту әрекеттері.
import {
  SERVICES, FORMATS, STATUSES, SUPPORT_NEEDS, CHILD_NEEDS, MOBILITY, DECLINE_REASONS, ACTION_LABELS, ROLES
} from '../config.js';
import * as store from '../store.js';
import { formatDate, formatDateTime, formatStamp } from '../dates.js';
import { t, td, ageText, peopleText } from '../i18n.js';
import { html, icon, statusBadge, toast, openDialog, confirmDialog, radioGroup, textareaField, selectField, readForm } from '../ui.js';

const BY = { parent: 'Ата-ана', specialist: 'Маман', driver: 'Жүргізуші', admin: 'Әкімші', system: 'Жүйе' };

export const svcLabel = (k) => t(SERVICES[k]?.label || '');
export const fmtLabel = (k) => t(FORMATS[k] || '');
export const needLabel = (k) => t(CHILD_NEEDS[k] || '');
export const mobilityLabel = (k) => t(MOBILITY[k] || '');
export const supportLabel = (k) => t(SUPPORT_NEEDS[k] || '');

/** Тізімдегі сұрау карточкасы */
export function requestCard(r, { href, actions = '' } = {}) {
  const child = store.getChild(r.childId);
  const isSession = r.type === 'session';
  const ic = isSession ? SERVICES[r.service].icon : 'i-car';
  const tone = isSession ? 'ic-teal' : 'ic-peach';
  const sub = isSession
    ? fmtLabel(r.format) + ' · ' + store.assigneeName(r)
    : td(r.pickup) + ' → ' + td(r.destination);
  return html`<article class="req-card">
    <a class="req-main" href="${href}">
      <span class="req-ic ${tone}">${icon(ic)}</span>
      <span class="req-text">
        <span class="req-title">${store.requestTitle(r)}</span>
        <span class="req-meta">${icon('i-calendar')}${formatDateTime(r.date, r.time)}</span>
        <span class="req-sub">${child ? child.name + ' · ' : ''}${sub}</span>
      </span>
      <span class="req-side">${statusBadge(r.status)}<span class="req-id">${r.id}</span></span>
    </a>
    ${actions ? html`<div class="req-actions">${actions}</div>` : ''}
  </article>`;
}

/** Сұрау тарихы (уақыт сызығы) */
export function historyTimeline(r) {
  return html`<ol class="history" aria-label="${t('Сұрау тарихы')}">
    ${r.history.slice().reverse().map((h, i) => {
      const s = STATUSES[h.status];
      const note = h.status === 'declined' ? store.declineText(h.note, h.comment) : h.note;
      return html`<li class="${i === 0 ? 'is-latest' : ''}">
        <span class="history-dot status-dot-${s?.tone || 'pending'}" aria-hidden="true">${icon(s?.icon || 'i-info')}</span>
        <div>
          <p class="history-status">${s ? t(s.label) : h.status}</p>
          <p class="history-meta">${formatStamp(h.at)} · ${t(BY[h.by] || '')}</p>
          ${note ? html`<p class="history-note">${note}</p>` : ''}
        </div>
      </li>`;
    })}
  </ol>`;
}

/** Маршрут қысқаша сипаттамасы — карта да, GPS та жоқ */
export function routeSummary(r) {
  return html`<div class="route">
    <div class="route-row"><span class="route-dot from" aria-hidden="true"></span><div><span class="route-label">${t('Қайдан')}</span><b>${td(r.pickup)}</b></div></div>
    <div class="route-row"><span class="route-dot to" aria-hidden="true"></span><div><span class="route-label">${t('Қайда')}</span><b>${td(r.destination)}</b></div></div>
    <p class="route-note">${icon('i-info')}${t('Маршрут тек мәтін түрінде көрсетіледі. Демода нақты уақыттағы орналасу (GPS) бақыланбайды.')}</p>
  </div>`;
}

/**
 * Баланың рөлге қажет мәліметі ғана.
 * Маман: аты, жасы, қажеттіліктері. Жүргізуші: аты және көлікке қатысты қолдау. Ата-ана/әкімші: толық.
 */
function childFacts(r, role) {
  const c = store.getChild(r.childId);
  if (!c) return [];
  const rows = [[t('Бала'), c.name + (role === 'driver' ? '' : ', ' + ageText(c.age))]];
  if (role !== 'driver') rows.push([t('Қажеттіліктері'), c.needs.map(needLabel).join(', ') || '—']);
  if (role !== 'specialist' || r.format === 'home') rows.push([t('Қозғалыс'), mobilityLabel(c.mobility)]);
  return rows;
}

/** Сұрау мәліметтері (dl) */
export function requestFacts(r, role) {
  const rows = [];
  rows.push([t('Сұрау нөмірі'), r.id]);
  rows.push([t('Күні мен уақыты'), formatDate(r.date) + ', ' + r.time]);
  if (r.type === 'session') {
    rows.push([t('Қызмет'), svcLabel(r.service)]);
    rows.push([t('Формат'), fmtLabel(r.format)]);
    if (role !== 'specialist') rows.push([t('Маман'), store.assigneeName(r)]);
  } else {
    if (role !== 'driver') rows.push([t('Жүргізуші'), store.assigneeName(r)]);
    rows.push([t('Ілесіп жүретін ересек'), r.escorts ? peopleText(r.escorts) : t('Жоқ')]);
    rows.push([t('Қолдау қажеттілігі'), r.support.map(supportLabel).join(', ') || t('Көрсетілмеген')]);
  }
  rows.push(...childFacts(r, role));
  if (r.note) rows.push([t('Ата-ананың ескертпесі'), td(r.note)]);
  if (r.status === 'declined' && r.declineReason) rows.push([t('Бас тарту себебі'), store.declineText(r.declineReason, r.declineComment)]);
  return html`<dl class="facts">${rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
}

export function privacyNote(role) {
  const text = {
    specialist: 'Сізге сабаққа қажет мәлімет қана көрсетіледі. Баланың басқа деректері жасырын.',
    driver: 'Сізге сапарға қажет мәлімет қана көрсетіледі: баланың аты, маршрут және көліктегі қолдау.',
    admin: 'Әкімші үйлестіру үшін сұраудың толық мәліметін көреді.'
  }[role];
  return text ? html`<p class="privacy">${icon('i-lock')}${t(text)}</p>` : '';
}

/** Әрекет батырмалары (тек рұқсат етілгендер). Әкімші күйді бөлек диалог арқылы өзгертеді. */
export function actionButtons(r, role, { compact = false } = {}) {
  if (role === 'admin') return '';
  const allowed = store.allowedTransitions(role, r);
  if (!allowed.length) return '';
  const order = ['scheduled', 'accepted', 'in_progress', 'on_the_way', 'picked_up', 'arrived', 'completed', 'declined', 'cancelled'];
  return html`${allowed.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((to) => {
    const danger = to === 'declined' || to === 'cancelled';
    return html`<button type="button" class="btn ${danger ? 'btn-ghost btn-danger-ghost' : 'btn-primary'} ${compact ? 'btn-sm' : ''}"
      data-action="transition" data-id="${r.id}" data-to="${to}">${icon(danger ? 'i-x-circle' : (STATUSES[to]?.icon || 'i-check'))}${t(ACTION_LABELS[to])}</button>`;
  })}`;
}

/**
 * Күйді өзгерту: қажет болса себеп немесе растау сұрайды, store.transition шақырады.
 * true — өзгеріс сақталды.
 */
export async function runTransition(id, to, role) {
  const r = store.getRequest(id);
  if (!r) { toast(t('Сұрау табылмады.'), 'error'); return false; }
  const actorId = role === 'specialist' ? store.getState().session.specialistId
    : role === 'driver' ? store.getState().session.driverId : null;
  const title = '«' + store.requestTitle(r) + '» · ' + r.id;
  const OTHER = 'Басқа себеп';

  try {
    if (to === 'declined') {
      const out = await openDialog({
        title: t('Сұраудан бас тарту'),
        description: t('{title}. Ата-ана себебін көреді.', { title }),
        submitLabel: t('Бас тартуды растау'),
        tone: 'danger',
        body: String(html`${radioGroup({ name: 'reason', legend: t('Себебі'), options: DECLINE_REASONS.map((x) => [x, t(x)]) })}
          ${textareaField({ name: 'other', label: t('Қысқаша түсініктеме'), hint: t('«Басқа себеп» таңдалса, міндетті.'), optional: true, max: 200 })}`),
        onSubmit: (form) => {
          const d = readForm(form);
          if (!d.reason) return { errors: { reason: t('Себепті таңдаңыз.') } };
          const other = (d.other || '').trim();
          let reason = d.reason;
          let comment = other;
          if (d.reason === OTHER) {
            if (other.length < 5) return { errors: { other: t('Себебін кемінде 5 таңбамен жазыңыз.') } };
            reason = other;
            comment = '';
          }
          store.transition(id, to, { actor: role, actorId, reason, comment });
          return true;
        }
      });
      if (out) toast(t('Сұраудан бас тартылды. Ата-анаға хабарлама жіберілді (демо).'), 'info');
      return !!out;
    }

    if (to === 'cancelled') {
      const ok = await confirmDialog({
        title: t('Сұрауды болдырмау керек пе?'),
        text: t('{title} болдырылмайды. Бұл әрекетті кері қайтару мүмкін емес — қажет болса, жаңа сұрау жіберуге болады.', { title }),
        confirmLabel: t('Иә, болдырмау'), cancelLabel: t('Жоқ, қалдыру'), tone: 'danger'
      });
      if (!ok) return false;
      store.transition(id, to, { actor: role, actorId });
      toast(t('Сұрау болдырылмады.'), 'success');
      return true;
    }

    if (to === 'completed' || to === 'arrived') {
      const ok = await confirmDialog({
        title: to === 'completed' ? t('Сабақ аяқталды ма?') : t('Межелі жерге жеттіңіз бе?'),
        text: t('{title}. Бұдан кейін сұраудың күйін өзгерту мүмкін болмайды.', { title }),
        confirmLabel: to === 'completed' ? t('Иә, аяқталды') : t('Иә, жеттік')
      });
      if (!ok) return false;
    }

    store.transition(id, to, { actor: role, actorId });
    const msg = {
      scheduled: 'Сұрау қабылданды және кестеге қосылды. Ата-ана хабарлама алды (демо).',
      accepted: 'Сапар қабылданды. Ата-ана хабарлама алды (демо).',
      in_progress: 'Сабақ басталды деп белгіленді.',
      completed: 'Сабақ аяқталды деп белгіленді.',
      on_the_way: 'Күй жаңартылды: жолда.',
      picked_up: 'Күй жаңартылды: бала көлікте.',
      arrived: 'Сапар аяқталды.'
    }[to] || 'Күй жаңартылды.';
    toast(t(msg), 'success');
    return true;
  } catch (err) {
    toast(err.message || t('Әрекетті орындау мүмкін болмады.'), 'error');
    return false;
  }
}

/** Әкімшінің күй өзгерту диалогы */
export async function adminStatusDialog(id) {
  const r = store.getRequest(id);
  const allowed = store.allowedTransitions('admin', r);
  if (!allowed.length) { toast(t('Бұл сұрау жабылған, оның күйін өзгерту мүмкін емес.'), 'info'); return false; }
  const needsDriver = r.type === 'transport' && !r.driverId;
  const out = await openDialog({
    title: t('Сұрау күйін өзгерту'),
    description: t('{id} · қазіргі күйі: {status}. Өзгеріс ата-анаға хабарланады (демо).', { id: r.id, status: t(STATUSES[r.status].label) }),
    submitLabel: t('Өзгерісті растау'),
    body: String(html`
      ${radioGroup({ name: 'to', legend: t('Жаңа күй'), options: allowed.map((s) => [s, t(STATUSES[s].label)]) })}
      ${needsDriver && allowed.includes('accepted') ? html`<div data-driver-wrap hidden>${selectField({
        name: 'driverId', label: t('Жүргізуші'), required: true, placeholder: t('Жүргізушіні таңдаңыз'),
        options: store.getState().drivers.map((d) => [d.id, d.name + ' — ' + td(d.vehicle)])
      })}</div>` : ''}
      ${textareaField({ name: 'reason', label: t('Себебі немесе түсініктеме'), hint: t('«Қабылданбады» күйі үшін міндетті.'), max: 200 })}`),
    onOpen: (form) => {
      const wrap = form.querySelector('[data-driver-wrap]');
      if (!wrap) return;
      form.addEventListener('change', () => { wrap.hidden = readForm(form).to !== 'accepted'; });
    },
    onSubmit: (form) => {
      const d = readForm(form);
      const errors = {};
      if (!d.to) errors.to = t('Жаңа күйді таңдаңыз.');
      if (d.to === 'declined' && (d.reason || '').trim().length < 5) errors.reason = t('Бас тарту себебін кемінде 5 таңбамен жазыңыз.');
      if (d.to === 'accepted' && needsDriver && !d.driverId) errors.driverId = t('Жүргізушіні таңдаңыз.');
      if (Object.keys(errors).length) return { errors };
      store.transition(id, d.to, { actor: 'admin', reason: d.reason, note: d.reason, driverId: d.driverId });
      return d.to;
    }
  });
  if (out) toast(t('Сұрау күйі «{status}» болып өзгертілді.', { status: t(STATUSES[out].label) }), 'success');
  return !!out;
}

/**
 * Әрекет батырмаларын бір рет қана тыңдаймыз (негізгі көрініс элементінде).
 * getRole — қазіргі рөлді қайтаратын функция. Көрініс қайта сызылғанда тыңдаушылар көбеймейді.
 */
export function installTransitionDelegate(root, getRole) {
  let busy = false;
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action="transition"]');
    if (!btn || busy) return;
    e.preventDefault();
    busy = true;
    try { await runTransition(btn.dataset.id, btn.dataset.to, getRole()); }
    finally { busy = false; }
  });
}

export function roleLabel(role) {
  return t(ROLES[role]?.label || '');
}

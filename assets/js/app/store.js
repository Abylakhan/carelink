// Демо деректердің жалғыз ақиқат көзі. Барлық рөл осы жерден оқиды және осы жерге жазады.
import {
  STORAGE_KEY, DATA_VERSION, SERVICES, FORMATS, STATUSES, TRANSITIONS, ROLE_TRANSITIONS,
  SUPPORT_NEEDS, CHILD_NEEDS, MOBILITY, ACTIVE_STATUSES
} from './config.js';
import { buildSeed } from './seed.js';
import { isValidISODate, isValidTime, isFuture, todayISO, addDays, weekday, hourSlots, formatDate } from './dates.js';
import { t, td } from './i18n.js';

const listeners = new Set();
let state = null;
let storageOk = true;
let loadWarning = '';

/* ---------------------------------------------------------------
   Сақтау және оқу
   --------------------------------------------------------------- */

function storageAvailable() {
  try {
    const k = '__carelink_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch (e) {
    return false;
  }
}

function save() {
  if (!storageOk) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    storageOk = false;
  }
}

const isStr = (v) => typeof v === 'string' && v.length > 0;
const isArr = Array.isArray;

function validChild(c) {
  return c && isStr(c.id) && isStr(c.name) && Number.isInteger(c.age) && c.age >= 0 && c.age <= 18;
}
function validSpecialist(s) {
  return s && isStr(s.id) && isStr(s.name) && isArr(s.services) && s.services.every((x) => SERVICES[x]) &&
    isArr(s.formats) && isArr(s.days) && isArr(s.hours) && s.hours.length === 2 && s.hours.every(isValidTime);
}
function validDriver(d) {
  return d && isStr(d.id) && isStr(d.name) && isArr(d.features);
}

/** Сақталған деректерді тексеріп, жарамсыз жазбаларды алып тастайды. Жарамсыз болса — null. */
function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== DATA_VERSION) return null;
  if (![raw.children, raw.specialists, raw.drivers, raw.requests, raw.notifications].every(isArr)) return null;

  const children = raw.children.filter(validChild).map((c) => ({
    id: c.id, name: String(c.name).slice(0, 40), age: c.age,
    needs: isArr(c.needs) ? c.needs.filter((n) => CHILD_NEEDS[n]) : [],
    mobility: MOBILITY[c.mobility] ? c.mobility : 'none',
    notes: typeof c.notes === 'string' ? c.notes.slice(0, 300) : ''
  }));
  const specialists = raw.specialists.filter(validSpecialist);
  const drivers = raw.drivers.filter(validDriver);
  if (!children.length || !specialists.length || !drivers.length) return null;

  const ids = {
    child: new Set(children.map((c) => c.id)),
    spec: new Set(specialists.map((s) => s.id)),
    drv: new Set(drivers.map((d) => d.id))
  };

  const requests = raw.requests.filter((r) => {
    if (!r || !isStr(r.id) || !TRANSITIONS[r.type] || !(r.status in TRANSITIONS[r.type])) return false;
    if (!ids.child.has(r.childId) || !isValidISODate(r.date) || !isValidTime(r.time)) return false;
    if (!isArr(r.history)) return false;
    if (r.type === 'session') return ids.spec.has(r.specialistId) && SERVICES[r.service] && FORMATS[r.format];
    if (r.driverId != null && !ids.drv.has(r.driverId)) return false;
    return isStr(r.pickup) && isStr(r.destination) && isArr(r.support);
  });
  const reqIds = new Set(requests.map((r) => r.id));
  const notifications = raw.notifications.filter((n) => n && isStr(n.id) && STATUSES[n.to] && reqIds.has(n.requestId));

  const maxNum = (list, prefix) => list.reduce((m, x) => Math.max(m, Number(String(x.id).replace(prefix, '')) || 0), 0);
  const counters = {
    request: Math.max(Number(raw.counters?.request) || 0, maxNum(requests, 'R-')),
    child: Math.max(Number(raw.counters?.child) || 0, maxNum(children, 'C-') + 1),
    notification: Math.max(Number(raw.counters?.notification) || 0, maxNum(notifications, 'N-') + 1)
  };

  return {
    version: DATA_VERSION,
    children,
    selectedChildId: ids.child.has(raw.selectedChildId) ? raw.selectedChildId : children[0].id,
    specialists,
    drivers,
    requests,
    notifications,
    session: {
      specialistId: ids.spec.has(raw.session?.specialistId) ? raw.session.specialistId : specialists[0].id,
      driverId: ids.drv.has(raw.session?.driverId) ? raw.session.driverId : drivers[0].id
    },
    counters
  };
}

function readStored() {
  if (!storageOk) return null;
  let text = null;
  try {
    text = window.localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    return null;
  }
  if (text == null) return null;
  try {
    const clean = sanitize(JSON.parse(text));
    if (!clean) loadWarning = 'Сақталған демо деректерді оқу мүмкін болмады, сондықтан бастапқы үлгі қалпына келтірілді.';
    return clean;
  } catch (e) {
    loadWarning = 'Сақталған демо деректер бүлінген екен, сондықтан бастапқы үлгі қалпына келтірілді.';
    return null;
  }
}

export function init() {
  storageOk = storageAvailable();
  state = readStored() || buildSeed();
  save();
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    const next = readStored();
    state = next || buildSeed();
    emit({ external: true });
  });
}

export function getState() { return state; }
export function isPersistent() { return storageOk; }
/** Ескерту мәтіні (қазақша бастапқы) — көрсетер алдында t() арқылы аударылады */
export function takeLoadWarning() { const w = loadWarning; loadWarning = ''; return w; }

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit(info = {}) {
  listeners.forEach((fn) => fn(info));
}
function commit(info) {
  save();
  emit(info);
}

/* ---------------------------------------------------------------
   Оқу көмекшілері
   --------------------------------------------------------------- */

export const getChild = (id) => state.children.find((c) => c.id === id) || null;
export const getSpecialist = (id) => state.specialists.find((s) => s.id === id) || null;
export const getDriver = (id) => state.drivers.find((d) => d.id === id) || null;
export const getRequest = (id) => state.requests.find((r) => r.id === id) || null;

export function requestTitle(r) {
  return r.type === 'session' ? t(SERVICES[r.service]?.session || 'Қызмет') : t('Қолжетімді көлік');
}

/** Орындаушының аты (маман немесе жүргізуші) */
export function assigneeName(r) {
  if (r.type === 'session') return getSpecialist(r.specialistId)?.name || '—';
  return r.driverId ? (getDriver(r.driverId)?.name || '—') : t('Әлі тағайындалмаған');
}

/** Бас тарту себебі (дайын себеп аударылады, түсініктеме сол күйінде) */
export function declineText(reason, comment) {
  if (!reason) return '';
  return td(reason) + (comment ? ' — ' + comment : '');
}

/** Берілген рөл осы сұрауға қандай ауысуларды жасай алады */
export function allowedTransitions(role, r) {
  const all = TRANSITIONS[r.type]?.[r.status] || [];
  const rules = ROLE_TRANSITIONS[role];
  if (rules === null) return all.slice();
  const mine = rules?.[r.type]?.[r.status] || [];
  return all.filter((s) => mine.includes(s));
}

/** Маманның осы күні бос емес уақыттары */
export function bookedTimes(specialistId, date, excludeId) {
  return state.requests
    .filter((r) => r.type === 'session' && r.specialistId === specialistId && r.date === date &&
      r.id !== excludeId && ['pending', 'scheduled', 'in_progress'].includes(r.status))
    .map((r) => r.time);
}

/** Маманның осы күнгі бос уақыттары (өткен уақыттарсыз) */
export function freeSlots(spec, date) {
  if (!spec.days.includes(weekday(date))) return [];
  const booked = bookedTimes(spec.id, date);
  return hourSlots(spec.hours[0], spec.hours[1]).filter((tm) => !booked.includes(tm) && isFuture(date, tm));
}

export const MAX_DAYS_AHEAD = 60;

/* ---------------------------------------------------------------
   Тексеру (формалар да, store да қолданады)
   --------------------------------------------------------------- */

export function validateChild(data) {
  const errors = {};
  const name = (data.name || '').trim();
  if (!name) errors.name = t('Баланың атын енгізіңіз.');
  else if (name.length < 2 || name.length > 40) errors.name = t('Аты 2–40 таңбадан тұруы керек.');
  const age = Number(data.age);
  if (data.age === '' || data.age == null) errors.age = t('Баланың жасын енгізіңіз.');
  else if (!Number.isInteger(age) || age < 0 || age > 18) errors.age = t('Жасы 0 мен 18 аралығындағы бүтін сан болуы керек.');
  if ((data.notes || '').length > 300) errors.notes = t('Ескертпе 300 таңбадан аспауы керек.');
  return errors;
}

function validateDateTime(date, time, errors) {
  const today = todayISO();
  if (!date) errors.date = t('Күнді таңдаңыз.');
  else if (!isValidISODate(date)) errors.date = t('Күн дұрыс емес форматта.');
  else if (date < today) errors.date = t('Өткен күнді таңдауға болмайды.');
  else if (date > addDays(today, MAX_DAYS_AHEAD)) errors.date = t('Сұрауды {n} күннен кейінгі күнге жіберуге болмайды.', { n: MAX_DAYS_AHEAD });
  if (!time) errors.time = t('Уақытты таңдаңыз.');
  else if (!isValidTime(time)) errors.time = t('Уақыт дұрыс емес форматта.');
  else if (!errors.date && !isFuture(date, time)) errors.time = t('Бұл уақыт өтіп кетті. Кейінірек уақытты таңдаңыз.');
}

export function validateSession(data) {
  const errors = {};
  if (!getChild(data.childId)) errors.childId = t('Баланы таңдаңыз.');
  const spec = getSpecialist(data.specialistId);
  if (!spec) errors.specialistId = t('Маманды таңдаңыз.');
  if (!data.service) errors.service = t('Қызмет түрін таңдаңыз.');
  else if (spec && !spec.services.includes(data.service)) errors.service = t('Бұл маман таңдалған қызметті көрсетпейді.');
  if (!data.format) errors.format = t('Қызмет форматын таңдаңыз.');
  else if (spec && !spec.formats.includes(data.format)) errors.format = t('Бұл маман таңдалған форматта жұмыс істемейді.');
  validateDateTime(data.date, data.time, errors);
  if (spec && !errors.date && !spec.days.includes(weekday(data.date))) {
    errors.date = t('{date} — маманның жұмыс күні емес.', { date: formatDate(data.date) });
  }
  if (spec && !errors.date && !errors.time) {
    const slots = hourSlots(spec.hours[0], spec.hours[1]);
    if (!slots.includes(data.time)) errors.time = t('Маман {from}–{to} аралығында жұмыс істейді.', { from: spec.hours[0], to: spec.hours[1] });
    else if (bookedTimes(spec.id, data.date).includes(data.time)) errors.time = t('Бұл уақыт бос емес. Басқа уақытты таңдаңыз.');
  }
  if ((data.note || '').length > 300) errors.note = t('Ескертпе 300 таңбадан аспауы керек.');
  return errors;
}

export function validateTransport(data) {
  const errors = {};
  if (!getChild(data.childId)) errors.childId = t('Баланы таңдаңыз.');
  const pickup = (data.pickup || '').trim();
  const dest = (data.destination || '').trim();
  if (!pickup) errors.pickup = t('Қай жерден алып кету керегін жазыңыз.');
  else if (pickup.length < 3) errors.pickup = t('Мекенжай тым қысқа.');
  if (!dest) errors.destination = t('Баратын жерді жазыңыз.');
  else if (dest.length < 3) errors.destination = t('Мекенжай тым қысқа.');
  else if (pickup && pickup.toLowerCase() === dest.toLowerCase()) errors.destination = t('Баратын жер шығатын жерден өзгеше болуы керек.');
  validateDateTime(data.date, data.time, errors);
  if (!errors.time && data.time && (data.time < '07:00' || data.time > '21:00')) {
    errors.time = t('Демо көлік қызметі 07:00–21:00 аралығында ғана сұралады.');
  }
  const escorts = Number(data.escorts);
  if (!Number.isInteger(escorts) || escorts < 0 || escorts > 2) errors.escorts = t('Ілесіп жүретін ересек саны 0–2 болуы керек.');
  if ((data.note || '').length > 300) errors.note = t('Ескертпе 300 таңбадан аспауы керек.');
  return errors;
}

class ValidationError extends Error {
  constructor(errors) {
    super(Object.values(errors)[0]);
    this.errors = errors;
  }
}

/* ---------------------------------------------------------------
   Әрекеттер
   --------------------------------------------------------------- */

function cleanChild(data) {
  return {
    name: data.name.trim(),
    age: Number(data.age),
    needs: (data.needs || []).filter((n) => CHILD_NEEDS[n]),
    mobility: MOBILITY[data.mobility] ? data.mobility : 'none',
    notes: (data.notes || '').trim()
  };
}

export function createChild(data) {
  const errors = validateChild(data);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const child = { id: 'C-' + state.counters.child++, ...cleanChild(data) };
  state.children.push(child);
  state.selectedChildId = child.id;
  commit({ type: 'child' });
  return child;
}

export function updateChild(id, data) {
  const child = getChild(id);
  if (!child) throw new Error(t('Бала профилі табылмады.'));
  const errors = validateChild(data);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  Object.assign(child, cleanChild(data));
  commit({ type: 'child' });
  return child;
}

export function selectChild(id) {
  if (!getChild(id)) return;
  state.selectedChildId = id;
  commit({ type: 'select' });
}

export function setIdentity(role, id) {
  if (role === 'specialist' && getSpecialist(id)) state.session.specialistId = id;
  if (role === 'driver' && getDriver(id)) state.session.driverId = id;
  commit({ type: 'identity' });
}

function newRequestId() {
  state.counters.request += 1;
  return 'R-' + state.counters.request;
}

export function createSessionRequest(data) {
  const errors = validateSession(data);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const r = {
    id: newRequestId(), type: 'session', childId: data.childId, specialistId: data.specialistId,
    service: data.service, format: data.format, date: data.date, time: data.time,
    note: (data.note || '').trim(), status: 'pending', declineReason: '', declineComment: '', createdAt: Date.now(),
    history: [{ at: Date.now(), status: 'pending', by: 'parent', note: '' }]
  };
  state.requests.push(r);
  commit({ type: 'request', id: r.id });
  return r;
}

export function createTransportRequest(data) {
  const errors = validateTransport(data);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const r = {
    id: newRequestId(), type: 'transport', childId: data.childId, driverId: null,
    pickup: data.pickup.trim(), destination: data.destination.trim(), date: data.date, time: data.time,
    support: (data.support || []).filter((s) => SUPPORT_NEEDS[s]), escorts: Number(data.escorts),
    note: (data.note || '').trim(), status: 'pending', declineReason: '', declineComment: '', createdAt: Date.now(),
    history: [{ at: Date.now(), status: 'pending', by: 'parent', note: '' }]
  };
  state.requests.push(r);
  commit({ type: 'request', id: r.id });
  return r;
}

/**
 * Хабарлама мәтіні көрсету сәтінде таңдалған тілде жасалады.
 * n: { requestId, to, by, reason, comment }
 */
export function notificationText(n) {
  const r = getRequest(n.requestId);
  if (!r) return '';
  const title = '«' + requestTitle(r) + '»';
  const who = r.type === 'session' ? getSpecialist(r.specialistId)?.name : getDriver(r.driverId)?.name;
  const when = formatDate(r.date, false) + ', ' + r.time;
  const status = t(STATUSES[n.to].label).toLowerCase();
  if (n.by === 'admin') return t('Әкімші {title} сұрауының күйін өзгертті: {status}.', { title, status });
  switch (n.to) {
    case 'scheduled': return t('{who} {title} сұрауын қабылдады. Сабақ уақыты: {when}.', { who, title, when });
    case 'accepted': return t('Жүргізуші {who} көлік сұрауын қабылдады. Жолға шығу уақыты: {when}.', { who, when });
    case 'declined': {
      const reason = declineText(n.reason, n.comment);
      const base = r.type === 'session'
        ? t('{who} {title} сұрауын қабылдамады.', { who, title })
        : t('Көлік қызметі {title} сұрауын қабылдамады.', { title });
      return reason ? base + ' ' + t('Себебі: {reason}.', { reason: reason.charAt(0).toLowerCase() + reason.slice(1) }) : base;
    }
    case 'in_progress': return t('{who} сабақты бастады.', { who });
    case 'completed': return t('{title} аяқталды.', { title });
    case 'on_the_way': return t('Жүргізуші {who} жолға шықты.', { who });
    case 'picked_up': return t('Бала көлікке отырды, жүргізуші межелі жерге бет алды.');
    case 'arrived': return t('Көлік межелі жерге жетті.');
    case 'cancelled': return t('{title} сұрауы болдырылмады.', { title });
    default: return t('{title} сұрауының күйі жаңарды.', { title });
  }
}

/**
 * Сұрау күйін өзгерту. Барлық рөлдер осы бір функцияны қолданады.
 * opts: { actor, actorId, reason, comment, driverId, note }
 */
export function transition(id, to, opts) {
  const r = getRequest(id);
  if (!r) throw new Error(t('Сұрау табылмады.'));
  const actor = opts.actor;
  if (!allowedTransitions(actor, r).includes(to)) {
    throw new Error(t('Бұл әрекетті орындау мүмкін емес: сұраудың қазіргі күйі — «{status}».', { status: t(STATUSES[r.status].label) }));
  }
  if (actor === 'specialist' && r.specialistId !== opts.actorId) throw new Error(t('Бұл сұрау басқа маманға жіберілген.'));
  if (actor === 'driver') {
    if (r.status === 'pending' && r.driverId && r.driverId !== opts.actorId) throw new Error(t('Бұл сапарды басқа жүргізуші алды.'));
    if (r.status !== 'pending' && r.driverId !== opts.actorId) throw new Error(t('Бұл сапар басқа жүргізушіге тағайындалған.'));
  }
  const reason = (opts.reason || '').trim();
  const comment = (opts.comment || '').trim();
  if (to === 'declined' && !reason) throw new Error(t('Бас тарту себебін көрсетіңіз.'));

  if (r.type === 'transport' && to === 'accepted') {
    const driverId = actor === 'driver' ? opts.actorId : opts.driverId;
    if (!getDriver(driverId)) throw new Error(t('Жүргізушіні таңдаңыз.'));
    r.driverId = driverId;
  }

  r.status = to;
  if (to === 'declined') { r.declineReason = reason; r.declineComment = comment; }
  r.history.push({
    at: Date.now(), status: to, by: actor,
    note: to === 'declined' ? reason : (opts.note || '').trim(),
    comment: to === 'declined' ? comment : ''
  });

  if (actor !== 'parent') {
    state.notifications.unshift({
      id: 'N-' + state.counters.notification++, at: Date.now(), requestId: r.id, read: false,
      to, by: actor, reason: to === 'declined' ? reason : '', comment: to === 'declined' ? comment : ''
    });
  }
  commit({ type: 'transition', id: r.id, to });
  return r;
}

export function markAllRead() {
  let changed = false;
  state.notifications.forEach((n) => { if (!n.read) { n.read = true; changed = true; } });
  if (changed) commit({ type: 'read' });
}

export function unreadCount() {
  return state.notifications.filter((n) => !n.read).length;
}

export function reset() {
  state = buildSeed();
  commit({ type: 'reset' });
}

/** Ата-ана тақтасы үшін: келесі белсенді сұрау */
export function nextUpcoming(type, childId) {
  return state.requests
    .filter((r) => r.type === type && r.childId === childId && ACTIVE_STATUSES.includes(r.status) && r.date >= todayISO())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] || null;
}

export function sortByDate(list, desc = false) {
  return list.slice().sort((a, b) => {
    const c = (a.date + a.time).localeCompare(b.date + b.time);
    return desc ? -c : c;
  });
}

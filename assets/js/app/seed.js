// Бастапқы демо деректер. Барлық есімдер мен мекенжайлар ойдан құрастырылған.
// Күндер бүгінгі күнге қатысты есептеледі, сондықтан үлгі әрқашан өзекті болады.
import { DATA_VERSION } from './config.js';
import { todayISO, addDays, weekday } from './dates.js';

const DAY = 86400000;

const SPECIALISTS = [
  { id: 'S-1', name: 'Ләззат Ж.', services: ['speech'], experience: 9, formats: ['home', 'center'],
    days: [1, 2, 3, 4, 5], hours: ['09:00', '17:00'], area: 'Орталық аудан',
    bio: 'Мектеп жасына дейінгі балалармен сөйлеу тілін дамыту бойынша жұмыс істейді.' },
  { id: 'S-2', name: 'Ерлан С.', services: ['rehab'], experience: 12, formats: ['home', 'center'],
    days: [2, 3, 4, 5, 6], hours: ['10:00', '18:00'], area: 'Солтүстік аудан',
    bio: 'Қозғалыс белсенділігін арттыратын емдік жаттығулар жүргізеді.' },
  { id: 'S-3', name: 'Динара Қ.', services: ['psych'], experience: 7, formats: ['home', 'online'],
    days: [1, 3, 5], hours: ['12:00', '19:00'], area: 'Барлық аудан (онлайн)',
    bio: 'Балалар мен ата-аналарға психологиялық қолдау көрсетеді.' },
  { id: 'S-4', name: 'Асхат Б.', services: ['defect', 'sped'], experience: 5, formats: ['home', 'center'],
    days: [1, 2, 3, 4], hours: ['09:00', '15:00'], area: 'Оңтүстік аудан',
    bio: 'Танымдық дағдылар мен мектепке дайындық бойынша сабақ береді.' },
  { id: 'S-5', name: 'Гүлнар М.', services: ['sped', 'speech'], experience: 10, formats: ['home', 'online'],
    days: [1, 2, 3, 4, 5], hours: ['14:00', '19:00'], area: 'Орталық аудан',
    bio: 'Жеке оқу бағдарламасы бойынша үйде сабақ өткізеді.' },
  { id: 'S-6', name: 'Мадина Т.', services: ['ergo', 'rehab'], experience: 6, formats: ['home', 'center'],
    days: [0, 3, 4, 5, 6], hours: ['09:00', '14:00'], area: 'Батыс аудан',
    bio: 'Күнделікті дағдылар мен ұсақ моториканы дамытуға көмектеседі.' }
];

const DRIVERS = [
  { id: 'D-1', name: 'Серік А.', vehicle: 'Пандусы бар шағын автобус', features: ['wheelchair', 'ramp', 'seat', 'quiet'] },
  { id: 'D-2', name: 'Айгерім Н.', vehicle: 'Арба бекітпесі бар жеңіл көлік', features: ['wheelchair', 'seat', 'escort'] }
];

/** Маманның жұмыс күніне сай келетін ең жақын күн (бүгіннен `from` күн кейін) */
function nextWorkday(spec, from) {
  let d = addDays(todayISO(), from);
  for (let i = 0; i < 14 && !spec.days.includes(weekday(d)); i++) d = addDays(d, 1);
  return d;
}

function h(status, by, daysAgo, note) {
  return { at: Date.now() - daysAgo * DAY, status, by, note: note || '' };
}

export function buildSeed() {
  const S = Object.fromEntries(SPECIALISTS.map((s) => [s.id, s]));
  const t = todayISO();
  const rehabDay = nextWorkday(S['S-2'], 3);

  const requests = [
    { id: 'R-1001', type: 'session', childId: 'C-1', specialistId: 'S-1', service: 'speech', format: 'home',
      date: nextWorkday(S['S-1'], 2), time: '15:00', note: 'Сабақ балалар бөлмесінде өтсе жақсы.',
      status: 'scheduled', declineReason: '', createdAt: Date.now() - 2 * DAY,
      history: [h('pending', 'parent', 2), h('scheduled', 'specialist', 1.5)] },
    { id: 'R-1002', type: 'session', childId: 'C-2', specialistId: 'S-2', service: 'rehab', format: 'home',
      date: rehabDay, time: '11:00', note: '',
      status: 'pending', declineReason: '', createdAt: Date.now() - 1 * DAY,
      history: [h('pending', 'parent', 1)] },
    { id: 'R-1003', type: 'session', childId: 'C-2', specialistId: 'S-1', service: 'speech', format: 'home',
      date: nextWorkday(S['S-1'], 4), time: '10:00', note: 'Алғашқы кездесу, бала жаңа адамға бірте-бірте үйренеді.',
      status: 'pending', declineReason: '', createdAt: Date.now() - 0.3 * DAY,
      history: [h('pending', 'parent', 0.3)] },
    { id: 'R-1004', type: 'session', childId: 'C-2', specialistId: 'S-3', service: 'psych', format: 'online',
      date: addDays(t, -6), time: '13:00', note: '',
      status: 'completed', declineReason: '', createdAt: Date.now() - 9 * DAY,
      history: [h('pending', 'parent', 9), h('scheduled', 'specialist', 8), h('in_progress', 'specialist', 6), h('completed', 'specialist', 6)] },
    { id: 'R-1005', type: 'session', childId: 'C-1', specialistId: 'S-4', service: 'defect', format: 'home',
      date: nextWorkday(S['S-4'], 6), time: '09:00', note: '',
      status: 'declined', declineReason: 'Бұл уақытта бос емеспін', declineComment: '', createdAt: Date.now() - 3 * DAY,
      history: [h('pending', 'parent', 3), h('declined', 'specialist', 2.5, 'Бұл уақытта бос емеспін')] },
    { id: 'R-1006', type: 'transport', childId: 'C-2', driverId: 'D-1',
      pickup: 'Үй (демо мекенжай)', destination: '«Қамқор» оңалту орталығы (демо)',
      date: rehabDay, time: '10:15', support: ['wheelchair', 'ramp'], escorts: 1, note: 'Кіреберісте пандус жоқ, көмек керек.',
      status: 'accepted', declineReason: '', createdAt: Date.now() - 1 * DAY,
      history: [h('pending', 'parent', 1), h('accepted', 'driver', 0.6)] },
    { id: 'R-1007', type: 'transport', childId: 'C-1', driverId: null,
      pickup: 'Үй (демо мекенжай)', destination: 'Балалар емханасы (демо)',
      date: addDays(t, 3), time: '09:30', support: ['seat', 'quiet'], escorts: 1, note: '',
      status: 'pending', declineReason: '', createdAt: Date.now() - 0.2 * DAY,
      history: [h('pending', 'parent', 0.2)] },
    { id: 'R-1008', type: 'transport', childId: 'C-2', driverId: 'D-2',
      pickup: 'Үй (демо мекенжай)', destination: 'Арнайы түзету кабинеті (демо)',
      date: addDays(t, -6), time: '12:15', support: ['wheelchair'], escorts: 1, note: '',
      status: 'arrived', declineReason: '', createdAt: Date.now() - 8 * DAY,
      history: [h('pending', 'parent', 8), h('accepted', 'driver', 7), h('on_the_way', 'driver', 6), h('picked_up', 'driver', 6), h('arrived', 'driver', 6)] }
  ];

  // Хабарлама мәтіні көрсету кезінде таңдалған тілде жасалады (store.notificationText)
  const notifications = [
    { id: 'N-1', at: Date.now() - 1.5 * DAY, requestId: 'R-1001', read: true, to: 'scheduled', by: 'specialist', reason: '', comment: '' },
    { id: 'N-2', at: Date.now() - 2.5 * DAY, requestId: 'R-1005', read: true, to: 'declined', by: 'specialist', reason: 'Бұл уақытта бос емеспін', comment: '' },
    { id: 'N-3', at: Date.now() - 0.6 * DAY, requestId: 'R-1006', read: false, to: 'accepted', by: 'driver', reason: '', comment: '' }
  ];

  return {
    version: DATA_VERSION,
    children: [
      { id: 'C-1', name: 'Айсұлу', age: 6, needs: ['speech', 'sensory'], mobility: 'none',
        notes: 'Жаңа ортаға бірте-бірте үйренеді.' },
      { id: 'C-2', name: 'Нұрасыл', age: 9, needs: ['motor', 'learning'], mobility: 'wheelchair',
        notes: 'Сабақты таңертең өткізген ыңғайлы.' }
    ],
    selectedChildId: 'C-1',
    specialists: SPECIALISTS.map((s) => ({ ...s })),
    drivers: DRIVERS.map((d) => ({ ...d })),
    requests,
    notifications,
    session: { specialistId: 'S-1', driverId: 'D-1' },
    counters: { request: 1009, child: 3, notification: 4 }
  };
}

// CARELINK демо — тұрақты анықтамалықтар (қызметтер, күйлер, рұқсат етілген ауысулар).

export const STORAGE_KEY = 'carelink-demo-v1';
export const DATA_VERSION = 2; // 2: хабарламалар мәтін емес, құрылым ретінде сақталады

export const SERVICES = {
  speech: { label: 'Логопед', session: 'Логопедпен сабақ', icon: 'i-steth' },
  rehab:  { label: 'Оңалту (ЕДШ)', session: 'Оңалту сеансы', icon: 'i-heart' },
  psych:  { label: 'Психолог', session: 'Психологпен кездесу', icon: 'i-chat' },
  defect: { label: 'Дефектолог', session: 'Дефектологпен сабақ', icon: 'i-book' },
  sped:   { label: 'Арнайы педагог', session: 'Арнайы педагогпен сабақ', icon: 'i-book' },
  ergo:   { label: 'Эрготерапевт', session: 'Эрготерапия сеансы', icon: 'i-tap' }
};

export const FORMATS = {
  home:   'Үйде',
  center: 'Орталықта',
  online: 'Онлайн'
};

// Күн және ай атаулары dates.js ішінде, тілге сай.
// Мұндағы барлық мәтін — қазақша бастапқы нұсқа; экранда t() арқылы аударылады.

export const CHILD_NEEDS = {
  speech:   'Сөйлеу тілін дамыту',
  motor:    'Қозғалыс белсенділігі',
  focus:    'Зейін және мінез-құлық',
  sensory:  'Сенсорлық сезімталдық',
  learning: 'Оқу дағдылары',
  daily:    'Күнделікті дағдылар'
};

export const MOBILITY = {
  none:       'Арнайы құрал қажет емес',
  wheelchair: 'Мүгедектер арбасы',
  walker:     'Жүруге көмекші құрал',
  assist:     'Ересектің көмегі қажет'
};

export const SUPPORT_NEEDS = {
  wheelchair: 'Арбаға арналған орын',
  ramp:       'Пандус немесе көтергіш',
  seat:       'Балалар орындығы',
  escort:     'Ересек ілесіп жүреді',
  quiet:      'Тыныш орта (сенсорлық сезімталдық)'
};

export const DECLINE_REASONS = [
  'Бұл уақытта бос емеспін',
  'Мекенжай қызмет көрсету аймағынан тыс',
  'Сұрау менің біліктілігіме сәйкес келмейді',
  'Басқа себеп'
];

// Барлық экранда бірдей күй белгілері: мәтін + белгіше + түс (түс жалғыз белгі емес).
export const STATUSES = {
  pending:     { label: 'Күтуде',        tone: 'pending',   icon: 'i-clock' },
  scheduled:   { label: 'Жоспарланды',   tone: 'ok',        icon: 'i-calendar' },
  accepted:    { label: 'Қабылданды',    tone: 'ok',        icon: 'i-check' },
  in_progress: { label: 'Жүріп жатыр',   tone: 'active',    icon: 'i-play' },
  on_the_way:  { label: 'Жолда',         tone: 'active',    icon: 'i-car' },
  picked_up:   { label: 'Бала көлікте',  tone: 'active',    icon: 'i-user' },
  completed:   { label: 'Аяқталды',      tone: 'done',      icon: 'i-check-double' },
  arrived:     { label: 'Жетті',         tone: 'done',      icon: 'i-flag' },
  declined:    { label: 'Қабылданбады',  tone: 'declined',  icon: 'i-x-circle' },
  cancelled:   { label: 'Болдырылмады',  tone: 'cancelled', icon: 'i-slash' }
};

// Бір ғана ауысу кестесі — қарама-қайшы әрекеттерге жол бермейді.
export const TRANSITIONS = {
  session: {
    pending:     ['scheduled', 'declined', 'cancelled'],
    scheduled:   ['in_progress', 'cancelled'],
    in_progress: ['completed'],
    completed: [], declined: [], cancelled: []
  },
  transport: {
    pending:    ['accepted', 'declined', 'cancelled'],
    accepted:   ['on_the_way', 'cancelled'],
    on_the_way: ['picked_up'],
    picked_up:  ['arrived'],
    arrived: [], declined: [], cancelled: []
  }
};

// Әр рөл қандай ауысуды жасай алады
export const ROLE_TRANSITIONS = {
  parent:     { session: { pending: ['cancelled'] }, transport: { pending: ['cancelled'] } },
  specialist: { session: { pending: ['scheduled', 'declined'], scheduled: ['in_progress'], in_progress: ['completed'] } },
  driver:     { transport: { pending: ['accepted', 'declined'], accepted: ['on_the_way'], on_the_way: ['picked_up'], picked_up: ['arrived'] } },
  admin:      null // TRANSITIONS кестесіндегі кез келген рұқсат етілген ауысу
};

// Әрекет батырмаларының мәтіні
export const ACTION_LABELS = {
  scheduled:   'Қабылдау',
  accepted:    'Қабылдау',
  declined:    'Бас тарту',
  cancelled:   'Сұрауды болдырмау',
  in_progress: 'Сабақты бастау',
  completed:   'Аяқталды деп белгілеу',
  on_the_way:  'Жолға шықтым',
  picked_up:   'Баланы көлікке отырғыздым',
  arrived:     'Межелі жерге жеттік'
};

export const ACTIVE_STATUSES = ['pending', 'scheduled', 'accepted', 'in_progress', 'on_the_way', 'picked_up'];
export const DONE_STATUSES = ['completed', 'arrived'];
export const CLOSED_STATUSES = ['completed', 'arrived', 'declined', 'cancelled'];

export const ROLES = {
  parent:     { label: 'Ата-ана',   icon: 'i-heart' },
  specialist: { label: 'Маман',     icon: 'i-steth' },
  driver:     { label: 'Жүргізуші', icon: 'i-car' },
  admin:      { label: 'Әкімші',    icon: 'i-shield' }
};

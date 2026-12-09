/* CARELINK — сайт скрипті. Тәуелділіктері жоқ. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Байланыс баптаулары.
     Ресми байланыс арналары дайын болғанда, осында толтырыңыз.
     Бос қалса, сайт «әзірге жарияланбаған» деген хабарламаны көрсетеді.
     ------------------------------------------------------------------ */
  var CONTACT = {
    email: '',     // мысалы: 'hello@example.kz'
    telegram: ''   // мысалы: 'https://t.me/username'
  };

  /* ------------------------------------------------------------------
     Тіл: бет <html lang="ru"> болса — орысша (ru.html), әйтпесе қазақша.
     Таңдау демо қосымша да сол тілде ашылуы үшін сақталады.
     ------------------------------------------------------------------ */
  var LANG = document.documentElement.lang === 'ru' ? 'ru' : 'kk';
  try { window.localStorage.setItem('carelink-lang', LANG); } catch (e) { /* сақтау мүмкін емес */ }
  var RU = {
    'Мәзірді жабу': 'Закрыть меню',
    'Мәзірді ашу': 'Открыть меню',
    'Жіберілді': 'Отправлено',
    'Қаралуда': 'На рассмотрении',
    'Бекітілді': 'Подтверждено',
    'Жүріп жатыр': 'Идёт',
    'Аяқталды': 'Завершено',
    'Логопед сабағы': 'Занятие с логопедом',
    'Үйде · Сәрсенбі, 15:00': 'На дому · Среда, 15:00',
    'Логопед (демо профиль)': 'Логопед (демо-профиль)',
    'Сұрау жіберілді': 'Заявка отправлена',
    'Маман бекітілді': 'Специалист назначен',
    'Сабақ жүріп жатыр': 'Занятие идёт',
    'Сабақ аяқталды': 'Занятие завершено',
    'Сұрау жүйеге түсті. Әкімші оны жақын арада қарайды.': 'Заявка поступила в систему. Администратор скоро её рассмотрит.',
    'Сұрау қаралып жатыр: сәйкес маман ізделуде.': 'Заявка на рассмотрении: подбирается подходящий специалист.',
    'Маман бекітілді. Ата-анаға хабарлама жіберілді.': 'Специалист назначен. Родителю отправлено уведомление.',
    'Маман келді, сабақ жүріп жатыр.': 'Специалист пришёл, занятие идёт.',
    'Сабақ аяқталды. Маман қысқа белгі қалдырды, ата-ана пікір жаза алады.': 'Занятие завершено. Специалист оставил короткую заметку, родитель может написать отзыв.',
    'Үйдегі оңалту сеансы': 'Сеанс реабилитации на дому',
    'Үйде · Жұма, 11:00': 'На дому · Пятница, 11:00',
    'Оңалту маманы (демо профиль)': 'Специалист по реабилитации (демо-профиль)',
    'Сеанс жүріп жатыр': 'Сеанс идёт',
    'Сеанс аяқталды': 'Сеанс завершён',
    'Сұрау қаралып жатыр: баланың қажеттілігіне сай маман ізделуде.': 'Заявка на рассмотрении: подбирается специалист с учётом потребностей ребёнка.',
    'Сеанс жүріп жатыр.': 'Сеанс идёт.',
    'Сеанс аяқталды. Келесі сеанс кестеге қосылуы мүмкін.': 'Сеанс завершён. Следующий сеанс можно добавить в расписание.',
    'Қолжетімді көлік': 'Доступный транспорт',
    'Үйден оңалту орталығына · Сенбі, 09:30': 'Из дома в реабилитационный центр · Суббота, 09:30',
    'Жүргізуші (демо профиль)': 'Водитель (демо-профиль)',
    'Арбаға арналған пандус қажет': 'Нужен пандус для коляски',
    'Жүргізуші бекітілді': 'Водитель назначен',
    'Сапар жүріп жатыр': 'Поездка идёт',
    'Бала жеткізілді': 'Ребёнок доставлен',
    'Сұрау қаралып жатыр: қажетті жабдығы бар көлік ізделуде.': 'Заявка на рассмотрении: подбирается машина с нужным оборудованием.',
    'Жүргізуші бекітілді. Ата-анаға хабарлама жіберілді.': 'Водитель назначен. Родителю отправлено уведомление.',
    'Сапар басталды. Демода көліктің орны көрсетілмейді — тек сапар күйі жаңарады.': 'Поездка началась. В демо местоположение машины не показывается — обновляется только статус.',
    'Бала орталыққа жеткізілді. Ата-ана хабарлама алды.': 'Ребёнок доставлен в центр. Родитель получил уведомление.',
    'Әлі бекітілмеген': 'Пока не назначен',
    'Қазіргі кезең': 'Текущий этап',
    'Барлық кезең көрсетілді ': 'Все этапы показаны ',
    'Келесі кезеңді көрсету ': 'Показать следующий этап ',
    'Байланыс деректері жақында қосылады': 'Контактные данные скоро появятся'
  };
  function tr(s) { return LANG === 'ru' && RU[s] ? RU[s] : s; }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Тақырып жолағы және мобильді мәзір ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? tr('Мәзірді жабу') : tr('Мәзірді ашу');
    nav.classList.toggle('is-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 1040px)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Белсенді бөлімді мәзірде белгілеу ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav ul a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var link = byId[entry.target.id];
        navLinks.forEach(function (l) { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
        if (link) {
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (el) { sectionObserver.observe(el); });
  }

  /* ---------- Бөлімдердің біртіндеп пайда болуы ---------- */
  var reveals = document.querySelectorAll('.reveal');
  function finishReveal(el) {
    el.addEventListener('transitionend', function handler(e) {
      if (e.target !== el || e.propertyName !== 'opacity') return;
      el.removeEventListener('transitionend', handler);
      el.classList.remove('reveal', 'is-in');
    });
  }
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach(function (el) { el.classList.remove('reveal'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        finishReveal(entry.target);
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- Рөлдер қойындылары ---------- */
  var tablist = document.querySelector('.role-tabs');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });

    function selectTab(index, focus) {
      tabs.forEach(function (tab, i) {
        var active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
        if (active) {
          panels[i].classList.remove('is-entering');
          void panels[i].offsetWidth; // анимацияны қайта бастау
          panels[i].classList.add('is-entering');
        }
      });
      if (focus) tabs[index].focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); selectTab(next, true); }
      });
    });
    // JS жоқ кезде барлық панель көрінеді; JS бар кезде біріншісін ғана көрсетеміз.
    panels.forEach(function (p, i) { p.hidden = i !== 0; });
  }

  /* ---------- Демо: қызмет күйі ---------- */
  var demo = document.querySelector('[data-demo]');
  if (demo) {
    var STATUS = [
      { label: tr('Жіберілді'), cls: 'pill-sent' },
      { label: tr('Қаралуда'), cls: 'pill-review' },
      { label: tr('Бекітілді'), cls: 'pill-ok' },
      { label: tr('Жүріп жатыр'), cls: 'pill-live' },
      { label: tr('Аяқталды'), cls: 'pill-done' }
    ];

    // Барлық деректер ойдан құрастырылған — бұл тек көрсетілім.
    var REQUESTS = [
      {
        id: 'speech',
        title: tr('Логопед сабағы'),
        icon: 'i-steth', tone: 'ic-teal',
        meta: tr('Үйде · Сәрсенбі, 15:00'),
        person: tr('Логопед (демо профиль)'),
        extra: '',
        map: false,
        step: 2,
        steps: [tr('Сұрау жіберілді'), tr('Қаралуда'), tr('Маман бекітілді'), tr('Сабақ жүріп жатыр'), tr('Сабақ аяқталды')],
        hints: [
          tr('Сұрау жүйеге түсті. Әкімші оны жақын арада қарайды.'),
          tr('Сұрау қаралып жатыр: сәйкес маман ізделуде.'),
          tr('Маман бекітілді. Ата-анаға хабарлама жіберілді.'),
          tr('Маман келді, сабақ жүріп жатыр.'),
          tr('Сабақ аяқталды. Маман қысқа белгі қалдырды, ата-ана пікір жаза алады.')
        ]
      },
      {
        id: 'rehab',
        title: tr('Үйдегі оңалту сеансы'),
        icon: 'i-home', tone: 'ic-lilac',
        meta: tr('Үйде · Жұма, 11:00'),
        person: tr('Оңалту маманы (демо профиль)'),
        extra: '',
        map: false,
        step: 1,
        steps: [tr('Сұрау жіберілді'), tr('Қаралуда'), tr('Маман бекітілді'), tr('Сеанс жүріп жатыр'), tr('Сеанс аяқталды')],
        hints: [
          tr('Сұрау жүйеге түсті. Әкімші оны жақын арада қарайды.'),
          tr('Сұрау қаралып жатыр: баланың қажеттілігіне сай маман ізделуде.'),
          tr('Маман бекітілді. Ата-анаға хабарлама жіберілді.'),
          tr('Сеанс жүріп жатыр.'),
          tr('Сеанс аяқталды. Келесі сеанс кестеге қосылуы мүмкін.')
        ]
      },
      {
        id: 'ride',
        title: tr('Қолжетімді көлік'),
        icon: 'i-car', tone: 'ic-peach',
        meta: tr('Үйден оңалту орталығына · Сенбі, 09:30'),
        person: tr('Жүргізуші (демо профиль)'),
        extra: tr('Арбаға арналған пандус қажет'),
        map: true,
        step: 0,
        steps: [tr('Сұрау жіберілді'), tr('Қаралуда'), tr('Жүргізуші бекітілді'), tr('Сапар жүріп жатыр'), tr('Бала жеткізілді')],
        hints: [
          tr('Сұрау жүйеге түсті. Әкімші оны жақын арада қарайды.'),
          tr('Сұрау қаралып жатыр: қажетті жабдығы бар көлік ізделуде.'),
          tr('Жүргізуші бекітілді. Ата-анаға хабарлама жіберілді.'),
          tr('Сапар басталды. Демода көліктің орны көрсетілмейді — тек сапар күйі жаңарады.'),
          tr('Бала орталыққа жеткізілді. Ата-ана хабарлама алды.')
        ]
      }
    ];
    var initialSteps = REQUESTS.map(function (r) { return r.step; });
    var current = 0;

    var list = demo.querySelector('.demo-list');
    var el = {
      title: demo.querySelector('[data-d-title]'),
      meta: demo.querySelector('[data-d-meta]'),
      pill: demo.querySelector('[data-d-pill]'),
      person: demo.querySelector('[data-d-person]'),
      extraWrap: demo.querySelector('[data-d-extra-wrap]'),
      extra: demo.querySelector('[data-d-extra]'),
      timeline: demo.querySelector('[data-d-timeline]'),
      map: demo.querySelector('[data-d-map]'),
      hint: demo.querySelector('[data-d-hint]'),
      next: demo.querySelector('[data-d-next]'),
      reset: demo.querySelector('[data-d-reset]'),
      live: demo.querySelector('[data-d-live]')
    };

    function svgIcon(id) {
      return '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
    }

    function renderList() {
      list.innerHTML = REQUESTS.map(function (r, i) {
        var s = STATUS[r.step];
        return '<button type="button" class="demo-item" data-index="' + i + '" aria-pressed="' + (i === current) + '">' +
          '<span class="mock-ic ' + r.tone + '">' + svgIcon(r.icon) + '</span>' +
          '<span class="demo-item-title">' + r.title + '</span>' +
          '<span class="demo-item-meta"><span class="pill ' + s.cls + '">' + s.label + '</span></span>' +
          '</button>';
      }).join('');
    }

    function renderDetail(announce) {
      var r = REQUESTS[current];
      var s = STATUS[r.step];
      el.title.textContent = r.title;
      el.meta.textContent = r.meta;
      el.pill.className = 'pill ' + s.cls;
      el.pill.textContent = s.label;
      el.person.textContent = r.step >= 2 ? r.person : tr('Әлі бекітілмеген');
      el.extraWrap.hidden = !r.extra;
      el.extra.textContent = r.extra;

      el.timeline.innerHTML = r.steps.map(function (label, i) {
        var state = i < r.step ? 'is-done' : (i === r.step ? (i === r.steps.length - 1 ? 'is-done' : 'is-current') : '');
        var sub = i === r.step ? '<span class="tl-sub">' + tr('Қазіргі кезең') + '</span>' : '';
        return '<li class="tl-step ' + state + '"' + (i === r.step ? ' aria-current="step"' : '') + '>' +
          '<span class="tl-dot">' + svgIcon('i-check') + '</span>' +
          '<span class="tl-label">' + label + sub + '</span></li>';
      }).join('');

      el.map.hidden = !r.map;

      el.hint.textContent = r.hints[r.step];
      el.hint.classList.remove('is-changing');
      void el.hint.offsetWidth;
      el.hint.classList.add('is-changing');

      var atEnd = r.step >= r.steps.length - 1;
      el.next.disabled = atEnd;
      el.next.firstChild.textContent = atEnd ? tr('Барлық кезең көрсетілді ') : tr('Келесі кезеңді көрсету ');

      if (announce) el.live.textContent = r.title + ': ' + r.steps[r.step] + '. ' + r.hints[r.step];
    }

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.demo-item');
      if (!btn) return;
      current = Number(btn.getAttribute('data-index'));
      renderList();
      renderDetail(true);
      list.querySelector('[data-index="' + current + '"]').focus();
      // Телефонда толық мәлімет тізімнің астында тұрады — соған жылжимыз
      if (window.matchMedia('(max-width: 899px)').matches) {
        demo.querySelector('.demo-detail').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      }
    });

    el.next.addEventListener('click', function () {
      var r = REQUESTS[current];
      if (r.step < r.steps.length - 1) r.step += 1;
      renderList();
      renderDetail(true);
      if (el.next.disabled) el.reset.focus();
    });

    el.reset.addEventListener('click', function () {
      REQUESTS.forEach(function (r, i) { r.step = initialSteps[i]; });
      REQUESTS[current].step = 0;
      renderList();
      renderDetail(true);
    });

    renderList();
    renderDetail(false);
  }

  /* ---------- Байланыс ---------- */
  var actions = document.querySelector('[data-contact-actions]');
  if (actions) {
    var html = '';
    if (CONTACT.email) {
      html += '<a class="btn btn-light btn-lg" href="mailto:' + encodeURI(CONTACT.email) + '">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-mail"/></svg>' + CONTACT.email + '</a>';
    }
    if (CONTACT.telegram) {
      html += '<a class="btn btn-light btn-lg" href="' + encodeURI(CONTACT.telegram) + '" target="_blank" rel="noopener">Telegram</a>';
    }
    if (html) {
      actions.innerHTML = html;
      document.querySelector('[data-contact-empty]').hidden = true;
      document.querySelector('[data-contact-filled]').hidden = false;
    } else {
      actions.innerHTML = '<p class="contact-placeholder">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>' +
        tr('Байланыс деректері жақында қосылады') + '</p>';
    }
  }

  /* ---------- Жыл ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();

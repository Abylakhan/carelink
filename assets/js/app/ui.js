// Ортақ интерфейс көмекшілері: қауіпсіз HTML, белгішелер, күй белгілері, хабарламалар, диалогтар, формалар.
import { STATUSES } from './config.js';
import { t, fieldsToFixText } from './i18n.js';

/* ---------- Қауіпсіз HTML ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));

/** Ескерту: true/false бос жолға айналады — атрибут үшін String(...) қолданыңыз. */
function fmt(v) {
  if (v == null || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(fmt).join('');
  if (v instanceof Raw) return v.s;
  return esc(v);
}

/** Тегтелген шаблон: барлық мәндер автоматты түрде экрандалады, raw() немесе html`` нәтижесінен басқа. */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => { out += s; if (i < vals.length) out += fmt(vals[i]); });
  return new Raw(out);
}

export const icon = (id, cls = '') => raw('<svg class="icon ' + cls + '" aria-hidden="true"><use href="#' + id + '"/></svg>');

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Күй белгісі (мәтін + белгіше + түс) ---------- */
export function statusBadge(status) {
  const s = STATUSES[status];
  if (!s) return '';
  return html`<span class="status status-${s.tone}">${icon(s.icon)}<span>${t(s.label)}</span></span>`;
}

/* ---------- Бос күй ---------- */
export function emptyState({ iconId = 'i-list', title, text = '', action = '' }) {
  return html`<div class="empty">
    <span class="empty-ic">${icon(iconId)}</span>
    <h3>${title}</h3>
    ${text ? html`<p>${text}</p>` : ''}
    ${action ? html`<div class="empty-action">${action}</div>` : ''}
  </div>`;
}

/* ---------- Қысқа хабарламалар (toast) ---------- */
export function toast(message, tone = 'success') {
  const box = document.getElementById('toasts');
  if (!box) return;
  const ic = { success: 'i-check', error: 'i-alert', info: 'i-info' }[tone] || 'i-info';
  const el = document.createElement('div');
  el.className = 'toast toast-' + tone;
  el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  el.innerHTML = String(html`${icon(ic)}<p>${message}</p>
    <button type="button" class="toast-close" aria-label="${t('Хабарламаны жабу')}">${icon('i-close')}</button>`);
  const remove = () => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), reducedMotion() ? 0 : 200);
  };
  el.querySelector('.toast-close').addEventListener('click', remove);
  box.appendChild(el);
  // Бір уақытта ең көбі 3 хабарлама көрсетеміз
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(remove, tone === 'error' ? 7000 : 4500);
}

/* ---------- Диалог ---------- */
function dialogEl() {
  return document.getElementById('app-dialog');
}

/**
 * Жалпы диалог. body — HTML. onSubmit(form) → true (жабу) / {errors} / false.
 * Promise нәтижесі: onSubmit қайтарған мән немесе бас тартылса null.
 */
export function openDialog({ title, description = '', body = '', submitLabel = t('Сақтау'), cancelLabel = t('Болдырмау'), tone = 'primary', onSubmit, onOpen }) {
  const dlg = dialogEl();
  const opener = document.activeElement;
  return new Promise((resolve) => {
    dlg.innerHTML = String(html`
      <form method="dialog" class="dialog-form" novalidate>
        <div class="dialog-head">
          <h2 id="dialog-title">${title}</h2>
          <button type="button" class="icon-btn" data-dialog-close aria-label="${t('Жабу')}">${icon('i-close')}</button>
        </div>
        ${description ? html`<p class="dialog-desc" id="dialog-desc">${description}</p>` : ''}
        <div class="form-errors" role="alert" hidden></div>
        <div class="dialog-body">${raw(String(body))}</div>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" data-dialog-close>${cancelLabel}</button>
          <button type="submit" class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}">${submitLabel}</button>
        </div>
      </form>`);
    dlg.setAttribute('aria-labelledby', 'dialog-title');
    if (description) dlg.setAttribute('aria-describedby', 'dialog-desc'); else dlg.removeAttribute('aria-describedby');
    const form = dlg.querySelector('form');
    let result = null;

    const close = () => { if (dlg.open) dlg.close(); };
    dlg.querySelectorAll('[data-dialog-close]').forEach((b) => b.addEventListener('click', close));
    dlg.addEventListener('close', function onClose() {
      dlg.removeEventListener('close', onClose);
      dlg.innerHTML = '';
      // Ашқан батырма қайта сызылып кетсе, фокусты бет тақырыбына қайтарамыз
      if (opener && document.contains(opener)) opener.focus();
      else document.querySelector('[data-page-title]')?.focus({ preventScroll: true });
      resolve(result);
    });
    // Фонды басқанда жабу
    dlg.onclick = (e) => { if (e.target === dlg) close(); };
    bindLiveClear(form);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      setBusy(btn, true);
      try {
        const out = onSubmit ? await onSubmit(form) : true;
        if (out && out.errors) { showErrors(form, out.errors); return; }
        if (out === false) return;
        result = out;
        close();
      } catch (err) {
        showErrors(form, { _form: err.message || t('Белгісіз қате орын алды.') });
      } finally {
        setBusy(btn, false);
      }
    });

    dlg.showModal();
    if (onOpen) onOpen(form);
    const first = form.querySelector('.dialog-body input, .dialog-body select, .dialog-body textarea');
    (first || form.querySelector('[type="submit"]')).focus();
  });
}

/** Растау диалогы. true — расталды. */
export async function confirmDialog({ title, text, confirmLabel = t('Растау'), cancelLabel = t('Болдырмау'), tone = 'primary' }) {
  const out = await openDialog({
    title, description: text, submitLabel: confirmLabel, cancelLabel, tone,
    onSubmit: () => true
  });
  return out === true;
}

/* ---------- Батырманың жүктелу күйі ---------- */
export function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  btn.classList.toggle('is-busy', busy);
  btn.setAttribute('aria-busy', String(busy));
}

/* ---------- Форма өрістері ---------- */
const fid = (name) => 'f-' + name;

function fieldWrap(name, label, control, { hint = '', required = false, optional = false } = {}) {
  return html`<div class="field" data-field="${name}">
    <label for="${fid(name)}">${label}${required ? html` <span class="req" aria-hidden="true">*</span>` : ''}${optional ? html` <span class="opt">${t('(міндетті емес)')}</span>` : ''}</label>
    ${hint ? html`<p class="hint" id="${fid(name)}-hint">${hint}</p>` : ''}
    ${control}
    <p class="field-error" id="${fid(name)}-err" hidden></p>
  </div>`;
}

function describedBy(name, hint) {
  return hint ? fid(name) + '-hint' : '';
}

export function textField({ name, label, value = '', type = 'text', required = false, optional = false, hint = '', attrs = '' }) {
  const control = html`<input id="${fid(name)}" name="${name}" type="${type}" value="${value}" ${required ? raw('required aria-required="true"') : ''} ${describedBy(name, hint) ? raw('aria-describedby="' + describedBy(name, hint) + '"') : ''} ${raw(attrs)}>`;
  return fieldWrap(name, label, control, { hint, required, optional });
}

export function selectField({ name, label, options, value = '', required = false, hint = '', placeholder = '', attrs = '' }) {
  const opts = options.map(([v, l, disabled]) => html`<option value="${v}" ${String(v) === String(value) ? raw('selected') : ''} ${disabled ? raw('disabled') : ''}>${l}</option>`);
  const control = html`<select id="${fid(name)}" name="${name}" ${required ? raw('required aria-required="true"') : ''} ${describedBy(name, hint) ? raw('aria-describedby="' + describedBy(name, hint) + '"') : ''} ${raw(attrs)}>
    ${placeholder ? html`<option value="">${placeholder}</option>` : ''}${opts}</select>`;
  return fieldWrap(name, label, control, { hint, required });
}

export function textareaField({ name, label, value = '', hint = '', optional = true, max = 300 }) {
  const control = html`<textarea id="${fid(name)}" name="${name}" rows="3" maxlength="${max}" ${describedBy(name, hint) ? raw('aria-describedby="' + describedBy(name, hint) + '"') : ''}>${value}</textarea>`;
  return fieldWrap(name, label, control, { hint, optional });
}

export function checkboxGroup({ name, legend, options, values = [], hint = '' }) {
  return html`<fieldset class="field checks" data-field="${name}">
    <legend>${legend} <span class="opt">${t('(міндетті емес)')}</span></legend>
    ${hint ? html`<p class="hint">${hint}</p>` : ''}
    <div class="check-grid">
      ${options.map(([v, l]) => html`<label class="check">
        <input type="checkbox" name="${name}" value="${v}" ${values.includes(v) ? raw('checked') : ''}>
        <span class="check-box" aria-hidden="true">${icon('i-check')}</span><span>${l}</span></label>`)}
    </div>
  </fieldset>`;
}

export function radioGroup({ name, legend, options, value = '' }) {
  return html`<fieldset class="field radios" data-field="${name}">
    <legend>${legend} <span class="req" aria-hidden="true">*</span></legend>
    <div class="radio-list">
      ${options.map(([v, l]) => html`<label class="radio">
        <input type="radio" name="${name}" value="${v}" ${String(v) === String(value) ? raw('checked') : ''}>
        <span>${l}</span></label>`)}
    </div>
    <p class="field-error" id="${fid(name)}-err" hidden></p>
  </fieldset>`;
}

/** Форма мәндерін нысанға жинау (бір атаулы checkbox-тар — массив) */
export function readForm(form) {
  const data = {};
  const fd = new FormData(form);
  form.querySelectorAll('input[type="checkbox"]').forEach((c) => { data[c.name] = data[c.name] || []; });
  for (const [k, v] of fd.entries()) {
    const el = form.elements[k];
    const isMulti = el && (el instanceof RadioNodeList ? el[0]?.type === 'checkbox' : el.type === 'checkbox');
    if (isMulti) (data[k] = data[k] || []).push(v);
    else data[k] = typeof v === 'string' ? v : '';
  }
  return data;
}

/** Қателерді өрістердің қасында және жоғарғы жиынтықта көрсету */
export function showErrors(form, errors) {
  clearErrors(form);
  const keys = Object.keys(errors);
  const summary = form.querySelector('.form-errors');
  let firstControl = null;
  keys.forEach((k) => {
    if (k === '_form') return;
    const wrap = form.querySelector('[data-field="' + k + '"]');
    if (!wrap) return;
    wrap.classList.add('has-error');
    const err = wrap.querySelector('.field-error');
    if (err) { err.hidden = false; err.innerHTML = String(html`${icon('i-alert')}<span>${errors[k]}</span>`); }
    const control = wrap.querySelector('input, select, textarea');
    if (control) {
      control.setAttribute('aria-invalid', 'true');
      const ids = new Set((control.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      if (err) ids.add(err.id);
      control.setAttribute('aria-describedby', Array.from(ids).join(' '));
      if (!firstControl) firstControl = control;
    }
  });
  if (summary) {
    const count = keys.filter((k) => k !== '_form').length;
    const msg = errors._form || fieldsToFixText(count);
    summary.hidden = false;
    summary.innerHTML = String(html`${icon('i-alert')}<span>${msg}</span>`);
  }
  if (firstControl) firstControl.focus();
  else if (summary) summary.focus?.();
}

export function clearErrors(form, only) {
  const wraps = only ? [form.querySelector('[data-field="' + only + '"]')].filter(Boolean) : form.querySelectorAll('.has-error');
  wraps.forEach((wrap) => {
    wrap.classList.remove('has-error');
    const err = wrap.querySelector('.field-error');
    if (err) { err.hidden = true; err.textContent = ''; }
    wrap.querySelectorAll('[aria-invalid]').forEach((c) => {
      c.removeAttribute('aria-invalid');
      if (err) {
        const ids = (c.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== err.id);
        if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
      }
    });
  });
  if (!only || !form.querySelector('.has-error')) {
    const summary = form.querySelector('.form-errors');
    if (summary) { summary.hidden = true; summary.textContent = ''; }
  }
}

/** Өріс өзгергенде оның қатесін бірден тазалау */
export function bindLiveClear(form) {
  const handler = (e) => {
    const wrap = e.target.closest('[data-field]');
    if (wrap && wrap.classList.contains('has-error')) clearErrors(form, wrap.dataset.field);
    form.dataset.dirty = '1';
  };
  form.addEventListener('input', handler);
  form.addEventListener('change', handler);
}

/** Беттің тақырыбы */
export function pageHead({ title, lead = '', back = '', actions = '' }) {
  return html`<div class="page-head">
    ${back ? html`<a class="back-link" href="${back}">${icon('i-arrow-left')}${t('Артқа')}</a>` : ''}
    <div class="page-head-row">
      <div>
        <h1 tabindex="-1" data-page-title>${title}</h1>
        ${lead ? html`<p class="page-lead">${lead}</p>` : ''}
      </div>
      ${actions ? html`<div class="page-actions">${actions}</div>` : ''}
    </div>
  </div>`;
}

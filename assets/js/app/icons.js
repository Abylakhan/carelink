// SVG белгішелер жиынтығы (сызықтық, 24×24). Қосымша жүктелгенде бір рет қосылады.
const P = {
  'i-search': '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  'i-calendar': '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  'i-car': '<path d="M3 16.5V10a2 2 0 0 1 2-2h9.5l4 4H19a2 2 0 0 1 2 2v2.5"/><circle cx="7.5" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9.5 17H15M3 16.5V17h2.5M19 17h2v-.5"/>',
  'i-grid': '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  'i-user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  'i-users': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  'i-home': '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  'i-book': '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M8 7h7"/>',
  'i-steth': '<path d="M6 3H5v6a5 5 0 0 0 10 0V3h-1"/><path d="M10 14v1.5a5 5 0 0 0 10 0V13"/><circle cx="20" cy="11" r="2"/>',
  'i-shield': '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  'i-lock': '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  'i-eye': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'i-check': '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'i-check-double': '<path d="m2.5 12.5 4.5 4.5 9-9.5"/><path d="m12 16.5.5.5 9-9.5"/>',
  'i-clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'i-arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'i-arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  'i-chevron': '<path d="m9 6 6 6-6 6"/>',
  'i-heart': '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  'i-tap': '<path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V12m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.9-2.6l-2.3-3.3a1.6 1.6 0 0 1 2.5-2L9 15"/>',
  'i-chat': '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  'i-info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  'i-alert': '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  'i-refresh': '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  'i-menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
  'i-close': '<path d="M6 6l12 12M18 6 6 18"/>',
  'i-flag': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  'i-play': '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5 3.5-5 3.5z"/>',
  'i-x-circle': '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  'i-slash': '<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12"/>',
  'i-bell': '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  'i-plus': '<path d="M12 5v14M5 12h14"/>',
  'i-edit': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  'i-pin': '<path d="M12 21s-6-5.7-6-11a6 6 0 0 1 12 0c0 5.3-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  'i-route': '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  'i-filter': '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
  'i-list': '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  'i-chart': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  'i-access': '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5c2.3.7 4.6 1 7 1s4.7-.3 7-1M12 9.5V14m0 0-3 6.5m3-6.5 3 6.5"/>'
};

export function injectIcons() {
  if (document.getElementById('cl-sprite')) return;
  const symbols = Object.entries(P)
    .map(([id, d]) => '<symbol id="' + id + '" viewBox="0 0 24 24">' + d + '</symbol>')
    .join('');
  const wrap = document.createElement('div');
  wrap.innerHTML = '<svg id="cl-sprite" class="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' + symbols + '</svg>';
  document.body.prepend(wrap.firstChild);
}

// Ойдан құрастырылған мамандар мен жүргізушілерге арналған иллюстрациялық аватарлар.
// Нақты адамдардың фотосы емес — SVG кодпен салынады. Белгісіз адамға бас әріп көрсетіледі.
import { html, raw } from './ui.js';

const PEOPLE = {
  'S-1': { hair: 'bob',      hairColor: '#3B2A23', skin: '#F1C7A5', coat: true,  shirt: '#0E6B66', bg: '#DDEFEB', steth: true },
  'S-2': { hair: 'short',    hairColor: '#2B211C', skin: '#E2B08B', clothes: '#2F7D9B', bg: '#E1ECF6', beard: true },
  'S-3': { hair: 'long',     hairColor: '#5A3A2B', skin: '#F3CFB0', coat: true,  shirt: '#7D6BC2', bg: '#ECE8F8', glasses: true },
  'S-4': { hair: 'short',    hairColor: '#1F1A17', skin: '#D9A880', clothes: '#6D5B4E', bg: '#FCE8DC', glasses: true },
  'S-5': { hair: 'bun',      hairColor: '#4A3328', skin: '#EFC09C', clothes: '#E58A5F', bg: '#FDF1D3' },
  'S-6': { hair: 'hijab',    scarf: '#6FAE9F',    skin: '#F0C6A4', coat: true,  shirt: '#0E6B66', bg: '#DDEFEB', steth: true },
  'D-1': { hair: 'short',    hairColor: '#3A322D', skin: '#D59F78', clothes: '#36536B', bg: '#E1ECF6', beard: true, grey: true },
  'D-2': { hair: 'ponytail', hairColor: '#2E2220', skin: '#F2CBAA', clothes: '#9C4A3B', bg: '#FBE6E4' }
};

let uid = 0;

/** Түсті күңгірттеу (көлеңке үшін) */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function hairBack(p) {
  const fill = p.hairColor;
  switch (p.hair) {
    case 'long': return `<path d="M37 54C35 30 47 22 60 22C74 22 86 30 83 54L86 90C80 94 72 92 70 86L50 86C48 92 40 94 34 90Z" fill="${fill}"/>`;
    case 'bob': return `<path d="M37 56C35 32 47 23 60 23C74 23 85 32 83 56C84 67 82 75 77 80L43 80C38 75 36 67 37 56Z" fill="${fill}"/>`;
    case 'ponytail': return `<path d="M77 40C93 44 95 70 85 86C83 72 81 60 75 50Z" fill="${fill}"/>`;
    default: return '';
  }
}

function hairFront(p) {
  const fill = p.hairColor;
  switch (p.hair) {
    case 'short': return `<path d="M40 53C37 34 48 26 60 26C72 26 83 34 80 53C77 44 70 38 60 38C50 38 43 44 40 53Z" fill="${fill}"/>` +
      (p.grey ? `<path d="M44 40C50 33 70 33 76 40" stroke="#B9B2AC" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>` : '');
    case 'bun': return `<circle cx="60" cy="22" r="8.5" fill="${fill}"/><path d="M40 52C38 34 49 27 60 27C71 27 82 34 80 52C76 43 69 39 60 39C51 39 44 43 40 52Z" fill="${fill}"/>`;
    case 'hijab': return `<path d="M41.5 44C47 33.5 73 33.5 78.5 44" stroke="${shade(p.scarf, 0.82)}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    default: return `<path d="M40 52C38 33 49 25 61 26C74 27 83 36 80 52C74 44 66 38 56 40C49 41 44 45 40 52Z" fill="${fill}"/>`;
  }
}

function body(p) {
  if (p.coat) {
    return `<path d="M12 120C14 96 34 86 60 86C86 86 106 96 108 120Z" fill="#F8FBFB" stroke="#D8E3E4" stroke-width="1.5"/>
      <path d="M50 86L60 104L70 86Z" fill="${p.shirt}"/>
      <path d="M50 86L57 102M70 86L63 102" stroke="#CFDCDD" stroke-width="1.6" fill="none"/>`;
  }
  return `<path d="M12 120C14 96 34 86 60 86C86 86 106 96 108 120Z" fill="${p.clothes}"/>
    <path d="M50 86Q60 96 70 86" fill="${shade(p.clothes, 0.8)}"/>`;
}

function svgFor(p) {
  const id = 'av' + (++uid);
  const skinShade = shade(p.skin, 0.88);
  const hijab = p.hair === 'hijab';
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" focusable="false">
    <defs><clipPath id="${id}"><circle cx="60" cy="60" r="60"/></clipPath></defs>
    <g clip-path="url(#${id})">
      <rect width="120" height="120" fill="${p.bg}"/>
      <circle cx="96" cy="22" r="30" fill="#fff" opacity=".35"/>
      ${hijab ? '' : hairBack(p)}
      ${body(p)}
      <path d="M51 70L51 86Q60 93 69 86L69 70Z" fill="${skinShade}"/>
      ${hijab ? `<path d="M60 21C79 21 89 36 89 56C89 72 84 84 94 99L26 99C36 84 31 72 31 56C31 36 41 21 60 21Z" fill="${p.scarf}"/>` : ''}
      ${hijab ? '' : `<circle cx="40.5" cy="57" r="4.2" fill="${p.skin}"/><circle cx="79.5" cy="57" r="4.2" fill="${p.skin}"/>`}
      <ellipse cx="60" cy="55" rx="${hijab ? 18 : 19.5}" ry="${hijab ? 21 : 22.5}" fill="${p.skin}"/>
      ${p.beard ? `<path d="M41 58C42 76 51 83 60 83C69 83 78 76 79 58C76 69 70 72 60 72C50 72 44 69 41 58Z" fill="${p.hairColor}" opacity=".92"/>` : ''}
      <circle cx="49" cy="64.5" r="3.6" fill="#F08F7A" opacity=".28"/><circle cx="71" cy="64.5" r="3.6" fill="#F08F7A" opacity=".28"/>
      <path d="M48.5 50.5Q52.5 48.4 56 50M64 50Q67.5 48.4 71.5 50.5" stroke="${p.hairColor || shade(p.scarf, 0.5)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="52.5" cy="57" r="2.3" fill="#2A2522"/><circle cx="67.5" cy="57" r="2.3" fill="#2A2522"/>
      <circle cx="53.2" cy="56.3" r=".7" fill="#fff"/><circle cx="68.2" cy="56.3" r=".7" fill="#fff"/>
      <path d="M60 59Q58.6 63 60.8 63.6" stroke="${shade(p.skin, 0.75)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M54.5 67Q60 71.5 65.5 67" stroke="${p.beard ? '#F3D9CF' : '#9A4F45'}" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${hairFront(p)}
      ${p.glasses ? `<g stroke="#3A3A3A" stroke-width="1.6" fill="#fff" fill-opacity=".12"><circle cx="52.5" cy="57" r="5.8"/><circle cx="67.5" cy="57" r="5.8"/></g><path d="M58.3 57H61.7" stroke="#3A3A3A" stroke-width="1.6"/>` : ''}
      ${p.steth ? `<path d="M50 88C47 100 55 107 60 107C65 107 72 101 70 88" stroke="#5B6770" stroke-width="2" fill="none"/><circle cx="60" cy="107" r="3.2" fill="#9AA7AE"/>` : ''}
    </g>
  </svg>`;
}

/**
 * Аватар элементі. size: sm | md | lg | xl. Аты қасында жазылатындықтан, экран оқу құралдарынан жасырылады.
 */
export function avatar(person, size = 'md') {
  const p = person && PEOPLE[person.id];
  if (!p) {
    return html`<span class="avatar avatar-${size}" aria-hidden="true">${(person?.name || '?').charAt(0)}</span>`;
  }
  return html`<span class="avatar-img avatar-${size}" aria-hidden="true">${raw(svgFor(p))}</span>`;
}

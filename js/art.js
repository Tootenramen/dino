// art.js: the original picture library. Every picture is a tiny hand-written SVG on
// a 100 x 100 grid, so the whole set costs a few kilobytes and works offline.
import { characterSVG } from './characters.js';

const INK = '#3b2f2f';
const C = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o}/>`;
const E = (x, y, rx, ry, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${o}/>`;
const R = (x, y, w, h, f, rx = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${o}/>`;
const P = (d, f, o = '') => `<path d="${d}" fill="${f}"${o}/>`;
const S = (d, c = INK, w = 3, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o}/>`;
const eyes = (x1, x2, y, r = 3.5) => C(x1, y, r, INK) + C(x2, y, r, INK);
const G = (t, inner) => `<g transform="${t}">${inner}</g>`;
const SK = ' stroke="#d9c9a8" stroke-width="2"';

export const COLORS = {
  red: '#e5484d', blue: '#3b82f6', yellow: '#f7d154', green: '#4caf50', orange: '#f08a3c',
  purple: '#9b6ad6', pink: '#f48fb1', brown: '#8a5a2b', black: '#2b2b2b', white: '#ffffff',
};

/** A simple friendly person. Used for helpers, grown-ups and kids. */
function fig(x, top, s, skin, shirt, hair) {
  return G(`translate(${x} ${top}) scale(${s})`,
    P('M-18 30 q18 -8 36 0 l4 44 h-44 z', shirt) + C(0, 14, 13, skin) +
    P('M-13 12 q0 -16 13 -16 q13 0 13 16 q-8 -8 -26 0 z', hair) + eyes(-5, 5, 15, 1.8) + S('M-5 21 q5 4 10 0', INK, 1.5));
}
const SKIN = ['#f1c7a3', '#c98d5e', '#8d5a3b', '#f6d7b8', '#a86f4a'];

const PICS = {
  cat: () => P('M22 36 l5 -24 l19 15 z', '#f2a03d') + P('M78 36 l-5 -24 l-19 15 z', '#f2a03d') + C(50, 55, 32, '#f6b45a') + eyes(38, 62, 50, 4) + P('M46 60 l4 5 l4 -5 z', '#e2687a') + S('M50 65 q-6 8 -12 3 M50 65 q6 8 12 3', INK, 2.5) + S('M18 58 h12 M70 58 h12', INK, 2),
  dog: () => E(21, 50, 10, 22, '#8a5a2b') + E(79, 50, 10, 22, '#8a5a2b') + C(50, 50, 30, '#c98d52') + E(50, 63, 16, 12, '#f3dcc0') + eyes(40, 60, 44, 4) + E(50, 58, 6, 4.5, INK) + S('M50 62 v5 q-6 6 -10 1 M50 67 q6 6 10 1', INK, 2.5),
  frog: () => C(34, 30, 13, '#5fb86a') + C(66, 30, 13, '#5fb86a') + E(50, 60, 37, 27, '#6cc56b') + C(34, 30, 7, '#fff') + C(66, 30, 7, '#fff') + eyes(34, 66, 30, 3.5) + S('M30 62 q20 16 40 0', INK, 3),
  bee: () => E(38, 30, 12, 16, '#d5e8fb', ' opacity=".9"') + E(58, 28, 12, 16, '#d5e8fb', ' opacity=".9"') + E(52, 58, 28, 20, '#f7d154') + S('M46 40 v36 M60 40 v36', INK, 6) + C(24, 58, 13, INK) + C(20, 55, 3, '#fff') + P('M80 58 l10 -4 v8 z', INK),
  fish: () => P('M70 50 l22 -20 v40 z', '#e0702a') + E(44, 50, 32, 21, '#f08a3c') + C(28, 45, 5, '#fff') + C(27, 45, 2.5, INK) + P('M40 31 q10 -14 18 0 z', '#e0702a') + S('M52 36 q7 14 0 28', '#ffd9a8', 3),
  bug: () => C(50, 26, 13, INK) + S('M44 16 l-8 -8 M56 16 l8 -8', INK, 3) + C(50, 58, 30, '#e5484d') + S('M50 30 v58', INK, 3) + C(36, 50, 5, INK) + C(64, 50, 5, INK) + C(38, 70, 5, INK) + C(62, 70, 5, INK),
  snake: () => S('M12 78 q14 -32 30 0 q14 26 28 0 q6 -14 4 -34', '#6cc56b', 12) + C(75, 38, 12, '#6cc56b') + eyes(71, 80, 35, 2.2) + S('M82 30 l8 -8 l4 0 M90 22 l0 -5', '#e5484d', 2),
  fox: () => P('M18 42 l4 -30 l24 20 z', '#e8742c') + P('M82 42 l-4 -30 l-24 20 z', '#e8742c') + P('M12 44 q38 -30 76 0 l-38 46 z', '#f08a3c') + P('M12 44 l38 46 l-14 -32 z', '#fff') + P('M88 44 l-38 46 l14 -32 z', '#fff') + C(50, 87, 5, INK) + eyes(36, 64, 52),
  goat: () => S('M38 30 q-6 -18 -18 -16', '#a9713a', 6) + S('M62 30 q6 -18 18 -16', '#a9713a', 6) + E(20, 46, 10, 5, '#d8cfbf') + E(80, 46, 10, 5, '#d8cfbf') + E(50, 52, 23, 28, '#eee7da') + P('M44 78 l6 16 l6 -16 z', '#cfc6b5') + eyes(40, 60, 46) + E(50, 68, 6, 4, '#c9a9a0'),
  mouse: () => C(25, 30, 17, '#b9b4c2') + C(75, 30, 17, '#b9b4c2') + C(25, 30, 9, '#f4b6c2') + C(75, 30, 9, '#f4b6c2') + C(50, 57, 28, '#cbc6d3') + eyes(40, 60, 52) + C(50, 67, 4, '#e2687a') + S('M22 66 h14 M64 66 h14', INK, 2),
  bear: () => C(24, 28, 13, '#8a5a2b') + C(76, 28, 13, '#8a5a2b') + C(50, 54, 34, '#a9713a') + E(50, 65, 15, 12, '#e7c9a0') + E(50, 60, 6, 4, INK) + eyes(38, 62, 46, 4) + S('M44 70 q6 5 12 0', INK, 2.5),
  duck: () => E(54, 66, 28, 20, '#f7d154') + C(34, 38, 17, '#f7d154') + P('M19 38 l-15 5 l15 6 z', '#f08a3c') + C(32, 34, 3, INK) + E(60, 66, 14, 9, '#f0bf35'),
  pig: () => P('M22 32 l4 -18 l15 11 z', '#ee9bb0') + P('M78 32 l-4 -18 l-15 11 z', '#ee9bb0') + C(50, 53, 32, '#f4b6c2') + E(50, 61, 14, 10, '#ee9bb0') + C(45, 61, 2.5, '#c9637d') + C(55, 61, 2.5, '#c9637d') + eyes(38, 62, 44),
  ant: () => S('M30 62 l-8 18 M48 64 l0 20 M66 62 l10 18 M22 44 l-8 -14 M28 42 l0 -16', INK, 3) + C(24, 54, 13, INK) + C(47, 56, 10, '#5a4636') + E(74, 56, 17, 13, INK) + C(20, 51, 3, '#fff'),
  bird: () => P('M28 58 l-20 -8 l4 20 z', '#4f86c9') + E(50, 56, 26, 22, '#6fa8e8') + C(68, 38, 14, '#6fa8e8') + P('M80 35 l14 5 l-14 5 z', '#f08a3c') + C(71, 36, 2.5, INK) + P('M34 52 q16 -12 30 4 q-16 14 -30 -4 z', '#4f86c9') + S('M46 78 v10 M56 78 v10', '#f08a3c', 3),
  turtle: () => R(24, 62, 12, 16, '#8fcf7a', 5) + R(62, 62, 12, 16, '#8fcf7a', 5) + C(88, 58, 10, '#8fcf7a') + C(91, 55, 2, INK) + P('M14 64 q34 -56 68 0 z', '#5a9a50') + S('M34 44 l14 18 M62 44 l-14 18 M30 62 h36', '#3f7d3a', 2.5),
  butterfly: () => C(32, 36, 20, '#f48fb1') + C(68, 36, 20, '#f48fb1') + C(34, 66, 15, '#9b6ad6') + C(66, 66, 15, '#9b6ad6') + C(32, 36, 7, '#fff3c4') + C(68, 36, 7, '#fff3c4') + R(46, 24, 8, 56, INK, 4) + S('M48 24 q-6 -12 -12 -12 M52 24 q6 -12 12 -12', INK, 2.5),
  hat: () => P('M30 62 q0 -46 20 -46 q20 0 20 46 z', '#e5484d') + E(50, 64, 40, 9, '#c93a3f') + R(30, 50, 40, 8, '#f7d154'),
  bat: () => P('M42 50 q-20 -24 -38 -4 q10 0 10 10 q8 -6 12 4 q6 -6 16 0 z', '#7d6aa3') + P('M58 50 q20 -24 38 -4 q-10 0 -10 10 q-8 -6 -12 4 q-6 -6 -16 0 z', '#7d6aa3') + P('M40 34 l4 -14 l8 10 z', '#6b5b8c') + P('M60 34 l-4 -14 l-8 10 z', '#6b5b8c') + E(50, 52, 14, 20, '#6b5b8c') + C(45, 46, 3.5, '#fff') + C(55, 46, 3.5, '#fff') + C(45, 46, 1.6, INK) + C(55, 46, 1.6, INK),
  log: () => R(12, 40, 72, 28, '#a9713a', 14) + E(80, 54, 9, 14, '#e7c9a0') + E(80, 54, 4, 7, '#c98d52') + S('M24 48 h22 M30 60 h26', '#8a5a2b', 2.5),
  tree: () => R(44, 56, 12, 36, '#8a5a2b', 4) + C(50, 38, 28, '#5fb86a') + C(32, 50, 16, '#5fb86a') + C(68, 50, 16, '#5fb86a') + C(42, 32, 8, '#7ccf78'),
  key: () => C(28, 42, 17, '#f0bf35') + C(28, 42, 7, '#fff8e7') + R(42, 38, 46, 8, '#f0bf35', 3) + R(70, 44, 7, 13, '#f0bf35', 2) + R(81, 44, 7, 9, '#f0bf35', 2),
  star: () => P('M50 8 l12 28 l30 3 l-23 20 l7 30 l-26 -16 l-26 16 l7 -30 l-23 -20 l30 -3 z', '#f7c93b'),
  car: () => P('M24 50 q6 -24 26 -24 h8 q16 0 22 24 z', '#e5484d') + P('M32 48 q4 -15 18 -15 h6 q10 0 15 15 z', '#d5e8fb') + R(8, 48, 84, 24, '#e5484d', 9) + C(30, 74, 11, INK) + C(70, 74, 11, INK) + C(30, 74, 4, '#c9d2dc') + C(70, 74, 4, '#c9d2dc'),
  jar: () => R(27, 30, 46, 58, '#cfeefa', 10, ' stroke="#8fc7dd" stroke-width="2"') + R(25, 18, 50, 13, '#f0bf35', 4) + C(42, 70, 7, '#c2416b') + C(56, 74, 7, '#c2416b') + C(50, 62, 7, '#c2416b') + S('M36 40 v20', '#fff', 4),
  dish: () => E(50, 56, 42, 26, '#dfe6ee') + E(50, 54, 28, 16, '#fff') + S('M30 54 q20 12 40 0', '#c9d2dc', 2),
  rug: () => R(14, 32, 72, 40, '#b79be6', 4) + R(14, 40, 72, 6, '#f7d154') + R(14, 58, 72, 6, '#f7d154') + S('M10 36 h4 M10 46 h4 M10 56 h4 M10 66 h4 M86 36 h4 M86 46 h4 M86 56 h4 M86 66 h4', '#8a6fc0', 2),
  moon: () => P('M62 12 a39 39 0 1 0 24 64 a31 31 0 1 1 -24 -64 z', '#f7d154'),
  spoon: () => R(46, 38, 8, 54, '#b8c2cd', 4) + E(50, 26, 15, 19, '#c9d2dc') + E(47, 22, 5, 8, '#e6ecf2'),
  cake: () => R(47, 24, 6, 24, '#6fa8e8') + P('M50 12 q6 8 0 13 q-6 -5 0 -13 z', '#f08a3c') + R(16, 48, 68, 38, '#f4b6c2', 6) + P('M16 58 q8 10 17 0 q8 10 17 0 q8 10 17 0 q8 10 17 0 v-10 h-68 z', '#fff'),
  sock: () => P('M36 10 h26 v44 l20 14 q8 10 -4 18 h-26 q-16 0 -16 -18 z', '#6fa8e8') + R(36, 14, 26, 9, '#fff') + P('M70 62 l12 8 q6 8 -2 14 q-12 -4 -10 -22 z', '#4f86c9'),
  rock: () => P('M10 78 q-2 -32 24 -42 q30 -12 46 10 q14 18 8 32 z', '#9aa3ad') + S('M32 46 q10 -6 20 -2', '#c9d2dc', 4),
  clock: () => C(50, 50, 36, '#fff', ' stroke="#e5484d" stroke-width="7"') + S('M50 50 v-20 M50 50 h14', INK, 4) + C(50, 50, 3, INK) + S('M50 20 v4 M50 76 v4 M20 50 h4 M76 50 h4', INK, 2.5),
  box: () => P('M14 40 l36 -14 l36 14 v36 l-36 14 l-36 -14 z', '#d9a566') + P('M14 40 l36 14 l36 -14 l-36 -14 z', '#e9bd84') + S('M50 54 v36', '#b07f45', 3),
  boat: () => R(48, 12, 4, 50, '#8a5a2b') + P('M54 16 l28 40 h-28 z', '#fff', SK) + P('M46 24 l-24 32 h24 z', '#ff7a59') + P('M10 62 h80 l-14 22 h-52 z', '#a9713a') + S('M6 90 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0', '#6ec6e8', 3),
  house: () => R(22, 46, 56, 42, '#ffe0a3') + P('M10 48 l40 -36 l40 36 z', '#e5484d') + R(44, 62, 14, 26, '#8a5a2b', 2) + R(27, 56, 12, 12, '#9bdcf3') + R(62, 56, 12, 12, '#9bdcf3'),
  pear: () => S('M50 20 q0 -8 6 -12', '#8a5a2b', 4) + P('M50 18 q14 0 14 18 q16 12 16 30 q0 24 -30 24 q-30 0 -30 -24 q0 -18 16 -30 q0 -18 14 -18 z', '#bcd94a') + E(64, 14, 9, 5, '#5fb86a'),
  chair: () => R(28, 12, 44, 36, '#c98d52', 5) + R(34, 18, 32, 8, '#e9bd84', 3) + R(34, 32, 32, 8, '#e9bd84', 3) + R(24, 48, 52, 11, '#a9713a', 3) + R(27, 59, 8, 32, '#a9713a', 2) + R(65, 59, 8, 32, '#a9713a', 2),
  sun: () => S('M50 8 v12 M50 80 v12 M8 50 h12 M80 50 h12 M20 20 l9 9 M71 71 l9 9 M80 20 l-9 9 M29 71 l-9 9', '#f08a3c', 6) + C(50, 50, 23, '#f7d154'),
  apple: () => S('M50 30 q0 -10 6 -15', '#8a5a2b', 4) + P('M50 30 q-26 -12 -30 16 q-2 34 30 42 q32 -8 30 -42 q-4 -28 -30 -16 z', '#e5484d') + E(63, 19, 9, 5, '#5fb86a') + S('M32 44 q2 -8 8 -10', '#ff9a9a', 4),
  egg: () => E(50, 54, 27, 35, '#fff8e7', ' stroke="#e0cfa5" stroke-width="2.5"') + C(42, 44, 4, '#ffd9a8') + C(58, 60, 5, '#ffd9a8') + C(46, 70, 3, '#ffd9a8'),
  nest: () => P('M8 48 q42 54 84 0 z', '#a9713a') + S('M8 48 q42 18 84 0 M24 60 l14 8 M60 70 l16 -8 M40 76 l14 -4', '#8a5a2b', 4),
  leaf: () => P('M50 10 q38 32 0 80 q-38 -48 0 -80 z', '#5fb86a') + S('M50 20 v68 M50 44 l12 -10 M50 60 l-12 -10', '#3f9d6a', 2.5),
  ball: () => C(50, 50, 35, '#e5484d') + S('M18 40 q32 -16 64 0', '#fff', 6) + S('M18 62 q32 16 64 0', '#f7d154', 6),
  nose: () => P('M52 12 q-6 42 -22 56 q-4 16 20 16 q22 0 14 -20 q-6 -24 -12 -52 z', '#f1c7a3') + S('M36 76 q6 -6 10 0 M52 76 q6 -6 10 0', '#c98d5e', 3),
  book: () => R(20, 14, 62, 72, '#6fa8e8', 6) + R(20, 14, 11, 72, '#4f86c9', 4) + P('M56 30 l5 11 l12 1 l-9 8 l3 12 l-11 -6 l-11 6 l3 -12 l-9 -8 l12 -1 z', '#f7d154') + S('M42 74 h28', '#fff', 3),
  bookback: () => R(18, 14, 62, 72, '#6fa8e8', 6) + R(69, 14, 11, 72, '#4f86c9', 4),
  page: () => R(18, 10, 64, 80, '#fff', 5, SK) + S('M28 26 h44 M28 38 h44 M28 50 h44 M28 62 h44 M28 74 h30', '#7a8794', 3),
  picpage: () => R(18, 10, 64, 80, '#fff', 5, SK) + C(50, 50, 20, '#e5484d') + S('M32 44 q18 -10 36 0', '#fff', 4),
  cloud: () => C(32, 58, 18, '#cfe0f0') + C(54, 46, 23, '#cfe0f0') + C(74, 58, 16, '#cfe0f0') + R(30, 56, 46, 20, '#cfe0f0', 10),
  rain: () => C(32, 42, 16, '#9fb1c4') + C(52, 32, 20, '#9fb1c4') + C(72, 42, 14, '#9fb1c4') + R(30, 40, 44, 18, '#9fb1c4', 9) + S('M34 68 l-4 12 M50 68 l-4 12 M66 68 l-4 12', '#3b82f6', 5),
  snow: () => C(32, 38, 16, '#cfe0f0') + C(52, 28, 20, '#cfe0f0') + C(72, 38, 14, '#cfe0f0') + R(30, 36, 44, 18, '#cfe0f0', 9) + C(32, 68, 5, '#8fc7ee') + C(50, 78, 5, '#8fc7ee') + C(68, 66, 5, '#8fc7ee') + C(44, 62, 3.5, '#8fc7ee') + C(60, 86, 3.5, '#8fc7ee'),
  flower: () => S('M50 56 v36', '#5fb86a', 5) + E(62, 76, 10, 5, '#6cc56b', ' transform="rotate(-30 62 76)"') + [0, 72, 144, 216, 288].map((a) => C(50 + 17 * Math.cos(a * Math.PI / 180), 38 + 17 * Math.sin(a * Math.PI / 180), 12, '#f48fb1')).join('') + C(50, 38, 10, '#f7d154'),
  heart: () => P('M50 86 q-42 -28 -35 -54 q8 -20 35 -2 q27 -18 35 2 q7 26 -35 54 z', '#e5484d'),
  berry: () => C(50, 58, 27, '#c2416b') + P('M36 34 q14 -14 28 0 q-14 8 -28 0 z', '#5fb86a') + C(42, 54, 2.5, '#f6c6d6') + C(58, 60, 2.5, '#f6c6d6') + C(48, 70, 2.5, '#f6c6d6'),
  drum: () => S('M22 14 l22 22 M78 14 l-22 22', '#8a5a2b', 5) + R(18, 40, 64, 42, '#e5484d', 6) + E(50, 40, 32, 10, '#fff3d6', SK) + S('M22 50 l10 24 l10 -24 l8 24 l8 -24 l10 24 l10 -24', '#f7d154', 3),
  hand: () => R(30, 20, 9, 36, '#f1c7a3', 4.5) + R(41, 12, 9, 44, '#f1c7a3', 4.5) + R(52, 14, 9, 42, '#f1c7a3', 4.5) + R(63, 22, 9, 34, '#f1c7a3', 4.5) + R(28, 46, 46, 42, '#f1c7a3', 16) + R(12, 52, 24, 10, '#f1c7a3', 5, ' transform="rotate(30 24 57)"'),
  eye: () => P('M6 50 q44 -42 88 0 q-44 42 -88 0 z', '#fff', ` stroke="${INK}" stroke-width="3"`) + C(50, 50, 16, '#6fa8e8') + C(50, 50, 7, INK) + C(55, 45, 3, '#fff'),
  ear: () => P('M46 12 q32 0 30 34 q-2 16 -14 24 q-4 16 -18 14 q-12 -4 -8 -18 q10 -8 8 -20 q-2 -10 -10 -8 q-6 2 -4 10 h-8 q-6 -34 24 -36 z', '#f1c7a3') + S('M52 26 q12 2 10 20', '#c98d5e', 3),
  mouth: () => P('M12 46 q19 -14 38 -4 q19 -10 38 4 q-38 42 -76 0 z', '#e2687a') + S('M22 48 h56', '#fff', 6),
  foot: () => P('M36 12 h22 v40 q32 8 32 26 q0 10 -14 10 h-44 q-12 0 -8 -16 z', '#f1c7a3') + S('M70 80 v6 M78 78 v8', '#c98d5e', 2),
  soap: () => C(30, 28, 9, '#d5e8fb') + C(50, 18, 6, '#d5e8fb') + C(68, 28, 10, '#d5e8fb') + R(16, 44, 68, 36, '#f4b6c2', 13) + S('M30 56 h30', '#fff', 4),
  toothbrush: () => R(8, 50, 62, 10, '#6fa8e8', 5) + R(64, 46, 28, 14, '#6fa8e8', 5) + R(68, 30, 22, 17, '#fff', 3, SK) + S('M74 30 v16 M80 30 v16 M86 30 v16', '#c9d2dc', 2) + P('M68 30 q11 -12 22 0 z', '#7ccf78'),
  bed: () => R(8, 28, 10, 54, '#a9713a', 3) + R(82, 46, 10, 36, '#a9713a', 3) + R(14, 54, 72, 20, '#6fa8e8', 5) + E(32, 52, 14, 7, '#fff', SK) + R(50, 50, 36, 14, '#9b6ad6', 5),
  shoe: () => P('M12 44 h26 q4 16 24 18 q26 2 26 14 v4 h-76 z', '#e5484d') + R(10, 78, 80, 9, '#fff', 4, SK) + S('M38 50 l10 -4 M44 58 l10 -4', '#fff', 3),
  coat: () => P('M34 12 h32 l24 22 l-13 13 l-9 -8 v50 h-36 v-50 l-9 8 l-13 -13 z', '#f08a3c') + S('M50 14 v74', '#fff3d6', 3) + C(44, 34, 2.5, '#fff3d6') + C(44, 52, 2.5, '#fff3d6'),
  shirt: () => P('M34 20 h32 l22 16 l-11 14 l-9 -6 v38 h-36 v-38 l-9 6 l-11 -14 z', '#3b82f6') + P('M42 20 q8 10 16 0 z', '#fff'),
  cup: () => P('M24 22 h52 l-7 64 h-38 z', '#e4f4fb', ' stroke="#8fc7dd" stroke-width="2.5"') + P('M27 44 h46 l-5 40 h-36 z', '#6ec6e8'),
  ice: () => R(22, 26, 56, 56, '#cfeefa', 9, ' stroke="#8fc7dd" stroke-width="2.5"') + R(32, 36, 36, 36, '#e4f6fd', 5) + S('M34 42 l10 -6', '#fff', 5),
  feather: () => P('M24 84 q-4 -52 52 -72 q4 46 -42 64 z', '#b79be6') + S('M18 92 L72 18', '#8a6fc0', 3),
  sprout: () => S('M50 76 v-32', '#5fb86a', 5) + E(37, 44, 14, 7, '#6cc56b', ' transform="rotate(25 37 44)"') + E(63, 44, 14, 7, '#6cc56b', ' transform="rotate(-25 63 44)"') + P('M16 78 q34 -14 68 0 v12 h-68 z', '#8a5a2b'),
  seed: () => P('M16 70 q34 -14 68 0 v20 h-68 z', '#8a5a2b') + E(50, 50, 11, 8, '#c98d52', ' transform="rotate(-20 50 50)"') + S('M50 62 v4', '#c98d52', 2),
  drop: () => P('M50 10 q30 38 30 54 a30 30 0 0 1 -60 0 q0 -16 30 -54 z', '#6ec6e8') + S('M36 64 q0 12 10 16', '#fff', 4),
  door: () => R(24, 8, 52, 84, '#a9713a', 4) + R(32, 16, 36, 28, '#c98d52', 3) + R(32, 52, 36, 32, '#c98d52', 3) + C(66, 50, 4, '#f7d154'),
  medicine: () => R(34, 14, 32, 20, '#fff', 4, SK) + R(28, 32, 44, 56, '#f08a3c', 8) + R(34, 48, 32, 24, '#fff', 3) + P('M47 52 h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5 z', '#e5484d'),
  stop: () => P('M34 10 h32 l24 24 v32 l-24 24 h-32 l-24 -24 v-32 z', '#e5484d') + R(36, 44, 28, 26, '#fff', 9) + R(37, 28, 6, 22, '#fff', 3) + R(44, 24, 6, 26, '#fff', 3) + R(51, 25, 6, 25, '#fff', 3) + R(58, 30, 6, 20, '#fff', 3),
  pizza: () => P('M50 90 l-36 -66 q36 -18 72 0 z', '#f7c95c') + S('M14 24 q36 -18 72 0', '#c98d52', 9) + C(44, 44, 6, '#e5484d') + C(60, 50, 6, '#e5484d') + C(50, 66, 5, '#e5484d'),
  window: () => R(16, 16, 68, 68, '#9bdcf3', 4, ' stroke="#a9713a" stroke-width="7"') + S('M50 18 v64 M18 50 h64', '#a9713a', 5),
  block: () => P('M14 38 l36 -14 l36 14 v38 l-36 14 l-36 -14 z', '#3b82f6') + P('M14 38 l36 14 l36 -14 l-36 -14 z', '#7fb0fa') + S('M50 52 v38', '#2563c9', 3),
  umbrella: () => S('M50 50 v32 q0 9 -9 9', '#8a5a2b', 5) + P('M8 52 q42 -64 84 0 q-10 -9 -21 0 q-10 -9 -21 0 q-10 -9 -21 0 q-11 -9 -21 0 z', '#e5484d'),
  pond: () => E(50, 62, 44, 24, '#6ec6e8') + E(36, 58, 11, 6, '#6cc56b') + S('M70 60 v-34 M78 62 v-26', '#5a9a50', 3.5) + E(70, 24, 3.5, 8, '#8a5a2b'),
  cave: () => P('M6 90 q0 -74 44 -74 q44 0 44 74 z', '#9aa3ad') + P('M30 90 q0 -42 20 -42 q20 0 20 42 z', '#4a4a55'),
  bandage: () => G('rotate(-20 50 50)', R(10, 36, 80, 28, '#f1c7a3', 14) + R(38, 36, 24, 28, '#ffe9d2') + C(46, 46, 1.6, '#c98d5e') + C(54, 46, 1.6, '#c98d5e') + C(46, 54, 1.6, '#c98d5e') + C(54, 54, 1.6, '#c98d5e')),
  mail: () => R(10, 26, 80, 52, '#fff', 5, SK) + S('M12 30 l38 26 l38 -26', '#c9a36b', 3) + P('M50 70 q-10 -7 -8 -13 q2 -5 8 0 q6 -5 8 0 q2 6 -8 13 z', '#e5484d'),
  firetruck: () => S('M12 38 h48 M12 30 h48 M18 30 v8 M30 30 v8 M42 30 v8 M54 30 v8', '#9aa3ad', 3) + R(6, 42, 88, 30, '#e5484d', 6) + R(66, 47, 20, 13, '#d5e8fb', 3) + R(12, 54, 46, 5, '#fff') + C(28, 74, 10, INK) + C(72, 74, 10, INK) + C(28, 74, 4, '#c9d2dc') + C(72, 74, 4, '#c9d2dc'),
  towel: () => R(26, 12, 48, 76, '#9bdcf3', 6) + R(26, 26, 48, 7, '#fff') + R(26, 68, 48, 7, '#fff'),
  puddle: () => E(50, 66, 40, 15, '#6ec6e8') + S('M30 62 q10 -5 20 -2', '#c7ecfa', 4),
  alarm: () => S('M12 30 q-8 20 0 40 M88 30 q8 20 0 40', '#f08a3c', 5) + C(50, 50, 28, '#e5484d') + C(50, 50, 11, '#c9d2dc') + C(50, 50, 4, '#7a8794'),
  mug: () => S('M66 42 q20 0 20 14 q0 14 -20 14', '#ff7a59', 7) + R(20, 30, 48, 54, '#ff7a59', 9) + S('M34 22 q-5 -6 0 -12 M48 22 q-5 -6 0 -12', '#c9d2dc', 3),
  banana: () => P('M14 28 q10 56 72 46 q-32 24 -62 -2 q-20 -18 -10 -44 z', '#f7d154') + P('M14 28 l-4 -8 l8 2 z', '#8a5a2b'),
  paw: () => E(50, 66, 20, 17, '#a9713a') + C(26, 44, 9, '#a9713a') + C(42, 30, 9, '#a9713a') + C(60, 30, 9, '#a9713a') + C(76, 44, 9, '#a9713a'),
  rainbow: () => S('M10 78 a40 40 0 0 1 80 0', '#e5484d', 7) + S('M18 78 a32 32 0 0 1 64 0', '#f7d154', 7) + S('M26 78 a24 24 0 0 1 48 0', '#4caf50', 7) + S('M34 78 a16 16 0 0 1 32 0', '#3b82f6', 7),
  candy: () => P('M30 50 l-18 -12 v24 z', '#f48fb1') + P('M70 50 l18 -12 v24 z', '#f48fb1') + E(50, 50, 22, 16, '#f48fb1') + S('M40 40 q8 10 0 20 M56 40 q8 10 0 20', '#fff', 3),
  blank: () => R(14, 14, 72, 72, '#fffdf5', 12, ' stroke="#c9b98f" stroke-width="4" stroke-dasharray="9 8"'),
  table: () => R(14, 36, 72, 10, '#a9713a', 4) + R(20, 46, 8, 42, '#8a5a2b', 2) + R(72, 46, 8, 42, '#8a5a2b', 2),
  balloon: () => S('M50 70 q-6 10 2 22', '#7a8794', 2.5) + E(50, 40, 25, 30, '#6ec6e8') + P('M46 68 h8 l-4 7 z', '#4fa9cf') + S('M40 28 q2 -8 8 -10', '#fff', 4),
  morning: () => R(6, 10, 88, 80, '#ffe9c2', 12) + S('M50 36 v-10 M26 48 l-8 -7 M74 48 l8 -7', '#f08a3c', 5) + C(50, 70, 22, '#f7b23b') + P('M6 68 h88 v12 q0 10 -12 10 h-64 q-12 0 -12 -10 z', '#7ccf78'),
  afternoon: () => R(6, 10, 88, 80, '#bfe6f5', 12) + S('M50 12 v6 M50 52 v6 M27 35 h6 M67 35 h6', '#f08a3c', 4) + C(50, 35, 14, '#f7d154') + P('M6 68 h88 v12 q0 10 -12 10 h-64 q-12 0 -12 -10 z', '#7ccf78'),
  evening: () => R(6, 10, 88, 80, '#f6a77a', 12) + C(50, 68, 18, '#e5484d') + P('M6 68 h88 v12 q0 10 -12 10 h-64 q-12 0 -12 -10 z', '#3f7d4a'),
  night: () => R(6, 10, 88, 80, '#2f3f6b', 12) + P('M62 22 a17 17 0 1 0 10 28 a13 13 0 1 1 -10 -28 z', '#f7d154') + C(24, 26, 2.5, '#fff') + C(38, 44, 2, '#fff') + C(80, 54, 2.5, '#fff') + C(22, 56, 2, '#fff') + P('M6 68 h88 v12 q0 10 -12 10 h-64 q-12 0 -12 -10 z', '#3f6b4a'),
};

const FACES = {
  happy: () => eyes(38, 62, 46, 4) + S('M32 60 q18 18 36 0', INK, 4),
  sad: () => S('M29 40 l12 -5 M71 40 l-12 -5', INK, 3) + eyes(38, 62, 48, 4) + S('M36 72 q14 -12 28 0', INK, 4) + P('M66 54 q6 9 0 12 q-6 -3 0 -12 z', '#6ec6e8'),
  mad: () => S('M27 34 l15 8 M73 34 l-15 8', INK, 4.5) + eyes(38, 62, 48, 4) + S('M37 70 h26', INK, 4.5) + S('M12 20 q4 -6 8 0 M80 20 q4 -6 8 0', '#e5484d', 3),
  scared: () => S('M30 32 q8 -6 14 0 M56 32 q8 -6 14 0', INK, 3) + C(38, 48, 8, '#fff') + C(62, 48, 8, '#fff') + eyes(38, 62, 49, 2.5) + S('M35 70 q5 -7 10 0 q5 7 10 0 q5 -7 10 0', INK, 3.5),
  frustrated: () => S('M30 42 l11 6 l-11 6 M70 42 l-11 6 l11 6', INK, 4) + R(37, 62, 26, 12, '#fff', 3, ` stroke="${INK}" stroke-width="2.5"`) + S('M45 62 v12 M55 62 v12', INK, 2) + S('M30 14 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0', '#e5484d', 3),
  excited: () => P('M38 38 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1 z', INK) + P('M62 38 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1 z', INK) + P('M32 60 q18 28 36 0 z', '#8a2f3d') + S('M8 30 l8 4 M92 30 l-8 4 M10 14 l6 8 M90 14 l-6 8', '#f7c93b', 3.5),
  tired: () => S('M30 46 q8 6 16 0 M54 46 q8 6 16 0', INK, 4) + S('M30 54 q8 3 16 0 M54 54 q8 3 16 0', '#5a9a50', 2) + E(50, 70, 7, 9, '#8a2f3d') + S('M76 18 h10 l-10 10 h10', '#6b8fb5', 3),
  worried: () => S('M30 38 l12 -4 M70 38 l-12 -4', INK, 3) + eyes(40, 64, 49, 3.5) + S('M38 70 q6 -5 12 0 q6 5 12 0', INK, 3.5) + P('M20 34 q5 8 0 11 q-5 -3 0 -11 z', '#6ec6e8'),
  surprised: () => S('M29 30 q9 -8 18 0 M53 30 q9 -8 18 0', INK, 3) + C(38, 46, 7, '#fff') + C(62, 46, 7, '#fff') + eyes(38, 62, 46, 3.5) + E(50, 70, 8, 10, '#8a2f3d'),
  calm: () => S('M30 48 q8 -7 16 0 M54 48 q8 -7 16 0', INK, 4) + S('M40 66 q10 8 20 0', INK, 3.5),
};
const faceSVG = (emo) => P('M40 20 l4 -10 l5 9 l5 -10 l5 11 z', '#5fb86a') + C(50, 54, 37, '#8fd98a') + C(26, 62, 6, '#ff9a9a', ' opacity=".4"') + C(74, 62, 6, '#ff9a9a', ' opacity=".4"') + (FACES[emo] || FACES.happy)();

const PEOPLE = {
  teacher: () => fig(50, 10, 1.15, SKIN[1], '#4caf50', '#3b2f2f') + R(54, 62, 22, 16, '#6fa8e8', 3) + S('M65 62 v16', '#fff', 2) + S('M40 27 h8 M52 27 h8', INK, 1.5),
  doctor: () => fig(50, 10, 1.15, SKIN[3], '#ffffff', '#8a5a2b') + S('M40 46 q-2 20 10 22 q12 -2 10 -22', '#7a8794', 2.5) + C(50, 68, 4, '#7a8794') + P('M62 50 h4 v3 h3 v4 h-3 v3 h-4 v-3 h-3 v-4 h3 z', '#e5484d') + S('M30 46 l-2 46 M70 46 l2 46', '#d9c9a8', 1.5),
  firefighter: () => fig(50, 14, 1.12, SKIN[0], '#f7c93b', '#3b2f2f') + P('M32 26 q0 -20 18 -20 q18 0 18 20 h8 v5 h-52 v-5 z', '#e5484d') + R(46, 12, 8, 8, '#f7d154', 2) + S('M32 70 h36 M32 82 h38', '#c9d2dc', 4),
  mail: () => fig(50, 12, 1.15, SKIN[2], '#3b82f6', '#2b2b2b') + P('M34 24 q2 -14 16 -14 q14 0 16 14 h10 v4 h-42 z', '#2563c9') + R(54, 64, 24, 16, '#fff', 2, SK) + S('M54 66 l12 8 l12 -8', '#c9a36b', 2),
  helper: () => fig(50, 12, 1.15, SKIN[4], '#f08a3c', '#3b2f2f') + P('M36 56 h28 l3 36 h-34 z', '#4caf50') + R(52, 46, 18, 12, '#fff', 2, ` stroke="${INK}" stroke-width="1.5"`) + S('M55 52 h12', '#3b82f6', 2.5),
  parentkids: () => fig(34, 8, 1.1, SKIN[1], '#9b6ad6', '#3b2f2f') + fig(66, 44, 0.62, SKIN[1], '#f7c93b', '#3b2f2f') + fig(86, 50, 0.52, SKIN[3], '#e5484d', '#8a5a2b'),
  grownup: () => fig(50, 10, 1.15, SKIN[0], '#4db6ac', '#8a5a2b') + P('M50 72 q-9 -6 -7 -12 q2 -5 7 0 q5 -5 7 0 q2 6 -7 12 z', '#fff'),
  kid: () => fig(50, 30, 0.85, SKIN[2], '#f7c93b', '#2b2b2b'),
};

const bubble = (fill) => P('M14 16 h72 q8 0 8 8 v34 q0 8 -8 8 h-36 l-16 18 v-18 h-20 q-8 0 -8 -8 v-34 q0 -8 8 -8 z', fill);
const ACTS = {
  words: () => bubble('#9bdcf3') + C(34, 41, 5, '#fff') + C(50, 41, 5, '#fff') + C(66, 41, 5, '#fff'),
  sorry: () => bubble('#f6c6d6') + P('M50 58 q-18 -12 -15 -23 q4 -9 15 -1 q11 -8 15 1 q3 11 -15 23 z', '#e5484d'),
  yell: () => P('M50 6 l10 18 l20 -8 l-6 20 l20 8 l-18 10 l8 20 l-20 -4 l-6 22 l-12 -18 l-18 12 l2 -22 l-22 -2 l14 -16 l-14 -16 l22 0 z', '#f08a3c') + S('M40 36 l8 22 M60 36 l-4 22', '#fff', 5) + C(50, 70, 3.5, '#fff'),
  grab: () => C(70, 52, 17, '#e5484d') + R(22, 44, 32, 16, '#f1c7a3', 8) + R(44, 40, 14, 6, '#f1c7a3', 3) + R(44, 58, 14, 6, '#f1c7a3', 3) + S('M4 40 h14 M2 52 h14 M4 64 h14', '#7a8794', 3.5),
  share: () => fig(26, 20, 0.85, SKIN[0], '#3b82f6', '#8a5a2b') + fig(74, 20, 0.85, SKIN[2], '#f7c93b', '#2b2b2b') + C(50, 62, 10, '#e5484d') + S('M36 58 h4 M60 58 h4', '#f1c7a3', 5),
  wait: () => fig(36, 22, 0.9, SKIN[4], '#4caf50', '#3b2f2f') + C(74, 34, 17, '#fff', ' stroke="#e5484d" stroke-width="4"') + S('M74 34 v-9 M74 34 h7', INK, 3),
  help: () => fig(68, 8, 1.05, SKIN[1], '#4caf50', '#3b2f2f') + fig(28, 40, 0.68, SKIN[0], '#f7c93b', '#8a5a2b') + S('M38 62 l8 -22', '#f1c7a3', 6),
  breath: () => E(42, 42, 24, 29, '#6ec6e8') + P('M38 69 h8 l-4 7 z', '#4fa9cf') + S('M42 76 q-5 8 2 16', '#7a8794', 2.5) + S('M74 34 h18 M72 46 h22 M74 58 h18', '#9fb1c4', 4),
  turn: () => S('M24 44 a27 27 0 0 1 50 -8', '#3b82f6', 7) + P('M80 22 l-2 20 l-16 -10 z', '#3b82f6') + S('M76 56 a27 27 0 0 1 -50 8', '#f08a3c', 7) + P('M20 78 l2 -20 l16 10 z', '#f08a3c'),
  join: () => fig(22, 28, 0.72, SKIN[0], '#3b82f6', '#8a5a2b') + fig(50, 28, 0.72, SKIN[2], '#e5484d', '#2b2b2b') + fig(80, 28, 0.72, SKIN[3], '#4caf50', '#8a5a2b') + P('M50 22 q-7 -5 -6 -10 q2 -4 6 0 q4 -4 6 0 q1 5 -6 10 z', '#e5484d'),
  hello: () => G('translate(8 6) scale(.84)', PICS.hand()) + S('M8 30 q-6 12 0 24 M92 26 q6 12 0 24', '#f08a3c', 4),
  holdhand: () => fig(36, 8, 1.1, SKIN[1], '#9b6ad6', '#3b2f2f') + fig(72, 44, 0.64, SKIN[1], '#f7c93b', '#3b2f2f') + S('M54 62 l8 10', '#c98d5e', 6),
  runoff: () => G('rotate(14 60 60)', fig(62, 26, 0.8, SKIN[0], '#e5484d', '#8a5a2b')) + S('M8 44 h24 M4 58 h28 M8 72 h24', '#7a8794', 4),
  checkfirst: () => fig(70, 10, 1.05, SKIN[3], '#4db6ac', '#8a5a2b') + fig(28, 46, 0.62, SKIN[0], '#f7c93b', '#8a5a2b') + G('translate(8 2) scale(.42)', bubble('#9bdcf3') + C(34, 41, 6, '#fff') + C(50, 41, 6, '#fff') + C(66, 41, 6, '#fff')),
  low: () => G('rotate(90 50 56)', fig(50, 20, 0.9, SKIN[2], '#3b82f6', '#2b2b2b')) + S('M14 16 v22', '#f08a3c', 6) + P('M4 36 h20 l-10 14 z', '#f08a3c') + S('M30 14 q20 -10 56 0', '#9aa3ad', 5),
  outside: () => G('translate(-6 10) scale(.8)', PICS.door()) + S('M56 54 h22', '#4caf50', 7) + P('M76 40 l20 14 l-20 14 z', '#4caf50'),
  hide: () => PICS.bed() + C(40, 84, 4, '#fff') + C(56, 84, 4, '#fff') + C(40, 84, 2, INK) + C(56, 84, 2, INK),
  no: () => C(50, 50, 42, '#fff', ' stroke="#f08a3c" stroke-width="7"') + G('translate(14 14) scale(.72)', PICS.hand()),
  takeit: () => G('translate(36 26) scale(.6)', PICS.candy()) + R(6, 46, 32, 16, '#f1c7a3', 8) + R(30, 42, 14, 6, '#f1c7a3', 3) + R(30, 60, 14, 6, '#f1c7a3', 3),
  stretch: () => fig(50, 30, 0.9, SKIN[0], '#4db6ac', '#8a5a2b') + S('M36 58 l-14 -34 M64 58 l14 -34', '#f1c7a3', 6) + S('M12 14 l6 6 M88 14 l-6 6 M50 8 v8', '#f7c93b', 4),
  throw: () => G('translate(46 4) scale(.5)', PICS.block()) + S('M20 70 q14 -30 34 -36', '#7a8794', 4, ' stroke-dasharray="6 7"') + S('M8 84 q5 -8 10 0 q5 8 10 0 q5 -8 10 0', '#e5484d', 4),
  push: () => fig(28, 24, 0.85, SKIN[4], '#e5484d', '#3b2f2f') + G('rotate(18 76 60)', fig(76, 24, 0.85, SKIN[0], '#3b82f6', '#8a5a2b')) + S('M46 50 l6 6 l-6 6 l6 6', '#f08a3c', 4),
  stomp: () => G('translate(10 0) scale(.8)', PICS.foot()) + S('M10 90 l-6 6 M50 94 v6 M90 90 l6 6 M28 94 l-3 6 M72 94 l3 6', '#f08a3c', 4),
  hug: () => fig(36, 22, 0.9, SKIN[1], '#9b6ad6', '#3b2f2f') + fig(64, 22, 0.9, SKIN[3], '#f7c93b', '#8a5a2b') + P('M50 20 q-9 -6 -7 -12 q2 -5 7 0 q5 -5 7 0 q2 6 -7 12 z', '#e5484d'),
  flap: () => PICS.bird() + S('M20 20 q10 -10 20 0 M60 12 q10 -10 20 0', '#7a8794', 3),
  clap: () => G('translate(-4 14) scale(.62) rotate(-18 50 50)', PICS.hand()) + G('translate(42 14) scale(.62) rotate(18 50 50)', PICS.hand()) + S('M50 6 v12 M34 10 l5 10 M66 10 l-5 10', '#f7c93b', 4),
  thumb: () => R(28, 44, 46, 40, '#f1c7a3', 12) + R(40, 12, 16, 40, '#f1c7a3', 8) + R(14, 48, 16, 34, '#3b82f6', 4) + S('M74 54 h-12 M74 64 h-12 M72 74 h-10', '#c98d5e', 2.5),
};
ACTS.tell = ACTS.checkfirst;

const SHAPES = {
  circle: (f) => C(50, 50, 36, f),
  square: (f) => R(16, 16, 68, 68, f, 4),
  triangle: (f) => P('M50 12 l40 72 h-80 z', f),
  rectangle: (f) => R(8, 28, 84, 44, f, 4),
  oval: (f) => E(50, 50, 42, 27, f),
  star: (f) => P('M50 8 l12 28 l30 3 l-23 20 l7 30 l-26 -16 l-26 16 l7 -30 l-23 -20 l30 -3 z', f),
  heart: (f) => P('M50 86 q-42 -28 -35 -54 q8 -20 35 -2 q27 -18 35 2 q7 26 -35 54 z', f),
};
const SHAPE_COLOR = { circle: '#3b82f6', square: '#e5484d', triangle: '#4caf50', rectangle: '#f08a3c', oval: '#9b6ad6', star: '#f7c93b', heart: '#f48fb1' };

function seasonTree(s) {
  const trunk = R(44, 54, 12, 38, '#8a5a2b', 4);
  if (s === 'winter') return S('M50 56 l-20 -26 M50 50 l18 -28 M50 60 l-8 -40 M36 38 l-10 -2 M62 32 l10 -4', '#8a5a2b', 5) + trunk + E(50, 92, 40, 6, '#e4f1fb') + C(20, 20, 3, '#8fc7ee') + C(80, 30, 3, '#8fc7ee') + C(70, 10, 3, '#8fc7ee') + C(14, 50, 3, '#8fc7ee');
  const leaf = { spring: '#8fd98a', summer: '#3f9d5a', fall: '#f08a3c' }[s] || '#5fb86a';
  const crown = trunk + C(50, 36, 28, leaf) + C(32, 48, 16, leaf) + C(68, 48, 16, leaf);
  if (s === 'spring') return crown + [[36, 30], [58, 24], [66, 46], [40, 50], [50, 38]].map(([x, y]) => C(x, y, 4.5, '#f6b7d0')).join('');
  if (s === 'summer') return crown + C(84, 16, 10, '#f7d154') + [[40, 34], [60, 44], [50, 26]].map(([x, y]) => C(x, y, 4, '#e5484d')).join('');
  return crown + C(40, 32, 5, '#e5484d') + C(60, 42, 5, '#f7c93b') + E(24, 84, 6, 3.5, '#f08a3c') + E(74, 88, 6, 3.5, '#e5484d') + E(60, 78, 5, 3, '#f7c93b');
}

function posScene(key) {
  const ball = (x, y) => G(`translate(${x - 11} ${y - 11}) scale(.22)`, PICS.ball());
  const table = PICS.table();
  const boxAt = (x, y, s) => G(`translate(${x} ${y}) scale(${s})`, PICS.box());
  const floor = S('M6 92 h88', '#d9c9a8', 3);
  switch (key) {
    case 'in': return floor + G('translate(15 22) scale(.7)', P('M14 40 l36 -14 l36 14 l-36 14 z', '#b07f45')) + ball(50, 44) + G('translate(15 22) scale(.7)', P('M14 40 l36 14 l36 -14 v36 l-36 14 l-36 -14 z', '#d9a566') + S('M50 54 v36', '#b07f45', 3));
    case 'on': return floor + table + ball(50, 25);
    case 'under': return floor + table + ball(50, 78);
    case 'next': return floor + G('translate(-14 0)', table) + ball(86, 80);
    case 'above': return floor + G('translate(0 12)', table) + ball(50, 14) + S('M40 8 q-6 6 0 12 M60 8 q6 6 0 12', '#9fb1c4', 2.5);
    case 'between': return floor + boxAt(0, 44, 0.42) + boxAt(58, 44, 0.42) + ball(50, 78);
    case 'near': return floor + G('translate(-6 10) scale(.8)', PICS.tree()) + ball(58, 80);
    case 'far': return floor + G('translate(-14 30) scale(.56)', PICS.tree()) + ball(88, 80);
    default: return floor;
  }
}

const svg = (inner, cls = 'pic') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;

export const hasPic = (key) => key === 'dino' || key in PICS;
export const picInner = (key) => (PICS[key] ? PICS[key]() : '');
export const PIC_KEYS = Object.keys(PICS);

/** Tidy positions for small groups so quantities are easy to see. */
function groupLayout(n) {
  const cols = n <= 3 ? n : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5;
  const rows = Math.ceil(n / cols);
  const cell = Math.min(100 / cols, 100 / rows);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols); const c = i % cols;
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const x = (100 - inRow * cell) / 2 + c * cell;
    const y = (100 - rows * cell) / 2 + r * cell;
    out.push([x, y, cell]);
  }
  return out;
}

/**
 * Turn an option spec from the content files into markup.
 * Specs: "cat" | "L:A" | "N:3" | "n:3:egg" | "color:red" | "shape:circle" | "cs:red:circle"
 *        | "face:happy" | "pos:on" | "big:bear" | "small:bear" | "tall:tree" | "short:tree"
 *        | "long:snake" | "shortl:snake" | "water:float:leaf" | "person:teacher" | "act:share"
 *        | "season:fall" | "drums:2" | "basket:red"
 */
export function optionHTML(spec) {
  const [kind, a, b] = String(spec).split(':');
  if (b === undefined && a === undefined) {
    if (kind === 'dino') return characterSVG('dino', 'idle');
    return PICS[kind] ? svg(PICS[kind]()) : svg(C(50, 50, 30, '#e6d6b0'));
  }
  switch (kind) {
    case 'L': return `<span class="glyph">${a}</span>`;
    case 'W': return `<span class="glyph word">${a}</span>`;
    case 'N': return `<span class="glyph">${a}</span>`;
    case 'n': {
      const n = Number(a);
      if (n === 0) return svg(G('translate(10 20) scale(.8)', PICS.nest()));
      return svg(groupLayout(n).map(([x, y, c]) => G(`translate(${x + c * 0.06} ${y + c * 0.06}) scale(${(c * 0.88) / 100})`, PICS[b]())).join(''));
    }
    case 'color': return svg(P('M50 10 q30 -2 36 24 q10 26 -12 44 q-24 18 -50 4 q-20 -14 -14 -40 q6 -30 40 -32 z', COLORS[a], a === 'white' ? ' stroke="#b8b8b8" stroke-width="3"' : ''));
    case 'shape': return svg(SHAPES[a](b ? COLORS[b] : SHAPE_COLOR[a]));
    case 'cs': return svg(SHAPES[b](COLORS[a]));
    case 'face': return svg(faceSVG(a));
    case 'pos': return svg(posScene(a));
    case 'big': return svg(PICS[a]());
    case 'small': return svg(G('translate(28 34) scale(.44)', PICS[a]()));
    case 'mid': return svg(G('translate(14 18) scale(.72)', PICS[a]()));
    case 'duo': return svg(G('translate(0 22) scale(.54)', PICS[a]()) + G('translate(46 24) scale(.54)', PICS[b]()));
    case 'tall': return svg(G('translate(20 0) scale(.6 1)', PICS[a]()));
    case 'short': return svg(G('translate(20 48) scale(.6 .5)', PICS[a]()));
    case 'long': return svg(G('translate(0 22) scale(1 .6)', PICS[a]()));
    case 'shortl': return svg(G('translate(28 24) scale(.45 .6)', PICS[a]()));
    case 'water': return svg(R(6, 34, 88, 58, '#9bdcf3', 10) + S('M6 38 q11 -6 22 0 q11 6 22 0 q11 -6 22 0 q11 6 22 0', '#6ec6e8', 3) + G(`translate(31 ${a === 'float' ? 6 : 52}) scale(.38)`, PICS[b]()));
    case 'person': return svg((PEOPLE[a] || PEOPLE.kid)());
    case 'act': return svg((ACTS[a] || ACTS.words)());
    case 'season': return svg(seasonTree(a));
    case 'drums': return svg(Array.from({ length: Number(a) }, (_, i) => G(`translate(${(100 - Number(a) * 32) / 2 + i * 32} 34) scale(.32)`, PICS.drum())).join(''));
    case 'basket': return svg(S('M24 46 q26 -40 52 0', '#8a5a2b', 5) + P('M12 44 h76 l-9 42 h-58 z', COLORS[a] || '#d9a566') + S('M20 58 h60 M24 72 h52', '#ffffff66', 3));
    default: return svg(C(50, 50, 30, '#e6d6b0'));
  }
}

/** True when a spec can be drawn. Used by the content check test. */
export function specKnown(spec) {
  const [kind, a, b] = String(spec).split(':');
  if (a === undefined) return hasPic(kind);
  const pic = (k) => k in PICS;
  switch (kind) {
    case 'L': case 'W': case 'N': return a.length > 0;
    case 'n': return Number(a) === 0 || (Number(a) > 0 && pic(b));
    case 'color': return a in COLORS;
    case 'shape': return a in SHAPES && (!b || b in COLORS);
    case 'cs': return a in COLORS && b in SHAPES;
    case 'face': return a in FACES;
    case 'pos': return ['in', 'on', 'under', 'next', 'above', 'between', 'near', 'far'].includes(a);
    case 'duo': return pic(a) && pic(b);
    case 'big': case 'small': case 'mid': case 'tall': case 'short': case 'long': case 'shortl': return pic(a);
    case 'water': return (a === 'float' || a === 'sink') && pic(b);
    case 'person': return a in PEOPLE;
    case 'act': return a in ACTS;
    case 'season': return ['spring', 'summer', 'fall', 'winter'].includes(a);
    case 'drums': return Number(a) > 0;
    case 'basket': return a in COLORS;
    default: return false;
  }
}

/** UI icons for the control bar. */
export const ICONS = {
  home: svg(P('M10 50 l40 -36 l40 36 z', '#e5484d') + R(22, 48, 56, 40, '#ffe0a3', 4) + R(43, 62, 14, 26, '#8a5a2b', 2), 'icon'),
  replay: svg(P('M16 36 h20 l24 -20 v68 l-24 -20 h-20 z', '#fff') + S('M70 34 q12 16 0 32 M80 24 q20 26 0 52', '#fff', 6), 'icon'),
  help: svg(G('translate(6 4) scale(.88)', PICS.hand()) + C(82, 20, 10, '#f7c93b'), 'icon'),
  soundOn: svg(P('M14 38 h18 l22 -18 v60 l-22 -18 h-18 z', INK) + S('M66 36 q10 14 0 28', INK, 6), 'icon'),
  soundOff: svg(P('M14 38 h18 l22 -18 v60 l-22 -18 h-18 z', INK) + S('M64 38 l22 24 M86 38 l-22 24', '#e5484d', 7), 'icon'),
  go: svg(P('M30 16 l48 34 l-48 34 z', '#fff'), 'icon'),
  check: svg(S('M18 54 l20 20 l44 -48', '#fff', 12), 'icon'),
  undo: svg(S('M30 34 h28 a20 20 0 0 1 0 40 h-26', INK, 9) + P('M34 14 l-24 20 l24 20 z', INK), 'icon'),
  back: svg(P('M70 16 l-48 34 l48 34 z', '#fff'), 'icon'),
  gear: svg(C(50, 50, 30, '#7a8794') + C(50, 50, 12, '#fff8e7') + S('M50 8 v14 M50 78 v14 M8 50 h14 M78 50 h14 M20 20 l10 10 M70 70 l10 10 M80 20 l-10 10 M30 70 l-10 10', '#7a8794', 9), 'icon'),
  nest: svg(PICS.nest() + E(36, 42, 11, 15, '#fff8e7', SK) + E(54, 38, 12, 16, '#ffe0a3', SK) + E(70, 44, 10, 14, '#d5e8fb', SK), 'icon'),
  pebble: svg(E(50, 54, 34, 26, '#b9c4cf') + E(42, 46, 12, 7, '#dfe6ee'), 'icon'),
  thumb: svg(ACTS.thumb(), 'icon'),
  stopHand: svg(PICS.stop(), 'icon'),
};

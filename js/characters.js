// characters.js: original inline SVG characters. Every character shares one face
// rig so the states (idle, happy, curious, thinking, listening, encouraging,
// surprised, sleeping) are driven by a data-state attribute and CSS only.
const INK = '#3b2f2f';

function face(x, y, s = 1, gap = 20, mouth = true) {
  const eye = (cx) => `<g class="eye"><circle cx="${cx}" cy="0" r="12" fill="#fff"/><circle class="pupil" cx="${cx}" cy="1" r="6.5" fill="${INK}"/><circle cx="${cx + 2.5}" cy="-2" r="2.2" fill="#fff"/></g>`;
  const shut = (cx) => `<path d="M${cx - 9} 1 q9 8 18 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  return `<g class="face" transform="translate(${x} ${y}) scale(${s})">
    <circle cx="${-gap - 13}" cy="15" r="7" fill="#ff9a9a" opacity=".45"/><circle cx="${gap + 13}" cy="15" r="7" fill="#ff9a9a" opacity=".45"/>
    <g class="eyes-open">${eye(-gap)}${eye(gap)}</g>
    <g class="eyes-shut">${shut(-gap)}${shut(gap)}</g>
    ${mouth ? `<path class="m-smile" d="M-12 18 q12 12 24 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path class="m-open" d="M-14 16 q14 22 28 0 z" fill="#8a2f3d"/>
    <ellipse class="m-o" cx="0" cy="23" rx="6" ry="8" fill="#8a2f3d"/>` : ''}
  </g>`;
}

const BODIES = {
  dino: () => `
    <g class="tail"><path d="M62 162 q-48 6 -50 -32 q14 24 54 8 z" fill="#5bb85a"/></g>
    <ellipse cx="78" cy="204" rx="20" ry="10" fill="#4aa64c"/><ellipse cx="122" cy="204" rx="20" ry="10" fill="#4aa64c"/>
    <ellipse cx="100" cy="154" rx="52" ry="50" fill="#6cc56b"/>
    <ellipse cx="100" cy="162" rx="34" ry="34" fill="#d6f5c0"/>
    <ellipse cx="50" cy="146" rx="10" ry="17" fill="#6cc56b" transform="rotate(20 50 146)"/>
    <g class="arm"><ellipse cx="150" cy="146" rx="10" ry="17" fill="#6cc56b" transform="rotate(-20 150 146)"/></g>
    <g class="head">
      <path d="M84 30 l8 -16 l8 14 l8 -16 l8 18 z" fill="#4aa64c"/>
      <ellipse cx="100" cy="78" rx="57" ry="50" fill="#6cc56b"/>
      <circle cx="93" cy="96" r="1.8" fill="#3d8f41"/><circle cx="107" cy="96" r="1.8" fill="#3d8f41"/>
      ${face(100, 74)}
    </g>
    <path d="M56 118 q44 22 88 0 l3 14 q-47 24 -94 0 z" fill="#ff7a59"/>
    <path d="M128 130 l20 28 l-17 -5 l-6 13 z" fill="#f2603f"/>`,

  rexi: () => `
    <g class="tail"><path d="M138 166 q52 0 50 -42 q-14 28 -54 16 z" fill="#ec8f3a"/></g>
    <ellipse cx="78" cy="204" rx="22" ry="11" fill="#e0842f"/><ellipse cx="124" cy="204" rx="22" ry="11" fill="#e0842f"/>
    <ellipse cx="100" cy="154" rx="46" ry="52" fill="#f6a04d"/>
    <ellipse cx="100" cy="164" rx="28" ry="36" fill="#ffe2bd"/>
    <ellipse cx="60" cy="140" rx="7" ry="12" fill="#f6a04d" transform="rotate(35 60 140)"/>
    <g class="arm"><ellipse cx="140" cy="140" rx="7" ry="12" fill="#f6a04d" transform="rotate(-35 140 140)"/></g>
    <g class="head">
      <circle cx="68" cy="32" r="9" fill="#e0842f"/><circle cx="132" cy="32" r="9" fill="#e0842f"/>
      <rect x="38" y="28" width="124" height="90" rx="42" fill="#f6a04d"/>
      <path d="M46 92 q54 26 108 0 q-6 26 -54 26 q-48 0 -54 -26 z" fill="#ffe2bd"/>
      <circle cx="92" cy="88" r="2" fill="#c96f22"/><circle cx="108" cy="88" r="2" fill="#c96f22"/>
      ${face(100, 62, 1, 25)}
    </g>`,

  tri: () => `
    <g class="tail"><path d="M150 170 q36 0 36 -26 q-12 16 -40 8 z" fill="#5b93d6"/></g>
    <rect x="58" y="186" width="22" height="24" rx="10" fill="#5b93d6"/><rect x="120" y="186" width="22" height="24" rx="10" fill="#5b93d6"/>
    <ellipse cx="100" cy="162" rx="54" ry="42" fill="#6fa8e8"/>
    <ellipse cx="100" cy="170" rx="32" ry="28" fill="#d5e8fb"/>
    <g class="arm"></g>
    <g class="head">
      <circle cx="100" cy="72" r="66" fill="#4f86c9"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * (1 + i / 6); return `<circle cx="${(100 + 58 * Math.cos(a)).toFixed(1)}" cy="${(72 + 58 * Math.sin(a)).toFixed(1)}" r="7" fill="#ffe9b8"/>`; }).join('')}
      <path d="M66 52 l-8 -34 l22 26 z" fill="#fff3d6"/><path d="M134 52 l8 -34 l-22 26 z" fill="#fff3d6"/>
      <ellipse cx="100" cy="88" rx="48" ry="42" fill="#6fa8e8"/>
      <path d="M92 104 l8 -16 l8 16 z" fill="#fff3d6"/>
      ${face(100, 78, 1, 22)}
    </g>`,

  stego: () => `
    <g class="tail"><path d="M150 160 q44 4 42 -30 q-12 20 -46 12 z" fill="#9577cf"/><path d="M182 132 l8 -14 l2 16 z" fill="#ffe9b8"/></g>
    <g class="plates">${[[46, 112], [68, 92], [100, 82], [132, 92], [154, 112]].map(([x, y]) => `<path class="plate" d="M${x} ${y - 20} l15 20 l-15 16 l-15 -16 z"/>`).join('')}</g>
    <rect x="56" y="186" width="22" height="24" rx="10" fill="#9577cf"/><rect x="122" y="186" width="22" height="24" rx="10" fill="#9577cf"/>
    <ellipse cx="100" cy="158" rx="60" ry="46" fill="#a98bdd"/>
    <ellipse cx="100" cy="176" rx="36" ry="24" fill="#e6dbfa"/>
    <g class="arm"></g>
    <g class="head">
      <ellipse cx="100" cy="128" rx="44" ry="38" fill="#b79be6"/>
      ${face(100, 122, 0.95, 20)}
    </g>`,

  ptera: () => `
    <g class="wing-l"><path d="M76 124 q-64 -44 -70 22 q18 -14 30 0 q12 -12 24 0 q10 -10 22 -2 z" fill="#f0bf35"/></g>
    <g class="arm"><path d="M124 124 q64 -44 70 22 q-18 -14 -30 0 q-12 -12 -24 0 q-10 -10 -22 -2 z" fill="#f0bf35"/></g>
    <path d="M84 196 l-6 12 h14 z" fill="#f08a3c"/><path d="M116 196 l-6 12 h14 z" fill="#f08a3c"/>
    <ellipse cx="100" cy="158" rx="32" ry="42" fill="#f7d154"/>
    <ellipse cx="100" cy="166" rx="20" ry="28" fill="#fff3c4"/>
    <path d="M78 124 L124 176" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>
    <rect x="112" y="166" width="26" height="22" rx="5" fill="#a9713a"/><path d="M112 172 h26 v4 q-13 8 -26 0 z" fill="#8a5a2b"/><circle cx="125" cy="180" r="2.5" fill="#ffe9b8"/>
    <g class="head">
      <path d="M124 60 q44 -34 56 -8 q-28 -2 -40 28 z" fill="#f08a3c"/>
      <ellipse cx="100" cy="84" rx="42" ry="38" fill="#f7d154"/>
      <path d="M82 98 q18 28 36 0 q-18 9 -36 0 z" fill="#f08a3c"/>
      ${face(100, 78, 1, 19, false)}
    </g>`,

  bronto: () => `
    <g class="tail"><path d="M158 176 q34 2 36 -26 q-12 16 -40 10 z" fill="#3fa69c"/></g>
    <rect x="62" y="184" width="22" height="26" rx="10" fill="#3fa69c"/><rect x="136" y="184" width="22" height="26" rx="10" fill="#3fa69c"/>
    <ellipse cx="112" cy="166" rx="62" ry="38" fill="#4db6ac"/>
    <circle cx="120" cy="146" r="7" fill="#8fd9d1"/><circle cx="142" cy="156" r="5" fill="#8fd9d1"/><circle cx="100" cy="152" r="4" fill="#8fd9d1"/>
    <g class="arm"></g>
    <g class="head">
      <path d="M92 158 q-30 -52 -20 -104" fill="none" stroke="#4db6ac" stroke-width="32" stroke-linecap="round"/>
      <ellipse cx="74" cy="44" rx="34" ry="28" fill="#4db6ac"/>
      ${face(74, 40, 0.72, 20)}
    </g>`,
};


// Teacher accessories: each mentor wears something that says what they teach.
const INKC = '#3b2f2f';
const ACC = {
  dino: `<g class="acc"><path d="M62 54 l38 -18 l38 18 l-38 16 z" fill="#2b3a67"/><path d="M80 62 v14 q20 10 40 0 v-14 l-20 8 z" fill="#2b3a67"/><path d="M138 54 v26" stroke="#f7c948" stroke-width="3" stroke-linecap="round"/><circle cx="138" cy="84" r="4.5" fill="#f7c948"/></g>`,
  rexi: `<g class="acc" fill="none" stroke="${INKC}" stroke-width="4.2"><circle cx="75" cy="62" r="17" fill="#fff" fill-opacity=".18"/><circle cx="125" cy="62" r="17" fill="#fff" fill-opacity=".18"/><path d="M92 60 q8 -6 16 0" stroke-linecap="round"/><path d="M58 60 l-10 -4 M142 60 l10 -4" stroke-linecap="round"/></g>`,
  tri: `<g class="acc"><path d="M82 118 l18 10 l18 -10 l-6 18 l-12 -6 l-12 6 z" fill="#ff6b6b"/><circle cx="100" cy="124" r="5" fill="#d94a4a"/><g font-weight="900" font-size="15" fill="#fff" text-anchor="middle"><circle cx="152" cy="40" r="16" fill="#f2a93b"/><text x="152" y="46">3</text></g></g>`,
  stego: `<g class="acc"><path d="M60 138 q40 22 80 0 l2 14 q-42 26 -84 0 z" fill="#ff8fb1"/><path d="M100 152 c-9 -9 -18 -1 -10 8 l10 9 l10 -9 c8 -9 -1 -17 -10 -8 z" fill="#ff5f8e" transform="translate(0 -6)"/></g>`,
  ptera: `<g class="acc"><path d="M62 62 q38 -34 76 0 l-4 10 q-34 -22 -68 0 z" fill="#8a5a2b"/><rect x="68" y="56" width="64" height="9" rx="4" fill="#a9713a"/><circle cx="82" cy="52" r="9" fill="#9fd4f0" stroke="#5a7d93" stroke-width="3"/><circle cx="118" cy="52" r="9" fill="#9fd4f0" stroke="#5a7d93" stroke-width="3"/></g>`,
  bronto: `<g class="acc"><path d="M42 36 q32 -34 64 -4 q-30 -10 -64 4 z" fill="#e5484d"/><circle cx="74" cy="20" r="5" fill="#e5484d"/><g transform="rotate(35 108 40)"><rect x="104" y="16" width="6" height="40" rx="3" fill="#f2c14e"/><path d="M104 56 h6 l-3 10 z" fill="#d94a4a"/></g></g>`,
};
function withAccessory(id, body) {
  const a = ACC[id];
  if (!a) return body;
  if (id === 'dino') return body.replace('<path d="M56 118', `${a}<path d="M56 118`);   // sits on the head, before the scarf
  return body.replace(/<\/g>\s*$/, `${a}</g>`);
}

export const CHARACTERS = {
  dino: { name: 'DINO', role: 'Head mentor', sound: 'dino' },
  rexi: { name: 'Rexi', role: 'Reading and sounds', sound: 'rexi' },
  tri: { name: 'Tri', role: 'Numbers and shapes', sound: 'tri' },
  stego: { name: 'Stego', role: 'Feelings and friends', sound: 'stego' },
  ptera: { name: 'Ptera', role: 'Nature and wonder', sound: 'ptera' },
  bronto: { name: 'Bronto', role: 'Making and moving', sound: 'bronto' },
};

/** SVG markup for a character in a given state. */
export function characterSVG(id, state = 'idle') {
  const body = withAccessory(BODIES[id] ? id : 'dino', (BODIES[id] || BODIES.dino)());
  return `<svg class="char char-${id}" data-state="${state}" viewBox="0 0 200 220" role="img" aria-label="${CHARACTERS[id]?.name || 'DINO'}"><g class="char-body">${body}</g><g class="zzz" aria-hidden="true"><path d="M150 40 h14 l-14 14 h14" fill="none" stroke="#6b8fb5" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M172 18 h10 l-10 10 h10" fill="none" stroke="#6b8fb5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}

/** Baby dino for the Hatchery. Each one gets its own colors and features from its recipe. */
export function babySVG(recipe = {}) {
  const h = recipe.hue ?? 120;
  const kind = recipe.kind ?? 0;
  const body = `hsl(${h} 62% 62%)`;
  const dark = `hsl(${h} 55% 48%)`;
  const light = `hsl(${h} 75% 88%)`;
  const extras = [
    `<path d="M42 20 l4 -9 l4 8 l4 -9 l4 10 z" fill="${dark}"/>`,
    `<circle cx="50" cy="40" r="27" fill="${dark}"/><path d="M46 50 l4 -9 l4 9 z" fill="#fff3d6"/>`,
    `<path d="M62 26 q20 -16 26 -4 q-14 0 -20 14 z" fill="hsl(${(h + 40) % 360} 80% 60%)"/>`,
    `<path d="M30 30 l6 -12 l6 12 z M44 20 l6 -12 l6 12 z M58 30 l6 -12 l6 12 z" fill="hsl(${(h + 300) % 360} 70% 65%)"/>`,
    `<circle cx="36" cy="64" r="3" fill="${light}"/><circle cx="64" cy="70" r="3.5" fill="${light}"/><circle cx="60" cy="58" r="2.5" fill="${light}"/>`,
  ];
  const behind = kind === 1 || kind === 3 ? extras[kind] : '';
  const front = kind === 1 || kind === 3 ? '' : extras[kind];
  return `<svg class="baby" viewBox="0 0 100 100" aria-hidden="true">
    ${kind === 1 ? behind : ''}
    <ellipse cx="50" cy="68" rx="24" ry="22" fill="${body}"/>
    <ellipse cx="50" cy="72" rx="15" ry="14" fill="${light}"/>
    ${kind === 3 ? behind : ''}
    <circle cx="50" cy="40" r="22" fill="${body}"/>
    ${kind === 1 ? `<path d="M46 50 l4 -9 l4 9 z" fill="#fff3d6"/>` : front}
    <circle cx="41" cy="38" r="6" fill="#fff"/><circle cx="59" cy="38" r="6" fill="#fff"/>
    <circle cx="42" cy="39" r="3.2" fill="${INK}"/><circle cx="60" cy="39" r="3.2" fill="${INK}"/>
    <path d="M44 49 q6 6 12 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M22 78 l7 -8 l7 8 l7 -8 l7 8 l7 -8 l7 8 l7 -8 l7 8 q-4 18 -28 18 q-24 0 -28 -18 z" fill="#fff8e7" stroke="#e6d6b0" stroke-width="1.5"/>
  </svg>`;
}

/** Small picture for each land on the valley map. */
export function landSVG(id) {
  const art = {
    ll: `<ellipse cx="60" cy="78" rx="52" ry="30" fill="#6ec6e8"/><ellipse cx="60" cy="74" rx="40" ry="20" fill="#9bdcf3"/>
      <circle cx="60" cy="72" r="24" fill="#7ccf78"/><path d="M60 72 l20 -14" stroke="#9bdcf3" stroke-width="5"/>
      <text x="56" y="84" font-size="30" font-weight="800" text-anchor="middle" fill="#fff" font-family="inherit">A</text>
      <path d="M100 76 v-40 M108 80 v-30" stroke="#5a9a50" stroke-width="4" stroke-linecap="round"/><ellipse cx="100" cy="34" rx="4" ry="9" fill="#8a5a2b"/><ellipse cx="108" cy="48" rx="4" ry="9" fill="#8a5a2b"/>`,
    nn: `<path d="M12 70 q48 54 96 0 z" fill="#a9713a"/><path d="M12 70 q48 20 96 0" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="40" cy="58" rx="14" ry="19" fill="#fff8e7"/><ellipse cx="62" cy="52" rx="15" ry="21" fill="#ffe0a3"/><ellipse cx="84" cy="58" rx="14" ry="19" fill="#d5e8fb"/>
      <circle cx="40" cy="58" r="3" fill="#6fa8e8"/><circle cx="57" cy="52" r="3" fill="#f08a3c"/><circle cx="67" cy="52" r="3" fill="#f08a3c"/><circle cx="78" cy="58" r="3" fill="#6fa8e8"/><circle cx="84" cy="52" r="3" fill="#6fa8e8"/><circle cx="90" cy="58" r="3" fill="#6fa8e8"/>`,
    ww: `<rect x="28" y="62" width="10" height="36" rx="4" fill="#8a5a2b"/><circle cx="33" cy="48" r="26" fill="#5fb86a"/>
      <rect x="82" y="68" width="9" height="30" rx="4" fill="#8a5a2b"/><path d="M86 18 l26 54 h-52 z" fill="#3f9d6a"/>
      <circle cx="62" cy="64" r="17" fill="#eaf8ff" stroke="#f0bf35" stroke-width="6"/><path d="M74 78 l16 18" stroke="#f0bf35" stroke-width="8" stroke-linecap="round"/>`,
    ff: `<rect x="20" y="66" width="9" height="32" rx="4" fill="#8a5a2b"/><circle cx="24" cy="52" r="22" fill="#8fcf7a"/>
      <rect x="90" y="66" width="9" height="32" rx="4" fill="#8a5a2b"/><circle cx="95" cy="52" r="22" fill="#6dbf73"/>
      <path d="M60 96 q-34 -24 -26 -44 q8 -16 26 -2 q18 -14 26 2 q8 20 -26 44 z" fill="#b79be6"/>
      <circle cx="52" cy="62" r="3" fill="#3b2f2f"/><circle cx="68" cy="62" r="3" fill="#3b2f2f"/><path d="M53 72 q7 6 14 0" fill="none" stroke="#3b2f2f" stroke-width="2.5" stroke-linecap="round"/>`,
    bh: `<path d="M4 100 q56 -84 112 0 z" fill="#8fcf7a"/><path d="M28 100 q32 -40 64 0 z" fill="#a8dd8f"/>
      <rect x="52" y="20" width="16" height="46" rx="4" fill="#ff7a59" transform="rotate(24 60 44)"/><path d="M41 62 l5 14 l10 -8 z" fill="#ffd9c9" transform="rotate(4 48 68)"/>
      <path d="M22 44 q12 -14 22 0 q10 12 20 -2" fill="none" stroke="#4db6ac" stroke-width="5" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${art[id] || ''}</svg>`;
}

// rewards.js: Story Pebbles and the Hatchery. Rewards are permanent, never
// competitive and never punishing: babies do not get hungry, sad or lost.
import { el } from './utils.js';
import { babySVG, characterSVG } from './characters.js';
import { optionHTML, ICONS } from './art.js';
import { chirp } from './audio.js';
import { profile, update, settings } from './state.js';
import { onTap } from './accessibility.js';

/** Recipe for baby number i. The first ones are hand-named; after that they are generated, so every baby is unique. */
export function babyRecipe(data, i) {
  if (i < data.babies.length) return data.babies[i];
  const { first, last } = data.nameParts;
  const k = i - data.babies.length;
  return { name: first[(k * 7) % first.length] + last[(k * 3 + Math.floor(k / first.length)) % last.length], hue: (i * 47) % 360, kind: i % 5 };
}

/** Add a newly hatched baby to the profile. Returns its index. */
export function hatchBaby(p, day) {
  p.rewards.babies.push({ i: p.rewards.babies.length, d: day });
  return p.rewards.babies.length - 1;
}

const PER_PAGE = 6;

export function showHatchery(kit, { celebrate = null, onLeave }) {
  const id = kit.enter();
  const data = kit.data.rewards;
  const p = profile();
  let food = null;
  let page = celebrate ? Math.floor(Math.max(0, celebrate.babyIndex) / PER_PAGE) : Math.floor(Math.max(0, p.rewards.babies.length - 1) / PER_PAGE);

  const nest = el('div', { class: 'nest-big', 'aria-hidden': 'true', html: optionHTML('nest') });
  const shown = Math.min(p.rewards.pebbles, 18);
  for (let i = 0; i < shown; i++) {
    const pb = el('div', { class: 'pb', html: ICONS.pebble });
    pb.style.left = `${14 + ((i * 37) % 60)}%`;
    pb.style.top = `${30 + ((i * 23) % 24)}%`;
    pb.style.animationDelay = `${i * 30}ms`;
    nest.append(pb);
  }
  const count = el('div', { class: 'pebble-count', 'aria-label': `${p.rewards.pebbles} story pebbles` }, el('span', { html: ICONS.pebble, 'aria-hidden': 'true' }), String(p.rewards.pebbles));
  const foods = el('div', { class: 'foods', role: 'group', 'aria-label': 'Treats' });
  const foodBtns = data.treats.map((t) => {
    const b = el('button', { type: 'button', 'aria-label': t, 'aria-pressed': 'false', html: optionHTML(t) });
    onTap(b, () => { food = food === t ? null : t; foodBtns.forEach((x, i) => x.setAttribute('aria-pressed', String(data.treats[i] === food))); kit.sfx('pop'); kit.say(t); });
    foods.append(b);
    return b;
  });
  const dino = el('div', { 'aria-hidden': 'true', html: characterSVG('dino', 'happy') });
  dino.style.width = 'min(18vh, 130px)';
  const grid = el('div', { class: 'babies' });
  const prev = el('button', { type: 'button', 'aria-label': 'Earlier babies', html: ICONS.back });
  const next = el('button', { type: 'button', 'aria-label': 'More babies', html: ICONS.go });
  const pager = el('div', { class: 'pager' }, prev, next);
  const root = el('div', { class: 'hatch' }, el('div', { class: 'left' }, nest, count, foods, dino), el('div', { class: 'right' }, grid, pager));
  kit.show(root);

  function babyButton(entry, hidden) {
    const r = babyRecipe(data, entry.i);
    const b = el('button', { class: 'baby-btn', type: 'button', 'aria-label': `Baby dino ${r.name}`, html: hidden ? optionHTML('egg') : babySVG(r) });
    onTap(b, () => {
      if (!kit.alive(id) || b.dataset.egg) return;
      chirpFor(entry.i);
      b.classList.remove('joy'); void b.offsetWidth; b.classList.add('joy');
      if (food) {
        b.querySelector('.heart')?.remove();
        b.append(el('span', { class: 'heart', 'aria-hidden': 'true', html: optionHTML('heart') }));
        update((s) => { s.profiles[s.active].rewards.treats++; });
        kit.say(`Yum! ${r.name} loves the ${food}.`);
      } else kit.say(`This is ${r.name}.`);
    });
    return b;
  }
  const chirpFor = (i) => { if (!settings().muted) chirp(i + 1); };

  function draw() {
    const babies = profile().rewards.babies;
    const pages = Math.max(1, Math.ceil(babies.length / PER_PAGE));
    page = Math.min(page, pages - 1);
    grid.replaceChildren();
    if (!babies.length) {
      const egg = el('button', { class: 'baby-btn egg', type: 'button', 'aria-label': 'An egg, waiting to hatch', html: optionHTML('egg') });
      onTap(egg, () => { kit.sfx('tap'); kit.say('Finish a Dino Day to hatch this egg!'); });
      grid.append(egg);
    }
    babies.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).forEach((entry) => {
      const fresh = celebrate && entry.i === celebrate.babyIndex && !celebrate.shown;
      const b = babyButton(entry, fresh);
      if (fresh) { b.dataset.egg = '1'; b.classList.add('egg'); }
      b.dataset.i = entry.i;
      grid.append(b);
    });
    pager.hidden = pages <= 1;
    prev.disabled = page === 0; next.disabled = page >= pages - 1;
  }
  onTap(prev, () => { page--; draw(); kit.sfx('tap'); });
  onTap(next, () => { page++; draw(); kit.sfx('tap'); });
  draw();

  kit.setHelp(() => kit.say(kit.line('hatchery')));
  kit.setHome(() => onLeave());

  (async () => {
    if (!celebrate) { kit.say(kit.lines('hatchery'), { replay: true }); return; }
    // End of a Dino Day: celebrate, hatch, then a calm goodbye.
    kit.sfx('cheer');
    await kit.say(kit.line('dayDone'));
    if (!kit.alive(id)) return;
    const eggBtn = grid.querySelector(`[data-i="${celebrate.babyIndex}"]`);
    const r = babyRecipe(data, celebrate.babyIndex);
    kit.sfx('crack');
    await kit.say(kit.line('hatch'));
    if (!kit.alive(id)) return;
    celebrate.shown = true;
    if (eggBtn) { eggBtn.innerHTML = babySVG(r); eggBtn.classList.remove('egg'); eggBtn.classList.add('new'); delete eggBtn.dataset.egg; }
    chirpFor(celebrate.babyIndex);
    await kit.say(`This is ${r.name}!`);
    if (celebrate.woke && kit.alive(id)) await kit.say(kit.line('newLand'));
    if (!kit.alive(id)) return;
    if (settings().ending === 'nap') {
      kit.sfx('yawn');
      dino.querySelector('.char').dataset.state = 'encouraging';
      await kit.say([kit.line('yawn')], { replay: true });
      if (kit.alive(id)) dino.querySelector('.char').dataset.state = 'sleeping';
    } else await kit.say(kit.line('goodbyes'), { replay: true });
  })();
}

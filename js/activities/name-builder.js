// name-builder: build the child's own name from scrambled letter tiles.
import { el, shuffle } from '../utils.js';

export async function run(ctx, r, { demo = false } = {}) {
  const chars = [...r.name];
  const isLetter = (c) => /\p{L}/u.test(c);
  const wrap = el('div', { class: 'seq' });
  ctx.play.append(wrap);
  if (r.model && !r.ghost) wrap.append(el('div', { class: 'name-model', text: r.name, 'aria-hidden': 'true' }));
  const slotRow = el('div', { class: 'name-slots' });
  const tileRow = el('div', { class: 'name-tiles' });
  wrap.append(slotRow, tileRow);

  const slots = chars.map((c) => {
    const s = el('div', { class: 'name-slot' });
    if (!isLetter(c)) { s.textContent = c; s.classList.add('filled'); s.dataset.done = '1'; } else if (r.ghost) s.append(el('span', { class: 'ghost', text: c }));
    slotRow.append(s);
    return s;
  });
  let order = shuffle([...chars.filter(isLetter), ...r.extra]);
  if (order.length > 1 && order.join('') === chars.filter(isLetter).join('')) order = [...order.slice(1), order[0]];
  const tiles = order.map((c) => {
    const b = el('button', { class: 'tile', type: 'button', 'aria-label': `letter ${c}`, text: c });
    b.dataset.c = c;
    tileRow.append(b);
    return b;
  });

  let misses = 0; let glowUsed = false; let demoing = false;
  let finish; const done = new Promise((res) => { finish = res; });
  const nextIndex = () => slots.findIndex((s) => !s.dataset.done);
  const markNext = () => slots.forEach((s, i) => s.classList.toggle('next', i === nextIndex()));
  const rightTile = () => tiles.find((t) => !t.classList.contains('used') && t.dataset.c === chars[nextIndex()]);

  function place(tile) {
    const i = nextIndex();
    slots[i].textContent = chars[i];
    slots[i].classList.add('filled');
    slots[i].dataset.done = '1';
    tile.classList.add('used'); tile.classList.remove('glow'); tile.disabled = true;
    ctx.sfx('place');
    markNext();
    if (nextIndex() === -1) {
      tiles.forEach((t) => { t.disabled = true; t.classList.add('dim'); });
      ctx.sfx('chime'); ctx.guide('happy');
      finish(misses === 0 && !ctx.usedHelp() ? 'independent' : !glowUsed ? 'retry' : 'assisted');
    } else ctx.say(`{L:${chars[i]}}`);
  }

  for (const t of tiles) {
    ctx.tap(t, async () => {
      const i = nextIndex();
      if (i === -1 || demoing || t.classList.contains('used')) return;
      if (t.dataset.c === chars[i]) return place(t);
      misses++;
      t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 400);
      if (misses >= 2) { glowUsed = true; rightTile()?.classList.add('glow'); await ctx.miss(2); } else await ctx.miss(1, `We need {L:${chars[i]}} next.`);
    }, { answer: true, gap: 250 });
  }
  ctx.onHelp(() => { const i = nextIndex(); if (i >= 0) ctx.say(['Look at the first empty box.', `We need {L:${chars[i]}} next.`]); });

  markNext();
  await ctx.instruct(r.say);
  if (demo && rightTile()) {
    demoing = true;
    await ctx.say(ctx.line('watch'));
    const t = rightTile();
    await ctx.point(t); await ctx.point(slots[nextIndex()]);
    if (nextIndex() >= 0 && !t.classList.contains('used')) place(t);
    ctx.pointOff(); demoing = false;
    await ctx.say(ctx.line('yourTurn'));
  }
  if (nextIndex() === -1) return done;
  ctx.idle('Tap the next letter of your name.', () => { const t = rightTile(); if (t) { t.classList.remove('pulse'); void t.offsetWidth; t.classList.add('pulse'); } });
  const result = await done;
  await ctx.sleep(300);
  await ctx.say('{name}! That spells your name.');
  return result;
}

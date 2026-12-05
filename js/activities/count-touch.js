// count-touch: touch each object once while DINO counts, then say how many.
// Also plays add and take-away stories with real objects, never equations.
import { el, numWord } from '../utils.js';
import { optionHTML } from '../art.js';
import { choose } from './choice-tap.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const eggs = (n) => `${numWord(n)} ${n === 1 ? 'egg' : 'eggs'}`;

export async function run(ctx, r, { demo = false } = {}) {
  const total = r.mode === 'take' ? r.a : r.n;
  const field = el('div', { class: `count-field${total > 10 ? ' many' : ''}` });
  field.style.setProperty('--sz', `${total <= 3 ? 150 : total <= 6 ? 128 : total <= 10 ? 108 : 96}px`);
  const big = el('div', { class: 'count-say', 'aria-hidden': 'true' });
  ctx.play.append(field, big);
  const items = Array.from({ length: total }, (_, i) => {
    const b = el('button', { class: 'count-item', type: 'button', 'aria-label': `${r.word} ${i + 1}`, html: optionHTML(r.pic) });
    field.append(b);
    return b;
  });

  if (r.mode === 'add') {
    items.slice(r.a).forEach((b) => { b.hidden = true; });
    await ctx.say(`${cap(eggs(r.a))} in the nest.`);
    items.slice(r.a).forEach((b) => { b.hidden = false; });
    ctx.sfx('pop');
    await ctx.instruct([`${cap(numWord(r.b))} more ${r.b === 1 ? 'rolls' : 'roll'} in.`, 'Touch each egg. Count them all.']);
  } else if (r.mode === 'take') {
    await ctx.say(`${cap(eggs(r.a))} in the nest.`);
    items.slice(r.a - r.b).forEach((b) => b.classList.add('gone'));
    ctx.sfx('crack');
    await ctx.instruct([`${cap(numWord(r.b))} ${r.b === 1 ? 'hatches' : 'hatch'} and ${r.b === 1 ? 'walks' : 'walk'} away.`, 'Touch the eggs that are left.']);
  } else {
    await ctx.instruct(r.say);
  }

  const live = items.filter((b) => !b.classList.contains('gone'));
  const n = live.length;
  let counted = 0;
  let finish; const done = new Promise((res) => { finish = res; });
  const mark = (b) => {
    counted++;
    b.classList.add('counted');
    b.append(el('span', { class: 'badge', text: String(counted) }));
    big.textContent = String(counted);
    ctx.sfx('count', counted);
  };
  const clear = () => { counted = 0; big.textContent = ''; live.forEach((b) => { b.classList.remove('counted'); b.querySelector('.badge')?.remove(); }); };

  if (demo && n >= 2) {
    await ctx.say(ctx.line('watch'));
    for (const b of live.slice(0, 2)) { await ctx.point(b); mark(b); await ctx.say(numWord(counted)); }
    ctx.pointOff(); clear();
    await ctx.say(ctx.line('yourTurn'));
  }

  for (const b of live) {
    ctx.tap(b, () => {
      if (b.classList.contains('counted') || counted >= n) { ctx.sfx('tap'); return; }   // one touch each
      mark(b);
      ctx.say(numWord(counted));
      if (counted === n) finish();
    }, { gap: 120 });
  }
  ctx.onHelp(() => ctx.say(['Touch each one, one time.', 'I will count with you.']));
  ctx.idle('Touch each one. Count with me.', () => { const next = live.find((b) => !b.classList.contains('counted')); if (next) { next.classList.remove('pulse'); void next.offsetWidth; next.classList.add('pulse'); } });
  await done;
  ctx.idleStop();
  ctx.guide('happy');
  await ctx.sleep(450);
  // The last number tells how many.
  await ctx.say(`${cap(numWord(n))}! ${cap(numWord(n))} in all.`);
  if (!r.ask) return ctx.usedHelp() ? 'retry' : 'independent';

  field.style.setProperty('--sz', '58px');
  field.style.gap = '8px';
  live.forEach((b) => { b.disabled = true; });
  ctx.guide('idle');
  return choose(ctx, { say: 'How many?', options: r.options, answer: `N:${n}`, quiet: true, clue: `We counted ${numWord(n)}.`, labels: null }, ctx.play);
}

// choice-tap: hear a prompt, tap a picture once to hear it, tap again (or the
// check button) to pick it. Also handles "follow the directions" tap sequences.
import { el } from '../utils.js';
import { optionHTML, ICONS } from '../art.js';
import { render } from '../speech.js';

export async function run(ctx, r, opts = {}) {
  if (r.show) {
    const row = el('div', { class: `show${r.show.length === 1 ? ' one' : ''}`, 'aria-hidden': 'true' });
    for (const s of r.show) row.append(el('div', { class: 'tile', html: optionHTML(s) }));
    ctx.play.append(row);
  }
  return choose(ctx, r, ctx.play, opts);
}

/** Renders the choice cards into host and resolves with the outcome. */
export async function choose(ctx, r, host, { demo = false } = {}) {
  const cards = el('div', { class: `cards n${r.options.length}` });
  const confirm = el('button', { class: 'big-btn round-btn confirm', type: 'button', 'aria-label': 'Pick this one', html: ICONS.check, hidden: true });
  host.append(cards, confirm);
  const btns = r.options.map((spec) => {
    const b = el('button', { class: 'card', type: 'button', 'aria-label': render(ctx.label(spec, r.labels)).caption, html: optionHTML(spec) });
    b.dataset.spec = spec;
    cards.append(b);
    return b;
  });

  let selected = null; let misses = 0; let step = 0; let locked = false; let demoing = false;
  let finish; const done = new Promise((res) => { finish = res; });
  const target = () => btns.find((b) => b.dataset.spec === (r.seq ? r.seq[step] : r.answer));
  const select = (b) => { selected = b; btns.forEach((x) => x.classList.toggle('sel', x === b)); confirm.hidden = !b; };
  const outcome = () => (misses === 0 && !ctx.usedHelp() ? 'independent' : misses <= 1 ? 'retry' : 'assisted');
  const startIdle = () => ctx.idle(r.say, () => btns.forEach((b) => { if (!b.classList.contains('dim')) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); } }));

  async function commit(b) {
    if (locked) return;
    if (r.any) {
      locked = true; select(null); b.classList.add('right'); ctx.sfx('chime'); ctx.guide('happy');
      return finish('practiced');
    }
    if (b === target()) {
      b.classList.remove('glow');
      if (r.seq) {
        step++;
        b.classList.add('right');
        b.append(el('span', { class: 'badge', text: String(step) }));
        select(null);
        if (step < r.seq.length) { ctx.sfx('place'); if (misses >= 2) target().classList.add('glow'); return; }
      }
      locked = true; select(null); b.classList.add('right'); ctx.sfx('chime'); ctx.guide('happy');
      return finish(outcome());
    }
    misses++;
    select(null);
    b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400);
    if (r.seq) { step = 0; btns.forEach((x) => { x.classList.remove('right', 'glow'); x.querySelector('.badge')?.remove(); }); }
    if (misses === 1) {
      await ctx.miss(1, r.clue);
    } else {
      // Errorless ending: dim the others, glow the answer, finish together.
      if (!r.seq) btns.forEach((x) => { if (x !== target()) x.classList.add('dim'); });
      target().classList.add('glow');
      await ctx.miss(2);
    }
    startIdle();
  }

  for (const b of btns) {
    ctx.tap(b, () => {
      if (locked || demoing || b.classList.contains('dim')) return;
      if (r.seq || b.classList.contains('glow') || selected === b) return commit(b);
      select(b);
      if (r.quiet) ctx.sfx('pop'); else ctx.say(ctx.label(b.dataset.spec, r.labels));
    }, { answer: true });
  }
  ctx.tap(confirm, () => { if (selected && !demoing) commit(selected); }, { answer: true });
  ctx.onHelp(() => ctx.say([ctx.line('help'), r.clue]));

  await ctx.instruct(r.say);
  if (demo && !r.any) {
    demoing = true; select(null);       // taps wait while DINO shows how
    await ctx.say(ctx.line('watch'));
    const wrong = btns.find((b) => b !== target());
    if (wrong && Math.random() < 0.4) {
      // DINO makes a funny, obvious mistake and fixes it.
      await ctx.point(wrong); ctx.sfx('boop'); wrong.classList.add('shake');
      await ctx.say(ctx.line('oops')); wrong.classList.remove('shake');
    }
    await ctx.point(target()); ctx.sfx('pop'); target().classList.add('glow');
    ctx.pointOff();
    demoing = false;
    await ctx.say(ctx.line('yourTurn'));
  }
  startIdle();
  return done;
}

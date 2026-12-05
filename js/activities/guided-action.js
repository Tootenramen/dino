// guided-action: DINO leads something done with the body or away from the screen.
// Off-screen actions are never "verified": the child (or a grown-up) taps the thumb.
import { el, randInt } from '../utils.js';
import { optionHTML, ICONS } from '../art.js';
import { startMusic, stopMusic } from '../audio.js';

function waitTap(ctx, button) {
  return new Promise((res) => ctx.tap(button, () => res(), { answer: true }));
}

async function doSteps(ctx, r) {
  const box = el('div', { class: 'guided' });
  const pic = el('div', { class: 'pic', 'aria-hidden': 'true' });
  const thumb = el('button', { class: 'big-btn', type: 'button', 'aria-label': 'I did it', html: ICONS.thumb, hidden: true });
  box.append(pic, thumb);
  ctx.play.append(box);
  ctx.onHelp(() => ctx.say(['Do it with your body.', ctx.line('ididit')]));
  let go = null;
  ctx.tap(thumb, () => { if (go) { const f = go; go = null; f(); } }, { answer: true });
  for (const step of r.steps) {
    pic.innerHTML = optionHTML(step.pic || 'dino');
    pic.classList.remove('pop'); void pic.offsetWidth;
    thumb.hidden = true;
    ctx.guide('encouraging');
    if (step.sfx) ctx.sfx(step.sfx);
    await ctx.say(step.say, { noCaption: !!step.hush, replay: !step.hush });
    if (step.auto) { await ctx.sleep(350); continue; }
    thumb.hidden = false;
    ctx.idle(ctx.line('ididit'), () => { thumb.classList.remove('pulse'); void thumb.offsetWidth; thumb.classList.add('pulse'); });
    await new Promise((res) => { go = res; });
    ctx.idleStop();
    ctx.sfx('pop');
  }
  return 'practiced';
}

async function freezeDance(ctx, r) {
  const box = el('div', { class: 'guided' });
  const pic = el('div', { class: 'pic', 'aria-hidden': 'true', html: optionHTML('drum') });
  const stop = el('button', { class: 'big-btn', type: 'button', 'aria-label': 'All done dancing', html: ICONS.thumb });
  box.append(pic, stop);
  ctx.play.append(box);
  ctx.cleanup(stopMusic);
  let ended = false;
  const finished = waitTap(ctx, stop).then(() => { ended = true; });
  await ctx.instruct(r.steps[0].say);
  for (let i = 0; i < 3 && !ended; i++) {
    pic.innerHTML = optionHTML('drum'); pic.classList.add('dance'); ctx.guide('happy');
    startMusic();
    await Promise.race([ctx.sleep(randInt(4000, 6500)), finished]);
    stopMusic(); pic.classList.remove('dance');
    if (ended) break;
    pic.innerHTML = optionHTML('stop'); ctx.guide('surprised');
    await ctx.say('Freeze!');
    await Promise.race([ctx.sleep(2600), finished]);
  }
  stopMusic();
  if (!ended) { pic.innerHTML = optionHTML('act:thumb'); await ctx.say('What great freezing!'); }
  return 'practiced';
}

async function breathe(ctx, r, demo) {
  const box = el('div', { class: 'guided' });
  const balloon = el('button', { class: 'balloon', type: 'button', 'aria-label': 'Balloon. Press and hold to breathe in. Let go to breathe out.', html: optionHTML('balloon') });
  const dots = el('div', { class: 'breaths', 'aria-hidden': 'true' }, ...Array.from({ length: r.breaths }, () => el('i')));
  box.append(balloon, dots);
  ctx.play.append(box);
  const air = (v, out) => { balloon.classList.toggle('out', !!out); balloon.style.setProperty('--air', String(v)); };
  let count = 0; let downAt = 0;
  let finish; const done = new Promise((res) => { finish = res; });

  const press = () => { if (downAt || count >= r.breaths) return; downAt = performance.now(); air(1); ctx.sfx('inhale'); ctx.guide('listening'); ctx.say('Breathe in.'); };
  const release = () => {
    if (!downAt) return;
    const held = performance.now() - downAt; downAt = 0;
    air(0.45, true); ctx.sfx('exhale');
    if (held < 600) { ctx.say('Hold a little longer.'); return; }   // forgiving: any real hold counts
    dots.children[count].classList.add('done'); count++;
    ctx.guide('idle');
    if (count >= r.breaths) finish(ctx.usedHelp() ? 'retry' : 'independent'); else ctx.say('And out.');
  };
  balloon.addEventListener('pointerdown', (e) => { if (e.isPrimary && ctx.alive()) { try { balloon.setPointerCapture(e.pointerId); } catch { /* fine */ } press(); } });
  for (const t of ['pointerup', 'pointercancel']) balloon.addEventListener(t, () => { if (ctx.alive()) release(); });
  balloon.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && ctx.alive()) { e.preventDefault(); press(); } });
  balloon.addEventListener('keyup', (e) => { if ((e.key === ' ' || e.key === 'Enter') && ctx.alive()) { e.preventDefault(); release(); } });
  ctx.onHelp(() => ctx.say(['Press the balloon and hold.', 'Then let go slowly.']));

  await ctx.instruct(r.say);
  if (demo) {
    await ctx.say(ctx.line('watch'));
    air(1); ctx.sfx('inhale'); await ctx.say('Breathe in.'); await ctx.sleep(ctx.reduced ? 200 : 1600);
    air(0.45, true); ctx.sfx('exhale'); await ctx.say('And out.'); await ctx.sleep(ctx.reduced ? 200 : 900);
    await ctx.say(ctx.line('yourTurn'));
  }
  ctx.idle('Press and hold the balloon.', () => { balloon.classList.remove('pulse'); void balloon.offsetWidth; balloon.classList.add('pulse'); });
  const result = await done;
  await ctx.sleep(900);
  await ctx.say('Your body feels calm.');
  return result;
}

export async function run(ctx, r, { demo = false } = {}) {
  if (r.mode === 'breath') return breathe(ctx, r, demo);
  if (r.mode === 'freeze') return freezeDance(ctx, r);
  return doSteps(ctx, r);
}

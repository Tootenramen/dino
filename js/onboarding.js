// onboarding.js: "Meet DINO". Two or three minutes that teach tapping, the big
// speaker button, the two-tap choice cards and the home button.
import { el } from './utils.js';
import { characterSVG } from './characters.js';
import { optionHTML } from './art.js';
import { profile, update } from './state.js';
import { makeCtx, celebrate } from './runner.js';
import { choose } from './activities/choice-tap.js';

export async function runOnboarding(kit, done) {
  const id = kit.enter();
  const L = kit.lines('onboard');
  const frame = el('div', { class: 'act land-dino' },
    el('div', { class: 'guide' }, el('div', { class: 'guide-holder', html: characterSVG('dino', 'happy') })),
    el('div', { class: 'play' }));
  kit.show(frame);
  const ctx = makeCtx(kit, id, frame);
  kit.setHome(() => { ctx.dispose(); done(); });
  const replayBtn = document.getElementById('btnReplay');
  const homeBtn = document.getElementById('btnHome');
  ctx.cleanup(() => { replayBtn.classList.remove('nudge'); homeBtn.classList.remove('nudge'); });

  try {
    kit.sfx('dino');
    await ctx.say(L.hello);

    // 1. Tapping: three berries in three places.
    const spots = ['center', 'flex-start', 'flex-end'];
    for (let i = 0; i < 3; i++) {
      ctx.reset();
      const berry = el('button', { class: 'card', type: 'button', 'aria-label': 'berry', html: optionHTML('berry') });
      berry.style.alignSelf = spots[i];
      berry.style.width = '170px';
      ctx.play.append(berry);
      ctx.guide('encouraging');
      const tapped = new Promise((res) => ctx.tap(berry, () => res(), { answer: true }));
      await ctx.instruct(i === 0 ? L.tap : L.tapAgain[i - 1]);
      ctx.idle(L.tap[0], () => berry.classList.add('pulse'));
      await tapped;
      ctx.idleStop(); ctx.sfx('pop'); ctx.guide('happy');
      berry.classList.add('right');
      await ctx.sleep(350);
    }

    // 2. The big speaker button repeats DINO's words.
    ctx.reset();
    ctx.play.append(el('div', { class: 'guided' }, el('div', { class: 'pic', 'aria-hidden': 'true', html: optionHTML('ear') })));
    replayBtn.classList.add('nudge');
    const pressed = new Promise((res) => replayBtn.addEventListener('click', () => res(), { once: true }));
    await ctx.instruct(L.replay);
    ctx.idle(L.replay[1], () => { replayBtn.classList.remove('nudge'); void replayBtn.offsetWidth; replayBtn.classList.add('nudge'); });
    await pressed;
    ctx.idleStop(); replayBtn.classList.remove('nudge');
    if (!ctx.alive()) return;
    await ctx.sleep(1200);
    ctx.guide('happy');
    await ctx.say(L.replayDone);

    // 3. Tap once to hear, tap again to pick.
    ctx.reset();
    await choose(ctx, { say: L.choose.join(' '), options: ['ball', 'apple'], answer: 'apple', quiet: false, clue: 'Tap the apple. Then tap it again.', labels: null }, ctx.play);
    await ctx.say('You picked the apple!');

    // 4. The little house means home, any time.
    ctx.reset();
    ctx.play.append(el('div', { class: 'guided' }, el('div', { class: 'pic', 'aria-hidden': 'true', html: optionHTML('house') })));
    homeBtn.classList.add('nudge');
    await ctx.say(L.home);
    homeBtn.classList.remove('nudge');

    update((s) => { const p = s.profiles[s.active]; p.onboarded = true; p.rewards.pebbles++; });
    ctx.reset(); ctx.guide('happy');
    celebrate(ctx); kit.sfx('cheer');
    await ctx.say(L.done);
    kit.sfx('pebble');
    await ctx.sleep(400);
    ctx.dispose();
    if (profile().onboarded) done();
  } catch (e) {
    console.error('[DINO] onboarding failed:', e);
    ctx.dispose();
    update((s) => { s.profiles[s.active].onboarded = true; });
    done();
  }
}

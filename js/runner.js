// runner.js: plays one activity from start to finish. It owns the teaching loop
// (intro, demonstration, attempt, gentle feedback, celebration), records every
// item in the adaptive engine, and wraps everything in an error boundary.
import { el, wait, dayKey, pick } from './utils.js';
import { optionHTML, ICONS } from './art.js';
import { characterSVG, CHARACTERS } from './characters.js';
import { onTap, reducedMotion } from './accessibility.js';
import { stopMusic } from './audio.js';
import { setSpeaker } from './speech.js';
import { profile, update } from './state.js';
import { newRecord, recordOutcome, scheduleReview } from './adaptive.js';
import * as choiceTap from './activities/choice-tap.js';
import * as countTouch from './activities/count-touch.js';
import * as tracePath from './activities/trace-path.js';
import * as sequenceSort from './activities/sequence-sort.js';
import * as nameBuilder from './activities/name-builder.js';
import * as guidedAction from './activities/guided-action.js';
import * as stampPad from './activities/stamp-pad.js';

export const ENGINES = {
  'choice-tap': choiceTap, 'count-touch': countTouch, 'trace-path': tracePath, 'sequence-sort': sequenceSort,
  'name-builder': nameBuilder, 'guided-action': guidedAction, 'stamp-pad': stampPad,
};
const HALT = new Promise(() => {});   // a screen that was left simply stops here

export function makeCtx(kit, id, frame) {
  const play = frame.querySelector('.play');
  const guideBox = frame.querySelector('.guide-holder');
  const alive = () => kit.alive(id);
  let helpFn = null; let helped = false;
  let idle = { timers: [], said: false, pulsed: false, short: null, pulse: null, off: null };
  const cleanups = [];
  let hand = null;

  const ctx = {
    kit, frame, play, alive, el, profileId: profile().id, reduced: reducedMotion(),
    label: (spec, labels) => kit.cur.label(spec, labels),
    line: (cat) => kit.line(cat),
    say: (parts, opts) => (alive() ? kit.say(parts, opts) : HALT),
    instruct: (parts) => (alive() ? kit.say(parts, { replay: true }) : HALT),
    sleep: (ms) => (alive() ? wait(ms).then(() => (alive() ? undefined : HALT)) : HALT),
    sfx: (name, arg) => { if (alive()) kit.sfx(name, arg); },
    guide: (state) => { const c = guideBox.querySelector('.char'); if (c) c.dataset.state = state; },
    tap: (node, fn, opts) => onTap(node, (e) => { if (alive()) fn(e); }, opts),
    onHelp: (fn) => { helpFn = fn; },
    usedHelp: () => helped,
    cleanup: (fn) => cleanups.push(fn),

    /** Gentle miss feedback. Never a buzzer or a red X. */
    async miss(n, clue) {
      ctx.guide('curious');
      ctx.sfx('boop');
      if (n <= 1) await ctx.say([kit.line('redirects'), clue]); else await ctx.say(kit.line('together'));
      ctx.guide('idle');
    },

    /** Silence is not confusion: one shorter repeat, then one visual pulse, then nothing. */
    idle(short, pulse) {
      ctx.idleStop();
      idle.short = short; idle.pulse = pulse;
      const arm = () => {
        idle.timers.forEach(clearTimeout); idle.timers = [];
        if (!idle.said) idle.timers.push(setTimeout(() => { if (alive()) { idle.said = true; kit.say(idle.short); } }, 10000));
        if (!idle.pulsed) idle.timers.push(setTimeout(() => { if (alive()) { idle.pulsed = true; idle.pulse?.(); } }, idle.said ? 10000 : 20000));
      };
      idle.off = kit.onActivity(arm);
      arm();
    },
    idleStop() { idle.timers.forEach(clearTimeout); idle.timers = []; idle.off?.(); idle.off = null; },

    /** Demonstration pointer: a little hand that glides to an element. */
    async point(target) {
      if (!target) return;
      if (!hand) { hand = el('div', { class: 'hand-pointer', 'aria-hidden': 'true', html: optionHTML('hand') }); frame.append(hand); }
      const a = frame.getBoundingClientRect(); const b = target.getBoundingClientRect();
      hand.style.transform = `translate(${b.left - a.left + b.width / 2 - 30}px, ${b.top - a.top + b.height / 2 - 6}px)`;
      hand.classList.add('on');
      await ctx.sleep(ctx.reduced ? 250 : 850);
    },
    pointOff() { hand?.classList.remove('on'); },

    reset() { play.replaceChildren(); play.className = 'play'; frame.classList.remove('wide'); helped = false; helpFn = null; ctx.idleStop(); idle.said = false; idle.pulsed = false; ctx.pointOff(); },
    dispose() { ctx.idleStop(); stopMusic(); cleanups.splice(0).forEach((f) => { try { f(); } catch (e) { console.warn('[DINO] cleanup failed', e); } }); },
  };
  kit.setHelp(() => { helped = true; if (helpFn) helpFn(); else kit.say(kit.line('help')); });
  return ctx;
}

async function playStory(ctx, story) {
  const box = el('div', { class: 'story' });
  const page = el('div', { class: 'page', 'aria-hidden': 'true' });
  box.append(page);
  ctx.play.append(box);
  ctx.guide('happy');
  for (const p of story.pages) {
    page.innerHTML = optionHTML(p.art);
    page.style.animation = 'none'; void page.offsetWidth; page.style.animation = '';
    await ctx.say(p.say);
    await ctx.sleep(350);
  }
  ctx.guide('idle');
}

export function celebrate(ctx) {
  const stars = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 8;
    return `<i style="--dx:${Math.round(Math.cos(a) * 190)}px;--dy:${Math.round(Math.sin(a) * 150)}px">${optionHTML('star')}</i>`;
  }).join('');
  const layer = el('div', { class: 'cheer', 'aria-hidden': 'true', html: `<div class="stars">${stars}</div><div class="pebble">${ICONS.pebble}</div>` });
  ctx.frame.append(layer);
  return layer;
}

/** The error boundary screen. Never a blank screen. */
export function trippedScreen(kit) {
  return new Promise((resolve) => {
    const id = kit.enter();
    const btn = el('button', { class: 'big-btn glowing', type: 'button', 'aria-label': 'Try another game', html: ICONS.go });
    kit.show(el('div', { class: 'screen' }, el('div', { class: 'splash-dino', html: characterSVG('dino', 'surprised') }), btn));
    onTap(btn, () => { if (kit.alive(id)) resolve('error'); });
    kit.setHome(() => resolve('aborted'));
    kit.say(kit.line('tripped'), { replay: true });
  });
}

/**
 * Run one activity. Resolves with 'done', 'aborted' (went home) or 'error' (DINO tripped).
 * item: { skill, act, slot }.
 */
export async function runActivity(kit, item) {
  const { cur } = kit;
  let ctx = null;
  let onError = null; let onReject = null;
  try {
    const act = cur.activity(item.act);
    if (!act) throw new Error(`unknown activity ${item.act}`);
    const skill = cur.skill(act.skill);
    const land = cur.land(skill.land);
    const tracked = cur.tracked(skill.id);
    const rec0 = profile().skills[skill.id] || newRecord();
    const level = act.levels.includes(rec0.level) ? rec0.level : act.levels.reduce((best, l) => (Math.abs(l - rec0.level) < Math.abs(best - rec0.level) ? l : best), act.levels[0]);
    const host = act.closer ? 'dino' : land.host;
    setSpeaker(host);
    const day = dayKey();
    const built = cur.buildRounds(act, level, { name: profile().name, support: rec0.support, lastStory: profile().lastStory, safety: profile().safety });
    const pre = built.rounds.filter((r) => r.pre);
    const main = built.rounds.filter((r) => !r.pre);

    const id = kit.enter();
    const pips = el('div', { class: 'pips', 'aria-hidden': 'true' }, ...built.rounds.map(() => el('i')));
    const frame = el('div', { class: `act land-${act.closer ? 'dino' : land.id}` },
      el('div', { class: 'guide' }, pips, el('div', { class: 'guide-holder', html: characterSVG(host, 'happy') }), el('div', { class: 'nameplate' }, el('b', {}, CHARACTERS[host].name), el('span', {}, CHARACTERS[host].role || ''))),
      el('div', { class: 'play' }));
    kit.show(frame);
    ctx = makeCtx(kit, id, frame);

    let abort; const aborted = new Promise((res) => { abort = res; });
    let fail; const failed = new Promise((_, rej) => { fail = rej; });
    // Leaving early never earns the pebble. The first tap on Home gets a playful
    // "keep going!" from DINO; a second tap really goes home (he can always stop).
    let nudged = false;
    kit.setHome(() => {
      if (nudged) return abort('aborted');
      nudged = true;
      ctx.guide('encouraging');
      kit.sfx('dino');
      kit.say(kit.line('keepGoing'));
    });
    onError = (e) => fail(e.error || new Error(e.message));
    onReject = (e) => fail(e.reason instanceof Error ? e.reason : new Error(String(e.reason)));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onReject);

    let demo = tracked && (rec0.attempts === 0 || rec0.support);
    let helpedStreak = 0; let nInd = 0; let nHelped = 0; let played = 0;

    const playRound = async (r) => {
      ctx.reset();
      const isDemo = demo; demo = false;
      let outcome = await ENGINES[r.engine].run(ctx, r, { demo: isDemo });
      ctx.idleStop();
      if (isDemo && outcome !== 'practiced') outcome = 'practiced';      // a modeled turn is never scored
      let change = null;
      update((s) => {
        const p = s.profiles[s.active];
        const rec = p.skills[skill.id] || (p.skills[skill.id] = newRecord());
        change = recordOutcome(rec, { outcome: tracked ? outcome : 'practiced', format: r.format, key: r.key, day }).change;
      });
      pips.children[played]?.classList.add('done');
      played++;
      if (outcome === 'independent') { nInd++; helpedStreak = 0; ctx.guide('happy'); await ctx.say(pick(skill.praise)); } else if (outcome === 'retry') { nHelped++; helpedStreak = 0; ctx.guide('happy'); await ctx.say('You kept trying!'); } else if (outcome === 'assisted') { nHelped++; helpedStreak++; ctx.guide('encouraging'); await ctx.say('We did it together!'); } else { ctx.guide('happy'); await ctx.sleep(300); }
      await ctx.sleep(250);
      // Continued difficulty: stop gently and switch, never loop the same thing.
      if (change === 'down' || change === 'support' || helpedStreak >= 2) { await ctx.say(kit.line('switch')); return true; }
      return false;
    };

    const flow = async () => {
      kit.sfx(CHARACTERS[host].sound);
      const firstVisit = !act.closer && !profile().explored[land.id];
      await ctx.say([firstVisit ? land.hello : null, act.intro]);
      ctx.guide('idle');
      let stop = false;
      for (const r of pre) { if (!stop) stop = await playRound(r); }
      if (built.story && !stop) {
        ctx.reset();
        await playStory(ctx, cur.story(built.story));
        update((s) => { s.profiles[s.active].lastStory = built.story; });
      }
      for (const r of main) { if (stop) break; stop = await playRound(r); }

      update((s) => {
        const p = s.profiles[s.active];
        const rec = p.skills[skill.id] || (p.skills[skill.id] = newRecord());
        if (tracked) scheduleReview(rec, day, nInd > 0 && !stop);
        if (!act.closer || p.lands.includes(land.id)) p.explored[land.id] = (p.explored[land.id] || 0) + 1;
        p.rewards.pebbles++;
        p.history.push({ d: day, skill: skill.id, act: act.id, f: cur.formatOf(act), lv: level, n: played, ind: nInd, help: nHelped });
        if (p.history.length > 400) p.history = p.history.slice(-400);
      });
      ctx.reset();
      ctx.guide('happy');
      celebrate(ctx);
      kit.sfx('cheer');
      await ctx.say([kit.line('celebrations'), kit.line('pebble'), Math.random() < 0.6 ? kit.line('mentor_' + host) : null]);
      kit.sfx('pebble');
      await ctx.sleep(500);
      return 'done';
    };

    return await Promise.race([flow(), aborted, failed]);
  } catch (e) {
    // Progress so far is already saved. Log for developers, then show DINO reacting gently.
    console.error('[DINO] activity failed:', item && item.act, e);
    return trippedScreen(kit);
  } finally {
    if (onError) window.removeEventListener('error', onError);
    if (onReject) window.removeEventListener('unhandledrejection', onReject);
    ctx?.dispose();
    setSpeaker('dino');
  }
}

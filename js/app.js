// app.js: boot, the shared "kit" of services, and the session state machine:
// wake-up splash -> grown-up setup -> Meet DINO -> Dino Valley -> activities -> Hatchery.
import { el, dayKey, pick } from './utils.js';
import { initState, getState, profile, settings, update, storeInfo } from './state.js';
import { initAudio, unlockAudio, sfx, stopMusic } from './audio.js';
import * as speech from './speech.js';
import { initAccessibility, onTap, setDebounce } from './accessibility.js';
import { characterSVG, landSVG } from './characters.js';
import { initLife } from './life.js';
import { optionHTML, ICONS } from './art.js';
import { loadData, createCurriculum } from './curriculum.js';
import { buildPlan, pickForLand, earnedLand, landProgress, newRecord } from './adaptive.js';
import { runActivity } from './runner.js';
import { runOnboarding } from './onboarding.js';
import { showHatchery, hatchBaby } from './rewards.js';
import { openParent } from './parent.js';
import { LAND_ORDER } from './storage.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
let screenId = 0;
let helpFn = null;
let homeFn = null;
const lastLine = {};
const activityListeners = new Set();

const kit = {
  stage, cur: null, data: null, el, optionHTML, characterSVG, ICONS, onTap,
  /** Start a new screen. Anything still running from the old screen stops. */
  enter() {
    screenId++;
    speech.cancel();
    stopMusic();
    helpFn = null; homeFn = null;
    return screenId;
  },
  alive: (id) => id === screenId,
  show(node) { stage.replaceChildren(node); return node; },
  say: (parts, opts) => speech.say(parts, opts),
  sfx: (name, arg) => { if (!settings().muted) sfx(name, arg); },
  /** A random line from lines.json, never the same one twice in a row. */
  line(cat) {
    const list = kit.data.lines.en[cat] || [cat];
    const options = list.length > 1 ? list.filter((l) => l !== lastLine[cat]) : list;
    const chosen = pick(options);
    lastLine[cat] = chosen;
    return chosen;
  },
  lines: (cat, sub) => (sub ? kit.data.lines.en[cat][sub] : kit.data.lines.en[cat]),
  setHelp(fn) { helpFn = fn; },
  setHome(fn) { homeFn = fn; },
  onActivity(fn) { activityListeners.add(fn); return () => activityListeners.delete(fn); },
  refreshNames() { speech.setNames(profile().name, profile().phonetic); },
  refreshBar,
  go: { valley: (o) => valley(o), splash: () => splash(), hatchery: (o) => hatchery(o) },
  bonus() { update((s) => { s.profiles[s.active].session.bonus = 5; }); },
};

// ------------------------------------------------------------------ control bar
function refreshBar() {
  const s = settings();
  $('btnMute').innerHTML = s.muted ? ICONS.soundOff : ICONS.soundOn;
  $('btnMute').setAttribute('aria-pressed', String(!!s.muted));
  $('btnMute').setAttribute('aria-label', s.muted ? "Turn DINO's voice on" : "Turn DINO's voice off");
  const forced = s.muted || !speech.speechSupported() || s.narrationVol === 0;
  $('caption').classList.toggle('off', !s.captions && !forced);
}

function setupBar() {
  $('btnHome').innerHTML = ICONS.home;
  $('btnReplay').innerHTML = ICONS.replay;
  $('btnHelp').innerHTML = ICONS.help;
  $('btnParent').innerHTML = `${ICONS.gear}<span class="ring"></span>`;
  refreshBar();
  onTap($('btnHome'), () => { sfx('tap'); if (homeFn) homeFn(); else valley(); });
  onTap($('btnReplay'), async () => { const ok = await speech.replay(); if (ok === false && helpFn === null) kit.say(kit.line('help')); });
  onTap($('btnHelp'), () => { if (helpFn) helpFn(); else kit.say(kit.line('help')); });
  onTap($('btnMute'), () => {
    update((st) => { st.settings.muted = !st.settings.muted; });
    if (settings().muted) speech.cancel(); else sfx('pop');
    refreshBar();
  });

  // Parent Corner: hold for 3 seconds, then a sum. Child-resistant, not security.
  const pb = $('btnParent');
  let timer = null;
  const start = () => { cancelHold(); pb.classList.add('holding'); timer = setTimeout(() => { cancelHold(); speech.cancel(); stopMusic(); openParent(kit); }, 3000); };
  const cancelHold = () => { pb.classList.remove('holding'); clearTimeout(timer); timer = null; };
  pb.addEventListener('pointerdown', start);
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) pb.addEventListener(t, cancelHold);
  pb.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); });
  pb.addEventListener('keyup', cancelHold);
  pb.addEventListener('click', (e) => e.preventDefault());
}

function setupGlobalInput() {
  // Browsers block sound until a gesture: the first touch anywhere unlocks it.
  const unlock = () => { unlockAudio(); speech.unlockSpeech(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  // Any tap immediately stops narration, so DINO never talks over the child.
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#btnParent')) return;
    speech.cancel();
    activityListeners.forEach((fn) => fn());
  }, { capture: true });
  window.addEventListener('keydown', () => activityListeners.forEach((fn) => fn()), { capture: true });
}

// ------------------------------------------------------------------ session
function ensureSession() {
  const today = dayKey();
  const p = profile();
  if (p.session.date === today && p.session.plan.length) return p.session;
  update((s) => {
    const pr = s.profiles[s.active];
    const old = pr.session;
    pr.session = {
      date: today, index: 0, done: false, bonus: 0, extra: false, count: old.count || 0,
      lastDomains: old.lastDomains || [], lastLands: old.lastLands || [], lastCloser: old.lastCloser || '',
      plan: buildPlan({ cur: kit.cur, profile: pr, day: today, length: s.settings.dayLength }),
    };
  });
  return profile().session;
}
const isNapping = () => { const s = profile().session; return s.done && settings().ending === 'nap' && !(s.bonus > 0); };

async function sillyBeat() {
  const id = kit.enter();
  const holder = el('div', { class: 'splash-dino', html: characterSVG('dino', 'surprised') });
  kit.show(el('div', { class: 'screen' }, holder));
  kit.sfx(pick(['sneeze', 'squeak']));
  await kit.say(kit.line('silly'));
  return kit.alive(id);
}

async function runDay() {
  let s = ensureSession();
  if (s.done) {
    // Bonus Adventure (parent unlocked) or free play: a fresh plan for the same day.
    update((st) => {
      const pr = st.profiles[st.active];
      pr.session.plan = buildPlan({ cur: kit.cur, profile: pr, day: dayKey(), length: st.settings.dayLength });
      pr.session.index = 0; pr.session.done = false; pr.session.extra = true; pr.session.bonus = 0;
    });
    s = profile().session;
  }
  while (profile().session.index < profile().session.plan.length) {
    const item = profile().session.plan[profile().session.index];
    const result = await runActivity(kit, item);
    if (result === 'aborted') return valley();
    update((st) => { st.profiles[st.active].session.index++; });   // 'error' skips to a different game
    if (result === 'done' && !(await celebrateEarned())) return;
    const i = profile().session.index;
    if (i < profile().session.plan.length && i % 2 === 0) { if (!(await sillyBeat())) return; }
  }
  dayComplete();
}

function dayComplete() {
  let babyIndex = -1;
  update((st) => {
    const pr = st.profiles[st.active];
    const sess = pr.session;
    sess.done = true;
    sess.lastDomains = [...new Set(sess.plan.map((it) => kit.cur.skill(it.skill)?.domain).filter(Boolean))];
    sess.lastLands = [...new Set(sess.plan.map((it) => kit.cur.skill(it.skill)?.land).filter(Boolean))];
    sess.lastCloser = sess.plan[sess.plan.length - 1]?.act || '';
    babyIndex = hatchBaby(pr, dayKey());
    if (!sess.extra) sess.count = (sess.count || 0) + 1;
  });
  hatchery({ celebrate: { babyIndex } });
}

async function runLand(landId) {
  const item = pickForLand(kit.cur, profile(), landId);
  const result = await runActivity(kit, item);
  if (result === 'done' && !(await celebrateEarned())) return;
  valley();
}

// ------------------------------------------------------------------ screens
function splash() {
  const id = kit.enter();
  const btn = el('button', { class: 'splash-dino', type: 'button', 'aria-label': 'Tap DINO to wake him up', html: characterSVG('dino', 'sleeping') });
  const hint = el('div', { class: 'splash-hint', 'aria-hidden': 'true' }, el('div', { class: 'tapper', html: optionHTML('hand') }));
  kit.show(el('div', { class: 'screen' }, btn, hint));
  $('caption').textContent = kit.lines('wake')[0];
  kit.setHelp(() => kit.say(kit.lines('wake')[0]));
  kit.setHome(() => {});
  speech.setReplay(kit.lines('wake'));
  onTap(btn, async () => {
    if (!kit.alive(id)) return;
    unlockAudio(); speech.unlockSpeech();
    btn.querySelector('.char').dataset.state = 'happy';
    hint.remove();
    kit.sfx('dino');
    if (!settings().setupDone) return setup();
    if (!profile().onboarded) return runOnboarding(kit, () => valley({ greet: true }));
    valley({ greet: true });
  });
}

/** First run only: a short card for the grown-up. The name stays in this browser. */
function setup() {
  kit.enter();
  $('caption').textContent = '';
  const name = el('input', { id: 'su-name', type: 'text', maxlength: '24', autocomplete: 'off', placeholder: 'Friend' });
  const phon = el('input', { id: 'su-phon', type: 'text', maxlength: '40', autocomplete: 'off', placeholder: 'Optional. Example: FREND' });
  const avatars = ['leaf', 'star', 'egg', 'berry'];
  let avatar = profile().avatar;
  const avRow = el('div', { class: 'avatars', role: 'group', 'aria-label': 'Pick a picture' });
  const avBtns = avatars.map((a) => {
    const b = el('button', { type: 'button', 'aria-label': a, 'aria-pressed': String(a === avatar), html: optionHTML(a) });
    b.addEventListener('click', () => { avatar = a; avBtns.forEach((x, i) => x.setAttribute('aria-pressed', String(avatars[i] === a))); });
    avRow.append(b);
    return b;
  });
  const save = (skip) => {
    update((s) => {
      const p = s.profiles[s.active];
      if (!skip) { p.name = name.value.trim().slice(0, 24) || 'Friend'; p.phonetic = phon.value.trim().slice(0, 40); p.avatar = avatar; }
      s.settings.setupDone = true;
    });
    kit.refreshNames();
    runOnboarding(kit, () => valley({ greet: true }));
  };
  const card = el('form', { class: 'setup' },
    el('h1', { text: 'Grown-ups: quick setup' }),
    el('p', { text: 'DINO says your child\'s name out loud. It is saved only in this browser on this device. It is never sent anywhere.' }),
    el('label', { for: 'su-name', text: 'Child\'s first name' }), name,
    el('label', { for: 'su-phon', text: 'How to say it (if the voice gets it wrong)' }), phon,
    el('label', { text: 'Picture' }), avRow,
    el('div', { class: 'row' },
      el('button', { class: 'btn', type: 'submit', text: 'Start playing' }),
      el('button', { class: 'btn alt', type: 'button', text: 'Skip for now', onclick: () => save(true) })),
    el('p', { text: 'More settings live in the Parent Corner: hold the small gear (top right) for 3 seconds.' }));
  card.addEventListener('submit', (e) => { e.preventDefault(); save(false); });
  kit.show(el('div', { class: 'screen' }, card));
  kit.setHome(() => {});
}

const LAND_POS = {
  l: { ll: [14, 31], nn: [36, 18], ww: [62, 19], ff: [85, 32], bh: [78, 60] },   // landscape (matches styles.css)
  p: { ll: [24, 12], nn: [74, 17], ww: [28, 33], ff: [76, 40], bh: [48, 55] },   // portrait
};

/** Footprint trail between the lands. Each finished activity fills one footprint toward the next land. */
function trail(p, pos, cls) {
  const prog = landProgress(p);
  const steps = [];
  for (let i = 0; i < LAND_ORDER.length - 1; i++) {
    const a = pos[LAND_ORDER[i]]; const b = pos[LAND_ORDER[i + 1]];
    const filled = p.lands.includes(LAND_ORDER[i + 1]) ? prog.need : LAND_ORDER[i] === prog.from ? prog.have : 0;
    for (let k = 1; k <= prog.need; k++) {
      const t = k / (prog.need + 1);
      const x = a[0] + (b[0] - a[0]) * t; const y = a[1] + (b[1] - a[1]) * t + (k % 2 ? 1.2 : -1.2);
      const on = k <= filled;
      steps.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.1" ry="1.7" fill="${on ? '#8a5a2b' : '#ffffff'}" opacity="${on ? 0.8 : 0.55}"/>`);
    }
  }
  return `<svg class="valley-bg ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${steps.join('')}</svg>`;
}

function valleyBackground(p) {
  return `<svg class="valley-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="900" cy="80" r="56" fill="#f7d154"/><circle cx="900" cy="80" r="76" fill="#f7d154" opacity=".25"/>
      <g fill="#fff" opacity=".9"><ellipse cx="180" cy="70" rx="70" ry="22"/><ellipse cx="230" cy="54" rx="46" ry="22"/><ellipse cx="560" cy="50" rx="60" ry="18"/></g>
      <path d="M0 330 q160 -150 330 -40 q150 -120 330 -10 q180 -110 340 20 v300 h-1000 z" fill="#a8dd8f"/>
      <path d="M0 420 q240 -120 500 -20 q260 -90 500 30 v170 h-1000 z" fill="#7ccf78"/>
      <path d="M-20 520 q160 -60 320 -10 q200 60 380 -20 q180 -70 340 10 v100 h-1040 z" fill="#5fb86a"/>
      <path d="M40 300 q120 60 60 140 q-50 80 120 150" fill="none" stroke="#8fd3f4" stroke-width="26" stroke-linecap="round" opacity=".85"/>
      <g fill="#f48fb1"><circle cx="330" cy="470" r="7"/><circle cx="700" cy="520" r="7"/><circle cx="560" cy="440" r="6"/></g>
      <g fill="#fff"><circle cx="420" cy="540" r="6"/><circle cx="860" cy="470" r="6"/><circle cx="130" cy="560" r="6"/></g>
    </svg>${trail(p, LAND_POS.l, 'trail-l')}${trail(p, LAND_POS.p, 'trail-p')}`;
}

/** If the newest land's work is done, wake the next land and celebrate it. Resolves false if the screen was left. */
async function celebrateEarned() {
  const woke = earnedLand(profile());
  if (!woke) return true;
  update((s) => { s.profiles[s.active].lands.push(woke); });
  const land = kit.cur.land(woke);
  const id = kit.enter();
  const art = el('div', { class: 'splash-dino', 'aria-hidden': 'true', html: landSVG(woke) });
  const host = el('div', { 'aria-hidden': 'true', html: characterSVG(land.host, 'happy') });
  host.style.width = 'min(24vh, 26vw, 180px)';
  kit.show(el('div', { class: 'screen' }, art, host));
  kit.sfx('cheer');
  await kit.say([kit.line('earned'), `${land.name}!`, land.hello]);
  kit.sfx(land.host);
  return kit.alive(id);
}

function valley({ greet = false } = {}) {
  const id = kit.enter();
  ensureSession();
  const p = profile();
  const napping = isNapping();
  const root = el('div', { class: 'valley', html: valleyBackground(p) });

  for (const land of kit.cur.lands) {
    const open = p.lands.includes(land.id);
    const b = el('button', { class: `land${open ? '' : ' locked'}`, type: 'button', 'aria-label': `${land.name}${open ? '' : ', still sleeping'}`, html: landSVG(land.id) });
    b.dataset.land = land.id;
    if (open) b.append(el('div', { class: 'host', 'aria-hidden': 'true', html: characterSVG(land.host, 'idle') }));
    onTap(b, () => {
      if (!kit.alive(id)) return;
      if (!open) { kit.sfx('tap'); kit.say(kit.line('locked')); return; }
      if (napping) { kit.say(kit.line('napping')); return; }
      kit.sfx(land.host);
      runLand(land.id);
    });
    root.append(b);
  }

  const me = el('button', { class: 'me', type: 'button', 'aria-label': 'DINO', html: characterSVG('dino', napping ? 'sleeping' : 'idle') });
  onTap(me, () => { if (napping) kit.say(kit.line('napping')); else { kit.sfx('dino'); me.querySelector('.char').dataset.state = 'happy'; kit.say(kit.line('greetings')); } });
  const go = el('button', { class: `big-btn go${napping ? '' : ' glowing'}`, type: 'button', 'aria-label': napping ? 'DINO is napping' : "Let's go! Start today's Dino Day", html: ICONS.go });
  if (napping) go.classList.add('blue');
  onTap(go, () => { if (!kit.alive(id)) return; if (napping) { kit.say(kit.line('napping')); return; } kit.sfx('chime'); runDay(); });
  const nest = el('button', { class: 'nest', type: 'button', 'aria-label': `Hatchery. ${p.rewards.pebbles} pebbles.`, html: ICONS.nest });
  nest.append(el('span', { class: 'count', text: String(p.rewards.pebbles) }));
  onTap(nest, () => { if (kit.alive(id)) hatchery(); });
  root.append(me, go, nest);
  kit.show(root);

  kit.setHelp(() => kit.say(napping ? kit.line('napping') : kit.line('letsGo')));
  kit.setHome(async () => {            // "take a break": DINO waves goodbye and goes back to sleep
    me.querySelector('.char').dataset.state = 'encouraging';
    await kit.say(kit.line('goodbyes'));
    if (kit.alive(id)) splash();
  });
  const opening = napping ? [kit.line('napping')] : greet ? [kit.line('greetings'), kit.line('letsGo')] : [kit.line('letsGo')];
  kit.say(opening, { replay: true });
}

function hatchery(opts = {}) {
  showHatchery(kit, { ...opts, onLeave: () => valley() });
}

// ------------------------------------------------------------------ boot
function fatal(message, err) {
  console.error('[DINO] could not start:', err);
  const retry = el('button', { class: 'btn', type: 'button', text: 'Try again', onclick: () => location.reload() });
  stage.replaceChildren(el('div', { class: 'screen' }, el('div', { class: 'splash-dino', html: characterSVG('dino', 'surprised') }), el('div', { class: 'setup' }, el('p', { text: message }), retry)));
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try { await navigator.serviceWorker.register('./sw.js', { scope: './' }); navigator.serviceWorker.ready.then((r) => { if (navigator.onLine && r.active) r.active.postMessage({ type: 'warm-audio' }); }).catch(() => {}); } catch (e) { console.warn('[DINO] offline mode is not available:', e); }
}

async function boot() {
  initState();
  initAccessibility();
  initLife();
  initAudio(() => (settings().muted ? 0 : settings().sfxVol));
  speech.initSpeech({ getSettings: settings, onCaption: (text) => { $('caption').textContent = text; } });
  setupBar();
  setupGlobalInput();
  try {
    kit.data = await loadData('./data/');
    kit.cur = createCurriculum(kit.data);
  } catch (e) {
    return fatal('DINO could not load his games. The first visit needs the internet. Please check the connection and try again.', e);
  }
  speech.setTables(kit.data.lines.en);
  kit.refreshNames();
  registerServiceWorker();
  if (storeInfo().recovered) console.warn('[DINO] saved progress was damaged and has been reset. A copy was kept under dino.app.v1.corrupt.');
  window.addEventListener('error', (e) => console.error('[DINO] error:', e.error || e.message));
  splash();
  // Developer hooks for manual testing in DevTools. They hold no secrets.
  //   __dino.play('nn.count.touch', 2)  runs one activity at a level
  //   __dino.fast()                     removes speech pauses and tap debouncing
  window.__dino = {
    kit, getState,
    fast() { speech.setFast(true); setDebounce(false); },
    async play(actId, level = 1) {
      const act = kit.cur.activity(actId);
      update((s) => { const p = s.profiles[s.active]; const r = p.skills[act.skill] || (p.skills[act.skill] = newRecord()); r.level = level; r.attempts = Math.max(1, r.attempts); r.support = false; });
      const result = await runActivity(kit, { slot: 'test', skill: act.skill, act: actId });
      valley();
      return result;
    },
  };
}

boot();

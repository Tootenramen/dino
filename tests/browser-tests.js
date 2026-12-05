// browser-tests.js: runs every test in tests.js plus the tests that need a real
// browser (engines in the DOM, speech fallbacks). Open tests.html over http.
import { defineTests, runTests, ok, eq } from './tests.js';
import { specKnown, optionHTML } from '../js/art.js';
import { loadData, createCurriculum } from '../js/curriculum.js';
import * as speech from '../js/speech.js';
import * as choiceTap from '../js/activities/choice-tap.js';
import * as countTouch from '../js/activities/count-touch.js';
import * as sequenceSort from '../js/activities/sequence-sort.js';
import * as nameBuilder from '../js/activities/name-builder.js';
import * as tracePath from '../js/activities/trace-path.js';
import { el, wait } from '../js/utils.js';

const list = document.getElementById('list');
const summary = document.getElementById('summary');
const sandbox = document.getElementById('sandbox');

/** A stand-in for the runner's ctx that records what the engine asked for. */
function fakeCtx(cur) {
  const log = { said: [], misses: [], sfx: [] };
  const frame = el('div', { class: 'act' }, el('div', { class: 'play' }));
  sandbox.replaceChildren(frame);
  const ctx = {
    log, frame, play: frame.querySelector('.play'), el, kit: {}, reduced: true, profileId: 'test',
    alive: () => true, label: (s, l) => cur.label(s, l), line: (c) => `[${c}]`,
    say: async (p) => { log.said.push([].concat(p).join(' ')); return true; },
    instruct: async (p) => { log.said.push([].concat(p).join(' ')); return true; },
    sleep: () => Promise.resolve(), sfx: (n) => log.sfx.push(n), guide: () => {},
    tap: (node, fn) => node.addEventListener('click', fn),      // no debounce in tests
    onHelp: () => {}, usedHelp: () => false, cleanup: () => {},
    miss: async (n, clue) => { log.misses.push([n, clue]); },
    idle: () => {}, idleStop: () => {}, point: async () => {}, pointOff: () => {},
  };
  return ctx;
}
const tick = () => wait(0);

async function main() {
  const data = await loadData('./data/');
  const cur = createCurriculum(data);
  const swText = await (await fetch('./sw.js')).text();
  const tests = defineTests({ data, specKnown, swText, exists: async (f) => (await fetch(f, { cache: 'no-store' })).ok });
  const add = (group, name, fn) => tests.push({ group, name, fn });
  const choiceRound = (over = {}) => ({ say: 'Which one?', options: ['cat', 'dog', 'sun'], answer: 'dog', quiet: true, clue: 'A clue.', labels: null, ...over });
  const card = (spec) => sandbox.querySelector(`.card[data-spec="${spec}"]`);

  add('engine', 'choice: first tap only selects, second tap commits, right first time is independent', async () => {
    const ctx = fakeCtx(cur);
    const p = choiceTap.run(ctx, choiceRound()); await tick();
    card('dog').click(); await tick();
    ok(card('dog').classList.contains('sel'), 'first tap selects');
    ok(!card('dog').classList.contains('right'), 'first tap must not commit');
    card('dog').click();
    eq(await p, 'independent');
    eq(ctx.log.misses.length, 0);
  });
  add('engine', 'choice: audio-first cards speak their label on the first tap', async () => {
    const ctx = fakeCtx(cur);
    choiceTap.run(ctx, choiceRound({ quiet: false })); await tick();
    card('cat').click(); await tick();
    ok(ctx.log.said.includes('cat'), `said: ${ctx.log.said}`);
  });
  add('engine', 'choice: hint progression is clue, then glow and dim, and the item still ends in success', async () => {
    const ctx = fakeCtx(cur);
    const p = choiceTap.run(ctx, choiceRound()); await tick();
    card('cat').click(); card('cat').click(); await tick();
    eq(ctx.log.misses.length, 1); eq(ctx.log.misses[0][0], 1); eq(ctx.log.misses[0][1], 'A clue.');
    ok(!card('dog').classList.contains('glow'), 'no reveal after one miss');
    card('sun').click(); card('sun').click(); await tick();
    eq(ctx.log.misses[1][0], 2);
    ok(card('dog').classList.contains('glow'), 'answer glows after two misses');
    ok(card('cat').classList.contains('dim') && card('sun').classList.contains('dim'), 'distractors dim');
    card('cat').click(); await tick();
    eq(ctx.log.misses.length, 2, 'dimmed cards cannot be picked');
    card('dog').click();
    eq(await p, 'assisted');
  });
  add('engine', 'choice: one miss then right is "retry", never independent', async () => {
    const ctx = fakeCtx(cur);
    const p = choiceTap.run(ctx, choiceRound()); await tick();
    card('sun').click(); card('sun').click(); await tick();
    card('dog').click(); card('dog').click();
    eq(await p, 'retry');
  });
  add('engine', 'choice: following directions needs the taps in order and recovers from a wrong tap', async () => {
    const ctx = fakeCtx(cur);
    const p = choiceTap.run(ctx, choiceRound({ seq: ['sun', 'cat'], answer: 'sun' })); await tick();
    card('cat').click(); await tick();
    eq(ctx.log.misses.length, 1, 'wrong order is a gentle miss');
    card('sun').click(); card('cat').click();
    eq(await p, 'retry');
  });
  add('engine', 'choice: an open choice accepts any answer and is not scored', async () => {
    const ctx = fakeCtx(cur);
    const p = choiceTap.run(ctx, choiceRound({ any: true, answer: null })); await tick();
    card('cat').click(); card('cat').click();
    eq(await p, 'practiced');
  });
  add('engine', 'count: each object counts once, and the last number is how many', async () => {
    const ctx = fakeCtx(cur);
    const p = countTouch.run(ctx, { mode: 'count', pic: 'egg', n: 4, a: 4, b: 0, ask: false, options: [], word: 'eggs', say: 'Count.' }); await tick();
    const items = [...sandbox.querySelectorAll('.count-item')];
    eq(items.length, 4);
    items[0].click(); items[0].click(); items[0].click(); await tick();
    eq(sandbox.querySelectorAll('.counted').length, 1, 'tapping the same egg again does not count again');
    items.slice(1).forEach((b) => b.click());
    eq(await p, 'independent');
    ok(ctx.log.said.some((s) => s.includes('Four in all')), `said: ${ctx.log.said.slice(-2)}`);
    eq(items[3].querySelector('.badge').textContent, '4');
  });
  add('engine', 'count: a take-away story removes eggs and asks how many are left', async () => {
    const ctx = fakeCtx(cur);
    const p = countTouch.run(ctx, { mode: 'take', pic: 'egg', n: 3, a: 5, b: 2, ask: true, options: ['N:3', 'N:4', 'N:2'], word: 'eggs', say: 'Count.' }); await tick();
    eq(sandbox.querySelectorAll('.count-item.gone').length, 2);
    [...sandbox.querySelectorAll('.count-item:not(.gone)')].forEach((b) => b.click());
    await tick(); await tick(); await tick();
    card('N:3').click(); card('N:3').click();
    eq(await p, 'independent');
  });
  add('engine', 'sort: tap to pick, tap to place; wrong place gives a clue, then the right place glows', async () => {
    const ctx = fakeCtx(cur);
    const r = { mode: 'match', layout: 'pairs', say: 'Match.', clue: 'Look.', quiet: true, labels: null, ordered: null,
      slots: [{ id: 's0', show: 'cat', accept: ['hat'] }, { id: 's1', show: 'dog', accept: ['log'] }],
      tray: [{ id: 't0', key: 'hat', spec: 'hat' }, { id: 't1', key: 'log', spec: 'log' }] };
    const p = sequenceSort.run(ctx, r); await tick();
    const tiles = [...sandbox.querySelectorAll('.tray .tile')];
    const slots = [...sandbox.querySelectorAll('button.slot')];
    slots[0].click(); await tick();
    eq(ctx.log.misses.length, 0, 'tapping a slot with nothing picked is not a miss');
    tiles[0].click(); slots[1].click(); await tick();
    eq(ctx.log.misses.length, 1);
    tiles[0].click(); slots[1].click(); await tick();
    eq(ctx.log.misses[1][0], 2);
    ok(slots[0].classList.contains('glow'), 'right slot glows');
    tiles[0].click(); slots[0].click();
    tiles[1].click(); slots[1].click();
    eq(await p, 'assisted');
    ok(slots[0].classList.contains('filled') && slots[1].classList.contains('filled'));
  });
  add('engine', 'sort: no drag needed, a clean run is independent', async () => {
    const ctx = fakeCtx(cur);
    const act = cur.activity('nn.cmp.order');
    const r = cur.buildRounds(act, 1, { rnd: () => 0.3 }).rounds[0];
    const p = sequenceSort.run(ctx, r); await tick();
    const tiles = [...sandbox.querySelectorAll('.tray .tile')];
    const slots = [...sandbox.querySelectorAll('button.slot')];
    r.slots.forEach((s, i) => { tiles[r.tray.findIndex((t) => t.key === s.accept[0])].click(); slots[i].click(); });
    eq(await p, 'independent');
  });
  add('engine', 'name: letters go in order, a wrong letter is a gentle miss', async () => {
    const ctx = fakeCtx(cur);
    const p = nameBuilder.run(ctx, { name: 'Bo', ghost: true, model: true, extra: [], say: 'Build.' }); await tick();
    const tile = (c) => [...sandbox.querySelectorAll('.name-tiles .tile')].find((b) => b.dataset.c === c && !b.disabled);
    tile('o').click(); await tick();
    eq(ctx.log.misses.length, 1);
    tile('B').click(); tile('o').click();
    eq(await p, 'retry');
    eq([...sandbox.querySelectorAll('.name-slot')].map((s) => s.textContent).join(''), 'Bo');
  });
  add('engine', 'trace: the keyboard can complete a path (no dragging required)', async () => {
    const ctx = fakeCtx(cur);
    const p = tracePath.run(ctx, { mode: 'path', strokes: [[[10, 50], [90, 50]]], say: 'Trace.' }); await tick();
    const svg = sandbox.querySelector('svg');
    for (let i = 0; i < 40; i++) svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    eq(await p, 'independent');
  });
  add('engine', 'every picture spec used in the content actually renders', () => {
    const specs = new Set();
    for (const a of cur.activities) for (const lv of a.levels) for (const r of cur.buildRounds(a, lv, { rnd: Math.random }).rounds) {
      (r.options || []).forEach((s) => specs.add(s)); (r.show || []).forEach((s) => specs.add(s));
      (r.tray || []).forEach((t) => specs.add(t.spec)); (r.slots || []).forEach((s) => s.show && specs.add(s.show));
    }
    for (const s of specs) { const html = optionHTML(s); ok(html.includes('<svg') || html.includes('glyph'), `no art for ${s}`); }
    ok(specs.size > 60, `${specs.size} specs`);
  });

  // ---- speech fallbacks
  add('speech', 'tokens render: name, letter sounds and letter names', () => {
    speech.setTables(data.lines.en); speech.setNames('Friend', 'Frend');
    const r = speech.render('Hi {name}. {L:S} says {snd:s}.');
    eq(r.caption, 'Hi Friend. S says /s/.');
    eq(r.spoken, 'Hi Frend. ess says sss.');
  });
  add('speech', 'voice choice prefers the saved voice, then an on-device English voice; no voices is fine', () => {
    const v = (name, lang, local, uri = name) => ({ name, lang, localService: local, voiceURI: uri, default: false });
    const voices = [v('Remote UK', 'en-GB', false), v('Local French', 'fr-FR', true), v('Local US', 'en-US', true), v('Remote US', 'en-US', false)];
    eq(speech.chooseVoice(voices, '').name, 'Local US');
    eq(speech.chooseVoice(voices, 'Remote UK').name, 'Remote UK');
    eq(speech.chooseVoice([v('Local French', 'fr-FR', true)], ''), null);
    eq(speech.chooseVoice([], ''), null);
  });
  add('speech', 'with speechSynthesis missing, say() still finishes and shows captions', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
    const captions = [];
    try {
      Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
      speech.initSpeech({ getSettings: () => ({ narrationVol: 1, rate: 1, voiceURI: '', muted: false }), onCaption: (t) => captions.push(t) });
      eq(speech.speechSupported(), false);
      eq(await speech.say('Hello there.'), true);
      eq(captions[0], 'Hello there.');
    } finally {
      if (original) Object.defineProperty(window, 'speechSynthesis', original); else delete window.speechSynthesis;
    }
  });
  add('speech', 'interrupted narration resolves false and never throws', async () => {
    speech.initSpeech({ getSettings: () => ({ narrationVol: 1, rate: 1, voiceURI: '', muted: true }), onCaption: () => {} });
    const p = speech.say(['One long sentence here.', 'And another one.']);
    await wait(30);
    speech.cancel();
    eq(await p, false);
    eq(await speech.replay(), false, 'nothing to replay is safe');
  });

  const results = await runTests(tests, (r) => {
    const li = el('li', { class: r.ok ? 'pass' : 'fail', text: `${r.ok ? 'PASS' : 'FAIL'}  ${r.group}: ${r.name}` });
    list.append(li);
    if (!r.ok) list.append(el('pre', { text: r.error }));
  });
  const failed = results.filter((r) => !r.ok).length;
  summary.textContent = `${results.length - failed} passed, ${failed} failed`;
  summary.className = failed ? 'fail' : 'pass';
  window.__results = { total: results.length, failed, results };
}
main().catch((e) => { summary.textContent = `Tests could not start: ${e.message}`; summary.className = 'fail'; window.__results = { total: 0, failed: 1, results: [{ ok: false, name: 'startup', error: String(e.stack || e) }] }; });

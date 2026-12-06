// tests.js: zero-dependency tests. The same file runs in tests.html (all tests)
// and in Node via tools/run-tests.mjs (everything that does not need a browser).
import { seeded, dayKey, addDays, daysBetween, shuffle } from '../js/utils.js';
import { KEY, SCHEMA, defaultState, validate, migrate, repair, parseState, createStore, makeBackup, readBackup } from '../js/storage.js';
import { newRecord, recordOutcome, meetsBar, scheduleReview, statusOf, buildPlan, chooseActivity, pickForLand, nextLand, earnedLand, landProgress, UNLOCK_NEED, REVIEW_DAYS } from '../js/adaptive.js';
import { createCurriculum } from '../js/curriculum.js';

const results = [];
let current = '';
export const getResults = () => results;

function test(name, fn) { return { name, fn }; }
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg || 'expected equal'}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`); }

function fakeBackend(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const D = (n) => addDays('2026-01-05', n);
const hit = (rec, format, key, day) => recordOutcome(rec, { outcome: 'independent', format, key, day });
const helped = (rec, format, key, day, outcome = 'assisted') => recordOutcome(rec, { outcome, format, key, day });

/** Build the list of tests. env: { data, specKnown?, files?, browser? } */
export function defineTests(env) {
  const cur = createCurriculum(env.data);
  const T = env.data.activities.tables;
  const tests = [];
  const add = (group, name, fn) => tests.push({ group, name, fn });

  // ------------------------------------------------------------ utils
  add('utils', 'dates add and subtract across months', () => {
    eq(addDays('2026-01-30', 3), '2026-02-02');
    eq(daysBetween('2026-01-30', '2026-02-02'), 3);
    ok(/^\d{4}-\d\d-\d\d$/.test(dayKey()));
  });

  // ------------------------------------------------------------ storage
  add('storage', 'default state is valid', () => eq(validate(defaultState()).length, 0));
  add('storage', 'save then load returns the same progress', () => {
    const be = fakeBackend();
    const store = createStore(be);
    const s = store.load();
    s.profiles.p1.rewards.pebbles = 7;
    s.profiles.p1.name = 'Friend';
    ok(store.save(s));
    const again = createStore(be).load();
    eq(again.profiles.p1.rewards.pebbles, 7);
    eq(store.mode, 'local');
  });
  add('storage', 'invalid JSON is recovered and the damaged copy is kept', () => {
    const be = fakeBackend({ [KEY]: '{not json' });
    const store = createStore(be);
    const s = store.load();
    eq(validate(s).length, 0);
    ok(store.recovered, 'should flag recovery');
    eq(be.m.get(KEY + '.corrupt'), '{not json');
  });
  add('storage', 'wrong-shaped data is recovered, never crashes', () => {
    for (const bad of ['[]', '"hello"', '42', 'null', JSON.stringify({ schema: 1, profiles: 'x' }), JSON.stringify({ schema: 1, active: 'zz', profiles: { p1: {} } })]) {
      const store = createStore(fakeBackend({ [KEY]: bad }));
      const s = store.load();
      eq(validate(s).length, 0, `input ${bad}`);
    }
  });
  add('storage', 'missing fields are repaired without losing data', () => {
    const partial = { schema: 1, active: 'p1', profiles: { p1: { name: 'Friend', lands: ['ll', 'nn'], skills: {}, rewards: { pebbles: 3, babies: [] }, session: { plan: [] }, history: [] } }, settings: { narrationVol: 1, sfxVol: 1, rate: 0.9 }, meta: {} };
    const s = parseState(JSON.stringify(partial));
    eq(s.profiles.p1.rewards.pebbles, 3);
    eq(s.profiles.p1.lands.length, 2);
    ok(s.profiles.p1.safety && s.settings.dayLength === 5, 'defaults filled');
  });
  add('storage', 'storage unavailable falls back to memory', () => {
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
    const store = createStore(broken);
    eq(store.mode, 'memory');
    const s = store.load();
    s.profiles.p1.rewards.pebbles = 2;
    store.save(s);
    eq(store.load().profiles.p1.rewards.pebbles, 2);
    eq(createStore(null).mode, 'memory');
  });
  add('storage', 'a full disk during save keeps the session alive in memory', () => {
    const be = fakeBackend();
    const store = createStore(be);
    const s = store.load();
    be.setItem = () => { throw new Error('QuotaExceededError'); };
    s.profiles.p1.rewards.pebbles = 9;
    eq(store.save(s), false);
    eq(store.mode, 'memory');
    eq(store.load().profiles.p1.rewards.pebbles, 9);
  });
  add('storage', 'migration from schema 0 keeps the name and pebbles', () => {
    const s = repair(migrate({ schema: 0, child: { name: 'Friend' }, pebbles: 4 }));
    eq(s.schema, SCHEMA); eq(s.profiles.p1.name, 'Friend'); eq(s.profiles.p1.rewards.pebbles, 4);
    eq(validate(s).length, 0);
  });
  add('storage', 'data from a newer version is refused, not mangled', () => {
    let threw = false;
    try { parseState(JSON.stringify({ ...defaultState(), schema: SCHEMA + 1 })); } catch { threw = true; }
    ok(threw);
  });
  add('storage', 'backup then restore round-trips', () => {
    const s = defaultState();
    s.profiles.p1.rewards.pebbles = 11;
    s.profiles.p1.skills['nn.count'] = newRecord();
    const back = readBackup(makeBackup(s, '2026-01-01T00:00:00Z'));
    eq(back.profiles.p1.rewards.pebbles, 11);
    ok(back.profiles.p1.skills['nn.count']);
  });
  add('storage', 'a bad backup file throws and changes nothing', () => {
    const existing = defaultState(); existing.profiles.p1.rewards.pebbles = 5;
    const before = JSON.stringify(existing);
    for (const bad of ['', 'nope', '{}', JSON.stringify({ app: 'other', data: {} }), JSON.stringify({ app: 'dino', schema: 99, data: defaultState() }), JSON.stringify({ app: 'dino', schema: 1, data: { schema: 1, profiles: {} } })]) {
      let threw = false;
      try { readBackup(bad); } catch { threw = true; }
      ok(threw, `should reject: ${bad.slice(0, 30)}`);
    }
    eq(JSON.stringify(existing), before);
  });

  // ------------------------------------------------------------ mastery
  add('mastery', 'three successes on ONE day do not raise the level', () => {
    const r = newRecord();
    hit(r, 'a:1', 'k1', D(0)); hit(r, 'b:1', 'k2', D(0)); hit(r, 'a:1', 'k3', D(0)); hit(r, 'b:1', 'k4', D(0));
    eq(r.level, 1); eq(r.status, 'Discovering');
  });
  add('mastery', 'three successes in ONE format do not raise the level', () => {
    const r = newRecord();
    hit(r, 'a:1', 'k1', D(0)); hit(r, 'a:1', 'k2', D(1)); hit(r, 'a:1', 'k3', D(2));
    eq(r.level, 1);
  });
  add('mastery', '3 independent, 2 days, 2 formats raises one level', () => {
    const r = newRecord();
    hit(r, 'a:1', 'k1', D(0)); hit(r, 'b:1', 'k2', D(0));
    const res = hit(r, 'a:1', 'k3', D(1));
    eq(res.change, 'up'); eq(r.level, 2); eq(r.status, 'Practicing'); eq(r.evidence.length, 0);
  });
  add('mastery', 'helped answers are counted separately and never promote', () => {
    const r = newRecord();
    for (let d = 0; d < 6; d++) { helped(r, d % 2 ? 'a:1' : 'b:1', `k${d}`, D(d), 'retry'); r.missStreak = 0; }
    eq(r.level, 1); eq(r.ind, 0); eq(r.asst, 6); eq(r.evidence.length, 0);
    ok(!meetsBar(r));
  });
  add('mastery', 'lucky guesses among many misses do not promote', () => {
    const r = newRecord();
    const seq = [1, 0, 1, 0, 1, 0, 1, 0];
    seq.forEach((v, i) => { if (v) hit(r, i % 4 < 2 ? 'a:1' : 'b:1', `k${i}`, D(i)); else { helped(r, 'a:1', `k${i}`, D(i)); } });
    eq(r.level, 1, 'half right is not mastery');
  });
  add('mastery', 'two misses in a row step down a level', () => {
    const r = newRecord(); r.level = 2; r.attempts = 5;
    helped(r, 'a:1', 'x', D(0));
    const res = helped(r, 'a:1', 'y', D(0));
    eq(res.change, 'down'); eq(r.level, 1); eq(r.avoid, 'a:1'); eq(r.missStreak, 0);
  });
  add('mastery', 'two misses at level 1 turn on extra support instead', () => {
    const r = newRecord();
    helped(r, 'a:1', 'x', D(0));
    const res = helped(r, 'a:1', 'y', D(0));
    eq(res.change, 'support'); eq(r.level, 1); ok(r.support);
    hit(r, 'b:1', 'z', D(1)); hit(r, 'b:1', 'w', D(1));
    ok(!r.support, 'support ends after two independent successes');
  });
  add('mastery', 'a success between misses resets the streak', () => {
    const r = newRecord(); r.level = 2;
    helped(r, 'a:1', 'x', D(0)); hit(r, 'a:1', 'y', D(0)); helped(r, 'a:1', 'z', D(0));
    eq(r.level, 2);
  });
  add('mastery', 'Comfortable needs level 3, 2 days, 2 formats and 3 examples', () => {
    const r = newRecord(); r.level = 3;
    hit(r, 'a:1', 'same', D(0)); hit(r, 'b:1', 'same', D(0)); hit(r, 'a:1', 'same', D(1));
    ok(!r.comfortable, 'one example repeated is not enough');
    hit(r, 'b:1', 'two', D(1));
    const res = hit(r, 'a:1', 'three', D(2));
    eq(res.change, 'comfortable'); eq(r.status, 'Comfortable'); eq(statusOf(r), 'Comfortable');
  });
  add('mastery', 'unverifiable practice never changes the level', () => {
    const r = newRecord();
    for (let d = 0; d < 9; d++) recordOutcome(r, { outcome: 'practiced', format: d % 2 ? 'a:1' : 'b:1', key: `k${d}`, day: D(d) });
    eq(r.level, 1); eq(r.attempts, 9); eq(r.ind, 0);
  });
  add('mastery', 'spaced review goes 1, 3, 7, 14 days and resets after struggle', () => {
    const r = newRecord();
    const got = [];
    let day = D(0);
    for (let i = 0; i < 5; i++) { scheduleReview(r, day, true); got.push(daysBetween(day, r.review)); day = r.review; }
    eq(got.join(','), '1,3,7,14,14'); eq(REVIEW_DAYS.join(','), '1,3,7,14');
    scheduleReview(r, day, false);
    eq(daysBetween(day, r.review), 1); eq(r.reviewStep, 0);
  });
  add('mastery', 'status words follow the level', () => {
    const r = newRecord();
    eq(statusOf(r), 'New');
    r.attempts = 1; eq(statusOf(r), 'Discovering');
    r.level = 2; eq(statusOf(r), 'Practicing');
    r.level = 3; eq(statusOf(r), 'Applying');
  });

  // ------------------------------------------------------------ planner
  const freshProfile = () => defaultState().profiles.p1;
  const engineOf = (item) => cur.activity(item.act).engine;
  function randomProfile(rnd) {
    const p = freshProfile();
    const order = ['ll', 'nn', 'ww', 'ff', 'bh'];
    p.lands = order.slice(0, 1 + Math.floor(rnd() * 5));
    for (const s of cur.skills) {
      if (!p.lands.includes(s.land) || rnd() < 0.45) continue;
      const r = newRecord();
      r.attempts = 1 + Math.floor(rnd() * 20); r.ind = Math.floor(rnd() * r.attempts); r.asst = r.attempts - r.ind;
      r.level = 1 + Math.floor(rnd() * 3); r.last = D(Math.floor(rnd() * 10)); r.support = rnd() < 0.1;
      r.review = rnd() < 0.5 ? D(Math.floor(rnd() * 20)) : ''; r.avoid = rnd() < 0.2 ? 'choice-tap:pick' : '';
      p.skills[s.id] = r;
    }
    return p;
  }
  add('planner', 'a brand-new profile gets 5 playable activities ending with a fun closer', () => {
    const plan = buildPlan({ cur, profile: freshProfile(), day: D(0), rnd: seeded(1) });
    eq(plan.length, 5);
    for (const it of plan) ok(cur.activity(it.act) && cur.skill(it.skill), `bad item ${JSON.stringify(it)}`);
    eq(plan[4].slot, 'closer'); ok(cur.activity(plan[4].act).closer);
    eq(plan[0].slot, 'warm');
    for (const it of plan.slice(0, 4)) eq(cur.skill(it.skill).land, 'll', 'only the unlocked land is used');
  });
  add('planner', 'never the same engine twice in a row (300 random profiles)', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = seeded(seed);
      const p = randomProfile(rnd);
      const len = 3 + (seed % 5);
      const plan = buildPlan({ cur, profile: p, day: D(10), rnd, length: len });
      eq(plan.length, len, `seed ${seed}`);
      for (let i = 1; i < plan.length; i++) ok(engineOf(plan[i]) !== engineOf(plan[i - 1]), `seed ${seed}: ${plan.map(engineOf).join(' > ')}`);
      for (const it of plan) if (it.slot !== 'closer') ok(p.lands.includes(cur.skill(it.skill).land), `seed ${seed}: locked land used`);
    }
  });
  add('planner', 'the warm-up is a high-confidence skill', () => {
    const p = freshProfile(); p.lands = ['ll', 'nn'];
    const strong = newRecord(); Object.assign(strong, { attempts: 10, ind: 10, level: 2, last: D(1) });
    const weak = newRecord(); Object.assign(weak, { attempts: 10, ind: 1, asst: 9, level: 1, last: D(1) });
    p.skills['nn.count'] = strong; p.skills['ll.rhyme'] = weak;
    for (let seed = 1; seed < 30; seed++) eq(buildPlan({ cur, profile: p, day: D(2), rnd: seeded(seed) })[0].skill, 'nn.count');
  });
  add('planner', 'a review that is due today is included, and a new skill too', () => {
    const p = freshProfile(); p.lands = ['ll', 'nn'];
    for (const [id, last, review] of [['nn.count', D(1), ''], ['ll.rhyme', D(2), ''], ['ll.letters', D(0), D(3)]]) {
      const r = newRecord(); Object.assign(r, { attempts: 6, ind: 4, asst: 2, last, review }); p.skills[id] = r;
    }
    const plan = buildPlan({ cur, profile: p, day: D(3), rnd: seeded(5) });
    ok(plan.some((it) => it.skill === 'll.letters'), 'review due is planned');
    ok(plan.some((it) => !p.skills[it.skill] && it.slot !== 'closer'), 'a new skill is planned');
    eq(new Set(plan.map((it) => it.skill)).size, 5, 'five different skills');
  });
  add('planner', 'domains rotate: skills from last session domains are tried later', () => {
    const p = freshProfile(); p.lands = ['ll', 'nn', 'ww', 'ff'];
    p.session.lastDomains = ['LL'];
    const plan = buildPlan({ cur, profile: p, day: D(0), rnd: seeded(3) });
    const domains = plan.filter((it) => it.slot !== 'closer').map((it) => cur.skill(it.skill).domain);
    ok(domains.some((d) => d !== 'LL'), `expected variety, got ${domains}`);
  });
  add('planner', 'name and phone practice is only planned when a parent enabled it', () => {
    const p = freshProfile(); p.lands = ['ll', 'nn', 'ww'];
    const r = newRecord(); r.attempts = 3; p.skills['ww.safe.home'] = r;
    for (let seed = 1; seed < 60; seed++) ok(chooseActivity(cur, p, 'ww.safe.home', '', seeded(seed)).id !== 'ww.safe.home.say');
    p.safety = { enabled: true, fullName: 'Friend Example', adult: '', phone: '' };
    let seen = false;
    for (let seed = 1; seed < 200; seed++) if (chooseActivity(cur, p, 'ww.safe.home', 'choice-tap', seeded(seed), ['ww.safe.home.order']).id === 'ww.safe.home.say') seen = true;
    ok(seen, 'becomes available once enabled');
  });
  add('planner', 'tapping a land gives one activity from that land; lands wake in order', () => {
    const p = freshProfile(); p.lands = ['ll', 'nn'];
    for (let seed = 1; seed < 40; seed++) eq(cur.skill(pickForLand(cur, p, 'nn', seeded(seed)).skill).land, 'nn');
    eq(nextLand(p), 'ww'); p.lands.push('ww'); eq(nextLand(p), 'ff'); p.lands.push('ff', 'bh'); eq(nextLand(p), null);
  });

  add('planner', 'a new land is EARNED: it wakes only after enough finished activities in the newest land', () => {
    const p = freshProfile();
    eq(earnedLand(p), null, 'nothing earned at the start');
    p.explored.ll = UNLOCK_NEED - 1;
    eq(earnedLand(p), null, 'one short is not enough');
    eq(landProgress(p).have, UNLOCK_NEED - 1);
    p.explored.ll = UNLOCK_NEED;
    eq(earnedLand(p), 'nn');
    p.lands.push('nn');
    eq(earnedLand(p), null, 'the next land needs work in the newest land, not old credit');
    p.explored.nn = UNLOCK_NEED; eq(earnedLand(p), 'ww');
    p.lands.push('ww', 'ff', 'bh'); p.explored.bh = 99; eq(earnedLand(p), null, 'all lands open');
  });

  // ------------------------------------------------------------ content
  const ENGINE_IDS = ['choice-tap', 'count-touch', 'trace-path', 'sequence-sort', 'name-builder', 'guided-action', 'stamp-pad'];
  const scored = (a) => !(a.engine === 'stamp-pad' || (a.engine === 'guided-action' && a.mode !== 'breath'));
  const known = env.specKnown || (() => true);
  const family = (pic) => Object.keys(T.rhymes).find((f) => T.rhymes[f].includes(pic));
  const conf = (group, a, b) => cur.confusable(group, a, b);

  add('content', 'every skill has the required fields and five domains are covered', () => {
    const ids = new Set();
    for (const s of cur.skills) {
      ok(!ids.has(s.id), `duplicate ${s.id}`); ids.add(s.id);
      for (const f of ['id', 'land', 'domain', 'title', 'objective', 'about', 'examples', 'realWorld']) ok(typeof s[f] === 'string' && s[f].length >= 2, `${s.id} missing ${f}`);
      eq(s.levels.length, 3, `${s.id} levels`); ok(s.praise.length >= 2, `${s.id} praise`);
      ok(cur.domains[s.domain], `${s.id} domain`); ok(cur.land(s.land), `${s.id} land`);
    }
    eq(new Set(cur.skills.map((s) => s.domain)).size, 5);
    eq(cur.lands.length, 5);
  });
  add('content', 'every tracked skill has 2+ scored formats at every level', () => {
    for (const s of cur.skills) {
      const formats = new Set(cur.activitiesFor(s.id).map(cur.formatOf));
      ok(formats.size >= 2 || !cur.tracked(s.id), `${s.id} has ${formats.size} formats`);
      if (!cur.tracked(s.id)) continue;
      for (const lv of [1, 2, 3]) {
        const n = new Set(cur.activitiesFor(s.id, lv).filter(scored).map(cur.formatOf)).size;
        ok(n >= 2, `${s.id} level ${lv} has only ${n} scored format(s), so it could never move up`);
      }
    }
  });
  add('content', 'every activity uses a real engine and a known skill', () => {
    const ids = new Set();
    for (const a of cur.activities) {
      ok(!ids.has(a.id), `duplicate ${a.id}`); ids.add(a.id);
      ok(ENGINE_IDS.includes(a.engine), `${a.id} engine`); ok(cur.skill(a.skill), `${a.id} skill`);
      ok(a.intro && a.levels.length, `${a.id} intro/levels`);
    }
    ok(cur.closers.length >= 2, 'at least two closers');
  });

  let generated = 0;
  add('content', 'generated rounds are valid and unambiguous (every activity, level and 40 seeds)', () => {
    for (const a of cur.activities) {
      for (const lv of a.levels) {
        const keys = new Set();
        for (let seed = 1; seed <= 40; seed++) {
          for (const support of [false, true]) {
            if (support && seed > 8) continue;
            const where = `${a.id} L${lv} seed ${seed}${support ? ' support' : ''}`;
            const envR = { name: seed % 3 ? 'Friend' : 'Bo', rnd: seeded(seed * 7 + lv), support, safety: { fullName: 'Friend Example', phone: '555 0100', adult: 'Grandma' } };
            const { rounds, story } = cur.buildRounds(a, lv, envR);
            ok(rounds.length >= 1, `${where}: no rounds`);
            if (story) ok(cur.story(story), `${where}: story`);
            for (const r of rounds) {
              generated++;
              keys.add(r.key);
              ok(ENGINE_IDS.includes(r.engine) && r.key && r.format, `${where}: round shape`);
              ok(typeof r.say === 'string' && r.say.length > 2, `${where}: nothing to say`);
              if (r.engine === 'choice-tap') {
                ok(r.options.length >= 2 && r.options.length <= 3, `${where}: ${r.options.length} choices`);
                if (lv === 1 || (support && a.build.type !== 'odd')) eq(r.options.length, 2, `${where}: easiest level must have 2 choices`);
                eq(new Set(r.options).size, r.options.length, `${where}: duplicate choices ${r.options}`);
                if (!r.any) ok(r.options.includes(r.answer), `${where}: answer missing from choices`);
                if (r.seq) for (const s of r.seq) ok(r.options.includes(s), `${where}: step not shown`);
                for (const s of [...r.options, ...(r.show || [])]) ok(known(s), `${where}: cannot draw "${s}"`);
                for (const x of r.any ? [] : [r.answer]) for (const y of r.options) {
                  if (x === y) continue;
                  const [kx, ax] = x.split(':'); const [ky, ay] = y.split(':');
                  if (kx === 'face' && ky === 'face') ok(!conf('faces', ax, ay), `${where}: look-alike faces ${ax}/${ay}`);
                  if (kx === 'N' && ky === 'N') ok(!conf('numerals', ax, ay), `${where}: 6 and 9 together`);
                  if (kx === 'L' && ky === 'L' && lv < 3) ok(!conf('upper', ax, ay) && !conf('lower', ax, ay), `${where}: look-alike letters ${ax}/${ay}`);
                }
                if (a.build.type === 'rhyme') {
                  const fam = family(r.show[0]);
                  eq(family(r.answer), fam, `${where}: answer does not rhyme`);
                  for (const o of r.options) if (o !== r.answer) ok(family(o) !== fam, `${where}: two rhymes offered`);
                }
                if (a.build.type === 'onset') {
                  const snd = cur.onsetOf(r.answer);
                  for (const o of r.options) if (o !== r.answer) ok(cur.onsetOf(o) !== snd, `${where}: two answers start with ${snd}`);
                  if (r.show) eq(cur.onsetOf(r.show[0]), snd, `${where}: prompt sound`);
                }
                if (['quantity', 'numeral-quantity', 'compare', 'onemore', 'addsub'].includes(a.build.type)) {
                  const counts = r.options.map((o) => Number(o.split(':')[1]));
                  eq(new Set(counts).size, counts.length, `${where}: two groups with the same amount`);
                  ok(counts.every((c) => c >= 0 && c <= 10), `${where}: amount out of range`);
                }
              } else if (r.engine === 'count-touch') {
                ok(r.n >= 1 && r.n <= 20, `${where}: n`);
                if (r.mode === 'add') eq(r.a + r.b, r.n, `${where}: add story`);
                if (r.mode === 'take') { eq(r.a - r.b, r.n, `${where}: take story`); ok(r.a <= 5, `${where}: within 5`); }
                if (r.mode !== 'count') ok(r.n <= 5, `${where}: stories stay within 5`);
                if (r.ask) { ok(r.options.includes(`N:${r.n}`), `${where}: numeral missing`); eq(new Set(r.options).size, r.options.length, `${where}: dup numerals`); ok(r.options.length <= 3, `${where}: too many`); }
                ok(known(r.pic), `${where}: pic`);
              } else if (r.engine === 'sequence-sort') {
                ok(r.slots.length >= 1 && r.tray.length >= 1, `${where}: empty`);
                eq(new Set(r.tray.map((t) => t.id)).size, r.tray.length, `${where}: tray ids`);
                for (const t of r.tray) ok(known(t.spec), `${where}: cannot draw "${t.spec}"`);
                for (const s of r.slots) if (s.show) ok(known(s.show), `${where}: cannot draw "${s.show}"`);
                // Solvable: every needed placement has a tile.
                const have = {};
                for (const t of r.tray) have[t.key] = (have[t.key] || 0) + 1;
                if (r.ordered) {
                  for (const [k, slotId] of r.ordered) { ok(have[k] > 0, `${where}: missing tile ${k}`); have[k]--; ok(r.slots.find((s) => s.id === slotId).accept.includes(k), `${where}: step not accepted`); }
                } else {
                  for (const s of r.slots) {
                    if (!s.accept.length) continue;
                    if ((s.cap || 1) > 1) for (const k of s.accept) { ok(have[k] > 0, `${where}: missing ${k}`); have[k]--; } else { const k = s.accept.find((x) => have[x] > 0); ok(k, `${where}: nothing fits a slot`); have[k]--; }
                  }
                }
                // Unambiguous: in matching, ordering and sorting each tile belongs in exactly one place.
                if (['pairs', 'order', 'bins'].includes(r.layout) && !r.ordered) {
                  for (const t of r.tray) ok(r.slots.filter((s) => s.accept.includes(t.key)).length <= 1, `${where}: "${t.key}" fits two places`);
                }
                if (a.build.from === 'rhyme') {
                  for (const t of r.tray) eq(r.slots.filter((s) => family(s.show) && family(s.show) === family(t.key)).length, r.slots.some((s) => s.accept.includes(t.key)) ? 1 : 0, `${where}: rhyme pairs ambiguous`);
                }
                ok(r.tray.length <= 9, `${where}: too many tiles`);
              } else if (r.engine === 'trace-path') {
                ok(r.strokes.length >= 1, `${where}: strokes`);
                for (const s of r.strokes) { ok(s.length >= 2, `${where}: short stroke`); for (const [x, y] of s) ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${where}: point off the pad`); }
                if (r.mode === 'dots') ok(r.points.length <= 10, `${where}: dots to 10`);
              } else if (r.engine === 'name-builder') {
                eq(r.name, envR.name, `${where}: name`);
              } else if (r.engine === 'guided-action') {
                if (r.mode !== 'breath') { ok(r.steps.length >= 1, `${where}: steps`); for (const st of r.steps) if (st.pic) ok(known(st.pic), `${where}: cannot draw "${st.pic}"`); }
              }
            }
          }
        }
        if (['rhyme', 'onset', 'quantity', 'numeral', 'compare', 'count', 'letter', 'find', 'follow', 'pattern-next', 'addsub'].includes(a.build.type)) ok(keys.size > 1, `${a.id} L${lv} is not randomized`);
      }
    }
    ok(generated > 5000, `only ${generated} rounds checked`);
  });
  add('content', 'hand-written questions are unambiguous and drawable', () => {
    for (const a of cur.activities) {
      for (const it of a.items || []) {
        if (it.any) { ok(it.options.length >= 2, `${a.id}: any`); continue; }
        ok(it.say && it.a && it.d.length >= 1 && it.clue, `${a.id}: incomplete item "${it.say}"`);
        ok(!it.d.includes(it.a), `${a.id}: answer is also a wrong choice in "${it.say}"`);
        eq(new Set(it.d).size, it.d.length, `${a.id}: duplicate wrong choices in "${it.say}"`);
        for (const s of [it.a, ...it.d]) ok(known(s), `${a.id}: cannot draw "${s}"`);
        ok(it.lv.every((l) => a.levels.includes(l)), `${a.id}: item level outside activity levels`);
        // Two choices must never share a spoken label.
        const spoken = [it.a, ...it.d].map((s) => cur.label(s, it.labels));
        eq(new Set(spoken).size, spoken.length, `${a.id}: two choices sound the same in "${it.say}"`);
      }
      if (a.items) for (const lv of a.levels) ok(a.items.filter((it) => it.lv.includes(lv)).length >= Math.min(3, a.rounds || 3), `${a.id} has too few examples at level ${lv}`);
      for (const set of a.sets || []) {
        for (const pr of set.pairs || []) for (const s of pr) ok(known(s), `${a.id}: cannot draw "${s}"`);
        for (const s of set.order || []) ok(known(s), `${a.id}: cannot draw "${s}"`);
        for (const [b, items] of set.bins || []) { ok(known(b), `${a.id}: bin`); for (const s of items) ok(known(s), `${a.id}: cannot draw "${s}"`); }
      }
    }
  });
  add('content', 'word tables are consistent (rhymes, first sounds, syllables)', () => {
    const allRhyme = Object.values(T.rhymes).flat();
    eq(new Set(allRhyme).size, allRhyme.length, 'a picture is in two rhyme families');
    for (const x of T.rhymeExtras) ok(!allRhyme.includes(x), `${x} is in a rhyme family`);
    const allOnset = Object.values(T.onsets).flat();
    eq(new Set(allOnset).size, allOnset.length, 'a picture is under two first sounds');
    for (const p of [...allRhyme, ...T.rhymeExtras, ...allOnset, ...Object.values(T.syllables).flat(), ...Object.values(T.categories).flat(), ...T.countPics, ...T.puzzlePics]) ok(known(p), `cannot draw "${p}"`);
    for (const lv of [1, 2, 3]) for (const s of T.onsetByLevel[lv]) ok(T.onsets[s] && T.onsetLetter[s], `sound ${s}`);
    const cats = Object.values(T.categories).flat();
    eq(new Set(cats).size, cats.length, 'a picture is in two categories');
    for (const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') ok(T.glyphs[L] && T.glyphs[L].length, `no tracing strokes for ${L}`);
    for (const lv of [1, 2, 3]) for (const d of T.dots[lv]) {
      ok(d.points.length <= 10, `${d.id}: dot-to-dot goes to 10`);
      for (let i = 0; i < d.points.length; i++) for (let j = i + 1; j < d.points.length; j++) ok(Math.hypot(d.points[i][0] - d.points[j][0], d.points[i][1] - d.points[j][1]) >= 12, `${d.id}: dots ${i + 1} and ${j + 1} are too close to tell apart`);
    }
  });
  add('content', 'stories: 4 short sentences, 3 cards in order, clear questions', () => {
    ok(cur.stories.length >= 3);
    for (const s of cur.stories) {
      eq(s.pages.length, 4, s.id); eq(s.order.length, 3, s.id);
      for (const p of s.pages) ok(known(p.art) && p.say.split(' ').length <= 12, `${s.id}: page`);
      for (const o of s.order) ok(known(o) && s.orderLabels[o], `${s.id}: order card`);
      for (const lv of [1, 2, 3]) ok(s.questions.filter((q) => q.lv.includes(lv) && q.kind !== 'predict').length >= 2, `${s.id}: questions at level ${lv}`);
      ok(s.questions.some((q) => q.kind === 'who') && s.questions.some((q) => q.kind === 'where') && s.questions.some((q) => q.kind === 'predict'), `${s.id}: who/where/predict`);
      for (const q of s.questions) { ok(!q.d.includes(q.a), `${s.id}: ${q.say}`); for (const x of [q.a, ...q.d]) ok(known(x), `${s.id}: cannot draw ${x}`); }
    }
  });
  add('content', 'dialogue: 8+ variants per category, sentences of 8 words or fewer', () => {
    const L = env.data.lines.en;
    for (const cat of ['greetings', 'encouragement', 'celebrations', 'redirects', 'help', 'idle', 'breaks', 'goodbyes']) {
      ok(L[cat].length >= 8, `${cat} has ${L[cat].length}`);
      eq(new Set(L[cat]).size, L[cat].length, `${cat} has repeats`);
      for (const line of L[cat]) for (const sentence of (line.match(/[^.!?]+[.!?]*/g) || [])) ok(sentence.trim().split(/\s+/).length <= 8, `too long: "${sentence}"`);
    }
    ok(Object.keys(env.data.lines).includes('en'), 'keyed by locale');
    for (const s of Object.keys(T.onsetLetter)) ok(L.sounds[s], `no spoken sound for ${s}`);
    eq(Object.keys(L.letters).length, 26);
  });
  add('content', 'readiness checklist covers five domains with four statuses and no score', () => {
    const R = env.data.readiness;
    eq(R.statuses.length, 4);
    eq(new Set(R.items.map((i) => i.domain)).size, 5);
    ok(!JSON.stringify(R).toLowerCase().includes('score":'), 'no score field');
    for (const m of R.missions) { ok(known(m.pic), `mission pic ${m.pic}`); for (const s of m.skills) ok(cur.skill(s), `mission skill ${s}`); }
    ok(R.missions.length >= 15);
  });
  add('content', 'safety lessons can all be previewed and avoid "stranger danger" wording', () => {
    const safety = cur.skills.filter((s) => s.safety);
    eq(safety.length, 2);
    const text = JSON.stringify(cur.activities.filter((a) => safety.some((s) => s.id === a.skill))).toLowerCase();
    ok(!text.includes('stranger'), 'no "stranger" framing');
    ok(text.includes('someone you know'), 'covers familiar people');
    for (const topic of ['parking lot', 'cross the street', 'cannot find your grown-up', 'name tag', 'check first', 'medicine', 'smoke alarm', 'get low', 'no thank you', 'tell a trusted grown-up']) ok(text.includes(topic), `safety topic missing: ${topic}`);
    for (const a of cur.activities) if (safety.some((s) => s.id === a.skill)) for (const it of a.items || []) ok(it.topic, `${a.id}: item needs a topic for the parent preview`);
  });
  add('content', "the child's real name is not in the content files", () => {
    const all = JSON.stringify(env.data);
    ok(all.includes('{name}'), 'uses the {name} placeholder');
    eq(defaultState().profiles.p1.name, 'Friend');
  });

  // ------------------------------------------------------------ service worker + repo (when file access is available)
  if (env.swText) {
    const block = env.swText.slice(env.swText.indexOf('const PRECACHE = ['), env.swText.indexOf('];'));
    const list = [...block.matchAll(/'(\.\/[^']*)'/g)].map((m) => m[1]);
    add('offline', 'service worker has a versioned cache and a precache list', () => {
      ok(/const VERSION = 'dino-cache-v\d+'/.test(env.swText), 'versioned cache name');
      ok(list.length > 20, `only ${list.length} files listed`);
      eq(new Set(list).size, list.length, 'duplicates in precache');
      ok(!/skipWaiting\(\)\s*;/.test(env.swText.replace(/\/\/.*$/gm, '')), 'must not call skipWaiting (no mid-activity swaps)');
      ok(env.swText.includes('registration.scope'), 'paths come from the registration scope');
      ok(!/['"]\/(?!\/)[a-z]/i.test(env.swText.replace(/\/\/.*$/gm, '')), 'no root-absolute paths');
    });
    add('offline', 'every file in the precache list exists', async () => {
      for (const f of list) ok(await env.exists(f), `precache lists a missing file: ${f}`);
    });
    if (env.appFiles) {
      add('offline', 'every app file is in the precache list', () => {
        for (const f of env.appFiles) ok(list.includes(f), `${f} is not precached, so it would be missing offline`);
      });
    }
  }
  if (env.sources) {
    add('repo', 'no root-absolute paths, external URLs or trackers in app files', () => {
      for (const [file, text] of Object.entries(env.sources)) {
        if (/\.(js|html|css|json)$/.test(file) && !file.startsWith('tests/')) {
          ok(!/(src|href)="\/(?!\/)/.test(text), `${file}: root-absolute path`);
          const urls = (text.match(/https?:\/\/[^\s"'`)<]+/g) || []).filter((u) => !u.includes('www.w3.org/'));
          eq(urls.length, 0, `${file}: external URL ${urls[0]}`);
          ok(!/google-analytics|gtag\(|googletagmanager|facebook\.net|hotjar|sentry/i.test(text), `${file}: tracker`);
          ok(!/getUserMedia|geolocation|Notification\.requestPermission/.test(text), `${file}: asks for a permission`);
        }
      }
    });
    add('repo', 'manifest and index use relative paths only', () => {
      const m = JSON.parse(env.sources['manifest.json']);
      eq(m.start_url, './'); eq(m.scope, './');
      for (const i of m.icons) ok(!i.src.startsWith('/'), 'icon path');
      ok(m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512'), 'png sizes');
    });
  }
  return tests;
}

export async function runTests(tests, onResult = () => {}) {
  for (const t of tests) {
    current = `${t.group}: ${t.name}`;
    const started = Date.now();
    let res;
    try { await t.fn(); res = { group: t.group, name: t.name, ok: true, ms: Date.now() - started }; } catch (e) { res = { group: t.group, name: t.name, ok: false, error: String(e && e.message || e), ms: Date.now() - started }; }
    results.push(res);
    onResult(res);
  }
  return results;
}
export { test, ok, eq, seeded, shuffle, current };

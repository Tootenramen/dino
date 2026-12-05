// curriculum.js: turns the JSON content into playable rounds. Pure logic with no
// DOM access, so the test page can generate thousands of rounds and check them.
import { shuffle, pick, sample, randInt, uniq, numWord } from './utils.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const DATA_FILES = ['curriculum', 'activities', 'lines', 'stories', 'rewards', 'readiness'];

/** Browser loader. Same-origin relative fetches only, all pre-cached by the service worker. */
export async function loadData(base = './data/') {
  const out = {};
  await Promise.all(DATA_FILES.map(async (name) => {
    const res = await fetch(`${base}${name}.json`);
    if (!res.ok) throw new Error(`could not load ${name}.json (${res.status})`);
    out[name] = await res.json();
  }));
  return out;
}

export function createCurriculum(data) {
  const cur = data.curriculum;
  const T = data.activities.tables;
  const acts = data.activities.activities;
  const stories = data.stories.stories;
  const skillMap = new Map(cur.skills.map((s) => [s.id, s]));
  const actMap = new Map(acts.map((a) => [a.id, a]));

  const formatOf = (act) => `${act.engine}:${act.mode}`;
  const activitiesFor = (skillId, level) => acts.filter((a) => a.skill === skillId && (level === undefined || a.levels.includes(level)));

  function confusable(group, a, b) {
    return (T.confusable[group] || []).some((set) => set.includes(a) && set.includes(b) && a !== b);
  }

  /** Spoken name for an option. Content can override per item. */
  function label(spec, overrides) {
    if (overrides && overrides[spec]) return overrides[spec];
    if (T.labels[spec]) return T.labels[spec];
    const [kind, a, b] = String(spec).split(':');
    if (a === undefined) return kind;
    switch (kind) {
      case 'L': return `{L:${a}}`;
      case 'W': return a;
      case 'N': return numWord(Number(a));
      case 'n': return plural(b);
      case 'cs': return `${a} ${b}`;
      case 'big': case 'small': case 'tall': case 'short': case 'long': return `${kind} ${label(a)}`;
      case 'mid': return `medium ${label(a)}`;
      case 'shortl': return `short ${label(a)}`;
      case 'drums': return `${numWord(Number(a))} ${Number(a) === 1 ? 'clap' : 'claps'}`;
      case 'basket': return `${a} basket`;
      case 'duo': return `${label(a)} and ${label(b)}`;
      case 'water': return a;
      default: return b ? `${a} ${b}` : a;
    }
  }
  const plural = (p) => T.plural[p] || `${label(p)}s`;

  const nChoices = (level, env) => (level === 1 || env.support ? 2 : 3);
  const nameLetters = (env) => uniq((env.name || 'Friend').toUpperCase().match(/[A-Z]/g) || []);
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  function choice(act, env, o) {
    const n = o.n || nChoices(env.level, env);
    const ds = shuffle(uniq(o.distractors.filter((d) => d !== o.answer)), env.rnd).slice(0, n - 1);
    return {
      engine: 'choice-tap', say: o.say, clue: o.clue || '', show: o.show || null,
      options: shuffle([o.answer, ...ds], env.rnd), answer: o.answer, seq: o.seq || null, any: false,
      quiet: o.quiet !== undefined ? o.quiet : !!act.quiet, labels: o.labels || null, pre: !!o.pre,
      key: `${act.id}:${o.key || o.answer}`,
    };
  }
  const seqRound = (act, o) => ({
    engine: 'sequence-sort', mode: act.mode, say: o.say || act.say || '', clue: o.clue || '', layout: o.layout,
    slots: o.slots, tray: o.tray, ordered: o.ordered || null, model: o.model || null, extra: o.extra || null,
    quiet: !!act.quiet, labels: o.labels || null, key: `${act.id}:${o.key}`,
  });
  const byLevel = (act, level) => (act.build.byLevel && act.build.byLevel[level]) || {};
  const forLevel = (list, level) => list.filter((it) => !it.lv || it.lv.includes(level));

  /** Distinct integers in [lo, hi], at least `gap` apart. */
  function spreadNumbers(count, lo, hi, gap, rnd) {
    for (let tries = 0; tries < 200; tries++) {
      const got = [];
      const pool = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), rnd);
      for (const v of pool) {
        if (got.every((g) => Math.abs(g - v) >= gap)) got.push(v);
        if (got.length === count) return got;
      }
      if (gap > 1) gap--;
    }
    return Array.from({ length: count }, (_, i) => lo + i);
  }
  const numeralOptions = (n, env, lo = 0, hi = 10) => {
    const near = [n - 1, n + 1, n + 2, n - 2].filter((v) => v >= lo && v <= hi && !confusable('numerals', String(n), String(v)));
    return shuffle([n, ...near.slice(0, nChoices(env.level, env) - 1)], env.rnd).map((v) => `N:${v}`);
  };
  const onsetSound = (s) => `{snd:${s}}`;
  const onsetOf = (picKey) => Object.keys(T.onsets).find((s) => T.onsets[s].includes(picKey));

  const BUILD = {
    items(act, env) {
      const pool = forLevel(act.items, env.level);
      return sample(pool, act.rounds || 3, env.rnd).map((it) => {
        if (it.any) {
          return { engine: 'choice-tap', say: it.say, clue: it.clue || '', show: null, options: shuffle(it.options, env.rnd).slice(0, nChoices(env.level, env)), answer: null, seq: null, any: true, quiet: false, labels: it.labels || null, pre: false, key: `${act.id}:any` };
        }
        return choice(act, env, { say: it.say, answer: it.a, distractors: it.d, clue: it.clue, show: it.show, labels: it.labels, quiet: it.quiet, key: `${it.a}:${it.say.length}` });
      });
    },

    rhyme(act, env) {
      const fams = sample(Object.keys(T.rhymes), act.rounds || 3, env.rnd);
      return fams.map((f) => {
        const [t, a] = sample(T.rhymes[f], 2, env.rnd);
        const others = Object.keys(T.rhymes).filter((k) => k !== f).map((k) => pick(T.rhymes[k], env.rnd)).concat(T.rhymeExtras);
        return choice(act, env, {
          say: `Which one rhymes with ${label(t)}?`, show: [t], answer: a, distractors: others,
          clue: `${cap(label(t))}. ${cap(label(a))}. They sound the same at the end.`, key: f,
        });
      });
    },

    syllables(act, env) {
      const counts = env.level === 1 || env.support ? [1, 2] : [1, 2, 3];
      const words = sample(counts.flatMap((c) => T.syllables[c].map((w) => [w, c])), act.rounds || 3, env.rnd);
      return words.map(([w, c]) => ({
        ...choice(act, env, { say: `Clap the word ${label(w)}. How many claps?`, show: [w], answer: `drums:${c}`, distractors: counts.map((k) => `drums:${k}`), n: counts.length, clue: `Say it slowly. ${cap(label(w))}. Clap each part.`, key: w }),
        options: counts.map((k) => `drums:${k}`),
      }));
    },

    onset(act, env) {
      const sounds = T.onsetByLevel[env.level];
      const out = [];
      for (const s of sample(sounds, act.rounds || 3, env.rnd)) {
        const others = Object.keys(T.onsets).filter((k) => k !== s).flatMap((k) => T.onsets[k]);
        if (env.level === 3 && T.onsets[s].length >= 2) {
          const [t, a] = sample(T.onsets[s], 2, env.rnd);
          out.push(choice(act, env, { say: `Which one starts like ${label(t)}?`, show: [t], answer: a, distractors: others, clue: `${cap(label(t))} starts with ${onsetSound(s)}. Listen for ${onsetSound(s)}.`, key: s }));
        } else {
          const a = pick(T.onsets[s], env.rnd);
          out.push(choice(act, env, { say: `Which one starts with ${onsetSound(s)}?`, answer: a, distractors: others, clue: `Listen. ${onsetSound(s)}. ${cap(label(a))}.`, key: s }));
        }
      }
      return out;
    },

    letter(act, env) {
      const mine = nameLetters(env);
      const out = [];
      const used = new Set();
      for (let i = 0; i < (act.rounds || 3); i++) {
        const fromName = mine.filter((l) => !used.has(l));
        const target = fromName.length && (i < 2 || env.level === 1) ? pick(fromName, env.rnd) : pick(ALPHA.filter((l) => !used.has(l)), env.rnd);
        used.add(target);
        const inName = mine.includes(target) ? ' It is in your name!' : '';
        if (env.level === 1) {
          const ds = ALPHA.filter((l) => l !== target && !confusable('upper', l, target));
          out.push(choice(act, env, { say: `Find the letter {L:${target}}.`, answer: `L:${target}`, distractors: ds.map((l) => `L:${l}`), clue: `Look closely for {L:${target}}.${inName}`, key: target }));
        } else if (env.level === 2) {
          const t = target.toLowerCase();
          const ds = ALPHA.map((l) => l.toLowerCase()).filter((l) => l !== t && !confusable('lower', l, t));
          out.push(choice(act, env, { say: `Find little {L:${target}}.`, answer: `L:${t}`, distractors: ds.map((l) => `L:${l}`), clue: `Look closely for little {L:${target}}.${inName}`, key: t }));
        } else {
          const t = target.toLowerCase();
          const ds = ALPHA.map((l) => l.toLowerCase()).filter((l) => l !== t);
          out.push(choice(act, env, { say: `Here is big {L:${target}}. Find little {L:${target}}.`, show: [`L:${target}`], answer: `L:${t}`, distractors: ds.map((l) => `L:${l}`), clue: `Big and little {L:${target}} go together.`, key: `${target}${t}` }));
        }
      }
      return out;
    },

    'letter-sound'(act, env) {
      const sounds = T.onsetByLevel[env.level].filter((s) => T.onsetLetter[s]);
      return sample(sounds, act.rounds || 3, env.rnd).map((s) => {
        const L = T.onsetLetter[s];
        if (env.level === 3) {
          const others = Object.keys(T.onsets).filter((k) => k !== s).flatMap((k) => T.onsets[k]);
          const a = pick(T.onsets[s], env.rnd);
          return choice(act, env, { say: `This letter says ${onsetSound(s)}. Which picture starts with ${onsetSound(s)}?`, show: [`L:${L}`], answer: a, distractors: others, quiet: false, clue: `Listen. ${onsetSound(s)}. ${cap(label(a))}.`, key: `pic-${s}` });
        }
        const ds = Object.values(T.onsetLetter).filter((l) => l !== L && !confusable('upper', l, L));
        return choice(act, env, { say: `Which letter says ${onsetSound(s)}?`, answer: `L:${L}`, distractors: ds.map((l) => `L:${l}`), clue: `{L:${L}} says ${onsetSound(s)}.`, key: s });
      });
    },

    'name-recognize'(act, env) {
      const name = env.name || 'Friend';
      const others = T.names.filter((n) => n.toLowerCase() !== name.toLowerCase());
      const first = (name.match(/[A-Za-z]/) || ['F'])[0].toUpperCase();
      const out = [];
      for (let i = 0; i < (act.rounds || 3); i++) {
        let ds = others;
        if (env.level === 1) {
          const far = others.filter((n) => n[0].toUpperCase() !== first);
          if (far.length >= 2) ds = far;
        }
        if (env.level === 3 && name.length >= 3) {
          const mixed = name[0] + shuffle(name.slice(1).split(''), env.rnd).join('');
          if (mixed !== name) ds = [mixed, ...sample(others, 1, env.rnd)];
        }
        out.push(choice(act, env, { say: 'Find your name. {name}!', answer: `W:${name}`, distractors: ds.map((n) => `W:${n}`), clue: `Your name starts with {L:${first}}.`, key: `name${i}` }));
      }
      return out;
    },

    name(act, env) {
      const name = env.name || 'Friend';
      const extra = env.level === 3 ? sample(ALPHA.filter((l) => !name.toUpperCase().includes(l)), 2, env.rnd).map((l) => l.toLowerCase()) : [];
      return [{ engine: 'name-builder', name, ghost: env.level === 1 || !!env.support, model: env.level <= 2, extra, say: 'Tap the letters to build your name.', key: `${act.id}:L${env.level}` }];
    },

    'letter-trace'(act, env) {
      let letters = (env.name || 'Friend').toUpperCase().match(/[A-Z]/g) || ['D'];
      letters = env.level === 2 ? letters.slice(0, 2) : letters.slice(0, 5);
      return letters.map((l, i) => ({ engine: 'trace-path', mode: 'letter', glyph: l, strokes: T.glyphs[l], say: `Trace the letter {L:${l}}. Start at the green dot.`, key: `${act.id}:${l}${i}` }));
    },

    read(act, env) {
      const two = env.level >= 3;
      return Array.from({ length: act.rounds || 2 }, (_, i) => ({
        engine: 'trace-path', mode: 'read', lines: two ? 2 : 1,
        strokes: two ? [[[10, 42], [90, 42]], [[10, 80], [90, 80]]] : [[[10, 62], [90, 62]]],
        say: two ? 'Slide under the top words. Then go back for the next row.' : 'Slide your finger under the words. Start at the green dot.',
        key: `${act.id}:${two ? 2 : 1}-${i}`,
      }));
    },

    'story-q'(act, env) {
      const story = pickStory(env);
      const qs = forLevel(story.questions, env.level);
      const pre = qs.filter((q) => q.kind === 'predict').slice(0, 1);
      const rest = qs.filter((q) => q.kind !== 'predict').slice(0, 3);
      const mk = (q, isPre) => choice(act, env, { say: q.say, answer: q.a, distractors: q.d, clue: q.clue, labels: q.labels, pre: isPre, key: `${story.id}:${q.say.length}` });
      return { story: story.id, rounds: [...pre.map((q) => mk(q, true)), ...rest.map((q) => mk(q, false))] };
    },

    'story-order'(act, env) {
      const story = pickStory(env);
      return { story: story.id, rounds: [orderRound(act, env, story.order, story.orderLabels, 'First. Next. Last.', story.id)] };
    },

    odd(act, env) {
      const out = [];
      for (let i = 0; i < (act.rounds || 3); i++) {
        const [A, B] = sample(Object.keys(T.categories), 2, env.rnd);
        const two = sample(T.categories[A], 2, env.rnd);
        const one = pick(T.categories[B], env.rnd);
        out.push(choice(act, env, { say: 'Which one does not belong?', answer: one, distractors: two, n: 3, clue: `Two are ${T.categoryWord[A]}. One is not.`, key: `${A}-${B}` }));
      }
      return out;
    },

    count(act, env) {
      const p = byLevel(act, env.level);
      const ns = spreadNumbers(act.rounds || 2, p.min, p.max, 1, env.rnd);
      return ns.map((n) => {
        const picKey = pick(T.countPics, env.rnd);
        return { engine: 'count-touch', mode: 'count', pic: picKey, n, a: n, b: 0, ask: !!p.ask && !env.support, options: numeralOptions(n, env, 1, 12), word: plural(picKey), say: `Touch each one. Count with me.`, key: `${act.id}:${n}` };
      });
    },

    quantity(act, env) {
      const p = byLevel(act, env.level);
      return Array.from({ length: act.rounds || 3 }, () => {
        const picKey = pick(T.countPics, env.rnd);
        const [n, ...ds] = spreadNumbers(nChoices(env.level, env), p.min, p.max, p.gap, env.rnd);
        return choice(act, env, { say: `Which group has ${numWord(n)}?`, answer: `n:${n}:${picKey}`, distractors: ds.map((d) => `n:${d}:${picKey}`), clue: `Count each group. Find ${numWord(n)}.`, key: String(n) });
      });
    },

    numeral(act, env) {
      const p = byLevel(act, env.level);
      const targets = spreadNumbers(act.rounds || 3, p.min, p.max, 1, env.rnd);
      return targets.map((n) => {
        const ds = Array.from({ length: p.max - p.min + 1 }, (_, i) => p.min + i).filter((v) => v !== n && !confusable('numerals', String(v), String(n)));
        return choice(act, env, { say: `Find the number ${numWord(n)}.`, answer: `N:${n}`, distractors: ds.map((v) => `N:${v}`), clue: `Look closely for ${numWord(n)}.`, key: String(n) });
      });
    },

    'numeral-quantity'(act, env) {
      const p = byLevel(act, env.level);
      return Array.from({ length: act.rounds || 3 }, () => {
        const picKey = pick(T.countPics, env.rnd);
        const [n, ...ds] = spreadNumbers(3, p.min, p.max, 1, env.rnd);
        return choice(act, env, { say: `This is ${numWord(n)}. Which group shows ${numWord(n)}?`, show: [`N:${n}`], answer: `n:${n}:${picKey}`, distractors: ds.map((d) => `n:${d}:${picKey}`), clue: `Count each group. Find ${numWord(n)}.`, key: String(n) });
      });
    },

    compare(act, env) {
      const p = byLevel(act, env.level);
      return Array.from({ length: act.rounds || 3 }, () => {
        const picKey = pick(T.countPics, env.rnd);
        const count = env.level === 1 || env.support ? 2 : 3;
        const ns = spreadNumbers(count, p.min, p.max, p.gap, env.rnd);
        const more = env.rnd() < 0.6;
        const target = more ? Math.max(...ns) : Math.min(...ns);
        const word = count === 2 ? (more ? 'more' : 'fewer') : (more ? 'the most' : 'the fewest');
        return choice(act, env, { say: `Which group has ${word}?`, answer: `n:${target}:${picKey}`, distractors: ns.filter((v) => v !== target).map((v) => `n:${v}:${picKey}`), n: count, clue: `Count each group. Which has ${word}?`, key: `${word}-${target}` });
      });
    },

    onemore(act, env) {
      return Array.from({ length: act.rounds || 3 }, () => {
        const kind = pick(['more', 'less', 'same'], env.rnd);
        const [pa, pb] = sample(T.countPics, 2, env.rnd);
        const n = randInt(2, 6, env.rnd);
        if (kind === 'same') {
          return choice(act, env, { say: 'Which group has the same number?', show: [`n:${n}:${pa}`], answer: `n:${n}:${pb}`, distractors: [`n:${n + 1}:${pb}`, `n:${n - 1}:${pb}`], clue: 'Count both. Same means equal.', key: `same${n}` });
        }
        const ans = kind === 'more' ? n + 1 : n - 1;
        const ds = [n, kind === 'more' ? n - 1 : n + 1];
        return choice(act, env, { say: `Here are ${numWord(n)}. Which group has one ${kind}?`, show: [`n:${n}:${pa}`], answer: `n:${ans}:${pa}`, distractors: ds.map((d) => `n:${d}:${pa}`), clue: kind === 'more' ? `One more than ${numWord(n)} is ${numWord(ans)}.` : `One less than ${numWord(n)} is ${numWord(ans)}.`, key: `${kind}${n}` });
      });
    },

    find(act, env) {
      const pool = T[act.build.table][env.level];
      const group = act.build.kind === 'face' ? 'faces' : null;
      return sample(pool, act.rounds || 3, env.rnd).map((x) => {
        const ds = pool.filter((y) => y !== x && !(group && confusable(group, x, y)));
        return choice(act, env, { say: act.build.say.replace('{x}', x), answer: `${act.build.kind}:${x}`, distractors: ds.map((y) => `${act.build.kind}:${y}`), clue: `Look for ${x}.`, key: x });
      });
    },

    'pattern-next'(act, env) {
      return Array.from({ length: act.rounds || 3 }, () => {
        const { row, next, unit } = makePattern(env, 5);
        const others = uniq(Object.values(T.patternUnits).flat().flat()).filter((s) => !unit.includes(s));
        const ds = unit.filter((u) => u !== next).concat(env.level > 1 ? sample(others, 1, env.rnd) : []);
        return choice(act, env, { say: `${row.map((s) => cap(label(s))).join('. ')}. What comes next?`, show: [...row, 'blank'], answer: next, distractors: ds, clue: 'Say the pattern out loud. What repeats?', key: unit.join('|') });
      });
    },

    'pattern-fill'(act, env) {
      return Array.from({ length: act.rounds || 2 }, () => {
        const holes = env.level === 3 ? 2 : 1;
        const { row, unit, full } = makePattern(env, 6 - holes);
        const slots = full.slice(0, 6).map((s, i) => (i < row.length ? { id: `p${i}`, show: s, fixed: true, accept: [] } : { id: `p${i}`, accept: [s] }));
        const need = full.slice(row.length, 6);
        const extras = unit.filter((u) => !need.includes(u));
        const tray = shuffle([...need, ...extras, ...(need.length < 3 ? [pick(unit, env.rnd)] : [])], env.rnd).map((s, i) => ({ id: `t${i}`, key: s, spec: s }));
        return seqRound(act, { layout: 'row', slots, tray, clue: 'Say the pattern out loud. What repeats?', key: unit.join('|') });
      });
    },

    pairs(act, env) {
      const from = act.build.from;
      const k = env.level === 1 || env.support ? 2 : 3;
      let pairs = [];
      let labels = null;
      let extra = [];
      if (from === 'rhyme') {
        const fams = sample(Object.keys(T.rhymes), k, env.rnd);
        pairs = fams.map((f) => sample(T.rhymes[f], 2, env.rnd));
        if (env.level === 3) extra = [pick(T.rhymeExtras, env.rnd)];
      } else if (from === 'letters') {
        const mine = nameLetters(env);
        const pool = shuffle(uniq([...shuffle(mine, env.rnd), ...shuffle(ALPHA, env.rnd)]).slice(0, Math.max(k, mine.length)), env.rnd);
        const chosen = [];
        for (const l of [...pool, ...shuffle(ALPHA, env.rnd)]) {
          const grp = env.level === 2 ? 'lower' : 'upper';
          const cmp = (x) => (env.level === 2 ? x.toLowerCase() : x);
          if (!chosen.includes(l) && (env.level === 3 || chosen.every((c) => !confusable(grp, cmp(c), cmp(l))))) chosen.push(l);
          if (chosen.length === k) break;
        }
        pairs = chosen.map((l) => (env.level === 1 ? [`L:${l}`, `L:${l}`] : env.level === 2 ? [`L:${l.toLowerCase()}`, `L:${l.toLowerCase()}`] : [`L:${l}`, `L:${l.toLowerCase()}`]));
      } else if (from === 'letterpic') {
        const sounds = sample(T.onsetByLevel[env.level].filter((s) => T.onsetLetter[s]), k, env.rnd);
        pairs = sounds.map((s) => [`L:${T.onsetLetter[s]}`, pick(T.onsets[s], env.rnd)]);
        labels = Object.fromEntries(sounds.map((s) => [`L:${T.onsetLetter[s]}`, onsetSound(s)]));
      } else if (from === 'numq') {
        const p = byLevel(act, env.level);
        const picKey = pick(T.countPics, env.rnd);
        pairs = spreadNumbers(k, p.min, p.max, 1, env.rnd).map((n) => [`N:${n}`, `n:${n}:${picKey}`]);
      } else if (from === 'faces') {
        const pool = shuffle(T.facesByLevel[env.level], env.rnd);
        const chosen = [];
        for (const f of pool) { if (chosen.every((c) => !confusable('faces', c, f))) chosen.push(f); if (chosen.length === k) break; }
        pairs = chosen.map((f) => [`face:${f}`, `face:${f}`]);
      } else {
        const set = pick(forLevel(act.sets, env.level), env.rnd);
        pairs = sample(set.pairs, Math.min(env.level >= 3 ? 4 : 3, set.pairs.length, env.support ? 2 : 9), env.rnd);
        labels = set.labels || null;
      }
      const slots = pairs.map(([s, item], i) => ({ id: `s${i}`, show: s, accept: [item] }));
      const tray = shuffle([...pairs.map(([, item]) => item), ...extra], env.rnd).map((s, i) => ({ id: `t${i}`, key: s, spec: s }));
      return [seqRound(act, { layout: 'pairs', slots, tray, labels, clue: 'Look for the one that goes with it.', key: pairs.map((p) => p[1]).join('|') })];
    },

    bins(act, env) {
      const from = act.build.from;
      const easy = env.level === 1 || env.support;
      const nBins = env.level === 3 && !env.support && from !== 'onset' && from !== 'category' && from !== 'sets' ? 3 : 2;
      const total = easy ? 3 : env.level === 2 ? 4 : 5;
      let bins = [];   // [binSpec, [itemSpecs], binLabel?]
      if (from === 'syll') {
        const counts = nBins === 3 ? [1, 2, 3] : [1, 2];
        bins = counts.map((c) => [`drums:${c}`, shuffle(T.syllables[c], env.rnd)]);
      } else if (from === 'onset') {
        const sounds = sample(T.onsetByLevel[env.level].filter((s) => T.onsetLetter[s] && T.onsets[s].length >= 2), 2, env.rnd);
        bins = sounds.map((s) => [`L:${T.onsetLetter[s]}`, shuffle(T.onsets[s], env.rnd), onsetSound(s)]);
      } else if (from === 'shape' || (from === 'attr' && env.level === 3)) {
        const shapes = sample(T.shapesByLevel[from === 'shape' ? env.level : 2], nBins, env.rnd);
        const colors = T.colorsByLevel[1];
        bins = shapes.map((s) => [`shape:${s}`, shuffle(colors, env.rnd).map((c) => `cs:${c}:${s}`), s]);
      } else if (from === 'color' || (from === 'attr' && env.level === 1)) {
        const colors = sample(T.colorsByLevel[from === 'color' ? env.level : 1], nBins, env.rnd);
        const shapes = T.shapesByLevel[2];
        bins = colors.map((c) => [`color:${c}`, shuffle(shapes, env.rnd).map((s) => `cs:${c}:${s}`), c]);
      } else if (from === 'attr') {
        const things = sample(['bear', 'ball', 'fish', 'star', 'apple'], 3, env.rnd);
        bins = [['big:box', shuffle(things, env.rnd).map((t) => `big:${t}`), 'big'], ['small:box', shuffle(things, env.rnd).map((t) => `small:${t}`), 'small']];
      } else if (from === 'category') {
        const binPic = { animals: 'paw', food: 'dish', clothes: 'shirt', sky: 'cloud' };
        const cats = sample(Object.keys(T.categories), 2, env.rnd);
        bins = cats.map((c) => [binPic[c], shuffle(T.categories[c].filter((x) => x !== binPic[c]), env.rnd), T.categoryWord[c]]);
      } else {
        const set = pick(forLevel(act.sets, env.level), env.rnd);
        bins = set.bins.map(([b, items]) => [b, shuffle(items, env.rnd)]);
      }
      const slots = bins.map(([b], i) => ({ id: `b${i}`, show: b, accept: [], cap: 9 }));
      const items = [];
      let idx = 0;
      let guard = 0;
      while (items.length < total && guard++ < 60) {
        const bi = idx % bins.length;
        const depth = Math.floor(idx / bins.length);
        idx++;
        const next = bins[bi][1][depth];
        if (next === undefined) { if (bins.every((b) => b[1].length <= depth)) break; continue; }
        if (items.includes(next)) continue;
        items.push(next);
        slots[bi].accept.push(next);
      }
      const labels = Object.fromEntries(bins.filter((b) => b[2]).map((b) => [b[0], b[2]]));
      const tray = shuffle(items, env.rnd).map((s, i) => ({ id: `t${i}`, key: s, spec: s }));
      return [seqRound(act, { layout: 'bins', slots, tray, labels, clue: 'Look at each group. Where does it belong?', key: bins.map((b) => b[0]).join('|') })];
    },

    order(act, env) {
      const set = pick(forLevel(act.sets, env.level), env.rnd);
      return [orderRound(act, env, set.order, set.labels, set.clue, set.order[0])];
    },

    'group-order'(act, env) {
      const p = byLevel(act, env.level);
      const picKey = pick(T.countPics, env.rnd);
      const ns = spreadNumbers(3, p.min, p.max, p.gap, env.rnd).sort((a, b) => a - b);
      return [orderRound(act, env, ns.map((n) => `n:${n}:${picKey}`), null, 'Count each group. Smallest goes first.', ns.join('-'))];
    },

    'size-order'(act, env) {
      const t = pick(['bear', 'fish', 'star', 'ball', 'apple'], env.rnd);
      return [orderRound(act, env, [`small:${t}`, `mid:${t}`, `big:${t}`], null, 'Small. Medium. Big.', t)];
    },

    place(act, env) {
      const words = env.level === 3 ? { on: 'on top of', under: 'below', next: 'beside' } : { on: 'on', under: 'under', next: 'next to' };
      const targets = sample(env.level === 1 ? ['on', 'under', 'on', 'under'] : ['on', 'under', 'next'], act.rounds || 3, env.rnd);
      return targets.map((t, i) => seqRound(act, {
        layout: 'place', say: `Put the ball ${words[t]} the table.`, clue: `Listen. ${cap(words[t])} the table.`,
        slots: ['on', 'under', 'next'].map((pos) => ({ id: pos, pos, accept: pos === t ? ['ball'] : [] })),
        tray: [{ id: 't0', key: 'ball', spec: 'ball' }], key: `${t}${i}`,
      }));
    },

    'addsub-count'(act, env) {
      return Array.from({ length: act.rounds || 2 }, () => {
        const take = env.level === 3 && env.rnd() < 0.5;
        let a; let b;
        if (take) { a = randInt(3, 5, env.rnd); b = randInt(1, a - 1, env.rnd); } else if (env.level === 1) { a = randInt(1, 2, env.rnd); b = 1; } else { a = randInt(1, 3, env.rnd); b = randInt(1, 5 - a, env.rnd); }
        const n = take ? a - b : a + b;
        return { engine: 'count-touch', mode: take ? 'take' : 'add', pic: 'egg', a, b, n, ask: !env.support, options: numeralOptions(n, env, 1, 6), word: 'eggs', say: 'Touch each egg. Count with me.', key: `${act.id}:${take ? 'take' : 'add'}${a}-${b}` };
      });
    },

    addsub(act, env) {
      return Array.from({ length: act.rounds || 3 }, () => {
        const take = env.level === 3 && env.rnd() < 0.5;
        let a; let b;
        if (take) { a = randInt(3, 5, env.rnd); b = randInt(1, a - 1, env.rnd); } else if (env.level === 1) { a = randInt(1, 2, env.rnd); b = 1; } else { a = randInt(1, 3, env.rnd); b = randInt(1, 5 - a, env.rnd); }
        const n = take ? a - b : a + b;
        const ds = uniq([a, b, n + 1, n - 1, n + 2].filter((v) => v >= 1 && v <= 6 && v !== n));
        const eggs = (k) => `${numWord(k)} ${k === 1 ? 'egg' : 'eggs'}`;
        return choice(act, env, {
          say: take ? `${cap(eggs(a))} in the nest. ${cap(numWord(b))} ${b === 1 ? 'hatches' : 'hatch'} and ${b === 1 ? 'walks' : 'walk'} away. How many are left?` : `${cap(eggs(a))} in the nest. ${cap(numWord(b))} more ${b === 1 ? 'rolls' : 'roll'} in. How many now?`,
          show: take ? [`n:${a}:egg`] : [`n:${a}:egg`, `n:${b}:egg`], answer: `n:${n}:egg`, distractors: ds.map((v) => `n:${v}:egg`),
          clue: take ? `Start with ${numWord(a)}. Take away ${numWord(b)}.` : `Count them all together.`, key: `${take ? 'take' : 'add'}${a}-${b}`,
        });
      });
    },

    'attr-odd'(act, env) {
      return Array.from({ length: act.rounds || 3 }, () => {
        const [c1, c2, c3] = sample(T.colorsByLevel[1], 3, env.rnd);
        const [s1, s2, s3] = sample(T.shapesByLevel[1], 3, env.rnd);
        if (env.level === 1 || env.support) return choice(act, env, { say: 'Which one is the same color?', show: [`cs:${c1}:${s1}`], answer: `cs:${c1}:${s2}`, distractors: [`cs:${c2}:${s3}`], n: 2, clue: `Look for ${c1}.`, key: 'color' });
        if (env.level === 2) return choice(act, env, { say: 'Which one is a different shape?', answer: `cs:${c3}:${s2}`, distractors: [`cs:${c1}:${s1}`, `cs:${c2}:${s1}`], n: 3, clue: `Two are ${s1}s. One is not.`, key: 'shape' });
        const [t1, t2, t3] = sample(['bear', 'ball', 'fish', 'star', 'apple'], 3, env.rnd);
        const big = env.rnd() < 0.5;
        return choice(act, env, { say: 'Which one is a different size?', answer: `${big ? 'small' : 'big'}:${t3}`, distractors: [`${big ? 'big' : 'small'}:${t1}`, `${big ? 'big' : 'small'}:${t2}`], n: 3, clue: `Two are ${big ? 'big' : 'small'}. One is not.`, key: 'size' });
      });
    },

    same(act, env) {
      return Array.from({ length: act.rounds || 3 }, () => {
        const cat = pick(Object.keys(T.categories), env.rnd);
        const x = pick(T.categories[cat], env.rnd);
        const ds = env.level === 1 ? Object.keys(T.categories).filter((c) => c !== cat).flatMap((c) => T.categories[c]) : T.categories[cat].filter((y) => y !== x);
        return choice(act, env, { say: 'Find the one that is the same.', show: [x], answer: x, distractors: ds, clue: 'Look at the picture on top. Find its twin.', key: x });
      });
    },

    follow(act, env) {
      const things = ['star', 'ball', 'apple', 'fish', 'hat', 'car', 'sun', 'moon', 'cat', 'dog'];
      return Array.from({ length: act.rounds || 3 }, () => {
        const steps = env.support ? 1 : env.level;
        const three = sample(things, steps === 1 ? 2 : 3, env.rnd);
        const seq = sample(three, steps, env.rnd);
        const say = steps === 1 ? `Tap the ${seq[0]}.` : steps === 2 ? `Tap the ${seq[0]}. Then tap the ${seq[1]}.` : `Tap the ${seq[0]}. Then the ${seq[1]}. Then the ${seq[2]}.`;
        return { engine: 'choice-tap', say, clue: `Listen again. ${say}`, show: null, options: shuffle(three, env.rnd), answer: seq[0], seq, any: false, quiet: true, labels: null, pre: false, key: `${act.id}:${seq.join("-")}` };
      });
    },

    direct(act, env) {
      return Array.from({ length: act.rounds || 2 }, (_, r) => {
        const colors = sample(['red', 'blue', 'yellow', 'green'], 2, env.rnd);
        const items = sample(['apple', 'ball', 'star', 'fish', 'sock', 'key'], 3, env.rnd);
        const steps = env.support ? 1 : env.level;
        const ordered = items.slice(0, steps).map((it) => [it, `basket:${pick(colors, env.rnd)}`]);
        const say = ordered.map(([it, slot], i) => `${i ? 'Then put' : 'Put'} the ${label(it)} in the ${label(slot)}.`).join(' ');
        return seqRound(act, {
          layout: 'bins', say, clue: `Listen again. ${say}`, ordered,
          slots: colors.map((c) => ({ id: `basket:${c}`, show: `basket:${c}`, accept: ordered.filter(([, s]) => s === `basket:${c}`).map(([it]) => it), cap: 9 })),
          tray: shuffle(items, env.rnd).map((s, i) => ({ id: `t${i}`, key: s, spec: s })), key: `${steps}-${r}`,
        });
      });
    },

    paths(act, env) {
      return sample(T.paths[env.level], act.rounds || 2, env.rnd).map((p) => ({ engine: 'trace-path', mode: 'path', strokes: p.strokes, say: `${p.say} Start at the green dot.`, key: `${act.id}:${p.id}` }));
    },
    dots(act, env) {
      const d = pick(T.dots[env.level], env.rnd);
      return [{ engine: 'trace-path', mode: 'dots', points: d.points, strokes: [d.points], say: 'Tap the dots in order. Start at one.', key: `${act.id}:${d.id}` }];
    },
    maze(act, env) {
      const m = pick(T.mazes[env.level], env.rnd);
      return [{ engine: 'trace-path', mode: 'maze', strokes: m.strokes, say: 'Follow the trail to the berry.', key: `${act.id}:${m.id}` }];
    },

    puzzle(act, env) {
      const grid = { 1: [2, 2], 2: [3, 2], 3: [3, 3] }[env.support ? 1 : env.level];
      const picKey = pick(T.puzzlePics, env.rnd);
      const n = grid[0] * grid[1];
      const slots = Array.from({ length: n }, (_, i) => ({ id: `c${i}`, accept: [`piece${i}`], piece: i }));
      const tray = shuffle(Array.from({ length: n }, (_, i) => i), env.rnd).map((i) => ({ id: `t${i}`, key: `piece${i}`, spec: picKey, piece: i }));
      return [seqRound(act, { layout: 'puzzle', slots, tray, extra: { pic: picKey, cols: grid[0], rows: grid[1], ghost: env.level === 1 || !!env.support }, clue: 'Look at the shapes and colors on the piece.', key: `${picKey}${n}` })];
    },

    tower(act, env) {
      const n = (env.support ? 1 : env.level) + 2;
      const colors = ['red', 'blue', 'yellow', 'green'];
      const model = [];
      while (model.length < n) { const c = pick(colors, env.rnd); if (c !== model[model.length - 1]) model.push(c); }
      const slots = model.map((c, i) => ({ id: `f${i}`, accept: [c] }));
      const tray = shuffle([...model, pick(colors, env.rnd)], env.rnd).map((c, i) => ({ id: `t${i}`, key: c, spec: `cs:${c}:square` }));
      const ordered = model.map((c, i) => [c, `f${i}`]);
      return [seqRound(act, { layout: 'tower', slots, tray, ordered, model, clue: 'Look at my tower. Which color is next?', key: `n${n}` })];
    },

    guided(act, env) {
      const set = pick(act.sets, env.rnd);
      return [{ engine: 'guided-action', mode: set.mode || 'do', steps: set.steps, say: set.steps[0].say, key: `${act.id}:${set.id}` }];
    },
    breath(act) {
      return [{ engine: 'guided-action', mode: 'breath', breaths: 3, steps: [], say: 'Press and hold to breathe in. Let go to breathe out.', key: `${act.id}:3` }];
    },
    callresponse(act, env) {
      const s = env.safety || {};
      const steps = [];
      if (s.fullName) steps.push({ say: 'Let us practice your whole name.', pic: 'person:kid' }, { say: `My name is ${s.fullName}.`, pic: 'person:kid', hush: true }, { say: 'Now you say it!', pic: 'act:words' });
      if (s.phone) {
        const digits = String(s.phone).replace(/\D/g, '').split('').join(' ');
        steps.push({ say: `Now a phone number for ${s.adult || 'your grown-up'}.`, pic: 'person:grownup', hush: true }, { say: `${digits}.`, pic: 'person:grownup', hush: true }, { say: 'Now you say the numbers!', pic: 'act:words' });
      }
      return [{ engine: 'guided-action', mode: 'do', steps, say: 'Listen. Then say it with me.', key: `${act.id}:say` }];
    },
    stamp(act) {
      return [{ engine: 'stamp-pad', say: 'Pick a color or a stamp. Make anything you like!', key: `${act.id}:free` }];
    },
  };

  function orderRound(act, env, order, labels, clue, key) {
    const slots = order.map((s, i) => ({ id: `o${i}`, accept: [s], num: i + 1 }));
    const tray = shuffle(order, env.rnd).map((s, i) => ({ id: `t${i}`, key: s, spec: s }));
    // Make sure the tray never starts already in order.
    if (tray.every((t, i) => t.key === order[i]) && tray.length > 1) tray.push(tray.shift());
    return seqRound(act, { layout: 'order', slots, tray, labels, clue, key: `order:${key}` });
  }

  function makePattern(env, visible) {
    let seq; let unit;
    if (env.level === 3 && !env.support) { unit = pick(T.patternUnits.three, env.rnd); seq = [0, 1, 2]; } else {
      unit = pick(T.patternUnits.two, env.rnd);
      seq = env.level === 1 || env.support ? [0, 1] : pick([[0, 0, 1], [0, 1, 1]], env.rnd);
    }
    const full = Array.from({ length: 9 }, (_, i) => unit[seq[i % seq.length]]);
    return { row: full.slice(0, visible), next: full[visible], unit, full };
  }

  function pickStory(env) {
    const fresh = stories.filter((s) => s.id !== env.lastStory);
    return pick(fresh.length ? fresh : stories, env.rnd);
  }

  /**
   * Build the rounds for one activity at one level.
   * env: { name, rnd, support, lastStory, safety }
   * Returns { rounds, story } where story is a story id to narrate first (or null).
   */
  function buildRounds(act, level, env = {}) {
    const e = { name: 'Friend', rnd: Math.random, support: false, ...env, level };
    const fn = BUILD[act.build.type];
    if (!fn) throw new Error(`unknown builder "${act.build.type}" in ${act.id}`);
    const built = fn(act, e);
    const rounds = Array.isArray(built) ? built : built.rounds;
    const format = formatOf(act);
    for (const r of rounds) { r.format = format; r.level = level; }
    return { rounds, story: Array.isArray(built) ? null : built.story };
  }

  return {
    domains: cur.domains, lands: cur.lands, levels: cur.levels, masteryDefault: cur.masteryDefault, note: cur.note,
    skills: cur.skills, skill: (id) => skillMap.get(id), land: (id) => cur.lands.find((l) => l.id === id),
    activities: acts, activity: (id) => actMap.get(id), activitiesFor, formatOf, buildRounds, label, confusable, onsetOf,
    stories, story: (id) => stories.find((s) => s.id === id), tables: T,
    tracked: (id) => skillMap.get(id)?.track !== false,
    closers: acts.filter((a) => a.closer),
  };
}

// adaptive.js: ONE reusable mastery engine and the Dino Day planner.
// Pure logic. Nothing here knows about any specific activity.
import { addDays, uniq, shuffle, pick } from './utils.js';
import { LAND_ORDER } from './storage.js';

export const STATUS = ['New', 'Discovering', 'Practicing', 'Applying', 'Comfortable'];
export const REVIEW_DAYS = [1, 3, 7, 14];
export const RULES = { successes: 3, days: 2, formats: 2, recentRate: 0.75, missStreak: 2, examples: 3 };

export function newRecord() {
  return {
    attempts: 0, ind: 0, asst: 0, level: 1, status: 'New', last: '', comfortable: false,
    evidence: [],        // independent first-try successes at the current level: { d, f, k }
    recent: [],          // last 8 scored items at this level: 1 independent, 0 helped
    formats: [],         // every activity format ever completed for this skill
    sessions: [],        // days this skill was practiced
    reviewStep: 0, review: '', missStreak: 0, support: false, avoid: '',
  };
}

export function statusOf(rec) {
  if (!rec || rec.attempts === 0) return 'New';
  if (rec.comfortable) return 'Comfortable';
  return STATUS[rec.level];
}

/**
 * Record one scored item.
 * outcome: 'independent' (right on the first try, no help)
 *          'retry'       (right after a clue)
 *          'assisted'    (needed the answer shown)
 *          'practiced'   (off-screen or open-ended; cannot be verified)
 * Returns { change: 'up' | 'down' | 'support' | 'comfortable' | null }.
 */
export function recordOutcome(rec, { outcome, format, key, day }) {
  rec.attempts++;
  rec.last = day;
  if (!rec.formats.includes(format)) rec.formats.push(format);
  if (!rec.sessions.includes(day)) rec.sessions = [...rec.sessions, day].slice(-30);
  let change = null;

  if (outcome === 'practiced') { rec.status = statusOf(rec); return { change }; }

  if (outcome === 'independent') {
    rec.ind++;
    rec.missStreak = 0;
    rec.evidence.push({ d: day, f: format, k: key });
    rec.recent.push(1);
  } else {
    rec.asst++;          // helped successes are stored separately and never promote
    rec.missStreak++;
    rec.recent.push(0);
  }
  rec.recent = rec.recent.slice(-8);
  rec.evidence = rec.evidence.slice(-12);

  if (rec.missStreak >= RULES.missStreak) {
    // Struggle: make it easier and come back later. Never a punishment.
    rec.missStreak = 0;
    rec.avoid = format;
    rec.reviewStep = 0;
    rec.comfortable = false;
    if (rec.level > 1) { rec.level--; rec.evidence = []; rec.recent = []; change = 'down'; } else { rec.support = true; change = 'support'; }
  } else if (outcome === 'independent') {
    if (rec.support && rec.recent.slice(-2).join('') === '11') rec.support = false;
    if (meetsBar(rec)) {
      if (rec.level < 3) { rec.level++; rec.evidence = []; rec.recent = []; rec.support = false; rec.avoid = ''; change = 'up'; } else if (!rec.comfortable && uniq(rec.evidence.map((e) => e.k)).length >= RULES.examples) { rec.comfortable = true; change = 'comfortable'; }
    }
  }
  rec.status = statusOf(rec);
  return { change };
}

/** 3+ independent first-try successes, on 2+ days, in 2+ formats, with a strong recent rate. */
export function meetsBar(rec) {
  const ev = rec.evidence;
  if (ev.length < RULES.successes) return false;
  if (uniq(ev.map((e) => e.d)).length < RULES.days) return false;
  if (uniq(ev.map((e) => e.f)).length < RULES.formats) return false;
  const rate = rec.recent.reduce((a, b) => a + b, 0) / Math.max(1, rec.recent.length);
  return rec.recent.length >= RULES.successes && rate >= RULES.recentRate;
}

/** Call once when an activity for this skill ends, to set the next spaced review. */
export function scheduleReview(rec, day, wentWell) {
  if (wentWell) {
    rec.review = addDays(day, REVIEW_DAYS[Math.min(rec.reviewStep, REVIEW_DAYS.length - 1)]);
    rec.reviewStep = Math.min(rec.reviewStep + 1, REVIEW_DAYS.length - 1);
  } else {
    rec.reviewStep = 0;
    rec.review = addDays(day, 1);
  }
}

// ---------------------------------------------------------------- planner

const rate = (r) => (r.attempts ? r.ind / r.attempts : 0);

function usable(act, profile) {
  if (act.needs === 'safetyInfo') {
    const s = profile.safety || {};
    return !!s.enabled && !!(s.fullName || s.phone);
  }
  return true;
}

/** Choose the activity for a skill: avoid the previous engine, prefer fresh formats. */
export function chooseActivity(cur, profile, skillId, prevEngine, rnd = Math.random, taken = []) {
  const rec = profile.skills[skillId] || newRecord();
  let list = cur.activitiesFor(skillId, rec.level).filter((a) => usable(a, profile) && !taken.includes(a.id));
  if (!list.length) list = cur.activitiesFor(skillId).filter((a) => usable(a, profile) && !taken.includes(a.id));
  if (!list.length) return null;
  const seen = new Set(rec.evidence.map((e) => e.f));
  const score = (a) => {
    const f = cur.formatOf(a);
    return (a.engine !== prevEngine ? 100 : 0) + (f !== rec.avoid ? 20 : 0) + (!seen.has(f) ? 10 : 0) + (a.engine !== 'guided-action' ? 5 : 0) + rnd();
  };
  return list.slice().sort((a, b) => score(b) - score(a))[0];
}

function slotNames(length) {
  const n = Math.max(2, Math.min(10, length));
  const mid = ['developing', 'new', 'review'];
  const out = ['warm'];
  for (let i = 0; i < n - 2; i++) out.push(mid[i % mid.length]);
  out.push('closer');
  return out;
}

/**
 * Build a Dino Day: warm-up win, developing skill, new skill, spaced review, fun closer.
 * Returns [{ slot, skill, act }]. Never puts the same engine twice in a row.
 */
export function buildPlan({ cur, profile, day, rnd = Math.random, length = 5 }) {
  const lands = profile.lands.length ? profile.lands : ['ll'];
  const lastDomains = profile.session?.lastDomains || [];
  const skills = cur.skills.filter((s) => cur.tracked(s.id) && lands.includes(s.land));
  const rec = (id) => profile.skills[id] || newRecord();
  const fresh = (s) => (lastDomains.includes(s.domain) ? 1 : 0);
  const chosen = [];
  const taken = (s) => chosen.includes(s.id);

  const pools = {
    warm: () => {
      const tried = skills.filter((s) => rec(s.id).attempts > 0 && !rec(s.id).support);
      const strong = tried.filter((s) => rec(s.id).ind >= 2).sort((a, b) => rate(rec(b.id)) - rate(rec(a.id)));
      if (strong.length) return strong.slice(0, 3);
      return tried.sort((a, b) => rate(rec(b.id)) - rate(rec(a.id))).slice(0, 2);
    },
    developing: () => skills.filter((s) => rec(s.id).attempts > 0 && !rec(s.id).comfortable)
      .sort((a, b) => fresh(a) - fresh(b) || rec(a.id).last.localeCompare(rec(b.id).last)),
    new: () => {
      const newest = [...lands].sort((a, b) => LAND_ORDER.indexOf(b) - LAND_ORDER.indexOf(a))[0];
      const all = skills.filter((s) => rec(s.id).attempts === 0);
      const inNewest = all.filter((s) => s.land === newest);
      const rest = all.filter((s) => s.land !== newest).sort((a, b) => fresh(a) - fresh(b));
      return [...inNewest, ...rest];
    },
    review: () => skills.filter((s) => rec(s.id).review && rec(s.id).review <= day)
      .sort((a, b) => rec(a.id).review.localeCompare(rec(b.id).review)),
  };
  const fallback = { warm: ['developing', 'new'], developing: ['new', 'review', 'warm'], new: ['developing', 'review', 'warm'], review: ['developing', 'new', 'warm'] };

  const plan = [];
  for (const slot of slotNames(length)) {
    if (slot === 'closer') { plan.push({ slot, skill: null, act: null }); continue; }
    let found = null;
    for (const name of [slot, ...fallback[slot]]) {
      const list = pools[name]().filter((s) => !taken(s));
      if (list.length) { found = name === 'warm' ? pick(list, rnd) : list[0]; break; }
    }
    if (!found) found = pick(skills, rnd);   // tiny curriculum or everything used: repeat a skill
    chosen.push(found.id);
    plan.push({ slot, skill: found.id, act: null });
  }

  // Pick activities so no engine repeats back to back.
  const usedActs = [];
  let prev = '';
  for (const item of plan) {
    if (item.slot === 'closer') {
      const last = profile.session?.lastCloser;
      const options = shuffle(cur.closers.filter((a) => a.engine !== prev), rnd);
      const act = options.find((a) => a.id !== last) || options[0] || cur.closers[0];
      item.act = act.id; item.skill = act.skill; prev = act.engine;
      continue;
    }
    let act = chooseActivity(cur, profile, item.skill, prev, rnd, usedActs);
    if (!act || act.engine === prev) {
      // Swap in another skill that offers a different engine here.
      const alt = shuffle(skills.filter((s) => !chosen.includes(s.id) || s.id === item.skill), rnd)
        .map((s) => ({ s, a: chooseActivity(cur, profile, s.id, prev, rnd, usedActs) }))
        .find((x) => x.a && x.a.engine !== prev);
      if (alt) { item.skill = alt.s.id; act = alt.a; chosen.push(alt.s.id); }
    }
    if (!act) act = chooseActivity(cur, profile, item.skill, '', rnd, []);
    item.act = act.id;
    usedActs.push(act.id);
    prev = act.engine;
  }
  return plan;
}

/** One quick activity when the child taps a land on the map. */
export function pickForLand(cur, profile, landId, rnd = Math.random, prevEngine = '') {
  const skills = cur.skills.filter((s) => s.land === landId);
  const rec = (id) => profile.skills[id] || newRecord();
  const developing = skills.filter((s) => cur.tracked(s.id) && rec(s.id).attempts > 0 && !rec(s.id).comfortable)
    .sort((a, b) => rec(a.id).last.localeCompare(rec(b.id).last));
  const fresh = skills.filter((s) => cur.tracked(s.id) && rec(s.id).attempts === 0);
  const order = rnd() < 0.5 ? [...developing.slice(0, 2), ...fresh.slice(0, 1)] : [...fresh.slice(0, 1), ...developing.slice(0, 2)];
  const skill = order[0] || pick(skills, rnd);
  const act = chooseActivity(cur, profile, skill.id, prevEngine, rnd);
  return { slot: 'land', skill: skill.id, act: act.id };
}

/** The next land to wake up, or null when all five are open. */
export function nextLand(profile) {
  return LAND_ORDER.find((l) => !profile.lands.includes(l)) || null;
}

/** Lands are earned: finish this many activities in the newest open land to wake the next one. */
export const UNLOCK_NEED = 5;

/** Progress toward the next land: { from, next, have, need }. next is null when all are open. */
export function landProgress(profile) {
  const next = nextLand(profile);
  const open = LAND_ORDER.filter((l) => profile.lands.includes(l));
  const from = open[open.length - 1] || 'll';
  return { from, next, have: Math.min(UNLOCK_NEED, (profile.explored && profile.explored[from]) || 0), need: UNLOCK_NEED };
}

/** The land that has just been earned, or null. Leaving an activity early earns nothing. */
export function earnedLand(profile) {
  const pr = landProgress(profile);
  return pr.next && pr.have >= pr.need ? pr.next : null;
}

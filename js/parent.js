// parent.js: the Parent Corner. Adult-gated (hold + a sum). This is a
// child-resistant gate, not security, and no password is stored.
import { dayKey, daysBetween, randInt } from './utils.js';
import { getState, profile, settings, update, storeInfo, resetAll } from './state.js';
import { newRecord, statusOf, nextLand } from './adaptive.js';
import { LAND_ORDER, SCHEMA } from './storage.js';
import { downloadBackup, readBackupFile, applyBackup, backupAgeDays } from './backup.js';
import * as speech from './speech.js';
import { optionHTML } from './art.js';
import { landSVG } from './characters.js';
import { sfx } from './audio.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TABS = [['today', 'Today'], ['skills', 'Skill map'], ['real', 'This week in real life'], ['check', 'Readiness checklist'], ['safety', 'Safety lessons'], ['setup', 'Setup'], ['controls', 'Controls'], ['about', 'Curriculum and privacy']];
const LEVEL_NAME = { 1: 'Discover', 2: 'Practice', 3: 'Apply' };

export function openParent(kit) {
  const root = document.getElementById('parent');
  const app = document.getElementById('app');
  let tab = 'today';
  let flash = '';
  let pendingRestore = null;
  let confirmReset = false;
  let offline = 'Checking...';
  const plain = (text) => speech.render(text).caption;
  const label = (spec, labels) => plain(kit.cur.label(spec, labels));

  root.hidden = false;
  app.inert = true;

  function close() {
    root.hidden = true;
    root.replaceChildren();
    app.inert = false;
    kit.refreshNames();
    kit.refreshBar();
    if (!settings().setupDone || !profile().onboarded) kit.go.splash(); else kit.go.valley();
  }

  // ---------------------------------------------------------------- gate
  function gate(message = '') {
    const a = randInt(12, 49); const b = randInt(12, 49);
    root.innerHTML = `<form class="pc-gate" autocomplete="off">
      <h1 style="margin:0 0 8px;font-size:1.3rem">Parent Corner</h1>
      <p>Grown-ups only. This is a child-resistant gate, <strong>not security</strong>. No password is stored.</p>
      <label for="pc-sum" style="font-weight:700">What is ${a} + ${b}?</label>
      <div class="pc-row"><input id="pc-sum" inputmode="numeric" pattern="[0-9]*" aria-describedby="pc-msg"><button class="btn" type="submit">Open</button><button class="btn alt" type="button" data-act="cancel">Cancel</button></div>
      <p id="pc-msg" role="alert" style="min-height:1.4em;color:#a12">${esc(message)}</p>
    </form>`;
    const form = root.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (Number(form.querySelector('#pc-sum').value) === a + b) { render(); checkOffline(); } else gate('Not quite. Here is a new one.');
    });
    form.querySelector('[data-act="cancel"]').addEventListener('click', close);
    form.querySelector('#pc-sum').focus();
  }

  async function checkOffline() {
    try {
      if (!('serviceWorker' in navigator) || !('caches' in window)) { offline = 'Not available in this browser.'; return render(); }
      const keys = (await caches.keys()).filter((k) => k.startsWith('dino-cache-'));
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (!keys.length || !reg) offline = 'Not yet. Offline play needs one full load while connected to the internet. Reload this page once while online.';
      else {
        const n = (await (await caches.open(keys[keys.length - 1])).keys()).length;
        offline = `Ready. ${n} files are saved on this device (${keys[keys.length - 1]}).${reg.waiting ? ' An update is downloaded and will apply the next time DINO is opened.' : ''}`;
      }
    } catch (e) { offline = `Could not check (${e.message}).`; }
    if (!root.hidden && root.querySelector('.pc')) render();
  }

  // ---------------------------------------------------------------- tabs
  const rec = (id) => profile().skills[id] || newRecord();
  const chip = (id) => {
    const r = rec(id);
    if (!kit.cur.tracked(id)) return `<span class="chip ${r.attempts ? 'Discovering' : 'New'}">${r.attempts ? '&#9679; Explored' : '&#9675; New'}</span>`;
    const st = statusOf(r);
    const dots = st === 'New' ? '&#9675;&#9675;&#9675;' : st === 'Comfortable' ? '&#10003;' : '&#9679;'.repeat(r.level) + '&#9675;'.repeat(3 - r.level);
    return `<span class="chip ${st}">${dots} ${st}</span>`;
  };

  function tabToday() {
    const p = profile(); const today = dayKey();
    const rows = p.history.filter((h) => h.d === today);
    const bySkill = new Map();
    for (const h of rows) { const g = bySkill.get(h.skill) || { n: 0, ind: 0, help: 0, runs: 0 }; g.n += h.n; g.ind += h.ind; g.help += h.help; g.runs++; bySkill.set(h.skill, g); }
    const lines = [...bySkill].map(([id, g]) => {
      const s = kit.cur.skill(id);
      const detail = !kit.cur.tracked(id) ? 'a free activity, not scored' : `${g.ind} answered on the first try without help, ${g.help} with a clue or help`;
      return `<li><strong>${esc(s.title)}</strong> (${esc(kit.cur.land(s.land).name)}): ${g.runs} ${g.runs === 1 ? 'activity' : 'activities'}; ${detail}.</li>`;
    });
    const age = backupAgeDays(getState().meta);
    const st = storeInfo();
    return `
      ${st.mode === 'memory' ? '<div class="note warn">This browser is not letting DINO save. Progress will be lost when the tab closes. Check that site data and cookies are allowed for this page.</div>' : ''}
      ${st.recovered ? '<div class="note warn">Saved progress could not be read and was reset. If you have a backup file, restore it in Controls.</div>' : ''}
      ${age > 14 && p.history.length ? `<div class="note">${age === Infinity ? 'No backup has been saved yet.' : `The last backup was ${age} days ago.`} Browsers can clear saved data, so a backup now and then is a good idea (Controls, Save backup).</div>` : ''}
      <h2>Today</h2>
      <p>Dino Day: ${p.session.date === today ? `${Math.min(p.session.index, p.session.plan.length)} of ${p.session.plan.length} activities done${p.session.done ? ' (finished)' : ''}` : 'not started yet'}. Story pebbles: ${p.rewards.pebbles}. Baby dinos hatched: ${p.rewards.babies.length}.</p>
      ${lines.length ? `<ul>${lines.join('')}</ul>` : '<p>Nothing practiced yet today.</p>'}
      <p class="s">These are plain counts of what happened on screen. One good or hard day does not mean much on its own. Look at the skill map for the slower picture.</p>
      <h2>Recent days</h2>
      ${recentDays(p)}`;
  }
  function recentDays(p) {
    const days = [...new Set(p.history.map((h) => h.d))].slice(-7).reverse();
    if (!days.length) return '<p>No history yet.</p>';
    return `<table><tr><th>Day</th><th>Activities</th><th>Skills touched</th></tr>${days.map((d) => { const hs = p.history.filter((h) => h.d === d); return `<tr><td>${d}</td><td>${hs.length}</td><td>${[...new Set(hs.map((h) => esc(kit.cur.skill(h.skill)?.title || h.skill)))].join(', ')}</td></tr>`; }).join('')}</table>`;
  }

  function tabSkills() {
    const p = profile();
    const byLand = LAND_ORDER.map((landId) => {
      const land = kit.cur.land(landId);
      const cards = kit.cur.skills.filter((s) => s.land === landId).map((s) => {
        const r = rec(s.id);
        const info = !kit.cur.tracked(s.id)
          ? `${r.attempts} times explored. Free play is not scored.`
          : r.attempts ? `Level ${r.level} (${LEVEL_NAME[r.level]}). ${r.attempts} items tried: ${r.ind} on the first try without help, ${r.asst} with a clue or help.${r.support ? ' Extra support is on.' : ''} Last practiced ${r.last}.${r.review ? ` Suggested review ${r.review}.` : ''}` : 'Not started.';
        return `<div class="pc-card"><div class="t">${esc(s.title)} ${chip(s.id)}</div><div class="s">${esc(kit.cur.domains[s.domain])}</div><div class="s">${esc(info)}</div>
          ${r.attempts ? `<div class="pc-row"><button class="btn alt" data-act="reset-skill" data-id="${s.id}">Reset this skill</button></div>` : ''}</div>`;
      }).join('');
      return `<h2 style="display:flex;align-items:center;gap:10px"><span class="mini" style="width:40px;height:40px;display:inline-block">${landSVG(landId)}</span>${esc(land.name)} ${p.lands.includes(landId) ? '' : '<span class="chip New">still sleeping</span>'}</h2><div class="pc-grid">${cards}</div>`;
    }).join('');
    return `<h2>Skill map</h2>
      <p>Each skill shows a word and a symbol, not only a color:
        <span class="chip New">&#9675;&#9675;&#9675; New</span> <span class="chip Discovering">&#9679;&#9675;&#9675; Discovering</span>
        <span class="chip Practicing">&#9679;&#9679;&#9675; Practicing</span> <span class="chip Applying">&#9679;&#9679;&#9679; Applying</span> <span class="chip Comfortable">&#10003; Comfortable</span></p>
      <p class="s">${esc(kit.cur.masteryDefault)} "Comfortable" needs the same evidence at level 3 across at least 3 different examples. Two misses in a row make things easier again. DINO never says a child is "ready" or "not ready".</p>
      ${flash ? `<div class="note">${esc(flash)}</div>` : ''}${byLand}`;
  }

  function tabReal() {
    const p = profile(); const today = dayKey();
    const missions = kit.data.readiness.missions;
    const recentSkills = new Set(p.history.filter((h) => daysBetween(h.d, today) <= 7).map((h) => h.skill));
    const doneRecently = (m) => p.missions[m.id] && daysBetween(p.missions[m.id], today) < 7;
    const matched = missions.filter((m) => !doneRecently(m) && m.skills.some((s) => recentSkills.has(s)));
    const filler = missions.filter((m) => !doneRecently(m) && !matched.includes(m));
    // Rotate weekly so the same three do not sit there forever.
    const week = Math.floor(Date.now() / (7 * 86400000));
    const rot = (list) => list.map((m, i) => [m, (i + week) % Math.max(1, list.length)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    const three = [...rot(matched), ...rot(filler)].slice(0, 3);
    const card = (m) => `<div class="pc-card"><div class="t"><span class="mini">${optionHTML(m.pic)}</span>${esc(m.text)}</div>
      <div class="s">Connects to: ${m.skills.map((s) => esc(kit.cur.skill(s)?.title || s)).join(', ')}</div>
      <div class="pc-row"><button class="btn" data-act="mission" data-id="${m.id}">We did it!</button>${p.missions[m.id] ? `<span class="s">Last done ${p.missions[m.id]}</span>` : ''}</div></div>`;
    return `<h2>This week in real life</h2>
      <p>Three small things to do together away from the screen, picked from what was practiced lately. DINO cannot see these: you tap "We did it!" when they happen.</p>
      <div class="pc-grid">${three.map(card).join('') || '<p>All caught up for this week.</p>'}</div>
      <details><summary>All everyday missions</summary><div class="pc-grid" style="margin-top:10px">${missions.map(card).join('')}</div></details>`;
  }

  function tabCheck() {
    const R = kit.data.readiness; const p = profile();
    const groups = Object.entries(kit.cur.domains).map(([code, name]) => {
      const rows = R.items.filter((it) => it.domain === code).map((it) => `<tr><td><label for="ck-${it.id}" style="margin:0;font-weight:400">${esc(it.text)}</label></td>
        <td><select id="ck-${it.id}" data-act="check" data-id="${it.id}">${R.statuses.map((s) => `<option${(p.checklist[it.id] || R.statuses[0]) === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></td></tr>`).join('');
      return `<h3>${esc(name)}</h3><table>${rows}</table>`;
    }).join('');
    return `<h2>Readiness checklist</h2><div class="note">${esc(R.note)} Children grow at different speeds. If you have questions about development, your pediatrician or local school is the right place to ask.</div>${groups}`;
  }

  function tabSafety() {
    const p = profile();
    const lessons = kit.cur.skills.filter((s) => s.safety).map((s) => {
      const items = kit.cur.activities.filter((a) => a.skill === s.id).flatMap((a) => (a.items || []).map((it) => `<tr><td>${esc(it.topic || '')}<div class="s">Level ${it.lv.join(', ')}</div></td><td>${esc(it.say)}</td><td><strong>${esc(label(it.a, it.labels))}</strong><div class="s">Other choices: ${it.d.map((d) => esc(label(d, it.labels))).join('; ')}</div></td><td>${esc(it.clue)}</td></tr>`)
        .concat((a.sets || []).filter((x) => x.order).map((x) => `<tr><td>${esc(x.topic || '')}</td><td>${esc(a.say)}</td><td><strong>${x.order.map((o) => esc(label(o, x.labels))).join(' &rarr; ')}</strong></td><td>${esc(x.clue)}</td></tr>`)));
      return `<h3>${esc(s.title)}</h3><p>${esc(s.about)}</p><table><tr><th>Topic</th><th>DINO asks</th><th>Answer taught</th><th>If he misses, DINO says</th></tr>${items.join('')}</table>`;
    }).join('');
    return `<h2>Safety lessons: preview everything first</h2>
      <p>These lessons are calm and use no frightening pictures. They teach: hold a trusted grown-up's hand near cars, stay close, find a helper if separated, check first before going anywhere or taking anything, medicine only from a grown-up, what to do when the smoke alarm sounds, body boundaries, and telling a trusted grown-up when something feels wrong. They do not teach "strangers are bad": unsafe situations can involve people a child knows, so the rule is always <em>check first</em>.</p>
      <p>Safety lessons live in Wonder Woods. ${p.lands.includes('ww') ? 'Wonder Woods is open.' : 'Wonder Woods has not opened yet.'}</p>
      ${lessons}
      <h2>Optional: practice full name and a phone number</h2>
      <p>Off by default. When on, DINO sometimes says these out loud for call-and-response practice. They are stored only in this browser, never shown on the child's screen (not even in captions), never required and never graded.</p>
      <label><input type="checkbox" data-act="safety-on"${p.safety.enabled ? ' checked' : ''}> Turn on name and phone practice</label>
      <label for="sf-name">Child's full name</label><input type="text" id="sf-name" data-act="safety" data-k="fullName" value="${esc(p.safety.fullName)}" autocomplete="off">
      <label for="sf-adult">Trusted adult (how your child calls them)</label><input type="text" id="sf-adult" data-act="safety" data-k="adult" value="${esc(p.safety.adult)}" autocomplete="off">
      <label for="sf-phone">That adult's phone number</label><input type="tel" id="sf-phone" data-act="safety" data-k="phone" value="${esc(p.safety.phone)}" autocomplete="off">
      <p class="s">Backup files include this information. Keep backup files private.</p>`;
  }

  function tabSetup() {
    const p = profile();
    return `<h2>Setup</h2>
      <label for="st-name">Child's first name</label><input type="text" id="st-name" data-act="profile" data-k="name" maxlength="24" value="${esc(p.name)}" autocomplete="off">
      <label for="st-phon">How to say it (optional phonetic spelling)</label><input type="text" id="st-phon" data-act="profile" data-k="phonetic" maxlength="40" value="${esc(p.phonetic)}" autocomplete="off">
      <div class="pc-row"><button class="btn alt" data-act="hear-name">Hear DINO say it</button></div>
      <label>Picture</label>
      <div class="avatars">${['leaf', 'star', 'egg', 'berry'].map((a) => `<button type="button" data-act="avatar" data-id="${a}" aria-label="${a}" aria-pressed="${p.avatar === a}">${optionHTML(a)}</button>`).join('')}</div>
      <p class="s">The name is saved only in this browser. It is used for greetings, the "My name" activities and tracing.</p>`;
  }

  function tabControls() {
    const s = settings(); const p = profile(); const st = storeInfo();
    const voices = speech.listVoices();
    const range = (k, min, max, step) => `<input type="range" data-act="setting" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}" aria-label="${k}"> <span>${Number(s[k]).toFixed(2)}</span>`;
    return `<h2>Dino Day</h2>
      <label for="ct-len">Activities in a Dino Day</label>
      <select id="ct-len" data-act="setting-int" data-k="dayLength">${[3, 4, 5, 6, 7].map((n) => `<option${s.dayLength === n ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <p class="s">Applies from the next Dino Day. Five is about 8 to 12 minutes.</p>
      <label for="ct-end">When the Dino Day is finished</label>
      <select id="ct-end" data-act="setting-str" data-k="ending"><option value="nap"${s.ending === 'nap' ? ' selected' : ''}>DINO naps (the Hatchery stays open)</option><option value="free"${s.ending === 'free' ? ' selected' : ''}>Keep playing freely</option></select>
      <div class="pc-row"><button class="btn" data-act="bonus"${p.session.done && !(p.session.bonus > 0) ? '' : ' disabled'}>Unlock a Bonus Adventure (+5)</button><span class="s">${p.session.done ? (p.session.bonus > 0 ? 'Bonus is unlocked for today.' : 'Today is finished. This wakes DINO for one more round.') : 'Available after today\'s Dino Day is finished.'}</span></div>
      <div class="pc-row"><button class="btn alt" data-act="unlock"${nextLand(p) ? '' : ' disabled'}>Wake up the next land now</button><span class="s">Lands are earned: each one wakes after 5 finished activities in the newest open land (the footprint trail on the map shows progress). Leaving an activity early earns nothing. Open: ${p.lands.map((l) => esc(kit.cur.land(l).name)).join(', ')}.</span></div>
      <h2>Sound and voice</h2>
      <label>Narration volume</label>${range('narrationVol', 0, 1, 0.05)}
      <label>Sound effects volume</label>${range('sfxVol', 0, 1, 0.05)}
      <label>Narration speed</label>${range('rate', 0.6, 1.2, 0.02)}
      <label for="ct-voice">Voice</label>
      <select id="ct-voice" data-act="setting-str" data-k="voiceURI"><option value="">Automatic (prefers an on-device English voice)</option>${voices.map((v) => `<option value="${esc(v.uri)}"${s.voiceURI === v.uri ? ' selected' : ''}>${esc(v.name)}${v.local ? ' (on device, works offline)' : ' (needs internet)'}</option>`).join('')}</select>
      <div class="pc-row"><button class="btn alt" data-act="test-voice">Test the voice</button><span class="s">${speech.speechSupported() ? (voices.length ? `${voices.length} English voices found.` : 'No English voices were found. DINO will use captions and demonstrations.') : 'This browser has no speech. DINO will use captions and demonstrations.'}</span></div>
      <label><input type="checkbox" data-act="setting-bool" data-k="captions"${s.captions ? ' checked' : ''}> Show captions (always shown when the voice is off or missing)</label>
      <h2>Offline and saving</h2>
      <p><strong>Offline ready:</strong> ${esc(offline)}</p>
      <p><strong>Saving:</strong> ${st.mode === 'local' ? 'Progress is saved in this browser after every activity step.' : 'This browser is blocking storage, so progress is kept only until the tab closes.'}</p>
      <h2>Backup</h2>
      <p>A backup is a small file with progress and settings. It stays on your device. ${getState().meta.lastBackup ? `Last backup: ${getState().meta.lastBackup}.` : 'No backup yet.'}</p>
      <div class="pc-row"><button class="btn" data-act="backup">Save backup</button><label class="btn alt" style="margin:0;display:inline-flex;align-items:center;cursor:pointer">Restore backup<input type="file" accept="application/json,.json" data-act="restore-file" style="position:absolute;opacity:0;width:1px;height:1px"></label></div>
      ${pendingRestore ? `<div class="note warn"><strong>Replace everything on this device with the backup?</strong> The backup has ${pendingRestore.info}. This cannot be undone.<div class="pc-row"><button class="btn danger" data-act="restore-yes">Yes, replace</button><button class="btn alt" data-act="restore-no">Cancel</button></div></div>` : ''}
      ${flash ? `<div class="note" role="status">${esc(flash)}</div>` : ''}
      <h2>Reset</h2>
      ${confirmReset ? '<div class="note warn"><strong>Erase all progress, rewards and the name on this device?</strong> This cannot be undone. Consider saving a backup first.<div class="pc-row"><button class="btn danger" data-act="reset-yes">Yes, erase everything</button><button class="btn alt" data-act="reset-no">Cancel</button></div></div>' : '<div class="pc-row"><button class="btn danger" data-act="reset-all">Reset all progress</button><span class="s">To reset one skill, use the Skill map.</span></div>'}`;
  }

  function tabAbout() {
    const lands = LAND_ORDER.map((landId) => {
      const land = kit.cur.land(landId);
      const skills = kit.cur.skills.filter((s) => s.land === landId).map((s) => `<details><summary>${esc(s.title)} <span class="s">(${esc(kit.cur.domains[s.domain])})</span></summary>
        <p><strong>Goal:</strong> ${esc(s.objective)}</p><p>${esc(s.about)}</p>
        <ol>${s.levels.map((l, i) => `<li><strong>${LEVEL_NAME[i + 1]}:</strong> ${esc(l)}</li>`).join('')}</ol>
        <p><strong>Examples:</strong> ${esc(s.examples)}</p>
        <p><strong>Activity types:</strong> ${[...new Set(kit.cur.activitiesFor(s.id).map((a) => kit.cur.formatOf(a)))].map(esc).join(', ')}</p>
        <p><strong>Mastery:</strong> ${esc(s.mastery || (kit.cur.tracked(s.id) ? kit.cur.masteryDefault : 'Free play. Not scored.'))}</p>
        <p><strong>In real life:</strong> ${esc(s.realWorld)}</p></details>`).join('');
      return `<h3>${esc(land.name)}</h3>${skills}`;
    }).join('');
    return `<h2>Curriculum overview</h2><p>${esc(kit.cur.note)}</p>${lands}
      <h2>Privacy</h2>
      <ul>
        <li>Everything DINO knows (name, progress, settings, drawings) is stored only in this browser on this device.</li>
        <li>DINO makes no network calls while it runs. There are no accounts, analytics, ads or trackers.</li>
        <li>DINO never asks for the microphone, camera, location or notifications.</li>
        <li>The site is public code on GitHub Pages. Nothing about your child is in that code. Never put personal information into the source files.</li>
        <li>Clearing this browser's site data erases progress. Use Save backup to keep a copy.</li>
      </ul>
      <p class="s">DINO data format version ${SCHEMA}.</p>`;
  }

  const BODY = { today: tabToday, skills: tabSkills, real: tabReal, check: tabCheck, safety: tabSafety, setup: tabSetup, controls: tabControls, about: tabAbout };

  function render() {
    const scroll = root.querySelector('.pc-body')?.scrollTop || 0;
    root.innerHTML = `<div class="pc" role="dialog" aria-modal="true" aria-label="Parent Corner">
      <div class="pc-head"><h1>Parent Corner</h1><button class="btn alt" data-act="close">Back to DINO</button></div>
      <div class="pc-tabs" role="tablist">${TABS.map(([id, name]) => `<button role="tab" data-act="tab" data-id="${id}" aria-selected="${tab === id}">${name}</button>`).join('')}</div>
      <div class="pc-body" role="tabpanel">${BODY[tab]()}</div></div>`;
    root.querySelector('.pc-body').scrollTop = scroll;
  }

  // ---------------------------------------------------------------- actions
  const P = (fn) => update((s) => fn(s.profiles[s.active], s));
  root.onclick = (e) => {
    const t = e.target.closest('[data-act]');
    if (!t || t.tagName === 'INPUT' || t.tagName === 'SELECT') return;
    const { act, id } = t.dataset;
    flash = '';
    switch (act) {
      case 'close': return close();
      case 'tab': tab = id; pendingRestore = null; confirmReset = false; root.querySelector('.pc-body').scrollTop = 0; break;
      case 'mission': P((p) => { p.missions[id] = dayKey(); }); break;
      case 'avatar': P((p) => { p.avatar = id; }); break;
      case 'hear-name': kit.refreshNames(); speech.unlockSpeech(); speech.say('Hi, {name}!'); return;
      case 'test-voice': speech.unlockSpeech(); sfx('dino'); speech.say('Hi! I am DINO. Let us count. One, two, three.'); return;
      case 'bonus': kit.bonus(); break;
      case 'unlock': P((p) => { const n = nextLand(p); if (n) p.lands.push(n); }); break;
      case 'backup': downloadBackup(); flash = 'Backup saved to your downloads.'; break;
      case 'restore-yes':
        try { applyBackup(pendingRestore.state); flash = 'Backup restored.'; } catch (err) { flash = `Restore failed. Nothing was changed. (${err.message})`; }
        pendingRestore = null; break;
      case 'restore-no': pendingRestore = null; break;
      case 'reset-skill':
        if (t.dataset.sure) { P((p) => { delete p.skills[id]; }); flash = 'That skill was reset.'; } else { t.dataset.sure = '1'; t.textContent = 'Tap again to reset this skill'; t.classList.add('danger'); t.classList.remove('alt'); return; }
        break;
      case 'reset-all': confirmReset = true; break;
      case 'reset-no': confirmReset = false; break;
      case 'reset-yes': resetAll(); confirmReset = false; flash = 'Everything was erased.'; break;
      default: return;
    }
    render();
  };
  root.onchange = async (e) => {
    const t = e.target; const { act, k, id } = t.dataset;
    if (!act) return;
    flash = '';
    if (act === 'check') return P((p) => { p.checklist[id] = t.value; });
    if (act === 'profile') { P((p) => { p[k] = t.value.trim().slice(0, k === 'name' ? 24 : 40) || (k === 'name' ? 'Friend' : ''); }); kit.refreshNames(); return; }
    if (act === 'safety') return P((p) => { p.safety[k] = t.value.trim().slice(0, 60); });
    if (act === 'safety-on') return P((p) => { p.safety.enabled = t.checked; });
    if (act === 'setting') { update((s) => { s.settings[k] = Number(t.value); }); t.nextElementSibling.textContent = Number(t.value).toFixed(2); return; }
    if (act === 'setting-int') return update((s) => { s.settings[k] = parseInt(t.value, 10); });
    if (act === 'setting-str') return update((s) => { s.settings[k] = t.value; });
    if (act === 'setting-bool') return update((s) => { s.settings[k] = t.checked; });
    if (act === 'restore-file') {
      try {
        const state = await readBackupFile(t.files[0]);
        const p = state.profiles[state.active];
        pendingRestore = { state, info: `${Object.keys(p.skills).length} skills started, ${p.rewards.pebbles} pebbles and ${p.rewards.babies.length} baby dinos` };
      } catch (err) { pendingRestore = null; flash = `That file could not be used, so nothing was changed. ${err.message}`; }
      render();
    }
  };
  root.onkeydown = (e) => { if (e.key === 'Escape') close(); };

  gate();
}

// DINO merged: the current app (lesson path + Tamagotchi) with the Ladder: talking Rexy, room + closet, expeditions, family, graduation.
(function () {
  const K = 'dino.m.x';
  const X = Object.assign({ spent: 0, hat: '', owned: [], trip: null, souv: [], mail: {}, voice: true }, JSON.parse(localStorage.getItem(K) || '{}'));
  const sv = () => localStorage.setItem(K, JSON.stringify(X));
  const coins = () => careRaw.pts * 2 + 10 - X.spent;
  const NAME = 'Rexy';
  const HATS = [{ e: '🎩', p: 5 }, { e: '🎀', p: 5 }, { e: '🧢', p: 6 }, { e: '🕶️', p: 8 }, { e: '👑', p: 15 }, { e: '🎓', p: 20 }];
  const FURN = [{ e: '🪴', p: 5, at: [10, 26] }, { e: '🧸', p: 5, at: [28, 27] }, { e: '🏆', p: 10, at: [64, 20] }, { e: '🖼️', p: 8, at: [80, 22] }, { e: '🛏️', p: 12, at: [8, 64] }, { e: '🧺', p: 6, at: [76, 62] }, { e: '🎸', p: 20, at: [58, 46] }, { e: '🛋️', p: 16, at: [34, 66] }];
  const ISLES = [{ e: '🌋', n: 'Volcano Island', s: '🦴', x: 40, y: 10 }, { e: '🏝️', n: 'Shell Beach', s: '🐚', x: 74, y: 52 }, { e: '🌴', n: 'Mango Jungle', s: '🥭', x: 40, y: 64 }];
  const TRIP_MS = 60000; // demo length; the real app would use about an hour
  let page = 'learn', speaking = false;

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent = `
  #pg{position:fixed;inset:0;z-index:20;overflow-y:auto;padding:84px 0 110px;display:none;box-sizing:border-box}
  #pg.on{display:block;animation:up .35s cubic-bezier(.2,.7,.2,1)} .pgin{width:min(460px,100%);margin:0 auto;padding:0 16px;position:relative}
  .mnav{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:35;display:flex;gap:4px;padding:6px;border-radius:999px;background:rgba(255,255,255,.82);backdrop-filter:blur(16px);border:1px solid #fff;box-shadow:0 10px 30px -10px rgba(1,33,105,.5)}
  .mnav button{border:0;background:none;border-radius:999px;padding:7px 12px 6px;font:800 10px Archivo,sans-serif;letter-spacing:.04em;color:#5b615f;cursor:pointer;display:grid;gap:1px;justify-items:center}
  .mnav button span{font-size:22px;line-height:1} .mnav button.on{background:var(--accent);color:#fff;box-shadow:0 4px 0 var(--gd)} .mnav button i{position:absolute;margin:-3px 0 0 22px;width:9px;height:9px;border-radius:50%;background:#e5484d}
  .mnav button{position:relative}
  .hdr{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px} .hdr b{font-size:24px;letter-spacing:-.04em}
  .xp{margin:12px 0;padding:16px;border-radius:28px;background:rgba(255,255,255,.82);backdrop-filter:blur(16px);border:1px solid #fff;box-shadow:0 6px 0 rgba(0,0,0,.08),0 24px 50px -26px rgba(1,33,105,.45)}
  .xp h4{margin:0 0 4px;font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:var(--grey);display:flex;justify-content:space-between} .xp h4 b{color:var(--ink)}
  .sub{font-size:12.5px;font-weight:600;color:#5b615f;margin:0 0 10px}
  .grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px} .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .itm{border:2px solid #e5e5e5;border-radius:16px;background:#fff;box-shadow:0 4px 0 #e5e5e5;padding:8px 2px;text-align:center;font:inherit;cursor:pointer;color:var(--ink)}
  .itm span{display:block;font-size:28px} .itm small{display:block;font-weight:900;font-size:10.5px;color:var(--gd)} .itm.on{border-color:var(--g);background:#f1fbf4;box-shadow:0 4px 0 #bfe9cc} .itm.no{opacity:.5}
  .xbtn{width:100%;border:0;border-radius:16px;padding:13px;font:900 13px Archivo,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:var(--accent);box-shadow:0 5px 0 var(--gd);cursor:pointer;margin-top:8px}
  .xbtn.y{background:var(--gold);color:var(--ink);box-shadow:0 5px 0 #b88a00} .xbtn.b{background:var(--blue);box-shadow:0 5px 0 #00133f}
  .hatx{position:absolute;left:50%;top:-30px;transform:translateX(-50%);font-size:44px;z-index:6;pointer-events:none}
  .wave{position:absolute;left:0;right:0;bottom:46px;display:flex;justify-content:center;gap:4px;align-items:center;height:34px;z-index:6}
  .wave i{width:5px;height:30px;border-radius:3px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.15);animation:wv 1s ease-in-out infinite} @keyframes wv{50%{transform:scaleY(.25)}} .wave i:nth-child(2n){animation-delay:.2s}.wave i:nth-child(3n){animation-delay:.4s}
  .room{position:relative;height:440px;border-radius:30px;overflow:hidden;border:6px solid #fff;background:linear-gradient(180deg,#cfeaff 0 38%,#e9d9b0 38% 40%,#f7efd9 40%);box-shadow:0 24px 50px -24px rgba(1,33,105,.5)}
  .room .shelf{position:absolute;height:9px;border-radius:4px;background:#b9884f;box-shadow:0 6px 0 rgba(0,0,0,.12)}
  .room .it{position:absolute;font-size:38px;line-height:1} .room .it.gh{filter:grayscale(1);opacity:.3} .rex{position:absolute;left:50%;top:34%;transform:translateX(-50%);font-size:110px;line-height:1;animation:hop 2.4s ease-in-out infinite;cursor:pointer}
  .routeMap{position:relative;height:280px;border-radius:30px;overflow:hidden;border:6px solid #fff;background:linear-gradient(180deg,#7ec8ff,#b9e4ff 36%,#2a8fe8 37%,#1b6fd0);box-shadow:0 24px 50px -24px rgba(1,33,105,.5)}
  .isle{position:absolute;width:76px;height:62px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#7ad151,#009739 62%,#e2c46c 63%);display:grid;place-items:center;font-size:28px;box-shadow:0 7px 0 rgba(0,0,0,.14);border:0;cursor:pointer}
  .isle em{position:absolute;top:100%;margin-top:6px;font-style:normal;font-size:10px;font-weight:900;background:#fff;padding:2px 7px;border-radius:8px;white-space:nowrap}
  .isle.pick{outline:4px solid var(--gold)} .boat{position:absolute;font-size:34px;transition:left 1s,top 1s;animation:bob2 2s ease-in-out infinite} @keyframes bob2{50%{transform:translateY(-6px)}}
  .bar2{height:12px;border-radius:6px;background:#e5e5e5;overflow:hidden;margin:8px 0} .bar2 i{display:block;height:100%;background:linear-gradient(90deg,#FEDD00,#22c35e);transition:width .5s}
  .mail{background:#fffaf0;border:2px dashed #e6c987;border-radius:18px;padding:12px 14px;margin-top:8px;font-weight:600;font-size:13px;line-height:1.4}
  .row2{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:#fff;border-radius:14px;margin-top:6px;font-weight:700;font-size:13px;border:2px solid #eee} .row2 em{font-style:normal;font-size:11px;padding:3px 9px;border-radius:999px;background:#e6f6ec;color:var(--gd)} .row2 em.w{background:#fff6c2;color:#7a6400}
  .vis{display:flex;margin:12px 0 4px} .vis span{width:48px;height:48px;border-radius:50%;background:#fff;border:3px solid #22c35e;display:grid;place-items:center;font-size:26px;margin-right:-8px}
  .dip{border:5px solid var(--gold);border-radius:24px;padding:26px 18px;text-align:center;background:#fffdf2;box-shadow:0 0 0 5px #fff,0 20px 40px -14px rgba(0,0,0,.35)} .dip h3{font-family:Georgia,serif;font-size:32px;margin:8px 0;letter-spacing:-.03em}
  .ev{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px} .ev div{border-radius:16px;background:rgba(255,255,255,.85);text-align:center;padding:10px 2px;font-size:26px;font-weight:800} .ev small{display:block;font-size:10px;letter-spacing:.06em;margin-top:2px}
  .tr{font-weight:800;font-size:12px;letter-spacing:.06em;color:var(--accent);margin-top:6px}
  .xmod{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(1,33,105,.35);backdrop-filter:blur(10px)} .xmod .card{max-height:88vh;overflow:auto;text-align:left}
  .conf i{position:fixed;top:0;width:8px;height:12px;border-radius:2px;z-index:80;pointer-events:none;animation:fall2 3s linear forwards} @keyframes fall2{to{transform:translateY(110vh) rotate(540deg)}}
  @media print{body>*:not(.xmod){display:none!important}.xmod{position:static;background:none;backdrop-filter:none}.xmod .card{box-shadow:none}.noprint{display:none}}`;
  document.head.append(css);

  // ---------- helpers ----------
  const modal = (html) => { const m = document.createElement('div'); m.className = 'xmod'; m.innerHTML = `<div class="card">${html}</div>`; m.onclick = (e) => { if (e.target === m) m.remove(); }; document.body.append(m); return m; };
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const confetti = () => { const w = document.createElement('div'); w.className = 'conf'; const cols = ['#FEDD00', '#fff', '#3a7bd5', '#22c35e']; for (let i = 0; i < 36; i++) { const c = document.createElement('i'); c.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 4]};animation-delay:${Math.random()}s`; w.append(c); } document.body.append(w); setTimeout(() => w.remove(), 4500); };
  function speak(text) {
    if (!X.voice || !('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?']/gu, '')); u.rate = .9; u.pitch = 1.35;
      u.onstart = () => { speaking = true; if (page === 'learn') renderPet(); }; u.onend = u.onerror = () => { speaking = false; if (page === 'learn') renderPet(); }; speechSynthesis.speak(u); } catch (e) {}
  }
  const season = () => { const m = new Date().getMonth(); return m === 11 ? ['🎄', 'Holiday Season'] : m <= 1 ? ['🎉', 'Carnaval Season'] : m <= 4 ? ['🌧️', 'Rainy Season'] : m <= 7 ? ['🪁', 'Kite Season'] : ['🌸', 'Spring Season']; };
  const tripState = () => { const t = X.trip; return !t ? 'idle' : Date.now() < t.end ? 'away' : 'home'; };

  // Rexy talks the lessons, and finishing a lesson speeds up an expedition
  const oRound = window.round; window.round = function () { oRound.apply(this, arguments); const q = document.querySelector('#chCard .q'); if (q) speak(q.textContent); };
  const oWin = window.win; window.win = function () { if (X.trip) { X.trip.end -= 30000; sv(); } oWin.apply(this, arguments); speak('Great job, Friend! Rexy is so proud!'); };

  // ---------- bottom navigation + voice chip ----------
  const NAV = [['learn', '📚', 'Learn'], ['room', '🏠', 'Room'], ['trips', '⛵', 'Trips'], ['family', '💌', 'Family'], ['grad', '🎓', 'Diploma']];
  const nav = document.createElement('div'); nav.className = 'mnav'; document.body.append(nav);
  const pg = document.createElement('div'); pg.id = 'pg'; document.body.append(pg);
  const chips = document.querySelector('.chips');
  const vchip = document.createElement('button'); vchip.className = 'chip glass'; vchip.style.cssText = 'border:0;cursor:pointer;font-family:inherit'; chips.prepend(vchip);
  const paintV = () => { vchip.textContent = X.voice ? '🔊 Rexy talks' : '🔇 Quiet'; }; paintV();
  vchip.onclick = () => { X.voice = !X.voice; if (!X.voice) speechSynthesis.cancel(); sv(); paintV(); };
  document.getElementById('roomlink').onclick = (e) => { e.preventDefault(); go('room'); };
  function go(p) { page = p; pg.classList.toggle('on', p !== 'learn'); document.getElementById('scroll').style.visibility = p === 'learn' ? '' : 'hidden'; drawNav(); drawPage(); if (p === 'learn') renderPet(); }
  function drawNav() { const newMail = !X.mail.dad || !X.mail.gran, home = tripState() === 'home';
    nav.innerHTML = NAV.map(([k, e, n]) => `<button class="${page === k ? 'on' : ''}" data-p="${k}"><span>${e}</span>${n}${(k === 'family' && newMail) || (k === 'trips' && home) ? '<i></i>' : ''}</button>`).join('');
    nav.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => go(b.dataset.p)); }

  // ---------- pages ----------
  function drawPage() {
    if (page === 'learn') return; let h = '';
    if (page === 'room') {
      h = `<div class="hdr"><b>🏠 ${NAME}'s Room</b><span class="chip glass">⭐ ${coins()}</span></div>
        <div class="room"><div class="shelf" style="left:6%;width:42%;top:33%"></div><div class="shelf" style="left:58%;width:36%;top:30%"></div>
        ${FURN.map((f) => `<div class="it ${X.owned.includes(f.e) ? '' : 'gh'}" style="left:${f.at[0]}%;top:${f.at[1]}%">${f.e}</div>`).join('')}
        <div class="rex" id="rex">${STAGES[stageOf()].e === '🥚' || STAGES[stageOf()].e === '🐣' ? STAGES[stageOf()].e : STAGES[stageOf()].e}<span class="hatx" style="top:-22px;font-size:46px">${X.hat}</span></div></div>
        <div class="xp"><h4><b>🛋️ Furniture</b><span>tap to buy</span></h4><div class="grid4">${FURN.map((f) => { const own = X.owned.includes(f.e); return `<button class="itm ${own ? 'on' : coins() < f.p ? 'no' : ''}" data-f="${f.e}"><span>${f.e}</span><small>${own ? 'Placed' : '⭐ ' + f.p}</small></button>`; }).join('')}</div></div>
        <div class="xp"><h4><b>👕 Outfits</b><span>tap to wear</span></h4><div class="grid3">${HATS.map((x) => { const own = X.owned.includes(x.e); return `<button class="itm ${X.hat === x.e ? 'on' : !own && coins() < x.p ? 'no' : ''}" data-hat="${x.e}"><span>${x.e}</span><small>${X.hat === x.e ? 'Wearing' : own ? 'Wear' : '⭐ ' + x.p}</small></button>`; }).join('')}</div></div>`;
    } else if (page === 'trips') {
      const t = X.trip, st = tripState(), pick = t ? ISLES[t.i] : null;
      const bx = st === 'away' ? pick.x + 6 : st === 'home' ? pick.x + 6 : 6, by = st === 'idle' ? 70 : pick.y + 12;
      h = `<div class="hdr"><b>⛵ Expeditions</b><span class="chip glass">${X.souv.length} 🎁</span></div>
        <div class="routeMap"><svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 72 C 30 20, 60 10, 82 58" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="2 2" opacity=".8"/></svg>
        <div class="isle" style="left:4%;top:60%;cursor:default">🏠</div>
        ${ISLES.map((i, k) => `<button class="isle ${t && t.i === k ? 'pick' : ''}" style="left:${i.x}%;top:${i.y}%" data-go="${k}">${i.e}<em>${i.n}</em></button>`).join('')}
        <div class="boat" style="left:${bx}%;top:${by}%">⛵🦕</div></div>
        <div class="xp">${st === 'idle' ? `<h4><b>Where to, Captain?</b></h4><p class="sub">Tap an island to send ${NAME} exploring. He keeps going while you are away, and finishing a lesson speeds him up!</p>`
          : st === 'away' ? `<h4><b>${NAME} is exploring ${pick.n}!</b></h4><p class="sub">Back in <b id="tleft">${mmss(t.end - Date.now())}</b>. He'll bring a surprise. (Demo trips are 1 minute.)</p><div class="bar2"><i id="tbar" style="width:${Math.min(100, ((Date.now() - (t.end - TRIP_MS)) / TRIP_MS) * 100)}%"></i></div>`
          : `<h4><b>${NAME} is home!</b></h4><p class="sub">He has a surprise from ${pick.n}.</p><div style="font-size:60px;text-align:center">🎁</div><button class="xbtn y" data-claim>Open the surprise!</button>`}
          <div style="margin-top:12px;font-size:32px;letter-spacing:6px">${X.souv.join('') || '<span style="font-size:12px;color:#8a8f8d;letter-spacing:0;font-weight:700">Souvenirs will show up here.</span>'}</div></div>`;
    } else if (page === 'family') {
      h = `<div class="hdr"><b>💌 Family</b></div>
        <div class="xp"><h4><b>Rexy has mail!</b></h4>
          <div class="mail"><b>From Dad:</b> "Rexy told me you counted to 10 today! So proud. Find 3 red things for Rexy!"${X.mail.dad ? '<div class="tr">✓ Found them! +5 ⭐</div>' : '<div style="display:flex;gap:8px"><button class="xbtn" data-hear="Rexy told me you counted to 10 today! So proud of you. Find three red things for Rexy!">🎤 Hear it</button><button class="xbtn y" data-mail="dad">I found them! +5 ⭐</button></div>'}</div>
          <div class="mail"><b>From Grandma:</b> "A party hat for Rexy! Beijos!" 🎁${X.mail.gran ? '<div class="tr">✓ In the closet</div>' : '<button class="xbtn y" data-mail="gran">Open gift</button>'}</div></div>
        <div class="xp"><h4><b>🦕 Dino playdates</b><span>no chat, no strangers</span></h4><div class="vis"><span>🦕</span><span>🦖</span><span>🐢</span><span style="background:var(--gold);font-weight:900;font-size:13px">+3</span></div><p class="sub">Visit a cousin's or friend's dino. They play together while you watch.</p></div>
        <button class="xbtn b" data-grown>🔒 Grown-up view</button>`;
    } else if (page === 'grad') {
      const n = Object.keys(done).length, se = season();
      h = `<div class="hdr"><b>🎓 Kinder Ready</b><span class="chip glass">${n} / ${N}</span></div>
        <div class="dip"><div style="font-size:12px;letter-spacing:.3em;font-weight:900;color:var(--accent)">DINO ACADEMY</div><div style="font-size:60px">🏅</div><h3>Kinder Ready!</h3><p style="font-weight:600;margin:0">${n === N ? 'This certifies that' : 'Preview: this will certify that'}</p><h3 style="color:var(--blue)">Friend &amp; ${NAME} ${X.hat}</h3><p style="font-weight:600;margin:0">finished all ${N} adventures.</p><div style="font-size:30px;margin-top:10px">${STAGES[stageOf()].e}🎓</div></div>
        <div class="xp"><div class="bar2"><i style="width:${(n / N) * 100}%"></i></div><p class="sub" style="margin:0">${n === N ? 'You did it! Print your diploma.' : `${N - n} adventures to go until graduation.`}</p>
        <button class="xbtn y" data-dip>${n === N ? '🖨️ Print my diploma' : '👀 See it in print'}</button></div>
        <div class="xp"><h4><b>Live events</b><span>follow the real calendar</span></h4><div class="ev"><div>${se[0]}<small>${se[1].toUpperCase()}</small></div><div>🌙<small>BEDTIME SKY</small></div><div>🏆<small>SEASON 2</small></div></div></div>`;
    }
    pg.innerHTML = `<div class="pgin">${h}</div>`; pg.scrollTop = 0; wire();
  }
  function wire() {
    const q = (s, f) => pg.querySelectorAll(s).forEach(f);
    q('[data-hat]', (b) => b.onclick = () => { const e = b.dataset.hat, x = HATS.find((y) => y.e === e);
      if (X.hat === e) X.hat = ''; else if (X.owned.includes(e)) X.hat = e; else if (coins() >= x.p) { X.spent += x.p; X.owned.push(e); X.hat = e; toast('🎉 New look!'); speak('Ooh, I love it!'); } else return toast('⭐ Not enough stars yet. Do a lesson!');
      sv(); drawPage(); });
    q('[data-f]', (b) => b.onclick = () => { const e = b.dataset.f, f = FURN.find((y) => y.e === e); if (X.owned.includes(e)) return; if (coins() < f.p) return toast('⭐ Not enough stars yet. Do a lesson!'); X.spent += f.p; X.owned.push(e); sv(); toast('🛋️ Placed in the room!'); speak('Thank you! I love my room!'); drawPage(); });
    q('#rex', (b) => b.onclick = () => { b.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(1.2)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 400 }); speak('Roar! I live here!'); });
    q('[data-go]', (b) => b.onclick = () => { if (X.trip) return toast(tripState() === 'home' ? '🎁 Open the surprise first!' : '⛵ Rexy is already out exploring!'); X.trip = { i: +b.dataset.go, end: Date.now() + TRIP_MS }; sv(); speak('Adventure time! Bye bye!'); drawNav(); drawPage(); });
    q('[data-claim]', (b) => b.onclick = () => { const i = ISLES[X.trip.i]; X.souv.push(i.s); X.spent -= 2; X.trip = null; sv(); confetti(); toast(`🎁 ${NAME} brought ${i.s} and 2 ⭐!`); speak('Look what I found!'); drawNav(); drawPage(); });
    q('[data-hear]', (b) => b.onclick = () => { const was = X.voice; X.voice = true; speak(b.dataset.hear); X.voice = was; });
    q('[data-mail]', (b) => b.onclick = () => { if (b.dataset.mail === 'dad') X.spent -= 5; else { X.owned.push('🎉'); } X.mail[b.dataset.mail] = 1; sv(); confetti(); toast('💌 Thank you!'); drawNav(); drawPage(); });
    q('[data-grown]', (b) => b.onclick = () => { if (+prompt('Grown-ups only. What is 7 + 8?') !== 15) return; const nd = Object.keys(done).length;
      modal(`<h3 style="margin:0 0 4px;font-size:26px;letter-spacing:-.04em">Grown-up view 🔒</h3><p class="sub">Everything stays on this device.</p><div class="row2"><span>🔥 Streak</span><em>${careRaw.streak} days</em></div><div class="row2"><span>⏱️ Time played (est.)</span><em>${nd * 3} min</em></div>
        ${LESSONS.map((l, i) => `<div class="row2"><span>${l.g} ${l.t}</span><em class="${done[i] ? '' : 'w'}">${done[i] ? 'Mastered' : 'Not yet'}</em></div>`).join('')}<button class="xbtn b" onclick="this.closest('.xmod').remove()">Close</button>`); });
    q('[data-dip]', (b) => b.onclick = () => { modal(`<div class="dip"><div style="font-size:12px;letter-spacing:.3em;font-weight:900;color:var(--accent)">DINO ACADEMY</div><div style="font-size:60px">🏅</div><h3>Kinder Ready!</h3><p style="font-weight:600;margin:0">This certifies that</p><h3 style="color:var(--blue)">Friend &amp; ${NAME} ${X.hat}</h3><p style="font-weight:600;margin:0">finished all ${N} adventures${Object.keys(done).length === N ? '' : ' (preview)'}.</p><div style="font-size:30px;margin-top:10px">🦖🎓</div></div>
      <div class="noprint"><button class="xbtn y" onclick="window.print()">🖨️ Print</button><button class="xbtn b" onclick="this.closest('.xmod').remove()">Close</button></div>`); });
  }

  // ---------- Learn page: Rexy on the device ----------
  window.extras = function () {
    const sp = document.getElementById('sprite'), lcd = document.querySelector('.lcd'), dev = document.getElementById('dev');
    if (sp && X.hat) { const h = document.createElement('span'); h.className = 'hatx'; h.textContent = X.hat; sp.append(h); }
    if (lcd && speaking) lcd.insertAdjacentHTML('beforeend', '<div class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>');
    if (sp) sp.onclick = () => { sp.classList.remove('hop'); void sp.offsetWidth; sp.classList.add('hop'); const m = mood(); toast(m.t); speak(`Hi Friend! ${m.t}`); };
    if (dev) { const t = dev.querySelector('.brandline'); if (t) t.textContent = '★ REXY · DINO PAL ★'; }
    drawNav();
  };
  setInterval(() => { const e = document.getElementById('tleft'); if (page === 'trips' && X.trip) { const r = X.trip.end - Date.now(); if (r <= 0) { drawNav(); drawPage(); } else { e.textContent = mmss(r); const b = document.getElementById('tbar'); if (b) b.style.width = Math.min(100, ((Date.now() - (X.trip.end - TRIP_MS)) / TRIP_MS) * 100) + '%'; } } else if (X.trip && r0()) drawNav(); }, 1000);
  const r0 = () => X.trip && Date.now() >= X.trip.end;
  renderPet();
  if (location.hash === '#room') go('room');
})();

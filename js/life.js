// life.js: makes the cast feel alive. Mouth movement synced to the voice clips,
// idle fidgets, cheer confetti, and a little sparkle on every tap.
import { getAudioContext } from './audio.js';

const root = document.documentElement;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let analyser = null, routed = null, buf = null, raf = 0, talker = null, synthFlap = false;

function speakerChar() {
  const list = [...document.querySelectorAll('.char')].filter((c) => c.getBoundingClientRect().width > 40 && c.dataset.state !== 'sleeping');
  return list.find((c) => c.closest('.guide-holder')) || list.find((c) => c.closest('.splash-dino, .me')) || list[0] || null;
}

function loop(t) {
  let amp = 0;
  if (analyser) {
    analyser.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
    amp = Math.min(1, Math.sqrt(sum / buf.length) * 5);
  } else if (synthFlap) {
    amp = 0.35 + 0.35 * Math.sin(t / 70) * Math.sin(t / 190);
  }
  root.style.setProperty('--amp', amp.toFixed(3));
  raf = requestAnimationFrame(loop);
}

/** Called when a clip (or the device voice, player = null) starts speaking. */
export function talkStart(player) {
  talker?.classList.remove('talking');
  talker = speakerChar();
  talker?.classList.add('talking');
  analyser = null; synthFlap = !player;
  const ctx = getAudioContext();
  if (player && ctx) {
    try {
      if (!routed || routed.el !== player) {
        const src = ctx.createMediaElementSource(player);
        const an = ctx.createAnalyser(); an.fftSize = 512;
        src.connect(an); an.connect(ctx.destination);
        routed = { el: player, an };
      }
      analyser = routed.an; buf = new Uint8Array(analyser.fftSize);
    } catch { synthFlap = true; }
  } else if (player) synthFlap = true;
  if (!raf) raf = requestAnimationFrame(loop);
}

export function talkStop() {
  cancelAnimationFrame(raf); raf = 0;
  root.style.setProperty('--amp', '0');
  talker?.classList.remove('talking'); talker = null;
}

// ---- juice ----
const COLORS = ['#ff5f8e', '#ffd84d', '#58c9b9', '#7fb0fa', '#ff9a3c', '#a98bdd', '#6cc56b'];
function layer() {
  let l = document.getElementById('fx');
  if (!l) { l = document.createElement('div'); l.id = 'fx'; l.setAttribute('aria-hidden', 'true'); document.body.append(l); }
  return l;
}
function spawn(cls, x, y, style, life) {
  const d = document.createElement('i');
  d.className = cls;
  d.style.cssText = `left:${x}px;top:${y}px;${style}`;
  layer().append(d);
  setTimeout(() => d.remove(), life);
}

export function sparkle(x, y, n = 7) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random();
    const r = 30 + Math.random() * 40;
    spawn('fx-spark', x, y, `--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;background:${COLORS[i % COLORS.length]}`, 650);
  }
  spawn('fx-ring', x, y, '', 500);
}

export function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 46) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const dx = (Math.random() - 0.5) * innerWidth * 0.9;
    const up = -(120 + Math.random() * 260);
    const shape = i % 3 === 0 ? 'border-radius:50%' : i % 3 === 1 ? 'width:8px;height:16px' : 'clip-path:polygon(50% 0,100% 100%,0 100%)';
    spawn('fx-confetti', x, y, `--dx:${dx}px;--up:${up}px;--rot:${(Math.random() * 1080 - 540) | 0}deg;background:${COLORS[i % COLORS.length]};${shape};animation-delay:${Math.random() * 120}ms`, 1900);
  }
}

let lastConfetti = 0;
function watchCheers() {
  new MutationObserver((muts) => {
    for (const m of muts) {
      const c = m.target;
      if (m.attributeName === 'data-state' && c.classList?.contains('char') && c.dataset.state === 'happy' && Date.now() - lastConfetti > 1500) {
        const r = c.getBoundingClientRect();
        if (r.width > 40) { lastConfetti = Date.now(); confetti(r.left + r.width / 2, r.top + r.height / 3); }
      }
    }
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-state'] });
}

const FIDGETS = ['fid-look', 'fid-hop', 'fid-tilt', 'fid-wiggle', 'fid-blink2'];
function fidget() {
  if (!calm() && !document.hidden) {
    const list = [...document.querySelectorAll('.char[data-state="idle"]:not(.talking), .char[data-state="happy"]:not(.talking)')].filter((c) => c.getBoundingClientRect().width > 30);
    const c = list[(Math.random() * list.length) | 0];
    if (c) {
      const f = FIDGETS[(Math.random() * FIDGETS.length) | 0];
      c.classList.add(f);
      setTimeout(() => c.classList.remove(f), 1300);
    }
  }
  setTimeout(fidget, 2200 + Math.random() * 3200);
}

export function initLife() {
  root.style.setProperty('--amp', '0');
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('button, .opt, [role="button"], a');
    if (!t) return;
    t.classList.remove('squish'); void t.offsetWidth; t.classList.add('squish');
    sparkle(e.clientX, e.clientY);
    const ch = t.querySelector('.char') || e.target.closest('.char');
    if (ch && !ch.classList.contains('talking')) { ch.classList.add('fid-hop'); setTimeout(() => ch.classList.remove('fid-hop'), 900); }
  }, { passive: true });
  watchCheers();
  setTimeout(fidget, 2500);
}

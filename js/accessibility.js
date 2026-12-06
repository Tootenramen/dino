// accessibility.js: touch guards, tap debouncing and motion preferences.
const pointers = new Map();     // pointerId -> time it went down
let lastAnswerTap = -1e9;
let debounce = true;            // tests can switch this off
export function setDebounce(on) { debounce = !!on; }

const inChildArea = (target) => !!(target && target.closest && target.closest('#app'));

export function initAccessibility() {
  window.addEventListener('pointerdown', (e) => pointers.set(e.pointerId, performance.now()), true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => pointers.delete(e.pointerId), true);
  window.addEventListener('blur', () => pointers.clear());
  // No long-press menus, pinch zoom or double-tap zoom in the child area.
  document.addEventListener('contextmenu', (e) => { if (inChildArea(e.target)) e.preventDefault(); });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => { if (inChildArea(e.target)) e.preventDefault(); });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && inChildArea(e.target)) e.preventDefault(); }, { passive: false });
}

/** True when another finger or a resting palm is still on the screen. */
export function palmDown() {
  const now = performance.now();
  for (const [id, t] of pointers) if (now - t > 6000) pointers.delete(id);   // forget stuck pointers
  return pointers.size > 0;
}

/**
 * Attach a tap handler that works for touch, mouse and keyboard.
 * answer: true uses a shared 400ms debounce so an excited double tap never skips ahead.
 */
export function onTap(node, fn, { answer = false, gap } = {}) {
  let last = -1e9;
  node.addEventListener('click', (e) => {
    if (palmDown()) return;
    const now = performance.now();
    const need = gap ?? (answer ? 400 : 250);
    if (debounce && now - (answer ? lastAnswerTap : last) < need) return;
    if (answer) lastAnswerTap = now; else last = now;
    fn(e);
  });
}

export const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

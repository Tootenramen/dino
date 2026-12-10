// DINO Toy Shelf: 3D dinosaurs built from simple shapes. No libraries, no downloads, no camera.
(function () {
  'use strict';

  // ---------- shapes (x = forward, y = up, z = side) ----------
  const V = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const put = (p, n, c) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
  const quad = (a, b, c, d, col) => [a, b, c, a, c, d].forEach((q) => put(q[0], q[1], col));

  function ball(c, r, col, tilt = 0) {
    const R = typeof r === 'number' ? [r, r, r] : r, co = Math.cos(tilt), si = Math.sin(tilt);
    const rot = (p) => [p[0] * co - p[1] * si, p[0] * si + p[1] * co, p[2]];
    const at = (i, j) => {
      const a = (i / 18) * Math.PI * 2, b = (j / 12) * Math.PI - Math.PI / 2;
      const u = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
      const p = rot([u[0] * R[0], u[1] * R[1], u[2] * R[2]]);
      return [[p[0] + c[0], p[1] + c[1], p[2] + c[2]], norm(rot([u[0] / R[0], u[1] / R[1], u[2] / R[2]]))];
    };
    for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), col);
  }

  // A smooth tapered limb through points [x, y, z, radius]. Radius 0 makes a sharp tip.
  function tube(pts, col) {
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s], b = pts[s + 1], d = norm(sub(b, a));
      const u = norm(cross(d, Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])), w = cross(d, u);
      const at = (p, i) => {
        const t = (i / 12) * Math.PI * 2;
        const n = [0, 1, 2].map((k) => u[k] * Math.cos(t) + w[k] * Math.sin(t));
        return [[0, 1, 2].map((k) => p[k] + n[k] * p[3]), n];
      };
      for (let i = 0; i < 12; i++) quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), col);
      if (a[3] > 0) ball(a, a[3], col);
    }
  }

  // ---------- body parts ----------
  const WHITE = [1, 1, 0.96], BLACK = [0.08, 0.08, 0.1], BONE = [0.96, 0.9, 0.75];
  const both = (f) => { f(1); f(-1); };
  const eyes = (x, y, z) => both((s) => { ball([x, y, z * s], 0.11, WHITE); ball([x + 0.07, y, (z + 0.05) * s], 0.06, BLACK); });
  const leg = (col, x, y, z, r) => both((s) => {
    tube([[x, y, z * s, r * 1.4], [x + 0.1, y * 0.5, z * s, r], [x, 0.12, z * s, r * 0.8]], col);
    ball([x + 0.1, 0.09, z * s], [r * 1.3, 0.09, r], col);
  });
  const teeth = (x, y, z, n) => both((s) => { for (let i = 0; i < n; i++) tube([[x + i * 0.13, y, z * s, 0.04], [x + i * 0.13, y - 0.14, z * s, 0]], WHITE); });

  // ---------- the dinosaurs ----------
  const DINOS = [
    { id: 'T. rex', say: 'Tyrannosaurus rex', icon: '🦖', col: [0.36, 0.66, 0.34], belly: [0.93, 0.85, 0.55],
      facts: ['T. rex had teeth as long as bananas.', 'T. rex walked on two big legs.', 'T. rex had tiny arms with two fingers.', 'T. rex ate meat.'],
      play: ['Make your T. rex stomp three times. One, two, three!', 'Show me the tiny arms on your toy. How many are there?', 'Hide your T. rex behind you, then roar when it comes out!'],
      build(c, b) {
        ball([0, 1.5, 0], [0.9, 0.62, 0.55], c, 0.25); ball([0.15, 1.35, 0], [0.7, 0.45, 0.5], b, 0.25);
        tube([[-0.6, 1.4, 0, 0.42], [-1.5, 1.25, 0, 0.22], [-2.3, 1.45, 0, 0]], c);
        tube([[0.55, 1.8, 0, 0.4], [1, 2.25, 0, 0.34]], c);
        ball([1.3, 2.4, 0], [0.58, 0.34, 0.34], c); ball([1.35, 2.1, 0], [0.45, 0.12, 0.26], b);
        eyes(1.3, 2.6, 0.27); teeth(1.35, 2.2, 0.2, 4); leg(c, -0.1, 1.25, 0.45, 0.2);
        both((s) => tube([[0.65, 1.45, 0.42 * s, 0.11], [0.95, 1.2, 0.5 * s, 0.08], [1.15, 1.28, 0.5 * s, 0.03]], c));
      } },
    { id: 'Triceratops', say: 'Triceratops', icon: '🦏', col: [0.35, 0.6, 0.82], belly: [0.85, 0.9, 0.95],
      facts: ['Triceratops means three horn face.', 'Triceratops ate plants.', 'It had a big bony frill behind its head.', 'It walked on four strong legs.'],
      play: ['Touch the horns on your toy and count them. One, two, three!', 'Feed your Triceratops a pretend leaf.', 'Walk your toy slowly, like it is very heavy.'],
      build(c, b) {
        ball([-0.1, 1, 0], [1.05, 0.65, 0.65], c); ball([-0.1, 0.8, 0], [0.9, 0.45, 0.58], b);
        tube([[-0.9, 1, 0, 0.35], [-1.9, 0.55, 0, 0]], c);
        ball([0.95, 1.3, 0], [0.2, 0.75, 0.8], [0.95, 0.6, 0.3], -0.3);
        ball([1.35, 1.05, 0], [0.55, 0.42, 0.42], c); ball([1.85, 0.9, 0], [0.22, 0.2, 0.18], BONE);
        eyes(1.55, 1.2, 0.34); tube([[1.75, 1.15, 0, 0.1], [2.15, 1.5, 0, 0]], BONE);
        both((s) => tube([[1.35, 1.4, 0.22 * s, 0.11], [2, 1.95, 0.35 * s, 0]], BONE));
        leg(c, 0.55, 0.8, 0.5, 0.2); leg(c, -0.7, 0.8, 0.5, 0.22);
      } },
    { id: 'Stegosaurus', say: 'Stegosaurus', icon: '🐢', col: [0.55, 0.7, 0.3], belly: [0.92, 0.86, 0.6],
      facts: ['Stegosaurus had big plates on its back.', 'Its tail had four sharp spikes.', 'Stegosaurus had a very small head.', 'Stegosaurus ate plants.'],
      play: ['Run your finger down the plates on your toy.', 'Can you count the tail spikes? One, two, three, four!', 'Make your Stegosaurus swish its tail.'],
      build(c, b) {
        ball([0, 1.15, 0], [1.15, 0.75, 0.6], c); ball([0, 0.95, 0], [1, 0.5, 0.52], b);
        tube([[0.8, 1.1, 0, 0.38], [1.55, 0.8, 0, 0.18]], c); ball([1.8, 0.78, 0], [0.35, 0.22, 0.22], c); eyes(1.9, 0.9, 0.17);
        tube([[-0.9, 1.15, 0, 0.4], [-1.8, 0.9, 0, 0.2], [-2.4, 0.95, 0, 0.05]], c);
        [[0.85, 1.85, 0.25], [0.35, 2.05, 0.38], [-0.2, 2.07, 0.42], [-0.75, 1.9, 0.36], [-1.3, 1.5, 0.24]]
          .forEach(([x, y, r]) => ball([x, y, 0], [r * 0.75, r, 0.06], [0.95, 0.5, 0.25]));
        both((s) => [-2, -2.3].forEach((x) => tube([[x, 0.93, 0.05 * s, 0.07], [x - 0.15, 1.45, 0.4 * s, 0]], BONE)));
        leg(c, 0.55, 0.75, 0.45, 0.17); leg(c, -0.65, 0.95, 0.48, 0.22);
      } },
    { id: 'Brachiosaurus', say: 'Brak ee oh sore us', icon: '🦕', col: [0.6, 0.5, 0.82], belly: [0.88, 0.83, 0.95],
      facts: ['Brachiosaurus had a very, very long neck.', 'It could eat leaves at the tops of trees.', 'It was taller than a house.', 'Its front legs were longer than its back legs.'],
      play: ['Stretch your neck up tall, just like your toy!', 'Is your toy bigger or smaller than your shoe?', 'Find something tall for your dinosaur to nibble.'],
      build(c, b) {
        ball([0, 1.35, 0], [0.95, 0.65, 0.55], c, 0.2); ball([0, 1.18, 0], [0.8, 0.45, 0.5], b, 0.2);
        tube([[0.6, 1.6, 0, 0.36], [1.15, 2.6, 0, 0.22], [1.45, 3.5, 0, 0.17]], c);
        ball([1.65, 3.6, 0], [0.36, 0.23, 0.22], c); eyes(1.7, 3.73, 0.17);
        tube([[-0.7, 1.25, 0, 0.35], [-1.6, 0.8, 0, 0.16], [-2.4, 0.5, 0, 0]], c);
        leg(c, 0.55, 1.25, 0.4, 0.18); leg(c, -0.55, 0.95, 0.42, 0.19);
      } },
    { id: 'Pteranodon', say: 'Ter an oh don', icon: '🦅', col: [0.9, 0.55, 0.3], belly: [0.98, 0.86, 0.6],
      facts: ['Pteranodon could fly.', 'It is a flying reptile, a cousin of the dinosaurs.', 'It had a long beak and no teeth.', 'It ate fish.'],
      play: ['Fly your toy around the room, then land it softly.', 'Flap your arms five times like wings!', 'Fly your toy up high, then down low.'],
      build(c, b) {
        ball([0, 1.7, 0], [0.55, 0.32, 0.3], c); ball([0.65, 2.05, 0], [0.3, 0.25, 0.22], c); eyes(0.75, 2.13, 0.18);
        tube([[0.85, 2.02, 0, 0.14], [1.85, 1.8, 0, 0]], b); tube([[0.55, 2.2, 0, 0.14], [-0.25, 2.65, 0, 0]], [0.85, 0.3, 0.25]);
        both((s) => {
          tube([[0.15, 1.8, 0.2 * s, 0.1], [0.35, 2.1, 1.2 * s, 0.07], [-0.1, 1.9, 2.5 * s, 0]], c);
          [[0.15, 1.75, 0.2, 0.35, 2.05, 1.2, -0.5, 1.7, 0.9], [0.35, 2.05, 1.2, -0.1, 1.9, 2.5, -0.5, 1.7, 0.9], [0.15, 1.75, 0.2, -0.5, 1.7, 0.9, -0.5, 1.65, 0.15]]
            .forEach((t) => [0, 3, 6].forEach((i) => put([t[i], t[i + 1], t[i + 2] * s], [0, 1, 0], b)));
          tube([[-0.25, 1.55, 0.15 * s, 0.08], [-0.55, 1.1, 0.2 * s, 0.05]], c);
        });
      } },
    { id: 'Raptor', say: 'Velociraptor', icon: '🐓', col: [0.85, 0.4, 0.35], belly: [0.97, 0.82, 0.6],
      facts: ['Velociraptor was about the size of a turkey.', 'It had feathers.', 'It had a curved claw on each foot.', 'It was a fast runner.'],
      play: ['Make your raptor run fast, then freeze!', 'Tiptoe like a sneaky raptor.', 'Find the claws on your toy.'],
      build(c, b) {
        ball([0, 1.3, 0], [0.65, 0.4, 0.35], c, 0.2); ball([0.1, 1.2, 0], [0.5, 0.3, 0.32], b, 0.2);
        tube([[-0.5, 1.3, 0, 0.25], [-1.4, 1.35, 0, 0.1], [-2.1, 1.55, 0, 0]], c);
        tube([[0.45, 1.5, 0, 0.22], [0.8, 2, 0, 0.18]], c); ball([1.05, 2.1, 0], [0.4, 0.2, 0.2], c); eyes(1.05, 2.24, 0.15); teeth(1.15, 1.98, 0.11, 3);
        [0.7, 0.85, 1].forEach((x, i) => tube([[x, 2.2, 0, 0.06], [x - 0.3, 2.45 - i * 0.03, 0, 0]], [0.3, 0.5, 0.85]));
        leg(c, -0.05, 1.1, 0.28, 0.12);
        both((s) => { tube([[0.4, 1.3, 0.3 * s, 0.09], [0.8, 1.05, 0.4 * s, 0.05], [1, 1.15, 0.4 * s, 0]], c); tube([[0.2, 0.15, 0.32 * s, 0.06], [0.4, 0.38, 0.32 * s, 0]], BONE); });
      } },
    { id: 'Ankylosaurus', say: 'An kyle oh sore us', icon: '🛡️', col: [0.68, 0.52, 0.34], belly: [0.9, 0.8, 0.6],
      facts: ['Ankylosaurus was covered in bony armor.', 'It had a club on the end of its tail.', 'It was low and wide, like a tank.', 'It ate plants.'],
      play: ['Gently tap the floor with your toy’s tail club.', 'Curl up small like you have armor on.', 'Feel the bumps on your toy’s back.'],
      build(c, b) {
        ball([0, 0.8, 0], [1.2, 0.5, 0.8], c); ball([0, 0.65, 0], [1.05, 0.35, 0.72], b);
        ball([1.35, 0.75, 0], [0.4, 0.3, 0.36], c); eyes(1.55, 0.85, 0.27);
        both((s) => { tube([[1.2, 0.95, 0.28 * s, 0.1], [0.95, 1.2, 0.42 * s, 0]], BONE); [-0.7, -0.2, 0.3, 0.75].forEach((x) => tube([[x, 0.8, 0.72 * s, 0.11], [x, 0.85, 1.05 * s, 0]], BONE)); });
        [-0.7, -0.25, 0.2, 0.65].forEach((x) => [-0.4, 0, 0.4].forEach((z) => ball([x, 1.27 - z * z * 0.45, z], 0.13, BONE)));
        tube([[-1, 0.8, 0, 0.3], [-2.1, 0.75, 0, 0.12]], c); ball([-2.3, 0.75, 0], [0.3, 0.22, 0.38], BONE);
        leg(c, 0.65, 0.55, 0.55, 0.17); leg(c, -0.7, 0.55, 0.55, 0.18);
      } },
    { id: 'Spinosaurus', say: 'Spy no sore us', icon: '🐊', col: [0.25, 0.62, 0.65], belly: [0.9, 0.88, 0.65],
      facts: ['Spinosaurus had a tall sail on its back.', 'It had a long snout like a crocodile.', 'It liked to eat fish.', 'It was even longer than T. rex.'],
      play: ['Let your toy swim across a pretend river.', 'Catch three pretend fish. One, two, three!', 'Trace the sail on your toy with your finger.'],
      build(c, b) {
        ball([0, 1.3, 0], [1, 0.5, 0.45], c); ball([0.1, 1.18, 0], [0.8, 0.36, 0.4], b);
        ball([-0.1, 1.75, 0], [0.85, 0.85, 0.07], [0.95, 0.55, 0.3]);
        tube([[-0.7, 1.3, 0, 0.35], [-1.7, 1.1, 0, 0.18], [-2.6, 1.25, 0, 0]], c);
        tube([[0.65, 1.45, 0, 0.3], [1.2, 1.9, 0, 0.23]], c); ball([1.45, 2, 0], [0.35, 0.26, 0.24], c);
        tube([[1.55, 1.95, 0, 0.17], [2.4, 1.8, 0, 0.1]], c); eyes(1.55, 2.17, 0.17); teeth(1.8, 1.83, 0.1, 4);
        leg(c, -0.2, 1.05, 0.38, 0.16);
        both((s) => tube([[0.6, 1.2, 0.35 * s, 0.11], [0.9, 0.85, 0.42 * s, 0.07], [1.15, 0.9, 0.42 * s, 0]], c));
      } },
  ];

  // ---------- speech (device voice) ----------
  const say = document.getElementById('say');
  let lastLine = say.textContent;
  function speak(text, spoken) {
    say.textContent = lastLine = text;
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spoken || text);
    u.rate = 0.9; u.pitch = 1.15;
    speechSynthesis.speak(u);
  }

  // ---------- drawing ----------
  const canvas = document.getElementById('view');
  const gl = canvas.getContext('webgl', { antialias: true });
  let count = 0, turn = -0.6, tip = 0.15, zoom = 1, hop = 0, held = 0, mid = 1.4;
  if (gl) {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
      attribute vec3 p, n, c; uniform float turn, tip, zoom, aspect, hop, mid; varying vec3 vn, vc;
      vec3 spin(vec3 v) {
        v = vec3(v.x * cos(turn) + v.z * sin(turn), v.y, v.z * cos(turn) - v.x * sin(turn));
        return vec3(v.x, v.y * cos(tip) - v.z * sin(tip), v.y * sin(tip) + v.z * cos(tip));
      }
      void main() {
        vec3 v = spin(p - vec3(0.0, mid, 0.0)); v.y += hop;
        float d = 9.0 - v.z, f = 3.0 * zoom * min(1.0, aspect);
        gl_Position = vec4(v.x * f / aspect, v.y * f, d * d / 20.0, d);
        vn = spin(n); vc = c;
      }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
      precision mediump float; varying vec3 vn, vc;
      void main() {
        vec3 n = normalize(vn); if (!gl_FrontFacing && n.z < 0.0) n = -n;
        float l = max(dot(n, normalize(vec3(0.4, 0.8, 0.6))), 0.0);
        gl_FragColor = vec4(vc * (0.55 + 0.55 * l) + 0.08 * pow(l, 8.0), 1.0);
      }`));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    ['p', 'n', 'c'].forEach((name, i) => {
      const at = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12);
    });
    gl.enable(gl.DEPTH_TEST);
    const U = {};
    ['turn', 'tip', 'zoom', 'aspect', 'hop', 'mid'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });
    const frame = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      if (!held) turn += 0.006;
      hop *= 0.93;
      const t = performance.now() / 70;
      gl.uniform1f(U.turn, turn); gl.uniform1f(U.tip, tip); gl.uniform1f(U.zoom, zoom);
      gl.uniform1f(U.aspect, w / h || 1); gl.uniform1f(U.hop, Math.abs(Math.sin(t / 2)) * hop); gl.uniform1f(U.mid, mid);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } else {
    speak('This device cannot show 3D, but we can still play!');
  }

  function show(d) {
    V.length = 0;
    d.build(d.col, d.belly);
    let top = 0;
    for (let i = 1; i < V.length; i += 9) top = Math.max(top, V[i]);
    mid = top / 2; count = V.length / 9;
    if (gl) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  }

  // ---------- touch: one finger turns, two fingers zoom ----------
  const fingers = new Map();
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const clampZoom = (z) => Math.min(1.8, Math.max(0.6, z));
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); held = fingers.size; });
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const before = fingers.size === 2 ? spread() : 0, dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (fingers.size === 2) zoom = clampZoom(zoom * (spread() / (before || 1)));
    else { turn += dx * 0.012; tip = Math.min(0.9, Math.max(-0.3, tip + dy * 0.008)); }
  });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, (e) => { fingers.delete(e.pointerId); held = fingers.size; }));
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clampZoom(zoom * (e.deltaY < 0 ? 1.08 : 0.92)); }, { passive: false });

  // ---------- shelf and buttons ----------
  const shelf = document.getElementById('shelf');
  let dino = DINOS[0], factNo = 0, playNo = 0;
  const spokenText = (t) => (dino.say === dino.id ? t : t.split(dino.id).join(dino.say));
  function pick(d, quiet) {
    dino = d; factNo = playNo = 0; zoom = 1; hop = 0.35;
    document.getElementById('name').textContent = d.id === 'Raptor' ? 'Velociraptor' : d.id;
    [...shelf.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === d.id)));
    show(d);
    if (!quiet) speak(`This is ${d.id === 'Raptor' ? 'Velociraptor' : d.id}! Do you have this one?`, `This is ${d.say}! Do you have this one?`);
  }
  DINOS.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = d.id; b.textContent = `${d.icon} ${d.id}`;
    b.addEventListener('click', () => pick(d));
    shelf.append(b);
  });
  const next = (list, n) => { const t = list[n % list.length]; speak(t, spokenText(t)); };
  document.getElementById('fact').onclick = () => next(dino.facts, factNo++);
  document.getElementById('play').onclick = () => { hop = 0.2; next(dino.play, playNo++); };
  document.getElementById('roar').onclick = () => { hop = 0.5; speak('Roooaaarrr! Now you roar!'); };
  document.getElementById('again').onclick = () => speak(lastLine, spokenText(lastLine));
  pick(DINOS[0], true);
})();

// ambient.js: YOUMMERSION edge-extension. The full video stays sharp in the middle.
// Everything around it is the video's own edges stretched outward, live, every frame:
// the top rows of sky grow up into the space above, the bottom rows of ground grow
// down into the space below (and the sides out to the sides). A light blur and a
// feathered seam make it read as one continuous picture.
(function () {
  const css = document.createElement('style');
  css.textContent = `
    .amb-c { position: absolute; inset: -2%; width: 104%; height: 104%; filter: blur(18px) saturate(1.08);
      animation: amb-breathe 16s ease-in-out infinite alternate; }
    @keyframes amb-breathe { to { transform: scale(1.03); } }
    .amb-video.tall { -webkit-mask-image: linear-gradient(to bottom, transparent, #000 9%, #000 91%, transparent); mask-image: linear-gradient(to bottom, transparent, #000 9%, #000 91%, transparent); }
    .amb-video.wide { -webkit-mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent); }
    @media (prefers-reduced-motion: reduce) { .amb-c { animation: none; } }`;
  document.head.append(css);

  window.ambient = function (video, host) {
    const c = document.createElement('canvas');
    c.className = 'amb-c';
    host.prepend(c);
    const g = c.getContext('2d');
    const S = 0.25;                     // paint at quarter resolution: cheaper and naturally soft
    const EDGE = 0.04;                  // how much of each video edge gets stretched outward

    function size() {
      c.width = Math.max(2, Math.round(host.clientWidth * S));
      c.height = Math.max(2, Math.round(host.clientHeight * S));
    }
    addEventListener('resize', size); size();

    (function paint() {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (video.readyState >= 2 && vw) {
        const W = c.width, H = c.height;
        const k = Math.min(W / vw, H / vh);
        const w = vw * k, h = vh * k, x = (W - w) / 2, y = (H - h) / 2;
        video.classList.toggle('tall', y > 1);
        video.classList.toggle('wide', x > 1);
        const ev = vh * EDGE, eh = vw * EDGE;
        g.drawImage(video, x, y, w, h);
        if (y > 0) {
          g.drawImage(video, 0, 0, vw, ev, x, 0, w, y + 1);                 // sky grows up
          g.drawImage(video, 0, vh - ev, vw, ev, x, y + h - 1, w, H - y - h + 1); // ground grows down
        }
        if (x > 0) {
          g.drawImage(video, 0, 0, eh, vh, 0, y, x + 1, h);                 // left edge grows left
          g.drawImage(video, vw - eh, 0, eh, vh, x + w - 1, y, W - x - w + 1, h); // right edge grows right
        }
      }
      requestAnimationFrame(paint);
    })();
  };
})();

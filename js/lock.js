// Lessons first, then play: playtime with the dinosaur opens once today's lessons are done.
// Done means 3 different Academy lessons today, or a finished Dino Day in the original game.
(function () {
  var NEED = 3;
  function ymd() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function count() { var d = read('dino.academy.day'); return d.d === ymd() ? (d.played || []).length : 0; }
  function classic() { try { var s = read('dino.app.v1'), x = s.profiles[s.active].session; return x.date === ymd() && !!(x.done || x.extra); } catch (e) { return false; } }
  var api = window.dinoPlay = {
    need: NEED, today: ymd, count: count,
    open: function () { return count() >= NEED || classic(); },
    msg: function () { return '🔒 Lessons first, then we play! ' + Math.min(count(), NEED) + ' of ' + NEED + ' done'; },
    // For pages that are only play (toy shelf, room): cover them until the lessons are done.
    guard: function (lessons) {
      if (api.open() || document.getElementById('dinolock')) return;
      var o = document.createElement('div'); o.id = 'dinolock';
      o.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;text-align:center;background:#012169;color:#fff;font:800 22px system-ui,sans-serif';
      o.innerHTML = '<div style="font-size:88px">🔒🦕</div><div></div><a style="background:#009739;color:#fff;text-decoration:none;padding:18px 30px;border-radius:22px;box-shadow:0 6px 0 #00692a">📚 Do my lessons</a>';
      o.children[1].textContent = api.msg().replace('🔒 ', '');
      o.querySelector('a').href = lessons;
      document.body.appendChild(o);
    }
  };
})();

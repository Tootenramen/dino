// The child's name stays on this device only. Open any page once with #name=... and it is remembered.
(function () {
  var m = location.hash.match(/name=([^&]+)/);
  if (m) { localStorage.setItem('dino.name', decodeURIComponent(m[1]).slice(0, 20)); history.replaceState(null, '', location.pathname + location.search); }
  var n = localStorage.getItem('dino.name'); if (!n) return;
  function swap(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) if (/Friend/.test(t.nodeValue) && !/SCRIPT|STYLE/.test(t.parentNode.nodeName)) t.nodeValue = t.nodeValue.replace(/Friend/g, n);
  }
  swap(document.body); document.title = document.title.replace(/Friend/g, n);
  new MutationObserver(function (l) { l.forEach(function (r) { r.addedNodes.forEach(function (a) { if (a.nodeType === 1) swap(a); else if (a.nodeType === 3 && /Friend/.test(a.nodeValue)) a.nodeValue = a.nodeValue.replace(/Friend/g, n); }); }); }).observe(document.body, { childList: true, subtree: true });
})();

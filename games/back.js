/* Add <script src="back.js"></script> to the bottom of any game file in this folder.
   Adds a Home button. Esc or the controller's B button also go back to the console. */
(function () {
  // If the console is already showing its own Home button around this game, do nothing
  if (window.top !== window) return;

  const home = '../index.html';

  const a = document.createElement('a');
  a.href = home;
  a.textContent = 'Home';
  a.style.cssText = 'position:fixed;top:12px;left:12px;z-index:9999;font:600 15px system-ui,sans-serif;color:#fff;background:#14183acc;padding:8px 16px;border-radius:999px;text-decoration:none';
  document.body.appendChild(a);

  addEventListener('keydown', e => { if (e.key === 'Escape') location.href = home; });

  (function poll() {
    const p = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (p && p.buttons[1] && p.buttons[1].pressed) { location.href = home; return; }
    requestAnimationFrame(poll);
  })();
})();

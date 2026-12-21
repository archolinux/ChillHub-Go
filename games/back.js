/* Optional. Inside the console the Home button is built in, so this does nothing there. */
(function () {
  if (window.top !== window) return;
  const home = '../index.html';
  const a = document.createElement('a');
  a.href = home; a.textContent = 'Home';
  a.style.cssText = 'position:fixed;top:12px;left:12px;z-index:9999;font:600 15px system-ui,sans-serif;color:#fff;background:#ff5fc0;padding:8px 16px;border-radius:999px;text-decoration:none';
  document.body.appendChild(a);
})();

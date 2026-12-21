/* Boot screen: power-on prompt, logo + chime, loading messages, then the home screen.
   Edit BOOT_STEPS to change the messages. */
var booting = true;
(function () {
  const el = id => document.getElementById(id);
  const boot = el('boot'), power = el('bootPower'), run = el('bootRun');
  try { if (sessionStorage.getItem('chg-booted')) { boot.hidden = true; booting = false; return; } } catch (e) {}
  let started = false, finished = false;

  const BOOT_STEPS = [
    { at: 900,  pct: 35,  msg: () => (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) ? 'Controller connected' : 'Keyboard and touch ready' },
    { at: 1700, pct: 70,  msg: () => 'Loading ' + GAMES.length + ' games' },
    { at: 2500, pct: 100, msg: () => 'Ready to chill' }
  ];

  // Logo letters drop in one by one
  const logo = el('bootLogo');
  [...'Chill Hub Go'].forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch === ' ' ? '' : ch;
    if (ch === ' ') s.className = 'sp';
    s.style.animationDelay = (i * 0.07) + 's';
    logo.appendChild(s);
  });

  // Startup chime (browsers only allow sound after a key press or tap, which is why there is a power-on screen)
  function chime() {
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = A.createOscillator(), g = A.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * .16);
        g.gain.linearRampToValueAtTime(.18, t + i * .16 + .04);
        g.gain.exponentialRampToValueAtTime(.001, t + i * .16 + 1.1);
        o.connect(g).connect(A.destination); o.start(t + i * .16); o.stop(t + i * .16 + 1.2);
      });
    } catch (e) {}
  }

  function finish() {
    if (finished) return; finished = true;
    el('bootFill').style.width = '100%';
    try { sessionStorage.setItem('chg-booted', '1'); } catch (e) {}
    boot.classList.add('gone'); booting = false;
    setTimeout(() => boot.hidden = true, 800);
  }

  function start() {
    if (started) return; started = true;
    power.hidden = true; run.hidden = false;
    chime();
    BOOT_STEPS.forEach(s => setTimeout(() => {
      if (finished) return;
      el('bootFill').style.width = s.pct + '%'; el('bootMsg').textContent = s.msg();
    }, s.at));
    setTimeout(finish, 3200);
  }

  const onInput = () => (started ? finish() : start());   // first press powers on, a later press skips
  addEventListener('keydown', onInput);
  boot.addEventListener('pointerdown', onInput);
  (function padWatch() {
    if (finished) return;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (pads.some(p => p.buttons.some(b => b.pressed))) { started ? finish() : start(); return setTimeout(padWatch, 400); }
    requestAnimationFrame(padWatch);
  })();
})();

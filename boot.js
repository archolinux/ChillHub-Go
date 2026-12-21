/* Boot screen: starts on its own. Flowing pink light, the logo drops in from the top and shines,
   a flash, then the home screen. Change TOTAL to make it longer or shorter (milliseconds). */
var booting = true;
(function () {
  const el = id => document.getElementById(id);
  const boot = el('boot'), cv = el('bootCanvas'), flash = el('bootFlash');
  try { if (sessionStorage.getItem('chg-booted')) { boot.hidden = true; booting = false; return; } } catch (e) {}
  let finished = false, raf = 0;
  const TOTAL = 4600;

  // Flowing ribbons of light and floating dust
  function waves() {
    const c = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), t0 = performance.now();
    let w = 0, h = 0;
    const size = () => { w = cv.width = Math.round(innerWidth * dpr); h = cv.height = Math.round(innerHeight * dpr); };
    size(); addEventListener('resize', size);
    const dots = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .4, v: Math.random() * .02 + .006, p: Math.random() * 6 }));
    const cols = ['255,95,192', '194,53,143', '255,155,217', '255,255,255', '255,95,192'];
    (function frame(now) {
      const t = (now - t0) / 1000, fade = Math.min(t / 1.4, 1);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#0d0a0f'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
      cols.forEach((col, k) => {
        [[46, .035], [20, .05], [5, .14]].forEach(([lw, a]) => {
          c.beginPath();
          for (let x = 0; x <= w + 20; x += 16 * dpr) {
            const n = x / w;
            const y = h * (.5 + .11 * Math.sin(n * 3.2 + t * .45 + k * .8) + .07 * Math.sin(n * 6.1 - t * .3 + k * 1.9)) + (k - 2) * h * .04;
            x ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.lineWidth = lw * dpr * (1 + k * .15);
          c.strokeStyle = 'rgba(' + col + ',' + (a * fade * (col === '255,255,255' ? .5 : 1)) + ')';
          c.stroke();
        });
      });
      dots.forEach(d => {
        const y = (((d.y - t * d.v) % 1) + 1) % 1, tw = .35 + .65 * Math.abs(Math.sin(t * .8 + d.p));
        c.fillStyle = 'rgba(255,220,240,' + (.55 * tw * fade) + ')';
        c.beginPath(); c.arc(d.x * w, y * h, d.r * dpr, 0, 6.283); c.fill();
      });
      raf = requestAnimationFrame(frame);
    })(t0);
  }

  // Startup sound: soft swell, bell notes as the logo lands, sparkle on the shine.
  // Browsers block sound until the visitor has clicked or pressed a key on the site,
  // so if sound isn't allowed yet, it is skipped instead of playing late.
  function chime() {
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)();
      A.resume && A.resume().catch(() => {});
      const t = A.currentTime;
      const tone = (f, start, dur, peak) => {
        const o = A.createOscillator(), g = A.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + start);
        g.gain.exponentialRampToValueAtTime(peak, t + start + dur * .35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
        o.connect(g).connect(A.destination); o.start(t + start); o.stop(t + start + dur + .05);
      };
      [130.81, 196, 261.63, 329.63].forEach((f, i) => tone(f, .1 + i * .1, 3.8, .07));
      [[880, 2.0], [1318.5, 2.15], [1760, 2.3]].forEach(([f, s]) => tone(f, s, 2.6, .09));
      [[2093, 2.5], [2637, 2.65], [3136, 2.8]].forEach(([f, s]) => tone(f, s, 1.6, .04));
      setTimeout(() => { if (A.state !== 'running') A.close().catch(() => {}); }, 250);
    } catch (e) {}
  }

  function finish() {
    if (finished) return; finished = true;
    try { sessionStorage.setItem('chg-booted', '1'); } catch (e) {}
    flash.classList.add('on');
    setTimeout(() => {
      boot.classList.add('gone'); booting = false; cancelAnimationFrame(raf);
      setTimeout(() => boot.hidden = true, 800);
    }, 260);
  }

  function run() {
    if (finished) return;
    boot.classList.add('run');
    chime();
    setTimeout(finish, TOTAL);
  }

  // Start right away. The logo animation waits for its font so it doesn't jump.
  waves();
  const fontReady = (document.fonts && document.fonts.load)
    ? Promise.race([document.fonts.load('1em Lobster'), new Promise(r => setTimeout(r, 1500))])
    : Promise.resolve();
  fontReady.then(run, run);

  // Any key, tap or controller button skips ahead
  addEventListener('keydown', finish);
  boot.addEventListener('pointerdown', finish);
  (function padWatch() {
    if (finished) return;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (pads.some(p => p.buttons.some(b => b.pressed))) return finish();
    requestAnimationFrame(padWatch);
  })();
})();

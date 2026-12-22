/* Login: "Who's playing?" screen. Google sign-in, checked against the Firestore
   `allowed` and `blocked` collections (document ID = lowercase email). */
var locked = true;
(function () {
  const $ = id => document.getElementById(id);
  const screen = $('login'), row = $('profiles'), msg = $('loginMsg');
  const KEY = 'chg-profiles';
  let items = [], sel = 0, busy = false, auth, db;

  const say = (t, bad) => { msg.textContent = t || ''; msg.className = bad ? 'bad' : ''; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} };
  const highlight = () => items.forEach((d, i) => d.classList.toggle('sel', i === sel));

  function add(label, glyph, fn, isAdd) {
    const d = document.createElement('div');
    d.className = 'prof' + (isAdd ? ' add' : '');
    d.setAttribute('role', 'button');
    d.innerHTML = '<div class="av"></div><div class="pname"></div>';
    d.firstChild.textContent = glyph.toUpperCase();
    d.lastChild.textContent = label;
    d.onclick = () => { sel = items.indexOf(d); highlight(); fn(); };
    d.onmouseenter = () => { sel = items.indexOf(d); highlight(); };
    row.appendChild(d); items.push(d);
  }

  function render() {
    row.innerHTML = ''; items = []; sel = 0;
    load().forEach(p => add(p.username, p.username.charAt(0) || '?', () => choose(p.email)));
    add('Add User', '+', () => choose(null), true);
    highlight();
  }

  function fail(e) {
    const known = {
      'auth/popup-closed-by-user': 'Sign-in was cancelled.',
      'auth/cancelled-popup-request': 'Sign-in was cancelled.',
      'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
      'auth/unauthorized-domain': 'This website address is not authorized in Firebase yet.',
      'auth/network-request-failed': 'No connection. Try again.',
      'permission-denied': "Couldn't check access. Check your Firestore rules."
    };
    say(known[e && e.code] || 'Something went wrong. Try again.', true);
  }

  async function admit(user) {
    const email = (user.email || '').toLowerCase();
    say('Checking access…');
    const [b, a] = await Promise.all([
      db.collection('blocked').doc(email).get(),
      db.collection('allowed').doc(email).get()
    ]);
    if (b.exists || !a.exists) {
      await auth.signOut();
      try { sessionStorage.removeItem('chg-user'); } catch (e) {}
      save(load().filter(p => p.email !== email)); render();
      say("This account doesn't have access.", true);
      return false;
    }
    const d = a.data() || {};
    const name = d.username || (user.displayName || '').split(' ')[0] || email.split('@')[0];
    save([{ email, username: name }].concat(load().filter(p => p.email !== email)));
    try { sessionStorage.setItem('chg-user', email); } catch (e) {}
    $('userName').textContent = name; $('userChip').hidden = false;
    screen.hidden = true; locked = false; say('');
    return true;
  }

  async function choose(email) {
    if (busy) return; busy = true;
    say(email ? 'Signing in…' : 'Opening Google sign-in…');
    try {
      let user = auth.currentUser;
      if (!(user && email && (user.email || '').toLowerCase() === email)) {
        const p = new firebase.auth.GoogleAuthProvider();
        p.setCustomParameters(email ? { login_hint: email } : { prompt: 'select_account' });
        user = (await auth.signInWithPopup(p)).user;
      }
      await admit(user);
    } catch (e) { fail(e); }
    busy = false;
  }

  $('signout').onclick = async () => {
    try { await auth.signOut(); } catch (e) {}
    try { sessionStorage.removeItem('chg-user'); } catch (e) {}
    if (typeof closeGame === 'function') closeGame();
    $('userChip').hidden = true; locked = true; screen.hidden = false; render(); say('');
  };

  // Keyboard
  addEventListener('keydown', e => {
    if (!locked || booting || screen.hidden) return;
    if (e.key === 'ArrowRight') { sel = Math.min(sel + 1, items.length - 1); highlight(); }
    else if (e.key === 'ArrowLeft') { sel = Math.max(sel - 1, 0); highlight(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); items[sel] && items[sel].click(); }
  });

  // Controller: D-pad or left stick to move, A to select
  const held = {};
  const edge = (k, on, fn) => { if (on && !held[k]) fn(); held[k] = on; };
  (function poll() {
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (g && locked && !booting && !screen.hidden) {
      const b = g.buttons, ax = g.axes[0] || 0;
      edge('r', (b[15] && b[15].pressed) || ax > .6, () => { sel = Math.min(sel + 1, items.length - 1); highlight(); });
      edge('l', (b[14] && b[14].pressed) || ax < -.6, () => { sel = Math.max(sel - 1, 0); highlight(); });
      edge('a', b[0] && b[0].pressed, () => items[sel] && items[sel].click());
    }
    requestAnimationFrame(poll);
  })();

  render();
  if (typeof firebase === 'undefined') { say('Could not load sign-in. Check your connection.', true); return; }
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || String(cfg.apiKey).indexOf('PASTE') !== -1) { say('Add your Firebase settings to firebase-config.js to turn on sign-in.', true); return; }
  firebase.initializeApp(cfg);
  auth = firebase.auth(); db = firebase.firestore();

  // If you're still signed in during this browser session (for example after a refresh), skip the screen
  const off = auth.onAuthStateChanged(async u => {
    off();
    let remembered = '';
    try { remembered = sessionStorage.getItem('chg-user') || ''; } catch (e) {}
    if (u && remembered && remembered === (u.email || '').toLowerCase()) {
      busy = true;
      try { await admit(u); } catch (e) { fail(e); }
      busy = false;
    }
  });
})();

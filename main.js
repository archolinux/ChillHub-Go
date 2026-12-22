const $ = id => document.getElementById(id);
let sel = 0;

GAMES.forEach((g,i)=>{
  const t = document.createElement('div');
  t.className = 'tile'; t.style.setProperty('--c', g.color); t.textContent = g.icon;
  t.onclick = () => (i===sel ? launch() : pick(i));
  $('track').appendChild(t);
});

function pick(i){
  sel = (i + GAMES.length) % GAMES.length;
  const g = GAMES[sel], tiles = [...$('track').children];
  tiles.forEach((t,k)=>t.classList.toggle('on',k===sel));
  const t = tiles[sel], center = t.offsetLeft + t.offsetWidth/2;
  $('track').style.transform = `translateX(${innerWidth/2 - center}px)`;
  $('name').textContent = g.title; $('desc').textContent = g.desc;
  document.documentElement.style.setProperty('--hue', g.color);
}

function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2200); }

function openGame(url){
  const f = $('frame');
  f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };
  f.src = url;
  $('play').hidden = false;
}
function closeGame(){
  const f = $('frame');
  f.onload = null; f.src = 'about:blank';
  $('play').hidden = true;
}
$('home').onclick = closeGame;

function launch(){
  if (locked) return;
  const g = GAMES[sel];
  if (g.type==='file') openGame(g.url);
  else if (g.type==='link'){
    if (g.url.includes('YOUR-')) return toast('Add your Chill Hub link in games.js');
    window.open(g.url,'_blank','noopener');
  } else toast('This slot is waiting for your game');
}

addEventListener('keydown', e=>{
  if (booting || locked || !$('play').hidden) return;
  if (e.key==='ArrowRight') pick(sel+1);
  else if (e.key==='ArrowLeft') pick(sel-1);
  else if (e.key==='Enter' || e.key===' ') launch();
});

/* Gamepad: D-pad / left stick to move, A to play, Select (Back) to leave a game */
const held = {};
function press(k,down,fn){ if(down&&!held[k]) fn(); held[k]=down; }
(function poll(){
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  const gp = pads[0] || pads.find(Boolean);
  if (gp && !booting && !locked){
    const b = gp.buttons, ax = gp.axes[0]||0;
    if ($('play').hidden){
      press('r', b[15]?.pressed || ax>.6, ()=>pick(sel+1));
      press('l', b[14]?.pressed || ax<-.6, ()=>pick(sel-1));
      press('a', b[0]?.pressed, ()=>launch());
    } else {
      press('s', b[8]?.pressed, closeGame);
    }
  }
  requestAnimationFrame(poll);
})();

function tick(){ $('clock').textContent = new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}); }
tick(); setInterval(tick, 20000);
addEventListener('resize', ()=>pick(sel));
document.fonts && document.fonts.ready.then(()=>pick(sel));
pick(0);

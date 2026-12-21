const $ = id => document.getElementById(id);
let sel = 0, inGame = null;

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

function launch(){
  const g = GAMES[sel];
  if (g.type==='link'){
    if (g.url.includes('YOUR-')) return toast('Add your Chill Hub link in the GAMES list');
    window.open(g.url,'_blank','noopener');
  } else if (g.type==='page'){
    $('play').classList.add('open'); $('bar').textContent = g.title;
    $('stageGame').innerHTML = '<iframe title="'+g.title+'" src="'+g.url+'"></iframe>'; inGame = ()=>{};
  } else if (g.type==='game'){
    $('play').classList.add('open'); $('bar').textContent = g.title + ' · Esc or B to exit';
    $('stageGame').innerHTML = ''; inGame = g.start($('stageGame'), exitGame) || (()=>{});
  } else toast('This slot is waiting for your game');
}
$('back').onclick = () => exitGame();
function exitGame(){ if(inGame){inGame();} inGame=null; $('play').classList.remove('open'); $('stageGame').innerHTML=''; }

addEventListener('keydown', e=>{
  if (booting) return;
  if (e.key==='Escape') return exitGame();
  if (inGame) return;
  if (e.key==='ArrowRight') pick(sel+1);
  else if (e.key==='ArrowLeft') pick(sel-1);
  else if (e.key==='Enter' || e.key===' ') launch();
});

/* Gamepad: D-pad / left stick to move, A to play, B to go back */
const held = {};
function press(k,down,fn){ if(down&&!held[k]) fn(); held[k]=down; }
(function poll(){
  const gp = (navigator.getGamepads?navigator.getGamepads():[])[0] ||
             [...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean);
  if (gp){
    const b = gp.buttons, ax = gp.axes[0]||0;
    if (booting) { requestAnimationFrame(poll); return; }
    press('r', b[15]?.pressed || ax>.6, ()=>!inGame && pick(sel+1));
    press('l', b[14]?.pressed || ax<-.6, ()=>!inGame && pick(sel-1));
    press('a', b[0]?.pressed, ()=>!inGame && launch());
    press('b', b[1]?.pressed, exitGame);
  }
  requestAnimationFrame(poll);
})();


function tick(){ $('clock').textContent = new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}); }
tick(); setInterval(tick, 20000);
addEventListener('resize', ()=>pick(sel));
document.fonts && document.fonts.ready.then(()=>pick(sel));
pick(0);


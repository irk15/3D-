// Live radio: real stations streaming right now (pop hits and movie soundtracks).
// Silent until asked. Stations come from the free Radio Browser directory
// (radio-browser.info); if it can't be reached, a short built-in list is used.
const MIRRORS = ['de1', 'nl1', 'at1', 'fi1', 'de2'].map(h => `https://${h}.api.radio-browser.info`);
const SEARCHES = [
  {tag: 'soundtrack'},
  {tag: 'top 40', countrycode: 'US'},
  {tag: 'top 40', countrycode: 'CA'},
  {tag: 'hits', language: 'english'},
  {tag: 'movies'}
];
// Last-resort stations if the directory is down.
const FALLBACK = [
  {name: 'Radio Paradise', url: 'https://stream.radioparadise.com/aac-128'},
  {name: 'SomaFM · Underground 80s', url: 'https://ice1.somafm.com/u80s-128-mp3'},
  {name: 'SomaFM · PopTron', url: 'https://ice1.somafm.com/poptron-128-mp3'},
  {name: 'SomaFM · Indie Pop Rocks', url: 'https://ice1.somafm.com/indiepop-128-mp3'}
];
const PLAYABLE = /^(mp3|aac|aac\+|ogg|opus)$/i;
const TIMEOUT = 9000; // a station that hasn't started by then is skipped

const buttons = [...document.querySelectorAll('.music')];
const audio = new Audio();
audio.preload = 'none';
let stations = null, loading = null, index = -1, on = false, live = false, guard = null, fails = 0, fadeTimer = null;
// a few milliseconds of silence, played inside the click so phones allow the stream to start later
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

// a small "next station" button beside every radio button
const skips = buttons.map(b => {
  const n = document.createElement('button');
  n.type = 'button';
  n.className = 'radio-next ' + [...b.classList].filter(c => c !== 'music').join(' ');
  n.setAttribute('aria-label', 'Next radio station');
  n.title = 'Next station';
  n.hidden = true;
  n.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M2 2.5v11l8-5.5zM11.5 2.5h2.2v11h-2.2z" fill="currentColor"/></svg>';
  n.addEventListener('click', () => next());
  b.after(n);
  return n;
});

function toast(text) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast.hide);
  toast.hide = setTimeout(() => t.classList.remove('show'), 2600);
}

const shorten = s => s.replace(/\s+/g, ' ').trim().slice(0, 60);
const current = () => stations && stations[index];

function paint(state) {
  const name = current() ? current().name : '';
  const label = !on ? 'Radio' : state === 'tuning' ? 'Tuning…' : name || 'Radio';
  buttons.forEach(b => {
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', on ? `Turn radio off${name ? ' (playing ' + name + ')' : ''}` : 'Turn radio on');
    b.title = on ? (name ? `${name}, click to stop` : 'Radio off') : 'Live radio';
    b.classList.toggle('tuning', on && state === 'tuning');
    const s = b.querySelector('span'); if (s) s.textContent = label;
  });
  skips.forEach(n => n.hidden = !on);
}

async function fetchJSON(path) {
  for (const base of MIRRORS.sort(() => Math.random() - .5)) {
    try {
      const r = await fetch(base + path, {signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined});
      if (r.ok) return await r.json();
    } catch {}
  }
  throw new Error('directory unreachable');
}

function loadStations() {
  if (loading) return loading;
  loading = (async () => {
    const lists = await Promise.all(SEARCHES.map(q => {
      const p = new URLSearchParams({...q, is_https: 'true', hidebroken: 'true', order: 'clickcount', reverse: 'true', limit: '25'});
      return fetchJSON('/json/stations/search?' + p).catch(() => []);
    }));
    const seen = new Set(), out = [];
    // interleave the lists so soundtracks and hits alternate
    for (let i = 0; i < 25; i++) for (const list of lists) {
      const s = list[i];
      if (!s) continue;
      const url = s.url_resolved || s.url, key = s.name.toLowerCase().trim();
      if (!url || !url.startsWith('https://') || s.hls === 1 || !PLAYABLE.test(s.codec || '') || seen.has(key)) continue;
      if (s.bitrate && s.bitrate < 64) continue;
      seen.add(key);
      out.push({name: shorten(s.name), url});
    }
    stations = out.length ? out : FALLBACK.slice();
  })();
  return loading;
}

function fadeTo(target, ms, done) {
  clearInterval(fadeTimer);
  const from = audio.volume, start = performance.now();
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / ms);
    audio.volume = from + (target - from) * k;
    if (k === 1) { clearInterval(fadeTimer); done && done(); }
  }, 30);
}

function tune(i) {
  if (!on || !stations.length) return;
  index = (i + stations.length) % stations.length;
  clearTimeout(guard);
  paint('tuning');
  audio.volume = 0;
  live = true;
  audio.src = current().url;
  audio.play().catch(e => {
    if (e && e.name === 'NotAllowedError') { stop(); toast('Tap the radio button again to listen'); }
  }); // other errors are handled by the listeners below
  guard = setTimeout(skipBroken, TIMEOUT);
}

function skipBroken() {
  if (!on) return;
  if (++fails >= Math.min(stations.length, 8)) {
    stop();
    toast('Radio is unreachable right now, try again later');
    return;
  }
  tune(index + 1);
}

function next() { if (on && stations) { fails = 0; tune(index + 1); } }

audio.addEventListener('playing', () => {
  if (!on || !live) return;
  clearTimeout(guard);
  fails = 0;
  paint('playing');
  fadeTo(1, 900);
  toast(`Now playing · ${current().name}`);
});
audio.addEventListener('error', () => { if (on && live) { clearTimeout(guard); skipBroken(); } });
audio.addEventListener('stalled', () => { if (on && live) { clearTimeout(guard); guard = setTimeout(skipBroken, TIMEOUT); } });

async function start() {
  on = true; fails = 0;
  paint('tuning');
  // play() must start inside the click, so unlock audio before the network wait
  live = false;
  audio.src = SILENCE;
  audio.play().catch(() => {});
  await loadStations();
  if (!on) return;
  tune(index < 0 ? Math.floor(Math.random() * Math.min(stations.length, 6)) : index);
}

function stop() {
  on = false; live = false;
  clearTimeout(guard);
  paint();
  fadeTo(0, 400, () => { if (!on) { audio.pause(); audio.removeAttribute('src'); audio.load(); } });
}

buttons.forEach(b => b.addEventListener('click', () => on ? stop() : start()));
// start fetching the station list on first hover so the first click is quick
buttons.forEach(b => b.addEventListener('pointerenter', () => loadStations(), {once: true}));
window.radioNext = next;
paint();

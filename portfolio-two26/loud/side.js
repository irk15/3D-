// The side panel above his head: a halo around him, and one figure that rolls to
// suit whichever section is on screen.
import {projects} from './projects.js?v=81';

export function createSide(host, slot) {
  const facts = {
    start: ['8', 'years of design,', 'and code'],
    about: ['50+', 'clients worked', 'with since 2024'],
    skills: ['4', 'disciplines,', 'one person'],
    work: [String(projects.length), 'projects you', 'can open'],
    words: ['4', 'people who', 'vouch for me'],
    contact: ['1', 'message is', 'all it takes']
  };

  const halo = document.createElement('span');
  halo.className = 'aura';
  halo.setAttribute('aria-hidden', 'true');
  halo.innerHTML = `<i class="sun"></i>
    <svg class="words-ring" viewBox="0 0 200 200"><path id="halo-path" d="M100 12a88 88 0 1 1 -.01 0" fill="none"/>
      <text><textPath href="#halo-path" textLength="550" lengthAdjust="spacing">DESIGN • CODE • MOTION • 3D • AUTOMATION •</textPath></text></svg>
    <svg class="dial" viewBox="0 0 200 200"><circle cx="100" cy="100" r="76" pathLength="180"/></svg>
    <span class="orb"><b></b></span><span class="orb far"><b></b></span>`;
  host.prepend(halo);

  const stat = document.createElement('p');
  stat.className = 'stat';
  stat.innerHTML = '<span class="num" aria-hidden="true"></span><span class="cap-lines" aria-hidden="true"><span></span><span></span></span><span class="sr"></span>';
  slot.append(stat);
  const num = stat.querySelector('.num'), lines = stat.querySelectorAll('.cap-lines span'), spoken = stat.querySelector('.sr');
  const strip = '<span class="reel-d"><span>' + [...'0123456789'].map(d => `<b>${d}</b>`).join('') + '</span></span>';

  function roll([value, a, b]) {
    const digits = [...value.replace('+', '')];
    while (num.querySelectorAll('.reel-d').length < digits.length) num.insertAdjacentHTML('afterbegin', strip);
    const reels = [...num.querySelectorAll('.reel-d')];
    reels.slice(0, reels.length - digits.length).forEach(r => r.remove());
    num.querySelector('em')?.remove();
    if (value.endsWith('+')) num.insertAdjacentHTML('beforeend', '<em>+</em>');
    // wait a frame so that new reels roll from zero
    requestAnimationFrame(() => [...num.querySelectorAll('.reel-d>span')].forEach((s, i) => s.style.translate = `0 ${-digits[i]}em`));
    lines[0].textContent = a; lines[1].textContent = b;
    spoken.textContent = `${value} ${a} ${b}`;
    for (const el of [stat, halo]) { el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); }
  }

  // the halo leans a little after the pointer
  addEventListener('pointermove', e => {
    if (!host.classList.contains('travel')) return;
    halo.style.setProperty('--lx', ((e.clientX / innerWidth - .5) * 14).toFixed(1) + 'px');
    halo.style.setProperty('--ly', ((e.clientY / innerHeight - .5) * 10).toFixed(1) + 'px');
  }, {passive: true});

  let section = '';
  return {
    update(name) {
      if (name !== section) { section = name; roll(facts[name] || facts.start); }
    }
  };
}

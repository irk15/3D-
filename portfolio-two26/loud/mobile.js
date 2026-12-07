// The phone experience: the playable words first, a thumb-reach tab bar, and long lists folded up.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const narrow = matchMedia('(max-width:1000px)');

// one figure, two homes
const me = $('.pixel');
// phones: he shows up in About, after the first scroll. Desktop: a free layer that rises into the side panel (hero.js).
const place = () => { me.classList.toggle('travel', !narrow.matches); if (narrow.matches) { me.removeAttribute('style'); $('.me-home').append(me); } else document.body.append(me); };
narrow.addEventListener('change', place); place();

// tab bar
const icons = {
  hello: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  skills: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  work: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  journey: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1-4 4-6 7-6s6 2 7 6"/>',
  contact: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>'
};
const tabs = document.createElement('div');
tabs.className = 'tabs';
tabs.setAttribute('role', 'navigation');
tabs.setAttribute('aria-label', 'Sections');
tabs.innerHTML = [['hello', 'Home'], ['journey', 'About'], ['skills', 'Skills'], ['work', 'Work'], ['contact', 'Contact']]
  .map(([id, t]) => `<a href="#${id}" data-to="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg>${t}</a>`).join('');
document.body.append(tabs);
const mark = () => {
  let here = 'hello';
  for (const id of ['about', 'skills', 'work', 'contact']) if (document.getElementById(id).getBoundingClientRect().top < innerHeight * .5) here = id === 'about' ? 'journey' : id;
  $$('a', tabs).forEach(a => a.dataset.to === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
};
addEventListener('scroll', mark, {passive: true}); mark();

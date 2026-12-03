/* Carusi — gallery lightbox */
(() => {
  const G = window.GALLERY || [];
  const lb = document.querySelector('.lightbox'), img = lb.querySelector('img');
  let cur = 0;
  const show = i => { cur = (i + G.length) % G.length; img.src = G[cur]; img.alt = `Salon work, photo ${cur + 1} of ${G.length}`; };
  document.querySelectorAll('.gi').forEach(b => b.addEventListener('click', () => { show(+b.dataset.i); lb.showModal(); }));
  lb.querySelector('.lb-close').onclick = () => lb.close();
  lb.querySelector('.lb-prev').onclick = () => show(cur - 1);
  lb.querySelector('.lb-next').onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let x0 = 0;
  lb.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
})();

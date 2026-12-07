// Mobile-only hero (concept B): role word reel + the morphing 3D particle stage.
const narrow = matchMedia('(max-width:1000px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V = '?v=81';

if (narrow.matches) {
  const reel = document.querySelector('.reel-in');
  if (reel && !calm) {
    const n = reel.children.length;
    let i = 0;
    setInterval(() => { i = (i + 1) % n; reel.style.translate = `0 ${-i}em`; }, 2200);
  }

  const root = document.querySelector('.bstage'), canvas = root?.querySelector('canvas'), label = root?.querySelector('.bst-label');
  if (root && canvas) {
    const near = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      near.disconnect();
      Promise.all([import(`./vendor/three.js${V}`), import(`./hero-shapes.js${V}`), import(`./hero-stage.js${V}`)])
        .then(([T, shapes, stage]) => {
          const N = matchMedia('(max-width:1000px)').matches ? 9000 : 12000;
          const sets = shapes.build(N);
          return stage.createStage(T, sets, canvas, {calm, onShow: i => { if (label) label.textContent = shapes.labels[i]; }})
            .then(s => { root.classList.add('live'); s.show(0); s.cycle(); });
        })
        .catch(err => { console.warn('hero stage unavailable', err); root.classList.add('flat'); });
    }, {rootMargin: '50% 0px'});
    near.observe(root);
  }
}

(() => {
  const B = 'https://images.squarespace-cdn.com/content/v1/663e2b4ff955b05ff117e027/';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav + mobile call bar */
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.callbar');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    bar.classList.toggle('show', y > innerHeight * 0.7);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* drawer */
  const btn = document.querySelector('.menu-btn');
  const drawer = document.getElementById('drawer');
  const setDrawer = open => {
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setDrawer(btn.getAttribute('aria-expanded') !== 'true'));
  drawer.addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) setDrawer(false); });

  /* open-now status, in salon (Toronto) time */
  const hours = { 2: [9.5, 18], 3: [9.5, 18], 4: [9.5, 19], 5: [9.5, 18], 6: [9, 17] };
  const fmt = h => {
    const hr = Math.floor(h), m = Math.round((h - hr) * 60);
    const ap = hr >= 12 ? 'pm' : 'am';
    return `${((hr + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`;
  };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function status() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const now = +get('hour') + +get('minute') / 60;
    const today = hours[day];
    let text, open = false;
    if (today && now >= today[0] && now < today[1]) {
      open = true;
      text = `Open now, until ${fmt(today[1])}`;
    } else {
      let d = day, first = true;
      for (let i = 0; i < 8; i++) {
        const h = hours[d];
        if (h && (!first || now < h[0])) {
          text = `Closed now. Opens ${first ? 'today' : (i === 1 ? 'tomorrow' : names[d])} at ${fmt(h[0])}`;
          break;
        }
        first = false; d = (d + 1) % 7;
      }
    }
    document.querySelectorAll('[data-open-status]').forEach(el => {
      el.textContent = text; el.classList.toggle('is-open', open);
    });
    document.querySelectorAll('.hours tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === day));
  }
  status(); setInterval(status, 60000);

  /* hero arch crossfade */
  const arch = [...document.querySelectorAll('.arch img')];
  if (!reduce && arch.length > 1) {
    let i = 0;
    setInterval(() => {
      arch[i].classList.remove('is-on');
      i = (i + 1) % arch.length;
      arch[i].classList.add('is-on');
    }, 4800);
  }

  /* services: image follows cursor */
  const float = document.querySelector('.svc-float');
  const fimg = float.querySelector('img');
  if (matchMedia('(hover: hover) and (min-width: 821px)').matches) {
    let x = 0, y = 0, cx = 0, cy = 0, raf;
    const loop = () => {
      cx += (x - cx) * 0.14; cy += (y - cy) * 0.14;
      float.style.transform = `translate(${cx - 130}px, ${cy - 173}px) scale(${float.classList.contains('show') ? 1 : .85})`;
      raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll('.svc').forEach(li => {
      li.addEventListener('mouseenter', e => {
        fimg.src = li.dataset.img;
        if (!raf) { cx = x = e.clientX; cy = y = e.clientY; loop(); }
        float.classList.add('show');
      });
      li.addEventListener('mouseleave', () => float.classList.remove('show'));
      li.addEventListener('mousemove', e => { x = e.clientX + 150; y = e.clientY; });
    });
  }

  /* gallery */
  const G = [
    'b927145e-6368-46d2-bd2a-f30ea4928acb/Snapinsta.app_354096427_1203938441007391_1356875795259522640_n_1080.jpg',
    'd194bef5-4362-4162-8173-2202caf2ffcd/IMG_0520.jpg',
    'f7bb7a42-aca3-47c9-ba26-c4ed52eabd7e/Snapinsta.app_462879021_18426187411079802_730439468505863349_n_1080.jpg',
    'fca3acf2-9361-4670-a23c-c26c1b080b88/IMG_0522.jpg',
    'b5e94ea2-4d10-440b-a742-881110ab870d/Snapinsta.app_469047548_18434765416079802_8891563939150727606_n_1080.jpg',
    'cf7b785a-153a-48db-8c6b-58889af5bc09/IMG_0524.jpg',
    '999dcc56-2ed7-4bd5-99b2-30b22d12216e/Snapinsta.app_463993559_18427050202079802_2918859680779361035_n_1080.jpg',
    'aa185ffb-d529-460f-b5e3-3ed65ac0be1d/IMG_0517.jpg',
    '58638cc0-5369-43df-8738-42a40f18da01/Snapinsta.app_369884595_343650638245021_5240197523473131001_n_1080.jpg',
    'fec2e0dc-3c09-4583-957b-0386bcd6db1c/Screenshot+2025-01-24+at+11.13.14%E2%80%AFAM.jpg',
    '54b02f8a-bf5f-46d4-a424-5874cf2d2c69/Snapinsta.app_461713019_18423312694079802_5388779610610995974_n_1080.jpg',
    '96968ae3-05c2-4ca1-a32f-7535ebb8717f/Screenshot+2025-01-24+at+11.11.24%E2%80%AFAM.jpg',
    '1fa3cdc6-9c74-46ee-bcb0-a6225eda2af0/Snapinsta.app_344853370_766047851572182_7778056226285560148_n_1080.jpg',
    '0c378358-b767-4dee-9b70-9f5041140d06/IMG_0540.jpg',
    '6d898ab4-078c-4c08-9f00-a4f672c2787a/Screenshot+2025-01-24+at+11.11.51%E2%80%AFAM.jpg',
    '3eae9da7-5e83-4097-a474-449f3e5e04c3/IMG_0457+2.jpg',
    '93b9ea9d-f8e6-4f65-816c-d93b7daae6da/IMG_0521.jpg',
    '2df4fdad-75d8-40d6-afc7-0dae68c64fe5/IMG_0458.jpg',
    'f9a59b06-db85-4f95-bb78-eef65fa26608/Snapinsta.app_464272062_18427058629079802_1438720076747083235_n_1080.jpg',
    'bad6fc52-8aed-4fd8-89ff-adeb0e16211f/Snapinsta.app_469032349_18434600437079802_6422075502298167501_n_1080.jpg',
    'f300e663-8009-4ae7-996c-c1f472cc09f6/Snapinsta.app_466859558_18431296318079802_5297756285845532747_n_1080.jpg',
    '14b051dd-ae90-4f67-b947-d4bf018f4cbf/IMG_0460.JPG'
  ];
  const wall = document.querySelector('[data-gallery]');
  G.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Open photo ${i + 1} of ${G.length}`);
    const im = new Image();
    im.loading = 'lazy'; im.decoding = 'async'; im.alt = '';
    im.src = B + p + '?format=500w';
    im.onerror = () => b.remove();
    b.append(im);
    b.addEventListener('click', () => openLb(i));
    wall.append(b);
  });

  const lb = document.querySelector('.lightbox');
  const lbImg = lb.querySelector('img');
  let cur = 0;
  const show = i => { cur = (i + G.length) % G.length; lbImg.src = B + G[cur] + '?format=1500w'; lbImg.alt = `Salon work, photo ${cur + 1} of ${G.length}`; };
  function openLb(i) { show(i); lb.showModal(); }
  lb.querySelector('.lb-close').onclick = () => lb.close();
  lb.querySelector('.lb-prev').onclick = () => show(cur - 1);
  lb.querySelector('.lb-next').onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let tx = 0;
  lb.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
})();

/* Carusi — appointment request panel (every page).
   No booking backend exists, so the request is composed as an email to the salon. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const book = $('#book'); if (!book) return;
  const form = $('.book-form', book), done = $('.book-done', book), err = $('.book-err', book), panel = $('.book-panel', book);
  const KEY = 'carusi-request';
  const EMAIL = 'Carusihair@hotmail.com';
  let lastFocus = null;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ name: form.name.value, phone: form.phone.value })); } catch (e) {} };
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); if (d.name && !form.name.value) form.name.value = d.name; if (d.phone && !form.phone.value) form.phone.value = d.phone; } catch (e) {} };

  function open(preset = {}) {
    lastFocus = document.activeElement;
    form.hidden = false; done.hidden = true; err.textContent = '';
    if (preset.service) {
      $$('input[name="svc"]', form).forEach(c => c.checked = false);
      preset.service.split(',').forEach(v => { const c = form.querySelector(`input[name="svc"][value="${v}"]`); if (c) c.checked = true; });
    }
    if (preset.stylist) { const r = form.querySelector(`input[name="sty"][value="${preset.stylist}"]`); if (r) r.checked = true; }
    if (preset.note) form.note.value = preset.note;
    const ev = form.querySelector('input[value="jewellery-event"]').checked;
    form.note.placeholder = ev ? 'Date, location and roughly how many guests' : 'For example, a photo you love, your last colour, or a date you need to be ready by';
    load();
    book.hidden = false;
    requestAnimationFrame(() => book.classList.add('open'));
    document.documentElement.style.overflow = 'hidden';
    setTimeout(() => (form.querySelector('input:checked') ? form.name : form.querySelector('input')).focus({ preventScroll: true }), 350);
  }
  function close() {
    book.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => { book.hidden = true; }, 450);
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  window.CarusiBook = { open };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-book]');
    if (t) {
      e.preventDefault();
      const m = document.getElementById('menu');
      if (m && !m.hidden) $('.nav-menu').click();
      open({ service: t.dataset.service, stylist: t.dataset.stylist, note: t.dataset.note });
      return;
    }
    if (e.target.closest('[data-close]') && book.contains(e.target)) close();
  });
  addEventListener('keydown', e => {
    if (book.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // keep focus inside the panel
      const f = $$('button, a[href], input, textarea', panel).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  form.addEventListener('change', e => {
    if (e.target.value === 'jewellery-event') form.note.placeholder = e.target.checked ? 'Date, location and roughly how many guests' : form.note.placeholder;
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.name.value.trim(), phone = form.phone.value.trim();
    const digits = phone.replace(/\D/g, '');
    $$('.fld', form).forEach(f => f.classList.remove('bad'));
    if (!name) { err.textContent = 'Add your name so we know who to call.'; form.name.closest('.fld').classList.add('bad'); form.name.focus(); return; }
    if (digits.length < 10) { err.textContent = 'Add a phone number with area code so we can call you back.'; form.phone.closest('.fld').classList.add('bad'); form.phone.focus(); return; }
    err.textContent = '';
    save();
    const label = v => form.querySelector(`input[name="svc"][value="${v}"]`).nextElementSibling.textContent;
    const svcs = $$('input[name="svc"]:checked', form).map(i => label(i.value));
    const sty = (form.querySelector('input[name="sty"]:checked') || {}).value || 'No preference';
    const days = $$('input[name="day"]:checked', form).map(i => i.value);
    const times = $$('input[name="time"]:checked', form).map(i => i.value);
    const what = svcs.length ? svcs.join(', ') : 'Free consultation';
    const subject = `Appointment request: ${svcs[0] || 'Consultation'}${sty !== 'No preference' ? ' with ' + sty : ''}`;
    const body = [
      `Hi Carusi team,`, ``, `I'd like to request an appointment.`, ``,
      `Service: ${what}`,
      `Stylist: ${sty}`,
      `Days that suit me: ${days.length ? days.join(', ') : 'Any'}`,
      `Time of day: ${times.length ? times.join(', ') : 'Any'}`,
      form.note.value.trim() ? `Notes: ${form.note.value.trim()}` : null, ``,
      `Name: ${name}`, `Phone: ${phone}`, ``,
      `Please call me to confirm. Thank you!`
    ].filter(l => l !== null).join('\n');
    const href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $('.book-mail', done).href = href;
    location.href = href;
    form.hidden = true; done.hidden = false;
    $('button', done).focus({ preventScroll: true });
  });
})();

/* Madras Marina — catering planner + message form. There is no booking backend, so both
   compose a ready-to-send WhatsApp message or email to the restaurant. */
(() => {
  const WA = '14165036111', EMAIL = 'madrasmarina2m@gmail.com';
  const send = (via, subject, lines) => {
    const body = lines.filter(l => l !== null).join('\n');
    const url = via === 'wa' ? `https://wa.me/${WA}?text=${encodeURIComponent(body)}` : `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    via === 'wa' ? window.open(url, '_blank', 'noopener') : (location.href = url);
  };
  const phoneOk = p => p.replace(/\D/g, '').length >= 10;

  const plan = document.querySelector('[data-planner]');
  if (plan) {
    const out = plan.querySelector('.pn-g'), range = plan.guests;
    const fmt = () => out.textContent = +range.value >= 300 ? '300+' : range.value;
    range.addEventListener('input', fmt); fmt();
    plan.addEventListener('submit', e => {
      e.preventDefault();
      const err = plan.querySelector('.pn-err');
      const name = plan.name.value.trim(), phone = plan.phone.value.trim();
      if (!name) { err.textContent = 'Add your name so we know who to reply to.'; plan.name.focus(); return; }
      if (!phoneOk(phone)) { err.textContent = 'Add a phone number with area code so we can call you back.'; plan.phone.focus(); return; }
      err.textContent = '';
      const ev = (plan.querySelector('input[name=ev]:checked') || {}).value || 'Event';
      const dishes = [...plan.querySelectorAll('input[name=dish]:checked')].map(i => i.value);
      const d = plan.date.value ? new Date(plan.date.value + 'T12:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'Not decided yet';
      send(e.submitter && e.submitter.dataset.via || 'wa', `Catering enquiry: ${ev}, ${out.textContent} guests`, [
        'Hi Madras Marina, I’d like to plan catering.', '',
        `Event: ${ev}`, `Guests: about ${out.textContent}`, `Date: ${d}`,
        `Dishes we’d like: ${dishes.length ? dishes.join(', ') : 'Open to suggestions'}`,
        plan.note.value.trim() ? `Notes: ${plan.note.value.trim()}` : null, '',
        `Name: ${name}`, `Phone: ${phone}`
      ]);
    });
  }

  const msg = document.querySelector('[data-msg]');
  if (msg) msg.addEventListener('submit', e => {
    e.preventDefault();
    const err = msg.querySelector('.pn-err');
    const name = msg.name.value.trim(), phone = msg.phone.value.trim(), note = msg.note.value.trim();
    if (!name) { err.textContent = 'Add your name so we know who to reply to.'; msg.name.focus(); return; }
    if (!note) { err.textContent = 'Write a short message, like “Table for 4 on Saturday at 7 pm”.'; msg.note.focus(); return; }
    err.textContent = '';
    send(e.submitter && e.submitter.dataset.via || 'wa', `Message from ${name}`, [
      'Hi Madras Marina,', '', note, '', `Name: ${name}`, phone ? `Phone: ${phone}` : null, msg.loc.value.trim() ? `Location: ${msg.loc.value.trim()}` : null
    ]);
  });
})();

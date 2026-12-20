/* Desi Chaapwala — party / catering enquiry, opens ready to send */
(() => {
  const f = document.querySelector('[data-enq]'); if (!f) return;
  const err = f.querySelector('[data-err]');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(f), name = (d.get('name') || '').trim();
    if (!name) { err.hidden = false; f.name.focus(); return; }
    err.hidden = true;
    let date = d.get('date');
    if (date) { const [y, m, dd] = date.split('-').map(Number); date = new Date(y, m - 1, dd).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); }
    const lines = [
      `Hi Desi Chaapwala team,`, ``,
      `I'd like to ask about: ${d.get('type')}`,
      d.get('guests') ? `Guests: ${d.get('guests')}` : null,
      date ? `Date: ${date}` : null,
      d.get('note') ? `Details: ${d.get('note')}` : null, ``,
      `Name: ${name}`, d.get('phone') ? `Phone: ${d.get('phone')}` : null
    ].filter(l => l !== null);
    location.href = `mailto:info@desichaapwala.ca?subject=${encodeURIComponent(d.get('type') + ' enquiry from ' + name)}&body=${encodeURIComponent(lines.join('\n'))}`;
  });
})();

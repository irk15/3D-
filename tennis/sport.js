// Which game this page plays: tennis (default) or badminton. Chosen with ?sport=badminton or the menu switch.
export const SPORT = (() => {
  try {
    const u = new URLSearchParams(location.search).get('sport');
    if (u === 'badminton' || u === 'tennis') { try { localStorage.setItem('tn-sport', u); } catch {} return u; }
    return localStorage.getItem('tn-sport') === 'badminton' ? 'badminton' : 'tennis';
  } catch { return 'tennis'; }
})();
export const BAD = SPORT === 'badminton';

/* Maple Radio — station data + shared helpers */
const S=[
 // Canada
 {n:"CBC Radio One Toronto",s:"News & talk · 99.1 FM",c:"ca",u:"https://26733.live.streamtheworld.com/CBLAFM_CBC_SC"},
 {n:"CBC Music",s:"Canadian music",c:"ca",u:"https://cbcradiolive.akamaized.net/hls/live/2041057/ES_R2ETR/master.m3u8"},
 {n:"CBC Radio One Vancouver",s:"News & talk",c:"ca",u:"https://cbcradiolive.akamaized.net/hls/live/2041050/ES_R1PVC/master.m3u8"},
 {n:"CBC Radio One Calgary",s:"News & talk",c:"ca",u:"https://cbcradiolive.akamaized.net/hls/live/2041039/ES_R1MCG/master.m3u8"},
 {n:"CBC Radio One Ottawa",s:"News & talk",c:"ca",u:"https://26183.live.streamtheworld.com/CBOFM_CBC_SC"},
 {n:"CBC Radio One Winnipeg",s:"News & talk",c:"ca",u:"https://27033.live.streamtheworld.com/CBWAM_CBC_SC"},
 {n:"680 News Toronto",s:"News · CFTR",c:"ca",u:"https://rogers-hls.leanstream.co/rogers/tor680.stream/playlist.m3u8"},
 {n:"Global News Radio 640",s:"News & talk · Toronto",c:"ca",u:"https://corus.leanstream.co/CFIQAM-MP3"},
 {n:"CKNW 730",s:"News & talk · Vancouver",c:"ca",u:"https://corus.leanstream.co/CKNWAM-MP3?type=.mp3&playertype=dplayer"},
 {n:"KISS 92.5",s:"Hit music · Toronto",c:"ca",u:"https://rogers-hls.leanstream.co/rogers/tor925.stream/playlist.m3u8"},
 {n:"CHFI 98.1",s:"Soft hits · Toronto",c:"ca",u:"https://rogers-hls.leanstream.co/rogers/tor981.stream/playlist.m3u8"},
 {n:"Indie88",s:"Indie · Toronto",c:"ca",u:"https://localradio.streamb.live/SB00348"},
 {n:"The New Classical FM",s:"Classical · 96.3 Toronto",c:"ca",u:"https://live.amperwave.net/direct/mzmedia-cfmzfmmp3-ibc2"},
 {n:"98.5 FM Montréal",s:"Talk · français",c:"ca",u:"https://14133.live.streamtheworld.com/CHMPFMAAC/HLS/playlist.m3u8"},
 {n:"ICI Première Montréal",s:"Radio-Canada · français",c:"ca",u:"https://rcavliveaudio.akamaized.net/hls/live/2006635/P-2QMTL0_MTL/master.m3u8"},
 {n:"ICI Musique Québec",s:"Radio-Canada · musique",c:"ca",u:"https://rcavliveaudio.akamaized.net/hls/live/2006650/M-7QQUE0_QUE/master.m3u8"},
 // India
 {n:"Vividh Bharati",s:"All India Radio · Mumbai",c:"in",u:"https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio011/hlspbaudio011_Auto.m3u8"},
 {n:"AIR FM Gold",s:"Classic Hindi · Delhi",c:"in",u:"https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio005/hlspbaudio00564kbps.m3u8"},
 {n:"AIR News 24x7",s:"News · All India Radio",c:"in",u:"https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio002/hlspbaudio002_Auto.m3u8"},
 {n:"Aaj Tak Radio",s:"Hindi news",c:"in",u:"https://feeds.intoday.in/aajtak/api/master.m3u8"},
 {n:"Radio Udaan",s:"Bollywood · Delhi",c:"in",u:"https://stream.radioudaan.com/listen/radio_udaan/radio.mp3"},
 {n:"Hindi Gold Radio",s:"Old is gold",c:"in",u:"https://azuracast.vibesounds.in:8010/radio.mp3"},
 {n:"Bollywood Gaane Purane",s:"Evergreen Hindi",c:"in",u:"https://stream.zeno.fm/6n6ewddtad0uv"},
 {n:"Hungama Bollywood Dil Se",s:"Bollywood hits",c:"in",u:"https://stream.zeno.fm/143d7gty24zuv"},
 {n:"Retro Bollywood",s:"Retro Hindi",c:"in",u:"https://stream.zeno.fm/v2zfmxef798uv"},
 {n:"Bollywood 2010s",s:"2010s hits",c:"in",u:"https://drive.uber.radio/uber/bollywood2010s/icecast.audio"},
 {n:"Free FM Top 100",s:"India top hits",c:"in",u:"https://stream.zeno.fm/a5h7vfret68uv"},
 {n:"Radio Mirchi Chennai",s:"98.3 · Tamil",c:"in",u:"https://listen.openstream.co/4543/audio"},
 {n:"Kalai FM",s:"Tamil",c:"in",u:"https://stream.zenolive.com/2vghnwshsqzuv.aac"},
 {n:"AIR Telugu",s:"Telugu hits",c:"in",u:"https://stream-151.zeno.fm/7kbt507d3qzuv"},
 {n:"Digital Malayali",s:"Malayalam",c:"in",u:"https://radio.digitalmalayali.in/listen/stream/radio.mp3"},
 {n:"Radio Nev",s:"Punjabi & Hindi hits",c:"in",u:"https://a7.asurahosting.com:8140/radio.mp3"},
 {n:"Bhakti Sangeet",s:"Devotional",c:"in",u:"https://stream.zeno.fm/epylmeu4zf7vv"},
 // Desi in Canada
 {n:"Red FM 88.9",s:"Desi · Brampton / Toronto",c:"desi",u:"https://ice9.securenetsystems.net/CIRVFM"},
 {n:"Red FM Vancouver",s:"Punjabi & Hindi",c:"desi",u:"https://ice24.securenetsystems.net/CKYE"},
 {n:"Radio CINA 102.3",s:"South Asian · Toronto",c:"desi",u:"https://ice9.securenetsystems.net/CINAFM3"},
];
const CATS=[{k:"ca",l:"Canada",e:"🇨🇦"},{k:"in",l:"India",e:"🇮🇳"},{k:"desi",l:"Desi in Canada",e:"🪔"}];

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const ls={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const ini=n=>n.replace(/[^A-Za-z0-9 ]/g,"").split(" ").filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"♪";
const grad=n=>`linear-gradient(135deg,hsl(${hue(n)} 78% 56%),hsl(${(hue(n)+50)%360} 80% 34%))`;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const IC={
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 radio:'<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/>',
 alarm:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 3 2 6M22 6l-3-3"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
 play:'<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
 pause:'<rect x="6" y="4" width="4.5" height="16" rx="1" fill="currentColor"/><rect x="13.5" y="4" width="4.5" height="16" rx="1" fill="currentColor"/>',
 prev:'<path d="M19 5v14L8 12z" fill="currentColor"/><path d="M5 5v14"/>',
 next:'<path d="M5 5v14l11-7z" fill="currentColor"/><path d="M19 5v14"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 dial:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.6"/><path d="m12 12 4.5-4.5M12 3v2M3 12h2M21 12h-2"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
};
const ic=(n,s=22,f=false)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

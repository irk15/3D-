/* Maple Radio — UI */
let view=ls.get("view","home"), favs=ls.get("favs",[]), results=[], cat="", q="", searching=false, ed=null, world=false;
const DAYS=[["M",1],["T",2],["W",3],["T",4],["F",5],["S",6],["S",0]];
const isFav=u=>favs.some(f=>f.u===u);
const find=u=>[...S,...favs,...results,...ls.get("recent",[])].find(s=>s.u===u);
const f12=t=>{let[h,m]=t.split(":").map(Number);const p=h<12?"AM":"PM";h=h%12||12;return{t:`${h}:${String(m).padStart(2,"0")}`,p}};
const dtxt=d=>!d.length?"Once":d.length===7?"Every day":[1,2,3,4,5].every(x=>d.includes(x))&&d.length===5?"Weekdays":[0,6].every(x=>d.includes(x))&&d.length===2?"Weekends":DAYS.filter(([,n])=>d.includes(n)).map(([l,n])=>["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][n]).join(" ");
const away=ms=>{const m=Math.max(1,Math.round(ms/6e4)),h=Math.floor(m/60);return h>=24?`${Math.floor(h/24)}d ${h%24}h`:h?`${h}h ${m%60}m`:`${m}m`};
const toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("show"),2200)};
const buzz=()=>navigator.vibrate&&navigator.vibrate(10);
const statTxt={idle:"",connecting:"Connecting…",buffering:"Buffering…",live:"Live",paused:"Paused",error:"Can't reach this station",blocked:"Tap play to start"};

/* ---------- pieces ---------- */
function row(s){
  const on=P.cur&&P.cur.u===s.u;
  return `<div class="row ${on?"on":""} ${on&&P.live?"live":""}" data-act="play" data-u="${esc(s.u)}">
   <div class="av" style="background:${grad(s.n)}">${esc(ini(s.n))}</div>
   <div class="m"><div class="nm">${esc(s.n)}</div><div class="sb">${esc(s.s||"")}</div></div>
   <div class="eq"><b></b><b></b><b></b></div>
   <button class="hb ${isFav(s.u)?"on":""}" data-act="fav" data-u="${esc(s.u)}" aria-label="Save">${ic("heart",22)}</button></div>`;
}
const card=s=>{const on=P.cur&&P.cur.u===s.u;return `<div class="card ${on?"on":""}" data-act="play" data-u="${esc(s.u)}"><div class="art" style="background:${grad(s.n)}">${esc(ini(s.n))}</div><div class="n">${esc(s.n)}</div><div class="s">${esc(s.s||"")}</div></div>`};

/* ---------- views ---------- */
function rHome(){
  const h=new Date().getHours(),g=h<5?"Still up?":h<12?"Good morning":h<17?"Good afternoon":"Good evening";
  const st=P.cur||S[0],nx=A.next(),rec=ls.get("recent",[]).filter(r=>!P.cur||r.u!==P.cur.u).slice(0,8);
  const live=P.cur&&P.on_;
  $("#v-home").innerHTML=`
   <div class="ttl">${g}</div><div class="sub">${new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</div>
   <div class="hero" data-act="hero" style="background:${grad(st.n)}"><div class="ring"></div>
     ${nx?`<span class="pill">${ic("alarm",14)} ${f12(nx.a.time).t} ${f12(nx.a.time).p} · in ${away(nx.t-Date.now())}</span>`:""}
     <div class="k">${P.cur?(live?"Now playing":"Continue listening"):"Tune in"}</div>
     <div class="t">${esc(st.n)}</div><div class="d">${esc(st.s||"")}</div>
     <button class="go" data-act="toggle" aria-label="Play">${ic(live?"pause":"play",28)}</button></div>
   ${rec.length?`<div class="eye">Recently played</div><div class="car">${rec.map(card).join("")}</div>`:""}
   ${CATS.map(c=>`<div class="eye"><span>${c.e}  ${c.l}</span></div><div class="car">${S.filter(s=>s.c===c.k).map(card).join("")}</div>`).join("")}`;
}
function rStations(){
  const v=$("#v-stations");
  v.innerHTML=`<div class="ttl">Stations</div><div class="sub">${S.length} live channels · search the world</div>
   <div class="search glass">${ic("search",20)}<input id="qi" type="search" placeholder="Search stations, cities, genres" value="${esc(q)}" enterkeyhint="search" autocomplete="off"></div>
   <div class="chips">${[["","All"],...CATS.map(c=>[c.k,c.e+" "+c.l])].map(([k,l])=>`<button class="chip ${cat===k?"on":""}" data-act="cat" data-k="${k}">${l}</button>`).join("")}</div>
   <div id="sl"></div>`;
  const i=$("#qi");i.oninput=()=>{q=i.value;rList()};i.onkeydown=e=>{if(e.key==="Enter"){i.blur();doWorld()}};
  rList();
}
function rList(){
  const el=$("#sl");if(!el)return;
  const t=q.trim().toLowerCase();
  const L=S.filter(s=>(!cat||s.c===cat)&&(!t||(s.n+" "+s.s).toLowerCase().includes(t)));
  P.queue=L;
  el.innerHTML=(L.length?L.map(row).join(""):`<div class="empty">No preset matches.</div>`)+
   (t?`<div style="padding:12px 0"><button class="btn g w" data-act="world">${ic("search",18)} Search worldwide for “${esc(q.trim())}”</button></div>`:"")+
   (world?(searching?`<div class="empty">Searching…</div>`:`<div class="eye">Worldwide results</div>${results.length?results.map(row).join(""):`<div class="empty">Nothing found, or the directory is unreachable.</div>`}`):"");
}
function rSaved(){
  P.queue=favs;
  $("#v-saved").innerHTML=`<div class="ttl">Saved</div><div class="sub">Your stations, one tap away</div>`+
   (favs.length?favs.map(row).join(""):`<div class="empty">Tap the ♥ on any station to keep it here.</div>`);
}
function rAlarm(){
  const nx=A.next(),L=A.list,c=A.cfg;
  const ok=A.armed,msg=!L.some(a=>a.on)&&!A.snoozing?"No alarm set":ok?"Armed. You can lock your screen — keep Maple Radio running in the background and the phone on charge.":"Tap anywhere in the app once to arm the alarm.";
  $("#v-alarm").innerHTML=`<div class="ttl">Wake to radio</div><div class="sub">Your station fades in at wake-up time</div>
   <div class="next glass">
     <div class="eye" style="margin:0">${nx?(nx.snooze?"Snoozed until":"Next alarm"):"Alarm"}</div>
     ${nx?`<div class="big">${f12(nx.a.time).t}<small>${f12(nx.a.time).p}</small></div><div style="font-size:15px">${esc(nx.a.st.n)} · in ${away(nx.t-Date.now())}</div>`
         :`<div class="big" style="font-size:34px;letter-spacing:-1px">All quiet</div><div class="sub" style="margin:0">Add an alarm to wake up to live radio.</div>`}
     <div class="status"><span class="dot ${ok&&nx?"ok":nx?"wait":""}"></span><span>${msg}</span></div></div>
   ${L.map(a=>`<div class="al glass ${a.on?"":"off"}" data-act="edit" data-id="${a.id}">
      <div style="flex:1;min-width:0"><div class="tm">${f12(a.time).t}<small>${f12(a.time).p}</small></div>
      <div class="dd">${dtxt(a.days)}</div><div class="st" style="color:var(--ac)">${esc(a.st.n)}</div></div>
      <div class="sw ${a.on?"on":""}" data-act="atoggle" data-id="${a.id}"></div></div>`).join("")}
   <button class="btn w" data-act="anew" style="margin:6px 0 4px">${ic("plus",20)} New alarm</button>
   <div class="eye">Settings</div>
   <div class="set glass">
     <div class="r"><div>Gentle wake-up<small>Volume fades in slowly (Android; iPhone plays at full volume)</small></div><div class="sw ${c.fade?"on":""}" data-act="cfg" data-k="fade" data-v="${!c.fade}"></div></div>
     <div class="r"><div>Snooze</div><div class="seg">${[5,9,15].map(m=>`<button class="${c.snooze===m?"on":""}" data-act="cfg" data-k="snooze" data-v="${m}">${m}m</button>`).join("")}</div></div>
     <div class="r"><div>Keep screen on<small>Most reliable if your phone stays on a charger overnight</small></div><div class="sw ${c.keepScreen?"on":""}" data-act="cfg" data-k="keepScreen" data-v="${!c.keepScreen}"></div></div>
   </div>`;
}
function rNav(){
  const T=[["home","home","Home"],["dial","dial","Tuner"],["stations","list","Stations"],["alarm","alarm","Alarm"],["saved","heart","Saved"]];
  $("#nav").innerHTML=T.map(([k,i,l])=>`<button class="${view===k?"on":""}" data-act="tab" data-k="${k}">${ic(i,23)}<span>${l}</span>${k==="alarm"&&A.list.some(a=>a.on)?'<i class="bdg"></i>':""}</button>`).join("");
}
function rMini(){
  const m=$("#mini"),s=P.cur;m.classList.toggle("show",!!s);if(!s)return;
  m.dataset.act="np";
  m.innerHTML=`<div class="av" style="background:${grad(s.n)}">${esc(ini(s.n))}</div><div class="m"><div class="nm">${esc(s.n)}</div><div class="sb ${P.live?"live":P.state==="error"?"err":""}">${P.live?"● Live":statTxt[P.state]||s.s||""}</div></div>
   <button class="pbtn" data-act="toggle" aria-label="Play/Pause">${ic(P.on_?"pause":"play",22)}</button>`;
}
function rNp(){
  const s=P.cur;if(!s)return;
  const bars=Array.from({length:26},(_,i)=>`<b style="animation-duration:${(.55+Math.abs(Math.sin(i*1.7))*.9).toFixed(2)}s;animation-delay:-${(i*.13).toFixed(2)}s"></b>`).join("");
  const sc=P.state==="live"?"live":P.state==="error"?"err":"";
  $("#np").innerHTML=`<div class="np">
   <div class="grab" id="grab"><button data-act="npx" aria-label="Close" style="width:44px;height:44px;display:grid;place-items:center">${ic("down",26)}</button><i></i><span style="width:44px"></span></div>
   <div class="art-big ${P.live?"live":""}" style="background:${grad(s.n)}">${esc(ini(s.n))}</div>
   <div><h2>${esc(s.n)}</h2><div class="sb2">${esc(s.s||"")}</div><div class="badge ${sc}"><i></i>${statTxt[P.state]||"Ready"}</div></div>
   <div class="viz ${P.live?"live":""}">${bars}</div>
   <div class="ctl">
     <button class="${isFav(s.u)?"on":""}" data-act="fav" data-u="${esc(s.u)}" aria-label="Save">${ic("heart",26)}</button>
     <button data-act="prev" aria-label="Previous">${ic("prev",30)}</button>
     <button class="main" data-act="toggle" aria-label="Play/Pause">${ic(P.on_?"pause":"play",38)}</button>
     <button data-act="next" aria-label="Next">${ic("next",30)}</button>
     <button class="${P.sleepMin?"on":""}" data-act="sleep" aria-label="Sleep timer">${ic("moon",26)}</button>
   </div>
   <div class="sub-act"><button class="btn g" data-act="wake">${ic("alarm",18)} Wake me to this</button>${P.sleepMin?`<button class="btn g" data-act="sleep">Sleep in ${P.sleepMin}m</button>`:""}</div></div>`;
}
function rRing(){
  const a=A.ringing,el=$("#ring");el.classList.toggle("show",!!a);if(!a)return;
  const d=new Date(),h=f12(`${d.getHours()}:${d.getMinutes()}`);
  el.innerHTML=`<div class="pulse" style="background:${grad(a.st.n)}">${esc(ini(a.st.n))}</div>
   <div class="tm">${h.t}</div><div class="gm">${d.getHours()<12?"Good morning":"Rise and shine"}</div>
   <div class="rn">${esc(a.st.n)}</div><div class="rs">${P.state==="live"?"● Live":statTxt[P.state]||""}</div>
   <div class="btns">${P.state==="blocked"||P.state==="error"?`<button class="btn g" data-act="retry">Tap to start playing</button>`:""}
   <button class="btn" data-act="astop">Stop</button><button class="btn g" data-act="asnooze">Snooze ${A.cfg.snooze} min</button></div>`;
}
function rEdit(){
  const a=ed;if(!a){return}
  const opts=[...S,...favs].filter((s,i,r)=>r.findIndex(x=>x.u===s.u)===i);if(!opts.find(s=>s.u===a.st.u))opts.unshift(a.st);
  $("#edit").innerHTML=`<div style="position:absolute;inset:0" data-act="edx"></div><div class="ed">
   <div class="grab"><i></i></div>
   <input type="time" id="et" value="${a.time}">
   <div class="days">${DAYS.map(([l,n])=>`<button class="${a.days.includes(n)?"on":""}" data-act="day" data-n="${n}">${l}</button>`).join("")}</div>
   <div class="fld"><span>Station</span><select id="es">${opts.map(s=>`<option value="${esc(s.u)}" ${s.u===a.st.u?"selected":""}>${esc(s.n)}</option>`).join("")}</select></div>
   <div class="fld"><span>Repeat</span><span style="color:var(--mut)">${dtxt(a.days)}</span></div>
   <div class="eb">${A.list.some(x=>x.id===a.id)?`<button class="btn g del" data-act="edel" aria-label="Delete">${ic("trash",20)}</button>`:""}<button class="btn g" data-act="edx">Cancel</button><button class="btn" data-act="esave">Save</button></div></div>`;
}

/* ---------- refresh ---------- */
function setHue(){document.documentElement.style.setProperty("--h",hue((P.cur||S[0]).n))}
function refresh(){
  setHue();rNav();rMini();rNp();rRing();
  if(view==="home")rHome();else if(view==="saved")rSaved();else if(view==="alarm")rAlarm();else if(view==="stations")rList();else if(view==="dial")D.sync();
}
function go(v){
  if(view==="dial"&&v!=="dial")D.hide();
  view=v;document.body.dataset.v=v;if(v==="dial")D.show();ls.set("view",v);$$(".view").forEach(e=>e.classList.toggle("on",e.id==="v-"+v));
  if(v==="stations")rStations();scrollTo(0,0);refresh();
}
async function doWorld(){
  const t=q.trim();if(!t)return;world=true;searching=true;results=[];rList();
  const p=new URLSearchParams({name:t,limit:40,hidebroken:true,is_https:true,order:"clickcount",reverse:true});
  if(cat==="ca"||cat==="desi")p.set("countrycode","CA");if(cat==="in")p.set("countrycode","IN");
  for(const h of["de1","at1","nl1"]){try{
    const j=await(await fetch(`https://${h}.api.radio-browser.info/json/stations/search?${p}`)).json();const seen=new Set();
    results=j.filter(x=>x.url_resolved&&!seen.has(x.url_resolved)&&seen.add(x.url_resolved)).map(x=>({n:x.name.trim(),s:[x.state,x.country,(x.tags||"").split(",")[0]].filter(Boolean).join(" · "),u:x.url_resolved}));break}catch{}}
  searching=false;rList();
}
function play(u){const s=find(u);if(!s)return;P.tune(s)}
function openEd(a){ed=a;rEdit();$("#edit").classList.add("open")}
const closeEd=()=>{$("#edit").classList.remove("open");ed=null};
const openNp=()=>{rNp();$("#np").classList.add("open")},closeNp=()=>$("#np").classList.remove("open");
const newAl=(st)=>({id:"a"+Date.now(),time:"06:30",days:[1,2,3,4,5],st:st||P.cur||S[0],on:true});

/* ---------- events ---------- */
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-act]");if(!t)return;
  const a=t.dataset.act,d=t.dataset;
  if(a==="tab"){buzz();go(d.k)}
  else if(a==="play"){buzz();play(d.u)}
  else if(a==="hero"){if(P.cur&&P.on_)openNp();else P.tune(P.cur||S[0])}
  else if(a==="toggle"){e.stopPropagation();buzz();P.cur?P.toggle():P.tune(S[0])}
  else if(a==="np")openNp();
  else if(a==="npx")closeNp();
  else if(a==="fav"){e.stopPropagation();buzz();const s=find(d.u);if(isFav(d.u))favs=favs.filter(x=>x.u!==d.u);else if(s)favs.push({n:s.n,s:s.s,u:s.u,c:s.c});ls.set("favs",favs);refresh();toast(isFav(d.u)?"Saved":"Removed")}
  else if(a==="prev"){buzz();P.step(-1)}
  else if(a==="next"){buzz();P.step(1)}
  else if(a==="sleep"){const o=[0,15,30,60],n=o[(o.indexOf(P.sleepMin)+1)%o.length];P.sleep(n);toast(n?`Sleep timer: ${n} min`:"Sleep timer off")}
  else if(a==="cat"){cat=d.k;rStations()}
  else if(a==="world")doWorld();
  else if(a==="anew")openEd(newAl());
  else if(a==="wake"){closeNp();go("alarm");openEd(newAl(P.cur))}
  else if(a==="edit")openEd(JSON.parse(JSON.stringify(A.list.find(x=>x.id===d.id))));
  else if(a==="atoggle"){e.stopPropagation();A.toggle(d.id)}
  else if(a==="day"){const n=+d.n;ed.time=$("#et").value||ed.time;ed.st=find($("#es").value)||ed.st;ed.days=ed.days.includes(n)?ed.days.filter(x=>x!==n):[...ed.days,n];rEdit()}
  else if(a==="esave"){if("Notification" in window&&Notification.permission==="default")Notification.requestPermission();ed.time=$("#et").value||ed.time;ed.st=find($("#es").value)||ed.st;ed.on=true;A.upsert(ed);closeEd();const n=A.nextOcc(ed);toast(n?`Alarm in ${away(n-Date.now())}`:"Alarm saved")}
  else if(a==="edel"){A.remove(ed.id);closeEd()}
  else if(a==="edx")closeEd();
  else if(a==="cfg"){const v=d.v==="true"?true:d.v==="false"?false:+d.v;A.setCfg(d.k,v)}
  else if(a==="astop")A.stop();
  else if(a==="asnooze")A.snooze();
  else if(a==="retry")P.tune(A.ringing.st);
});
// swipe down to close player
let ty=0;document.addEventListener("touchstart",e=>{ty=e.target.closest("#grab")?e.touches[0].clientY:0},{passive:true});
document.addEventListener("touchend",e=>{if(ty&&e.changedTouches[0].clientY-ty>70)closeNp();ty=0});

navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{if(e.data==="stop")A.stop();if(e.data==="snooze")A.snooze()});
P.on(refresh);A.on(refresh);
setInterval(()=>{if(view==="alarm"&&!document.hidden)rAlarm();if(view==="home"&&!document.hidden&&A.next())rHome()},30000);

/* ---------- init ---------- */
(function(){
  const h=location.hash.slice(1);if(["home","dial","stations","alarm","saved"].includes(h))view=h;
  go(view);
  if(h==="np"&&P.cur)openNp();
  if(h==="edit")openEd(newAl());
  /* widget deep link: ?play=<station name> -> one tap to start (iOS needs a gesture) */
  const pn=new URLSearchParams(location.search).get("play");
  const ps=pn&&S.find(x=>x.n.toLowerCase()===pn.toLowerCase());
  if(ps){
    const o=document.createElement("div");
    o.style.cssText="position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(8,10,14,.92);color:#fff;font:600 20px system-ui;text-align:center;padding:24px";
    o.innerHTML='<div style="width:120px;height:120px;border-radius:50%;background:#FF4D4F;display:flex;align-items:center;justify-content:center;font-size:48px">▶</div><div>Tap to play<br>'+esc(ps.n)+'</div>';
    o.onclick=()=>{P.tune(ps);o.remove();history.replaceState(null,"",location.pathname)};
    document.body.appendChild(o);
  }
  if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
})();

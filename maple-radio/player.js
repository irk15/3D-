/* Maple Radio — audio engine, lock-screen metadata, sleep timer */
const P=(()=>{
  const au=$("#au"); let hls=null, cur=ls.get("cur",null), state="idle", subs=[], switching=false, sleepT=null, sleepMin=0, sil=false, silURL=null, idle=null, ringH=null;
  const set=s=>{state=s;subs.forEach(f=>f())};
  const loadHls=()=>window.Hls?Promise.resolve():new Promise((r,j)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";s.onload=r;s.onerror=j;document.head.appendChild(s)});
  const kill=()=>{if(hls){hls.destroy();hls=null}};
  const artCache={};
  function art(st){ // generated cover art for the lock screen
    if(artCache[st.n])return Promise.resolve(artCache[st.n]);
    const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d"),h=hue(st.n);
    const g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,`hsl(${h} 78% 56%)`);g.addColorStop(1,`hsl(${(h+50)%360} 80% 30%)`);
    x.fillStyle=g;x.fillRect(0,0,512,512);
    x.strokeStyle="rgba(255,255,255,.16)";x.lineWidth=14;[120,190,260,330].forEach(r=>{x.beginPath();x.arc(256,256,r,0,7);x.stroke()});
    x.fillStyle="#fff";x.textAlign="center";x.font="800 190px -apple-system,Segoe UI,Roboto,sans-serif";x.fillText(ini(st.n),256,310);
    x.font="700 26px -apple-system,Segoe UI,Roboto,sans-serif";x.fillStyle="rgba(255,255,255,.8)";x.fillText("MAPLE RADIO  ·  LIVE",256,460);
    return new Promise(r=>c.toBlob(b=>r(artCache[st.n]=URL.createObjectURL(b))));
  }
  async function meta(override){
    if(!("mediaSession" in navigator))return;
    const m=navigator.mediaSession;
    if(override){m.metadata=new MediaMetadata({title:override.title,artist:override.artist,album:"Maple Radio"});m.playbackState="playing";return}
    if(!cur)return;
    const a=await art(cur);
    m.metadata=new MediaMetadata({title:cur.n,artist:ringH?"⏸ Stop alarm  ·  ⏭ Snooze":(cur.s||"Live radio"),album:"Maple Radio · Live",artwork:[{src:a,sizes:"512x512",type:"image/png"}]});
    m.playbackState=state==="live"?"playing":"paused";
  }
  function recent(st){let r=ls.get("recent",[]).filter(x=>x.u!==st.u);r.unshift({n:st.n,s:st.s,u:st.u,c:st.c});ls.set("recent",r.slice(0,10))}
  async function tune(st,o){
    au.muted=!!(o&&o.muted);sil=false;au.loop=false;cur=st;ls.set("cur",st);recent(st);switching=true;set("connecting");kill();
    try{
      if(/\.m3u8/i.test(st.u)&&!au.canPlayType("application/vnd.apple.mpegurl")){
        await loadHls();if(!Hls.isSupported())throw 0;
        hls=new Hls();hls.loadSource(st.u);hls.attachMedia(au);
        hls.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal){switching=false;set("error")}});
      }else au.src=st.u;
      await au.play();
    }catch(e){switching=false;set(e&&e.name==="NotAllowedError"?"blocked":"error")}
    meta();
  }
  const pause=()=>{au.pause();switching=false;sil=false;if(state!=="idle")set("paused");if(idle)idle()};
  const wav=()=>{if(silURL)return silURL;const n=8000,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));
    w(0,"RIFF");b.setUint32(4,36+n*2,true);w(8,"WAVEfmt ");b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,n,true);b.setUint32(28,n*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,"data");b.setUint32(40,n*2,true);
    return silURL=URL.createObjectURL(new Blob([b],{type:"audio/wav"}))};
  // Alarm keep-alive: loop silence on the SAME element, so iOS lets the radio start later without a tap
  async function silence(on){
    if(!on){if(sil){au.pause();au.loop=false;sil=false}return true}
    if(state==="live"||state==="connecting")return true;
    kill();sil=true;au.loop=true;au.src=wav();
    try{await au.play();return true}catch{sil=false;return false}
  }
  const toggle=()=>{if(!cur)return;(state==="live"||state==="connecting"||state==="buffering")?pause():tune(cur)};
  au.addEventListener("playing",()=>{if(sil)return;switching=false;set("live");meta()});
  au.addEventListener("pause",()=>{if(!switching&&state==="live"){set("paused");meta()}});
  au.addEventListener("waiting",()=>{if(state==="live")set("buffering")});
  au.addEventListener("error",()=>{if(!sil&&au.src&&!hls){switching=false;set("error")}});
  if("mediaSession" in navigator){const m=navigator.mediaSession;
    m.setActionHandler("play",toggle);m.setActionHandler("pause",()=>ringH?ringH.stop():pause());
    m.setActionHandler("previoustrack",()=>P.step(-1));m.setActionHandler("nexttrack",()=>ringH?ringH.snooze():P.step(1));}
  function sleep(min){clearTimeout(sleepT);sleepMin=min;if(min)sleepT=setTimeout(()=>{pause();sleepMin=0;subs.forEach(f=>f())},min*6e4);subs.forEach(f=>f())}
  return{
    on:f=>subs.push(f),tune,toggle,pause,meta,sleep,silence,mute:b=>{au.muted=b},get muted(){return au.muted},set idle(f){idle=f},set ring(v){ringH=v},get ring(){return ringH},
    get cur(){return cur},get state(){return state},get live(){return state==="live"},get sleepMin(){return sleepMin},
    get on_(){return state==="live"||state==="connecting"||state==="buffering"},
    vol:v=>{au.volume=Math.max(0,Math.min(1,v))},
    step(d){const l=P.queue&&P.queue.length?P.queue:S;let i=l.findIndex(s=>cur&&s.u===cur.u);tune(l[(i+d+l.length)%l.length])},
    queue:[]
  };
})();

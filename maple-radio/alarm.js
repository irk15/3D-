/* Maple Radio — radio alarm clock (works while the app runs in the background) */
const A=(()=>{
  let list=ls.get("alarms",[]), cfg=ls.get("acfg",{fade:true,fadeSecs:45,snooze:9,keepScreen:false}), fired=ls.get("fired",{}),
      snooze=ls.get("snooze",null), ringing=null, armed=false, wl=null, fadeT=null, subs=[];
  const save=()=>{ls.set("alarms",list);ls.set("acfg",cfg);ls.set("fired",fired);ls.set("snooze",snooze);lockCard();subs.forEach(f=>f())};
  const t12=d=>d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
  function lockCard(){ // lock-screen card while armed and idle
    if(!armed||ringing||P.on_)return;const n=next();
    if(n)P.meta({title:`⏰ Alarm ${t12(n.t)}`,artist:`Wakes you to ${n.a.st.n}`});
  }
  async function notify(a){ // heads-up lock-screen notification when it rings
    try{if(!("Notification" in window)||Notification.permission!=="granted")return;
      const r=await navigator.serviceWorker.ready;
      r.showNotification("⏰ "+t12(new Date()),{body:a.st.n+" is playing",tag:"maple-alarm",requireInteraction:true,renotify:true,vibrate:[300,150,300],icon:"icon-192.png",badge:"icon-192.png",actions:[{action:"stop",title:"Stop"},{action:"snooze",title:"Snooze"}]});
    }catch{}
  }
  const clearNote=async()=>{try{(await navigator.serviceWorker.ready).getNotifications({tag:"maple-alarm"}).then(l=>l.forEach(n=>n.close()))}catch{}};
  const hm=a=>{const[h,m]=a.time.split(":").map(Number);return[h,m]};
  const at=(a,d)=>{const[h,m]=hm(a);const t=new Date();t.setDate(t.getDate()+d);t.setHours(h,m,0,0);return t};
  const dayOk=(a,t)=>!a.days.length||a.days.includes(t.getDay());
  function nextOcc(a,from=Date.now()){for(let d=0;d<8;d++){const t=at(a,d);if(t>from&&dayOk(a,t))return t}return null}
  function next(){let best=null;list.filter(a=>a.on).forEach(a=>{const t=nextOcc(a);if(t&&(!best||t<best.t))best={a,t}});
    if(snooze&&(!best||snooze.t<best.t.getTime()))best={a:snooze.a,t:new Date(snooze.t),snooze:true};return best}
  async function arm(){ // needs a user gesture once per launch; keeps the page alive while the screen is locked
    if(armed||!list.some(a=>a.on)&&!snooze)return;
    armed=await P.silence(true);if(armed)P.idle=()=>{if(armed)P.silence(true)};
    keepScreen();lockCard();subs.forEach(f=>f());
  }
  async function keepScreen(){try{if(cfg.keepScreen&&"wakeLock" in navigator&&!wl){wl=await navigator.wakeLock.request("screen");wl.addEventListener("release",()=>wl=null)}}catch{}}
  function disarmIfIdle(){if(!list.some(a=>a.on)&&!snooze&&armed){armed=false;P.idle=null;P.silence(false)}}
  function ring(a){
    ringing=a;P.ring={stop,snooze:doSnooze};clearInterval(fadeT);
    P.vol(cfg.fade?0.03:1);P.tune(a.st);
    if(cfg.fade){let v=.03;fadeT=setInterval(()=>{v+=1/cfg.fadeSecs;P.vol(v);if(v>=1)clearInterval(fadeT)},1000)}
    if(navigator.vibrate)navigator.vibrate([400,200,400]);
    notify(a);
    subs.forEach(f=>f());
  }
  function stop(){P.ring=null;clearNote();clearInterval(fadeT);P.vol(1);P.pause();ringing=null;snooze=null;save();disarmIfIdle()}
  function doSnooze(){P.ring=null;clearNote();const a=ringing;clearInterval(fadeT);P.vol(1);P.pause();ringing=null;snooze={a,t:Date.now()+cfg.snooze*6e4};save();arm()}
  function tick(){
    const now=Date.now();
    if(snooze&&now>=snooze.t&&!ringing){const a=snooze.a;snooze=null;save();return ring(a)}
    if(ringing)return;
    for(const a of list){
      if(!a.on)continue;const t=at(a,0);
      if(!dayOk(a,t)||now<t||now-t>3e5)continue;
      const k=a.id+"@"+t.getTime();if(fired[k])continue;
      fired[k]=1;Object.keys(fired).slice(0,-30).forEach(x=>delete fired[x]);
      if(!a.days.length)a.on=false;
      save();ring(a);break;
    }
  }
  setInterval(tick,1000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){tick();keepScreen()}});
  document.addEventListener("pointerdown",arm,{once:true,capture:true});
  return{
    on:f=>subs.push(f),get list(){return list},get cfg(){return cfg},get ringing(){return ringing},get armed(){return armed},get snoozing(){return !!snooze},
    next,arm,stop,snooze:doSnooze,nextOcc,tick,
    upsert(a){const i=list.findIndex(x=>x.id===a.id);i<0?list.push(a):list[i]=a;list.sort((x,y)=>x.time.localeCompare(y.time));save();arm();disarmIfIdle()},
    remove(id){list=list.filter(a=>a.id!==id);save();disarmIfIdle()},
    toggle(id){const a=list.find(x=>x.id===id);a.on=!a.on;save();a.on?arm():disarmIfIdle()},
    setCfg(k,v){cfg[k]=v;save();if(k==="keepScreen"){v?keepScreen():(wl&&wl.release())}}
  };
})();

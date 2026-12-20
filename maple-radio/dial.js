/* Maple Radio — Tuner: rotary knob + sliding dial, static between stations */
const D=(()=>{
  const N=S.length,SP=84,DEG=60,short=n=>n.replace(/\b(Radio One|Radio|FM|News|The New)\b/g,"").replace(/\s+/g," ").trim().slice(0,13)||n.slice(0,13);
  let pos=0,dragging=false,settleT=null,raf=null,ctx=null,ng=null,bp=null,waiting=false,lastI=0,built=false,vel=0,lt=0,on=false;
  const el={};
  /* --- sound: synthesized radio static --- */
  function audio(){
    if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();
    const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);let l=0;
    for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.04*w)/1.04;d[i]=w*.55+l*3}
    const src=ctx.createBufferSource();src.buffer=b;src.loop=true;
    bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=2200;bp.Q.value=.5;
    ng=ctx.createGain();ng.gain.value=0;src.connect(bp);bp.connect(ng);ng.connect(ctx.destination);src.start();
  }
  const wake=()=>{audio();if(ctx&&ctx.state==="suspended")ctx.resume()};
  const stat=(v,t=.06)=>{if(ng)ng.gain.setTargetAtTime(v,ctx.currentTime,t)};
  function click(){if(!ctx||ctx.state!=="running")return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type="square";o.frequency.value=1500;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.025);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.03);if(navigator.vibrate)navigator.vibrate(6)}
  /* --- build --- */
  function build(){
    if(built)return;built=true;const r=$("#v-dial");
    let strip="";S.forEach((s,i)=>{strip+=`<div class="st" data-i="${i}" style="left:${i*SP}px"><i class="mj"></i><b>${i+1}</b><span>${esc(short(s.n))}</span></div>`;
      if(i<N-1)for(let k=1;k<5;k++)strip+=`<i class="mn" style="left:${i*SP+k*SP/5}px"></i>`});
    r.innerHTML=`<div class="tn"><div class="ttl" style="align-self:flex-start">Tuner</div><div class="sub" style="align-self:flex-start">Turn the knob. Drag the dial.</div>
     <div class="dsp"><div class="bd"><b id="dband"></b><span id="dch"></span></div><div class="nm" id="dnm"></div><div class="sb" id="dsb"></div><div class="stt" id="dst"><i></i><span></span></div>
      <div id="dwin"><div id="dstrip" style="width:${(N-1)*SP}px">${strip}</div><div id="needle"></div></div></div>
     <div class="knobwrap"><div id="knob"><div class="kc"></div></div></div>
     <div class="tbtn"><button data-d="fav" aria-label="Save"></button><button data-d="prev" aria-label="Previous">${ic("prev",26)}</button><button class="pl" data-d="pp" aria-label="Play/Pause"></button><button data-d="next" aria-label="Next">${ic("next",26)}</button><button style="visibility:hidden"></button></div>
     <div class="hint">Static between stations, just like the real thing.</div></div>`;
    ["dband","dch","dnm","dsb","dst","dstrip","knob","dwin"].forEach(k=>el[k]=$("#"+k));
    bindKnob();bindStrip();
    r.addEventListener("click",e=>{const b=e.target.closest("[data-d]");if(!b)return;wake();const a=b.dataset.d;
      if(a==="prev")glide(Math.round(pos)-1);else if(a==="next")glide(Math.round(pos)+1);
      else if(a==="pp")P.cur?P.toggle():glide(Math.round(pos));
      else if(a==="fav"&&P.cur){const u=P.cur.u;if(isFav(u))favs=favs.filter(x=>x.u!==u);else favs.push({n:P.cur.n,s:P.cur.s,u,c:P.cur.c});ls.set("favs",favs);sync();toast(isFav(u)?"Saved":"Removed")}
      const t=e.target.closest(".st");if(t&&!moved)glide(+t.dataset.i)});
  }
  /* --- input --- */
  let moved=false;
  function bindKnob(){
    const k=el.knob;let a0=0;
    const ang=e=>{const r=k.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))};
    k.addEventListener("pointerdown",e=>{wake();dragging=true;moved=false;cancel();k.setPointerCapture(e.pointerId);a0=ang(e);vel=0;lt=performance.now()});
    k.addEventListener("pointermove",e=>{if(!dragging)return;let d=ang(e)-a0;a0=ang(e);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
      const dp=d/(2*Math.PI)*(360/DEG);const now=performance.now();vel=dp/Math.max(1,now-lt)*1000*.6+vel*.4;lt=now;moved=true;setPos(pos+dp)});
    const up=()=>{if(!dragging)return;dragging=false;release()};
    k.addEventListener("pointerup",up);k.addEventListener("pointercancel",up);
  }
  function bindStrip(){
    const w=el.dwin;let x0=0;
    w.addEventListener("pointerdown",e=>{wake();dragging=true;moved=false;cancel();w.setPointerCapture(e.pointerId);x0=e.clientX;vel=0;lt=performance.now()});
    w.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-x0;x0=e.clientX;if(Math.abs(dx)>1)moved=true;const dp=-dx/SP,now=performance.now();vel=dp/Math.max(1,now-lt)*1000*.6+vel*.4;lt=now;setPos(pos+dp)});
    const up=()=>{if(!dragging)return;dragging=false;release()};
    w.addEventListener("pointerup",up);w.addEventListener("pointercancel",up);
  }
  /* --- motion --- */
  const cancel=()=>{cancelAnimationFrame(raf);raf=0;clearTimeout(settleT)};
  function setPos(p){pos=Math.max(0,Math.min(N-1,p));paint()}
  function release(){const t=Math.max(0,Math.min(N-1,Math.round(pos+vel*.22)));glide(t)}
  function glide(t){
    t=Math.max(0,Math.min(N-1,t));cancel();const from=pos,dur=Math.min(520,180+Math.abs(t-from)*120),t0=performance.now();
    (function f(now){const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);setPos(from+(t-from)*e);
      if(k<1)raf=requestAnimationFrame(f);else{raf=0;land(t)}})(t0);
  }
  function land(i){
    const s=S[i];ls.set("dpos",i);
    if(P.cur&&P.cur.u===s.u&&P.live){P.mute(false);waiting=false;stat(0,.12)}
    else{waiting=true;stat(.17,.05);P.queue=S;P.tune(s,{muted:true})}
    sync();
  }
  function paint(){
    if(!built)return;el.dstrip.style.transform=`translateX(${-pos*SP}px)`;el.knob.style.transform=`rotate(${pos*DEG}deg)`;
    const i=Math.round(pos),dist=Math.abs(pos-i);
    if(i!==lastI){lastI=i;click()}
    if(dragging||raf){ // between stations: static; on a station: quiet. Cut the old station as soon as you leave it.
      stat(.05+Math.min(1,dist*2.4)*.42,.03);
      if(bp&&ctx)bp.frequency.setTargetAtTime(900+((pos*2300)%3400),ctx.currentTime,.04);
      if(P.cur&&dist>.2&&!P.muted)P.mute(true);
    }
    const s=S[i],near=dist<.3;
    el.dnm.textContent=near?s.n:"Tuning…";el.dnm.classList.toggle("dim",!near);
    el.dsb.textContent=near?(s.s||""):"";
    el.dband.innerHTML=`<b>${(CATS.find(c=>c.k===s.c)||{}).e||""} ${(CATS.find(c=>c.k===s.c)||{l:""}).l}</b>`;
    el.dch.textContent=`CH ${String(i+1).padStart(2,"0")} / ${N}`;
    $$(".st",el.dstrip).forEach(n=>n.classList.toggle("cx",+n.dataset.i===i&&near));
  }
  function sync(){
    if(!built||!on)return;
    if(waiting&&P.state==="live"){P.mute(false);waiting=false;stat(0,.14)}
    if(waiting&&P.state==="error"){waiting=false;stat(.1,.2)}
    const cur=P.cur,here=S[Math.round(pos)],atCur=cur&&here&&cur.u===here.u;
    let c="",t="Ready";
    if(waiting||(atCur&&(P.state==="connecting"||P.state==="buffering"))){c="tune";t="Tuning"}
    else if(atCur&&P.live){c="live";t="Live"}
    else if(atCur&&P.state==="error"){c="err";t="No signal";}
    else if(atCur&&P.state==="blocked"){t="Tap play"}
    el.dst.className="stt "+c;el.dst.lastElementChild.textContent=t;
    const pb=$('[data-d=pp]',$("#v-dial"));if(pb)pb.innerHTML=ic(P.on_?"pause":"play",30);
    const fb=$('[data-d=fav]',$("#v-dial"));if(fb){fb.className=cur&&isFav(cur.u)?"on":"";fb.innerHTML=ic("heart",24)}
    if(!dragging&&!raf)paint();
  }
  function show(){
    build();on=true;const i=P.cur?S.findIndex(s=>s.u===P.cur.u):-1;
    pos=i>=0?i:Math.min(N-1,ls.get("dpos",0));lastI=Math.round(pos);paint();sync();
  }
  function hide(){on=false;cancel();dragging=false;waiting=false;stat(0,.1);if(P.muted)P.mute(false);if(ctx&&ctx.state==="running")setTimeout(()=>{if(!on)ctx.suspend()},600)}
  return{show,hide,sync};
})();

/* Guide: coached psychology conversations, spoken personal meditation, vision movie, 21-day journey, insights.
   Everything runs on the phone. Nothing typed here is sent anywhere. */
(()=>{
const css=el('style');css.textContent=`
.layer{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:linear-gradient(rgba(10,8,28,.86),rgba(10,8,28,.95));max-width:520px;margin:auto;padding:calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 14px)}
.layer.on{display:flex;animation:in .5s}
.bar2{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:none}.bar2 .pill{padding:8px 14px;font-size:13px}
.log{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding:18px 0;-webkit-user-select:text}
.msg{max-width:86%;padding:13px 16px;border-radius:20px;animation:in .45s;white-space:pre-line}
.msg.g{align-self:flex-start;background:rgba(255,255,255,.1);font:300 18px/1.45 var(--serif);border-bottom-left-radius:6px}
.msg.u{align-self:flex-end;background:var(--ink);color:#1b1230;border-bottom-right-radius:6px}
.answer{flex:none;display:grid;gap:10px}
.help{border:1px solid #ff9d8a;border-radius:20px;padding:16px}.help a{color:var(--ink)}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tiles button{text-align:left;min-height:112px}
.tiles b{display:block;font:400 18px/1.25 var(--serif)}.tiles span{display:block;font-size:12px;color:var(--soft);margin-top:5px}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;margin:12px 0}
.days i{aspect-ratio:1;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font:600 11px var(--sans);color:var(--soft)}
.days i.on{background:radial-gradient(circle at 35% 30%,#fff,var(--a) 50%,var(--b));color:#241633;border:0}.days i.next{border:2px solid var(--a);color:var(--ink)}
#mov{padding:0;background:#000;max-width:none}#mov img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.8s}
#mov img.on{opacity:1;animation:ken 9s linear forwards}@keyframes ken{from{transform:scale(1.02)}to{transform:scale(1.16)}}
#mov p{position:absolute;left:22px;right:22px;bottom:14%;text-align:center;font:300 italic 27px/1.4 var(--serif);text-shadow:0 2px 18px #000,0 0 4px #000}
#mov button{position:absolute;right:16px;top:calc(env(safe-area-inset-top) + 14px);background:rgba(0,0,0,.45)}
#say{justify-content:space-between;text-align:center;align-items:center}#say .bar2{width:100%}
#sorb{width:170px;height:170px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0,var(--a) 32%,var(--b) 100%);box-shadow:0 0 80px var(--a);animation:br 10s ease-in-out infinite}
#stext{font:300 25px/1.45 var(--serif);min-height:8em;display:flex;align-items:center}
.thumbs{display:flex;gap:8px;overflow-x:auto;margin-bottom:12px}.thumbs img{width:64px;height:64px;border-radius:14px;object-fit:cover;flex:none}
#con{width:100%;height:190px;display:block}`;
document.head.append(css);

const layer=id=>{const d=el('div','layer');d.id=id;d.setAttribute('role','dialog');document.body.append(d);return d};
const talk=layer('talk'),say=layer('say'),mov=layer('mov');
const view=el('section','view');view.id='v-guide';document.querySelector('main').append(view);
const full=on=>document.body.classList.toggle('full',on);
const pill=(t,fn,solid)=>{const b=el('button','pill'+(solid?' solid':''),t);b.onclick=fn;return b};
const logs=()=>store.get('log',[]);
const last=type=>logs().find(x=>x.type===type);
const keep=(type,data)=>{const a=logs();a.unshift({type,d:day(),data});store.set('log',a.slice(0,400))};

/* voice */
let voiceOn=store.get('voice',false),token=0;
const synth=window.speechSynthesis;
function speak(text,then,rate=.86){
  const mine=++token;let done=false,timer;
  const end=()=>{if(done||mine!==token)return;done=true;clearTimeout(timer);then&&then()};
  if(!synth){timer=setTimeout(end,text.length*75);return}
  synth.cancel();
  const u=new SpeechSynthesisUtterance(text);u.rate=rate;u.pitch=.98;u.lang='en-US';
  const vs=synth.getVoices(),v=['Samantha','Ava','Allison','Karen','Google US English'].map(n=>vs.find(x=>x.name.startsWith(n))).find(Boolean);if(v)u.voice=v;
  u.onend=u.onerror=end;timer=setTimeout(end,4000+text.length*110);synth.speak(u);
}
const hush=()=>{token++;synth&&synth.cancel()};

/* safety */
const RISK=/suicid|kill(ing)? (my ?self)|end(ing)? (my life|it all)|want(ed)? to die|wanna die|self[- ]?harm|hurt(ing)? my ?self|better off without me|no reason to live|don'?t want to (live|be here|wake up)/i;
function helpCard(){
  const c=el('div','help');c.append(el('p','','I’m really glad you told me. This is more than an app should hold on its own, and you deserve a real person right now.'));
  const p=el('p');p.style.marginTop='10px';p.innerHTML='In Canada or the US, <a href="tel:988">call 9-8-8</a> or <a href="sms:988">text 9-8-8</a>, any time. Elsewhere, call your local emergency number. If you can, tell someone near you now and stay with them.';
  c.append(p);return c;
}

/* conversations */
const FLOWS={
 woop:{title:'Wish into plan',sub:'Mental contrasting, about 3 minutes',steps:[
  ['wish','What is one wish for the next few weeks? Make it challenging but possible.'],
  ['outcome','Suppose it happens. What is the best thing about it? Picture that for a moment.'],
  ['obstacle','Now be honest. What inside you most gets in the way? A habit, a feeling, a thought.'],
  ['plan','When that shows up, what exactly will you do? Finish this: I will...']],
  done:a=>`Your plan is set.\n\nWish: ${a.wish}\nIf this happens: ${a.obstacle}\nThen I will: ${a.plan.replace(/^i will\s*/i,'')}`},
 belief:{title:'Untangle a belief',sub:'Test the thought that holds you back',steps:[
  ['belief','What is the thought that is holding you back? Write it the way it sounds in your head.'],
  ['before','How true does it feel right now?','scale'],
  ['for','What facts support it? Only things a camera could have recorded.'],
  ['against','What facts do not fit it? Think of one time it was not true.'],
  ['friend','If a friend said this about themselves, what would you tell them?'],
  ['new','Now write a fairer sentence. One you can actually believe.'],
  ['after','How true does the old thought feel now?','scale'],
  ['proof','What is one small thing you can do this week to test the new sentence?']],
  done:a=>`The old thought went from ${a.before} to ${a.after} out of 10.\n\nYour new sentence:\n${a.new}\n\nTest it: ${a.proof}${+a.after>=+a.before?'\n\nIt has not moved yet. That is common. The test is what tends to shift it.':''}`},
 future:{title:'Meet your future self',sub:'Best possible self, one year on',steps:[
  ['where','It is one year from today and things went as well as they realistically could. Where do you wake up, and what is the morning like?'],
  ['who','Who have you become? Start with: I am someone who...'],
  ['work','What are you doing with your days?'],
  ['advice','Your future self looks back at today. What do they tell you?']],
  done:a=>`Kept. This is who you are walking toward.\n\n${a.who}\n\nAnd their advice: ${a.advice}`},
 ground:{title:'I feel overwhelmed',sub:'Come back to the room, 2 minutes',steps:[
  ['see','Take one slow breath out. Now name five things you can see.'],
  ['touch','Four things you can feel. Your feet, your clothes, the air.'],
  ['hear','Three things you can hear.'],
  ['smell','Two things you can smell, or two smells you like.'],
  ['next','One thing that needs you in the next ten minutes. Just one.']],
  done:a=>`Good. You are here.\n\nOnly this for now: ${a.next}\n\nIf the feeling keeps coming back or gets in the way of your days, a doctor or therapist can help with it.`},
 kind:{title:'Be on your side',sub:'Self-compassion for a hard day',steps:[
  ['what','What happened, or what are you blaming yourself for?'],
  ['common','Lots of people have felt this. What would make sense about feeling it, for anyone?'],
  ['kind','Say something to yourself as you would to someone you love.'],
  ['need','What do you need tonight?']],
  done:a=>`Read this once more, slowly:\n\n${a.kind}\n\nAnd give yourself this: ${a.need}`},
 evening:{title:'Close the day',sub:'Three good things and tomorrow’s first step',steps:[
  ['g1','Tell me one good thing from today.'],['g2','A second one.'],['g3','And a third, however small.'],
  ['proud','What did you do that moved you toward your goals?'],['tomorrow','What is the first thing you will do tomorrow?']],
  done:a=>`The day is closed.\n\n${a.g1}\n${a.g2}\n${a.g3}\n\nTomorrow starts with: ${a.tomorrow}`}};

function run(id){
  const F=FLOWS[id],a={};let i=0;
  const log=el('div','log'),ans=el('div','answer');log.setAttribute('aria-live','polite');
  const voice=pill(voiceOn?'Voice on':'Voice off',()=>{voiceOn=!voiceOn;store.set('voice',voiceOn);voice.textContent=voiceOn?'Voice on':'Voice off';voiceOn?speak(F.steps[Math.min(i,F.steps.length-1)][1]):hush()});
  const head=el('div','bar2');head.append(pill('Close',shut),el('b','',F.title),voice);
  talk.replaceChildren(head,log,ans);talk.classList.add('on');full(true);au.pause();
  function shut(){hush();talk.classList.remove('on');full(false);render()}
  const bubble=(cls,t)=>{const m=el('div','msg '+cls,t);log.append(m);log.scrollTop=log.scrollHeight};
  function ask(){
    const [key,q,type]=F.steps[i];bubble('g',q);voiceOn&&speak(q);
    if(type==='scale'){const g=el('div','chips');for(let n=0;n<=10;n++)g.append(pill(String(n),()=>take(key,String(n))));ans.replaceChildren(g);return}
    const t=el('textarea');t.rows=2;t.placeholder='Type, or use the mic on your keyboard';t.setAttribute('aria-label',q);
    ans.replaceChildren(t,pill(i===F.steps.length-1?'Finish':'Next',()=>t.value.trim()&&take(key,t.value.trim()),true));
  }
  function take(key,v){
    bubble('u',v);
    if(RISK.test(v)){hush();log.append(helpCard());log.scrollTop=log.scrollHeight;ans.replaceChildren(pill('Close',shut));return}
    a[key]=v;i++;
    if(i<F.steps.length){ask();return}
    keep(id,a);if(id==='future'){const s=store.get('i',{});if(!s.main){s.main=a.who;store.set('i',s);$('i-main').value=a.who}}
    const end=F.done(a);bubble('g',end);voiceOn&&speak(end);
    const row_=el('div','chips');row_.append(pill('Done',shut,true),pill('Hear my meditation',()=>{shut();mine()}));ans.replaceChildren(row_);
  }
  ask();
}

/* spoken meditation written from the person's own answers */
function script(){
  const s=store.get('i',{}),w=last('woop')?.data,b=last('belief')?.data,f=last('future')?.data,e=last('evening')?.data;
  const L=[['Settle in. This one is made from your own words.',3],['Breathe in slowly.',4],['And out, longer.',6],['Again, breathe in.',4],['And let it go.',7]];
  if(e)L.push(['Remember what was good. '+e.g1,8],[e.g2,8],[e.g3,8]);
  if(s.main)L.push(['This is what you are creating.',2],[s.main,12]);
  if(s.feel)L.push(['Notice how it feels. '+s.feel,10]);
  if(f)L.push(['A year from now, this is your morning. '+f.where,10],[f.who,10],['And your future self says to you. '+f.advice,8]);
  if(w)L.push(['Your wish. '+w.wish,5],['The best part of it. '+w.outcome,10],['What may get in the way. '+w.obstacle,8],['When it does, you already know what to do. '+w.plan,10]);
  if(b)L.push(['An old thought may visit. You have a fairer one.',2],[b.new,9]);
  const step=s.step||e?.tomorrow||w?.plan;
  if(step)L.push(['Your next step. '+step,8]);
  L.push(['Breathe in.',4],['And out.',6],['Carry this with you.',3]);
  return L;
}
function mine(){
  const L=script();let i=0,t=0,paused=false;
  au.pause();own.pause();stopLoop();full(true);
  const text=el('div','','');text.id='stext';const orb=el('div');orb.id='sorb';
  const pp=pill('Pause',()=>{paused=!paused;pp.textContent=paused?'Resume':'Pause';if(paused){hush();clearTimeout(t);amb.pause()}else{amb.play().catch(()=>{});next()}},true);
  const shut=()=>{paused=true;hush();clearTimeout(t);amb.pause();say.classList.remove('on');full(false);render()};
  const head=el('div','bar2');head.append(pill('Close',shut),el('span','eyebrow','My meditation'));
  say.replaceChildren(head,orb,text,pp);say.classList.add('on');
  amb.src='audio/loop-bowls.mp3';amb.play().catch(()=>{});
  function next(){
    if(paused)return;
    if(i>=L.length){mark('mine');text.textContent='Done. Go gently.';amb.pause();pp.hidden=true;return}
    const [line,gap]=L[i];text.textContent=line;
    speak(line,()=>{t=setTimeout(()=>{i++;next()},gap*1000)},.8);
  }
  next();
}

/* vision board and vision movie, pictures stay in IndexedDB */
let pics=[];
const loadPics=()=>db().then(d=>new Promise(r=>{const q=d.transaction('f').objectStore('f').get('vision');q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})).catch(()=>[]);
const savePics=()=>db().then(d=>d.transaction('f','readwrite').objectStore('f').put(pics,'vision')).catch(()=>{});
const shrink=file=>new Promise(res=>{const img=new Image();img.onload=()=>{const k=Math.min(1,1400/Math.max(img.width,img.height)),c=el('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);c.toBlob(res,'image/jpeg',.85)};img.onerror=()=>res(null);img.src=URL.createObjectURL(file)});
const pick=el('input');pick.type='file';pick.accept='image/*';pick.multiple=true;pick.hidden=true;document.body.append(pick);
pick.onchange=async()=>{for(const f of pick.files){const b=await shrink(f);if(b)pics.push(b)}pics=pics.slice(-12);pick.value='';savePics();render()};
function movie(){
  const s=store.get('i',{}),f=last('future')?.data,w=last('woop')?.data;
  const caps=[s.main,f?.who,s.feel,f?.where,w?.wish,'This is mine to build.',s.step].filter(Boolean);
  const imgs=pics.map(b=>{const i=el('img');i.src=URL.createObjectURL(b);i.alt='';return i});
  const p=el('p');let n=0,t;
  const shut=()=>{clearInterval(t);amb.pause();imgs.forEach(i=>URL.revokeObjectURL(i.src));mov.classList.remove('on');full(false)};
  mov.replaceChildren(...imgs,p,pill('Close',shut));mov.classList.add('on');full(true);au.pause();stopLoop();
  amb.src='audio/loop-bowls.mp3';amb.play().catch(()=>{});
  const show=()=>{imgs.forEach((i,k)=>i.classList.toggle('on',k===n%imgs.length));p.textContent=caps[n%caps.length];n++};
  show();t=setInterval(show,7000);
}

/* 21-day journey */
const J=[['Write your intention','vision'],['Meet your future self','future'],['Turn one wish into a plan','woop'],['Close the day with three good things','evening'],['Morning Rise, start to finish','morning'],['Untangle one belief','belief'],['Add three pictures to your vision','pics'],
['Watch your vision movie','movie'],['Be on your side','kind'],['Hear your own meditation','mine'],['A new wish, a new plan','woop'],['Wealth Mind session','wealth'],['French out loud, every line','french-lines'],['Bright Side session','positive'],
['Untangle a second belief','belief'],['Sleep Into It','night'],['Do your if-then plan in real life','woop'],['Thank someone, then close the day','evening'],['Meet your future self again','future'],['Watch your vision, then act on one thing','movie'],['Your own meditation, the full circle','mine']];
function go(k){
  if(FLOWS[k])run(k);else if(k==='mine')mine();else if(k==='movie')pics.length?movie():pick.click();else if(k==='pics')pick.click();
  else if(k==='vision')[...$('nav').children][3].click();else open_(k);
}

/* calendar reminders */
function remind(){
  const d=day().replace(/-/g,''),url=location.href.split('#')[0];
  const ev=(h,name)=>['BEGIN:VEVENT',`UID:becoming-${h}@irk15`,`DTSTAMP:${d}T000000Z`,`DTSTART:${d}T${h}00`,'DURATION:PT10M','RRULE:FREQ=DAILY',`SUMMARY:${name}`,`URL:${url}`,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY',`DESCRIPTION:${name}`,'END:VALARM','END:VEVENT'];
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Becoming//EN',...ev('0700','Becoming: Morning Rise'),...ev('2200','Becoming: close the day'),'END:VCALENDAR'].join('\r\n');
  const a=el('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='becoming.ics';document.body.append(a);a.click();a.remove();
}

const FEEL={Anxious:['ground','Let’s bring you back first.'],Low:['kind','Gentle first. No pushing today.'],Stuck:['woop','Let’s turn the fog into one move.'],Doubting:['belief','Let’s test that thought.'],Hopeful:['mine','Good. Hear it in your own words.'],Tired:['night','Rest is part of the work.'],Calm:['future','A clear head is a good time to look ahead.']};

function render(){
  const out=[el('div','eyebrow','Your guide'),el('h1','','How are you, honestly?')];
  const chips=el('div','chips'),rx=el('div');chips.style.marginTop='16px';
  Object.keys(FEEL).forEach(f=>{const b=pill(f,()=>{keep('mood',{f});[...chips.children].forEach(c=>c.classList.toggle('on',c===b));const [k,line]=FEEL[f];
    const c=el('div','card');c.style.marginTop='12px';c.append(el('p','',line),pill(FLOWS[k]?.title||(k==='mine'?'My meditation':INFO[k].name),()=>go(k),true));c.lastChild.style.marginTop='12px';rx.replaceChildren(c)});chips.append(b)});
  out.push(chips,rx,el('h2','','Talk it through'));
  const tiles=el('div','tiles');
  const tile=(t,s,fn)=>{const b=el('button','card');b.append(el('b','',t),el('span','',s));b.onclick=fn;tiles.append(b)};
  Object.entries(FLOWS).forEach(([k,F])=>tile(F.title,F.sub,()=>run(k)));
  tile('My meditation','Spoken from your own answers',mine);
  tile('Daily reminders','7 am and 10 pm in your calendar',remind);
  out.push(tiles,el('h2','','Vision movie'));
  const th=el('div','thumbs');pics.forEach(b=>{const i=el('img');i.alt='';i.src=URL.createObjectURL(b);i.onload=()=>URL.revokeObjectURL(i.src);th.append(i)});
  const acts=el('div','chips');acts.append(pill('Add pictures',()=>pick.click(),!pics.length));
  if(pics.length)acts.append(pill('Play my movie',movie,true),pill('Clear',function(){if(this.dataset.sure){pics=[];savePics();render()}else{this.dataset.sure=1;this.textContent='Tap again to clear'}}));
  out.push(th,acts);
  const done=store.get('journey',[]),next=done.length,today=done.includes(day());
  out.push(el('h2','',`21-day journey · ${next} of 21`));
  const dots=el('div','days');J.forEach((_,i)=>dots.append(el('i',i<next?'on':i===next?'next':'',String(i+1))));out.push(dots);
  if(next<21){const c=el('div','card'),[t,k]=J[next];c.append(el('div','eyebrow',today?'Tomorrow':`Day ${next+1}`),el('p','',t));
    if(!today){const r=el('div','chips');r.style.marginTop='12px';r.append(pill('Start',()=>go(k),true),pill('I did it',()=>{done.push(day());store.set('journey',done);render()}));c.append(r)}out.push(c)}
  else out.push(el('p','sub','All 21 days walked. Keep your morning and evening.'));
  view.replaceChildren(...out);
}

/* Proof tab: constellation, mood, belief shifts, the plan in play */
const basePROOF=proof;
proof=function(){basePROOF();
  let box=$('insights');if(!box){box=el('div');box.id='insights';$('week').after(box)}
  const all=logs(),stars=all.filter(x=>x.type!=='mood').length+Object.values(store.get('days',{})).reduce((n,a)=>n+a.length,0)+Object.values(store.get('ticks',{})).reduce((n,a)=>n+a.length,0);
  const cv=el('canvas');cv.id='con';cv.width=700;cv.height=380;const g=cv.getContext('2d');let px,py;
  for(let i=0;i<Math.min(stars,300);i++){const r=Math.sqrt((i+.5)/Math.max(stars,30))*170,t=i*2.39996,x=350+Math.cos(t)*r*1.9,y=190+Math.sin(t)*r;
    if(i){g.strokeStyle='rgba(255,213,154,.18)';g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke()}g.fillStyle='#ffe7bd';g.shadowColor='#ffd59a';g.shadowBlur=14;g.beginPath();g.arc(x,y,i===stars-1?7:3.5,0,7);g.fill();g.shadowBlur=0;px=x;py=y}
  const sky=el('div','card');sky.style.marginTop='14px';sky.append(cv,el('p','sub',stars?`${stars} stars. One for each thing you actually did.`:'Each thing you do lights a star here.'));
  const out=[sky];
  const moods=all.filter(x=>x.type==='mood').slice(0,30);
  if(moods.length){const n={};moods.forEach(m=>n[m.data.f]=(n[m.data.f]||0)+1);
    out.push(el('h2','','How you have been'));const c=el('div','card');
    Object.entries(n).sort((a,b)=>b[1]-a[1]).forEach(([f,v])=>{const bar=el('div','bar'),i=el('i');i.style.width=v/moods.length*100+'%';bar.append(i);c.append(el('span','',`${f} · ${v}`),bar)});out.push(c)}
  const beliefs=all.filter(x=>x.type==='belief').slice(0,5);
  if(beliefs.length){out.push(el('h2','','Beliefs you have tested'));beliefs.forEach(x=>{const e=el('div','ev');e.append(el('time','',`${x.d} · ${x.data.before} → ${x.data.after} out of 10`),document.createTextNode(x.data.new));out.push(e)})}
  box.replaceChildren(...out);
};

/* Today: the plan in play, and a way into Soundscapes */
const prevHome=home;
home=function(){prevHome();
  $('list').append(row('linear-gradient(160deg,#cfe6e2,#3d6b73)','Soundscapes','Ocean, rain, singing bowls','',()=>{document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-sounds'))}));
  const w=last('woop')?.data;
  if(w){const c=el('div','card');c.append(el('div','eyebrow','Your if-then plan'),el('p','',`If ${w.obstacle}\nThen ${w.plan}`));c.style.whiteSpace='pre-line';$('list').prepend(c)}
};

$('nav').children[1].addEventListener('click',render);
loadPics().then(p=>{pics=p;render()});
render();home();
})();

/* Goals: TEF CLB 7 in all four skills, wealth, positivity */
Object.assign(INFO,{
 french:{name:'My CLB 7',desc:'See yourself pass all four skills',dot:'linear-gradient(160deg,#b9d2ff,#e3636f)'},
 wealth:{name:'Wealth Mind',desc:'Value, saving, patience',dot:'linear-gradient(160deg,#ffe9a8,#4d8f6a)'},
 positive:{name:'Bright Side',desc:'Good things, kinder thoughts',dot:'linear-gradient(160deg,#fff0b8,#ff9b6a)'},
 'french-lines':{name:'French out loud',desc:'Listen, repeat, hands-free',dot:'linear-gradient(160deg,#dfe8ff,#5468c4)'},
 'wealth-lines':{name:'Wealth lines',desc:'20 affirmations, each said twice',dot:'linear-gradient(160deg,#e8f5c8,#3f7d63)'},
 'positive-lines':{name:'Positive lines',desc:'20 affirmations, each said twice',dot:'linear-gradient(160deg,#ffe0cc,#d96c8a)'}});

/* IRCC NCLC 7 minimums, out of 699, tests after 10 Dec 2023 */
const SKILLS=[['l','Listening',434],['r','Reading',434],['w','Writing',428],['s','Speaking',456]];
const PATHS={
 french:{title:'CLB 7 French',play:['french','french-lines'],do:['Listen to 20 minutes of French','Write one short text and correct it','Speak out loud for 10 minutes','Review 15 words']},
 wealth:{title:'Wealth',play:['wealth','wealth-lines'],do:['Send one pitch or follow-up','Note what I spent','Set something aside','Learn for 10 minutes']},
 positive:{title:'Positivity',play:['positive','positive-lines'],do:['Write three good things','Thank or praise someone','Move or step outside','Put the phone away before sleep']}};
let path='french';
const gv=document.createElement('section');gv.className='view';gv.id='v-goals';document.querySelector('main').append(gv);

const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const ticks=()=>store.get('ticks',{})[day()]||[];
const count=k=>PATHS[k].do.filter((_,i)=>ticks().includes(k+i)).length;
const examDate=()=>store.get('exam','2027-03-31');
const daysLeft=()=>Math.ceil((new Date(examDate()+'T23:59:00')-new Date())/864e5)-1;

function goals(){
  const chips=el('div','chips');
  Object.entries(PATHS).forEach(([k,p])=>{const b=el('button','pill'+(k===path?' on':''),p.title);b.onclick=()=>{path=k;goals()};chips.append(b)});
  const P=PATHS[path],rows=el('div','rows');
  rows.style.marginTop='18px';
  P.play.forEach(id=>rows.append(row(INFO[id].dot,INFO[id].name,INFO[id].desc,mins(id),()=>open_(id))));
  const list=el('div','card');
  P.do.forEach((t,i)=>{const id=path+i,l=el('label','tick'),c=el('input');c.type='checkbox';c.checked=ticks().includes(id);
    c.onchange=()=>{const all=store.get('ticks',{}),a=new Set(all[day()]||[]);c.checked?a.add(id):a.delete(id);all[day()]=[...a];store.set('ticks',all);goals()};
    l.append(c,el('span','',t));list.append(l)});
  gv.replaceChildren(el('div','eyebrow','Your three goals'),el('h1','',P.title),chips,rows,el('h2','',`Today · ${count(path)} of ${P.do.length}`),list);
  if(path==='french')french();
}

function french(){
  const n=daysLeft(),when=el('input');when.type='date';when.value=examDate();when.setAttribute('aria-label','Target date');
  when.onchange=()=>{if(when.value){store.set('exam',when.value);goals()}};
  const top=el('div','card');top.append(el('h1','',n>=0?`${n} days`:'New date?'),el('p','sub','until your CLB 7 target'),when);
  const mins_=store.get('mins',{}),scores=store.get('scores',{}),grid=el('div','rows');
  SKILLS.forEach(([k,name,need])=>{
    const c=el('div','card'),head=el('div','skill'),today=(mins_[day()]||{})[k]||0;
    const total=Object.values(mins_).reduce((a,d)=>a+(d[k]||0),0);
    const add=el('button','pill','+10 min');
    add.onclick=()=>{const m=store.get('mins',{});m[day()]=m[day()]||{};m[day()][k]=(m[day()][k]||0)+10;store.set('mins',m);goals()};
    const info=el('div');info.append(el('b','',name),el('span','',`${today} min today · ${(total/60).toFixed(1)} h in total`));
    head.append(info,add);
    const bar=el('div','bar'),fill=el('i'),sc=scores[k];fill.style.width=Math.min(100,(sc||0)/need*100)+'%';bar.append(fill);
    const inp=el('input','score');inp.type='number';inp.min=0;inp.max=699;inp.inputMode='numeric';inp.placeholder='Mock score';inp.value=sc||'';inp.setAttribute('aria-label',name+' mock score out of 699');
    inp.onchange=()=>{const s=store.get('scores',{});s[k]=Math.max(0,Math.min(699,+inp.value||0));store.set('scores',s);goals()};
    const foot=el('div','skill');foot.append(el('span','',!sc?`CLB 7 needs ${need}`:sc>=need?'CLB 7 reached':`${need-sc} to go (need ${need})`),inp);
    c.append(head,bar,foot);grid.append(c);
  });
  const links=el('div','chips');
  [['TEF Oral Studio','../tef-oral/'],['TEF Écrire & Parler','../tef-learn/']].forEach(([t,u])=>{const a=el('a','pill',t);a.href=u;links.append(a)});
  gv.append(el('h2','','Four skills'),top,grid,el('h2','','Keep practising'),links,
    el('p','sub','Targets are the IRCC minimums out of 699. For an Express Entry profile, enter the “Équivalence ancien score” column from your certificate instead.'));
}

/* Today screen: countdown and three goal tiles */
const strip=el('div','goalstrip');$('line').after(strip);
const baseHome=home;
home=function(){baseHome();
  strip.replaceChildren(...Object.entries(PATHS).map(([k,p])=>{const b=el('button','card');
    b.append(el('b','',k==='french'?`${Math.max(0,daysLeft())}d`:`${count(k)}/${p.do.length}`),el('span','',k==='french'?'to CLB 7':p.title));
    b.onclick=()=>{path=k;[...$('nav').children][1].click()};return b}))};
$('nav').children[1].addEventListener('click',goals);
home();

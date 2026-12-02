const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

const byId=id=>P.find(p=>p.id===id);
const EXTRA={'aster':'f7f540468bae47e79a9280ff2876bfd6','aster-tower':'ce060dbd868640cf8755643d6b288891'};
const pic=(p,s)=>CUT[p.id]?cut(p.id,s):img(EXTRA[p.id]?EXTRA[p.id]+'.png':p.g[0],s);

const WA=n=>`https://wa.me/${TEL.replace(/\D/g,'')}?text=${encodeURIComponent(n?`Hello Cambreeze, I would like to know more about ${n}.`:'Hello Cambreeze, I would like to make an enquiry.')}`;
const call=`tel:${TEL.replace(/ /g,'')}`;
const name=p=>p.card||p.n.replace(/ (Personal|Tower|Desert) Air Cooler/,'');
const kind=p=>p.fan?'Blower fan':(p.n.match(/Personal|Tower|Desert/)||[''])[0];
const ROOMS=[64,100,144];
const picked=new Set();

const card=(p,compare)=>`<article class="card"><a href="#/p/${p.id}"><div class="shot"><img loading="lazy" src="${pic(p,620)}" alt="${p.n}"></div><h3>${name(p)}</h3><p>${p.card?'':kind(p)?kind(p)+' air cooler':''}</p>
<dl>${p.s?`<div><dt>Tank</dt><dd>${p.s[0]}</dd></div>`:''}${p.room?`<div><dt>Room</dt><dd>upto ${p.room} sq ft</dd></div>`:''}</dl></a>
${compare&&p.s?`<label><input type="checkbox" data-cmp="${p.id}" ${picked.has(p.id)?'checked':''}> Compare</label>`:''}</article>`;
const grid=(l,c)=>`<div class="grid">${l.map(p=>card(p,c)).join('')}</div>`;

let size=100;
const finder=()=>`<div class="seg" role="group" aria-label="Room size">${ROOMS.map(r=>`<button data-size="${r}" aria-pressed="${size===r}">Rooms upto <b>${r}</b> sq ft</button>`).join('')}</div><div id="found">${grid(P.filter(p=>p.room===size))}</div>`;
const enquire=`<section class="sec"><div class="band"><div><h2>Inquire Now</h2><p>Reach out to us at:</p></div><div class="row"><a class="btn light" href="${call}">${TEL}</a><a class="btn line" href="${WA()}" target="_blank" rel="noopener">WhatsApp</a><a class="btn line" href="#/contact">Contact us</a></div></div></section>`;

const blogCard=k=>`<a class="blog" href="#/blog/${k}"><img loading="lazy" src="${img(BLOG[k].img,1200)}" alt=""><h3>${BLOG[k].t}</h3><p>${BLOG[k].ex}</p></a>`;

const home=()=>`
<section class="hero"><div><h1>High air delivery, Large water tank &amp; Optimum cooling.</h1>
<p>Cambreeze Air Coolers, founded in 1988, in Ahmedabad, Gujarat, is a leading appliance manufacturer with wide range of air coolers and portable fans.</p>
<div class="row"><a class="btn solid" href="#/products">Our Products</a><a class="btn" href="#/contact">Inquire Now</a></div></div>
<a class="arch" href="#/p/aura-gt-75"><img src="${cut('aura-gt-75',1200)}" alt="AURA GT 75 Desert Air Cooler"><span>AURA GT 75</span></a></section>
<section class="sec"><h2>Any home size</h2>${finder()}</section>
<section class="sec mist"><h2>Our Products</h2><div class="cats"><a href="#/products"><img loading="lazy" src="${cut('volt-45',700)}" alt=""><h3>Domestic air coolers</h3></a><a href="#/fans"><img loading="lazy" src="${crop('ef524941c5fa43839168ec3d022bcc80.png','x_533,y_1414,w_1946,h_1228',700,442)}" alt=""><h3>Fans</h3></a></div></section>
<section class="sec"><h2>Why Does an Air Cooler Cool Better on a Hot Day?</h2><div class="science"><video src="https://video.wixstatic.com/video/83a502_ae7908d064da479db717c7d677d5c280/1080p/mp4/file.mp4" poster="${WX}83a502_ae7908d064da479db717c7d677d5c280f000.jpg" muted loop playsinline controls preload="none"></video><ol>${STEPS.map(x=>`<li>${x}</li>`).join('')}</ol></div></section>
<section class="sec mist"><h2>What Makes Us Different?</h2><ul class="diff">${[['cost','Cost efficient'],['energy','Energy efficient'],['look','Aesthetic look'],['dura','High durability']].map(([k,t])=>`<li>${ico(k)}${t}</li>`).join('')}</ul>
<div class="numbers">${[['12','States Covered'],['100K','Satisfied Customer'],['30+','Range of Products'],['38+','Years of Experience']].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join('')}</div></section>
<section class="sec"><h2>What We Believe</h2><div class="beliefs">${[['b17907d631c847a9973237f6e6225a41','Strong partnership'],['b5b848607ef940359227b6e6bc0a7d44','Sustainability'],['7fe10d94aef648419fc708ddf7bc4060','Everlasting bond']].map(([i,t])=>`<figure><img loading="lazy" src="${img(i+'.png',900)}" alt=""><figcaption>${t}</figcaption></figure>`).join('')}</div></section>
<section class="sec mist"><h2>Blogs</h2><div class="blogs">${blogCard('hot-day')}${blogCard('sustainability')}</div></section>${enquire}`;

let room=0,type='';
const list=fan=>{const l=P.filter(p=>!!p.fan===fan&&(fan||((!room||p.room===room)&&(!type||kind(p)===type))));
const chips=(attr,cur,opts)=>`<div class="chips">${opts.map(([v,t])=>`<button data-${attr}="${v}" aria-pressed="${cur===v}">${t}</button>`).join('')}</div>`;
return `<img class="banner" src="${img(fan?'65f22f3c5bdd42688318a448a2d9e7fd.png':'9735aa2eb51c465eb6535f831709ccaa.png',2200)}" alt=""><section class="sec"><nav class="tabs"><a class="${fan?'':'on'}" href="#/products">Plastic Coolers</a><a class="${fan?'on':''}" href="#/fans">Blower Fans</a></nav><h1>${fan?'Blower Fan':'Domestic Air Coolers'}</h1>
${fan?'':`<div class="filters">${chips('room',room,[[0,'All'],...ROOMS.map(r=>[r,`Upto ${r} sq ft`])])}${chips('type',type,[['','All types'],['Personal','Personal'],['Tower','Tower'],['Desert','Desert']])}</div>`}
${l.length?grid(l,!fan):`<p class="empty">No model matches both choices. <button class="btn" data-reset>Show all coolers</button></p>`}</section>${enquire}`};

function compare(){const l=P.filter(p=>picked.has(p.id)),bar=$('#bar');
bar.hidden=!l.length;bar.innerHTML=l.length?`<span>${l.map(name).join(', ')}</span><button class="btn solid" data-open ${l.length<2?'disabled':''}>${l.length<2?'Choose one more':'Compare'}</button><button class="btn" data-clear>Clear</button>`:'';
return l}

function product(id){const p=byId(id);if(!p)return list(false);
const rows=p.fan?[['Blower/Fan','Blower'],['Voltage','240V 50Hz'],['Swivel (vertical Louver)','Yes'],['Dimension (L x B x H in mm)','291 x 356 x 152'],['Usage','Indoor and Outdoor'],['Weight (Kg)','3.9'],['Material','PP']]:p.s?KEYS.map((k,i)=>[k,p.s[i]]):[];
const more=P.filter(x=>x.id!==p.id&&!!x.fan===!!p.fan&&x.room===p.room&&p.room);
return `<section class="pp"><div class="vis"><div class="big"><img id="big" src="${img(p.g[0],1400)}" alt="${p.n}"></div><div class="thumbs">${p.g.map((f,i)=>`<button class="${i?'':'on'}" data-img="${f}" aria-label="Photo ${i+1}"><img loading="lazy" src="${img(f,200)}" alt=""></button>`).join('')}</div></div>
<div class="info"><div class="crumb"><a href="#/products">Coolers</a> &gt; <a href="#/products">Plastic coolers</a></div><h1>${p.n}</h1>
${p.s?`<dl class="facts"><div><dt>Water tank</dt><dd>${p.s[0]}</dd></div>${p.room?`<div><dt>Room size</dt><dd>${p.room} sq ft</dd></div>`:''}<div><dt>Fan</dt><dd>${p.s[3].replace(' FAN','').replace('’’','″')}</dd></div></dl>`:''}
${p.b.length?`<ul class="bul">${p.b.map(b=>`<li>${b}</li>`).join('')}</ul>`:''}
<div class="row act"><a class="btn solid" href="#/contact?s=${encodeURIComponent(p.n)}">Inquire Now</a><a class="btn wa" href="${WA(p.n)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn" href="${call}">Call</a></div>
<ul class="feats">${[['comb','Honeycomb pads'],['swing','Autoswing louvers'],['tank','Large Tank'],['home','Any home size']].map(([k,t])=>`<li>${ico(k)}${t}</li>`).join('')}</ul>
${rows.length?`<h2>Specifications:</h2><table class="specs">${rows.map(([k,v])=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</table>`:''}
<h2>Frequently asked questions</h2>${faq(FAQ)}<div class="disc"><p><b>Disclaimer:</b></p>${DISC.map(d=>`<p>${d}</p>`).join('')}</div></div></section>
${more.length?`<section class="sec mist"><h2>Rooms upto ${p.room} sq ft</h2>${grid(more)}</section>`:''}`}

const contact=s=>`<section class="contact"><img src="${img('98e6e86055864800bfb2719c47cf010c.jpg',1400)}" alt="Cambreeze air cooler in a living room"><div><h1>Contact us</h1>${formHTML(s.replace(/[<>"]/g,''),false)}${reach}</div></section>`;
const blog=k=>{const b=BLOG[k]||BLOG['hot-day'];return `<article class="article prose"><p>Air Coolers Guide</p><h1>${b.t}</h1><img src="${img(b.img,1500)}" alt=""><p>${b.ex}</p>${b.body}<h2>${b.nl}</h2>${blogCard(b.next)}</article>`};

function route(keep){const[path,q='']=location.hash.slice(1).split('?');const[,a='',b='']=path.split('/');
$('main').innerHTML=a==='products'?list(false):a==='fans'?list(true):a==='p'?product(b):a==='about'?aboutView():a==='contact'?contact(new URLSearchParams(q).get('s')||''):a==='blog'?blog(b):home();
$$('header [data-nav]').forEach(n=>n.classList.toggle('on',n.dataset.nav===(['fans','p'].includes(a)?'products':a)));
setMenu(false);$('#dlg').close();document.body.dataset.page=a;
if(a==='products')compare();else $('#bar').hidden=true;
if(keep!==true)scrollTo(0,0);
if(a==='about'&&q==='terms'){$$('#legal details')[1].open=true;$('#legal').scrollIntoView()}}
function setMenu(o){$('header nav').classList.toggle('open',o);document.body.classList.toggle('open',o);$('#menu').textContent=o?'Close':'Menu';$('#menu').setAttribute('aria-expanded',o)}

document.addEventListener('click',e=>{if(e.target.closest('header nav a'))setMenu(false);const t=e.target.closest('button');if(!t)return;const d=t.dataset;
if(t.id==='menu')setMenu(!$('header nav').classList.contains('open'));
if(d.size){size=+d.size;$$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b===t));$('#found').innerHTML=grid(P.filter(p=>p.room===size))}
if(d.room!==undefined){room=+d.room;route(true)}
if(d.type!==undefined){type=d.type;route(true)}
if(d.reset!==undefined){room=0;type='';route(true)}
if(d.clear!==undefined){picked.clear();route(true)}
if(d.close!==undefined)$('#dlg').close();
if(d.open!==undefined){const l=compare();$('#dlg').innerHTML=`<div class="dh"><h2>Compare</h2><button class="btn" data-close>Close</button></div><div class="scroll"><table><tr><th></th>${l.map(p=>`<th><img src="${pic(p,240)}" alt="">${name(p)}</th>`).join('')}</tr><tr><th scope="row">Room size (sq ft)</th>${l.map(p=>`<td>${p.room||'-'}</td>`).join('')}</tr>${KEYS.map((k,i)=>`<tr><th scope="row">${k}</th>${l.map(p=>`<td>${p.s[i]}</td>`).join('')}</tr>`).join('')}</table></div>`;$('#dlg').showModal()}
if(d.img){$('#big').src=img(d.img,1400);$$('.thumbs button').forEach(b=>b.classList.toggle('on',b===t))}});
document.addEventListener('change',e=>{const c=e.target.dataset.cmp;if(!c)return;
if(e.target.checked&&picked.size<3)picked.add(c);else{picked.delete(c);e.target.checked=false}compare()});
document.addEventListener('submit',e=>{if(e.target.id!=='enq')return;e.preventDefault();const d=new FormData(e.target);
location.href=`mailto:${MAIL}?subject=${encodeURIComponent(d.get('subject')||'Enquiry')}&body=${encodeURIComponent(d.get('msg')+'\n\n'+d.get('name')+'\n'+d.get('email'))}`;
$('#note').textContent='Your email app will open with this message ready to send.'});
addEventListener('hashchange',route);route();

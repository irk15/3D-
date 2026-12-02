const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId=id=>P.find(p=>p.id===id);
const EXTRA={'aster':'f7f540468bae47e79a9280ff2876bfd6','aster-tower':'ce060dbd868640cf8755643d6b288891'};
const pic=(p,s)=>CUT[p.id]?cut(p.id,s):img(EXTRA[p.id]?EXTRA[p.id]+'.png':p.g[0],s);

const index=l=>`<ul class="index">${l.map(p=>`<li><a href="#/p/${p.id}" data-peek="${pic(p,680)}"><span><b>${p.card||p.n.replace(/ (Personal|Tower|Desert) Air Cooler/,'')}</b><small>${p.card||p.n}</small></span><img loading="lazy" src="${pic(p,240)}" alt=""><em>${p.room?`Rooms upto ${p.room} sq ft`:''}</em></a></li>`).join('')}</ul>`;
const blogCard=k=>`<a class="blog" href="#/blog/${k}"><img loading="lazy" src="${img(BLOG[k].img,1200)}" alt=""><h3>${BLOG[k].t}</h3><p>${BLOG[k].ex}</p></a>`;

const home=()=>`
<section class="heat"><canvas id="air" aria-hidden="true"></canvas><span class="hint">Move to cool</span>
<h1><span>High air delivery, </span><span>Large water tank &amp; </span><span>Optimum cooling.</span></h1>
<img class="hero-unit" src="${cut('aura-gt-75',1200)}" alt="AURA GT 75 Desert Air Cooler">
<div class="foot"><p>Cambreeze Air Coolers, founded in 1988, in Ahmedabad, Gujarat, is a leading appliance manufacturer with wide range of air coolers and portable fans.</p><div class="row"><a class="btn fill" href="#/products">Our Products</a><a class="btn" href="#/contact">Inquire Now</a></div></div></section>
<section class="sec"><h2 class="title">Our Products</h2><div class="cats"><a href="#/products"><h3>Domestic air coolers</h3><img src="${cut('volt-45',900)}" alt=""></a><a href="#/fans"><h3>Fans</h3><img src="${crop('ef524941c5fa43839168ec3d022bcc80.png','x_533,y_1414,w_1946,h_1228',700,442)}" alt=""></a></div>${index(P)}</section>
<div class="window"><video src="https://video.wixstatic.com/video/83a502_ae7908d064da479db717c7d677d5c280/1080p/mp4/file.mp4" poster="${WX}83a502_ae7908d064da479db717c7d677d5c280f000.jpg" muted loop playsinline controls preload="none"></video></div>
<section class="sec blue"><h2 class="title">Why Does an Air Cooler Cool Better on a Hot Day?</h2><ol class="how">${STEPS.map(s=>`<li>${s}</li>`).join('')}</ol></section>
<section class="sec"><h2>What We Believe</h2></section>
<div class="stack">${[['b17907d631c847a9973237f6e6225a41','STRONG\nPARTNERSHIP'],['b5b848607ef940359227b6e6bc0a7d44','SUSTAINABILITY'],['7fe10d94aef648419fc708ddf7bc4060','EVERLASTING\nBOND']].map(([i,t])=>`<article><h3 style="${t==='SUSTAINABILITY'?'font-size:clamp(30px,6vw,100px);font-stretch:60%':''}">${t}</h3><figure><img loading="lazy" src="${img(i+'.png',900)}" alt=""></figure></article>`).join('')}</div>
<section class="sec sun"><div class="numbers">${[['12','States\nCovered'],['100K','Satisfied\nCustomer'],['30+','Range of\nProducts'],['38+','Years of\nExperience']].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join('')}</div></section>
<section class="sec"><h2 class="title">What Makes Us Different?</h2><ul class="diff">${[['cost','Cost efficient'],['energy','Energy efficient'],['look','Aesthetic look'],['dura','High durability']].map(([k,t])=>`<li>${t}${ico(k)}</li>`).join('')}</ul></section>
<section class="sec ice"><h2 class="title">Blogs</h2><div class="blogs">${blogCard('hot-day')}${blogCard('sustainability')}</div></section>`;

let room=0;
const list=fan=>`<img class="banner" src="${img(fan?'65f22f3c5bdd42688318a448a2d9e7fd.png':'9735aa2eb51c465eb6535f831709ccaa.png',2200)}" alt=""><section class="sec"><div class="chips"><a class="${fan?'':'on'}" href="#/products">Plastic Coolers</a><a class="${fan?'on':''}" href="#/fans">Blower Fans</a></div><h2 class="title">${fan?'Blower Fan':'Domestic Air Coolers'}</h2>
${fan?'':`<div class="chips">${[0,64,100,144].map(r=>`<button class="${room===r?'on':''}" data-room="${r}">${r?`Rooms upto ${r} sq ft`:'All'}</button>`).join('')}</div>`}${index(P.filter(p=>!!p.fan===fan&&(fan||!room||p.room===room)))}</section>`;

function product(id){const p=byId(id);if(!p)return list(false);
const rows=p.fan?[['Blower/Fan','Blower'],['Voltage','240V 50Hz'],['Swivel (vertical Louver)','Yes'],['Dimension (L x B x H in mm)','291 x 356 x 152'],['Usage','Indoor and Outdoor'],['Weight (Kg)','3.9'],['Material','PP']]:p.s?KEYS.map((k,i)=>[k,p.s[i]]):[];
return `<section class="pp"><div class="vis"><div class="big"><img id="big" src="${img(p.g[0],1400)}" alt="${p.n}"></div><div class="thumbs">${p.g.map((f,i)=>`<button class="${i?'':'on'}" data-img="${f}" aria-label="Photo ${i+1}"><img loading="lazy" src="${img(f,200)}" alt=""></button>`).join('')}</div></div>
<div class="info"><div class="crumb"><a href="#/products">Coolers</a> &gt; <a href="#/products">Plastic coolers</a></div><h1>${p.n}</h1>${p.b.length?`<ul class="bul">${p.b.map(b=>`<li>${b}</li>`).join('')}</ul>`:''}
<div class="badges">${[['cost','Cost efficient'],['energy','Energy efficient'],['dura','High durability']].map(([k,t])=>`<span>${ico(k)}${t}</span>`).join('')}</div><a class="btn sun" href="#/contact?s=${encodeURIComponent(p.n)}">Inquire Now</a>
<div class="feats">${[['comb','Honeycomb pads'],['swing','Autoswing louvers'],['tank','Large Tank'],['home','Any home size']].map(([k,t])=>`<div>${ico(k)}${t}</div>`).join('')}</div>
${rows.length?`<h3>Specifications:</h3><dl class="specs" style="margin-top:18px">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`:''}
<h3>Frequently asked questions</h3>${faq(FAQ)}<div class="disc"><p><b>Disclaimer:</b></p>${DISC.map(d=>`<p>${d}</p>`).join('')}</div></div></section>`}

const contact=s=>`<section class="contact"><img src="${img('98e6e86055864800bfb2719c47cf010c.jpg',1400)}" alt="Cambreeze air cooler in a living room"><div><h1>Contact us</h1>${formHTML(s.replace(/[<>"]/g,''),false)}${reach}</div></section>`;
const blog=k=>{const b=BLOG[k]||BLOG['hot-day'];return `<article class="article prose"><p>Air Coolers Guide</p><h1>${b.t}</h1><img src="${img(b.img,1500)}" alt=""><p>${b.ex}</p>${b.body}<h2>${b.nl}</h2>${blogCard(b.next)}</article>`};

/* heat haze: orange air that turns cool blue along the pointer's path */
let raf;
function air(){cancelAnimationFrame(raf);const c=$('#air');if(!c)return;const gl=c.getContext('webgl',{antialias:false});if(!gl)return;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();gl.attachShader(pr,sh(35633,'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
gl.attachShader(pr,sh(35632,`precision mediump float;varying vec2 v;uniform float t;uniform sampler2D m;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 u=v;float w=n(u*vec2(3.,5.)+vec2(0.,-t*.5));float k=texture2D(m,vec2(u.x,1.-u.y)+(w-.5)*.07).r;
float a=n(u*vec2(2.2,3.)+vec2(w*1.6,-t*.22));
vec3 hot=mix(vec3(1.,.30,.07),vec3(1.,.62,.10),smoothstep(.25,.85,a));
float s=n(vec2(u.x*2.-t*.9,u.y*26.+w*3.));
vec3 cool=mix(vec3(.05,.17,.78),vec3(.10,.62,.95),smoothstep(.35,.8,a*.5+s*.5));
gl_FragColor=vec4(mix(hot,cool,smoothstep(.06,.6,k)),1.);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,5126,false,0,0);
const trail=document.createElement('canvas');trail.width=trail.height=256;const x=trail.getContext('2d');x.fillRect(0,0,256,256);
gl.bindTexture(3553,gl.createTexture());for(const[a,b]of[[10242,33071],[10243,33071],[10241,9729]])gl.texParameteri(3553,a,b);
const ut=gl.getUniformLocation(pr,'t');let idle=0,seen=true;
const size=()=>{const r=c.getBoundingClientRect();c.width=Math.max(1,r.width*.6|0);c.height=Math.max(1,r.height*.6|0);gl.viewport(0,0,c.width,c.height)};size();new ResizeObserver(size).observe(c);
new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(c);
const dab=(px,py,r,a)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)};
const move=e=>{const r=c.getBoundingClientRect();idle=performance.now()+1500;dab((e.clientX-r.left)/r.width*256,(e.clientY-r.top)/r.height*256,40,.55)};
c.parentElement.addEventListener('pointermove',move);c.parentElement.addEventListener('pointerdown',move);
const frame=now=>{raf=requestAnimationFrame(frame);if(!seen)return;const t=now/1000;
x.fillStyle='rgba(0,0,0,.022)';x.fillRect(0,0,256,256);
if(now>idle)dab(128+Math.sin(t*.7)*110,150+Math.sin(t*1.15)*70,52,.2);
gl.texImage2D(3553,0,6407,6407,5121,trail);gl.uniform1f(ut,t);gl.drawArrays(4,0,3);if(still)cancelAnimationFrame(raf)};
raf=requestAnimationFrame(frame)}

function route(keep){const[path,q='']=location.hash.slice(1).split('?');const[,a='',b='']=path.split('/');
$('main').innerHTML=a==='products'?list(false):a==='fans'?list(true):a==='p'?product(b):a==='about'?aboutView():a==='contact'?contact(new URLSearchParams(q).get('s')||''):a==='blog'?blog(b):home();
$$('header [data-nav]').forEach(n=>n.classList.toggle('on',n.dataset.nav===(['fans','p'].includes(a)?'products':a)));
setMenu(false);$('.peek').classList.remove('on');if(keep!==true)scrollTo(0,0);
if(a==='about'&&q==='terms'){$$('#legal details')[1].open=true;$('#legal').scrollIntoView()}
air()}
function setMenu(o){$('header nav').classList.toggle('open',o);document.body.classList.toggle('open',o);$('#menu').textContent=o?'Close':'Menu';$('#menu').setAttribute('aria-expanded',o)}

document.addEventListener('click',e=>{if(e.target.closest('header nav a'))setMenu(false);const t=e.target.closest('button');if(!t)return;
if(t.id==='menu')setMenu(!$('header nav').classList.contains('open'));
if(t.dataset.room!==undefined){room=+t.dataset.room;route(true)}
if(t.dataset.img){$('#big').src=img(t.dataset.img,1400);$$('.thumbs button').forEach(b=>b.classList.toggle('on',b===t))}});
/* the cooler follows the cursor over the model names */
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const a=e.target.closest?.('[data-peek]'),k=$('.peek');
if(!a){k.classList.remove('on');return}if(k.getAttribute('src')!==a.dataset.peek)k.src=a.dataset.peek;k.style.left=Math.min(innerWidth-150,e.clientX+170)+'px';k.style.top=e.clientY+'px';k.classList.add('on')});
document.addEventListener('submit',e=>{if(e.target.id!=='enq')return;e.preventDefault();const d=new FormData(e.target);
location.href=`mailto:${MAIL}?subject=${encodeURIComponent(d.get('subject')||'Enquiry')}&body=${encodeURIComponent(d.get('msg')+'\n\n'+d.get('name')+'\n'+d.get('email'))}`;
$('#note').textContent='Your email app will open with this message ready to send.'});
addEventListener('scroll',()=>$('.peek').classList.remove('on'),{passive:true});
addEventListener('hashchange',route);route();

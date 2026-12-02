/* Showroom, size finder, cinematic opening. Uses P, img, WX, $, $$ from index.html. */
(()=>{
/* cut-out photo id, then x,y,width,height of the cooler inside the file, then height in inches from the spec table */
const CUT={'myst-40':['b6926a4e403f4580819ade9781ec75d2',608,211,1062,1664,30.2],'myst-65':['7c97374b54c148fcbcf4a86fdf52e731',37,106,699,1479,37],
'volt-45':['0f0a65991abb4f559a949c1794ec653b',35,32,502,1015,40],'volt-75':['376c936fc7c347a79c6625c07cec7301',383,345,1200,2400,39],
'java-45':['cbf4baa3075e4ec1ac9cf89a8fd309a5',57,64,652,1305,30],'aura-75':['74b36c610a3b4703b0c425eba8148f41',491,203,598,1093,45],
'aura-gt-75':['17652b2b565b40c08741a4958f5763bc',51,55,871,1607,46],'aspire-90':['6b4caa261e124295aab15b0701f6e697',30,33,585,1052,46]};
const cut=(id,max)=>{const[h,x,y,w,ht]=CUT[id],H=Math.min(max,ht),W=Math.round(w*H/ht);return `${WX}83a502_${h}~mv2.png/v1/crop/x_${x},y_${y},w_${w},h_${ht}/fill/w_${W},h_${H},q_90/i.png`};
const byId=id=>P.find(p=>p.id===id);
const short=p=>p.n.replace(/ (Personal|Tower|Desert) Air Cooler/,'');
const STAR=['volt-45','myst-65','java-45','aura-gt-75','aspire-90'];

const showroom=()=>`<section class="show" style="--n:${STAR.length}" aria-label="Our products"><div class="pin"><h2>Domestic air coolers</h2>${STAR.map((id,i)=>{const p=byId(id);return `<div class="slide ${i?'':'on'}"><div class="giant" aria-hidden="true">${short(p)}</div><a class="unit" href="#/p/${id}"><img src="${cut(id,1200)}" alt="${p.n}"></a><div class="info"><h3>${p.n}</h3><ul>${p.b.slice(0,4).map(b=>`<li>${b}</li>`).join('')}</ul><a class="btn" href="#/p/${id}">View</a><a class="btn" href="#/contact?s=${encodeURIComponent(p.n)}">Inquire Now</a></div><div class="tank"><b>${parseInt(p.s[0])}L</b><span>WATER TANK CAPACITY</span></div></div>`}).join('')}<div class="dots">${STAR.map((id,i)=>`<button class="${i?'':'on'}" data-go="${i}" aria-label="${byId(id).n}"></button>`).join('')}</div></div></section>`;

const ORDER=Object.keys(CUT).sort((a,b)=>byId(a).room-byId(b).room||CUT[a][5]-CUT[b][5]);
const finder=()=>`<section class="sec white finder"><h2 class="head">Any home size</h2><div class="tabs" role="group" aria-label="Room size">${[0,64,100,144].map(r=>`<button class="${r?'':'on'}" data-fit="${r}">${r?`Rooms upto ${r} sq ft`:'All'}</button>`).join('')}</div><p style="color:var(--mute)">Shown to scale by height, in inches.</p><div class="lineup"><div class="floor">${[10,20,30,40].map(v=>`<span class="mark10" style="--v:${v}">${v}″</span>`).join('')}${ORDER.map(id=>`<a class="unit-s" data-r="${byId(id).room}" style="--h:${CUT[id][5]}" href="#/p/${id}"><img loading="lazy" src="${cut(id,520)}" alt="${byId(id).n}, ${CUT[id][5]} inches high"></a>`).join('')}</div><div class="names">${ORDER.map(id=>`<span data-r="${byId(id).room}"><b>${short(byId(id))}</b>${CUT[id][5]}″ high</span>`).join('')}</div></div></section>`;

/* give each name the same width as the cooler above it */
function alignNames(){const u=$$('.unit-s'),n=$$('.names span');if(!u.length)return;
/* size one inch so the whole range fits the screen; small screens keep a readable size and scroll sideways */
const box=$('.lineup'),gap=parseFloat(getComputedStyle($('.floor')).columnGap)||16;
const inches=u.reduce((t,a)=>{const[,, ,w,h,inch]=CUT[a.hash.split('/')[2]];return t+inch*w/h},0);
const k=Math.max(innerWidth>1000?5.2:6.4,Math.min(11,(box.clientWidth-72-gap*(u.length-1))/inches));$('.floor').style.setProperty('--in',k+'px');
u.forEach((a,i)=>{const[,, ,w,h,inch]=CUT[a.hash.split('/')[2]];const px=Math.max(64,inch*k*w/h);a.style.width=n[i].style.width=px+'px';a.style.display='flex';a.style.justifyContent='center'})}

function frame(){const home=!!$('.hero');
const film=$('.film');if(film)film.style.setProperty('--k',matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,scrollY/420));
const head=$('header').offsetHeight;
document.body.classList.toggle('dk',home&&[$('.hero'),$('.show')].some(s=>{if(!s)return false;const r=s.getBoundingClientRect();return r.top<=$('header').getBoundingClientRect().bottom+2&&r.bottom>head}));
const s=$('.show');if(!s)return;const r=s.getBoundingClientRect(),n=STAR.length,i=Math.max(0,Math.min(n-1,Math.floor(-r.top/(r.height-innerHeight)*n)));
$$('.slide').forEach((e,j)=>{e.classList.toggle('on',i===j);e.inert=i!==j});$$('.dots button').forEach((e,j)=>e.classList.toggle('on',i===j))}

window.enhance=()=>{const hero=$('.hero');
if(hero){$('h1',hero).innerHTML=['High air delivery,','Large water tank &','Optimum cooling.'].map((t,i)=>`<span class="ln" style="--i:${i}"><span>${t} </span></span>`).join('');
hero.insertAdjacentHTML('afterend',showroom());$('.cats').closest('section').insertAdjacentHTML('afterend',finder());alignNames()}
frame()};

document.addEventListener('click',e=>{
const fit=e.target.closest('[data-fit]');if(fit){const r=+fit.dataset.fit;$$('[data-fit]').forEach(b=>b.classList.toggle('on',b===fit));$$('.finder [data-r]').forEach(x=>x.classList.toggle('off',!!r&&+x.dataset.r!==r))}
const go=e.target.closest('[data-go]');if(go){const s=$('.show'),span=s.offsetHeight-innerHeight;scrollTo({top:s.offsetTop+span*(+go.dataset.go+.5)/STAR.length})}
/* the clicked photo grows into the product page photo */
const a=e.target.closest('a[href^="#/p/"]');$$('img').forEach(i=>i.style.viewTransitionName='');const pic=a&&$('img',a);if(pic)pic.style.viewTransitionName='prod';
},true);

addEventListener('scroll',frame,{passive:true});addEventListener('resize',()=>{alignNames();frame()});
enhance();
})();

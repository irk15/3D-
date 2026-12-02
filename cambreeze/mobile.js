/* Phone behaviour only: full-screen menu, swipeable gallery, fixed enquiry bar. */
(()=>{
const phone=matchMedia('(max-width:760px)');
const btn=document.querySelector('#menu'),nav=document.querySelector('nav');

/* menu: label follows state, page behind does not scroll */
new MutationObserver(()=>{const open=nav.classList.contains('open');btn.textContent=open?'Close':'Menu';btn.setAttribute('aria-expanded',open);
if(open)document.documentElement.style.setProperty('--menu-top',document.querySelector('header').getBoundingClientRect().bottom+'px');
document.body.classList.toggle('menu-open',open&&phone.matches)}).observe(nav,{attributes:true,attributeFilter:['class']});
nav.addEventListener('click',e=>{if(e.target.closest('a'))nav.classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')nav.classList.remove('open')});

/* swipe the product photo */
let x=null,y=0;
addEventListener('touchstart',e=>{const s=e.target.closest('.stage');x=s&&e.touches.length===1?e.touches[0].clientX:null;y=e.touches[0].clientY},{passive:true});
addEventListener('touchend',e=>{if(x===null)return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;x=null;
if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy))return;const t=[...document.querySelectorAll('.thumbs button')],i=t.findIndex(b=>b.classList.contains('on')),n=t[(i+(dx<0?1:-1)+t.length)%t.length];
n.click();n.parentElement.scrollTo({left:n.offsetLeft-n.parentElement.clientWidth/2+32,behavior:'smooth'})},{passive:true});

/* enquiry bar appears once the page's own button has scrolled away */
function place(){const el=document.querySelector('.buybar'),own=document.querySelector('.pdp .btn');if(el&&own)el.classList.toggle('show-bar',own.getBoundingClientRect().bottom<60)}
addEventListener('scroll',place,{passive:true});
function bar(){document.querySelector('.buybar')?.remove();document.body.classList.remove('has-bar');
document.querySelectorAll('#enq input').forEach(i=>{i.autocomplete=i.name==='name'?'name':i.name==='email'?'email':'off'});
const own=document.querySelector('.pdp .btn');if(!own)return;
const el=document.createElement('div');el.className='buybar';const name=document.createElement('b');name.textContent=document.querySelector('.pdp h1').textContent;
const a=own.cloneNode(true);a.style.width='auto';el.append(name,a);document.body.append(el);document.body.classList.add('has-bar');place()}
const before=window.enhance;window.enhance=()=>{before?.();bar()};bar();
})();

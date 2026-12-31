// Offline builder: OSM -> compact city data + baked light. node gen.mjs
import fs from 'fs'; import earcut from 'earcut'; import pc from 'polygon-clipping'; import sharp from 'sharp';
const osm=JSON.parse(fs.readFileSync('osm.json')), OUT='furutone-days/data/';
const KX=111320*Math.cos(35.98*Math.PI/180), P=g=>[(g.lon-139.7524)*KX,-(g.lat-35.9801)*110950];
const X0=-2030,Z0=-2220,X1=2500,Z1=2240; // built area
const inB=(x,z,m=0)=>x>X0-m&&x<X1+m&&z>Z0-m&&z<Z1+m;
let seed=1; const rnd=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if(b>z!=e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1]}return[x/p.length,z/p.length]};
const W=osm.w.map(w=>{const p=w.geometry.map(P),c=p.length>3&&w.geometry[0].lat===w.geometry.at(-1).lat&&w.geometry[0].lon===w.geometry.at(-1).lon;return{id:w.id,t:w.tags||{},p,closed:c,ring:c?p.slice(0,-1):null}});
const N=osm.n.map(n=>({t:n.tags||{},p:P(n)})).filter(n=>inB(...n.p,60));
// ---------- raster
const C=.5,RW=Math.ceil((X1-X0+80)/C),RH=Math.ceil((Z1-Z0+80)/C),RX=X0-40,RZ=Z0-40,ras=new Uint8Array(RW*RH);
const ROAD=1,BLD=2,WAT=4,RAIL=8,WALL=16,OPEN=32,TREE=64,PLOT=128;
const at=(x,z)=>{const i=(x-RX)/C|0,j=(z-RZ)/C|0;return i<0||j<0||i>=RW||j>=RH?255:ras[j*RW+i]};
const put=(x,z,b)=>{const i=(x-RX)/C|0,j=(z-RZ)/C|0;if(i>=0&&j>=0&&i<RW&&j<RH)ras[j*RW+i]|=b};
function fillPoly(ring,fn,c=C,ox=RX,oz=RZ,w=RW,h=RH){let a=1e9,b=-1e9;for(const p of ring){a=Math.min(a,p[1]);b=Math.max(b,p[1])}
  for(let j=Math.max(0,Math.floor((a-oz)/c));j<=Math.min(h-1,(b-oz)/c);j++){const z=oz+(j+.5)*c,xs=[];for(let i=0,k=ring.length-1;i<ring.length;k=i++){const[p,q]=ring[i],[r,s]=ring[k];if(q>z!=s>z)xs.push((r-p)*(z-q)/(s-q)+p)}
    xs.sort((m,n)=>m-n);for(let i=0;i+1<xs.length;i+=2)for(let k=Math.max(0,Math.ceil((xs[i]-ox)/c-.5));k<=Math.min(w-1,(xs[i+1]-ox)/c-.5);k++)fn(j*w+k)}}
const quad=(a,b,w)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L*w,nz=(b[0]-a[0])/L*w;return[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]]};
const disc=(c,r,n=10)=>Array.from({length:n},(_,i)=>[c[0]+Math.cos(i/n*6.2832)*r,c[1]+Math.sin(i/n*6.2832)*r]);
const stroke=(p,hw,b)=>{for(let i=0;i+1<p.length;i++){fillPoly(quad(p[i],p[i+1],hw),k=>ras[k]|=b);fillPoly(disc(p[i+1],hw),k=>ras[k]|=b)}};
// ---------- water
const holes=[],WWID={'中川':44,'大落古利根川':55,'古隅田川':9,'倉松川':9,'会之堀川':5,'旧倉松落（幸松川）':5,'会の川':5};
const ground={water:[],banks:[]};
for(const w of W)if(w.ring&&w.t.natural==='water')holes.push({ring:w.ring,big:Math.abs(area(w.ring))>9000});
const riverRings=holes.filter(h=>h.big).map(h=>h.ring);
const canals=[];
for(const w of W){const k=w.t.waterway;if(!k||w.closed||w.t.tunnel)continue;const wd=WWID[w.t.name]||(k==='river'?7:k==='stream'?2:1.2);
  if(w.t.name==='大落古利根川')continue; if(!w.p.some(q=>inB(...q,300)))continue;
  if(wd>=9){const parts=[];for(let i=0;i+1<w.p.length;i++){parts.push([quad(w.p[i],w.p[i+1],wd/2)]);parts.push([disc(w.p[i+1],wd/2,12)])}
    const u=pc.union(...parts);for(const poly of u)holes.push({ring:poly[0].slice(0,-1),big:wd>20,canal:wd<20})}
  else canals.push({p:w.p,w:wd})}
let water=pc.union(...holes.filter(h=>Math.abs(area(h.ring))>30).map(h=>[h.ring]));
console.log('water polys',water.length);
for(const poly of water)fillPoly(poly.flat().length?poly[0]:[],k=>ras[k]|=WAT);
for(const c of canals)stroke(c.p,c.w/2+.3,WAT);
// ---------- roads
const RWD={trunk:8.4,trunk_link:5,primary:9,secondary:8,tertiary:7.2,unclassified:5,residential:4.4,service:3.2,pedestrian:5,footway:2,cycleway:2.4,path:1.3,track:2.6,steps:2.2,construction:5};
const roads=[];const key=p=>Math.round(p[0]*10)+','+Math.round(p[1]*10);const deg=new Map();
for(const w of W){const h=w.t.highway;if(!h||w.closed&&w.t.area==='yes')continue;if(!w.p.some(q=>inB(...q,250)))continue;
  let wd=parseFloat(w.t.width)||0;const lanes=+w.t.lanes||0;if(!(wd>1&&wd<30)){wd=RWD[h]??3;if(lanes>=2&&!['service','residential'].includes(h))wd=Math.max(wd,lanes*3.1+1.4);if(lanes===1&&wd>5)wd=4.4}
  const r={p:w.p,w:wd,h,name:w.t.name,one:w.t.oneway==='yes',lanes,bridge:!!w.t.bridge&&w.t.bridge!=='no',tunnel:!!w.t.tunnel,layer:+w.t.layer||0};roads.push(r);
  if(!['footway','path','steps','cycleway'].includes(h))w.p.forEach((q,i)=>deg.set(key(q),(deg.get(key(q))||0)+(i&&i<w.p.length-1?2:1)))}
const rails=[];for(const w of W)if(w.t.railway==='rail'&&w.p.some(q=>inB(...q,900)))rails.push({p:w.p,name:w.t.name,svc:!!w.t.service,bridge:!!w.t.bridge});
// elevated roads: a bridge that crosses rail or a trunk road
const segX=(a,b,c,d)=>{const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],k=r[0]*s[1]-r[1]*s[0];if(!k)return false;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/k,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k;return t>=0&&t<=1&&u>=0&&u<=1};
const crosses=(p,q)=>{for(let i=0;i+1<p.length;i++)for(let j=0;j+1<q.length;j++)if(segX(p[i],p[i+1],q[j],q[j+1]))return true;return false};
const elev=new Map();
for(const r of roads){if(!r.bridge||['footway','path','steps','service','residential','unclassified'].includes(r.h))continue;
  const over=rails.some(q=>crosses(r.p,q.p))||roads.some(q=>q!==r&&!q.bridge&&!q.tunnel&&q.layer<r.layer&&['trunk','primary','tertiary','unclassified','residential'].includes(q.h)&&crosses(r.p,q.p));
  if(over){r.up=1;for(const q of r.p)elev.set(key(q),6.4)}}
{const g=new Map(),add=(a,b,d)=>{(g.get(a)||g.set(a,[]).get(a)).push([b,d])};
 for(const r of roads){if(!['trunk','primary','secondary','tertiary','trunk_link'].includes(r.h))continue;const q=[r.p[0]];for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/18);for(let k=1;k<=n;k++)q.push(k===n?b:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}r.p=q;
   for(let i=1;i<q.length;i++){const d=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);add(key(q[i-1]),key(q[i]),d);add(key(q[i]),key(q[i-1]),d)}}
 for(const r of roads)if(r.up)for(const q of r.p)elev.set(key(q),6.4);
 const Q=[...elev.keys()];while(Q.length){const k=Q.shift(),e=elev.get(k);for(const[b,d]of g.get(k)||[]){const v=e-d*.062;if(v>.05&&v>(elev.get(b)||0)+1e-3){elev.set(b,v);Q.push(b)}}}}
for(const r of roads){r.y=r.p.map(q=>['footway','path','steps','service','residential','unclassified','track'].includes(r.h)?0:elev.get(key(q))||0);r.el=r.y.some(v=>v>.05)}
console.log('roads',roads.length,'elevated',roads.filter(r=>r.el).length);
for(const r of roads)if(!r.tunnel)stroke(r.p,r.w/2+.25,ROAD);
for(const r of rails)stroke(r.p,2.3,RAIL);
// ---------- land use
const LU=[];const kind=t=>{if(t.landuse==='farmland')return'paddy';if(t.natural==='wood'||t.landuse==='forest')return'wood';if(t.amenity==='parking')return'parking';if(t.leisure==='pitch'||t.leisure==='track')return'pitch';if(t.amenity==='school'||t.amenity==='kindergarten')return'school';if(t.leisure==='park'||t.leisure==='garden'||t.landuse==='recreation_ground')return'park';if(['grass','meadow','flowerbed'].includes(t.landuse))return'grass';if(t.landuse==='religious')return'holy';if(t.landuse==='cemetery'||t.amenity==='grave_yard')return'grave';if(t.landuse==='railway')return'yard';if(['construction','brownfield'].includes(t.landuse))return'earth';if(['retail','commercial','industrial'].includes(t.landuse))return'lot';if(t.leisure==='swimming_pool')return'pool';if(t.railway==='platform')return'platform';return null};
const ordr=['school','lot','yard','paddy','wood','holy','park','earth','grass','grave','pitch','parking','pool'];
for(const w of W){if(!w.ring||w.t.building)continue;const k=kind(w.t);if(!k)continue;const c=cen(w.ring);if(!inB(...c,400))continue;LU.push({k,ring:w.ring,a:Math.abs(area(w.ring)),name:w.t.name})}
const plats=LU.filter(l=>l.k==='platform');
const luAt=(x,z,ks)=>LU.find(l=>ks.includes(l.k)&&inside(l.ring,x,z));
// ---------- buildings
const B=[];const worship=N.filter(n=>n.t.amenity==='place_of_worship').map(n=>n.p),shops=N.filter(n=>n.t.shop||['restaurant','fast_food','cafe','pharmacy','bank','bar','pub','post_office'].includes(n.t.amenity)).map(n=>n.p);
const near=(L,x,z,d)=>L.some(q=>Math.hypot(q[0]-x,q[1]-z)<d);
function rects(ring){ // oriented rectangles that cover the footprint
  let best=null;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.6)continue;const an=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(an),s=Math.sin(an);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of ring){const u=p[0]*c+p[1]*s,v=-p[0]*s+p[1]*c;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}const A=(x1-x0)*(y1-y0);if(!best||A<best.A-.01)best={A,an,c,s,x0,x1,y0,y1}}
  if(!best)return null;const{c,s,an}=best,A=Math.abs(area(ring)),out=(x0,x1,y0,y1)=>{const u=(x0+x1)/2,v=(y0+y1)/2;return[u*c-v*s,u*s+v*c,an,x1-x0,y1-y0]};
  if(A/best.A>.9)return{r:[out(best.x0,best.x1,best.y0,best.y1)],cov:1};
  const loc=ring.map(p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c]);const ax=(k)=>{const v=loc.map(p=>p[k]).sort((a,b)=>a-b),o=[v[0]];for(const q of v)if(q-o.at(-1)>.55)o.push(q);o[o.length-1]=Math.max(o.at(-1),v.at(-1));return o};
  const xs=ax(0),ys=ax(1),nx=xs.length-1,ny=ys.length-1;if(nx<1||ny<1||nx>14||ny>14)return null;const g=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let h=0;for(const f of[.25,.75])for(const e of[.25,.75])h+=inside(loc,xs[i]+(xs[i+1]-xs[i])*f,ys[j]+(ys[j+1]-ys[j])*e);g.push(h>=3?1:0)}
  const res=[];let cov=0;for(let n=0;n<5;n++){let bb=null;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)for(let J=j;J<ny;J++)for(let I=i;I<nx;I++){let ok=1,nw=0;for(let b=j;b<=J&&ok;b++)for(let a=i;a<=I;a++){const v=g[b*nx+a];if(!v){ok=0;break}if(v===1)nw+=(xs[a+1]-xs[a])*(ys[b+1]-ys[b])}if(ok&&(!bb||nw>bb.nw+.01))bb={nw,i,j,I,J}}
    if(!bb||bb.nw<2.5||(n&&bb.nw<A*.05))break;cov+=bb.nw;for(let b=bb.j;b<=bb.J;b++)for(let a=bb.i;a<=bb.I;a++)g[b*nx+a]=2;res.push(out(xs[bb.i],xs[bb.I+1],ys[bb.j],ys[bb.J+1]))}
  return res.length?{r:res,cov:cov/A}:null}
for(const w of W){const t=w.t;if(!t.building||t.building==='no'||!w.ring)continue;const ring=w.ring,A=Math.abs(area(ring)),c=cen(ring);if(!inB(...c)||A<4)continue;
  const lv=parseInt(t['building:levels'])||0;let h=parseFloat(t.height)||0;if(h&&(h<2||h>70))h=0;const tb=t.building;
  const holy=tb==='temple'||tb==='shrine'||t.amenity==='place_of_worship'||t.religion||(luAt(...c,['holy'])&&A<900)||(A>30&&A<700&&tb==='yes'&&near(worship,...c,14)&&!lv);
  const sch=!!luAt(...c,['school']);
  let k; // 0 house 1 shed 2 apartment 3 shop/commercial 4 school/public 5 warehouse 6 holy 7 roof 8 station
  if(tb==='roof'||tb==='parking'&&A<60)k=7;else if(tb==='train_station'||tb==='transportation')k=8;else if(holy)k=6;else if(sch&&A>120||['school','kindergarten','hospital','government','public'].includes(tb)&&A>150)k=4;else if(['warehouse','industrial','farm_auxiliary'].includes(tb)&&A>45)k=5;
  else if(tb==='apartments'||(A>170&&(lv>=3||h>8.8)&&tb!=='commercial'&&tb!=='retail'))k=2;else if(['commercial','retail'].includes(tb)||A>420)k=A>420&&!['commercial','retail'].includes(tb)&&!lv&&!h&&!near(shops,...c,35)?5:3;else if(near(shops,...c,8)&&A>25)k=3;else if(A<26||tb==='garage'||tb==='shed')k=1;else if(A>230)k=lv===1?5:2;else k=0;
  if(!h)h=lv?lv*2.95+(k===3||k===4?.6:0):k===1?2.4:k===0?(rnd()<.84?5.9:3.1):k===2?(rnd()<.6?5.9:8.8):k===3?(A<150?6.4:7.5):k===4?(A>500?11.2:4.2):k===5?(A>900?7.5:5):k===6?(A>90?4.4:2.8):k===7?3:5.5;
  else if(k===0&&!lv)h=Math.max(2.8,h>6.6&&A<170?h-1.7:h);
  const R=rects(ring);const o={k,h,A,c,ring,name:t.name};if(R&&R.cov>.8)o.r=R.r;B.push(o);fillPoly(ring,i=>ras[i]|=BLD)}
// ---------- hand-made district (js/district.js), kept exactly as authored, set in an open field
const {makeDistrict}=await import('data:text/javascript;base64,'+fs.readFileSync(OUT+'../js/district.js').toString('base64'));
const DI=makeDistrict(),DX=1260,DZ=280,DH=117,DR=[-104,-52,0,52,104];
const inD=(x,z,m=0)=>Math.abs(x-DX)<DH+m&&Math.abs(z-DZ)<DH+m;
{const hit=B.filter(b=>b.ring.some(q=>inD(...q,3)));console.log('real buildings under the district',hit.length);for(const b of hit)B.splice(B.indexOf(b),1);
 const ends=[];for(const r of [...roads]){if(!r.p.some(q=>inD(...q))&&!r.p.some((q,i)=>i&&inD((q[0]+r.p[i-1][0])/2,(q[1]+r.p[i-1][1])/2)))continue;const out=[];let cur=[];const dense=[r.p[0]];for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);for(let k=1;k<=n;k++)dense.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
   for(const q of dense){if(inD(...q)){if(cur.length){cur.push(q);ends.push(q);if(cur.length>1)out.push(cur)}cur=[];cur.in=q}else{if(!cur.length&&cur.in){cur=[cur.in];ends.push(cur[0])}cur.push(q)}}if(cur.length>1)out.push(cur);
   roads.splice(roads.indexOf(r),1);for(const p of out)roads.push({...r,p,y:p.map(()=>0),el:false})}
 const nr=(p,name,w=5.2)=>{const r={p,w,h:'residential',name,one:false,lanes:0,bridge:false,tunnel:false,layer:0,y:p.map(()=>0),el:false};roads.push(r);p.forEach((q,i)=>deg.set(key(q),(deg.get(key(q))||0)+(i&&i<p.length-1?2:1)));return r};
 fillPoly([[DX-DH,DZ-DH],[DX+DH,DZ-DH],[DX+DH,DZ+DH],[DX-DH,DZ+DH]],k=>ras[k]=BLD);
 const old=roads.filter(r=>!['footway','path','steps','cycleway','track'].includes(r.h)&&!r.el&&!r.tunnel);
 const ring=[];for(const[sx,sz,ex,ez]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){ring.push([DX+sx*DH,DZ+sz*DH]);for(const d of sx+sz<0&&ex>sx||ez>sz?DR:[...DR].reverse())ring.push(sx===ex?[DX+sx*DH,DZ+d]:[DX+d,DZ+sz*DH])}ring.push(ring[0]);
 nr(ring,'Residential lane');for(const d of DR)for(const s of[-1,1]){nr([[DX+d,DZ+s*DH],[DX+d,DZ+s*(DH-5)]],null);nr([[DX+s*DH,DZ+d],[DX+s*(DH-5),DZ+d]],null)}
 const made=[];for(const s of ring.slice(0,-1)){const c=[];for(const r of old)for(let i=0;i+1<r.p.length;i++){const a=r.p[i],b=r.p[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let k=0;k<=n;k++){const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],d=Math.hypot(q[0]-s[0],q[1]-s[1]);if(d>4&&d<150&&!inD(...q,1))c.push([d,q])}}c.sort((a,b)=>a[0]-b[0]);
   for(const[d,q]of c.slice(0,60)){let ok=true;for(let u=4;u<d-1&&ok;u+=.5){const x=s[0]+(q[0]-s[0])*u/d,z=s[1]+(q[1]-s[1])*u/d;for(const[e,f]of[[0,0],[2.8,0],[-2.8,0],[0,2.8],[0,-2.8]])if(at(x+e,z+f)&(BLD|WAT|RAIL)&&!inD(x+e,z+f)||inD(x,z,-.5))ok=false}if(ok){made.push([d,s,q]);break}}}
 made.sort((a,b)=>a[0]-b[0]);const kept=[];for(const m of made){if(kept.length<10&&kept.every(k=>Math.hypot(k[1][0]-m[1][0],k[1][1]-m[1][1])>40))kept.push(m)}
 for(const[,s2,q]of kept)nr([s2,q],null);console.log('joined to real streets:',ends.length,'cut ends,',kept.length,'new links',kept.map(k=>Math.round(k[0])+'m').join(' '));
 for(const r of roads.slice(-(1+20+kept.length)))for(let i=0;i+1<r.p.length;i++)fillPoly(quad(r.p[i],r.p[i+1],r.w/2+.25),k=>{ras[k]=(ras[k]&~BLD)|ROAD});
 fillPoly([[DX-DH+3,DZ-DH+3],[DX+DH-3,DZ-DH+3],[DX+DH-3,DZ+DH-3],[DX-DH+3,DZ+DH-3]],k=>ras[k]=BLD|PLOT)}
console.log('buildings',B.length,'rects',B.filter(b=>b.r).length,'multi',B.filter(b=>b.r&&b.r.length>1).length,[0,1,2,3,4,5,6,7,8].map(k=>B.filter(b=>b.k===k).length)+'');
// ---------- yards
const walls=[],trees=[],props=[];
const clear=(x,z,m=ROAD|BLD|WAT|RAIL)=>!(at(x,z)&m);
function houseLot(b){const[cx,cz,an0,w0,d0]=b.r[0],road=b.front>=0;let i=b.front;
  if(!road){let best=-9;[[0,1],[1,0],[0,-1],[-1,0]].forEach(([nx,nz],k)=>{const v=nx*Math.sin(an0)+nz*Math.cos(an0)+(k%2?d0:w0)*.05;if(v>best){best=v;i=k}})}
  const an=an0+[0,-Math.PI/2,Math.PI,Math.PI/2][i],w=i%2?d0:w0,d=i%2?w0:d0,c=Math.cos(an),s=Math.sin(an),W2=(x,z)=>[cx+x*c-z*s,cz+x*s+z*c],bad=ROAD|BLD|WAT|RAIL|PLOT;
  // grow the garden outward until it meets a road, a neighbour or a fair half of the gap
  const e=[0,0,0,0],cap=[0,0,0,0];[[-1,0,w/2,d],[1,0,w/2,d],[0,-1,d/2,w],[0,1,d/2,w]].forEach(([nx,nz,h,L],k)=>{let m=k===3?8.5:3.6;for(const u of[-.4,0,.4])for(let q=.6;q<m*2;q+=.3){const v=at(...W2(nx?nx*(h+q):u*L,nz?nz*(h+q):u*L));if(v&bad){m=Math.min(m,v&BLD&&!(v&ROAD)?q/2:q-.35);break}}cap[k]=Math.max(0,m)});
  const line=(k,o)=>{const x0=-w/2-e[0],x1=w/2+e[1],z0=-d/2-e[2],z1=d/2+e[3],a=k<2?z0:x0,z=k<2?z1:x1,n=Math.max(2,Math.ceil((z-a)/.6));for(let j=0;j<=n;j++){const t=a+(z-a)*j/n,v=at(...(k===0?W2(-w/2-o-.3,t):k===1?W2(w/2+o+.3,t):k===2?W2(t,-d/2-o-.3):W2(t,d/2+o+.3)));if(v&bad)return false}return true};
  const live=[1,1,1,1];for(let n=0;n<34;n++)for(const k of[3,0,1,2])if(live[k]){const o=e[k]+.3;if(o<=cap[k]&&line(k,o))e[k]=o;else live[k]=0}
  const[l,r,bk,f]=e;for(let x=-w/2-l+.25;x<w/2+r;x+=.45)for(let z=-d/2-bk+.25;z<d/2+f;z+=.45){const q=W2(x,z);if(!(at(...q)&BLD))put(...q,PLOT)}
  const side=Math.max(l,r)>=3.15&&f+d>=6?(r>=l?1:-1):0,park=road&&f>=.5?(side||(f>=6.1&&w>=6.4?(rnd()<.5?1:-1):0)):0,pk=!park?0:side?(park>0?w/2+r-1.62:-w/2-l+1.62):park*(w/2-1.55);
  const m2=Math.min(w,d),two=b.h>4.6,three=b.h>=7.6;let V=!two?5:three||w<6.5||d<5.5?7+(rnd()*4|0):rnd()*5|0;if(two)b.h=three?8.5:r2(5.72+rnd()*.42);else b.h=3.1;
  let P=rnd()*8|0;if(Math.hypot(cx+216,cz+284)<70&&(P===0||P===5||P===6))P=1;
  const lim=Math.max(0,w/2-1.15);let en=w<4?0:park&&!side?-park*Math.min(lim,w/2-1.3):rnd()<.5?-lim*rnd():lim*rnd();en=Math.max(-lim,Math.min(lim,en));
  const gate=road&&f>=1.25?1:0;b.front=0;b.r=[[cx,cz,an,w,d],...b.r.slice(1)];b.M=[V,P,r1(l),r1(r),r1(bk),r1(f),park,r1(pk),r1(en),gate,road?1:0];
  // low walls round the lot with openings at the gate and the car port
  const L=-w/2-l+.1,R=w/2+r-.1,K=-d/2-bk+.1,F=d/2+f-.1,st=15+(rnd()<.42?1:0),sd=P*.09;const run=(x0,z0,x1,z1,t)=>{const D=Math.hypot(x1-x0,z1-z0),n=Math.ceil(D/.5);let a=null;for(let j=0;j<=n;j++){const p=W2(x0+(x1-x0)*j/n,z0+(z1-z0)*j/n),v=at(...p),ok=j<n&&!(v&(ROAD|BLD|WALL));if(ok&&!a)a=p;if(!ok&&a){if(Math.hypot(p[0]-a[0],p[1]-a[1])>.7)walls.push([...a,...p,t,sd]);a=null}}for(let j=0;j<=n;j++){const p=W2(x0+(x1-x0)*j/n,z0+(z1-z0)*j/n);put(...p,WALL)}};
  if(f>=.8){const g=[];if(gate)g.push([en-.86,en+.86]);else if(road)g.push([en-.8,en+.8]);if(park)g.push([pk-1.5,pk+1.5]);g.sort((a,b)=>a[0]-b[0]);let x=L;for(const[a,z]of g){if(a-x>.7)run(x,F,a,F,st);x=Math.max(x,z)}if(R-x>.7)run(x,F,R,F,st)}
  if(l>=.7)run(L,F,L,K,16);if(r>=.7)run(R,F,R,K,16);if(bk>=.7)run(L,K,R,K,16);
  const tr=(x,z,k,s)=>{const q=W2(x,z);if(at(...q)&(ROAD|BLD|TREE))return;trees.push([...q,k,s]);put(...q,TREE)};
  if(f>2.1&&rnd()<.62){const x=park>0?L+1:park<0?R-1:rnd()<.5?L+1:R-1;if(Math.abs(x-en)>1.5)tr(x,F-1.1,rnd()<.62?1:rnd()<.5?5:2,.55+rnd()*.35)}
  if(bk>1.8&&rnd()<.4)tr(rnd()<.5?L+1:R-1,K+1,rnd()<.45?3:1,.5+rnd()*.35);
  if(!side&&l>1.7&&rnd()<.3)tr(L+.8,(rnd()-.5)*d*.7,rnd()<.4?3:1,.5+rnd()*.25);
  if(park&&rnd()<.66){const q=W2(pk,F-3.1);props.push(['car',...q,an+Math.PI/2])}
  if(gate&&f>2&&rnd()<.25){const x=en+(en>0?-1.6:1.6),q=W2(x,d/2+.6);if(Math.abs(x)<w/2-.6)props.push(['bike',...q,an])}
  if(b.k===0&&road&&rnd()<.012&&f<2){const q=W2(-en*.8,d/2+.45);if(!(at(...q)&(ROAD|BLD)))props.push(['vend',...q,an+Math.PI/2,0])}}
for(const b of B){b.front=-1;if(!b.r||b.k===7)continue;const[cx,cz,an,w,d]=b.r[0],c=Math.cos(an),s=Math.sin(an);
  const sides=[[0,1,w,d],[1,0,d,w],[0,-1,w,d],[-1,0,d,w]];let bestd=9;
  sides.forEach(([nx,nz,L,D],i)=>{const ox=nx*c-nz*s,oz=nx*s+nz*c;for(let q=.6;q<9;q+=.4){const x=cx+ox*(D/2+q),z=cz+oz*(D/2+q),v=at(x,z);if(v&BLD&&q>1)break;if(v&ROAD){if(q<bestd){bestd=q;b.front=i}break}}});
  if(b.k===0){houseLot(b);continue}
  if(b.k===0&&b.h>4.6&&b.h<7.6&&Math.min(w,d)>=5.7&&rnd()<.76){ // smaller upper floor on a wide lower roof: insets for +z,+x,-z,-x
    const cut=(L,a)=>{const mx=L-3.9;if(mx<.9)return[0,0];const t=Math.min(mx,L*(.2+rnd()*.17));return t<.9?[0,0]:t<2||rnd()<.45?(rnd()<a?[t,0]:[0,t]):[t*.5,t*.5]};
    const zc=cut(d,b.front===0?.85:b.front===2?.15:.5),xc=cut(w,b.front===1?.85:b.front===3?.15:.5),q=[zc[0],xc[0],zc[1],xc[1]];if(q.some(v=>v>0)){b.up=[...q,b.front>=0&&rnd()<.5?1:0];b.h=6.2}}
  if(b.k!==0&&b.k!==2)continue;const style=rnd()*.62+(rnd()<.38?.38:0);const wh=rnd();
  sides.forEach(([nx,nz,L,D],i)=>{const ox=nx*c-nz*s,oz=nx*s+nz*c,tx=-oz,tz=ox;let dist=0,road=0;for(let q=.8;q<7;q+=.4){const v=at(cx+ox*(D/2+q),cz+oz*(D/2+q));if(v&(ROAD|BLD|WAT|WALL)){dist=q;road=v&ROAD;break}}
    if(!dist)dist=2.6;let off=road?dist-.45:Math.min(dist/2,2.4);if(off<.75||(!road&&rnd()<.3))return;
    let run=null,gate=i===b.front?(rnd()-.5)*L*.7:99,car=i===b.front&&rnd()<.55?3.1:1.5;const flush=()=>{if(run&&run.n>2)walls.push([run.a,run.b,run.c,run.d,b.k===2?15:style<.42?0:style<.58?1:style<.76?2:style<.9?3:4,wh]);run=null};
    for(let u=-L/2-1.6;u<=L/2+1.6;u+=.5){const x=cx+ox*(D/2+off)+tx*u,z=cz+oz*(D/2+off)+tz*u;if(clear(x,z)&&!(at(x,z)&WALL)&&Math.abs(u-gate)>car){run?(run.c=x,run.d=z,run.n++):run={a:x,b:z,c:x,d:z,n:0}}else flush()}flush();
    for(let u=-L/2;u<=L/2;u+=.5)put(cx+ox*(D/2+off)+tx*u,cz+oz*(D/2+off)+tz*u,WALL);
    if(road&&car>3){const x=cx+ox*(D/2+off-2.3)+tx*gate,z=cz+oz*(D/2+off-2.3)+tz*gate;if(off>4.4&&clear(x,z)&&clear(x+ox*1.8,z+oz*1.8)&&clear(x-ox*1.8,z-oz*1.8))props.push(['car',x,z,Math.atan2(oz,ox)])}
    if(b.k===0&&road&&i===b.front&&off>1){const x=cx+ox*(D/2+off)+tx*gate,z=cz+oz*(D/2+off)+tz*gate;if(clear(x,z))props.push(['entry',x,z,Math.atan2(oz,ox),off,car>3?1:0]);if(off>1.6&&rnd()<.42){const u=gate+(rnd()<.5?-1:1)*(car+.9),bx=cx+ox*(D/2+.55)+tx*u,bz=cz+oz*(D/2+.55)+tz*u;if(clear(bx,bz)&&Math.abs(u)<L/2)props.push(['bike',bx,bz,Math.atan2(tz,tx)])}}
    if(b.k===0&&off>1.15){let a=null,z0=null,best=null;for(let u=-L/2-.6;u<=L/2+.61;u+=.4){const f=q=>clear(cx+ox*(D/2+q)+tx*u,cz+oz*(D/2+q)+tz*u);const ok=Math.abs(u-gate)>car+.1&&f(.45)&&f(off*.55)&&f(off-.15);if(ok){if(a===null)a=u;z0=u;if(!best||z0-a>best[1]-best[0])best=[a,z0]}else a=null}
      if(best&&best[1]-best[0]>1.1){const[u0,u1]=best,ln=u1-u0,um=(u0+u1)/2;props.push(['yard',cx+ox*D/2+tx*um,cz+oz*D/2+tz*um,Math.atan2(oz,ox),off-.1,ln]);
        const add=(u,q,k,sc)=>{const x=cx+ox*(D/2+q)+tx*u,z=cz+oz*(D/2+q)+tz*u;if(!clear(x,z)||at(x,z)&TREE)return;trees.push([x,z,k,sc]);put(x,z,TREE);if(k===4&&sc>.85&&rnd()<.3)trees.push([x,z,7,sc])};
        if(road||rnd()<.5)for(let u=u0+.4+rnd()*.5;u<u1-.2;u+=(road?1.05:1.5)+rnd()*1.7){const t=rnd(),wide=off>2.3;add(u,off-.72-rnd()*.15,wide&&t<.2?1:t<.33&&off>1.9?3:wide&&t<.42?2:4,wide&&t<.2?.7+rnd()*.35:t<.33?.42+rnd()*.25:.75+rnd()*.75)}
        if(off>2&&road)for(const u of[u0+.35,u1-.35])if(rnd()<.55)add(u,.75,4,.6+rnd()*.5)}}
  })}
console.log('walls',walls.length);
// trees from map
const tree=(x,z,k,s)=>{if(clear(x,z)&&!(at(x,z)&TREE)){trees.push([x,z,k,s]);put(x,z,TREE)}};
for(const n of N)if(n.t.natural==='tree')tree(...n.p,0,1.1);
for(const w of W)if(w.t.natural==='tree_row')for(let i=0;i+1<w.p.length;i++){const a=w.p[i],b=w.p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=0;q<L;q+=7)tree(a[0]+(b[0]-a[0])*q/L,a[1]+(b[1]-a[1])*q/L,rnd()<.7?0:5,1+rnd()*.25)}
for(const l of LU){const den={wood:.022,park:.0065,holy:.011,grass:.002,school:.0011,grave:.002}[l.k];if(!den)continue;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of l.ring){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}
  for(let n=(b-a)*(d-c)*den;n>0;n--){const x=a+rnd()*(b-a),z=c+rnd()*(d-c);if(!inside(l.ring,x,z))continue;if((l.k==='park'||l.k==='school')){const e=Math.min(...[2,-2].flatMap(k=>[inside(l.ring,x+k*4,z)?9:0,inside(l.ring,x,z+k*4)?9:0]));if(e&&rnd()<.7)continue}
    tree(x,z,l.k==='wood'?(rnd()<.4?3:0):l.k==='holy'?(rnd()<.45?3:rnd()<.4?2:0):rnd()<.35?5:rnd()<.8?0:4,.9+rnd()*.5)}}
// river-side cherry trees and grass
for(const ring of riverRings){let q=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(;q<L;q+=11){const x=a[0]+(b[0]-a[0])*q/L,z=a[1]+(b[1]-a[1])*q/L,s=Math.sign(area(ring)),nx=(b[1]-a[1])/L*s,nz=-(b[0]-a[0])/L*s;if(inB(x,z)&&rnd()<.6)tree(x+nx*3.2,z+nz*3.2,5,1+rnd()*.3)}q-=L}}
console.log('trees',trees.length);
{ // the avenue of trees keeps its line but leaves the road openings clear
 const open=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>108&&DR.some(d=>Math.abs((Math.abs(x)>108?z:x)-d)<4.2);
 for(const c of Object.values(DI.city))for(const[x,z,k,s]of c.t)if(!open(x,z))trees.push([x+DX,z+DZ,k,s])}
// weeds and low plants on open ground, thicker beside walls and buildings
const weeds=[];for(let n=0;n<900000&&weeds.length<150000;n++){const x=X0+rnd()*(X1-X0),z=Z0+rnd()*(Z1-Z0);if(at(x,z)&(ROAD|BLD|WAT|RAIL|WALL))continue;let e=0;for(const[a,b]of[[.8,0],[-.8,0],[0,.8],[0,-.8]])if(at(x+a,z+b)&(BLD|WALL|WAT))e=1;let q=0;for(const[a,b]of[[9,0],[-9,0],[0,9],[0,-9]])if(at(x+a,z+b)&(BLD|ROAD))q=1;if(e?rnd()<.85:q?rnd()<.3:0)weeds.push([x,z])}
console.log('weeds',weeds.length);
// ---------- poles along streets
const poles=[],links=[];
for(const r of roads){if(!['residential','unclassified','tertiary','secondary','primary'].includes(r.h)||r.bridge||r.tunnel||r.el)continue;let q=6+rnd()*18,last=null;const side=rnd()<.5?1:-1;
  for(let i=0;i+1<r.p.length;i++){const a=r.p[i],b=r.p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const nx=-(b[1]-a[1])/L*side,nz=(b[0]-a[0])/L*side;
    for(;q<L;q+=29+rnd()*6){const o=r.w/2+.45;let x=a[0]+(b[0]-a[0])*q/L+nx*o,z=a[1]+(b[1]-a[1])*q/L+nz*o;let ok=0;for(let e=0;e<5;e++){if(clear(x+nx*e*.15,z+nz*e*.15,BLD|WAT|RAIL)&&!roads.length)ok=1;if(!(at(x,z)&(BLD|WAT|RAIL|ROAD))){ok=1;break}x+=nx*.25;z+=nz*.25}
      if(!ok||!inB(x,z)||poles.some(p=>Math.abs(p[0]-x)<9&&Math.hypot(p[0]-x,p[1]-z)<9)){continue}
      poles.push([x,z,Math.atan2(b[1]-a[1],b[0]-a[0]),rnd()]);if(last!==null)links.push([last,poles.length-1]);last=poles.length-1}q-=L}}
{const o=poles.length;for(const p of DI.net.poles)poles.push([p[0]+DX,p[1]+DZ,p[2],p[3]]);for(const[a,b]of DI.net.links)links.push([a+o,b+o])}
console.log('poles',poles.length);
// ---------- props from map nodes
const roadDir=(x,z)=>{let b=null;for(const r of roads){if(['footway','path','steps','cycleway','service'].includes(r.h))continue;for(let i=0;i+1<r.p.length;i++){const a=r.p[i],c=r.p[i+1];if(Math.min(a[0],c[0])-9>x||Math.max(a[0],c[0])+9<x||Math.min(a[1],c[1])-9>z||Math.max(a[1],c[1])+9<z)continue;const dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(!b||d<b.d-.01)b={d,an:Math.atan2(dz,dx),r}}}return b};
const marks=[];// crosswalk [x,z,ang,w], stop
for(const n of N){const t=n.t,[x,z]=n.p;const K=t.highway==='traffic_signals'?'signal':t.highway==='crossing'?'zebra':t.highway==='stop'?'stop':t.highway==='bus_stop'?'bus':t.railway==='level_crossing'?'gate':t.amenity==='vending_machine'?'vend':t.amenity==='post_box'?'post':t.amenity==='telephone'?'phone':t.amenity==='bench'?'bench':t.man_made==='ceremonial_gate'?'torii':t.railway==='train_station_entrance'?null:null;if(!K)continue;
  const d=roadDir(x,z);if(['signal','zebra','stop','gate'].includes(K)){if(!d||d.d>4)continue;props.push([K,x,z,d.an,d.r.w,t.direction==='backward'?1:0])}else props.push([K,x,z,d?d.an:0,d?d.d:0])}
for(const l of LU)if(l.k==='parking'&&l.a>120){const R=rects(l.ring);if(!R)continue;for(const[cx,cz,an,w,d]of R.r){const c=Math.cos(an),s=Math.sin(an);for(let v=-d/2+2.8;v<d/2-2;v+=(Math.round((v+d/2)/5.4)%3===1?5.4:5.6))for(let u=-w/2+1.5;u<w/2-1;u+=2.6)if(rnd()<.42){const x=cx+u*c-v*s,z=cz+u*s+v*c;if(clear(x,z,BLD|WAT|RAIL)&&clear(x-s*2,z+c*2,BLD)&&clear(x+s*2,z-c*2,BLD))props.push(['car',x,z,an+Math.PI/2])}}}
for(const b of B)if(b.k===3&&b.front>=0&&rnd()<.5){const[cx,cz,an,w,d]=b.r[0],i=b.front,n=[[0,1,d,w],[1,0,w,d],[0,-1,d,w],[-1,0,w,d]][i],c=Math.cos(an),s=Math.sin(an),ox=n[0]*c-n[1]*s,oz=n[0]*s+n[1]*c,u=(n[3]/2-1)*(rnd()<.5?1:-1),x=cx+ox*(n[2]/2+.5)-oz*u,z=cz+oz*(n[2]/2+.5)+ox*u;if(clear(x,z,ROAD|BLD))props.push(['vend',x,z,Math.atan2(oz,ox),0])}
for(const r of roads)if(['residential','unclassified'].includes(r.h))for(const q of[r.p[0],r.p.at(-1)])if((deg.get(key(q))||0)===3&&rnd()<.22)for(let a=rnd()*6.28,n=0;n<14;n++,a+=.449){const x=q[0]+Math.cos(a)*3.6,z=q[1]+Math.sin(a)*3.6;if(clear(x,z)&&inB(x,z)&&!(at(x,z)&WALL)){props.push(['mirror',x,z,Math.atan2(q[1]-z,q[0]-x)]);break}}
// ---------- ground meshes per tile and layer
const T=560,tiles={};const tkey=(x,z)=>Math.floor(x/T)+','+Math.floor(z/T);const tl=(x,z)=>{const k=tkey(x,z);return tiles[k]||(tiles[k]=Array.from({length:6},()=>({v:[],i:[]})))};
const COL={base:0,paddy:1,wood:2,parking:3,pitch:4,school:5,park:6,grass:7,holy:8,grave:9,yard:10,earth:11,lot:12,pool:13,road:14,edge:15,white:16,yellow:17,ballast:18,rail:19,canal:20,path:21,green:22,main:23};
const poly=(L,rings,col)=>{const fl=[],h=[];rings.forEach((r,n)=>{if(n)h.push(fl.length/2);for(const p of r)fl.push(p[0],p[1])});const id=earcut(fl,h);const o=fl.length/2,base=L.v.length/3;for(let i=0;i<o;i++)L.v.push(r2(fl[i*2]),r2(fl[i*2+1]),col);for(const i of id)L.i.push(base+i)};
const HX=6500;const big=[[[X0-400,Z0-400],[X1+400,Z0-400],[X1+400,Z1+400],[X0-400,Z1+400]]];
for(let x=Math.floor((X0-400)/T);x*T<X1+400;x++)for(let z=Math.floor((Z0-400)/T);z*T<Z1+400;z++){const rc=[[[x*T,z*T],[x*T+T,z*T],[x*T+T,z*T+T],[x*T,z*T+T]]];const L=tl(x*T+1,z*T+1);
  const loc=water.filter(p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p[0]){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}return b>x*T&&a<x*T+T&&d>z*T&&c<z*T+T});
  const res=loc.length?pc.difference(rc,...loc):[rc];for(const p of res)poly(L[0],p.map(r=>r===rc[0]?r:r.slice(0,-1)),0)}
const EX={x0:Math.floor((X0-400)/T)*T,x1:Math.ceil((X1+400)/T)*T,z0:Math.floor((Z0-400)/T)*T,z1:Math.ceil((Z1+400)/T)*T};
for(const k of ordr)for(const l of LU)if(l.k===k){const c=cen(l.ring);let R=[[l.ring]];try{const loc=water.filter(p=>p[0].some(q=>inside(l.ring,...q))||l.ring.some(q=>inside(p[0],...q)));if(loc.length)R=pc.difference([l.ring],...loc).map(p=>p.map(r=>r.slice(0,-1)))}catch{}for(const p of R)poly(tl(...c)[1],p,COL[k])}
const SK={};const rib=(li,p,hw,col,cap=true)=>{for(let i=0;i+1<p.length;i++){const m=[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2],k=tkey(...m);const t=SK[k]||(SK[k]=Array.from({length:6},()=>[]));tl(...m);t[li].push([p[i][0],p[i][1],p[i+1][0],p[i+1][1],hw,col+(cap&&hw>.4?100:0)])}};
for(const c of canals){rib(1,c.p,c.w/2+.35,COL.edge);rib(1,c.p,c.w/2,COL.canal)}
const flat=r=>!r.tunnel;const foot=['footway','path','steps','cycleway'];
const cut=(r)=>{const o=[];let cur=[r.p[0]];for(let i=1;i<r.p.length;i++){const up=Math.max(r.y[i-1],r.y[i])>.05;if(up){if(cur.length>1)o.push(cur);cur=[r.p[i]]}else cur.push(r.p[i])}if(cur.length>1)o.push(cur);return o};
for(const r of roads)if(flat(r)&&!foot.includes(r.h)&&r.h!=='track')for(const p of cut(r))rib(2,p,r.w/2+(r.w>6.5?1.9:.38),r.w>6.5?COL.path:COL.edge);
for(const r of roads)if(flat(r)&&(foot.includes(r.h)||r.h==='track'))for(const p of cut(r))rib(2,p,r.w/2,r.h==='track'||r.h==='path'?COL.earth:COL.path);
for(const r of roads)if(flat(r)&&!foot.includes(r.h)&&r.h!=='track')for(const p of cut(r))rib(3,p,r.w/2,r.w>6.5?COL.main:COL.road);
// lines, trimmed near junctions
const major=new Set();for(const[k,v]of deg)if(v>=3)major.add(k);
const samp=(p,step)=>{const o=[];let q=0;for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(;q<L;q+=step)o.push([a[0]+(b[0]-a[0])*q/L,a[1]+(b[1]-a[1])*q/L,(b[0]-a[0])/L,(b[1]-a[1])/L]);q-=L}return o};
const jgrid=new Map();for(const r of roads){if(foot.includes(r.h)||r.h==='track')continue;for(const q of r.p)if(major.has(key(q))){const k=Math.floor(q[0]/20)+','+Math.floor(q[1]/20);(jgrid.get(k)||jgrid.set(k,[]).get(k)).push([q[0],q[1],r.w/2])}}
const jn=(x,z,m)=>{const a=Math.floor(x/20),b=Math.floor(z/20);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of jgrid.get((a+i)+','+(b+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<q[2]+m)return true;return false};
for(const r of roads){if(!flat(r)||foot.includes(r.h)||['track','service','pedestrian'].includes(r.h)||r.w<3.9)continue;const mg=r.w>6.5?2.4:.9;for(const p of cut(r))for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;let st=null;const n=Math.max(1,Math.ceil(L/1.5));const runs=[];for(let k=0;k<=n;k++){const q=L*k/n,ok=k<n&&!jn(a[0]+dx*q,a[1]+dz*q,mg)&&!jn(a[0]+dx*(q+L/n),a[1]+dz*(q+L/n),mg);if(ok&&st===null)st=q;if(!ok&&st!==null){runs.push([st,q]);st=null}}
  const o=r.w/2-(r.w>6.5?.35:.42);for(const[u,v]of runs){if(!inB(a[0]+dx*u,a[1]+dz*u,300))continue;const seg=(u,v,o,w,c)=>rib(4,[[a[0]+dx*u-dz*o,a[1]+dz*u+dx*o],[a[0]+dx*v-dz*o,a[1]+dz*v+dx*o]],w,c,false);seg(u,v,o,.075,COL.white);seg(u,v,-o,.075,COL.white);
    if(r.w>6.5){if(!r.one&&r.h!=='tertiary')seg(u,v,0,.07,r.h==='secondary'?COL.white:COL.yellow);else for(let q=u;q<v-2;q+=8)seg(q,Math.min(v,q+4),0,.07,COL.white)}}}}
for(const p of props){const[k,x,z,an,w]=p;const c=Math.cos(an),s=Math.sin(an);if(k==='zebra'||k==='signal'&&0){for(let u=-w/2+.4;u<w/2-.2;u+=.9)rib(4,[[x-s*u-c*1.5,z+c*u-s*1.5],[x-s*u+c*1.5,z+c*u+s*1.5]],.225,COL.white,false)}
  if(k==='stop')rib(4,[[x-s*(-w/2+.5),z+c*(-w/2+.5)],[x-s*(w/2-.5),z+c*(w/2-.5)]],.2,COL.white,false)}
for(const r of rails)rib(5,r.p,1.75,COL.ballast);
{const l=DI.ground.tiles['-.5,-.5'],bin=DI.bin,box=(x0,z0,x1,z1)=>[[x0+DX,z0+DZ],[x1+DX,z0+DZ],[x1+DX,z1+DZ],[x0+DX,z1+DZ]];
 for(const li of[1,2])poly(tl(DX,DZ)[li],[box(-115,-115,115,115)],1);
 l.forEach(([n,oV,oC,ni,oI,ns,oS],li)=>{const V=new Float32Array(bin,oV,n*2),C2=new Uint8Array(bin,oC,n),S=new Int16Array(bin,oS,ns*6);
  if(li)for(let i=0;i<n;i+=4)poly(tl(DX,DZ)[li===1?2:li],[box(V[i*2],V[i*2+1],V[i*2+4],V[i*2+5])],C2[i]);
  for(let i=0;i<ns;i++){const q=S.subarray(i*6,i*6+6);rib(li,[[q[0]/50+DX,q[1]/50+DZ],[q[2]/50+DX,q[3]/50+DZ]],q[4]/100,q[5],false)}})}
// ---------- water and banks
const WL=-2.7;const wat={v:[],i:[]},bank={v:[],i:[]};
for(const p of water){const cl=pc.intersection(p,[[[EX.x0,EX.z0],[EX.x1,EX.z0],[EX.x1,EX.z1],[EX.x0,EX.z1]]]);for(const q of cl){const rg=q.map(r=>r.slice(0,-1));poly(wat,rg,0);rg.forEach(r=>{const A=Math.abs(area(r)),sg=Math.sign(area(r)),ins=A>9000?4.6:.5,n=r.length;let L=0;const off=r.map((v,i)=>{const a=r[(i+n-1)%n],b=r[(i+1)%n];let ux=v[0]-a[0],uz=v[1]-a[1],vx=b[0]-v[0],vz=b[1]-v[1];const l=Math.hypot(ux,uz)||1,m=Math.hypot(vx,vz)||1;let nx=-(uz/l+vz/m)*sg,nz=(ux/l+vx/m)*sg;const k=Math.hypot(nx,nz)||1;return[v[0]+nx/k*ins,v[1]+nz/k*ins]});
  for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],c=off[(i+1)%n],d=off[i],D=Math.hypot(b[0]-a[0],b[1]-a[1]),k=bank.v.length/5;const e=v=>v[0]<=EX.x0+.1||v[0]>=EX.x1-.1||v[1]<=EX.z0+.1||v[1]>=EX.z1-.1;if(e(a)&&e(b))continue;bank.v.push(r2(a[0]),0,r2(a[1]),r1(L),0,r2(b[0]),0,r2(b[1]),r1(L+D),0,r2(c[0]),WL,r2(c[1]),r1(L+D),1,r2(d[0]),WL,r2(d[1]),r1(L),1);bank.i.push(k,k+1,k+2,k,k+2,k+3);L+=D}})}}
// ---------- train routes
function route(name,dir){const g=new Map(),k2=p=>Math.round(p[0])+','+Math.round(p[1]);const pos=new Map();for(const r of rails)if(r.name===name)for(let i=1;i<r.p.length;i++){const a=k2(r.p[i-1]),b=k2(r.p[i]);if(a===b)continue;pos.set(a,r.p[i-1]);pos.set(b,r.p[i]);const d=Math.hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1])*(r.svc?6:1);(g.get(a)||g.set(a,[]).get(a)).push([b,d]);(g.get(b)||g.set(b,[]).get(b)).push([a,d])}
  const ks=[...pos.keys()];const f=v=>pos.get(v)[dir];const st=ks.reduce((a,b)=>f(b)<f(a)?b:a),en=ks.reduce((a,b)=>f(b)>f(a)?b:a);const D=new Map([[st,0]]),prev=new Map(),done=new Set();while(1){let u=null;for(const[k,v]of D)if(!done.has(k)&&(u===null||v<D.get(u)))u=k;if(u===null)break;done.add(u);for(const[b,d]of g.get(u)||[])if(!(D.get(b)<=D.get(u)+d)){D.set(b,D.get(u)+d);prev.set(b,u)}}
  let e=D.has(en)?en:[...D.keys()].reduce((a,b)=>f(b)>f(a)?b:a);const o=[];while(e){o.push(pos.get(e));e=prev.get(e)}return o.reverse().map(p=>[r1(p[0]),r1(p[1])])}
const routes=[route('東武伊勢崎線',1),route('東武野田線',0)];console.log('routes',routes.map(r=>r.length+' '+r[0]+' > '+r.at(-1)));
// ---------- bake
const BC=1.5,bw=Math.ceil((X1-X0+60)/BC),bh=Math.ceil((Z1-Z0+60)/BC),bx=X0-30,bz=Z0-30,H=new Float32Array(bw*bh);
const lift=b=>b.k===0||b.k===6?1.0:b.k===1?.2:.4;
for(const b of B){fillPoly(b.ring,k=>H[k]=Math.max(H[k],b.up?3.3:b.h+lift(b)),BC,bx,bz,bw,bh);if(b.up){const[cx,cz,an,w,d]=b.r[0],[a,e,f,g]=b.up,c=Math.cos(an),s=Math.sin(an);const q=[[-w/2+g,-d/2+f],[w/2-e,-d/2+f],[w/2-e,d/2-a],[-w/2+g,d/2-a]].map(([u,v])=>[cx+u*c-v*s,cz+u*s+v*c]);fillPoly(q,k=>H[k]=Math.max(H[k],7),BC,bx,bz,bw,bh)}}
for(const[x,z,k,s]of trees){const r=[2.6,1.5,1.4,1.7,.6,2.8,.1,.1][k]*s,h=[6.2,3.6,4.2,8,1.1,5.6,.1,.1][k]*s;fillPoly(disc([x,z],r,8),i=>H[i]=Math.max(H[i],h*.85),BC,bx,bz,bw,bh)}
for(const r of roads)if(r.el)for(let i=0;i+1<r.p.length;i++)if(r.y[i]>1)fillPoly(quad(r.p[i],r.p[i+1],r.w/2),k=>H[k]=Math.max(H[k],r.y[i]),BC,bx,bz,bw,bh);
const SUN={morning:[118,44],sunset:[262,15],night:[205,48]};const save=(a,n,q)=>sharp(Buffer.from(a.buffer),{raw:{width:bw,height:bh,channels:1}}).toColourspace('b-w').webp({quality:q}).toFile(OUT+n).then(i=>console.log(n,i.size));
let mx=0;for(const v of H)if(v>mx)mx=v;console.log('grid',bw,bh,'max',mx);
for(const[n,[az,el]]of Object.entries(SUN)){const a=az*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a),t=Math.tan(el*Math.PI/180)*BC,S=new Uint8Array(bw*bh);const m=Math.min(140,Math.ceil(30/t));for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){let s=0;for(let k=1;k<=m;k++){const x=Math.round(i+dx*k),z=Math.round(j+dz*k);if(x<0||z<0||x>=bw||z>=bh)break;const v=H[z*bw+x]-t*k;if(v>s)s=v}S[j*bw+i]=Math.min(255,Math.sqrt(s/30)*255)}await save(S,'sun-'+n+'.webp',78)}
{const S=new Uint8Array(bw*bh),D=[];for(let a=0;a<12;a++)for(const r of[1,2,3,5,8,12])D.push([Math.round(Math.cos(a/12*6.283)*r),Math.round(Math.sin(a/12*6.283)*r),r*BC]);for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){let v=0;for(let a=0;a<12;a++){let t=0;for(let k=0;k<6;k++){const[dx,dz,d]=D[a*6+k],x=i+dx,z=j+dz;if(x<0||z<0||x>=bw||z>=bh)continue;const q=H[z*bw+x]/d;if(q>t)t=q}v+=1-t/Math.sqrt(1+t*t)}S[j*bw+i]=v/12*255}await save(S,'sky.webp',80)}
// ---------- write
const CH=160,ch={};const cell=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);return ch[k]||(ch[k]={b:[],w:[],t:[],p:[]})};
B.forEach((b,i)=>{const o=[b.k,r1(b.h),b.front,b.r?b.r.flatMap(q=>[r2(q[0]),r2(q[1]),Math.round(q[2]*1e4)/1e4,r2(q[3]),r2(q[4])]):null];if(!b.r)o.push(b.ring.flatMap(p=>[r2(p[0]),r2(p[1])]));else if(b.M)o.push(null,b.M);cell(...b.c).b.push(o)});
for(const w of walls)cell((w[0]+w[2])/2,(w[1]+w[3])/2).w.push([r2(w[0]),r2(w[1]),r2(w[2]),r2(w[3]),w[4],r2(w[5])]);
for(const t of trees)cell(t[0],t[1]).t.push([r1(t[0]),r1(t[1]),t[2],r2(t[3])]);
for(const[x,z]of weeds){const i=Math.floor(x/CH),j=Math.floor(z/CH),c=cell(x,z);(c.g||(c.g=[])).push(Math.round((x-i*CH)*10),Math.round((z-j*CH)*10))}
for(const c of Object.values(DI.city)){
 for(const b of c.b){const[x,z,...q]=b[3],o=[...b];o[3]=[x+DX,z+DZ,...q];if(o[5])o[5]={...o[5],seed:[x,z]};cell(x+DX,z+DZ).b.push(o)}
 for(const w of c.w)cell((w[0]+w[2])/2+DX,(w[1]+w[3])/2+DZ).w.push([r2(w[0]+DX),r2(w[1]+DZ),r2(w[2]+DX),r2(w[3]+DZ),w[4],r2(w[5])]);
 for(const p of c.p)cell(p[1]+DX,p[2]+DZ).p.push([p[0],r2(p[1]+DX),r2(p[2]+DZ),r2(p[3]),p[0]==='car'?p[1]*13+p[2]*7|0:p[4],p[5]])}
for(const p of props)cell(p[1],p[2]).p.push([p[0],r2(p[1]),r2(p[2]),r2(p[3]||0),r1(p[4]||0),p[5]||0]);
fs.writeFileSync(OUT+'city.json',JSON.stringify(ch));
{const parts=[],hdr={ext:EX,WL,T,tiles:{}};let off=0;const add=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);const o=off;parts.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){parts.push(Buffer.alloc(pad));off+=pad}return o};
 for(const[k,ls]of Object.entries(tiles)){const e=[];for(let i=0;i<6;i++){const l=ls[i],n=l.v.length/3,xz=new Float32Array(n*2),c=new Uint8Array(n);for(let j=0;j<n;j++){xz[j*2]=l.v[j*3];xz[j*2+1]=l.v[j*3+1];c[j]=l.v[j*3+2]}const s=SK[k]?.[i]||[],[tx,tz]=k.split(',').map(v=>(+v+.5)*T),S=new Int16Array(s.length*6);s.forEach((q,j)=>{S.set([(q[0]-tx)*50,(q[1]-tz)*50,(q[2]-tx)*50,(q[3]-tz)*50,q[4]*100,q[5]].map(v=>Math.max(-32767,Math.min(32767,Math.round(v)))),j*6)});
   e.push(n||s.length?[n,n?add(xz):0,n?add(c):0,l.i.length,n?add(Uint32Array.from(l.i)):0,s.length,s.length?add(S):0]:0)}hdr.tiles[k]=e}
 fs.writeFileSync(OUT+'ground.bin',Buffer.concat(parts));fs.writeFileSync(OUT+'ground.json',JSON.stringify({...hdr,water:wat,bank}))}
const decks=[];for(const r of roads)if(r.el&&!r.tunnel)for(let i=0;i+1<r.p.length;i++)if(Math.max(r.y[i],r.y[i+1])>.05&&inB(...r.p[i],200))decks.push([r1(r.p[i][0]),r1(r.p[i][1]),r2(r.y[i]),r1(r.p[i+1][0]),r1(r.p[i+1][1]),r2(r.y[i+1]),r.w]);
const bridges=[];for(const r of roads)if(r.bridge&&!r.el&&r.w>1.2)for(let i=0;i+1<r.p.length;i++)bridges.push([r2(r.p[i][0]),r2(r.p[i][1]),r2(r.p[i+1][0]),r2(r.p[i+1][1]),r.w+(r.w>6.5?3.8:.6)]);
for(const r of rails)if(r.bridge)for(let i=0;i+1<r.p.length;i++)bridges.push([r2(r.p[i][0]),r2(r.p[i][1]),r2(r.p[i+1][0]),r2(r.p[i+1][1]),3.8]);
const names=[];for(const n of [...N,...W.filter(w=>w.ring&&w.t.name&&(w.t.amenity||w.t.leisure==='park')).map(w=>({t:w.t,p:cen(w.ring)}))]){const t=n.t;if(!t.name||!inB(...n.p))continue;const k=t.railway==='station'?'station':t.amenity==='school'?'school':t.amenity==='place_of_worship'&&/神社|寺$|院$/.test(t.name)?'shrine':t.leisure==='park'?'park':t.amenity==='townhall'&&/市役所$/.test(t.name)?'hall':null;if(k)names.push([k,t.name,r1(n.p[0]),r1(n.p[1]),t['name:en']||''])}
const rname=roads.filter(r=>r.name&&!foot.includes(r.h)).map(r=>[r.name,r.p.flatMap(q=>[r1(q[0]),r1(q[1])]),r.w]);
fs.writeFileSync(OUT+'net.json',JSON.stringify({bake:{x:bx,z:bz,w:bw*BC,h:bh*BC,c:BC},sun:SUN,bounds:[X0,Z0,X1,Z1],poles:poles.map(p=>p.map(r2)),links,decks,bridges,rails:rails.map(r=>[r.p.flatMap(q=>[r2(q[0]),r2(q[1])]),r.svc?1:0]),plats:plats.map(p=>p.ring.flatMap(q=>[r2(q[0]),r2(q[1])])),routes,names,rname:[...rname,...DI.net.rname.map(([n,p,w])=>[n,p.map((v,i)=>v+(i%2?DZ:DX)),w])],district:{x:DX,z:DZ,places:DI.places.map(p=>({...p,x:p.x+DX,z:p.z+DZ})),starter:{...DI.starter,x:DI.starter.x+DX,z:DI.starter.z+DZ,hx:DI.starter.hx+DX,hz:DI.starter.hz+DZ}},cars:roads.filter(r=>['trunk','primary'].includes(r.h)&&!r.el&&!r.tunnel).map(r=>[r.p.flatMap(q=>[r1(q[0]),r1(q[1])]),r.w,r.one?1:0])}));
for(const f of fs.readdirSync(OUT))console.log(f,(fs.statSync(OUT+f).size/1e6).toFixed(2)+'MB');
console.log(names.length,names.filter(n=>n[0]!=='park').map(n=>n[0]+':'+n[1]+'@'+Math.round(n[2])+','+Math.round(n[3])).join(' '));

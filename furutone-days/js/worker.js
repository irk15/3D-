// Builds 160 m blocks of town: detailed ("near") and simple ("far") meshes from the map data.
const CH=160,Q=180;let city,net,stat={},featured=null;
const L={plain:0,plaster:1,lap:2,clad:3,concrete:4,block:5,wood:6,kawara:7,slate:8,metal:9,glass:10,shutter:11,door:12,corr:13,brick:14,hedge:15,face:16,grille:17,flats:18,ac:19};
class Mesh{constructor(cx,cz){this.cx=cx;this.cz=cz;this.n=0;this.P=new Int16Array(4096*4);this.N=new Int8Array(4096*4);this.C=new Uint8Array(4096*4);this.sg=[];this.wire=[];this.lamps=[]}
  room(k){if((this.n+k)*4>this.P.length)for(const a of['P','N','C']){const o=this[a];this[a]=new o.constructor(o.length*2);this[a].set(o)}}
  v(p,n,c,l,ao,e){const i=this.n++*4;this.P[i]=(p[0]-this.cx)*Q;this.P[i+1]=p[1]*Q;this.P[i+2]=(p[2]-this.cz)*Q;this.P[i+3]=ao*32000;this.N[i]=n[0]*127;this.N[i+1]=n[1]*127;this.N[i+2]=n[2]*127;this.N[i+3]=e;this.C[i]=c[0];this.C[i+1]=c[1];this.C[i+2]=c[2];this.C[i+3]=l}
  q(a,b,c,d,n,col,l=0,a0=1,a1=a0,e=0){this.room(4);this.v(a,n,col,l,a0,e);this.v(b,n,col,l,a0,e);this.v(c,n,col,l,a1,e);this.v(d,n,col,l,a1,e)}
  out(){const n=this.n;return{P:this.P.slice(0,n*4),N:this.N.slice(0,n*4),C:this.C.slice(0,n*4),n,sg:new Float32Array(this.sg),wire:new Float32Array(this.wire),lamps:this.lamps,cx:this.cx,cz:this.cz}}}
const rng=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hx=h=>[h>>16&255,h>>8&255,h&255],mul=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k))),pick=(r,a)=>a[r()*a.length|0];
const WALLS=[0xfff5e5,0xfaf6ec,0xf3e7cf,0xffeaca,0xe4eee8,0xfce3bc,0xffeadd,0xf7f4ee,0xf0efe8,0xf2e2a8,0xdbe5e8,0xf9d9be,0xfffbf1,0xf9f5ea,0xf0ddba].map(hx),ROOFS=[0xb75748,0x457ab4,0x986350,0x527a7a,0x655c79,0xa76043,0x8e5046,0x527795].map(hx),WOODS=[0x7a5638,0x5e4634,0x8d6a48].map(hx),SASH=[[232,234,232],[196,200,202],[92,78,66]],PAL=[0xd9583b,0x2f7a68,0xe8a63a,0x3c6fa8,0xb8455a,0x5b7f3a,0xf0ead8,0x41506a].map(hx),FUTON=[[250,246,240],[244,190,196],[176,208,236],[250,226,160],[200,226,190]];
const DK=[58,52,50],CON=[190,186,178],WH=[240,238,232];
const frame=(cx,cz,an)=>{const c=Math.cos(an),s=Math.sin(an),f=(x,y,z)=>[cx+x*c-z*s,y,cz+x*s+z*c];f.n=(x,y,z)=>[x*c-z*s,y,x*s+z*c];f.c=c;f.s=s;f.cx=cx;f.cz=cz;f.an=an;return f};
function box(m,f,x0,x1,y0,y1,z0,z1,col,l=0,skip='',a=1,e=0){const p=f;
  if(!skip.includes('f'))m.q(p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1),f.n(0,0,1),col,l,a,1,e);if(!skip.includes('b'))m.q(p(x1,y0,z0),p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0),f.n(0,0,-1),col,l,a,1,e);
  if(!skip.includes('r'))m.q(p(x1,y0,z1),p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1),f.n(1,0,0),col,l,a,1,e);if(!skip.includes('l'))m.q(p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1),p(x0,y1,z0),f.n(-1,0,0),col,l,a,1,e);
  if(!skip.includes('t'))m.q(p(x0,y1,z1),p(x1,y1,z1),p(x1,y1,z0),p(x0,y1,z0),[0,1,0],col,l,1,1,e);if(!skip.includes('u')&&y0>.3)m.q(p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1),p(x0,y0,z1),[0,-1,0],col,l,.7,.7,e)}
function rod(m,a,b,r0,r1,col,l=0,k=5){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],D=Math.hypot(...d)||1;d.forEach((v,i)=>d[i]=v/D);const u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];let s=[u[1]*d[2]-u[2]*d[1],u[2]*d[0]-u[0]*d[2],u[0]*d[1]-u[1]*d[0]];const S=Math.hypot(...s);s=s.map(v=>v/S);const t=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];
  const w=i=>{const c=Math.cos(i/k*6.2832),e=Math.sin(i/k*6.2832);return[0,1,2].map(j=>s[j]*c+t[j]*e)},p=(o,n,r)=>o.map((v,j)=>v+n[j]*r);for(let i=0;i<k;i++){const n=w(i),n2=w(i+1);m.q(p(a,n,r0),p(a,n2,r0),p(b,n2,r1),p(b,n,r1),w(i+.5),col,l)}}
// a face frame: x along the wall, z out of it
const side=(f,i,w,d)=>{const an=[0,-Math.PI/2,Math.PI,Math.PI/2][i],len=i%2?d:w,o=i%2?w/2:d/2,c=f(i===1?o:i===3?-o:0,0,i===0?o:i===2?-o:0);const g=frame(c[0],c[2],f.an+an);g.len=len;g.out=g.n(0,0,1);return g};
const uv=(i)=>{const u=(i%4)*.25,v=1-Math.floor(i/4)*.0625;return[u,v-.0625,u+.25,v]},uvS=i=>[i*.125,0,i*.125+.125,.25];
function sign(m,f,x0,x1,y0,y1,z,r){const a=f(x0,y0,z),b=f(x1,y0,z),c=f(x1,y1,z),d=f(x0,y1,z),n=f.n(0,0,1);for(const[p,u,v]of[[a,r[0],r[1]],[b,r[2],r[1]],[c,r[2],r[3]],[a,r[0],r[1]],[c,r[2],r[3]],[d,r[0],r[3]]])m.sg.push(p[0]-m.cx,p[1],p[2]-m.cz,u,v,n[0],n[2])}
function roof(m,f,w,d,h,type,pitch,col,l,wall,wl,near,ov=.5){ // f centred on the rectangle
  const long=w>=d,g=long?f:frame(f.cx,f.cz,f.an+Math.PI/2),W=(long?w:d)/2,D=(long?d:w)/2,o=ov,th=near?.15:0,rise=Math.min(D*pitch,type==='temple'?4.2:2.7),dr=o*rise/D,p=(x,y,z)=>g(x,y+h,z);
  if(type==='flat'){const e=.35;m.q(p(-W,.02,D),p(W,.02,D),p(W,.02,-D),p(-W,.02,-D),[0,1,0],[170,168,160],L.concrete,.92);if(near){box(m,g,-W-.05,W+.05,h-.15,h+e,D-.12,D+.05,mul(wall,.94),0);box(m,g,-W-.05,W+.05,h-.15,h+e,-D-.05,-D+.12,mul(wall,.94),0);box(m,g,W-.12,W+.05,h-.15,h+e,-D,D,mul(wall,.94),0);box(m,g,-W-.05,-W+.12,h-.15,h+e,-D,D,mul(wall,.94),0)}return}
  const hip=type==='hip'||type==='temple',R=hip?Math.max(0,W-D*(type==='temple'?.75:1)):W+(ov*.7),nl=Math.hypot(rise,D),sn=[0,D/nl,rise/nl];const ex=hip?W+o:W+ov*.7;
  for(const s of[1,-1]){const A=p(-ex*s,-dr+th,(D+o)*s),B=p(ex*s,-dr+th,(D+o)*s),C=p(R*s,rise+th,0),E=p(-R*s,rise+th,0);
    if(type==='temple'&&near){const k=.42,mz=D*k,my=rise*(1-k)*.8,mx=ex+(R-ex)*(1-(mz/(D+o))),a=p(-mx*s,my+th,mz*s),b=p(mx*s,my+th,mz*s);m.q(A,B,b,a,g.n(0,.9,.43*s),col,l,.9,1);m.q(a,b,C,E,g.n(0,.78,.62*s),col,l,1,1)}else m.q(A,B,C,E,g.n(0,sn[1],sn[2]*s),col,l,.94,1);
    if(near){m.q(p(-ex*s,-dr,(D+o)*s),p(ex*s,-dr,(D+o)*s),B,A,g.n(0,0,s),mul(col,.7),0);m.q(p(-ex*s,-dr,(D+o)*s),p(ex*s,-dr,(D+o)*s),p(ex*s,-.02,(D-.02)*s),p(-ex*s,-.02,(D-.02)*s),[0,-1,0],mul(wall,.8),0,.62,.5);
      if(type!=='temple')rod(m,p(-ex,-dr-.02,(D+o+.05)*s),p(ex,-dr-.02,(D+o+.05)*s),.055,.055,[210,208,200],0,4)}
    if(hip){const a=p(ex*s,-dr+th,(D+o)*s),b=p(ex*s,-dr+th,-(D+o)*s),c=p(R*s,rise+th,0),q=ex-R||1,nn=Math.hypot(rise,q);m.q(a,b,c,c,g.n(rise/nn*s,q/nn,0),col,l,.94,1);if(near){m.q(p(ex*s,-dr,(D+o)*s),p(ex*s,-dr,-(D+o)*s),b,a,g.n(s,0,0),mul(col,.7),0);m.q(p(ex*s,-dr,(D+o)*s),p(ex*s,-dr,-(D+o)*s),p(W*s,-.02,-D*s),p(W*s,-.02,D*s),[0,-1,0],mul(wall,.8),0,.62,.5)}}
    else{m.q(p(W*s,0,D*s),p(W*s,0,-D*s),p(W*s,rise,0),p(W*s,rise,0),g.n(s,0,0),wall,wl,.9,.75);if(near){for(const t of[1,-1])m.q(p(ex*s,-dr,(D+o)*t),p(ex*s,rise,0),p(ex*s,rise+th,0),p(ex*s,-dr+th,(D+o)*t),g.n(s,0,0),mul(col,.72),0);if(D>2){const y=h+rise*.42;box(m,frame(...[g(W*s,0,0)[0],g(W*s,0,0)[2]],g.an+(s>0?-Math.PI/2:Math.PI/2)),-.25,.25,y,y+.35,0,.05,[120,112,104],L.grille,'b')}}}}
  if(near&&(l===L.kawara||l===L.slate)){const rh=l===L.kawara?.24:.09,rw=l===L.kawara?.13:.09;box(m,g,-R-.03,R+.03,h+rise+th-.04,h+rise+th+rh,-rw,rw,mul(col,.86),0);if(l===L.kawara)for(const s of[1,-1])box(m,g,(R+.03)*s-.09,(R+.03)*s+.09,h+rise+th-.1,h+rise+th+rh+.16,-.19,.19,mul(col,.8),0);if(hip)for(const s of[1,-1])for(const t of[1,-1])rod(m,p(R*s,rise+th+.05,0),p(ex*s,-dr+th+.05,(D+o)*t),.1,.09,mul(col,.86),0,4)}}
function win(m,g,x,y,w,h,r,o={}){const s=o.sash||SASH[0],t=.055,z=.07,e=1+(r()*120|0);m.q(g(x-w/2,y,.035),g(x+w/2,y,.035),g(x+w/2,y+h,.035),g(x-w/2,y+h,.035),g.out,[96,126,148],L.glass,.9,.8,e);
  box(m,g,x-w/2-t,x+w/2+t,y+h,y+h+t,0,z,s,0,'b');box(m,g,x-w/2-t,x+w/2+t,y-t,y,0,z+.03,s,0,'b');box(m,g,x-w/2-t,x-w/2,y,y+h,0,z,s,0,'btu');box(m,g,x+w/2,x+w/2+t,y,y+h,0,z,s,0,'btu');if(w>.8)box(m,g,x-.03,x+.03,y,y+h,.02,z-.01,s,0,'btu');
  if(o.case&&w>1.2){const a=x+(o.case)*(w/2+.42);box(m,g,a-.36,a+.36,y-.05,y+h+.1,0,.15,o.col,L.shutter,'b')}
  if(o.hood){box(m,g,x-w/2-.25,x+w/2+.25,y+h+.16,y+h+.23,0,.5,o.hood,0,'b')}
  if(o.bars)for(let q=-w/2+.12;q<w/2;q+=.13)box(m,g,x+q-.012,x+q+.012,y-.05,y+h+.05,.12,.145,s,0,'btu')}
const inR=(R,x,z,y,skip)=>R.some((q,i)=>{if(i===skip||q.h<y)return false;const dx=x-q.f.cx,dz=z-q.f.cz,u=dx*q.f.c+dz*q.f.s,v=-dx*q.f.s+dz*q.f.c;return Math.abs(u)<q.w/2+.05&&Math.abs(v)<q.d/2+.05});
function wallsOf(m,f,w,d,h,col,l,near,c2,l2,split){for(let i=0;i<4;i++){const g=side(f,i,w,d),a=g.len/2,s=(y0,y1,a0,a1,c,ly)=>m.q(g(-a,y0,0),g(a,y0,0),g(a,y1,0),g(-a,y1,0),g.out,c,ly,a0,a1);if(!near){s(0,h,.86,.95,col,l);continue}
    s(0,.32,.66,.78,[158,154,148],L.concrete);const lo=split||h;s(.32,Math.min(lo,1.4),.8,1,split?c2:col,split?l2:l);if(split){s(1.4,split,1,1,c2,l2);s(split,h-.6,1,1,col,l)}else if(h>2)s(1.4,h-.6,1,1,col,l);if(h>2)s(h-.6,h,1,.7,col,l)}}
// lean-to roof running round the ground floor, up to the walls of a smaller upper floor
function apron(m,f,w,d,up,y,rise,col,l,wall,near){const[a,e,b,g]=up,o=.6,th=near?.13:0,pt=(x,Y,z)=>f(x,Y,z),X0=-w/2,X1=w/2,Z0=-d/2,Z1=d/2,x0=X0+g,x1=X1-e,z0=Z0+b,z1=Z1-a;
  const s=[[a,[X0,Z1],[X1,Z1],[x1,z1],[x0,z1],0,1],[e,[X1,Z1],[X1,Z0],[x1,z0],[x1,z1],1,0],[b,[X1,Z0],[X0,Z0],[x0,z0],[x1,z0],0,-1],[g,[X0,Z0],[X0,Z1],[x0,z1],[x0,z0],-1,0]];
  const O=[a,e,b,g].map(v=>v>0?o:.12),q=([x,z])=>[x+(x>0?O[1]:-O[3]),z+(z>0?O[0]:-O[2])],drop=.16;
  s.forEach(([t,A,B,C,D,nx,nz])=>{if(!t)return;const n=Math.hypot(rise,t),N=f.n(nx*rise/n,t/n,nz*rise/n),P=q(A),R=q(B);m.q(pt(P[0],y-drop+th,P[1]),pt(R[0],y-drop+th,R[1]),pt(C[0],y+rise+th,C[1]),pt(D[0],y+rise+th,D[1]),N,col,l,1,.86);if(!near)return;
    const G=f.n(nx,0,nz);m.q(pt(P[0],y-drop-.05,P[1]),pt(R[0],y-drop-.05,R[1]),pt(R[0],y-drop+th,R[1]),pt(P[0],y-drop+th,P[1]),G,[240,236,226]);m.q(pt(P[0],y-drop-.05,P[1]),pt(R[0],y-drop-.05,R[1]),pt(B[0],y+.02,B[1]),pt(A[0],y+.02,A[1]),[0,-1,0],mul(wall,.8),0,.62,.5);
    const k=.05;rod(m,pt(P[0]+nx*k,y-drop,P[1]+nz*k),pt(R[0]+nx*k,y-drop,R[1]+nz*k),.05,.05,[214,212,204],0,4);
    rod(m,pt(D[0]+nx*.05,y+rise+th+.02,D[1]+nz*.05),pt(C[0]+nx*.05,y+rise+th+.02,C[1]+nz*.05),.07,.07,mul(col,.85),0,4)});
  if(near)[[0,1],[1,2],[2,3],[3,0]].forEach(([i,j])=>{if(!s[i][0]||!s[j][0])return;const B=q(s[i][2]),C=s[i][3];rod(m,pt(B[0],y-drop+th+.03,B[1]),pt(C[0],y+rise+th+.03,C[1]),.1,.09,mul(col,.85),0,5)})}
function doorway(m,g,x,r,old,sash,wall,rc,rl,cover){const W=WOODS[r()*3|0],y=.16;box(m,g,x-1.05,x+1.05,0,y,0,1.2,[196,188,176],L.concrete,'b');box(m,g,x-.8,x+.8,0,y*.5,1.2,1.5,[186,178,166],L.concrete,'b');
  if(old){m.q(g(x-.84,y,.03),g(x+.84,y,.03),g(x+.84,2.12,.03),g(x-.84,2.12,.03),g.out,[216,214,196],0,.72,.8,40);for(let q=-.8;q<=.8;q+=.133)box(m,g,x+q-.022,x+q+.022,y,2.12,.03,.07,W,0,'btu');for(const v of[y,.95,2.06])box(m,g,x-.86,x+.86,v,v+.07,.03,.085,W,0,'b');for(const q of[-.86,0,.86])box(m,g,x+q-.05,x+q+.05,y,2.13,.03,.1,mul(W,.85),0,'btu')}
  else{const c=pick(r,[[110,72,46],[70,64,60],[140,88,54],[52,82,78]]);m.q(g(x-.52,y,.04),g(x+.42,y,.04),g(x+.42,2.25,.04),g(x-.52,2.25,.04),g.out,c,L.door,.8,.85);m.q(g(x+.48,y,.04),g(x+.76,y,.04),g(x+.76,2.25,.04),g(x+.48,2.25,.04),g.out,[150,180,190],L.glass,.8,.8,60);box(m,g,x-.6,x+.84,2.25,2.33,0,.1,sash,0,'b');box(m,g,x+.3,x+.34,.95,1.35,.04,.1,[206,200,180],0,'b')}
  box(m,g,x+1,x+1.14,1.75,1.98,0,.13,[250,240,206],0,'b',1,-1);box(m,g,x-1.12,x-1,1.3,1.5,0,.05,[74,74,72],0,'b');
  if(cover){const a=x-1.15,b=x+1.15;m.q(g(a,2.5,1.25),g(b,2.5,1.25),g(b,2.95,0),g(a,2.95,0),g.n(0,.94,.34),rc,rl,1,.85);if(near1)box(m,g,a,b,2.4,2.5,1.15,1.25,[238,234,224],0);m.q(g(a,2.42,1.2),g(b,2.42,1.2),g(b,2.5,0),g(a,2.5,0),[0,-1,0],mul(wall,.8),0,.7,.6)}
  for(const e of[-1,1])if(r()<.55){const p=x+e*1.25,z=.7+r()*.4;rod(m,g(p,0,z),g(p,.28,z),.13,.18,[186,100,66],0,7);rod(m,g(p,.28,z),g(p,.62,z),.16,.05,[88,138,70],L.hedge,6)}}
const near1=1;let LITE=0;
function shutters(m,g,x,y,w,h,c,s){if(LITE){for(const e of s){const a=x+e*(w/2+.07+w*.21),k=w*.21;m.q(g(a-k,y-.04,.05),g(a+k,y-.04,.05),g(a+k,y+h+.05,.05),g(a-k,y+h+.05,.05),g.out,c,L.shutter)}return}for(const e of s){const a=x+e*(w/2+.07+w*.21),k=w*.21;box(m,g,a-k,a+k,y-.04,y+h+.05,0,.07,mul(c,.82),0,'b');for(let v=y+.04;v<y+h-.04;v+=.15)box(m,g,a-k+.05,a+k-.05,v,v+.09,.07,.1,c,0,'bulr')}}
function curtains(m,g,x,y,w,h,r){const c=pick(r,[[250,246,234],[244,226,196],[214,230,232],[240,214,204]]),k=w*(.1+r()*.13);for(const e of[-1,1]){const a=x+e*(w/2-k/2-.03);m.q(g(a-k/2,y+.04,.037),g(a+k/2,y+.04,.037),g(a+k/2,y+h-.03,.037),g(a-k/2,y+h-.03,.037),g.out,c,0,.62,.74)}}
function legacyHouse(m,b,near){const[k,H,fr,rs,up]=b,r=rng((rs[0]*97.3+rs[1]*31.7)*10|0);const wall=pick(r,WALLS),rc=Math.hypot(rs[0]+216,rs[1]+284)<60?pick(r,ROOFS.filter(c=>c[2]>c[0])):pick(r,ROOFS),old=r()<.68,rl=old?L.kawara:r()<.7?L.slate:L.metal,tw=r(),wl=tw<.74?L.plaster:tw<.86?L.clad:L.lap,ty=r(),type=ty<.5?'hip':ty<.96||up?'gable':'flat',pitch=.42+r()*.12,sash=old?SASH[r()<.6?1:2]:SASH[r()<.75?0:2],wood=WOODS[r()*3|0];
  const acc=r()<.42?pick(r,[[226,196,130],[206,176,140],[176,140,108],[214,206,190],[190,204,196]]):null;const R=[],Y=2.78;
  for(let i=0;i<rs.length;i+=5){const w=rs[i+3],d=rs[i+4];let h=H;if(i&&(up||H>4.6&&w*d<rs[3]*rs[4]*.5&&r()<.62))h=2.95;else if(i)h=H-.12*i/5;R.push({f:frame(rs[i],rs[i+1],rs[i+2]),w,d,h,lo:0,hi:h>7.4?3:h>4.6?2:1,main:!i})}
  let wing=null;if(up){const q=R[0],[a,e,c,g]=up,w=q.w-e-g,d=q.d-a-c,o=q.f((g-e)/2,0,(c-a)/2),pos=up.slice(0,4).filter(v=>v>0),rise=Math.min(.85,Math.min(...pos)*.45+.12);q.h=Y;q.hi=1;q.rise=rise;R.push({f:frame(o[0],o[2],rs[2]),w,d,h:H,lo:1,hi:2,main:1,y:Y+rise-.1});
    const t=up[fr];if(up[4]&&t>=1.1){const G=side(q.f,fr,q.w,q.d),ww=Math.min(G.len*.5,4.6),e=(r()<.5?-1:1)*(G.len/2-ww/2),dd=t+1,z=-dd/2+.12,p=G(e,0,z);wing={s:fr,x:e,w:ww,h:Y+.02,f:frame(p[0],p[2],G.an),d:dd}}}
  const vis=near?.5:.45;
  R.forEach((q,i)=>{const{f,w,d,h}=q;
    if(q.lo){for(let s=0;s<4;s++){const g=side(f,s,w,d),a=g.len/2,S=(y0,y1,a0,a1,c,l)=>m.q(g(-a,y0,0),g(a,y0,0),g(a,y1,0),g(-a,y1,0),g.out,c,l,a0,a1);const flush=!up[s]?Y-.06:q.y;if(near&&acc)S(flush,h,.9,.86,acc,L.clad);else S(flush,h,.9,near?.86:.95,wall,near?wl:L.plaster)}
      roof(m,f,w,d,h,type,pitch,rc,rl,wall,near?wl:L.plaster,near,.62)}
    else if(q.rise){wallsOf(m,f,w,d,h,wall,near?wl:L.plaster,near);apron(m,f,w,d,up,h,q.rise,rc,rl,wall,near);if(wing){const v=wing;roof(m,v.f,v.w,v.d,v.h,'gable',.52,rc,rl,acc&&near?acc:wall,near?L.clad:L.plaster,near,.5)}}
    else{wallsOf(m,f,w,d,h,wall,near?wl:h>4.6?L.face:L.plaster,near,acc,L.clad,acc&&h>4.6?2.9:0);roof(m,f,w,d,h,Math.min(w,d)<1.6?'flat':type,pitch,rc,rl,wall,wl,near,h<3.2&&i?.35:.6);
      if(i===0&&H>4.6&&w>4&&d>4)for(let s=0;s<4;s++){const g=side(f,s,w,d),so=g.out[2]>.55;if(s!==fr&&!so)continue;const e=g.len/2+.12,D=.95;m.q(g(-e,2.6,D),g(e,2.6,D),g(e,3.02,0),g(-e,3.02,0),g.n(0,.91,.41),rc,rl,.95,.85);if(near){m.q(g(-e,2.48,D),g(e,2.48,D),g(e,2.6,D),g(-e,2.6,D),g.out,[238,234,224]);m.q(g(-e,2.48,D),g(e,2.48,D),g(e,2.72,0),g(-e,2.72,0),[0,-1,0],mul(wall,.78),0,.6,.5);rod(m,g(-e,2.47,D+.05),g(e,2.47,D+.05),.05,.05,[210,208,200],0,4);for(const q of[-1,1])m.q(g(e*q,2.48,D),g(e*q,2.72,0),g(e*q,3.02,0),g(e*q,2.6,D),g.n(q,0,0),mul(rc,.72))}}}
    if(!near)return;
    for(let s=0;s<4;s++){const g=side(f,s,w,d),south=g.out[2]>.55,n=Math.max(1,Math.round(g.len/(q.lo?2.5:2.75))),bw=g.len/n,door=i===0&&s===fr?(wing&&wing.x>0?0:wing?n-1:r()*n|0):-1;let balc=null;
      if(q.lo&&(south||s===fr)&&g.len>3.2&&r()<(south?.85:.3)){const W=r()<.35?g.len-.2:Math.min(g.len-.2,2.7+r()*1.1),x=(r()<.5?-1:1)*(g.len-.2-W)/2;if(!(wing&&wing.s===s))balc=[x,W]}
      for(let u=q.lo;u<q.hi;u++){const base=q.lo?q.y+.12:u*2.85+.16,ok=x=>{const p=g(x,0,.45);return!inR(R,p[0],p[2],base+1.5,i)&&!(q.lo&&wing&&wing.s===s&&Math.abs(g(x,0,0)[0]*g.c+g(x,0,0)[2]*g.s-(wing.f.cx*g.c+wing.f.cz*g.s))<wing.w*.36)};
        for(let j=0;j<n;j++){const x=-g.len/2+bw*(j+.5);if(!ok(x)||bw<1)continue;
          if(u===0&&j===door){doorway(m,g,x,r,old,sash,wall,rc,rl,!up&&H<4.6||up&&!up[s]);continue}
          const t=r(),ww=Math.min(1.75,bw*.68),sun=south||s===fr;
          if(balc&&u===1&&Math.abs(x-balc[0])<balc[1]/2-.5){win(m,g,x,base,ww,1.82,r,{sash});curtains(m,g,x,base,ww,1.82,r);continue}
          if(u===0&&!sun&&bw>2.1&&t>.9){box(m,g,x-.85,x+.85,.75,2.05,0,.42,mul(wall,.97),L.plaster,'b');m.q(g(x-1,2.05,.62),g(x+1,2.05,.62),g(x+1,2.42,0),g(x-1,2.42,0),g.n(0,.86,.5),rc,rl);const k=g(0,0,.42),v=frame(k[0],k[2],g.an);v.out=g.out;win(m,v,x,.95,1.4,1,r,{sash})}
          else if(u===0&&south&&t<.86&&bw>1.7){win(m,g,x,base,ww,1.95,r,{sash});curtains(m,g,x,base,ww,1.95,r);if(r()<.55)shutters(m,g,x,base,ww,1.95,old?mul(wood,1.12):mul(wall,.88),[r()<.5?1:-1].filter(()=>bw>ww*1.5+.2));if(r()<.5){const c=mul(wood,1.2);for(let e=0;e<4;e++)box(m,g,x-ww*.62,x+ww*.62,.36,.41,.14+e*.125,.25+e*.125,c,L.wood,'');for(const e of[-1,1])box(m,g,x+e*ww*.52-.04,x+e*ww*.52+.04,0,.36,.18,.6,mul(c,.75),0,'tu')}}
          else if(t<.8){const W=bw>1.9?Math.min(1.6,bw*.6):.85,y=q.lo?base+.38:base+.78;win(m,g,x,y,W,1.12,r,{sash,bars:u===0&&r()<.3});if(r()<.7)curtains(m,g,x,y,W,1.12,r);if(bw>W*1.5+.2&&r()<.4)shutters(m,g,x,y,W,1.12,old?mul(wood,1.12):mul(wall,.88),[1]);if(u===0&&!up&&old&&r()<.5)m.q(g(x-W/2-.3,y+1.3,.5),g(x+W/2+.3,y+1.3,.5),g(x+W/2+.3,y+1.5,0),g(x-W/2-.3,y+1.5,0),g.n(0,.93,.37),rc,rl)}
          else if(t<.93)win(m,g,x,(q.lo?base+.62:base+1),.62,.78,r,{sash,bars:u===0&&r()<.4});
          if(u===0&&r()<(south?.13:.24))acu(m,g,x+bw*.42,0,r)}
        if(u===1&&!q.lo&&south&&g.len>3.4&&i===0&&ok(0)&&r()<.88)balcony(m,g,0,2.72,Math.min(g.len-.3,r()<.5?g.len-.3:3.8),1.05,r,wall,old);
        if(balc&&u===1)balcony(m,g,balc[0],q.y+.06,balc[1],1.05,r,wall,r()<.4)}
      for(const e of[-1,1])if(r()<.5){const x=e*(g.len/2-.14),p=g(x,0,.45);if(!inR(R,p[0],p[2],q.lo?5:1,i))rod(m,g(x,q.lo?q.y:.05,.07),g(x,h-.12,.07),.04,.04,mul(wall,.84),0,4)}}});
  if(near&&r()<.45){const q=R.find(q=>q.lo)||R[0],x=q.w*(r()-.5)*.5,y=q.h+Math.min(q.w,q.d)/2*pitch,a=q.f(0,y-.1,0),t=[a[0],a[1]+2.1,a[2]];rod(m,a,t,.025,.02,[150,150,150],0,4);const an=2.4;for(let i=0;i<6;i++){const s=.75-i*.06,o=(i-2.5)*.24,cx=t[0]+Math.sin(an)*o,cz=t[2]+Math.cos(an)*o;rod(m,[cx+Math.cos(an)*s,t[1]-.1,cz-Math.sin(an)*s],[cx-Math.cos(an)*s,t[1]-.1,cz+Math.sin(an)*s],.012,.012,[170,170,170],0,3)}}}

// A family of original, late-Showa/early-Heisei suburban homes. Keep each real
// ground-floor footprint and facing, but distinguish the silhouettes by massing.
const NEIGHBOR_WALLS=[0xfff8e6,0xfff4dd,0xf8edcc,0xffefcf,0xf8f7ed,0xe7ebe9,0xf3e4cf,0xfff8ed,0xeceadf,0xf4e8d4].map(hx);
const NEIGHBOR_ROOFS=[0xa84940,0xb8584a,0xc26c50,0x994b42,0x3e668e,0x477bb0,0x537587,0x527965,0x676a87,0x78645b].map(hx);
const TRIM=[242,234,213], INK=[105,91,83], BLUE=[130,178,210];
function porchRoof(m,g,x,w,y,z,rise,c,near){ // small street-facing triangular canopy
  const a=x-w*.5,b=x+w*.5,top=y+rise,d=z+.08,edge=mul(c,.68);
  for(const s of[-1,1]){const e=x+s*w*.5,n=Math.hypot(w*.5,rise);
    m.q(g(e,y,d),g(e,y,0),g(x,top,0),g(x,top,d),g.n(s*rise/n,w*.5/n,0),c,L.kawara);
    if(near)m.q(g(e,y-.12,d),g(x,top-.12,d),g(x,top,d+.015),g(e,y,d+.015),g.out,edge)}
  if(near){m.q(g(a,y-.1,d),g(b,y-.1,d),g(x,top-.1,d),g(x,top-.1,d),g.out,TRIM,0,.96);
    box(m,g,a,b,y-.12,y-.02,d-.03,d+.03,INK,0,'b');
    box(m,g,x-.13,x+.13,top-.09,top+.07,0,d+.03,edge,0);}
}
function gardenWindow(m,g,x,y,w,h,r,trim,rc,opt={}){
  if(w<.55||h<.5)return;
  // Shallow recessed opening with distinct painted, timber or metal surround.
  m.q(g(x-w/2-.085,y-.085,.025),g(x+w/2+.085,y-.085,.025),g(x+w/2+.085,y+h+.085,.025),g(x-w/2-.085,y+h+.085,.025),g.out,INK,0,.9);
  win(m,g,x,y,w,h,r,{sash:trim});
  if(opt.curtain)curtains(m,g,x,y,w,h,r);
  if(opt.shade){const a=x-w/2-.15,b=x+w/2+.15;
    m.q(g(a,y+h+.07,.36),g(b,y+h+.07,.36),g(b,y+h+.22,0),g(a,y+h+.22,0),g.n(0,.92,.39),rc,L.kawara);
    box(m,g,a,b,y+h+.01,y+h+.07,.33,.39,mul(rc,.75),0,'b');}
  if(opt.shutter&&w>1){const s=opt.shutter,sw=Math.min(.34,w*.2),a=x+s*(w/2+sw/2+.13);
    box(m,g,a-sw/2,a+sw/2,y-.025,y+h+.025,.01,.10,[205,182,134],L.shutter,'b');}
}
function house(m,b,near){
  const [k,H,face,rs,existing]=b;
  if(rs.length!==5||H>7.65||rs[3]<3.05||rs[4]<3.05||rs[3]>17||rs[4]>17){legacyHouse(m,b,near);return}
  const [cx,cz,an,w,d]=rs,r=rng((Math.round(cx*113)+Math.round(cz*173))|0);
  const f=frame(cx,cz,an),front=Number.isInteger(face)&&face>=0&&face<4?face:0;
  const hero=featured&&Math.abs(cx-featured[0])<.01&&Math.abs(cz-featured[1])<.01,variant=hero?1:r()*5|0,wall=hero?hx(0xfff5dc):pick(r,NEIGHBOR_WALLS),rc=hero?hx(0xb95b4e):pick(r,NEIGHBOR_ROOFS),trim=variant===3?[179,169,150]:TRIM;
  const accent=variant===1?[230,207,154]:variant===2?[227,224,211]:variant===3?[195,209,218]:wall;
  const two=H>4.6,story=two?Math.min(2.86,H-1.8):H,roofType=variant===1||variant===3?'gable':'hip',pitch=variant===3?.48:.32+r()*.11;
  const wFront=front%2?d:w;
  let mainUpper=null,up=null,rise=0;
  if(two&&w>=4.05&&d>=4.05){
    // Setbacks are generated independently for each home, so no copied blueprint.
    const sides=[d,w,d,w],sides2=[.42,.42,.42,.42];
    for(let j=0;j<4;j++)sides2[j]=Math.min(.62+r()*.38,sides[j]*.14);
    sides2[front]=Math.min(variant===0?1.75:1.34,sides[front]*.23);
    if(variant===2)sides2[(front+1)%4]=Math.min(1.48,sides[(front+1)%4]*.23);
    const [a,e,c,g]=sides2,uw=w-e-g,ud=d-a-c,pos=f((g-e)/2,0,(c-a)/2);
    if(uw>=2.7&&ud>=2.7){up=sides2;rise=.42+r()*.1;mainUpper={f:frame(pos[0],pos[2],an),w:uw,d:ud,h:H,y:story+rise-.03}}
  }
  if(mainUpper){
    wallsOf(m,f,w,d,story,wall,L.plaster,near);
    apron(m,f,w,d,up,story,rise,rc,L.kawara,wall,near);
    const u=mainUpper;for(let s=0;s<4;s++){const g=side(u.f,s,u.w,u.d),a=g.len/2;
      m.q(g(-a,u.y,0),g(a,u.y,0),g(a,H,0),g(-a,H,0),g.out,accent,L.plaster,.92,1);}
    roof(m,u.f,u.w,u.d,H,roofType,pitch,rc,L.kawara,accent,L.plaster,near,.60);
  }else{
    wallsOf(m,f,w,d,H,wall,L.plaster,near,accent,L.clad,two&&variant===3?story:0);
    roof(m,f,w,d,H,roofType,pitch,rc,L.kawara,wall,L.plaster,near,.58);
    if(two){const g=side(f,front,w,d),a=g.len*.5+.08;
      m.q(g(-a,story-.08,.68),g(a,story-.08,.68),g(a,story+.25,0),g(-a,story+.25,0),g.n(0,.90,.44),rc,L.kawara);
      if(near)box(m,g,-a,a,story-.17,story-.08,.62,.72,TRIM,0,'b');}
  }

  // Front porch uses the correct road-facing direction. It is visible at far
  // LOD too, without a detailed mesh rebuild when walking down the lane.
  const fg=side(f,front,w,d),span=fg.len,doorX=span<4.0?0:(variant===2?1:-1)*span*.25,doorW=Math.min(2.3,span*.55);
  if(story>2.35&&variant!==4&&span>3.9){
    if(variant===1||variant===3)porchRoof(m,fg,doorX,doorW,Math.min(story-.18,2.54),.87,.28,rc,near);
    else{const a=doorX-doorW*.5,b=doorX+doorW*.5,y=Math.min(story-.26,2.53);
      m.q(fg(a,y,.8),fg(b,y,.8),fg(b,y+.21,0),fg(a,y+.21,0),fg.n(0,.97,.25),rc,L.kawara);
      if(near)box(m,fg,a,b,y-.1,y,.74,.84,TRIM,0,'b');}}
  if(!near)return;

  // The street elevation is deliberately composed instead of evenly scattering
  // windows: a recessed entry, a broad living-room slider and smaller side lights.
  for(let s=0;s<4;s++){
    const g=side(f,s,w,d),a=g.len*.5,lo=Math.min(story-.27,2.42);
    box(m,g,-a,a,.12,.3,0,.035,mul(wall,.72),L.concrete,'b');
    if(s===front){
      if(span>=3.3&&lo>2.1)doorway(m,g,doorX,r,variant!==2,trim,wall,rc,L.kawara,false);
      const wingX=-doorX*.95,roomW=Math.min(2.65,span*.40);
      if(span>=4.5&&roomW>1)gardenWindow(m,g,wingX,.46,roomW,Math.min(1.64,lo-.58),r,trim,rc,{curtain:true,shade:!mainUpper,shutter:variant===0||variant===3?(doorX<0?1:-1):0});
      if(span>=6.7){let x=doorX+(doorX<0?-.98:.98);if(Math.abs(x)<a-.55)gardenWindow(m,g,x,.92,.62,.9,r,trim,rc,{shade:true});}
      if(variant!==4&&span>4.8){const x=wingX,B=roomW*.5;
        box(m,g,x-B-.08,x+B+.08,.16,.22,.12,.48,[163,120,77],L.wood,'b');
        if(!LITE)for(let u=x-B;u<x+B;u+=.33)box(m,g,u-.012,u+.012,.22,.229,.12,.48,INK,0,'b');}
    }else{
      const n=Math.max(1,Math.floor(g.len/2.65)),bw=g.len/n;
      for(let j=0;j<n;j++){const x=-a+bw*(j+.5),wide=s===(front+2)%4||variant===2;
        gardenWindow(m,g,x,wide?.47:.9,Math.min(bw*.60,wide?1.75:1.26),wide?Math.min(1.63,lo-.51):Math.min(1.12,lo-.95),r,trim,rc,{curtain:wide,shade:!mainUpper&&r()<.45});
      }
      if(g.len>4&&r()<.65)acu(m,g,a-.63,0,r);
    }
    if(two&&s===front&&g.len>4.8)rod(m,g(a-.13,.3,.08),g(a-.13,story-.15,.08),.035,.035,INK,0,4);
  }
  if(two){const u=mainUpper||{f,w,d,y:story+.09,h:H},base=u.y+.12,wh=Math.min(1.28,H-base-.25);
    if(wh>.48)for(let s=0;s<4;s++){
      const g=side(u.f,s,u.w,u.d),a=g.len/2,isfront=s===front;
      const n=isfront&&g.len>4.8?2:Math.max(1,Math.floor(g.len/3.2));
      for(let j=0;j<n;j++){
        const x=(j+.5)*g.len/n-a,W=Math.min(isfront?2.0:1.55,g.len/n*.69);
        gardenWindow(m,g,x,base+.08,W,wh,r,trim,rc,{curtain:true,shutter:isfront&&variant===2?1:0});
      }
      if(isfront&&g.len>3.3&&variant!==4){
        const bw=Math.min(g.len-.28,variant===1?2.6:3.9),x=variant===2?(g.len-bw)*.26:0,y=base-.1,z=.8,c=trim;
        box(m,g,x-bw/2,x+bw/2,y-.14,y,0,z,wall,L.plaster,'b',.85);
        if(variant===0||variant===2){box(m,g,x-bw/2,x+bw/2,y,y+.67,z-.08,z,wall,L.plaster,'b');
          box(m,g,x-bw/2,x+bw/2,y+.67,y+.72,z-.105,z+.025,c,0);
          for(const q of[-1,1])box(m,g,x+q*bw*.5-.05,x+q*bw*.5+.05,y,y+.72,0,z,c,0);}
        else{for(const q of[-1,1])box(m,g,x+q*bw*.5-.045,x+q*bw*.5+.045,y,y+.84,0,z,c,0);
          box(m,g,x-bw/2,x+bw/2,y+.8,y+.85,z-.045,z+.04,INK,0);
          for(let v=x-bw/2+.09;v<x+bw/2;v+=.22)box(m,g,v-.015,v+.015,y+.05,y+.8,z-.012,z+.012,c,0,'tu');}
        if(!LITE&&variant===3){let x0=x-bw*.28;for(let j=0;j<2;j++){box(m,g,x0+j*.42,x0+.32+j*.42,y+.3,y+1,z+.02,z+.04,FUTON[j],0,'b');}}
      }
    }
  }
  if(!LITE&&r()<.36){const u=mainUpper||{f,w,d,h:H},ridge=u.h+Math.min(u.w,u.d)*.5*pitch+.15;
    const p=u.f(0,ridge,0),t=[p[0],ridge+1.55,p[2]];rod(m,p,t,.022,.022,INK,0,4);
    for(let j=0;j<4;j++){const k=.4-j*.045;rod(m,[t[0]-k,t[1]-j*.24,t[2]],[t[0]+k,t[1]-j*.24,t[2]],.014,.014,[130,128,123],0,3);}}
}

function acu(m,g,x,y,r){box(m,g,x-.4,x+.4,y+.12,y+.72,.12,.42,[226,224,214],0,'bu');m.q(g(x-.36,y+.16,.425),g(x+.2,y+.16,.425),g(x+.2,y+.68,.425),g(x-.36,y+.68,.425),g.out,[200,200,194],L.ac,.95);rod(m,g(x+.44,y+.3,.2),g(x+.44,y+2.1,.05),.035,.035,[214,208,194],0,4)}
function balcony(m,g,x,y,w,d,r,wall,old){const a=x-w/2,b=x+w/2,c=mul(wall,.95);box(m,g,a,b,y-.16,y,0,d,c,0,'b',.8);if(old||r()<.4){const s=[205,208,208];box(m,g,a,b,y+1.02,y+1.08,d-.06,d,s,0);for(let q=a+.05;q<b;q+=.14)box(m,g,q-.014,q+.014,y,y+1.02,d-.045,d-.018,s,0,'tub');for(const e of[a,b-.05])box(m,g,e,e+.05,y,y+1.05,0,d,s,0,'b')}else{box(m,g,a,b,y,y+.98,d-.1,d,c,L.plaster);box(m,g,a,a+.1,y,y+.98,0,d,c,L.plaster,'b');box(m,g,b-.1,b,y,y+.98,0,d,c,L.plaster,'b');box(m,g,a-.02,b+.02,y+.98,y+1.03,d-.13,d+.03,[180,180,176],0)}
  if(r()<.7){const p=y+1.75;rod(m,g(a+.3,p,d*.62),g(b-.3,p,d*.62),.02,.02,[200,205,210],0,4);let q=a+.5;while(q<b-.8){const k=.35+r()*.55;if(r()<.75)box(m,g,q,q+k,p-.55-r()*.4,p-.01,d*.62-.015,d*.62+.015,pick(r,FUTON),0);q+=k+.12}}
  if(r()<.35){const q=a+.4+r()*(w-1.6);box(m,g,q,q+1,y+.25,y+1.1,d,d+.07,pick(r,FUTON),0)}}
function flats(m,b,near){const[k,H,fr,rs]=b,r=rng((rs[0]*77+rs[1]*13)*10|0),wall=pick(r,[[226,220,206],[214,196,170],[236,232,224],[196,170,146],[206,210,208],[176,120,92]]),tile=r()<.5;
  for(let i=0;i<rs.length;i+=5){const f=frame(rs[i],rs[i+1],rs[i+2]),w=rs[i+3],d=rs[i+4],h=H-(i?.3:0),n=Math.max(1,Math.round(h/2.9)),fh=h/n;const pitched=n<=2&&r()<.7;wallsOf(m,f,w,d,h,wall,near?(tile?L.brick:L.clad):L.flats,near);roof(m,f,w,d,h,pitched?'gable':'flat',.3,pick(r,ROOFS),L.slate,wall,L.clad,near,.35);if(!near)continue;
    const S=[0,1,2,3].map(s=>side(f,s,w,d));let sun=S.reduce((a,g)=>g.len>5&&g.out[2]+g.len*.02>a.out[2]+a.len*.02?g:a,S[w>=d?0:1]);
    for(const g of S){const opp=g.out[0]*sun.out[0]+g.out[2]*sun.out[2],bays=Math.max(1,Math.round(g.len/(opp>.5?5.2:4))),bw=g.len/bays;for(let u=0;u<n;u++){const y=u*fh;
        if(opp>.5){box(m,g,-g.len/2,g.len/2,y-.12+(u?0:.12),y+.04+(u?0:.12),0,1.3,mul(wall,.92),L.concrete,'b',.8);const solid=r()<.5;if(u||1){box(m,g,-g.len/2,g.len/2,y+.04,y+1.08,1.2,1.3,solid?mul(wall,.98):[196,204,206],solid?L.plaster:L.grille)}for(let j=0;j<=bays;j++)box(m,g,-g.len/2+j*bw-.06,-g.len/2+j*bw+.06,y,y+fh-.1,0,1.3,mul(wall,.95),0,'b');
          for(let j=0;j<bays;j++){const x=-g.len/2+(j+.5)*bw;win(m,g,x-bw*.2,y+.1,Math.min(1.7,bw*.36),1.95,r);win(m,g,x+bw*.24,y+.1,Math.min(1.6,bw*.32),1.95,r);if(r()<.5)acu(m,g,x+bw*.05,y,r);if(r()<.45)box(m,g,x-1,x+.1,y+.35,y+1.16,1.3,1.37,pick(r,FUTON),0)}}
        else if(opp<-.5){box(m,g,-g.len/2,g.len/2,y-.12+(u?0:.12),y+.04+(u?0:.12),0,1.35,mul(wall,.92),L.concrete,'b',.8);if(u)box(m,g,-g.len/2,g.len/2,y+.04,y+1.12,1.27,1.35,mul(wall,.97),L.plaster);for(let j=0;j<bays;j++){const x=-g.len/2+(j+.5)*bw;m.q(g(x-.42,y+.06,.03),g(x+.42,y+.06,.03),g(x+.42,y+2.05,.03),g(x-.42,y+2.05,.03),g.out,[92,120,128],L.door,.75);win(m,g,x+1.15,y+1,.8,.9,r,{bars:1});box(m,g,x-.8,x-.62,y+.9,y+1.5,0,.12,[200,198,190],0,'b')}}
        else if(bw>1.5)for(let j=0;j<bays;j++)if(r()<.5)win(m,g,-g.len/2+(j+.5)*bw,y+1,1,1,r)}}
    if(!pitched&&n>2){box(m,f,-w*.12,w*.12,h,h+2.6,-Math.min(2.4,d*.3),Math.min(2.4,d*.3),mul(wall,.95),L.plaster);const c=f(w*.28,0,0);rod(m,[c[0],h,c[2]],[c[0],h+1.6,c[2]],1.1,1.1,[214,222,222],0,8);m.q([c[0]-.8,h+1.6,c[2]-.8],[c[0]+.8,h+1.6,c[2]-.8],[c[0]+.8,h+1.6,c[2]+.8],[c[0]-.8,h+1.6,c[2]+.8],[0,1,0],[214,222,222])}}}
function shop(m,b,near){const[k,H,fr,rs]=b,r=rng((rs[0]*57+rs[1]*19)*10|0),wall=pick(r,WALLS.concat([[186,176,160],[160,150,140]])),ac=pick(r,PAL),n=Math.max(1,Math.round(H/3.2)),fh=H/n;
  for(let i=0;i<rs.length;i+=5){const f=frame(rs[i],rs[i+1],rs[i+2]),w=rs[i+3],d=rs[i+4],h=H-(i?.25:0);wallsOf(m,f,w,d,h,wall,near?(r()<.5?L.plaster:L.clad):n>1?L.flats:L.face,near);roof(m,f,w,d,h,w*d<130&&r()<.4?'gable':'flat',.35,pick(r,ROOFS),L.kawara,wall,L.plaster,near,.35);
    for(let s=0;s<4;s++){const g=side(f,s,w,d);if(i===0&&s===(fr<0?0:fr)){if(near){const bays=Math.max(1,Math.round(g.len/2.8)),bw=g.len/bays;for(let j=0;j<bays;j++){const x=-g.len/2+(j+.5)*bw;if(r()<.16)m.q(g(x-bw*.45,.1,.05),g(x+bw*.45,.1,.05),g(x+bw*.45,2.5,.05),g(x-bw*.45,2.5,.05),g.out,[178,182,180],L.shutter,.8,.9);else win(m,g,x,.35,bw*.84,2.1,r,{sash:SASH[1]})}
          const aw=r();if(aw<.55){const N=Math.round(g.len/.6);for(let j=0;j<N;j++){const x0=-g.len/2+j*g.len/N,x1=x0+g.len/N,c=j%2?ac:[246,240,226];m.q(g(x0,2.45,1.3),g(x1,2.45,1.3),g(x1,3,.05),g(x0,3,.05),g.n(0,.9,.4),c,0,1);m.q(g(x0,2.2,1.3),g(x1,2.2,1.3),g(x1,2.45,1.3),g(x0,2.45,1.3),g.out,c,0,1)}}
          const sw=Math.min(g.len-.3,6);box(m,g,-sw/2,sw/2,3.02,3.02+Math.min(.95,H-3.05>.5?.95:.5),.02,.2,mul(ac,.9),0,'b');sign(m,g,-sw/2+.05,sw/2-.05,3.06,2.98+Math.min(.95,H-3.05>.5?.95:.5),.215,uv(r()*40|0));
          if(r()<.55&&H>5){const x=g.len/2-.3;box(m,g,x-.08,x+.08,3.3,Math.min(H,6),.05,.85,ac,0,'b');const q=frame(...[g(x+.09,0,.45)[0],g(x+.09,0,.45)[2]],g.an-Math.PI/2),q2=frame(...[g(x-.09,0,.45)[0],g(x-.09,0,.45)[2]],g.an+Math.PI/2),v=uv(r()*40|0);sign(m,q,-.38,.38,4.3,4.55,0,v);sign(m,q2,-.38,.38,4.3,4.55,0,v)}}else box(m,g,-g.len/2+.1,g.len/2-.1,2.7,3.6,0,.5,ac,0,'b')}
      if(near)for(let u=s===fr&&!i?1:0;u<n;u++){const c=Math.max(1,Math.round(g.len/3)),bw=g.len/c;for(let j=0;j<c;j++)if(r()<(u?.85:.4))win(m,g,-g.len/2+(j+.5)*bw,u*fh+1,Math.min(1.9,bw*.7),1.25,r,{sash:SASH[1]})}}}}
function school(m,b,near){const[k,H,fr,rs]=b,r=rng(rs[0]*31+rs[1]*7|0),wall=pick(r,[[236,232,220],[228,220,204],[238,236,232]]);for(let i=0;i<rs.length;i+=5){const f=frame(rs[i],rs[i+1],rs[i+2]),w=rs[i+3],d=rs[i+4],h=H-(i?.4:0),n=Math.max(1,Math.round(h/3.6)),fh=h/n;wallsOf(m,f,w,d,h,wall,near?L.concrete:L.flats,near);roof(m,f,w,d,h,'flat',0,[120,120,120],L.metal,wall,1,near);if(!near)continue;
    for(let s=0;s<4;s++){const g=side(f,s,w,d);if(g.len<7)continue;const c=Math.round(g.len/4),bw=g.len/c;for(let u=0;u<n;u++){for(let j=0;j<c;j++){const x=-g.len/2+(j+.5)*bw;win(m,g,x-bw*.21,u*fh+1,bw*.38,1.7,r,{sash:SASH[1]});win(m,g,x+bw*.21,u*fh+1,bw*.38,1.7,r,{sash:SASH[1]})}box(m,g,-g.len/2,g.len/2,u*fh+2.95,u*fh+3.08,0,.45,mul(wall,.95),0,'b')}for(let j=0;j<=c;j++){const x=-g.len/2+j*bw;box(m,g,x-.17,x+.17,0,h,0,.22,wall,L.concrete,'bt')}}
    if(!i&&w*d>500){const g=side(f,w>=d?0:1,w,d);box(m,g,-1.6,1.6,h,h+2.4,-2.5,.3,wall,L.plaster);sign(m,g,-.95,.95,h+.25,h+2.15,.32,uvS(5))}}}
function shed(m,b,near){const[k,H,fr,rs]=b,r=rng(rs[0]*91+rs[1]*17|0),big=k===5,wall=pick(r,big?[[206,210,206],[182,196,200],[214,206,186],[150,168,160]]:[[176,186,180],[210,206,190],[150,128,104],[190,196,200]]);for(let i=0;i<rs.length;i+=5){const f=frame(rs[i],rs[i+1],rs[i+2]),w=rs[i+3],d=rs[i+4];wallsOf(m,f,w,d,H,wall,L.corr,0);roof(m,f,w,d,H,big?'gable':r()<.5?'gable':'flat',.22,pick(r,[[120,132,142],[92,116,128],[150,86,66],[128,140,120]]),L.metal,wall,L.corr,near,.2);if(!near)continue;const g=side(f,fr<0?0:fr,w,d);const c=big?Math.max(1,Math.floor(g.len/6)):1,bw=g.len/c;for(let j=0;j<c;j++){const x=-g.len/2+(j+.5)*bw,ww=Math.min(bw*.75,big?4:2.4);m.q(g(x-ww/2,.05,.05),g(x+ww/2,.05,.05),g(x+ww/2,Math.min(H-.4,big?3.8:2),.05),g(x-ww/2,Math.min(H-.4,big?3.8:2),.05),g.out,[196,198,192],L.shutter,.85)}if(big)for(let s=0;s<4;s++){const q=side(f,s,w,d);for(let x=-q.len/2+3;x<q.len/2-2;x+=5)win(m,q,x,H-1.4,1.8,.8,r,{sash:SASH[1]})}}}
function holy(m,b,near){const[k,H,fr,rs]=b,r=rng(rs[0]*3+rs[1]*7|0),wd=pick(r,WOODS),rc=pick(r,[[74,84,88],[86,128,112],[64,70,78]]),f=frame(rs[0],rs[1],rs[2]),w=rs[3],d=rs[4],sm=w*d<30;wallsOf(m,f,w,d,H,[236,226,204],L.plaster,0);roof(m,f,w,d,H,sm?'gable':'temple',sm?.7:.72,rc,rc[1]>120?L.metal:L.kawara,wd,L.wood,near,sm?.6:1.5);
  for(let i=5;i<rs.length;i+=5){const g=frame(rs[i],rs[i+1],rs[i+2]);wallsOf(m,g,rs[i+3],rs[i+4],H*.85,[236,226,204],L.plaster,0);roof(m,g,rs[i+3],rs[i+4],H*.85,'gable',.55,rc,L.kawara,wd,L.wood,near,.8)}
  if(!near)return;for(let s=0;s<4;s++){const g=side(f,s,w,d),c=Math.max(1,Math.round(g.len/2)),bw=g.len/c;box(m,g,-g.len/2-.4,g.len/2+.4,.35,.5,0,.9,wd,L.wood,'b');box(m,g,-g.len/2,g.len/2,H-.5,H-.2,0,.12,wd,L.wood,'b');for(let j=0;j<=c;j++){const x=-g.len/2+j*bw;box(m,g,x-.1,x+.1,0,H,-.05,.13,wd,L.wood,'bt')}for(let j=0;j<c;j++){const x=-g.len/2+(j+.5)*bw;m.q(g(x-bw*.4,.5,.05),g(x+bw*.4,.5,.05),g(x+bw*.4,H-.6,.05),g(x-bw*.4,H-.6,.05),g.out,mul(wd,1.15),L.grille,.7,.7)}}
  const g=side(f,fr<0?0:fr,w,d);for(let i=0;i<3;i++)box(m,g,-1.2,1.2,0,.5-i*.16,.9+i*.3,1.2+i*.3,[170,168,160],L.concrete,'b');box(m,g,-.55,.55,.5,1.05,1,1.5,mul(wd,.8),L.wood);rod(m,g(0,1.2,1.05),g(0,H-.3,1.05),.05,.05,[226,206,160],0,5);if(!sm)for(const e of[-1,1]){const p=g(e*(g.len/2+.9),0,1.2);lantern(m,p)}}
const lantern=(m,p)=>{const f=frame(p[0],p[2],0),c=[166,166,156];box(m,f,-.35,.35,0,.2,-.35,.35,c,4);rod(m,[p[0],.2,p[2]],[p[0],1.1,p[2]],.13,.13,c,4,6);box(m,f,-.28,.28,1.1,1.2,-.28,.28,c,4);box(m,f,-.18,.18,1.2,1.55,-.18,.18,c,4);box(m,f,-.36,.36,1.55,1.68,-.36,.36,mul(c,.9),4);box(m,f,-.12,.12,1.68,1.9,-.12,.12,c,4)};
function prism(m,b,near){const[k,H,,,rg]=b,n=rg.length/2,r=rng(rg[0]*7+rg[1]*5|0),wall=pick(r,k===8?[[222,220,212]]:WALLS);let a=0,cx=0,cz=0;for(let i=0;i<n;i++){const j=(i+1)%n;a+=rg[i*2]*rg[j*2+1]-rg[j*2]*rg[i*2+1];cx+=rg[i*2]/n;cz+=rg[i*2+1]/n}const s=Math.sign(a);for(let i=0;i<n;i++){const j=(i+1)%n,p=[rg[i*2],rg[i*2+1]],q=[rg[j*2],rg[j*2+1]],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l*s,nz=-(q[0]-p[0])/l*s;m.q([p[0],0,p[1]],[q[0],0,q[1]],[q[0],H,q[1]],[p[0],H,p[1]],[nx,0,nz],wall,k<2?L.face:L.flats,.8,.95);m.q([p[0],H,p[1]],[q[0],H,q[1]],[cx,H+(k===0?1.4:0),cz],[cx,H+(k===0?1.4:0),cz],[0,1,0],[120,118,112],L.slate,.95)}}
function canopy(m,b){const[k,H,,rs]=b,f=frame(rs[0],rs[1],rs[2]),w=rs[3],d=rs[4];box(m,f,-w/2,w/2,H,H+.2,-d/2,d/2,[214,216,212],L.metal);for(const x of[-1,1])for(const z of[-1,1])box(m,f,x*(w/2-.3)-.08,x*(w/2-.3)+.08,0,H,z*(d/2-.3)-.08,z*(d/2-.3)+.08,[190,192,190])}
function building(m,b,near){if(Array.isArray(b[5]))return townHouse(m,b,near);if(b[5]?.district)return districtHouse(m,b,near);if(!b[3])return prism(m,b,near);[house,shed,flats,shop,school,shed,holy,canopy,station][b[0]](m,b,near)}
function station(m,b,near){const[k,H,fr,rs]=b,wall=[228,224,212];for(let i=0;i<rs.length;i+=5){const f=frame(rs[i],rs[i+1],rs[i+2]),w=rs[i+3],d=rs[i+4];wallsOf(m,f,w,d,H,wall,near?L.clad:L.flats,near);roof(m,f,w,d,H,'flat',0,[90,110,120],L.metal,wall,1,near);if(near){const r=rng(i+5);for(let s=0;s<4;s++){const g=side(f,s,w,d);for(let x=-g.len/2+2;x<g.len/2-1;x+=3.4)win(m,g,x,.5,2.6,2.1,r,{sash:SASH[1]});box(m,g,-g.len/2,g.len/2,2.9,3.1,0,1.8,[80,120,112],L.metal,'b')}}}}
// Authored suburban home kit. Each lot is an original design with a real
// three-dimensional roof profile, layered eaves, a garden and front entry.
const DIST_PALETTES=[
  [0xfff5e4,0xb75748,0xf1d9a4,0xeee3d2], // terracotta / ivory
  [0xfff8ea,0x457ab4,0xdeb984,0xf6eee2], // cool glazed tile
  [0xf3e7ca,0x986350,0xdbcaab,0xf0e8d7],
  [0xe5ebdc,0x527a7a,0xc6d5ad,0xf1e7d5],
  [0xffeed2,0x655c79,0xdbc499,0xece6d9],
  [0xf8f0e7,0xa76043,0xd9bb96,0xf4e8d8],
  [0xf5e7b9,0x8e5046,0xe8cb97,0xf9f1df],
  [0xe6edf0,0x527795,0xd4d6ce,0xf5f1e8]
].map(a=>a.map(hx));
const DIST_GREEN=[103,161,86],DIST_DARK=[67,106,67],DIST_METAL=[107,127,136],DIST_STONE=[212,202,180];
function districtPatch(m,f,x0,x1,z0,z1,col,l=0,y=.035){if(x1<=x0||z1<=z0)return;m.q(f(x0,y,z1),f(x1,y,z1),f(x1,y,z0),f(x0,y,z0),[0,1,0],col,l)}
// Rounded, readable volumes rather than tiny billboard leaves on the street.
function shrub(m,f,x,z,rx,ry,rz,c,near,y0=0){let K=near?9:6,N=near?5:3;const p=(i,j)=>{const a=i/K*6.283185,b=-Math.PI*.5+j/N*Math.PI,cb=Math.cos(b);return f(x+Math.cos(a)*cb*rx,y0+ry+Math.sin(b)*ry*.97,z+Math.sin(a)*cb*rz)};for(let j=0;j<N;j++)for(let i=0;i<K;i++){const a=(i+.5)/K*6.283185,b=-Math.PI*.5+(j+.5)/N*Math.PI,n=f.n(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));m.q(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),n,mul(c,.93+.045*Math.sin(i*1.9+j)),L.hedge,.94)}}
function planter(m,g,x,y,z,r,near){
  const c=[179,116,75];rod(m,g(x,y,z),g(x,y+.28,z),.19,.25,c,L.plaster,near?8:5);
  shrub(m,g,x,z,.32,.22,.29,pick(r,[[101,160,90],[88,136,77],[145,179,89]]),near,y+.22);
  if(near)for(let j=0;j<3;j++)shrub(m,g,x+(j-1)*.14,z+.04,.085,.07,.085,pick(r,[[218,113,144],[218,171,104],[156,158,211],[248,231,206]]),false,y+.55);
}
function districtSlider(m,g,x,y,w,h,r,sash,rc,opt={}){
  if(w<.6||h<.6)return;
  // Thick sills, blue glass, sliding panels and exterior shutter pockets.
  const c=[98,107,115],a=x-w/2,b=x+w/2;
  m.q(g(a-.075,y-.07,.025),g(b+.075,y-.07,.025),g(b+.075,y+h+.07,.025),g(a-.075,y+h+.07,.025),g.out,c,0,.9);
  win(m,g,x,y,w,h,r,{sash});
  if(opt.curtain)curtains(m,g,x,y,w,h,r);
  box(m,g,a-.075,b+.075,y-.075,y-.02,.035,.155,sash,0,'b');
  if(w>2.4)for(const e of[-1,1])box(m,g,x+e*w*.25-.025,x+e*w*.25+.025,y+.025,y+h-.025,.07,.09,sash,0,'btu');
  if(opt.shutter){const e=opt.shutter,sw=Math.min(.53,w*.18),a0=x+e*(w*.5+sw*.5+.09);box(m,g,a0-sw*.5,a0+sw*.5,y-.035,y+h+.04,.02,.115,[219,186,124],L.shutter,'b')}
  if(opt.shade){const a0=a-.18,b0=b+.18,Y=y+h+.11;
    m.q(g(a0,Y,.43),g(b0,Y,.43),g(b0,Y+.18,0),g(a0,Y+.18,0),g.n(0,.93,.36),rc,L.kawara,.96);
    box(m,g,a0,b0,Y-.07,Y,.38,.45,mul(rc,.76),0,'b')}
}
function districtBalcony(m,g,x,y,w,z,wall,trim,variant,near){
  const l=x-w*.5,r=x+w*.5;
  box(m,g,l-.06,r+.06,y-.14,y,0,z,wall,L.plaster,'b',.88);
  // Low plaster parapet with a real opening rather than a floating rectangular box.
  const end=.45;
  if(variant%2===0){
    for(const b of[[l,l+end],[r-end,r]])box(m,g,b[0],b[1],y,y+.82,z-.11,z,wall,L.plaster,'b');
    for(const a of[l,r-.09])box(m,g,a,a+.09,y,y+.77,0,z,wall,L.plaster,'b');
    box(m,g,l+end,r-end,y,y+.25,z-.075,z,wall,L.plaster,'b');
  }else{
    for(const a of[l,r-.07])box(m,g,a,a+.07,y,y+.83,0,z,trim,0,'b');
    box(m,g,l,r,y+.04,y+.11,z-.05,z+.01,trim,0,'b');
  }
  box(m,g,l,r,y+.80,y+.86,z-.05,z+.025,trim,0,'b');
  if(near)for(let a=l+.14;a<r-.1;a+=.22)box(m,g,a-.014,a+.014,y+.09,y+.82,z-.032,z+.004,trim,0,'tu');
}
function districtGate(m,f,x,z,near,accent){
  for(const s of[-1,1]){
    const a=x+s*.86;
    box(m,f,a-.15,a+.15,0,1.28,z-.14,z+.14,accent,L.plaster,'',.85);
    box(m,f,a-.18,a+.18,1.28,1.35,z-.18,z+.18,[218,197,153],0);
    if(near){
      // Panel turned into the garden: visitors can walk through the opening.
      const q=f(a,0,z-.12),g=frame(q[0],q[2],f.an+s*.40);
      for(let j=0;j<4;j++){const v=(j+.5)*.17;box(m,g,s*.07-.02,s*.07+.02,.13,1.02,-v-.016,-v+.016,DIST_METAL,0,'tu')}
      for(const y of[.13,.97])box(m,g,-.026,.026,y,y+.05,-.70,0,DIST_METAL,0,'b');
    }
  }
  box(m,f,x-.86-.15,x-.86+.15,1.02,1.15,z+.141,z+.165,[156,91,59],0);
  box(m,f,x+.86-.11,x+.86+.11,.83,1.02,z+.14,z+.23,[145,116,81],0);
  box(m,f,x+.86-.10,x+.86+.10,.97,1.0,z+.23,z+.245,[234,223,196],0);
}
function districtCarport(m,f,x,z,near){
  const left=x-1.48,right=x+1.48,front=z-.35,back=z-5.7;
  const c=[165,201,219],steel=[114,140,148],C=[88,113,131],Y=2.52,D=.23;
  m.q(f(left,Y,front),f(right,Y-D,front),f(right,Y-D,back),f(left,Y,back),f.n(.075,.99,0),c,L.metal,1);
  m.q(f(left,Y-.06,front),f(right,Y-D-.06,front),f(right,Y-D-.06,back),f(left,Y-.06,back),f.n(-.075,-.99,0),mul(c,.85),L.metal,.9);
  for(const a of[left,right])for(const b of[front+.02,back-.03]){
    box(m,f,a-.042,a+.042,0,a===left?Y-.06:Y-D-.06,b-.045,b+.045,steel,0,'u');
    box(m,f,a-.09,a+.09,0,.10,b-.09,b+.09,[182,179,171],L.concrete,'u');
  }
  for(const a of[left,right])box(m,f,a-.04,a+.04,a===left?Y-.085:Y-D-.085,a===left?Y+.04:Y-D+.04,back-.04,front+.04,C,0);
  if(near)for(let z0=back;z0<=front;z0+=.56)rod(m,f(left,Y+.017,z0),f(right,Y-D+.017,z0),.028,.028,C,0,4);
}
function districtLot(m,f,w,d,M,palette,near,r){
  const [left,right,back,front]=M.plot,park=M.parking,entry=M.entry,pk=M.pk;
  districtPatch(m,f,left+.13,right-.13,back+.15,front-.12,[143,186,105],L.plaster);
  // Low garden retaining strip and a generous paved walk.
  districtPatch(m,f,entry-.63,entry+.63,d*.5,front-.10,[206,193,166],L.concrete,.055);
  if(near){for(let y=d*.5+.4;y<front-.18;y+=.67)box(m,f,entry-.61,entry+.61,.055,.063,y-.017,y+.017,[173,168,149],0,'ublr');}
  districtGate(m,f,entry,front,near,[236,214,157]);
  if(park){
    districtPatch(m,f,pk-1.52,pk+1.52,front-6.15,front-.03,[191,189,181],L.concrete,.042);
    if(near){for(const s of[-1,1])districtPatch(m,f,pk+s*.75-.23,pk+s*.75+.23,front-5.95,front-.1,[209,207,195],L.concrete,.047)}
    districtCarport(m,f,pk,front,near);
  }
  // Garden planting frames the windows and gate instead of covering the house.
  const gardenA=park>0?left+.65:park<0?entry+1.15:left+.63;
  const gardenB=park>0?entry-1.15:right-.7;
  const c=pick(r,[[104,158,83],[97,148,83],[118,170,94]]);
  if(gardenB>gardenA+.4){
    for(let x=gardenA;x<=gardenB;x+=.7){const v=.57+r()*.21;
      shrub(m,f,x,front-.48,.50,v,.50,c,near);
      if(near&&r()<.29){const accent=pick(r,[[207,132,162],[172,171,216],[242,219,160]]);
        for(let j=0;j<3;j++)shrub(m,f,x+(j-1)*.15,front-.58,.09,.06,.09,accent,false,v*1.75);}
    }
  }
  const side=park===1?-1:1;
  for(let z=d*.5+.85;z<front-1.0;z+=.88)shrub(m,f,side*(w*.5-.22),z,.53,.45+r()*.18,.55,DIST_GREEN,near);
  if(near){for(let j=0;j<3;j++)planter(m,f,entry+(park===1?-1:1)*(1.20+j*.52),0,d*.5+.50,r,true);
    if(!park||M.hero){
      // Simple garden bench and laundry pole; their locations vary by lot.
      const x=park===1?left+.95:right-.95;
      box(m,f,x-.50,x+.50,.39,.45,d*.5+.7,d*.5+1.08,[161,123,80],L.wood);
      for(const e of[-1,1])box(m,f,x+e*.37-.035,x+e*.37+.035,0,.39,d*.5+.72,d*.5+1.05,[102,101,92],0,'u');
    }
  }
}
function districtHouse(m,b,near){
  const [k,H,front,rs,up,M]=b,[cx,cz,an,w,d]=rs,f=frame(cx,cz,an),V=M.variant,at=M.seed||rs,r=rng((at[0]*97+at[1]*307)|0);
  const [wall,rc,accent,trim]=DIST_PALETTES[M.palette%DIST_PALETTES.length],old=V===2||V===4;
  if(M.community){
    wallsOf(m,f,w,d,H,wall,L.plaster,near);
    roof(m,f,w,d,H,'hip',.36,rc,L.kawara,wall,L.plaster,near,.78);
    const g=side(f,0,w,d);
    if(near){for(let x=-w/2+2.3;x<w/2-1.1;x+=3.5)districtSlider(m,g,x,.67,2.45,2.18,r,trim,rc,{curtain:true});
      doorway(m,g,0,r,false,trim,wall,rc,L.kawara,true);
      for(let x=-w/2+1;x<w/2;x+=2.5)planter(m,g,x,0,.6,r,true);
      for(let i=1;i<4;i++){const q=side(f,i,w,d);for(let x=-q.len/2+2;x<q.len/2-1;x+=3.4)districtSlider(m,q,x,.85,2.4,1.9,r,trim,rc);}}
    return;
  }
  const single=V===5,baseH=single?H:2.78,storyRise=V===1?.83:V===3?.96:1.14;
  if(!single){
    // The lower roof is wide enough to read from an eye-level camera. The
    // upstairs is genuinely smaller and offset, not a tall rectangular box.
    const frontSet=d*(V===0?.29:V===3?.25:.23),backSet=d*(V===3?.12:.105),
      leftSet=w*(V===2?.23:.145),rightSet=w*(V===4?.22:.14);
    const uw=w-leftSet-rightSet,ud=d-frontSet-backSet,p=f((leftSet-rightSet)*.5,0,(backSet-frontSet)*.5),u=frame(p[0],p[2],an);
    wallsOf(m,f,w,d,baseH,wall,L.plaster,near);
    apron(m,f,w,d,[frontSet,rightSet,backSet,leftSet],baseH,storyRise,rc,L.kawara,wall,near);
    const Y=baseH+storyRise-.04;
    for(let j=0;j<4;j++){
      const g=side(u,j,uw,ud),a=g.len*.5;
      m.q(g(-a,Y,0),g(a,Y,0),g(a,H,0),g(-a,H,0),g.out,j===2&&V===4?accent:wall,L.plaster,.91,1);
      if(near){const W=Math.min(2.75,g.len*.46),h=Math.max(.83,Math.min(1.40,H-Y-.38)),y=Y+.22;
        if(j===0&&g.len>4.4){
          const x=V===2?-.7:0;
          districtSlider(m,g,x,y,W,h,r,trim,rc,{curtain:true,shutter:V===0?1:0});
          if(g.len-W>1.8)districtSlider(m,g,x+(V===2?1:-1)*(W*.5+.70),y+.25,.92,h-.25,r,trim,rc,{curtain:false});
          districtBalcony(m,g,x,Y+.12,Math.min(g.len-.3,V===0?3.60:3.25),.87,wall,trim,V,true);
        } else{
          const count=g.len>5.1?2:1;
          for(let k=0;k<count;k++)districtSlider(m,g,(k+.5)*g.len/count-a,y+.14,Math.min(1.85,g.len/count*.68),h-.15,r,trim,rc,{curtain:true,shutter:V===4?-1:0});
        }
      }else if(j===0&&g.len>3.4&&!M.town)districtBalcony(m,g,0,Y+.12,Math.min(g.len-.3,3.4),.87,wall,trim,V,false);
    }
    // Red and blue hip roofs are substantial true meshes with ridge caps.
    const topType=(V===1||V===4)?'gable':'hip',pitch=V===1?.49:V===3?.53:.55;
    roof(m,u,uw,ud,H,topType,pitch,rc,L.kawara,wall,L.plaster,near,.72);
    if(near&&!LITE){
      const ridge=H+Math.min(uw,ud)*pitch/2+.17,pp=u(0,ridge,0);
      rod(m,pp,[pp[0],ridge+1.4,pp[2]],.018,.018,[136,138,137],0,4);
      for(let i=0;i<4;i++)rod(m,u(-.43+i*.045,ridge+1.35-i*.22,0),u(.43-i*.045,ridge+1.35-i*.22,0),.012,.012,[153,155,151],0,4);
    }
  }else{
    wallsOf(m,f,w,d,H,wall,L.plaster,near);
    roof(m,f,w,d,H,'hip',.53,rc,L.kawara,wall,L.plaster,near,.75);
  }
  // For certain variants, a wide front-facing secondary gable visually
  // overlaps the skirt. Different street silhouettes remain intentional.
  const g=side(f,0,w,d);
  if(V===2||V===4){
    const x=V===2?-.63:.75,wide=w*.73;
    porchRoof(m,g,x,wide,baseH-.12,1.10,.88,rc,near);
  }else if(V===1){
    const a=M.entry-1.3,z=M.entry+1.3,Y=2.43;
    m.q(g(a,Y,1.08),g(z,Y,1.08),g(z,Y+.38,0),g(a,Y+.38,0),g.n(0,.94,.35),rc,L.kawara);
    if(near)box(m,g,a,z,Y-.10,Y,1.04,1.12,trim,0,'b');
  }
  if(near){
    const x=M.entry;
    doorway(m,g,x,r,true,trim,wall,rc,L.kawara,false);
    const wL=x+w*.5-1.53,wR=w*.5-x-1.53;
    if(wL>1.25){const X=-w*.5+wL*.5+.25,W=Math.min(wL,2.65);
      districtSlider(m,g,X,.40,W,1.74,r,trim,rc,{curtain:true,shade:V===5,shutter:W>1.8?-1:0});
      box(m,g,X-W*.5-.14,X+W*.5+.14,.17,.23,.13,.57,[157,116,72],L.wood,'b');}
    if(wR>1.25){const X=w*.5-wR*.5-.25,W=Math.min(wR,2.85);
      districtSlider(m,g,X,.40,W,1.74,r,trim,rc,{curtain:true,shade:V===5,shutter:W>1.8?1:0});
      box(m,g,X-W*.5-.14,X+W*.5+.14,.17,.23,.13,.57,[157,116,72],L.wood,'b');}
    for(let j=1;j<4;j++){
      const q=side(f,j,w,d),n=Math.max(1,Math.floor(q.len/2.75)),a=q.len*.5;
      for(let i=0;i<n;i++){const X=(i+.5)*q.len/n-a,wide=j===2||i===0;
        districtSlider(m,q,X,wide?.48:.88,Math.min(q.len/n*.74,wide?2.2:1.40),wide?1.72:1.03,r,trim,rc,{curtain:wide,shade:single,shutter:old&&i===0?1:0});}
      if(j===1||j===3)acu(m,q,q.len*.5-.58,0,r);
    }
    for(const j of[-1,1])rod(m,g(j*(w*.5-.14),.15,.09),g(j*(w*.5-.14),baseH-.10,.09),.032,.032,[146,143,133],0,4);
  }
  if(!M.town)districtLot(m,f,w,d,M,[wall,rc,accent,trim],near,r);
}
// ---------- the whole town in the district's style: the same home kit fitted to real footprints
function townHouse(m,b,near){const[V,P,l,rr,bk,fr,park,pk,en,gate,road]=b[5],rs=b[3],H=b[1],[cx,cz,an,w,d]=rs,f=frame(cx,cz,an),r=rng((cx*97+cz*307)|0);
  const M={variant:V,palette:P,plot:[-w/2-l,w/2+rr,-d/2-bk,d/2+fr],parking:park,pk,entry:en,town:1},pal=DIST_PALETTES[P],[wall,rc,accent,trim]=pal;
  if(V<6)districtHouse(m,[0,H,0,rs.length>5?rs.slice(0,5):rs,null,M],near);else compactHouse(m,f,w,d,H,V,pal,en,near,r);
  if(rs.length>5){const R=[];for(let i=0;i<rs.length;i+=5)R.push({f:frame(rs[i],rs[i+1],rs[i+2]),w:rs[i+3],d:rs[i+4],h:i?2.86:H});
    R.forEach((q,i)=>{if(!i)return;wallsOf(m,q.f,q.w,q.d,q.h,wall,L.plaster,near);roof(m,q.f,q.w,q.d,q.h,Math.min(q.w,q.d)<1.7?'flat':V===1||V===4?'gable':'hip',.5,rc,L.kawara,wall,L.plaster,near,.5);
      if(near)for(let s=0;s<4;s++){const g=side(q.f,s,q.w,q.d);if(g.len<2)continue;const p=g(0,0,.5);if(!inR(R,p[0],p[2],1.5,i))districtSlider(m,g,0,.8,Math.min(1.7,g.len*.6),1.2,r,trim,rc,{curtain:true})}})}
  townLot(m,f,w,d,M,pal,gate,near,r)}
// narrow and three-storey homes: full-height walls, a tiled skirt over the ground floor, balcony to the front
function compactHouse(m,f,w,d,H,V,[wall,rc,accent,trim],en,near,r){const n=H>7.6?3:2,fh=2.84,tone=V===8?accent:wall;
  if(near)wallsOf(m,f,w,d,H,tone,L.plaster,true,wall,L.plaster,V===8?2.78:0);else wallsOf(m,f,w,d,H,tone,L.plaster,false);
  roof(m,f,w,d,H,V===9?'gable':'hip',V===10?.42:.52,rc,L.kawara,tone,L.plaster,near,.58);
  for(const s of V===7||V===10?[0,1,3]:[0]){const g=side(f,s,w,d),e=g.len/2+(s?0:.35),D=s?.62:.95,y=2.66;m.q(g(-e,y,D),g(e,y,D),g(e,y+.42,0),g(-e,y+.42,0),g.n(0,.91,.41),rc,L.kawara,1,.88);
    if(near){m.q(g(-e,y-.12,D),g(e,y-.12,D),g(e,y,D),g(-e,y,D),g.out,[240,236,226]);m.q(g(-e,y-.12,D),g(e,y-.12,D),g(e,y+.1,0),g(-e,y+.1,0),[0,-1,0],mul(wall,.82),0,.65,.55);for(const q of[-1,1])m.q(g(e*q,y-.12,D),g(e*q,y+.1,0),g(e*q,y+.42,0),g(e*q,y,D),g.n(q,0,0),mul(rc,.76))}}
  if(!near)return;const g0=side(f,0,w,d);doorway(m,g0,en,r,V!==10,trim,wall,rc,L.kawara,false);
  const a=en+w/2-1.2,c=w/2-en-1.2,big=a>c?-1:1,free=Math.max(a,c);if(free>1.15){const W=Math.min(2.4,free-.3);districtSlider(m,g0,big*(w/2-free/2-.08),.42,W,1.72,r,trim,rc,{curtain:true,shutter:W>1.9?big:0})}
  for(let u=1;u<n;u++){const y=u*fh+.38,bw=Math.min(w-.3,3.4),x=(w-bw)/2*(V%2?-1:1)*.7;if(u===1&&w>3.1){districtSlider(m,g0,x,y-.05,Math.min(2.2,bw*.66),1.68,r,trim,rc,{curtain:true});districtBalcony(m,g0,x,y-.1,bw,.85,wall,trim,V,true);if(!LITE&&r()<.5)for(let k=0;k<2;k++)box(m,g0,x-bw*.3+k*.5,x-bw*.3+.38+k*.5,y+.1,y+.72,.89,.915,FUTON[r()*5|0],0,'b')}
    else for(let k=0,c=w>4.8?2:1;k<c;k++)districtSlider(m,g0,(k+.5)*w/c-w/2,y+.4,Math.min(1.6,w/c*.62),1.15,r,trim,rc,{curtain:true})}
  for(let s=1;s<4;s++){const g=side(f,s,w,d),k=Math.max(1,Math.floor(g.len/3));for(let u=0;u<n;u++)for(let j=0;j<k;j++)if(r()<.8)districtSlider(m,g,(j+.5)*g.len/k-g.len/2,u*fh+(u?.78:.86),Math.min(1.5,g.len/k*.6),1.08,r,trim,rc,{curtain:r()<.7,shutter:V===9&&r()<.4?1:0});if(r()<.55)acu(m,g,g.len/2-.6,0,r)}
  for(const j of[-1,1])rod(m,g0(j*(w/2-.12),.1,.08),g0(j*(w/2-.12),H-.15,.08),.032,.032,[146,143,133],0,4)}
function townLot(m,f,w,d,M,[wall],gate,near,r){const[l,R,B,F]=M.plot,z0=d/2,off=F-z0,en=M.entry,pk=M.pk,park=M.parking;
  districtPatch(m,f,l+.06,R-.06,B+.06,F-.06,[143,186,105],L.plaster,.032);
  if(park){districtPatch(m,f,pk-1.5,pk+1.5,Math.max(F-6,B+.1),F-.02,[191,189,181],L.concrete,.044);const beside=Math.abs(pk)>w/2+1.4;if(beside||off>6)districtCarport(m,f,pk,F,near)}
  if(!near)return;if(off>.55)districtPatch(m,f,en-.6,en+.6,z0,F-.05,[206,193,166],L.concrete,.055);
  if(gate)districtGate(m,f,en,F,true,[236,214,157]);
  const hi=!LITE,c=pick(r,[[104,158,83],[97,148,83],[118,170,94]]);
  if(off>1.15){let k=0;for(let x=l+.55;x<R-.45&&k<11;x+=.72+r()*.25){if(Math.abs(x-en)<1.2||park&&Math.abs(x-pk)<1.95)continue;const v=(off>1.8?.5:.34)+r()*.2;k++;shrub(m,f,x,F-.47,.48,v,Math.min(.5,off*.3),c,hi);if(hi&&r()<.24){const a=pick(r,[[207,132,162],[172,171,216],[242,219,160]]);for(let j=0;j<3;j++)shrub(m,f,x+(j-1)*.15,F-.56,.09,.06,.09,a,false,v*1.75)}}}
  const back=z0-d-B>1?B+.55:null;if(back!==null&&hi)for(let x=l+.7;x<R-.5;x+=1.7+r())if(r()<.6)shrub(m,f,x,back,.5,.42+r()*.2,.42,DIST_GREEN,false);
  if(hi&&off>.7)for(let j=0;j<2;j++){const x=en+(en>0?-1:1)*(1.3+j*.55);if(Math.abs(x)<w/2-.2&&r()<.6)planter(m,f,x,0,z0+.32,r,j===0)}
  if(off>2.6&&f.n(0,0,1)[2]>.2&&r()<.4&&w>5){const x=en>0?-w/4:w/4,q=z0+1.35,b=1.15,k=[206,210,212];if(!(park&&Math.abs(x-pk)<2.7)&&Math.abs(x-en)>2){for(const e of[-1,1]){rod(m,f(x+e*b,0,q),f(x+e*b,1.72,q),.027,.027,k,0,5);box(m,f,x+e*b-.17,x+e*b+.17,0,.11,q-.17,q+.17,[176,174,168],L.concrete,'u')}rod(m,f(x-b-.25,1.72,q),f(x+b+.25,1.72,q),.017,.017,[120,170,190],0,4);for(let u=-b+.15;u<b-.4;){const t=.3+r()*.4;if(r()<.75)box(m,f,x+u,x+u+t,1.25-r()*.35,1.71,q-.012,q+.012,pick(r,FUTON));u+=t+.1}}}}
function districtPark(m,x,z,an,w,d,near){
  const f=frame(x,z,an),A=Math.min(w,22)*.5,B=Math.min(d,19)*.5,c=[221,199,156];
  districtPatch(m,f,-A,A,-B,B,c,L.gravel||L.plaster,.04);
  // Timber pergola, swing, compact slide and sandbox. Entirely original layout.
  const X=-A*.55,Z=-B*.33,R=[216,87,65],T=[98,158,160],Y=[238,194,94];
  for(const s of[-1,1])for(const q of[-1,1])rod(m,f(X+s*1.9,0,Z+q*.85),f(X+s*1.65,2.6,Z),.045,.045,T,0,6);
  rod(m,f(X-1.90,2.6,Z),f(X+1.90,2.6,Z),.06,.06,R,0,6);
  for(const a of[-.80,.80]){for(const e of[-.25,.25])rod(m,f(X+a+e,2.56,Z),f(X+a+e,.66,Z),.012,.012,[133,139,136],0,4);box(m,f,X+a-.31,X+a+.31,.61,.68,Z-.17,Z+.17,Y,0);}
  const sx=A*.5,sz=B*.35;box(m,f,sx-.56,sx+.56,1.64,1.77,sz-.5,sz+.5,Y,0);
  for(const q of[-1,1])for(const s of[-1,1])rod(m,f(sx+q*.49,0,sz+s*.45),f(sx+q*.49,2.25,sz+s*.45),.045,.045,R,0,6);
  m.q(f(sx-.43,.16,sz+3.05),f(sx+.43,.16,sz+3.05),f(sx+.43,1.74,sz+.45),f(sx-.43,1.74,sz+.45),f.n(0,.87,.50),[125,174,190],L.metal);
  for(const s of[-1,1])rod(m,f(sx+s*.45,.20,sz+3.05),f(sx+s*.45,1.83,sz+.45),.04,.04,T,0,6);
  for(let y=.28;y<1.7;y+=.26){const z0=sz-.50-(1.73-y)*.45;rod(m,f(sx-.47,y,z0),f(sx+.47,y,z0),.027,.027,R,0,4)}
  const bx=-A*.48,bz=B*.48;districtPatch(m,f,bx-2,bx+2,bz-1.5,bz+1.5,[225,191,132],L.plaster,.05);
  for(const v of[-1,1]){box(m,f,bx-2,bx+2,0,.2,bz+v*1.5-.075,bz+v*1.5+.075,[164,123,83],L.wood,'u');box(m,f,bx+v*2-.075,bx+v*2+.075,0,.2,bz-1.5,bz+1.5,[164,123,83],L.wood,'u');}
  if(near)for(let i=0;i<5;i++)shrub(m,f,A-1.1,B-1.4-i*.8,.50,.39,.50,DIST_GREEN,true);
}

function wall(m,w){const[x0,z0,x1,z1,st,sd]=w,D=Math.hypot(x1-x0,z1-z0);if(D<.6)return;const f=frame((x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0)),a=D/2,r=rng(sd*1e5|0);
  if(st>=5){
    const c=st===5?pick(r,[[238,217,165],[235,216,172],[230,224,199]]):st===6?[203,207,191]:[190,198,185];
    const h=st===5?.90:st===6?.82:.48;
    box(m,f,-a,a,0,.19,-.105,.105,[186,184,170],L.concrete,'u',.82);
    box(m,f,-a,a,.19,h,-.10,.10,c,st===6?L.block:L.plaster,'u',.9);
    box(m,f,-a-.025,a+.025,h,h+.075,-.132,.132,mul(c,.94),0,'u');
    if(st===5){for(let x=-a+.7;x<a-.15;x+=1.7)box(m,f,x-.035,x+.035,.20,h,-.105,.105,mul(c,.91),0,'tu')}
    if(st===7){const K=[114,140,129];for(let x=-a;x<=a;x+=.46)box(m,f,x-.022,x+.022,h+.07,1.12,-.015,.015,K,0,'tu');box(m,f,-a,a,1.08,1.13,-.029,.029,K,0)}
    return;
  }
  if(st===0){const h=.98+sd*.37;box(m,f,-a,a,0,h,-.075,.075,mul([225,213,178],.91+sd*.10),L.block,'t',.86);box(m,f,-a-.02,a+.02,h,h+.07,-.095,.095,[178,176,168],0)}
  else if(st===1){box(m,f,-a,a,0,1.1+sd*.5,-.32,.32,mul([105,159,91],.85+sd*.3),L.hedge,'',.6)}
  else if(st===2){box(m,f,-a,a,0,.55,-.075,.075,[200,196,188],L.block,'',.75);const c=pick(r,[[222,226,224],[110,84,66],[92,110,104]]);box(m,f,-a,a,1.12,1.17,-.02,.02,c);box(m,f,-a,a,.66,.7,-.02,.02,c);for(let x=-a;x<=a;x+=.16)box(m,f,x-.011,x+.011,.55,1.15,-.011,.011,c,0,'tu')}
  else if(st===3){const c=pick(r,WOODS);box(m,f,-a,a,0,.25,-.08,.08,[170,166,160],L.concrete,'',.75);box(m,f,-a,a,.25,1.7,-.03,.03,c,L.wood,'',.8);for(let x=-a;x<=a;x+=1.8)box(m,f,x-.06,x+.06,0,1.78,-.07,.03,mul(c,.8),L.wood)}
  else{const c=pick(r,[[230,209,157],[241,220,179],[215,219,198],[239,228,201]]);box(m,f,-a,a,0,1.35,-.08,.08,c,L.plaster,'t',.75);box(m,f,-a-.04,a+.04,1.35,1.44,-.13,.13,pick(r,ROOFS),0)}}
const CARS=[[236,236,232],[196,202,206],[62,66,72],[170,52,44],[58,92,140],[222,206,166],[108,140,124],[150,186,206]];
function car(m,x,z,an,sd,near){const r=rng(sd),f=frame(x,z,an),c=pick(r,CARS),kei=r()<.55,l=kei?1.68:2.15,w=kei?.73:.84,h=kei?1.72:1.42,y=.28;const van=kei&&r()<.6;
  if(!near){box(m,f,-l,l,.3,h*.55,-w,w,c);box(m,f,-l*.6,l*.5,h*.55,h,-w*.9,w*.9,[70,84,96],0);return}
  const g=[74,96,112];const bh=h*.54,nose=van?l*.72:l*.38,tail=kei?-l*.97:-l*.82;box(m,f,-l,l,y,bh,-w,w,c,0,'',.85);const p=f,a=nose+(van?.18:.5),b=nose-.05,t0=tail,t1=tail+(kei?.12:.4),W=w-.02,V=w-.12;
  m.q(p(a,bh,-W),p(a,bh,W),p(b,h,V),p(b,h,-V),f.n(.8,.6,0),g,L.glass,1,1,0);m.q(p(t0,bh,-W),p(t0,bh,W),p(t1,h,V),p(t1,h,-V),f.n(-.95,.3,0),g,L.glass,1,1,0);for(const s of[1,-1])m.q(p(a,bh,W*s),p(t0,bh,W*s),p(t1,h,V*s),p(b,h,V*s),f.n(0,.15,s),g,L.glass,.95,1,0);m.q(p(b,h,-V),p(b,h,V),p(t1,h,V),p(t1,h,-V),[0,1,0],c,0);
  for(const s of[1,-1]){box(m,f,(a+t0)/2-.05,(a+t0)/2+.05,bh,h-.02,s*(W-.02)-.02,s*(W-.02)+.02,c);for(const e of[1,-1]){const q=p(e*l*.62,.3,s*(w-.06)),o=f.n(0,0,s*.09);const K=9;for(let i=0;i<K;i++){const A=i/K*6.283,B=(i+1)/K*6.283,P=(A,R,k)=>[q[0]+f.c*Math.cos(A)*R+o[0]*k,.3+Math.sin(A)*R,q[2]+f.s*Math.cos(A)*R+o[2]*k];m.q(P(A,.3,-1),P(B,.3,-1),P(B,.3,1),P(A,.3,1),[0,1,0],[40,40,42],0,.6);m.q([q[0]+o[0],.3,q[2]+o[2]],P(A,.3,1),P(B,.3,1),[q[0]+o[0],.3,q[2]+o[2]],f.n(0,0,s),i%3?[60,60,62]:[180,182,184],0,.8)}}box(m,f,l-.01,l+.03,.62,.8,s*(w-.32)-.13,s*(w-.32)+.13,[250,246,226]);box(m,f,-l-.03,-l+.01,.62,.82,s*(w-.2)-.1,s*(w-.2)+.1,[196,44,36])}
  box(m,f,l,l+.05,.28,.48,-w*.95,w*.95,mul(c,.8));box(m,f,l+.04,l+.06,.4,.52,-.17,.17,kei?[240,206,70]:[244,244,240]);m.q(p(-l,.02,-w),p(l,.02,-w),p(l,.02,w),p(-l,.02,w),[0,1,0],[60,60,66],0,.4)}
const PR={
 districtPark,
 yard(m,x,z,an,off,ln,n){if(!n)return;const f=frame(x,z,an),r=rng(x*19+z*23|0),a=ln/2,g=mul([128,172,84],.92+r()*.16);m.q(f(.35,.035,a),f(off,.035,a),f(off,.035,-a),f(.35,.035,-a),[0,1,0],g,L.plaster,1);box(m,f,.29,.35,0,.07,-a,a,[196,190,178],L.concrete,'u');
  if(off>1.9)for(let i=0,u=-a+.5;u<a-.3&&i<9;i++,u+=.68)box(m,f,.62+Math.sin(i*1.3+x)*.1-.2,.62+Math.sin(i*1.3+x)*.1+.2,.03,.075,u-.24,u+.24,[186,182,172],L.concrete,'u');
  if(off>2.1&&ln>3.4&&f.n(1,0,0)[2]>.3&&r()<.6){const q=1.35,b=Math.min(a-.4,1.5),c=[206,210,212];for(const e of[-1,1]){rod(m,f(q,0,e*b),f(q,1.75,e*b),.028,.028,c,0,5);box(m,f,q-.19,q+.19,0,.12,e*b-.19,e*b+.19,[176,174,168],L.concrete,'u');rod(m,f(q-.16,1.72,e*b),f(q+.16,1.72,e*b),.018,.018,c,0,4)}for(const e of[-.12,.12])rod(m,f(q+e,1.77,-b-.3),f(q+e,1.77,b+.3),.017,.017,[120,170,190],0,4);for(let u=-b+.2;u<b-.5;){const k=.3+r()*.5;if(r()<.72)box(m,f,q+.11,q+.135,1.75-.45-r()*.45,1.75,u,u+k,pick(r,FUTON));u+=k+.12}}},
 entry(m,x,z,an,off,car,n){if(!n)return;const f=frame(x,z,an),r=rng(x*31+z*17|0),hw=car?3.1:1.5,pc=pick(r,[[206,200,188],[168,150,132],[190,170,146],[222,214,198]]),pl=r()<.5?L.brick:L.block,d=Math.max(.4,off-.15);const P=(z0)=>{box(m,f,-.17,.17,0,1.5,z0-.17,z0+.17,pc,pl,'',.75);box(m,f,-.21,.21,1.5,1.58,z0-.21,z0+.21,mul(pc,.8))};const a=car?hw-1.55:-hw+.2,b=hw-.2;P(a);P(b);const c=pick(r,[[58,62,64],[206,210,208],[96,72,56]]);
  box(m,f,.17,.19,1.12,1.3,b-.13,b+.13,[60,52,46]);box(m,f,.19,.195,1.15,1.27,b-.1,b+.1,[236,230,214]);box(m,f,.17,.29,.78,1,b-.14,b+.14,pick(r,[[186,54,40],[120,126,122],[60,96,82]]));box(m,f,.17,.2,1.36,1.44,b-.04,b+.04,[230,230,226]);box(m,f,-.1,.1,1.58,1.78,b-.09,b+.09,[244,236,206],0,'',1,-1);
  const gw=b-a-.4,g=frame(...[f(-.05,0,a+.2)[0],f(-.05,0,a+.2)[2]],an+Math.PI-.25);for(let i=0;i<=6;i++)box(m,g,i/6*gw-.012,i/6*gw+.012,.12,1.1,-.012,.012,c,0,'tu');for(const y of[.12,.62,1.08])box(m,g,0,gw,y,y+.04,-.016,.016,c);
  for(let i=0;i<Math.floor(d/.62);i++)box(m,f,-.35-i*.62-.24,-.35-i*.62+.24,.0,.045,(a+b)/2-.42,(a+b)/2+.42,[186,180,168],L.concrete);
  if(car){const z0=-hw+.15,z1=a-.3,x0=-Math.min(d,5),xm=-.35;m.q(f(x0,.03,z0),f(.05,.03,z0),f(.05,.03,z1),f(x0,.03,z1),[0,1,0],[190,186,178],L.concrete);for(let i=0;i<7;i++)box(m,f,-.08,.08,.05,1.15,z0+i*.075,z0+i*.075+.03,[196,200,200],0,'u');if(off>3.6&&r()<.8){const tc=pick(r,[[147,184,198],[165,198,210],[176,194,183]]);m.q(f(x0,2.5,z0),f(xm,2.5,z0),f(xm,2.28,z1),f(x0,2.28,z1),[0,1,0],tc,L.metal);m.q(f(x0,2.46,z0),f(xm,2.46,z0),f(xm,2.24,z1),f(x0,2.24,z1),[0,-1,0],mul(tc,.9),0,.8);for(const q of[x0+.4,xm-.5]){box(m,f,q-.04,q+.04,0,2.5,z0-.04,z0+.04,[150,152,150]);box(m,f,q-.03,q+.03,2.36,2.44,z0,z1,[150,152,150])}}}},
 bike(m,x,z,an,w,d,n){if(!n)return;const f=frame(x,z,an),r=rng(x*11+z*7|0),c=pick(r,[[196,60,48],[62,110,150],[214,190,90],[88,132,100],[206,206,204]]),K=[44,44,46];for(const q of[-.52,.52])for(let i=0;i<10;i++){const a=i*.6283,b=a+.6283;rod(m,f(q+Math.cos(a)*.31,.32+Math.sin(a)*.31,0),f(q+Math.cos(b)*.31,.32+Math.sin(b)*.31,0),.017,.017,K,0,3)}const S=(a,b,t=.018,k=c)=>rod(m,f(...a,0),f(...b,0),t,t,k,0,4);S([-.52,.32],[-.08,.3]);S([-.08,.3],[-.2,.72]);S([-.52,.32],[-.2,.66]);S([-.08,.3],[.36,.62]);S([-.17,.6],[.36,.74]);S([.52,.32],[.34,.9]);rod(m,f(.3,.94,-.27),f(.3,.94,.27),.016,.016,K,0,4);box(m,f,-.32,-.08,.74,.8,-.08,.08,K);box(m,f,.38,.66,.66,.9,-.17,.17,[150,146,136],L.grille)},
 mirror(m,x,z,an,w,d,n){if(!n)return;const O=[236,112,36],f=frame(x,z,an-Math.PI/2);rod(m,[x,0,z],[x,3,z],.045,.045,O,0,7);const c=f(0,2.75,.12),K=16;for(let i=0;i<K;i++){const a=i/K*6.283,b=(i+1)/K*6.283,p=(a,R,q)=>f(Math.cos(a)*R,2.75+Math.sin(a)*R,q);m.q(p(a,.42,.1),p(b,.42,.1),p(b,.36,.14),p(a,.36,.14),f.n(0,0,1),O);m.q(c,p(a,.36,.12),p(b,.36,.12),c,f.n(Math.cos(a)*.3,.2,.9),[120,150,170],L.glass,1,1,0)}box(m,f,-.3,.3,3.2,3.26,-.02,.3,O)},
 car:(m,x,z,an,w,d,n)=>car(m,x,z,an,w||x*13+z*7|0,n),
 vend(m,x,z,an,w,d,n){if(!n)return;const f=frame(x,z,an-Math.PI/2),i=(x*7+z*3|0)&1,c=i?[206,58,46]:[238,240,240];box(m,f,-.5,.5,.06,1.86,-.36,.36,c);sign(m,f,-.47,.47,.12,1.82,.365,uvS(2+i));m.lamps.push([f(0,1,.8)[0],f(0,1,.8)[2],2.2])},
 post(m,x,z,an,w,d,n){if(!n)return;const c=[200,54,40];rod(m,[x,0,z],[x,1.15,z],.2,.2,c,0,10);rod(m,[x,1.15,z],[x,1.24,z],.25,.25,c,0,10);rod(m,[x,1.24,z],[x,1.36,z],.24,.05,c,0,10)},
 phone(m,x,z,an,w,d,n){if(!n)return;const f=frame(x,z,an),c=[204,208,206];for(const a of[-1,1])for(const b of[-1,1])box(m,f,a*.42-.03,a*.42+.03,0,2.2,b*.42-.03,b*.42+.03,c);box(m,f,-.48,.48,2.15,2.35,-.48,.48,[96,140,120]);for(let i=0;i<4;i++){const g=side(f,i,.84,.84);m.q(g(-.38,.15,0),g(.38,.15,0),g(.38,2.1,0),g(-.38,2.1,0),g.out,[150,180,190],L.glass,1,1,120)}box(m,f,-.2,.2,1,1.5,-.35,-.1,[70,150,80])},
 bench(m,x,z,an,w,d,n){if(!n)return;const f=frame(x,z,an);box(m,f,-.75,.75,.38,.44,-.2,.2,WOODS[2],L.wood);box(m,f,-.75,.75,.62,.8,-.24,-.2,WOODS[2],L.wood);for(const s of[-.6,.6])box(m,f,s-.04,s+.04,0,.7,-.22,.16,[90,92,92])},
 torii(m,x,z,an,w,d){const f=frame(x,z,an),c=(x*3|0)&1?[196,70,44]:[176,174,164],l=(x*3|0)&1?0:4;for(const s of[-1,1])rod(m,f(0,0,s*1.75),f(0,4,s*1.6),.18,.15,c,l,7);box(m,f,-.12,.12,3.05,3.3,-2.2,2.2,c,l);box(m,f,-.17,.17,3.95,4.25,-2.6,2.6,c,l);box(m,f,-.22,.22,4.25,4.4,-2.8,2.8,l?mul(c,.9):[60,58,58],l);box(m,f,-.1,.1,3.3,3.95,-.3,.3,c,l)},
 stop(m,x,z,an,w,d,n){if(!n)return;const s=d?1:-1,f=frame(x,z,an),p=f(0,0,(w/2+.45)*(d?-1:1));rod(m,p,[p[0],2.5,p[2]],.035,.035,[214,216,214],0,5);const g=frame(p[0],p[2],an+(d?-Math.PI/2:Math.PI/2));g.out=0;const q=frame(g(0,0,.05)[0],g(0,0,.05)[2],g.an);sign(m,q,-.42,.42,1.85,2.6,0,uvS(0))},
 bus(m,x,z,an,w,d,n){if(!n)return;rod(m,[x,0,z],[x,2.3,z],.03,.03,[190,194,194],0,5);const f=frame(x,z,an);box(m,f,-.25,.25,0,.12,-.25,.25,CON,4);for(const a of[0,Math.PI])sign(m,frame(x+Math.sin(an+a)*-.04,z+Math.cos(an+a)*.04,an+a),-.3,.3,1.35,2.55,.0,uvS(1))},
 signal(m,x,z,an,w,d,n){const f=frame(x,z,an);for(const s of[1,-1]){const p=f(s*2,0,(w/2+.7)*s);const h=5.4;rod(m,p,[p[0],h+.3,p[2]],.09,.075,[176,180,176],0,6);const e=f(s*2,h,(w/2-1.8)*s);rod(m,[p[0],h,p[2]],e,.05,.045,[176,180,176],0,5);const g=frame(e[0],e[2],an+(s>0?Math.PI/2:-Math.PI/2));box(m,g,-.62,.62,h-.22,h+.22,-.12,.12,[222,224,220]);const cs=[[40,170,130],[230,180,50],[210,60,46]];cs.forEach((c,i)=>{for(const z of[1])box(m,g,-.56+i*.4,-.24+i*.4,h-.15,h+.15,.12,.15,i===0?c:mul(c,.45),0,'b',1,i===0?-1:0)})}},
 gate(m,x,z,an,w,d,n){const f=frame(x,z,an);box(m,f,-2,2,.02,.19,-w/2-.3,w/2+.3,[176,170,160],L.concrete);if(!n)return;for(const s of[1,-1]){const p=f(s*3.3,0,(w/2+.5)*s),o=frame(p[0],p[2],an);const Y=[240,190,40],K=[40,40,42];for(let i=0;i<7;i++)rod(m,[p[0],i*.45,p[2]],[p[0],i*.45+.45,p[2]],.07,.07,i%2?K:Y,0,6);for(const t of[45,-45]){const a=t*.01745;for(let i=-2;i<2;i++){const A=o(0,2.85+Math.sin(a)*i*.32,Math.cos(a)*i*.32),B=o(0,2.85+Math.sin(a)*(i+1)*.32,Math.cos(a)*(i+1)*.32);rod(m,A,B,.06,.06,i&1?K:Y,0,4)}}for(const e of[-.28,.28])rod(m,o(s*.08,2.25,e),o(s*.2,2.25,e),.13,.13,[190,40,34],0,8);const g=f(s*3.3,0,(w/2+.9)*s);box(m,frame(g[0],g[2],an),-.16,.16,0,1.05,-.16,.16,[210,210,200]);const L0=w+.5;for(let i=0;i<8;i++){const a=o(0,1+i*.55,-s*.4*0);rod(m,[g[0],1+i*.5,g[2]],[g[0],1.5+i*.5,g[2]],.03,.03,i%2?K:Y,0,4)}}}};
function pole(m,p,near){const[x,z,an,r]=p,h=8.6+r*1.4;rod(m,[x,0,z],[x,h,z],.16,.1,[176,172,164],L.concrete,near?8:4);if(!near)return;const f=frame(x,z,an);for(const y of[h-.35,h-1])box(m,f,-.05,.05,y,y+.09,-.9,.9,[140,142,142]);for(const y of[h-.26,h-.91])for(const s of[-.8,-.3,.35,.8])rod(m,f(0,y,s),f(0,y+.2,s),.05,.04,[226,224,218],0,5);if(r>.55){const c=f(.38,0,0);rod(m,[c[0],h-2.5,c[2]],[c[0],h-1.5,c[2]],.3,.3,[150,154,154],0,9);rod(m,[c[0],h-1.5,c[2]],[c[0],h-1.42,c[2]],.32,.2,[136,140,140],0,9)}
  for(let i=0;i<9;i++)rod(m,f(i&1?.12:-.12,2+i*.42,0),f(i&1?.32:-.32,2+i*.42,0),.012,.012,[120,120,120],0,3);if((r*100|0)%2){const s=r>.5?1:-1,a=f(0,5.2,0),b=f(0,5.6,1.1*s);rod(m,a,b,.03,.03,[150,154,152],0,4);box(m,frame(b[0],b[2],an),-.12,.12,5.46,5.6,-.35,.35,[236,238,230],0,'',1,-1);m.lamps.push([b[0],b[2],5.5])}box(m,f,-.17,.17,1.5,2.5,-.17,.17,[232,196,60],0,'tu')}
function rail(m,s,near){const[x0,z0,x1,z1]=s,D=Math.hypot(x1-x0,z1-z0),f=frame((x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0));for(const e of[-.53,.53]){box(m,f,-D/2,D/2,.06,.2,e-.035,e+.035,[126,96,78],0,'lru');if(near)box(m,f,-D/2,D/2,.2,.205,e-.025,e+.025,[196,200,204],0,'lrufb')}if(near)for(let x=-D/2+.3;x<D/2;x+=.62)box(m,f,x-.11,x+.11,.0,.09,-1.05,1.05,[150,144,134],L.concrete,'u')}
function mast(m,s,near){const[x,z,an]=s,f=frame(x,z,an);const p=f(0,0,2.5);rod(m,p,[p[0],7.2,p[2]],.13,.11,[170,170,164],L.concrete,near?7:4);if(near){rod(m,[p[0],6.4,p[2]],f(0,5.9,-.3),.035,.03,[120,124,124],0,4);rod(m,[p[0],5.3,p[2]],f(0,5.5,-.3),.03,.03,[120,124,124],0,4)}}
function deck(m,d){const[x0,z0,y0,x1,z1,y1,w]=d,an=Math.atan2(z1-z0,x1-x0),D=Math.hypot(x1-x0,z1-z0),a=frame(x0,z0,an),b=frame(x1,z1,an),h=w/2+.3;const Y0=y0+.02,Y1=y1+.02;m.q(a(0,Y0,-h),b(0,Y1,-h),b(0,Y1,h),a(0,Y0,h),[0,1,0],[142,142,146],L.concrete);const hi=Math.min(y0,y1)>3.4;for(const s of[1,-1]){const n=a.n(0,0,s),lo=y=>hi?y-1.1:0;m.q(a(0,lo(y0),h*s),b(0,lo(y1),h*s),b(0,y1+.9,h*s),a(0,y0+.9,h*s),n,[196,192,182],L.concrete,.8);m.q(a(0,y0,(h-.2)*s),b(0,y1,(h-.2)*s),b(0,y1+.9,(h-.2)*s),a(0,y0+.9,(h-.2)*s),a.n(0,0,-s),[196,192,182],L.concrete,.8);m.q(a(0,y0+.9,(h-.2)*s),b(0,y1+.9,(h-.2)*s),b(0,y1+.9,h*s),a(0,y0+.9,h*s),[0,1,0],[206,202,192],L.concrete);const k=h-.7;m.q(a(0,Y0+.02,(k-.07)*s),b(0,Y1+.02,(k-.07)*s),b(0,Y1+.02,(k+.07)*s),a(0,Y0+.02,(k+.07)*s),[0,1,0],[236,236,230])}
  if(hi){m.q(a(0,y0-1.1,-h),b(0,y1-1.1,-h),b(0,y1-1.1,h),a(0,y0-1.1,h),[0,-1,0],[150,148,142],L.concrete,.6);if(D>10){const c=[(x0+x1)/2,(z0+z1)/2],f=frame(...c,an);box(m,f,-.6,.6,0,(y0+y1)/2-1.1,-h*.6,h*.6,[180,176,168],L.concrete)}}m.q(a(0,Y0+.02,-.07),b(0,Y1+.02,-.07),b(0,Y1+.02,.07),a(0,Y0+.02,.07),[0,1,0],[236,206,90])}
function bridge(m,b,near){const[x0,z0,x1,z1,w]=b,D=Math.hypot(x1-x0,z1-z0),f=frame((x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0)),h=w/2;for(const s of[1,-1]){box(m,f,-D/2,D/2,-.9,.02,s>0?h-.05:-h-.25,s>0?h+.25:-h+.05,[176,182,176],L.concrete,'lr');const c=w>8?[120,150,140]:[190,194,192],z=s*(h+.1);box(m,f,-D/2,D/2,1,1.08,z-.04,z+.04,c,0,'lr');if(near){box(m,f,-D/2,D/2,.35,.4,z-.02,z+.02,c,0,'lr');for(let x=-D/2;x<D/2;x+=.32)box(m,f,x-.015,x+.015,.02,1,z-.015,z+.015,c,0,'tu')}else m.q(f(-D/2,.02,z),f(D/2,.02,z),f(D/2,1,z),f(-D/2,1,z),f.n(0,0,s),c,L.grille)}}
function platf(m,p,near){const n=p.length/2;let cx=0,cz=0,L0=0,an=0;for(let i=0;i<n;i++){cx+=p[i*2]/n;cz+=p[i*2+1]/n;const j=(i+1)%n,l=Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]);if(l>L0){L0=l;an=Math.atan2(p[j*2+1]-p[i*2+1],p[j*2]-p[i*2])}}const f=frame(cx,cz,an);let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<n;i++){const dx=p[i*2]-cx,dz=p[i*2+1]-cz,u=dx*f.c+dz*f.s,v=-dx*f.s+dz*f.c;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}const w=Math.min(d-c,9),z=(c+d)/2;const seg=40;for(let x=a;x<b;x+=seg){const e=Math.min(b,x+seg);box(m,f,x,e,0,1.05,z-w/2,z+w/2,[186,182,174],L.concrete);for(const s of[1,-1])box(m,f,x,e,1.05,1.07,z+s*(w/2-.75)-.17,z+s*(w/2-.75)+.17,[240,200,60],0,'u')}
  const u0=a+(b-a)*.2,u1=a+(b-a)*.8;for(const s of[1,-1])m.q(f(u0,4.3,z),f(u1,4.3,z),f(u1,4.7,z+s*(w/2-.1)),f(u0,4.7,z+s*(w/2-.1)),[0,1,0],[206,212,208],L.metal);for(let x=u0+3;x<u1;x+=8){box(m,f,x-.11,x+.11,1.05,4.35,z-.11,z+.11,[104,150,138]);if(near){box(m,f,x+2,x+3.8,1.45,1.5,z-.25,z+.25,WOODS[2],L.wood);box(m,f,x+3.9,x+4,1.05,3.2,z-.05,z+.05,[120,124,122])}}}
function put(x,z,s){const k=Math.floor(x/CH)+','+Math.floor(z/CH);(stat[k]||(stat[k]=[])).push(s)}
function prep(){const split=(a,mx,fn)=>{for(let i=0;i+3<a.length;i+=2){const D=Math.hypot(a[i+2]-a[i],a[i+3]-a[i+1]),n=Math.ceil(D/mx);for(let k=0;k<n;k++)fn(a[i]+(a[i+2]-a[i])*k/n,a[i+1]+(a[i+3]-a[i+1])*k/n,a[i]+(a[i+2]-a[i])*(k+1)/n,a[i+1]+(a[i+3]-a[i+1])*(k+1)/n)}};
  for(const[p,svc]of net.rails){let q=0;split(p,40,(a,b,c,d)=>{put((a+c)/2,(b+d)/2,['r',a,b,c,d]);q+=Math.hypot(c-a,d-b);if(!svc&&q>45){q=0;put(a,b,['m',a,b,Math.atan2(d-b,c-a)])}})}
  for(const d of net.decks)put((d[0]+d[3])/2,(d[1]+d[4])/2,['d',...d]);for(const b of net.bridges)split(b.slice(0,4),40,(x,z,c,d)=>put((x+c)/2,(z+d)/2,['b',x,z,c,d,b[4]]));for(const p of net.plats){let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}put(x/p.length*2,z/p.length*2,['p',p])}
  net.poles.forEach(p=>put(p[0],p[1],['o',p]));for(const[a,b]of net.links){const p=net.poles[a],q=net.poles[b];if(Math.hypot(p[0]-q[0],p[1]-q[1])<60)put(p[0],p[1],['w',p,q])}}
const SF={r:(m,s,n)=>rail(m,s,n),m:mast,d:(m,s)=>deck(m,s),b:bridge,p:(m,s,n)=>platf(m,s[0],n),o:(m,s,n)=>pole(m,s[0],n),w(m,s,n){if(!n)return;const[p,q]=s;for(const[dy,o]of[[.02,-.8],[.02,.35],[.02,.8],[-.63,-.3],[-.63,.8],[-2.4,.1]]){const h=p=>8.6+p[3]*1.4-.06+dy,e=(p)=>[p[0]-Math.sin(p[2])*o,p[1]+Math.cos(p[2])*o],a=e(p),b=e(q);let l=null;for(let i=0;i<=7;i++){const t=i/7,c=[a[0]+(b[0]-a[0])*t-m.cx,h(p)+(h(q)-h(p))*t-.9*4*t*(1-t)*.75,a[1]+(b[1]-a[1])*t-m.cz];if(l)m.wire.push(...l,...c);l=c}}}};
const TT=[[.34,.48,.28],[.36,.5,.28],[.25,.4,.27],[.22,.38,.28],[.34,.48,.28],[.38,.52,.31]];
function blob(m,t){const[x,z,k,s]=t;if(k===4||k===7)return;const h=[6.4,3.8,4.4,8.4,1,5.8][k]*s,r=[2.5,1.4,1.3,1.6,.6,2.7][k]*s,y0=[2,1.3,.9,1,0,1.9][k]*s,c=TT[k].map(v=>v*255*(.88+((x*7+z*3)%1+1)%1*.24)),K=5,mid=y0+(h-y0)*(k===3?.18:.42);const P=i=>{const a=i/K*6.283+x;return[x+Math.cos(a)*r,mid,z+Math.sin(a)*r]};for(let i=0;i<K;i++){const a=P(i),b=P(i+1),n=[(a[0]+b[0]-2*x)/2/r*.8,.55,(a[2]+b[2]-2*z)/2/r*.8];m.q(a,b,[x,h,z],[x,h,z],n,c,L.hedge,.85,1.05);m.q(b,a,[x,y0,z],[x,y0,z],[n[0],-.3,n[2]],mul(c,.8),L.hedge,.75,.6)}const b=frame(x,z,0);box(m,b,-.12*s,.12*s,0,mid,-.12*s,.12*s,[96,78,60],0,'tu')}
function lowWall(m,w){const[a,b,c,d,st]=w,D=Math.hypot(c-a,d-b)||1,n=[(b-d)/D,0,(c-a)/D],h=.95,col=st===15?[236,216,170]:[203,207,191];m.q([a,0,b],[c,0,d],[c,h,d],[a,h,b],n,col,0);m.q([c,0,d],[a,0,b],[a,h,b],[c,h,d],n.map(v=>-v),col,0)}
function build(k,near){const[i,j]=k.split(',').map(Number),m=new Mesh((i+.5)*CH,(j+.5)*CH),c=city[k]||{b:[],w:[],t:[],p:[]};for(const b of c.b)building(m,b,near);for(const w of c.w)if(w[4]>=15){if(near)wall(m,[w[0],w[1],w[2],w[3],w[4]-10,w[5]]);else lowWall(m,w)}else if(near||w[4]>=5)wall(m,w);if(!near)for(const t of c.t)blob(m,t);for(const p of c.p)PR[p[0]]?.(m,p[1],p[2],p[3],p[4],p[5],near);for(const s of stat[k]||[])SF[s[0]](m,s.slice(1),near);const o=m.out();if(near){const t=c.t.flat(),g=c.g||[];for(let n=0;n<g.length;n+=2){const h=(g[n]*7.13+g[n+1]*3.7)%1;t.push(i*CH+g[n]/10,j*CH+g[n+1]/10,h>.94?4:6,h>.94?.6+h*.3:1.3+h*1.3)}o.trees=new Float32Array(t)}else o.trees=null;return o}
onmessage=e=>{const d=e.data;if(d.init){Promise.all([d.city?Promise.resolve(d.city):fetch(d.init+'city.json').then(r=>r.json()),d.net]).then(([c,n])=>{city=c;net=n;featured=d.featured||null;prep();const s=new Set([...Object.keys(c),...Object.keys(stat)]);postMessage({ready:[...s]})}).catch(x=>postMessage({error:String(x)}));return}
  LITE=d.lite;const o=build(d.k,d.near);postMessage({k:d.k,near:d.near,o},[o.P.buffer,o.N.buffer,o.C.buffer,o.sg.buffer,o.wire.buffer])};


// Original late-Showa / early-Heisei suburban district.
// All roads, lots and addresses are fictional; built from familiar residential typologies.
export function makeDistrict(){
  const CH=160,edge=112,city={},xs=[-104,-52,0,52,104],zs=[-104,-52,0,52,104];
  const roadW=5.2,margin=3.65;
  const net={bounds:[-112,-112,112,112],bake:{x:-120,z:-120,w:240,h:240},sun:{morning:[132,45],sunset:[255,19],night:[35,30]},names:[],rname:[],poles:[],links:[],rails:[],decks:[],bridges:[],plats:[],routes:[]};
  const rand=(i,j,k)=>{const n=Math.sin(i*59.27+j*91.14+k*23.57)*43758.5453;return n-Math.floor(n)};
  const chunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);return city[k]||(city[k]={b:[],w:[],p:[],t:[],g:[]})};
  const tree=(x,z,k=1,s=1)=>chunk(x,z).t.push([x,z,k,s]);
  const prop=(p,x,z,a=0,w=0,d=0)=>chunk(x,z).p.push([p,x,z,a,w,d]);
  const wall=(x,z,a,b,st=5,sd=.3)=>{if(Math.hypot(x-a,z-b)<.65)return;chunk((x+a)*.5,(z+b)*.5).w.push([x,z,a,b,st,sd])};
  const places=[
    {jp:'春の小径',en:'Spring Lane',x:12,z:0,k:'lane'},
    {jp:'みどり公園',en:'Midori playground',x:29,z:5,k:'park'},
    {jp:'ひまわり保育園',en:'Sunflower nursery',x:-25,z:-52,k:'school'},
    {jp:'夕やけ商店',en:'Corner grocery',x:-52,z:27,k:'shop'},
    {jp:'あじさい通り',en:'Hydrangea Street',x:76,z:52,k:'lane'},
    {jp:'静かな小道',en:'Quiet lane',x:-78,z:52,k:'lane'}
  ];
  const roadNames=['Maple Lane','Sakura Street','Spring Lane','Hydrangea Street','Willow Lane'];
  function lot(x,z,angle,lotW,lotD,i,j,k,hero=false){
    // Local +z faces the lane; the house footprint is well behind the gate.
    const r=rand(i,j,k),p=rand(j,k,i+7),parking=hero?1:r<.10?0:r<.57?1:-1;
    const variant=hero?0:(Math.floor(rand(i+19,j,k)*6)%6);
    const palette=hero?0:Math.floor(rand(i,j+19,k)*8);
    const w=hero?8.55:Math.min(lotW-(parking?5.2:2.7),7.7+r*1.35),
      d=hero?7.9:7.05+p*2.25;
    const front=hero?4.6:3.5+rand(j,k,i+4)*1.3;
    const h=variant===5?3.15:5.72+rand(k,i,j)*.42;
    const ca=Math.cos(angle),sa=Math.sin(angle),shift=parking?-parking*1.40:(p-.5)*.8;
    const rot=(X,Z)=>[x+X*ca-Z*sa,z+X*sa+Z*ca];
    const [hx,hz]=rot(shift,-front-d*.5);
    const plot=[-lotW*.5-shift,lotW*.5-shift,-lotD+front+d*.5,front+d*.5];
    const entry=hero?-.96:variant%2?-.65:1.05;
    const pk=parking? (parking>0?plot[1]-1.65:plot[0]+1.65):0;
    const meta={district:1,variant,palette,plot,parking,pk,entry,hero,hasCar:parking!==0&&(hero||p>.37)};
    chunk(hx,hz).b.push([0,h,0,[hx,hz,angle,w,d],null,meta]);
    const at=(X,Z)=>[hx+X*ca-Z*sa,hz+X*sa+Z*ca], path=(a,b,c,d,st,sd)=>{const A=at(a,b),B=at(c,d);wall(...A,...B,st,sd)};
    const [l,u,back,fz]=plot;
    const gaps=[[entry-.73,entry+.73]];if(parking)gaps.push([pk-1.55,pk+1.55]);
    gaps.sort((a,b)=>a[0]-b[0]);let from=l+.12;
    for(let g=0;g<gaps.length;g++){
      const a=Math.max(l+.18,gaps[g][0]),b=Math.min(u-.18,gaps[g][1]);
      if(a>from+.65)path(from,fz,a,fz,hero?5:(variant===3?6:5),palette*.09);
      from=Math.max(from,b);
    }
    if(u-.12>from+.65)path(from,fz,u-.12,fz,hero?5:(variant===3?6:5),palette*.09);
    path(l+.12,fz,l+.12,back+.25,variant===3?6:5,.15);
    path(u-.12,fz,u-.12,back+.25,variant===4?6:5,.21);
    path(l+.12,back+.25,u-.12,back+.25,6,.3);
    // Rounded trees provide distinct greenery above the street wall, not a solid forest.
    const gardenX=parking? -parking*(lotW*.5-1.65)-shift:l+1.45;
    const [tx,tz]=at(gardenX,fz-1.9);tree(tx,tz,hero?5:r>.52?1:5,hero?.84:.62+r*.27);
    if(p>.56){const [a,b]=at(gardenX,back+2.0);tree(a,b,3,.76+p*.2)}
    if(meta.hasCar){const [a,b]=at(pk,fz-3.2);prop('car',a,b,angle+Math.PI/2)}
    if((hero||r>.67)&&!parking){const [a,b]=at(u-1.0,fz-1.8);prop('bike',a,b,angle)}
  }

  // 4 × 4 blocks, three spacious lots per frontage. The park opposite the
  // arrival house opens the sight line and gives a playable green space.
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x0=xs[i]+margin,x1=xs[i+1]-margin,z0=zs[j]+margin,z1=zs[j+1]-margin;
    const W=x1-x0,D=z1-z0,cx=(x0+x1)*.5,cz=(z0+z1)*.5;
    if(i===2&&j===2){
      prop('districtPark',cx,cz,0,W,D);
      for(const x of [x0+3,x1-3])for(const z of [z0+4,z1-4,cz])tree(x,z,0,.9);
      wall(x0+.4,z0+.4,x0+.4,z1-.4,7,.1);wall(x1-.4,z0+.4,x1-.4,z1-.4,7,.1);
      wall(x0+.4,z1-.4,x1-.4,z1-.4,7,.1);
      wall(x0+.4,z0+.4,x0+6.2,z0+.4,7,.1);wall(x0+18.5,z0+.4,cx-3,z0+.4,7,.1);wall(cx+3,z0+.4,x1-.4,z0+.4,7,.1);
      prop('bench',x0+7,z0+5,0);prop('bench',x1-7,z0+5,Math.PI);
      prop('bench',x0+8,z1-5,0);prop('post',x0+1.0,z0+1.0,0);continue;
    }
    if(i===1&&j===0){
      const x=cx,z=z0+13;
      chunk(x,z).b.push([0,4.15,0,[x,z,0,25.5,11.2],null,{district:1,variant:6,palette:6,community:true}]);
      for(const a of [x0+2,x1-2])for(const b of [z0+3,z1-3])tree(a,b,0,.85);
      wall(x0,z0,x1,z0,6,.15);wall(x0,z0,x0,z1,6,.15);wall(x1,z0,x1,z1,6,.15);
      wall(x0,z1,cx-3,z1,7,.1);wall(cx+3,z1,x1,z1,7,.1);
      prop('districtPark',cx,z1-12,0,31,20);continue;
    }
    if(i===0&&j===2){
      // A little original neighborhood grocery, not a branded show location.
      const x=x1-10,z=z0+11;
      chunk(x,z).b.push([3,3.6,1,[x,z,0,12.6,9.8]]);
      prop('vend',x1-1.4,z+2,Math.PI/2);prop('bike',x1-1.3,z-2,Math.PI/2);
      tree(x0+3,z0+5,0,.95);
      // Two small homes along the opposite edge.
      for(let k=0;k<3;k++)lot(x0+(k+.5)*W/3,z1,0,W/3,(D-1)/2,i,j,k+3);
      continue;
    }
    for(let k=0;k<3;k++){
      const x=x0+(k+.5)*W/3;
      lot(x,z0,Math.PI,W/3,(D-1.0)*.5,i,j,k);
      lot(x,z1,0,W/3,(D-1.0)*.5,i,j,k+3,i===2&&j===1&&k===0);
    }
  }

  // Utility poles are kept outside driveways and crosswalks. Low sagging
  // wires, roadside drains and modest lighting define the Japanese street.
  for(let j=0;j<zs.length;j++){
    let prev=-1;for(let i=0;i<8;i++){const x=j===2&&i===4?19.05:-100+i*28+.7,z=zs[j]-3.15;
      if(x>102)continue;const n=net.poles.length;net.poles.push([x,z,0,.30+rand(i,j,4)*.6]);
      if(prev>=0)net.links.push([prev,n]);prev=n;}
  }
  for(let i=0;i<xs.length;i+=2){let prev=-1;for(let j=0;j<8;j++){
    const x=xs[i]+3.05,z=-96+j*27.7,n=net.poles.length;
    net.poles.push([x,z,Math.PI/2,.24+rand(i,j,9)*.7]);if(prev>=0)net.links.push([prev,n]);prev=n;
  }}
  for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length;j++){
    if((i+j)%3===0)prop('mirror',xs[i]-3.15,zs[j]+3.15,Math.PI/4);
    if((i+j)%4===0)prop('stop',xs[i]-4.2,zs[j]+.2,Math.PI/2,5.2,1);
  }

  // Ground format matches the original renderer and Walker's road graph.
  // Polygons are layered, road segments use the existing quantized layout.
  const layers=Array.from({length:6},()=>({P:[],C:[],I:[],S:[]}));
  const rect=(layer,x0,z0,x1,z1,k)=>{
    if(x1<=x0||z1<=z0)return;
    const l=layers[layer],o=l.C.length;l.P.push(x0,z0,x1,z0,x1,z1,x0,z1);l.C.push(k,k,k,k);l.I.push(o,o+1,o+2,o,o+2,o+3);
  };
  const seg=(layer,x0,z0,x1,z1,half,k)=>{
    // tile centre is (0,0), quantization preserved for collision/map data
    const n=layer===3?Math.ceil(Math.hypot(x1-x0,z1-z0)/14):1;
    for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;layers[layer].S.push(Math.round((x0+(x1-x0)*a)*50),Math.round((z0+(z1-z0)*a)*50),Math.round((x0+(x1-x0)*b)*50),Math.round((z0+(z1-z0)*b)*50),Math.round(half*100),k);}
  };
  rect(0,-edge,-edge,edge,edge,1);
  // Narrow pastel drainage and paving strips along both sides of every lane.
  for(let j=0;j<zs.length;j++){const z=zs[j];seg(2,-edge,z,edge,z,3.48,15);seg(3,-edge,z,edge,z,roadW/2,3);net.rname.push([roadNames[j],[-edge,z,edge,z],roadW]);}
  for(let i=0;i<xs.length;i++){const x=xs[i];seg(2,x,-edge,x,edge,3.48,15);seg(3,x,-edge,x,edge,roadW/2,3);net.rname.push(['Residential lane',[x,-edge,x,edge],roadW]);}
  // Broken curb strips, a few marks, and linear drainage rather than highway paint.
  for(let j=0;j<zs.length;j++)for(let i=0;i+1<xs.length;i++){
    const z=zs[j],a=xs[i]+3.5,b=xs[i+1]-3.5;
    for(const s of[-1,1]){
      rect(4,a,z+s*2.78-.09,b,z+s*2.78+.09,23);
      rect(4,a,z+s*3.16-.045,b,z+s*3.16+.045,16);
      for(let x=a+4;x<b-2;x+=11)rect(5,x,z+s*2.78-.22,x+.38,z+s*2.78+.22,23);
    }
  }
  for(let i=0;i<xs.length;i++)for(let j=0;j+1<zs.length;j++){
    const x=xs[i],a=zs[j]+3.5,b=zs[j+1]-3.5;
    for(const s of[-1,1]){
      rect(4,x+s*2.78-.09,a,x+s*2.78+.09,b,23);
      rect(4,x+s*3.16-.045,a,x+s*3.16+.045,b,16);
    }
  }
  // Small crosswalks outside school and park entrances, not a city center.
  for(const [x,z] of [[-25,-52],[26,0]])for(let i=-2;i<=2;i++)rect(5,x+i*.62-.14,z-2.28,x+i*.62+.14,z+2.28,16);
  rect(1,3.8,3.8,48.2,48.2,7);
  rect(1,-48.2,-100.2,-3.8,-55.8,5);
  // A smooth curve of greenery beyond the last roads creates a soft village edge.
  for(let i=-103;i<=103;i+=8.6){
    tree(i,-110,0,1.1+rand(i,4,1)*.36);tree(i,110,0,1+rand(i,2,6)*.4);
    tree(-110,i,3,1.12);tree(110,i,0,1.16);
  }
  const data=[],alloc=(a,Type)=>{while(data.length%4)data.push(0);const offset=data.length;data.push(...new Uint8Array(new Type(a).buffer));return offset};
  const l=layers.map(a=>[a.C.length,alloc(a.P,Float32Array),alloc(a.C,Uint8Array),a.I.length,alloc(a.I,Uint32Array),a.S.length/6,alloc(a.S,Int16Array)]);
  const ground={T:224,ext:{x0:-edge,x1:edge,z0:-edge,z1:edge},tiles:{'-.5,-.5':l},water:{v:[],i:[]},bank:{v:[],i:[]},WL:-1};
  // Front-facing arrival in the lane opposite the generous original family lot.
  // House is at first north-side lot of block [0,52] × [-52,0].
  const hero=Object.values(city).flatMap(c=>c.b).find(b=>b[5]?.hero);
  const starter={x:hero[3][0]+3.3,z:6.2,hx:hero[3][0]+1.05,hz:hero[3][1],yaw:Math.atan2(-2.25,6.2-hero[3][1])};
  return {city,net,ground,bin:new Uint8Array(data).buffer,places,starter};
}

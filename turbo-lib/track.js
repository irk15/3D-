// A closed loop. Everything is positioned by distance along it (s) and sideways offset (x).
import * as THREE from 'three';
export function makeTrack(points,n=1400){
  const curve=new THREE.CatmullRomCurve3(points,true,'centripetal');
  const length=curve.getLength();
  const P=[],T=[],S=[];
  for(let i=0;i<n;i++){ const u=i/n; P.push(curve.getPointAt(u)); T.push(curve.getTangentAt(u).normalize()); S.push(new THREE.Vector3(-T[i].z,0,T[i].x).normalize()); }
  const wrap=s=>((s%length)+length)%length;
  const at=(s,x=0,out={pos:new THREE.Vector3(),tan:new THREE.Vector3(),side:new THREE.Vector3()})=>{
    const f=wrap(s)/length*n,i=Math.floor(f)%n,j=(i+1)%n,k=f-Math.floor(f);
    out.pos.lerpVectors(P[i],P[j],k); out.tan.lerpVectors(T[i],T[j],k).normalize(); out.side.lerpVectors(S[i],S[j],k).normalize();
    out.pos.addScaledVector(out.side,x); return out; };
  // signed bend ahead, for pushing cars to the outside of corners
  const bend=s=>{const a=at(s).tan,b=at(s+8).tan;return (a.x*b.z-a.z*b.x)/8;};
  const near=(x,z,stride=4)=>{let d=1e18,bi=0;for(let i=0;i<n;i+=stride){const dx=P[i].x-x,dz=P[i].z-z,q=dx*dx+dz*dz;if(q<d){d=q;bi=i;}}return{d:Math.sqrt(d),i:bi,y:P[bi].y,s:bi/n*length};};
  // ribbon mesh between two sideways offsets
  const ribbon=(x0,x1,lift=0,s0=0,s1=length,vScale=.1,segs=n)=>{
    const pos=[],uv=[],idx=[],o={pos:new THREE.Vector3(),tan:new THREE.Vector3(),side:new THREE.Vector3()};
    for(let i=0;i<=segs;i++){const s=s0+(s1-s0)*i/segs;for(const x of[x0,x1]){at(s,x,o);pos.push(o.pos.x,o.pos.y+lift,o.pos.z);uv.push(x===x0?0:1,s*vScale);}
      if(i<segs){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g; };
  return {curve,length,at,bend,near,ribbon,wrap};
}

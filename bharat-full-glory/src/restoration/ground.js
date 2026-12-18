export const HAMPI='mahanavami-dibba', BELUR='belur-chennakeshava';
import { samples } from './ground-samples.js';

// Interpolate only in the neighbourhood of the drone samples. Keep a
// level apron at the architecture, and fade back to datum at coverage gaps.
export function groundOffset(site,x,z){
  const hampi=site==='mahanavami-dibba';
  const edge=hampi?Math.max(z-35,-z-37,x-39,-x-60):Math.max(z-76,-z-43,x-83,-x-64);
  if(edge<=0)return 0;
  const radius=hampi?9:16;
  let w=0,sum=0;
  for(const [a,b,h] of samples[site]){
    const q=1-((x-a)**2+(z-b)**2)/(radius*radius);
    if(q<=0)continue;
    sum+=q*q*(h+(hampi?7.62:0));
    w+=q*q;
  }
  return Math.min(1,edge/5)*sum/Math.max(1,w);
}

// Tessellate the outside sheet only. Splitting long edges by length gives
// identical boundary samples in neighbouring triangles, including the seam.
export function grade(T,geo,site){
  const p=geo.attributes.position, idx=geo.index, out=[];
  const vertex=i=>[p.getX(i),p.getZ(i)];
  function split(a,b,c){
    const d=([x,z],[u,v])=>(x-u)**2+(z-v)**2;
    const ab=d(a,b),bc=d(b,c),ca=d(c,a);
    if(Math.max(ab,bc,ca)>36){
      if(bc>ab && bc>=ca)[a,b,c]=[b,c,a];
      else if(ca>ab && ca>bc)[a,b,c]=[c,a,b];
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      split(a,m,c);split(m,b,c);
    }else for(const [x,z] of [a,b,c])out.push(x,groundOffset(site,x,z),z);
  }
  for(let i=0;i<idx.count;i+=3)split(vertex(idx.getX(i)),vertex(idx.getX(i+1)),vertex(idx.getX(i+2)));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(out,3));
  const uv=[];
  for(let i=0;i<out.length;i+=3)uv.push(out[i],-out[i+2]);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

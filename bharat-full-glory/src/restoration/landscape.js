// A designed middle distance between the local scan apron and the distant
// sky mesh. No reconstructed building or surviving survey point is moved.
import { districts, occupied } from './settlements.js';
import { samples } from './ground-samples.js';
import { HAMPI, BELUR, groundOffset } from './ground.js';

const id = 'landscape';
const { sin, cos, hypot, min, max } = Math;
const turn = 2 * Math.PI;

// A small opaque cutout made from radiating sprays. Mipmaps average
// coverage at distance. A solid core keeps light from leaking through.
function leafSprays(T) {
  const n=128, rgba=new Uint8Array(n*n*4);
  let seed=841;
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let k=0;k<134;k++){
    const a=k*2.39996, r=Math.sqrt(next())*51;
    const x=64+r*cos(a), y=64+r*sin(a), shade=.45+.28*next()+.34*y/n;
    for(let i=0;i<18;i++){
      const b=a+2.4*i, radius=next()*12;
      const cx=Math.round(x+radius*cos(b)),cy=Math.round(y+radius*sin(b));
      const v=min(255,Math.round((190+next()*70)*shade));
      for(let j=-2;j<=2;j++)for(let l=-2;l<=2;l++){
        const u=l*cos(b)+j*sin(b),w=l*sin(b)-j*cos(b);
        if(u*u+2.4*w*w>5 || cx+l<0 || cx+l>=n || cy+j<0 || cy+j>=n)continue;
        const p=4*((cy+j)*n+cx+l);
        rgba[p]=v; rgba[p+1]=v; rgba[p+2]=v*.86; rgba[p+3]=255;
      }
    }
  }
  const map=new T.DataTexture(rgba,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.name='restoration foliage sprays';
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const material=new T.MeshStandardMaterial({map,alphaTest:.38,side:T.DoubleSide,roughness:.94});
  material.name='restoration foliage';
  const points=[],uv=[],normals=[];
  for(let k=0;k<4;k++){
    const a=k*2.4;
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      const v=new T.Vector3(i*1.34,j*1.29,.31).applyAxisAngle(new T.Vector3(1,0,0),k===3?1.48:(k-1)*.39);
      v.applyAxisAngle(new T.Vector3(0,1,0),a);
      points.push(...v.toArray());
      normals.push(...v.normalize().toArray());
      uv.push((i+1)/2,(j+1)/2);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,size] of [['position',points,3],['normal',normals,3],['uv',uv,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  return {geo,material};
}

export function buildLandscape({ THREE: T, kit, mats, L }) {
  const dry = L.groundY != null;
  const base = dry ? L.groundY - .02 : 0;
  const group = new T.Group();
  group.name = id;
  const smooth = T.MathUtils.smoothstep;
  let seed = dry ? 1520 : 1870;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  // Signed clearance from paths, waterworks and settlement blocks. Leave
  // room for the complete sample kernel plus the diagonal of one grid cell.
  const points = samples[dry ? HAMPI : BELUR];
  function clearance(x,z) {
    const court = dry ? max(-x-161, x-42, -z-49, z-107)
      : min(max(-x-66, x-84, -z-45, z-78), max(-x+68, x-157, -z-41, z-55));
    if (court < 4) return 0;
    let d2 = Infinity;
    for (const [a,b] of points) d2 = min(d2,(x-a)**2+(z-b)**2);
    return min(court, Math.sqrt(d2) - (dry ? 9 : 16));
  }

  // Granite spurs with subsidiary ridges vs. gentler wooded slopes. All
  // offsets and colours are artistic. Dip below the existing ground at
  // the seam, instead of drawing a decal over the courtyards.
  const step = 3, half = 60, n = 2*half+1;
  const positions = [], colours = [], uv = [], indices = [];
  const light = new T.Color(dry ? '#ffebd9' : '#dee58b');
  const shade = new T.Color(dry ? '#99814e' : '#608560');
  const tint = new T.Color();
  const heights = [], clear = [];
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const x = (i-half)*step, z = (j-half)*step;
    const r = hypot(x,z);
    const margin = clearance(x,z);
    const near = smooth(margin,5,33);
    const grade = occupied(dry,x,z) ? 0 : occupied(dry,x,z,4) ? .14 : occupied(dry,x,z,8) ? .45 : 1;
    const blend = grade * near * (1-smooth(r,149,178));
    const wave = .47 + .21*sin(.074*x-.031*z+.8*cos(.07*z))
      + .18*cos(.12*z+.055*x) + .09*sin(.19*x+.13*z) + .05*cos(.41*z-.28*x);
    const spur = .5+.5*cos(.062*x+.039*z+1.6*sin(.055*z));
    const mass = dry ? (3+19*spur)*wave*wave : 1.1+6*wave*wave;
    const y = -.36 + blend*(.85+mass);
    heights.push(y);
    clear.push(margin);
    positions.push(x,base+y,z);
    const cover = .5+.22*cos(.18*x+.11*z)+.19*sin(.06*x-.14*z)+.09*rand();
    tint.copy(light).lerp(shade, dry ? cover*(1-.69*wave) : cover);
    // Broad exposed ridges and deeper colour in hollows. Preserve
    // the seeded sequence for trees and stones.
    const outcrop=smooth(wave+.16*spur,.37,.83);
    const swale=(1-outcrop)*smooth(cover,.31,.73);
    tint.lerp(light,.23*outcrop).lerp(shade,.42*swale);
    tint.multiplyScalar(.82+.29*wave+.08*rand()-.12*swale);
    // Match the exposed soil colour at the ground intersection.
    tint.lerp(new T.Color(0xffffff),1-smooth(y,-.08,1.45));
    colours.push(tint.r,tint.g,tint.b);
    uv.push(x+1.8*cos(.03*z), -z+2.7*sin(.051*x));
    if (i && j) {
      const k = j*n+i;
      if (max(heights[k],heights[k-1],heights[k-n],heights[k-n-1])>0)
        indices.push(k-n-1,k-1,k-n, k-n,k-1,k);
    }
  }
  const terrain = new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  terrain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  terrain.setIndex(indices);
  terrain.computeVertexNormals();
  group.add(kit.mesh(terrain,mats.earth,id));

  // Place the roots and stone footings on the rendered triangles, not the
  // smooth function between vertices. Reject the feathered edge of the mesh.
  function soil(x,z) {
    if (hypot(x,z)>159 || occupied(dry,x,z,3)) return null;
    const a = x/step+half, b = z/step+half;
    const k = Math.floor(b)*n+Math.floor(a);
    if (min(clear[k],clear[k+1],clear[k+n],clear[k+n+1])<10) return null;
    const u = a%1, v = b%1;
    const y = u+v<=1
      ? heights[k]*(1-u-v)+heights[k+1]*u+heights[k+n]*v
      : heights[k+n+1]*(u+v-1)+heights[k+n]*(1-u)+heights[k+1]*(1-v);
    return y>.12 ? base+y : null;
  }

  const rocks = [], crowns = [], stems = [], trunks=[];
  function limb(x,y,z,dx,dy,dz,r) {
    const v=new T.Vector3(dx,dy,dz), length=v.length();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    stems.push([new T.Matrix4().compose(new T.Vector3(x+dx/2,y+dy/2,z+dz/2),q,
      new T.Vector3(r,length+.07,r)),new T.Color('#5c4636')]);
  }
  function place(batch, colour, ...args) {
    batch.push([kit.mat(...args), new T.Color(colour).multiplyScalar(.78+.4*rand())]);
  }
  // A common joint direction per outcrop. Smaller talus pieces erode the
  // line where each pile meets the slope. The blocks have rounded corners.
  if (dry) for (let i=0; i<42; i++) {
    const a = turn*rand(), r = 82+69*rand(), axis = 1.14+.56*sin(3*a);
    const cx = r*cos(a), cz = r*sin(a);
    for (let j=0; j<11; j++) {
      const u = (rand()-.5)*31, v = (rand()-.5)*17;
      const x = cx+u*cos(axis)-v*sin(axis), z = cz+u*sin(axis)+v*cos(axis);
      const y = soil(x,z);
      if (y===null) continue;
      const scale = (.58+rand()*3.7)*(1.25-Math.abs(v)/12);
      const layers = scale>2.4 ? 2+Math.floor(2*rand()) : 1;
      let top = y-scale*.53;
      for (let k=0; k<layers; k++) {
        const s = scale*(1-.18*k), h = s*(.48+.4*rand());
        place(rocks, rand()<.35 ? '#996443' : '#cf9366',
          x+.22*s*sin(k),top+h,z+.14*s*cos(k),.14*rand(),-axis+.26*rand(),.19*rand()-.1,
          s*1.44,h,s);
        top += h*1.76;
      }
    }
  }
  // Uneven groves interspersed with ground-hugging scrub. Cluster crown
  // lobes around the branch tips, with lighter foliage above.
  for (let i=0; i<(dry ? 52 : 104); i++) {
    const a = turn*rand(), r = 65+89*rand();
    for (let j=0; j<10; j++) {
      const x = r*cos(a)+rand()*29-14.5, z = r*sin(a)+rand()*29-14.5;
      const y = soil(x,z);
      if (y===null) continue;
      const s = .46+rand()*(dry ? .65 : 1.06);
      if (rand()<(dry ? .78 : .54)) {
        place(crowns,dry ? '#85803b' : '#647e32',x,y+s*.36,z,0,a+j,.15,2.1*s,s,1.42*s);
        continue;
      }
      const h = s*(3.5+rand()*3);
      const lean=.51*s*sin(x+z);
      limb(x,y-.33,z,lean,h*.54+.33,0,.34*s);
      limb(x+lean,y+.52*h,z,-lean,h*.53,0,.205*s);
      for (let k=0; k<5; k++) {
        const t = a+k*2.4, width = s*(1.86+rand());
        const d = k===4 ? 0 : width*(.89+.26*cos(t+z));
        const bx=d*cos(t),bz=d*sin(t);
        limb(x+lean,y+.50*h,z,.64*bx-lean,.25*h,.64*bz,.17*s);
        limb(x+.64*bx,y+.75*h,z,.36*bx,.31*h+(k===4?1.5*s:0),.36*bz,.108*s);
        place(crowns, k===4 ? (dry ? '#919343' : '#738c38') : (dry ? '#656333' : '#415e2d'),
          x+d*cos(t), y+h+(k===4 ? 2.3 : .8*rand())*s,z+d*sin(t),
          0,t,.2*rand(),width,width*(dry ? .65 : .88),width*.91);
      }
    }
  }
  // Designed shade along the two approaches. Keep the principal axes clear.
  // A single crown mesh has drooping ribs and strips of individual leaflets.
  const palms=[], blades=[], normals=[], tex=[];
  function tri(a,b,c) {
    for(const p of [a,b,c,c,b,a]) {
      blades.push(...p); normals.push(0,1,0); tex.push(p[0],p[2]);
    }
  }
  const ribs=dry?11:15, segments=dry?7:10;
  for(let k=0;k<ribs;k++){
    const a=k*2.39996, r=2.45+rand()*1.1, slope=.25+1.5*rand();
    const point=(t,w)=>[r*t*cos(a)-w*sin(a),t*(slope+2-3.35*t)-Math.abs(w)*.63,r*t*sin(a)+w*cos(a)];
    for(let i=0;i<segments;i++){
      const t=i/segments, u=t+1/segments;
      tri(point(t,-.055),point(t,.055),point(u,.04));
      tri(point(u,.04),point(u,-.04),point(t,-.055));
      for(const side of [-1,1])tri(point(t,0),point(u,0),point(t+.17,side*(.07+.34*sin(t*3.14))));
    }
  }
  // A second, upward flush of newer leaves breaks the flat umbrella outline.
  for(let k=0;k<7;k++){
    const a=k*2.4+.7;
    const tip=(t,w)=>[1.84*t*cos(a)-w*sin(a),t*(3.45-1.9*t)-Math.abs(w)*.72,1.84*t*sin(a)+w*cos(a)];
    for(let i=0;i<8;i++){
      const t=i/8,u=t+.125;
      tri(tip(t,-.038),tip(t,.038),tip(u,0));
      for(const side of [-1,1])tri(tip(t,0),tip(u,0),tip(u+.09,side*(.05+.28*sin(t*3.14))));
    }
  }
  const frond=new T.BufferGeometry();
  for(const [key,values,size] of [['position',blades,3],['normal',normals,3],['uv',tex,2]])
    frond.setAttribute(key,new T.Float32BufferAttribute(values,size));
  // Use a distinct normal on the reverse of each leaf.
  frond.computeVertexNormals();
  const clusters=dry ? [[-147,25],[-112,27],[-81,38],[-103,84],[-146,63],[-120,89],[-35,51],[10,50],[-152,-30],[-72,-30]]
    : [[81,10],[81,-8],[105,21],[105,-20],[128,23],[128,-17],[95,42],[110,-34],[145,43],[-71,28],[48,84],[-33,-54],[24,-55],[65,86]];
  for(const [cx,cz] of clusters){
    // Break up the regular files of three around the dry court. Keep
    // the street edges and the approach to the hall free of trunks.
    const angle=dry?rand()*turn:0;
    const count=dry?2+Math.floor(rand()*2):3;
    for(let k=0;k<count;k++){
      const span=dry?(k-(count-1)/2)*(2.6+rand()):0;
      const x=cx+(dry?span*cos(angle):1.15*(k-1));
      const z=cz+(dry?span*sin(angle)+rand()-.5:rand()*4-2+2*(k-1));
      const h=5+rand()*6, scale=.68+rand()*.47;
      const y=base+groundOffset(dry?HAMPI:BELUR,x,z);
      place(trunks,'#8b7357',x,y-.4,z,0,x+z,0,.24,h+.4,.24);
      place(palms,k===0?'#96933e':'#647837',x,y+h,z,0,turn*rand(),0,scale,scale,scale);
      for(let j=0;j<4;j++){
        const w=.42+rand()*.94;
        place(crowns,dry?'#87813b':'#627332',x+2*rand()-1,y+.21*w,z+rand()*2-1,0,j,0,w,w*.65,w);
      }
    }
  }
  scatter(palms,frond,mats.foliage);
  function scatter(batch, shape, material) {
    if (!batch.length) return;
    const geo = kit.builder().add(shape).build();
    group.add(kit.instanced(geo,material,id,batch.map(v=>v[0]),batch.map(v=>v[1])));
  }
  let rock;
  if (rocks.length) {
    rock = new T.IcosahedronGeometry(1,1);
    const p = rock.attributes.position;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const scale = (1+.103*sin(5*x+4*z-3*y)+.08*y*x)/Math.pow(x**4+y**4+z**4,.25);
      p.setXYZ(i,x*scale+.13*y,Math.max(-.93,y*scale+.11*x),z*scale-.08*y);
    }
    // Preserve rounded normal transitions on weathered outcrops.
    for(let i=0;i<p.count;i++){
      const normal=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i));
      normal.set(normal.x**3,normal.y**3,normal.z**3).normalize();
      rock.attributes.normal.setXYZ(i,...normal.toArray());
    }
    scatter(rocks,rock,mats.earth);
  }
  scatter(stems,new T.CylinderGeometry(.54,1,1,5,1,true),mats.timber);
  // Flat-bottomed, lobed growth with coherent light across adjacent facets.
  const crown=new T.IcosahedronGeometry(1,0);
  const cp=crown.attributes.position;
  for(let i=0;i<cp.count;i++){
    const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
    const k=1+.16*sin(8*x+5*z)*cos(7*y-3*z)+.09*cos(11*z+6*y);
    cp.setXYZ(i,.78*k*x,.79*k*y*(y<0?.68:1),.8*k*z);
  }
  scatter(crowns,crown,mats.foliage);
  const sprays=leafSprays(T);
  group.add(kit.instanced(sprays.geo,sprays.material,id,crowns.map(c=>c[0]),crowns.map(c=>c[1])));

  // A palm narrows above the flared root stock. Leave the crown and root
  // fixed while the middle of the stem curves towards the open sky.
  const bark=new T.CylinderGeometry(1,1,1,9,48,true);
  const pos=bark.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=pos.getY(i)+.5;
    const r=.68+.52*Math.exp(-19*t)+.13*t+.046*cos(24*Math.PI*t);
    pos.setXYZ(i,pos.getX(i)*r+2.27*sin(Math.PI*t),t,pos.getZ(i)*r);
  }
  bark.computeVertexNormals();
  scatter(trunks,bark,mats.timber);
  group.add(districts(T,kit,mats,dry,base,rock,sprays));
  return group;
}

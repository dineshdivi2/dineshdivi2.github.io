// Illustrative street alignments and land use only. No individual lot,
// shrine, crop or light is claimed as a surveyed or documented location.
import { grids } from '../app/regional-heights.js';

const {sin, cos, hypot, atan2, abs, min, max, PI} = Math;
const turn = 2*PI;
const streets = [
  [ // Belur. Short, bent lanes around the walled court, opening east.
    [-87,-71, 46,-66], [58,-67,161,-76], [-88,-53,-91,94],
    [-76,103,63,102], [76,103,191,86], [178,1,287,-13],
    [190,-51,297,-65], [208,35,318,47], [18,-104,75,-127], [101,-122,154,-119],
    [-149,-91,-134,58], [-113,178,-54,143], [-32,144,40,158], [69,148,167,122],
    [-12,-155,-110,-146], [190,-112,277,-146], [-207,118,-196,-6],
    [229,104,288,140], [31,-210,136,-188], [-140,-177,-223,-91],
    [3,211,128,182], [310,-28,387,-10],
  ],
  [ // Hampi. Service courts, detached compounds, roads between rocky spurs.
    [-146,-69,-32,-69,'court'], [-20,-75,68,-77,'court'],
    [67,-50,74,57,'court'], [-158,133,-24,130], [7,134,96,143],
    [-190,-59,-192,93,'court'], [-163,-145,-76,-118], [-31,-115,42,-131], [66,-138,117,-125],
    [129,-101,144,-25], [143,4,124,58], [174,-28,194,152], [-258,-116,-217,69],
    [-185,-178,-36,-198], [58,-201,171,-180], [217,-161,256,-61],
    [-286,-187,-238,-272], [-177,-248,-71,-262], [112,-273,234,-234],
    [-332,-98,-300,55], [-312,108,-203,169], [280,15,318,158],
    [-108,-329,46,-314], [332,-166,308,-59], [-340,197,-249,239],
  ],
].map(rows=>rows.map(([x,z,b,d,kind])=>{
  const length=hypot(b-x,d-z), c=(b-x)/length, s=(d-z)/length;
  return {x,z,length,c,s,kind,point:(u,v)=>[x+c*u-s*v,z+s*u+c*v]};
}));

// Share reserves with both terrain passes to avoid trees and boulders in roofs.
export function occupied(dry,x,z,extra=0){
  return streets[+dry].some(lane=>{
    const a=x-lane.x,b=z-lane.z,u=a*lane.c+b*lane.s;
    return u>=-extra && u<=lane.length+extra && abs(b*lane.c-a*lane.s)<19+extra;
  });
}

// Shared with the backdrop mesh. Mapzen samples are modern context, with
// the same grade compression and blended transition as the original terrain.
export function regionalRise(T,dry,x,z,t) {
  if (!t) return -1.3;
  const grid=grids[dry?'mahanavami-dibba':'belur-chennakeshava'];
  const a=17+x/32,b=17+z/32,i=Math.floor(a),j=Math.floor(b),k=i+35*j;
  const {lerp,smoothstep}=T.MathUtils;
  const h=lerp(lerp(grid[k],grid[k+1],a-i),lerp(grid[k+35],grid[k+36],a-i),b-j);
  const delta=(h-grid[612])/10;
  const d=dry?235:210, u=x/d,v=z/d;
  const cover=smoothstep(.44+.28*sin(8*u+4*v)+.22*cos(15*v-7*u)+.13*sin(27*u+10*v),.06,.88);
  return smoothstep(t,0,.23)*(1.25+(delta>0?delta:Math.expm1(delta/5))+.55*cover);
}

// Interpolate the actual horizon triangles. The settlement occupies both
// sides of the join with the level precinct apron.
function ground(T,dry,base) {
  const d=dry?235:210, inner=dry?.74:.82, sides=192, rows=16;
  const cache=[];
  function vertex(i,j) {
    const index=i+j*(sides+1);
    const a=-turn*i/sides,t=j/rows,r=d*(inner+t*1.42);
    return cache[index]??=regionalRise(T,dry,r*cos(a),r*sin(a),t);
  }
  return (x,z)=>{
    const a=(-atan2(z,x)/turn+1)%1*sides,b=(hypot(x,z)/d-inner)*rows/1.42;
    if (b<=0 || b>=rows) return base;
    const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
    const h=u+v<=1 ? vertex(i,j)*(1-u-v)+vertex(i+1,j)*u+vertex(i,j+1)*v :
      vertex(i+1,j+1)*(u+v-1)+vertex(i+1,j)*(1-v)+vertex(i,j+1)*(1-u);
    return max(base,(dry?-7.88:0)+h);
  };
}

// Hip roofs with deep shadowed soffits, flare at the eaves and a proud
// ridge cap. The ridge length varies from a short pyramid to a long shed.
function roof(T,hip){
  const points=[],uv=[];
  function face(...p){
    for(const i of (p.length===4?[0,1,2,0,2,3]:[0,1,2])){
      const [x,y,z]=p[i];
      points.push(x,y,z);
      uv.push(10*x+4*z,4*y);
    }
  }
  for(const s of [-1,1]){
    const a=[-.5*s,0,.5*s], b=[.5*s,0,.5*s], c=[.5*s,0,-.5*s];
    const e=[-.432*s,.098,.425*s],f=[.432*s,.098,.425*s],g=[.432*s,.098,-.425*s];
    const l=[-hip*s,1,0],r=[hip*s,1,0];
    face(a,b,f,e); face(b,c,g,f); face(e,f,r,l); face(f,g,r);
    face([a[0],-.075,a[2]],[b[0],-.075,b[2]],b,a);
    face([b[0],-.075,b[2]],[c[0],-.075,c[2]],c,b);
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shape.computeVertexNormals();
  return shape;
}

// At street distances a folded silhouette reads better than subpixel leaflets.
function distantPalm(T) {
  const vertices=[],uv=[];
  for(let i=0;i<16;i++){
    const a=i*2.4,r=2.87+.62*sin(i*7),rise=1.18+.71*cos(i*5);
    const point=(t,w)=>[r*t*cos(a)-w*sin(a),t*(rise+2.3-t*3.6)-abs(w)*.51,r*t*sin(a)+w*cos(a)];
    const root=point(0,0),tip=point(1,0);
    const l=point(.49,-.38),m=point(.53,0),p=point(.49,.38);
    for(const v of [root,m,l,m,tip,l,root,p,m,p,tip,m]){
      vertices.push(...v); uv.push(v[0],v[2]);
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shape.computeVertexNormals();
  return shape;
}

export function districts(T,kit,mats,dry,base,rock,sprays) {
  const group=new T.Group();
  group.name='illustrative-districts';
  const yAt=ground(T,dry,base);
  let seed=dry?283:396;
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const between=(lo,hi)=>lo+(hi-lo)*random();
  const pick=list=>list[Math.floor(list.length*random())];
  const batches=[];
  function batch(shape,material,night=false){
    const matrices=[],colours=[];
    batches.push({shape,material,matrices,colours,night});
    return (colour,x,y,z,w,h,d,angle=0,lean=0)=>{
      matrices.push(kit.mat(x,y,z,0,angle,lean,w,h,d));
      colours.push(new T.Color(colour).multiplyScalar(between(.78,1.08)));
    };
  }
  const block=batch(kit.box(1,1,1),mats.plaster);
  const wood=batch(kit.box(1,1,1),mats.timber);
  const short=batch(roof(T,.16),mats.earth),long=batch(roof(T,.36),mats.earth);
  const foliage=batch(new T.IcosahedronGeometry(1,0),mats.foliage);
  const leaves=batch(sprays.geo.clone(),sprays.material);
  const trunk=batch(new T.CylinderGeometry(.6,1,1,5,1,true),mats.timber);
  const fan=batch(distantPalm(T),mats.foliage);
  const boulder=dry && batch(rock.clone(),mats.earth);
  const light=batch(kit.box(1,1,1),new T.MeshBasicMaterial({color:new T.Color(3.1,1.65,.55)}),true);
  const shadow=[];
  function tree(x,z,scale,palm=false){
    const y=yAt(x,z),h=scale*between(5,9);
    const r=(palm?.19:.33)*scale;
    trunk('#826448',x,y+h*.5-.36,z,r,h+.72,r,random()*turn);
    if(palm){
      fan(pick(['#86873e','#6a792d','#647030']),x,y+h,z,scale,scale,scale,random()*turn);
    }else{
      for(let j=0;j<4;j++){
        const a=j*2.4+x;
        const w=scale*between(1.72,2.86),delta=j===3?0:w*.8;
        const args=[j===3?'#79803d':dry?'#58602f':'#425a2e',x+delta*cos(a),
          y+h+(j===3?1.52:-random())*scale,z+delta*sin(a),w,w*between(.63,1),w*.92,a];
        foliage(...args);
        if(hypot(x,z)<210)leaves(...args);
      }
    }
    if(hypot(x,z)<190)shadow.push(kit.mat(x,y,z,0,0,0,10*scale,1,10*scale));
  }

  // Thin strips tessellated to follow the terrain. Shared vertex colours
  // keep paths, tank margins, crop strips and irrigation cuts in one draw.
  const vertices=[],colours=[],uv=[];
  function strip(point,u0,u1,v0,v1,tone,lift=.045){
    const count=Math.ceil((u1-u0)/4);
    const tint=new T.Color(tone);
    let prev;
    for(let i=0;i<=count;i++){
      const pair=[v0,v1].map(v=>{
        const [x,z]=point(u0+(u1-u0)*i/count,v);
        return [x,yAt(x,z)+lift,z];
      });
      if(i)for(const p of [prev[0],prev[1],pair[0],pair[0],prev[1],pair[1]]){
        vertices.push(...p);
        colours.push(tint.r,tint.g,tint.b);
        uv.push(p[0],p[2]);
      }
      prev=pair;
    }
  }

  // Reserve eaves as well as foundations on both sides of each bend.
  // The four separating axes catch oblique corners at street junctions.
  const lots=[];
  function reserve(x,z,width,depth,yaw){
    const a={x,z,w:width*.5,d:depth*.5,c:cos(yaw),s:sin(yaw)};
    function span(p,u,v){return p.w*abs(p.c*u-p.s*v)+p.d*abs(p.s*u+p.c*v);}
    for(const b of lots){
      const dx=x-b.x,dz=z-b.z;
      if(abs(dx)>24 || abs(dz)>24)continue;
      const clear=(u,v)=>abs(u*dx+v*dz)>span(a,u,v)+span(b,u,v);
      if(!clear(a.c,-a.s) && !clear(a.s,a.c) && !clear(b.c,-b.s) && !clear(b.s,b.c))return false;
    }
    lots.push(a);
    return true;
  }
  const houseColours=dry?['#e7c396','#f4debb','#d4a371','#efe2c5']:['#ecd4ad','#f0d29e','#daac7a','#f1e1c9'];
  const tiles=dry?['#a55939','#a87e4d','#814931','#ae744c','#bd955e']:['#bf5936','#913d27','#a2462d','#aa4f34','#753f31'];
  for(const lane of streets[+dry]){
    const {length,c,s,point,kind}=lane;
    const court=kind==='court';
    const angle=-atan2(s,c);
    const distance=hypot(...point(length/2,0));
    const near=distance<172;
    const width=court?4.8:between(2.3,3.6);
    strip(point,-3,length+3,-width,width,dry?'#e7c099':'#dcb787');
    for(const side of [-1,1]){
      let u=1.5;
      while(u<length-6){
        const w=min(length-u,between(court?12:7,court?20:12));
        const mid=u+w/2;
        u+=w+between(.7,court?5:2.8);
        if(random()<(dry?.19:.11) || (side>0 && mid>length*.41 && mid<length*.59 && length>100)){
          for(let j=0;j<3;j++)tree(...point(mid+between(-2,2),side*(width+3+j*3)),between(.79,1.46),j===1);
          continue;
        }
        const depth=between(5.4,court?9.3:7.5);
        const v=side*(width+depth/2+between(1.1,2.25)+.75*sin(mid*.067));
        const [x,z]=point(mid,v);
        const floor=yAt(x,z);
        const yaw=angle+between(-.045,.045);
        if(!reserve(x,z,w+.45,depth+(near?3.45:1.55),yaw))continue;
        const h=court?between(4.1,5.2):between(2.7,3.42);
        const high=random()<(court?.54:dry?.12:.08);
        const top=floor+h+(high?2.45:0);
        const rise=depth*between(.205,.34);
        const wall=pick(houseColours),clay=pick(tiles);
        const ridge=random()<.47?.16:.36;
        const footprint=w-.92;
        block(wall,x,(top+floor-2)*.5,z,footprint,top-floor+2,depth,yaw);
        wood('#503623',x,top-.18,z,w+.18,.39,depth+1.12,yaw);
        (ridge===.16?short:long)(clay,x,top,z,w+.44,rise,depth+1.5,yaw);
        if(near || court)block(clay,x,top+rise,z,2*ridge*w+.4,.26,.29,yaw);
        shadow.push(kit.mat(x,floor+.04,z,0,yaw,0,w*2.5,1,depth*3.2));
        function at(dx,dz){
          return [x+dx*cos(yaw)+dz*sin(yaw),z-dx*sin(yaw)+dz*cos(yaw)];
        }
        // Recessed timber shutter, street-side platform and a lean-to
        // veranda. Upper galleries get their own lintel and open bays.
        const front=-side*(depth/2+.04);
        const [fx,fz]=at(0,front);
        wood('#3e2a1f',fx,floor+1.05,fz,1.32,2.41,.15,yaw);
        if(near){
          const [px,pz]=at(0,front-side*.72);
          block('#ab8563',px,floor-.3,pz,footprint,1.21,1.69,yaw);
          wood('#72442b',px,floor+2.47,pz,w,.22,1.84,yaw);
          for(const dx of [-1,1]){
            const [wx,wz]=at(dx*w*.285,front);
            wood('#5c3e2b',wx,floor+1.56,wz,1.58,1.17,.16,yaw);
            for(const off of [.16,.41]){
              const [ax,az]=at(dx*w*off,front-side*1.36);
              wood('#5b3823',ax,floor+1.32,az,.15,2.27,.15,yaw);
            }
          }
          if(high)for(const dir of [-1,1]){
            const [ax,az]=at(0,dir*(depth*.5+.035));
            wood('#4b2f20',ax,top-1.34,az,w*.88,1.63,.16,yaw);
            for(let i=-2;i<=2;i++){
              const [bx,bz]=at(i*w*.166,dir*(depth*.5+.12));
              block(wall,bx,top-1.34,bz,.28,1.65,.24,yaw);
            }
          }
        }
        if(random()<.49){
          const [lx,lz]=at(.22,front-side*.12);
          light('#ffb660',lx,floor+1.18,lz,.59,1.25,.12,yaw);
          if(high)light('#ffc976',x,top-1.39,z,.84,.86,depth+.44,yaw);
        }
        if(random()<.64)tree(...point(mid+between(-2,2),side*16.6),between(.68,1.44),random()<(dry?.57:.27));
        else {
          const [bx,bz]=point(mid,16*side),by=yAt(bx,bz);
          if(!reserve(bx,bz,w*.82,4.5,yaw))continue;
          block('#b79268',bx,by+.16,bz,w*.77,3.8,3.52,yaw);
          long(pick(tiles),bx,by+1.97,bz,w*.82,1.05,4.5,yaw);
        }
      }
    }
  }

  // Peripheral agricultural parcels. A narrow head ditch follows the
  // long edge, with groves at intervals along its bank.
  const parcels=dry?[[-221,208,114,.12],[-93,197,89,-.13],[18,197,131,.16],
    [-203,280,152,-.17],[-32,282,172,.05],[184,230,95,-.14],[29,-383,134,-.09]]:
    [[-162,211,116,.17],[21,263,89,-.23],[119,219,128,-.19],[-338,18,95,.19],
    [-96,-261,97,-.09],[160,-239,118,.26],[-311,-78,97,-.23]];
  for(const [x,z,length,a] of parcels){
    const point=(u,v)=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)+2*sin(.04*u)];
    strip(point,-2,length+1,-2,0,'#52736b',.11);
    for(let i=0;i<length;i+=24){
      const end=min(length,i+23);
      const w=between(27,52),tone=pick(['#87913f','#989648','#978055','#72793e','#97a14d']);
      for(let k=0;k<8;k++)strip(point,i,end,.6+k*w/8,.6+(k+1)*w/8,tone,.085);
      if(random()<.88)tree(...point(i,0),between(.85,1.5),random()<.24);
    }
  }
  if(dry){
    // Stepped wall runs follow the perimeter of disconnected courts.
    // Gatehouses span breaks in the masonry, with a clear axial opening.
    for(const [x,z,count,angle] of [[-171,-96,17,0],[96,-97,16,-PI/2],[-170,62,8,0]]){
      for(let i=0;i<count;i++){
        const px=x+cos(angle)*i*10,pz=z-sin(angle)*i*10,y=yAt(px,pz);
        if(i===Math.floor(count*.52)){
          for(const side of [-1,1])
            block('#b29777',px+side*4*cos(angle),y+2.2,pz-side*4*sin(angle),4.1,8.6,7,angle);
          block('#c9ab80',px,y+5.9,pz,12.4,2.5,7.4,angle);
          short('#964f31',px,y+7,pz,14,2.9,9,angle);
        }else{
          block('#b39878',px,y+1,pz,10,6.4,2.25,angle);
          block('#dac5a0',px,y+4.21,pz,10.02,.44,2.67,angle);
        }
      }
    }
    // Distant stepped, plastered gateways break the low timber roofline.
    for(const [x,z,h] of [[-201,-137,18],[29,-234,21],[239,71,15]]){
      const y=yAt(x,z);
      block('#af9169',x,y+2.35,z,14,9.7,10);
      for(let i=0;i<5;i++){
        const w=13-1.48*i,dy=(h-7)/5;
        block('#eee0bf',x,y+7+dy*(i+.5),z,w,dy,w*.67);
        block('#ccab7c',x,y+7+dy*i,z,w+1,.42,w*.67+1);
      }
      long('#dbb97d',x,y+h,z,8,2,5);
      for(let i=-2;i<=2;i++)wood('#bf9457',x+1.28*i,y+h+0.88,z,.38,3.82,.38);
    }
    // Fracture-aligned granite tors with shed boulders easing into scree.
    for(const [x,z,size,axis] of [[-266,32,17,.3],[-237,-193,12,.5],[2,-251,14,1.5],
      [168,-86,12,-.31],[272,-163,15,.6],[-356,142,19,-.8],[237,194,13,.5],
      [-238,-354,25,.58],[200,-346,22,-.31],[396,68,22,.34]]){
      for(let i=0;i<32;i++){
        const u=between(-2.7,2.7),v=between(-1.29,1.29);
        const px=x+size*(u*cos(axis)-v*sin(axis)),pz=z+size*(u*sin(axis)+v*cos(axis));
        if(occupied(true,px,pz,7))continue;
        const mass=size*max(.12,1-abs(u)*.23-abs(v)*.36);
        let top=yAt(px,pz)-.36*mass;
        const layers=Math.ceil(2.45*mass/size);
        for(let j=0;j<layers;j++){
          const w=mass*between(.58,.97)*(1-.16*j),h=w*between(.34,.67);
          boulder(pick(['#c39269','#975e44','#b47f59','#b28262']),px+.26*w*j,top+h,pz+.2*j*w,
            w,h,w*between(.56,1.15),-axis+between(-.3,.3),between(-.26,.26));
          top+=h*1.54;
        }
      }
    }
  }
  // Break up the exposed shoulders between wards with shade and scrub.
  const gardens=dry?[[-148,106],[-106,111],[-27,108],[36,107],[-160,30],[-66,-42],
    [-12,-45],[46,66],[-84,-158],[29,-163],[-217,133],[119,83],[75,180]]:
    [[-65,-42],[46,-43],[-65,66],[-29,79],[90,60],[144,55],[28,-89],
      [-119,86],[-58,132],[156,-30],[159,19],[-158,-123],[19,-128]];
  for(const [cx,cz] of gardens){
    for(let j=0;j<11;j++){
      const x=cx+between(-11,11),z=cz+between(-4,4);
      if(occupied(dry,x,z,-3))continue;
      if(!dry && x>-63 && x<82 && z>-41 && z<76)continue;
      if(dry && z>65 && z<98 && x>-93 && x<23)continue;
      if(j<4)tree(x,z,between(.82,1.4),j===0);
      const w=between(1.25,3.45);
      foliage(dry?'#838040':'#5a7134',x,yAt(x,z)+.33*w,z,w,w*.6,w*.81,j);
    }
  }
  const surface=new T.BufferGeometry();
  for(const [key,values,n] of [['position',vertices,3],['color',colours,3],['uv',uv,2]])
    surface.setAttribute(key,new T.Float32BufferAttribute(values,n));
  surface.computeVertexNormals();
  group.add(kit.mesh(surface,mats.earth,'landscape'));
  kit.contact(group,shadow,1,1);
  for(const {shape,material,matrices,colours,night} of batches){
    if(!matrices.length)continue;
    const geometry=kit.builder().add(shape).build();
    const mesh=kit.instanced(geometry,material,'landscape',matrices,colours);
    if(night)mesh.userData.modes=['festival'];
    group.add(mesh);
  }
  return group;
}

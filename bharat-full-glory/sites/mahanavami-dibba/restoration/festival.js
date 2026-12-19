// Paes, festival excerpt 222–313. Condensed scenes with cuts between
// arrangements. The account supplies the lap counts, not a running time.
import { person, faceY } from '../../../src/restoration/figures.js';

export const chapters=[
  [0,'Performances'], [6,'Festival cars'], [16,'Horse circuit 1'], [38,'Horse circuit 2'],
  [60,'Five ranks'], [64,'The offering'], [76,'Lamp circuit 1'], [112,'Lamp circuit 2'],
  [148,'Lamp circuit 3'], [184,'The party retires'], [191,'Horses depart'], [199,'Elephants approach'],
  [209,'The court empties']
];

export function festivalSequence(ctx,parts){
  const {THREE,kit,mats,shared,L,anim}=ctx;
  const {path}=shared;
  const floor=L.groundY;
  const duration=214;
  const group=(id,detail)=>{
    const g=new THREE.Group();
    g.userData.elementId=id;
    g.userData.detail=detail;
    g.visible=false;
    g.userData.modes=['festival'];
    parts.get(id).add(g);
    return g;
  };
  const cart=group('arena-enclosure','cars');
  // The Brahmans are parented to the rotated hall. Convert the procession
  // from court coordinates once so the three officiants reach the horse lines.
  const frameOfHall=parts.get('brahmans');
  frameOfHall.updateMatrix();
  const courtFrame=group('brahmans','offering');
  courtFrame.matrix.copy(frameOfHall.matrix).invert();
  courtFrame.matrixAutoUpdate=false;
  const ritual=new THREE.Group();
  ritual.userData.elementId='brahmans';
  ritual.userData.detail='offering';
  courtFrame.add(ritual);
  const {mat,box}=kit;
  const frame=kit.builder(),fabric=kit.builder(),wheel=kit.builder();
  frame.add(box(2.4,.22,3.4),mat(0,.86,0));
  for(const x of [-1,1])for(const z of [-1.45,1.45]){
    frame.add(kit.cyl(.065,.09,2.6,8),mat(x,2.19,z));
    if(x===1)frame.add(kit.cyl(.075,.075,2.46,8),mat(0,.47,z*.8,0,0,Math.PI/2));
  }
  for(let i=0;i<3;i++){
    const k=1-i*.22;
    fabric.add(box(2.54*k,.23,3.55*k),mat(0,3.46+i*.46,0));
    fabric.add(kit.squarePyramid(),mat(0,3.55+i*.46,0,0,0,0,1.17*k,.65,1.6*k));
  }
  for(const x of [-1,1])fabric.add(kit.pleatedPanel(2.84,.64,8,.06),mat(x,3.46,0,0,x*Math.PI/2));
  const wagon=kit.mesh(frame.build(),mats.timber,cart.userData.elementId);
  cart.add(wagon,kit.mesh(fabric.build(),mats.velvetCrimson,cart.userData.elementId));
  wheel.add(kit.cyl(.47,.47,.14,14),mat(0,0,0,0,0,Math.PI/2));
  wheel.add(kit.cyl(.131,.131,.26,8),mat(0,0,0,0,0,Math.PI/2), '#e8bd7a');
  for(let i=0;i<3;i++)wheel.add(box(.179,.86,.053),mat(0,0,0,i*Math.PI/3),'#f2dcb0');
  const wheelGeo=wheel.build();
  for(const x of [-1.19,1.19])for(const z of [-1.16,1.16]){
    const disk=kit.mesh(wheelGeo,mats.timber,cart.userData.elementId);
    disk.position.set(x,.47,z);
    cart.add(disk);
  }
  cart.rotation.y=Math.PI/2;
  const second=cart.clone();
  parts.get('arena-enclosure').add(second);
  second.children[1].material=mats.velvetGreen;
  const priest=person(kit,{bareTorso:true,arms:['forward','forward']});
  for(const [geo,material] of [[priest.skin,mats.skin],[priest.garment,mats.cotton]]){
    ritual.add(kit.instanced(geo,material,'brahmans',[mat(),mat(-.85,0,-1),mat(.85,0,-1)],
      material===mats.skin?['#925834']:['#fcf0db']));
  }
  const bowl=kit.builder().add(kit.cyl(.22,.11,.15,12),mat(0,1.04,.46)).build();
  ritual.add(kit.mesh(bowl,mats.gold,'brahmans'));
  const helpers=group('maids-of-honour-procession','helpers');
  const aide=person(kit,{garment:'skirt',arms:['forward','down'],lite:true});
  for(const [geo,material,c] of [[aide.skin,mats.skin,'#955c42'],[aide.garment,mats.cotton,'#f0bc86']]){
    const mesh=kit.instanced(geo,material,'maids-of-honour-procession',Array.from({length:6},()=>mat()),[c]);
    mesh.frustumCulled=false;
    helpers.add(mesh);
  }
  anim.actions.push((t,mode)=>{
    if(mode==='glory')for(const mesh of parts.get('festival-elephants').children)if(mesh.isInstancedMesh)delete mesh.userData.resting;
  });
  // Feathered contact patches under the moving groups, independent of
  // the daylight sun map. Their transforms follow the same paths as feet.
  const pixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=4*(x+64*y),r=((x-31.5)**2+(y-31.5)**2)/1024;
    pixels[i]=pixels[i+1]=pixels[i+2]=255;
    pixels[i+3]=Math.round(184*Math.max(0,1-r)**3);
  }
  const map=new THREE.DataTexture(pixels,64,64);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const patch=new THREE.MeshBasicMaterial({map,color:0x000000,transparent:true,depthWrite:false});
  function contact(parent,n,w,h,material=patch){
    const geo=new THREE.PlaneGeometry(w,h);
    geo.rotateX(-Math.PI/2);geo.translate(0,.03,0);
    const mesh=new THREE.InstancedMesh(geo,material,n);
    mesh.frustumCulled=false;
    mesh.userData.decoration=true;
    mesh.raycast=()=>{};
    parent.add(mesh);
    return mesh;
  }
  for(const [id,rig] of [['night-horse-lines',shared.ranks],['kings-horse',shared.leader]]){
    rig.shadow=contact(parts.get(id),rig.ms.length,1.8,3.65);
  }
  for(const w of anim.walkers)w.shadow=contact(w.meshes[0].parent,w.items.length,1.02,1.33);
  // Soft pools on the arena floor for the smaller flames between point
  // lights. One instanced draw for fixed torches and one for moving lamps.
  const pool=(parent,n,width,opacity)=>contact(parent,n,width,width,new THREE.MeshBasicMaterial({
    map,color:0xff8f30,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity
  }));
  const torches=anim.flames.flatMap(batch=>batch.items).filter(f=>f.y<floor+4 && f.y>floor+1);
  const firelight=pool(parts.get('festival-torches'),torches.length,8,.27);
  torches.forEach((f,i)=>firelight.setMatrixAt(i,mat(f.x,floor,f.z)));
  // A few translucent wisps above the large flambeaux, not every wick.
  // Share the soft floor mask. The points carry no shadows or pick hits.
  const seeds=[];
  for(const f of torches)if(f.s>.15){
    for(let i=0;i<5;i++)seeds.push(f.x,f.y+.28,f.z);
  }
  if(seeds.length){
    const smoke=new THREE.BufferGeometry(), clock={value:0};
    smoke.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
    const haze=new THREE.PointsMaterial({map,color:0xd9a481,size:1,opacity:.124,
      transparent:true,depthWrite:false});
    haze.onBeforeCompile=shader=>{
      shader.uniforms.driftTime=clock;
      shader.vertexShader='uniform float driftTime; varying float density;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`
          float phase=dot(position.xz,vec2(.653,.723));
          float age=fract(.27*driftTime+.2*float(gl_VertexID)+phase);
          density=6.75*age*(1.-age)*(1.-age);
          vec3 transformed=position+vec3(.43+.17*sin(phase+age*8.),1.85,.15*cos(phase+age*6.))*age;
        `).replace('gl_PointSize = size;',`
          gl_PointSize=size*(.4+1.2*age)*length(modelMatrix[0].xyz);
        `).replace('#include <logdepthbuf_vertex>',`
          gl_PointSize=clamp(gl_PointSize,1.,96.);
          #include <logdepthbuf_vertex>
        `);
      shader.fragmentShader='varying float density;\n'+shader.fragmentShader.replace('#include <map_particle_fragment>',`
        #include <map_particle_fragment>
        // Concentrate amber scattering just above the source.
        diffuseColor.rgb*=mix(vec3(.54,.62,.77),vec3(1.35,.89,.62),density);
        diffuseColor.a*=density;
      `);
    };
    const plumes=new THREE.Points(smoke,haze);
    plumes.userData.decoration=true;
    plumes.raycast=()=>{};
    parts.get('festival-torches').add(plumes);
    anim.actions.push(t=>{clock.value=t;});
  }
  const lamplight=pool(shared.lampGroup,shared.lampCount,2.6,.12);
  const sound=new THREE.Vector3();
  const saveLights=anim.lights.map(l=>({pos:l.position.clone(),intensity:l.userData.baseIntensity}));
  const at=(p,offset=0)=>mat(p.x+p.dz*offset,floor,p.z-p.dx*offset,0,faceY(p.dx,p.dz));
  const clamp=u=>Math.max(0,Math.min(1,u));
  const ease=u=>{u=clamp(u);return u*u*(3-2*u);};
  const wick=new THREE.Vector3();
  // Constant speed through the middle with short acceleration ramps.
  function ramp(u,r=.12){
    u=clamp(u);
    if(u<r)return u*u/(2*r*(1-r));
    if(u>1-r)return 1-(1-u)**2/(2*r*(1-r));
    return (u-r/2)/(1-r);
  }
  function runHorses(rig,leader,t){
    rig.idle(t+(leader?1.7:0));
    const parade=t<60;
    rig.ms.forEach((station,i)=>{
      const d=(t-16)*path.total/22;
      const row=leader?0:1+Math.floor(i/2);
      const p=path.at(d-row*path.total/16);
      let m=station, distance=d, motion=parade?1:0;
      if(parade)m=at(p,leader?0:(i%2?1:-1)*.81);
      if(t>=191){
        const [x,,z]=new THREE.Vector3().setFromMatrixPosition(station).toArray();
        const elapsed=t-191-(x+46)*.055;
        const turn=ease(elapsed/.88);
        distance=Math.max(0,elapsed-.68)*5.51;
        motion=ease(elapsed/.38);
        const lane=ease((distance-x-46)/9);
        const yaw=Math.PI/2-Math.PI*turn;
        m=mat(x-distance,floor,L.stairMidZ+(z-L.stairMidZ)*(1-.45*lane),0,yaw);
      }
      rig.shadow.setMatrixAt(i,m);
      rig.shadow.instanceMatrix.needsUpdate=true;
      if(leader)sound.setFromMatrixPosition(m);
      // Two small rises per stride. Keep the planted hoof and shadow on the ground.
      const stride=1.87;
      const beat=distance/stride+i*.371;
      const rise=.035*motion*Math.sin(2*Math.PI*beat)**2;
      // Counterbalance about the saddle without changing the foot anchors.
      const roll=.033*motion*Math.sin(2*Math.PI*beat);
      const body=m.clone().multiply(mat(0,1.2+rise,0,0,0,roll)).multiply(mat(0,-1.2,0));
      if(i===0 && rig.rider){
        const seat=body.clone().multiply(mat(0,1.49,-.02,
          .055+.038*motion*Math.sin(4*Math.PI*beat-.55),0,-.65*roll));
        for(const mesh of rig.rider){
          mesh.setMatrixAt(0,seat);
          mesh.instanceMatrix.needsUpdate=true;
        }
      }
      for(const part of rig.parts){
        const pose=(part.rises?body:m).clone().multiply(part.offsets[i]);
        // Umbrellas and the walking equerry are separate from the saddle.
        part.mesh.setMatrixAt(i,pose);
      }
      // A diagonal trot. The shoulder drives the stride, then the cannon
      // folds back at the knee (forward at the hock) during the return.
      rig.legs.forEach(({mesh,cannon,pivot:[x,y,z],knee:[,ky,kz],foot:[,fy,fz],profile},j)=>{
        const cycle=(beat+[0,.5,.5,0][j])%1;
        const u=clamp((cycle-.4)/.6);
        const swing=Math.sin(Math.PI*u)**2*motion;
        const reach=(.2-cycle+ease(u))*stride*motion;
        const flex=(j<2?1:-1)*.88*swing;
        // Solve for shoulder rotation from the folded leg's endpoint.
        const dy=ky-y+(fy-ky)*Math.cos(flex)-(fz-kz)*Math.sin(flex);
        const dz=kz-z+(fy-ky)*Math.sin(flex)+(fz-kz)*Math.cos(flex);
        const a=Math.atan2(dz,-dy)-Math.asin(THREE.MathUtils.clamp((fz-z+reach)/Math.hypot(dy,dz),-.98,.98));
        // Ground the rotated lower mesh itself. Using the unrotated
        // fetlock height lets the toes pass through the court in stance.
        const cos=Math.cos(a+flex),sin=Math.sin(a+flex);
        let bottom=Infinity;
        for(const [py,pz] of profile)bottom=Math.min(bottom,py*cos-pz*sin);
        const lift=.16*swing-bottom-y-dy*Math.cos(a)+dz*Math.sin(a);
        const upper=m.clone().multiply(mat(x,y+lift,z,a)).multiply(mat(-x,-y,-z));
        // The inside and outside lines turn at different speeds. During
        // support lock the sole to a fixed world point on its own lane,
        // then blend back to the next anchor during recovery.
        if(parade){
          const anchor=k=>{
            const point=path.at(d-row*path.total/16+(.2-cycle+k)*stride);
            return new THREE.Vector3(x,0,fz+.044).applyMatrix4(at(point,leader?0:(i%2?1:-1)*.81));
          };
          const planted=anchor(0);
          if(u>0)planted.lerp(anchor(1),ease(u));
          const sole=new THREE.Vector3(x,0,fz+.044).applyMatrix4(
            upper.clone().multiply(mat(x,ky,kz,flex)).multiply(mat(-x,-ky,-kz)));
          upper.elements[12]+=planted.x-sole.x;
          upper.elements[14]+=planted.z-sole.z;
        }
        mesh.setMatrixAt(i,upper);
        cannon.setMatrixAt(i,upper.multiply(mat(x,ky,kz,flex)).multiply(mat(-x,-ky,-kz)));
      });
    });
    for(const {cannon} of rig.legs)cannon.instanceMatrix.needsUpdate=true;
    for(const {mesh} of [...rig.parts,...rig.legs])mesh.instanceMatrix.needsUpdate=true;
  }

  let time=0, playing=true;
  function pose(t){
    const show=(id,on)=>{parts.get(id).visible=on;};
    show('wrestlers',t<6);
    show('dancing-women',t<16);
    sound.set(-41.5,floor+1.4,L.stairMidZ+12.5);
    if(t<16)shared.dance(t);
    cart.visible=second.visible=t>=6&&t<16;
    const roll=39*ramp((t-6)/10,.18);
    cart.position.set(-70+roll,floor,L.stairMidZ);
    if(cart.visible)sound.copy(cart.position);
    if(cart.visible)for(const car of [cart,second]){
      for(let i=2;i<car.children.length;i++)car.children[i].rotation.x=roll/.47;
    }
    second.position.copy(cart.position);second.position.x-=8;
    ritual.visible=t>=64&&t<76;
    const offering=15.12*ramp((t-64)/12);
    ritual.position.set(-48.1,floor+.018*(1-Math.cos(offering*9)),7-offering);
    ritual.rotation.y=Math.PI;
    const horses=t>=16&&t<199;
    show('night-horse-lines',horses);
    show('kings-horse',horses);
    if(horses){
      runHorses(shared.ranks,false,t);
      runHorses(shared.leader,true,t);
    }
    const elephants=parts.get('festival-elephants');
    elephants.visible=t<209;
    // Each pair approaches from its own side. Keep riders and gear together.
    const approach=ramp((t-199)/6);
    // Part the attendants in advance of the elephants crossing their line.
    const open=ease((t-194)/5);
    for(const {mesh,rest} of shared.guards){
      rest.forEach((m,i)=>{
        const next=m.clone();
        next.elements[12]+=open*(m.elements[12]>-33.825?3.35:-3.35);
        mesh.setMatrixAt(i,next);
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
    shared.stepElephants(approach*7.3,t);
    elephants.children.forEach(child=>{
      if(!child.isInstancedMesh)return;
      const mm=ctx.modeMatrices.find(m=>m.mesh===child);
      if(!child.userData.resting)child.userData.resting=mm?.festival||Array.from({length:child.count},(_,i)=>{
        const m=new THREE.Matrix4();child.getMatrixAt(i,m);return m;
      });
      child.userData.resting.forEach((m,i)=>{
        const next=m.clone();
        next.elements[14]-=Math.sign(m.elements[14])*approach*7.3;
        child.setMatrixAt(i,next);
      });
      child.instanceMatrix.needsUpdate=true;
      child.frustumCulled=false;
    });
    shared.seatRiders(approach*7.3);
    if(ritual.visible)sound.copy(ritual.position);
    if(t>=199)sound.set(-31,floor,17-approach*7.3);
    const lamps=t>=76&&t<191;
    show('palace-women-procession',lamps);
    show('maids-of-honour-procession',lamps);
    for(const i of [3,4,5]){
      const l=anim.lights[i];
      l.position.copy(saveLights[i].pos);
      l.userData.baseIntensity=saveLights[i].intensity;
    }
    if(!lamps)return;
    const travel=(t-76)*path.total/36;
    const exit=clamp((t-184)/7);
    for(const w of anim.walkers){
      w.items.forEach((it,i)=>{
        const distance=it.d+travel;
        const p=path.at(distance);
        const size=.95+.06*Math.cos(i*1.85);
        const strideLength=2*size/1.52;
        const cycles=distance/strideLength+(w.start+i)*.1098;
        const stride=cycles*2*Math.PI;
        const m=at(p,it.lat+.021*Math.sin(stride));
        const bob=.018*Math.sin(stride)**2;
        // Compress retirement into successive cuts as the files advance.
        const visible=exit===0||exit<(w.start+i+1)/120;
        m.scale(new THREE.Vector3(size,size,size));
        if(!visible)m.elements[13]-=20;
        w.shadow.setMatrixAt(i,m);
        m.elements[13]+=bob;
        for(const mesh of w.meshes)mesh.setMatrixAt(i,m);
        for(const [side,foot] of w.feet.entries()){
          // Plant at a fixed point on the route, including through
          // bends and the wrap between laps. During swing, interpolate
          // along that route toward the next plant, never across a corner.
          const phase=cycles+side*.5;
          const cycle=phase-Math.floor(phase);
          const swing=clamp((cycle-.56)/.44);
          const step=(.28-cycle+ease(swing))*strideLength;
          const target=path.at(distance+step);
          const clearance=.085*Math.sin(Math.PI*swing);
          const anchor=at(target,it.lat);
          anchor.elements[13]+=(visible?0:-20)+clearance;
          anchor.scale(new THREE.Vector3(size,size,size));
          foot.setMatrixAt(i,anchor);
          // The ankle stays with the foot while the calf swings back
          // toward the advancing hem. Both meshes share the same pivot.
          const ankle=step/size;
          const knee=.49*ankle+.116*Math.sin(Math.PI*swing);
          const angle=Math.asin(THREE.MathUtils.clamp((knee-ankle)/.412,-1,1));
          w.calves[side].setMatrixAt(i,anchor.multiply(mat(0,.043,0,angle)).multiply(mat(0,-.043,0)));
        }
        if(w.start===34 && i===0 && visible)sound.setFromMatrixPosition(m);
        if(w.start===60){
          wick.copy(shared.wick).applyMatrix4(m);
          lamplight.setMatrixAt(i,mat(wick.x,visible?floor:floor-20,wick.z));
          shared.wickPositions.setXYZ(i,wick.x,wick.y,wick.z);
          if(i%10===0)for(const mesh of helpers.children)mesh.setMatrixAt(i/10,m.clone().multiply(mat(-.55,0,-.16,0,1.15)));
          if(i%20===0){
            const l=anim.lights[3+i/20];
            l.position.copy(wick);
            l.position.y+=.24;
            l.userData.baseIntensity=visible?15:0;
          }
        }
      });
      w.shadow.instanceMatrix.needsUpdate=true;
      for(const mesh of [...w.meshes,...w.feet,...w.calves])mesh.instanceMatrix.needsUpdate=true;
    }
    lamplight.instanceMatrix.needsUpdate=true;
    shared.wickPositions.needsUpdate=true;
    for(const mesh of helpers.children)mesh.instanceMatrix.needsUpdate=true;
  }
  return {
    duration, get time(){return time;},get playing(){return playing;},
    get soundPoint(){return time>=209 ? null : sound.toArray();},
    get chapter(){return chapters.filter(([start])=>start<=time).at(-1)[1];},
    play(on){if(on&&time>=duration)time=0;playing=on;},
    seek(t){time=Math.max(0,Math.min(duration,t));},
    update(dt){if(playing)time=Math.min(duration,time+dt);if(time===duration)playing=false;pose(time);}
  };
}

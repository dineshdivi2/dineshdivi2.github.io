// People and trees in the court. Both are here for scale and are labelled
// artistic: no source read so far says who stood where, or what grew where,
// about 1870.

import { person, faceY } from '../../../src/restoration/figures.js';
import { newGroup } from './court.js';
import { HALL } from './layout.js';

const SKIN = ['#8a5a3c', '#9a6644', '#7a4e34', '#a87150', '#6e4630'];

export function buildPeople(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'people';
  const g = newGroup(THREE, id);
  const M = (x, y, z, ry, height=1) => kit.mat(x, y, z, 0, ry, 0, 1, height, 1);
  const J = L.jagatiH;

  // Men in a white lower cloth, bare above the waist; women in a wrapped
  // cloth to the feet (dress of the region in general terms; not sourced).
  const man = person(kit, { lite:true, garment: 'dhoti', bareTorso: true });
  const manPray = person(kit, { garment: 'dhoti', bareTorso: true, joinHands:true, arms: ['forward', 'forward'] });
  const woman = person(kit, { lite:true, garment: 'skirt', jewels: 'plain' });
  const womanPray = person(kit, { garment:'skirt', jewels:'plain', joinHands:true, arms:['forward','forward'] });
  // A pleated end of the wrap follows the left shoulder and drops down the
  // back. Keep the narrow woven border in the existing cotton draw call.
  // The cut and palette are illustrative, not a record of 1870 costume.
  const drape=kit.builder();
  const bodyColors=womanPray.garment.attributes.color.array;
  drape.add(womanPray.garment,null,'#ffffff','raw');
  const rows=[[-.127,1.36,.061,.113],[-.124,1.381,.012,.12],
    [-.119,1.363,-.069,.127],[-.098,1.29,-.127,.145],
    [-.078,1.16,-.147,.17],[-.064,.94,-.157,.192],
    [-.051,.77,-.19,.219],[-.042,.63,-.212,.23],[-.04,.55,-.22,.235]];
  const cloth = new THREE.PlaneGeometry(1,1,16,rows.length-1);
  const cp=cloth.attributes.position;
  rows.forEach(([x,y,z,width],j)=>{
    for(let i=0;i<=16;i++){
      const u=i/16-.5, fold=Math.cos(6*Math.PI*u+j*.17);
      cp.setXYZ(j*17+i,x+width*u,y+.021*u+.007*fold,z-.011*fold);
    }
  });
  // Outward side of the back faces -Z.
  for(let i=0;i<cloth.index.count;i+=3){
    const a=cloth.index.getX(i);
    cloth.index.setX(i,cloth.index.getX(i+1));
    cloth.index.setX(i+1,a);
  }
  cloth.computeVertexNormals();
  drape.add(cloth,null,'#fff2df','raw');
  womanPray.garment=drape.build();
  const {color,position,uv}=womanPray.garment.attributes;
  color.array.set(bodyColors);
  for(let i=position.count-cloth.index.count;i<position.count;i+=3){
    const col=Math.floor(16*(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3);
    if(col===1||col===14)for(let j=i;j<i+3;j++)color.setXYZ(j,.56,.38,.22);
  }
  // Only the free cloth below the waist catches the breeze. Use rest
  // coordinates so coincident vertices on both sides of a fold stay sewn.
  const hem=[];
  for(let i=position.count-cloth.index.count;i<position.count;i++){
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    if(y<.94)hem.push({i,x,z,w:THREE.MathUtils.smoothstep(.94-y,0,.42)});
  }
  let previous;
  ctx.anim.actions.push(t=>{
    if(t===previous)return;
    previous=t;
    const gust=.5+.5*Math.sin(1.32*t+.31*Math.sin(.71*t));
    for(const {i,x,z,w} of hem){
      const lift=w*gust*(.015+.008*Math.sin(3.9*t-2*w+8*x));
      position.setX(i,x+.68*lift);
      position.setZ(i,z-lift);
    }
    position.needsUpdate=true;
  });
  const seated = person(kit, { lite:true, seated: true, garment: 'dhoti', bareTorso: true });

  // The front hall starts at x=28.6 and ends at x=51.6 with a 60 cm
  // plinth. Keep the approaching visitors on the paving, clear of both
  // the hall and the outer treads (x=27.52 and 52.68). Leave the doorway axis open.
  const [eastDoorX,eastDoorZ]=HALL[0];
  const towardDoor=(x,z)=>faceY(eastDoorX-x,eastDoorZ-z);
  // Keep just the two close portraits at the doorway. The other groups
  // use the lower-detail body and one shared set of meshes per pose.
  const menM = [
    M(33,0,42.5,faceY(.7,.7)), M(-30,0,12,faceY(1,-.3),1.06),
    M(6.4,J,-17.5,faceY(-.2,1),.98), M(58.5,0,8.35,faceY(.5,-1),1.01),
  ];
  const womenM = [M(53.29,0,.44,faceY(-1,.05),.95),
    M(34.2,0,43.4,faceY(-1,-.7),.94), M(12,0,30,faceY(.3,-1),1.03),
    M(59.15,0,7.3,faceY(-.5,1),1.01)];
  const prayM = [M(21.53,J,.31,towardDoor(21.53,.31),1.055)];
  const wrappedM = [M(22.08,J,1.85,towardDoor(22.08,1.85),.965)];
  const seatedM = [M(40.5,.6,2.2,faceY(-1,0)), M(41.6,.6,5.6,faceY(-1,.2),.91),
    M(-48,.6,20.5,faceY(1,0),1.04)];
  // Two pairs, offset to either side of the entrance axis and the pond.
  const strideM = [M(53.16,0,-3,faceY(-1,.24),1.04), M(53.2,0,-1.8,faceY(-1,.12),.97),
    M(47.7,0,-18.6,faceY(-.5,1),.94), M(60.6,0,-4.7,faceY(-1,.16),1.08)];
  const offeringM = [M(27.34,0,2.32,towardDoor(27.34,2.32),.99),
    M(45.1,0,-25,faceY(1,-.5),.94)];
  const speakerM = [M(27.34,0,.11,towardDoor(27.34,.11),.97),
    M(57.92,0,7.22,faceY(1,.5),1.06), M(-28.9,0,11.65,faceY(-1,.34),.92)];

  // Vendors and buyers share the court pose meshes and contact shadows.
  (ctx.shared.streetPeople || []).forEach(({x,y,z,side,customerY,customerZ},i)=>{
    (i%3===0?womenM:speakerM).push(M(x,y,z,faceY(.32,-side),.95+.04*(i%3)));
    if(i%3!==2)(i%2?womenM:menM).push(M(x+.32,customerY,customerZ,faceY(-.32,side),.96));
  });
  let offset=0;
  const put = (p, garmentMat, garmentColors, matrices) => {
    kit.contact(g,matrices,.88,.84);
    const shades=matrices.map((_,i)=>SKIN[(offset+i)%SKIN.length]);
    offset+=matrices.length;
    g.add(kit.instanced(p.skin,mats.skin,id,matrices,shades));
    g.add(kit.instanced(p.garment,garmentMat,id,matrices,garmentColors));
    if(p.gold)g.add(kit.instanced(p.gold,mats.gold,id,matrices));
    if(p.cap)g.add(kit.instanced(p.cap,mats.cotton,id,matrices,['#e8d7ab','#bf895a','#c4c3a8']));
  };
  put(man,mats.cotton,['#f1ebdd','#e5c796','#e0e6ce','#c7c1b3'],menM);
  const speaker=person(kit,{lite:true,cap:'turban',bareTorso:true,arms:['down','forward']});
  put(speaker,mats.cotton,['#ebd7ad','#becfc7','#e8e0cb'],speakerM);

  // Mid-stride studies, held in double support. Slide neither sole over
  // the court. Oppose the arm swing and give the wrap a continuous shear.
  const stride=person(kit,{lite:true,bareTorso:true,garment:'dhoti'});
  for(const geo of [stride.skin,stride.garment]){
    const v=geo.attributes.position;
    for(let i=0;i<v.count;i++){
      const x=v.getX(i), y=v.getY(i);
      const side=THREE.MathUtils.clamp(x/.055,-1,1);
      const arm=THREE.MathUtils.smoothstep(Math.abs(x),.17,.225);
      const step=1-THREE.MathUtils.smoothstep(y,.085,.82);
      const swing=arm*Math.max(0,1.3-y)*.24;
      v.setZ(i,v.getZ(i)+side*(.174*step-swing));
    }
    geo.computeVertexNormals();
  }
  put(stride,mats.cotton,['#efede6','#cfb58e','#eddcb4','#bbbca5'],strideM);

  // A shallow brass dish sits between cupped hands. Flowers and vessel
  // are conjectural, with no attribution to the Hampi festival narrative.
  const bearer=person(kit,{lite:true,garment:'skirt',jewels:'plain',basket:true,arms:['forward','forward']});
  put(bearer,mats.cotton,['#576b47','#8b4146'],offeringM);
  const dish=kit.lathe([[.001,.876],[.095,.876],[.153,.926],[.15,.936],[.001,.932]],18);
  g.add(kit.instanced(kit.builder().add(dish,kit.mat(0,0,.417)).build(),mats.gold,id,offeringM));
  const flowers=kit.builder();
  for(let i=0;i<17;i++){
    const r=.115*Math.sqrt(i/17), a=2.4*i;
    flowers.add(new THREE.IcosahedronGeometry(.029),
      kit.mat(r*Math.sin(a),.966-r*.19,.417+r*Math.cos(a)),['#ffbf38','#f1e4be','#c95123'][i%3]);
  }
  g.add(kit.instanced(flowers.build(),mats.cotton,id,offeringM));

  // A shallow bow, weighted above the waist so the feet stay planted.
  // Independent timing for the two close portraits and a listening nod.
  for(const [figure,phase,rate,mean,amplitude] of [
    [manPray,0,.84,.085,.078], [womanPray,1.3,.59,.054,.046],
    [speaker,2.7,1.26,.023,.02],
  ])for(const geo of [figure.skin,figure.garment,figure.gold,figure.cap].filter(Boolean)){
    const p=geo.attributes.position,rest=p.array.slice();
    const normal=geo.attributes.normal,base=normal.array.slice();
    let last=-1;
    ctx.anim.actions.push(t=>{
      const a=mean+amplitude*Math.sin(t*rate+phase);
      if(Math.abs(last-a)<.0015)return;
      last=a;
      const c=Math.cos(a),s=Math.sin(a);
      for(let i=0;i<p.count;i++){
        const y=rest[3*i+1]-.94,z=rest[3*i+2];
        if(y<0)continue;
        const k=Math.min(1,y/.18);
        p.setY(i,.94+y+k*(y*(c-1)-z*s));
        p.setZ(i,z+k*(y*s+z*(c-1)));
        // Rotate the shading frame with the upper body. Renormalization in
        // the vertex shader handles the short blend zone above the waist.
        const ny=base[3*i+1],nz=base[3*i+2];
        normal.setY(i,ny+k*(ny*(c-1)-nz*s));
        normal.setZ(i,nz+k*(ny*s+nz*(c-1)));
      }
      p.needsUpdate=normal.needsUpdate=true;
    });
  }
  put(manPray, mats.cotton, ['#ffffff', '#f3ead6'], prayM);
  put(woman, mats.cotton, ['#b5503f', '#3f5f8a', '#d9a441', '#5d7f52'], womenM);
  put(womanPray, mats.cotton, ['#ad4e38','#c89749'], wrappedM);
  put(seated, mats.cotton, ['#fff3dc','#bfc1af','#e5cb95'], seatedM);
  return g;
}

export function buildTrees(ctx) {
  const { THREE, kit, mats } = ctx;
  const id = 'trees';
  const g = newGroup(THREE, id);
  const { mat, sphere } = kit;
  // One broad shade tree, about 15 m high, feet at y = 0.
  const tb = kit.builder(), canopy=kit.builder();
  const BARK = '#5b4a3a';
  tb.add(kit.segment(0, 0, 0, 0.2, 5.5, 0, 0.55, 0.36, 8), null, BARK);
  tb.add(kit.segment(0.2, 5.5, 0, 2.4, 9.5, 0.6, 0.3, 0.14, 6), null, BARK);
  tb.add(kit.segment(0.2, 5.5, 0, -2.0, 9.8, -1.2, 0.28, 0.14, 6), null, BARK);
  tb.add(kit.segment(0.2, 5.5, 0, 0.4, 10.5, 2.0, 0.26, 0.12, 6), null, BARK);
  const leaves = [[0.2, 11.6, 0.2, 4.6, '#55683a'], [3.4, 10.2, 0.8, 3.3, '#4c5f35'], [-2.8, 10.4, -1.6, 3.5, '#5f7240'], [0.6, 10.8, 3.0, 3.1, '#506336'], [-0.8, 13.2, -0.4, 3.0, '#657a45']];
  // Layered irregular leaf clusters and secondary branches.
  let seed=329;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for (const [x,y,z,r,c] of leaves){
    for(let j=0;j<13;j++){
      const t=2.4*j, l=(.44+random()*.57)*r;
      const u=x+l*Math.cos(t),v=z+l*Math.sin(t),h=y+(random()-.5)*r*.9;
      tb.add(kit.segment(x,y-2,z,u,h,v,.13,.04,6),null,BARK);
      for(let k=0;k<3;k++){
        const s=(.23+random()*.24)*r;
        canopy.add(new THREE.IcosahedronGeometry(s),mat(u+random()*1.6-.8,h+random()*1.4-.7,v+random()*1.6-.8,.07,t,.12,1,.64,1),
          k%3===0?'#828843':k%2?c:'#485532');
      }
    }
  }
  for(let i=0;i<7;i++)tb.add(kit.segment(0,1.5,0,1.55*Math.cos(i),.02,1.55*Math.sin(i),.24,.06,6),null,BARK);
  // Where the scan shows tall masses today: the south-west corner inside the
  // wall, and beyond the wall on the north.
  const at = [[-52, 52, 1.1, 0.3], [-40, 60, 0.95, 1.9], [-36, 48, 1.0, 3.4], [-58, 66, 0.9, 5.0], [-20, -58, 1.05, 2.2], [22, -60, 0.9, 4.1], [-88, 10, 1.0, 0.8]];
  const transforms=at.map(([x,z,s,r])=>mat(x,0,z,0,r,0,
    s*(1+.14*Math.cos(r)),s*(1-.09*Math.sin(2*r)),s*(1+.16*Math.sin(r))));
  g.add(kit.instanced(tb.build(),mats.timber,id,transforms));
  g.add(kit.instanced(canopy.build(),mats.foliage,id,transforms));
  return g;
}

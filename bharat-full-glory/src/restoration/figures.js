// Prototypes for people, horses and elephants, modelled as small figures with
// real proportions: jointed limbs, a face, hair, draped garments, jewellery,
// harness. Every prototype stands with its feet at y = 0 and faces local +Z.
// Sizes come from the "Sizes that are assumptions" table in sites/mahanavami-dibba/docs/REFERENCE.md:
//   adult 1.60 m, kullayi cap adds about 0.30 m, horse 1.45 m at the withers,
//   elephant 2.7 m at the shoulder.
// Parts are returned as separate geometries per material so each group can
// instance them with one shared matrix list. Skin and coat geometries are
// tinted per instance; dark vertex colours inside them (hair, eyes, manes,
// hooves) stay dark under any tint.
//
// What is recorded and what is designed is listed per group in
// sites/mahanavami-dibba/docs/EVIDENCE.md. In short: bare feet, the tall caps, the king's white and
// gold, the women's jewels, gilded bridles, flowers on the horses, velvet and
// gold caparisons with fringes and bells are from Paes; body shapes, faces,
// hair, poses and the cut of ordinary dress are designed.

import * as shapes from './forms.js';
import * as anatomy from './anatomy.js';

// Project short hair and skin along the long axis. Split only the UVs,
// keeping shared, smoothly averaged normals across the projection seams.
export function sculpt(kit, key) {
  const T=kit.THREE;
  const unit=key==='bracketFace' ? .001/6 : anatomy[key] ? .0001 : .001;
  const bytes=Uint8Array.from(atob(anatomy[key]||shapes[key]),ch=>ch.charCodeAt(0));
  const view=new DataView(bytes.buffer), n=view.getUint16(0,true);
  const pos=new Float32Array(n*3);
  for(let i=0;i<pos.length;i++) pos[i]=view.getInt16(2+i*2,true)*unit;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,2+6*n),1));
  geo.computeVertexNormals();
  const g=geo.toNonIndexed();
  const p=g.attributes.position, normal=g.attributes.normal;
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i+=3){
    const x=Math.abs(normal.getX(i)),y=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i));
    for(let j=i;j<i+3;j++){
      uv[2*j]=x>z?p.getZ(j):p.getX(j);
      uv[2*j+1]=y>Math.max(x,z)?(x>z?p.getX(j):p.getZ(j)):p.getY(j);
    }
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.dispose();
  return g;
}

// Follow the changing cloth radius from waist to hem. The front pleats
// gather at the waist, then fan apart as the cloth falls.
function folded(kit, profile, lite, waist){
  // A separate selvage row follows the same folds down to the hem.
  // Keep the original UV phase along the body of the garment.
  const sides=lite?14:52;
  const [r0,y0]=profile[0], [r1,y1]=profile[1];
  const rows=lite?profile:[[r0-.009,y0+.008],profile[0],[r0+(r1-r0)*.022/(y1-y0),y0+.022],...profile.slice(1)];
  const geo=kit.lathe(rows,sides),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
    const fall=Math.max(0,(waist-y)/(waist-profile[0][1]));
    // A tuck at the left hip pulls the folds diagonally around the pelvis.
    const bias=fall*Math.sin(a+.7);
    const wave=Math.cos(a*(lite?5:9)+1.3*y+Math.sin(3*a)+bias);
    const pleat=Math.exp(-6*a*a)*(1+Math.cos(a*16+.45*fall));
    const gather=Math.min(1,fall*6);
    const diagonal=Math.sin(26*y+4*Math.cos(a+.42)+.6*Math.sin(5*a));
    // Compress the valleys. Flat expanses between tucks catch more light.
    const fold=wave-.31*(wave*wave-.5);
    const r=1+(.018+.086*fall)*fold+(lite?0:gather*(.097*pleat+.037*diagonal));
    const notch=lite?0:.076*Math.exp(-17*a*a)*fall**3;
    const overlap=Math.exp(-((a+.5-.23*fall)**2)*45);
    const tuck=lite?0:overlap*fall*.024;
    const load=.019*Math.sin(Math.PI*fall);
    const slack=Math.max(0,Math.sin(a+.55))**3;
    p.setXYZ(i,x*r-tuck+load,y+(.017*fall*Math.sin(a*3+.5)+notch+tuck-.024*slack*fall)*Math.min(1,y0/.13),
      z*r+tuck+.013*slack*Math.sin(14*fall+2*a));
    geo.attributes.uv.setY(i,(y-y0)/(profile.at(-1)[1]-y0));
  }
  geo.computeVertexNormals();
  const normal=geo.attributes.normal;
  for(let i=0;i<rows.length;i++){
    const end=i+sides*rows.length;
    const v=new kit.THREE.Vector3().fromBufferAttribute(normal,i)
      .add(new kit.THREE.Vector3().fromBufferAttribute(normal,end)).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
    normal.setXYZ(end,v.x,v.y,v.z);
  }
  return geo;
}

// A tapered continuous tube. Keep the normals smooth across the UV seam.
function taper(T, path, steps, sides, radius) {
  const g=new T.TubeGeometry(path,steps,1,sides,false);
  const p=g.attributes.position, n=g.attributes.normal;
  for(let i=0;i<=steps;i++){
    const t=i/steps, center=path.getPointAt(t), r=radius(t);
    for(let j=0;j<=sides;j++){
      const k=i*(sides+1)+j;
      p.setXYZ(k,center.x+r*n.getX(k),center.y+r*n.getY(k),center.z+r*n.getZ(k));
    }
  }
  g.computeVertexNormals();
  for(let i=0;i<=steps;i++){
    const k=i*(sides+1);
    const v=new T.Vector3().fromBufferAttribute(n,k).add(new T.Vector3().fromBufferAttribute(n,k+sides)).normalize();
    n.setXYZ(k,v.x,v.y,v.z);
    n.setXYZ(k+sides,v.x,v.y,v.z);
  }
  return g;
}

export const SIZES = {
  adult: 1.6,
  cap: 0.3,
  horseWithers: 1.45,
  elephantShoulder: 2.7,
};

// Facing angle (rotation about Y) that turns local +Z towards (dx, dz).
export const faceY = (dx, dz) => Math.atan2(dx, dz);

// Body landmarks for standing and seated figures.
export function bodyFrame(seated) {
  return seated
    ? { hip: 0.22, shoulder: 0.72, head: 0.87 }
    : { hip: 0.82, shoulder: 1.32, head: 1.47 };
}

// Arm pose: 'down' hangs, 'forward' holds something at the chest,
// 'raised' holds something up (a fan or a cane).
const ARM_ANGLE = { down: 0.12, forward: -1.1, raised: -2.3 };
// How far the elbow sits off the straight shoulder-to-hand line.
const ELBOW = { down: [0.02, 0, -0.035], forward: [0.06, -0.07, -0.09], raised: [0.07, -0.03, -0.06] };

// Where a hand ends up for a given pose (local frame). Props are attached here.
export function handPos(side, f, pose) {
  const theta = ARM_ANGLE[pose] ?? 0;
  return { x: side * 0.24, y: f.shoulder - 0.55 * Math.cos(theta), z: -0.55 * Math.sin(theta) };
}

const HAIR = '#1b1512';
const DARK = '#15110e';

// Bare feet in local coordinates, with the instep rising into the ankle.
// Section rings run from heel to toes. Both heel and ball touch y=0.
export function bareFoot(kit,b,side,lite=false){
  const x=.085*side, sides=lite?6:8;
  const rings=[[-.061,.013,.018,.037],[-.036,.034,0,.077],
    [.011,.037,.002,.091],[.068,.036,.006,.067],
    [.116,.048,0,.046],[.15,.045,.002,.036],[lite?.174:.153,.019,.008,.023]];
  const g=new kit.THREE.BufferGeometry(), vertices=[], indices=[], uv=[];
  rings.forEach(([z,w,lo,hi],i)=>{
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides-Math.PI/2,c=Math.cos(a),h=(1+Math.sin(a))/2;
      const arch=i===3?.016*Math.max(0,-side*c)*(1-h):0;
      vertices.push(x+w*c,lo+(hi-lo)*h+arch,z);
      uv.push(w*c,z);
      const k=i*sides+j,n=i*sides+(j+1)%sides;
      if(i)indices.push(k-sides,n-sides,k,n-sides,n,k);
    }
  });
  for(let j=1,last=(rings.length-1)*sides;j<sides-1;j++)
    indices.push(0,j+1,j,last,last+j,last+j+1);
  g.setAttribute('position',new kit.THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new kit.THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  b.add(g,null,'#ffffff','raw');
  if(!lite)for(let j=0;j<5;j++){
    const r=[.012,.010,.009,.008,.007][j];
    const offset=[-.034,-.012,.007,.024,.038][j];
    b.add(kit.sphere(r,5,3),kit.mat(x+side*offset,.014,.153-.003*j,0,-side*.05,0,1,1,2.45),'#fff8ef');
  }
}

// A person. opts:
//   seated: bool; garment: 'dhoti' | 'tunic' | 'skirt' | 'loin'
//   bareTorso: bool (torso in skin); arms: ['down'|'forward'|'raised', same]
//   cap: 'kullayi' | 'collae' | 'turban' | null
//   jewels: 'rich' | 'court' | 'plain' (default: rich for skirts, court for
//           tall caps, plain otherwise)
// Returns { skin, garment, cap, gold, frame }; cap and gold may be null.
export function person(kit, opts = {}) {
  const { mat, cyl, box, sphere, torus } = kit;
  const f = bodyFrame(!!opts.seated);
  const skin = kit.builder();
  const cloth = kit.builder();
  const gold = kit.builder();
  const arms = opts.arms || ['down', 'down'];
  const garment = opts.garment || 'dhoti';
  const female = garment === 'skirt';
  const tallCap = opts.cap === 'kullayi' || opts.cap === 'collae';
  const jewels = opts.jewels || (female ? 'rich' : tallCap ? 'court' : 'plain');
  const sh = f.shoulder;
  const waist = f.hip + 0.1;
  const shW = female ? 0.165 : 0.195;
  const sleeved = garment === 'tunic';

  // lite: fewer facets, for large groups that are seen from a distance.
  const lite = !!opts.lite;
  const seg = (b, A, B, ra, rb, color, n = 6) => b.add(kit.segment(A[0], A[1], A[2], B[0], B[1], B[2], ra, rb, lite ? 5 : n), null, color);
  const ball = (b, P, r, color, sx = 1, sy = 1, sz = 1, ws = 6, hs = 4) => b.add(sphere(r, lite ? (r>.08?7:5) : ws, lite ? (r>.08?4:3) : hs), mat(P[0], P[1], P[2], 0, 0, 0, sx, sy, sz), color);
  const ring = (b, P, r, tube, color, sz = 1) => b.add(torus(r, tube, lite?3:4, lite?7:10), mat(P[0], P[1], P[2], Math.PI / 2, 0, 0, 1, sz, 1), color);
  let hem=null;
  const rev=(b,profile,color,zScale=1)=>{
    const lower=profile[0][1]<.45&&!opts.seated;
    const geo=lower?folded(kit,profile,lite,waist):kit.lathe(profile,lite?9:16);
    if(lower&&!lite)hem={stride:(profile.length+1)*6,count:geo.index.count};
    b.add(geo,mat(0,0,0,0,0,0,1,1,zScale),color);
  };

  // A woven strip follows the shoulder, cresting above the clavicle.
  // The free end hangs vertically with a weighted border and fluted edge.
  let shawl=null;
  function mantle() {
    const rows=[[.094,waist-.09,.14],[.066,waist+.04,.141],[-.019,sh-.19,.139],
      [-.11,sh-.06,.14],[-.126,sh+.055,.086],[-.13,sh+.07,-.018],
      [-.128,sh+.031,-.103],[-.12,sh-.12,-.143],[-.095,waist,-.158],
      [-.081,waist-.119,-.169],[-.079,waist-.14,-.172]];
    const cols=8, g=new kit.THREE.PlaneGeometry(1,1,cols,rows.length-1);
    const p=g.attributes.position;
    rows.forEach(([x,y,z],i)=>{
      for(let j=0;j<=cols;j++){
        const u=j/cols-.5, curl=.009*Math.cos(19*u+.43*i);
        const back=i>=6;
        p.setXYZ(i*(cols+1)+j,x+.132*u,y+.032*u+(i===4||i===5?curl:0),
          z+(back?-1:1)*(curl-.046*u*u));
      }
    });
    // Front rows run from the hip to the shoulder. Orient the face out.
    const idx=g.index.array;
    for(let k=0;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]];
    g.computeVertexNormals();

    const border=kit.builder().add(g,null,opts.basket?'#f4e7cc':'#8a3940').build();
    const c=border.attributes.color;
    for(let i=0;i<c.count;i++){
      const cell=Math.floor(i/6), j=cell%cols;
      if(j===0||j===cols-1||cell>=cols*(rows.length-2))c.setXYZ(i,.93,.57,.16);
    }
    shawl=border;
  }
  // ---- lower body ----
  if (opts.seated) {
    // Cross-legged: the lap and knees under cloth, feet showing at the front.
    const T=kit.THREE;
    cloth.add(kit.lathe([[.11,0],[.18,.06],[.193,.165],[.164,.287],[.15,.32]],14),
      mat(0,0,0,0,0,0,1,1,.92),'#ffffff');
    for (const s of [-1, 1]) {
      if(opts.mounted==='horse'){
        // Seat origin is at the saddle. The knees clear a 62 cm barrel.
        const path=new T.CatmullRomCurve3([[s*.075,.17,0],[s*.209,.064,.068],
          [s*.321,-.101,.194],[s*.357,-.231,.21],[s*.369,-.33,.179]]
          .map(p=>new T.Vector3(...p)));
        cloth.add(taper(T,path,12,9,t=>.105-.042*t+.006*Math.cos(21*t)),null,'#fff6e1');
        const shin=new T.CatmullRomCurve3([[s*.369,-.3,.19],[s*.375,-.41,.125],
          [s*.356,-.594,.054],[s*.35,-.638,.053]].map(p=>new T.Vector3(...p)));
        skin.add(taper(T,shin,8,8,t=>.036+.018*Math.sin(Math.PI*t**.6)),null,'#ffffff');
        const foot=kit.builder();
        bareFoot(kit,foot,s,lite);
        skin.add(foot.build(),mat(s*.265,-.69,.052,.14,s*.16,0),'#ffffff');
        continue;
      }
      if(opts.mounted==='elephant'){
        // A wide, supported crouch on the padded cloth, knees turned out.
        const curve=new T.CatmullRomCurve3([[s*.08,.16,0],[s*.24,.116,.1],
          [s*.398,.084,.287],[s*.438,.022,.418],[s*.332,.009,.56]]
          .map(v=>new T.Vector3(...v)));
        cloth.add(taper(T,curve,12,9,t=>.102-.055*t+.004*Math.sin(22*t)),null,'#ffffff');
        const foot=kit.builder();
        bareFoot(kit,foot,s,lite);
        skin.add(foot.build(),mat(s*.278,-.061,.48,.15,-s*.68,0,.8,.92,.85),'#ffffff');
        continue;
      }
      // One shin crosses above the other, cloth compressing at the knee.
      const high=s>0;
      const path=new T.CatmullRomCurve3([[s*.08,.175,0],[s*.21,.146,.091],
        [s*.314,.121,.21],[s*.246,.097,.291],[s*.112,high?.138:.071,.311],
        [-s*.029,high?.162:.059,.33],[-s*.152,high?.107:.053,.316]]
        .map(v=>new T.Vector3(...v)));
      const leg=taper(T,path,20,10,t=>.115-.069*t+.005*Math.sin(12*Math.PI*t));
      // Compress the underside against the seat and gather around bent knees.
      const lp=leg.attributes.position;
      for(let k=0;k<lp.count;k++) {
        const t=Math.floor(k/11)/20, a=(k%11)*Math.PI/5;
        const crease=.009*Math.cos(4*a+15*t)*Math.sin(Math.PI*t);
        lp.setY(k,Math.max(0,lp.getY(k)+crease));
        lp.setZ(k,lp.getZ(k)+crease*Math.sin(a));
      }
      leg.computeVertexNormals();
      cloth.add(leg,null,'#ffffff');
      const foot=kit.builder();
      bareFoot(kit,foot,-s,lite);
      skin.add(foot.build(),mat(-s*.135,0,.388,0,-s*1.54,0,.78,.98,.85),'#ffffff');
    }
  } else {
    for (const s of [-1, 1]) {
      const x = s * 0.085;
      if(!opts.walking) bareFoot(kit,skin,s,lite);
      if (!opts.walking) {
        if(lite) seg(skin,[x,.46,.01],[x,.05,0],.052,.034,'#ffffff');
        else {
          const calf=kit.lathe([[.032,.04],[.029,.11],[.045,.225],[.055,.32],[.046,.41],[.053,.47]],9);
          skin.add(calf,mat(x,0,-.005,0,0,0,1,1,1.12),'#ffffff');
          ball(skin,[x+s*.025,.064,-.009],.012,'#fff8ef',1,1.34,1);
        }
      }
      if (garment === 'loin') {
        seg(skin, [s * 0.095, f.hip, 0], [x, 0.46, 0.01], 0.082, 0.056, '#ffffff');
        ball(skin, [x, 0.46, 0.015], 0.056, '#ffffff');
      }
    }
    if (garment === 'skirt') {
      // Wrapped lower cloth falling to the feet, with a front fall of pleats.
      rev(cloth, [[0.3, 0.05], [0.27, 0.2], [0.2, 0.55], ...(lite?[]:[[.193,.678],[.189,.752],[.182,.836]]), [0.165, waist]], '#ffffff', 0.85);

    } else if (garment === 'tunic') {
      // Long kabayi tunic from the shoulders to the shins, with a sash.
      rev(cloth, [[0.25, 0.28], [0.22, 0.55], [0.172, waist], [0.2, sh - 0.14], [0.2, sh - 0.03], [0.08, sh + 0.04]], '#ffffff', 0.72);
      cloth.add(cyl(0.18, 0.18, 0.07, 10, true), mat(0, waist + 0.02, 0, 0, 0, 0, 1, 1, 0.74), '#b5503f');
      const sash=new kit.THREE.PlaneGeometry(1,1,5,6);
      const sp=sash.attributes.position;
      for(let i=0;i<sp.count;i++){
        const u=sp.getX(i),t=.5-sp.getY(i);
        sp.setXYZ(i,.051+.067*u-.048*t*t,waist+.012-.295*t+.02*t*u,
          .134+.036*t+.008*Math.cos(u*11+t)+.011*Math.sin(t*8));
      }
      sash.computeVertexNormals();
      cloth.add(sash,null,'#b5503f');
      ball(cloth,[.05,waist+.006,.131],.033,'#aa483a',1.08,.83,.7);
    } else if (garment === 'loin') {
      cloth.add(cyl(0.165, 0.172, 0.22, 10), mat(0, f.hip - 0.02, 0, 0, 0, 0, 1, 1, 0.8), '#ffffff');
      cloth.add(box(0.09, 0.24, 0.02), mat(0, f.hip - 0.18, 0.13), '#ffffff');
    } else {
      // Dhoti to the shins with a pleated fall in front and a waistband.
      rev(cloth, [[0.2, 0.3], [0.21, 0.45], ...(lite?[]:[[.201,.54],[.194,.632]]), [0.185, 0.7], ...(lite?[]:[[.19,.757],[.181,.831],[.174,.88]]), [0.165, waist + 0.02]], '#ffffff', 0.8);

      cloth.add(cyl(0.173, 0.181, 0.056, 18, true), mat(0, waist, 0, 0, 0, 0, 1, 1, 0.8), '#e9dcc0');
    }
  }

  // The wrapped waist is cinched under tension over the hip bones. Two
  // rounded turns, with a narrow coloured selvedge tucked into the last.
  if(!lite&&!opts.seated&&garment==='dhoti'){
    for(const turn of [0,1]){
      const fold=new kit.THREE.TorusGeometry(.167,.012,5,22);
      const p=fold.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getY(i),a=Math.atan2(x,z);
        p.setXYZ(i,x,waist+.009-turn*.022-p.getZ(i)+.018*Math.sin(a+.85*turn)+.006*Math.cos(3*a),
          z*.81+.006*Math.sin(4*a));
      }
      fold.computeVertexNormals();
      cloth.add(fold,null,turn?'#c99d70':'#fffaee');
    }
  }

  // ---- torso ----
  if (!sleeved || opts.seated) {
    const profile = [[0.15, waist - 0.03], [0.14, waist + 0.1], [female ? 0.165 : 0.185, sh - 0.14], [shW + 0.005, sh - 0.03], [0.07, sh + 0.04]];
    const bare = opts.bareTorso && !female;
    if (bare && !lite) skin.add(sculpt(kit,'torso'),mat(0,sh,0),'#ffffff','raw');
    else rev(bare ? skin : cloth,profile,'#ffffff',.68);
    if (female) {
      // Upper cloth worn across the chest and over one shoulder.
      skin.add(kit.lathe([[0.143, waist + 0.02], [0.14, waist + 0.12]], 10), mat(0, 0, 0, 0, 0, 0, 1.01, 1, 0.69), '#ffffff');
      // Carry the wrap from hip across the chest and down the back.
      const rows=[[.085,waist,.109], [.053,waist+.1,.101],[-.029,sh-.14,.119],
        [-.096,sh-.03,.103],[-.132,sh+.046,.025],[-.13,sh+.035,-.049],
        [-.111,sh-.081,-.116],[-.072,waist,-.135],[-.044,Math.max(.05,waist-.17),-.168]];
      const cols=lite?3:8;
      const wrap=new kit.THREE.PlaneGeometry(1,1,cols,rows.length-1);
      const p=wrap.attributes.position;
      rows.reverse().forEach(([x,y,z],i)=>{
        for(let j=0;j<=cols;j++){
          const t=j/cols-.5, fold=Math.cos(4*Math.PI*t);
          p.setXYZ(i*(cols+1)+j,x+.125*t,y+.026*t+.005*fold,z+Math.sign(z)*(.008*fold-.053*t*t));
        }
      });
      wrap.computeVertexNormals();
      cloth.add(wrap,null,'#fff6e6');
    }
    if (bare) {
      if(lite) seg(cloth,[-.14,sh-.02,.07],[.12,waist+.04,.1],.006,.006,'#f3ecd8',4);
      else {
        const path=new kit.THREE.CatmullRomCurve3([[-.137,.014,-.031],[-.139,.018,.034],
          [-.117,-.034,.086],[-.064,-.107,.121],[.024,-.23,.112],[.104,-.34,.078],
          [.148,-.4,.026]].map(([x,y,z])=>new kit.THREE.Vector3(x,sh+y,z)));
        cloth.add(new kit.THREE.TubeGeometry(path,16,.004,4,false),null,'#fff6df');
      }
    }
  }

  if(!lite && (opts.basket || (opts.seated && tallCap && sleeved))) mantle();

  // Only split moving limbs. Keep still crowds in one batch per material.
  const joints = [];
  const bodySkin=skin, bodyGold=gold;
  // ---- arms ----
  for (const [i, side] of [-1, 1].entries()) {
    const pose = arms[i] in ARM_ANGLE ? arms[i] : 'down';
    const S = [side * shW, sh - 0.025, 0];
    const h = handPos(side, f, pose);
    const W = opts.joinHands ? [side*.021,sh-.04,.304] : [h.x,h.y,h.z];
    const off = ELBOW[pose];
    const E = [(S[0] + W[0]) / 2 + side * off[0], (S[1] + W[1]) / 2 + off[1], (S[2] + W[2]) / 2 + off[2]];
    if(opts.joinHands) {
      E[0]=side*.225;
      E[1]=sh-.269;
      E[2]=.119;
    }
    // Hands rest on the lap when seated, and cup the sides of the vessel.
    if(opts.seated && pose==='down'){
      W.splice(0,3,side*.193,.197,.236);
      E.splice(0,3,side*.24,.429,.012);
    }
    if(opts.seated && !opts.mounted && pose==='forward' && tallCap){
      W.splice(0,3,side*.238,.272,.304);
      E.splice(0,3,side*.245,.418,.072);
    }
    if(opts.basket){
      W.splice(0,3,side*.165,.917,.417);
      E.splice(0,3,side*.222,.97,.103);
    }
    if(opts.offering && side===1){
      W.splice(0,3,.069,1.046,.167);
      E.splice(0,3,.259,1.009,.042);
    }
    if(opts.vessel){
      W.splice(0,3,side*.151,sh-.227,.408);
      E.splice(0,3,side*.236,sh-.283,.135);
    }
    const moving=opts.armMotion?.includes(side);
    const skin=moving?kit.builder():bodySkin, gold=moving?kit.builder():bodyGold;
    const upper=moving?kit.builder():bodySkin;
    const ornament=moving?kit.builder():bodyGold;
    const b = sleeved ? cloth : upper;
    if(lite || moving)ball(b,S,.063,'#ffffff',1.04,1.1,1.06,7,4);
    else {
      const T=kit.THREE;
      const deltoid=new T.CatmullRomCurve3([[side*.092,sh-.025,0],
        [side*.161,sh-.028,0],S.map((x,j)=>x+.21*(E[j]-x))]
        .map(v=>new T.Vector3(...v)));
      b.add(taper(T,deltoid,5,9,t=>.059+.013*Math.sin(Math.PI*t)),null,'#ffffff');
    }
    if(moving){
      seg(upper,S,E,.062,.041,'#ffffff',9);
      ball(upper,E,.044,'#ffffff',1,1.06,1,8,5);
      const T=kit.THREE;
      const path=new T.LineCurve3(new T.Vector3(...E),new T.Vector3(...W));
      skin.add(taper(T,path,6,9,t=>.042-.016*t+.011*Math.sin(Math.PI*t**.65)),null,'#ffffff');
    } else if(lite){
      seg(b,S,E,.062,.042,'#ffffff');
      seg(b,E,W,.046,.027,'#ffffff');
      ball(b,E,.044,'#ffffff');
    } else {

      const T=kit.THREE;
      const point=(a,b,t)=>new T.Vector3(...a).lerp(new T.Vector3(...b),t);
      const curve=new T.CatmullRomCurve3([new T.Vector3(...S),point(S,E,.72),
        new T.Vector3(...E),point(E,W,.28),new T.Vector3(...W)]);
      const radii=sleeved?[.069,.07,.067,.063,.056,.052,.057,.048,.042,.038,.034]
        :[.063,.061,.063,.056,.046,.041,.048,.045,.036,.03,.026];
      b.add(taper(T,curve,10,8,t=>radii[Math.round(10*t)]),null,'#ffffff');
    }
    if(lite) ball(skin,W,.042,'#ffffff',.8,1.15,.95);
    else {
      // Orient the palm and tapered digits in the wrist frame.
      const T=kit.THREE;
      const up=opts.joinHands||pose==='raised';
      const ahead=opts.basket||opts.seated||pose==='forward';
      const d=new T.Vector3(...(up?[0,1,.16]:ahead?[opts.offering?-1:0,-.12,.91]:[0,-1,.12])).normalize();
      const width=new T.Vector3(...(up?[0,0,1]:[1,0,0]));
      const inward=new T.Vector3().crossVectors(d,width).normalize();
      width.crossVectors(inward,d).normalize();
      const at=(u,v,w)=>new T.Vector3(...W).addScaledVector(width,u).addScaledVector(d,v).addScaledVector(inward,w).toArray();
      const hand=sphere(1,9,6).scale(.037,.056,.022);
      hand.applyMatrix4(new T.Matrix4().makeBasis(width,d,inward.clone().negate()));
      skin.add(hand,mat(...W),'#ffffff');
      for(let j=0;j<4;j++){
        const u=(j-1.5)*.016, len=[.085,.095,.092,.076][j];
        const bend=opts.joinHands ? -side*.016 : opts.basket ? .026 : opts.seated ? -.024 : -.016-.003*j;
        const a=at(u,.025,0),b=at(u*1.07,.061,bend*.38),c=at(u*1.15,len,bend);
        seg(skin,a,b,.009,.008,'#ffffff',6);
        seg(skin,b,c,.008,.005,'#ffffff',6);
        ball(skin,c,.005,'#ffffff',1,1,1,5,3);
      }
      seg(skin,at(-side*.018,-.018,0),at(-side*.045,.041,.017),.016,.009,'#ffffff',7);
      ball(skin,at(-side*.045,.041,.017),.009,'#ffffff');
    }
    if (jewels !== 'plain') {
      const cuff=(group,A,B,t,r,width)=>{
        const T=kit.THREE;
        const axis=new T.Vector3(...B).sub(new T.Vector3(...A)).normalize();
        const ring=torus(r,width,lite?3:5,lite?8:14);
        ring.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis));
        group.add(ring,mat(...A.map((v,i)=>v+t*(B[i]-v))));
      };
      cuff(ornament,S,E,.51,.059,.009);
      if (jewels === 'rich' && !lite) {
        for (const t of [.72,.82,.9]) cuff(gold,E,W,t,.034,.006);
      }
    }
    if(moving) joints.push({side,S,E,W,upper:upper.build(),fore:skin.build(),
      armlet:ornament.size?ornament.build():null,bracelet:gold.size?gold.build():null});
  }

  // ---- neck and head ----
  const hy = f.head;
  seg(skin, [0, sh + 0.02, 0], [0, hy - 0.07, 0.005], 0.052, 0.046, '#ffffff');
  // Bake a gesture into each prototype. Pivot behind the jaw so that the
  // neck retains contact, and carry hair, cap and ear jewellery with the face.
  const bow=opts.joinHands?.205:opts.basket?.136:opts.offering?.08:opts.seated?.054:
    arms.includes('raised')?-.13:arms.includes('forward')?.064:0;
  const yaw=opts.look??(arms[0]!==arms[1]?(arms[0]==='forward'?-.18:.18):0);
  const poseHead=bow||yaw ? mat(0,hy-.058,0,bow,yaw,0).multiply(mat(0,.058-hy,0)) : null;
  const onHead=b=>poseHead?{
    add(geo,m,color,uv){
      b.add(geo,m?poseHead.clone().multiply(m):poseHead,color,uv);
    }
  }:b;
  const face=onHead(skin), ornaments=onHead(gold);
  const head=sculpt(kit,lite?'portraitFar':'head');
  // Vary cheek and jaw width without moving the landmarks around the eyes.
  const hp=head.attributes.position;
  const width=female?-.105:opts.seated?.08:opts.joinHands?-.06:tallCap?.055:0;
  for(let i=0;i<hp.count;i++){
    hp.setX(i,hp.getX(i)*(1+width*Math.min(1,Math.max(0,-hp.getY(i)*14))));
  }
  // Reuse the smooth source normals and apply the inverse transpose of the jaw taper.
  const hn=head.attributes.normal;
  for(let i=0;i<hp.count;i++){
    const y=hp.getY(i),scale=1+width*Math.min(1,Math.max(0,-y*14));
    const dxdy=y<0&&y>-1/14?-14*width*hp.getX(i)/scale:0;
    const nx=hn.getX(i)/scale,ny=hn.getY(i)-nx*dxdy,nz=hn.getZ(i);
    const length=Math.hypot(nx,ny,nz)||1;
    hn.setXYZ(i,nx/length,ny/length,nz/length);
  }
  face.add(head,mat(0,hy,.004),'#ffffff','raw');
  for (const s of [-1,1]) {
    if(lite) {
      face.add(sphere(.011,5,3),mat(s*.033,hy+.006,.094,0,s*.34,s*.06,1.16,.46,.37),'#694a39');
    } else {
      // All offsets here are mm from the bridge. Lids follow the recessed
      // orbit and the lip line curves back into each cheek.
      const point=([x,y,z])=>[s*x*.001,hy+y*.001,(4+z)*.001];
      const line=(pts,color)=>{
        const T=kit.THREE;
        const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...point(p))));
        face.add(taper(T,curve,pts.length+1,5,t=>{
          const u=t*(pts.length-1),j=Math.min(pts.length-2,Math.floor(u));
          return .001*T.MathUtils.lerp(pts[j][3],pts[j+1][3],u-j);
        }),null,color);
      };
      // Counter some of the warm instance tint on the eye surface.
      // Vertex colour here is a linear multiplier, shared with the face draw.
      face.add(sphere(.014,10,6),mat(...point([32,6,87]),0,s*.34,s*.055,1.04,.355,.41),new kit.THREE.Color(1.6,2.85,4.15));
      ball(face,point([31,6,92]),.0046,DARK,1,1,.54,8,5);
      ball(face,point([30,7.5,94.4]),.00105,new kit.THREE.Color(2.4,3.6,4.8),1,1,1,4,3);
      line([[18,5,94,.55],[27,1,93,1.1],[35,1,90,1.3],[44,5,84,.5]],'#d9a391');
      line([[18,5,94,.6],[26,10,92,1.4],[34,11,89,1.45],[42,9,85,1.1],[46,7,81,.45]],HAIR);
      line([[14,21,100,1.7],[26,24,99,3.3],[37,25,93,3.1],[47,23,84,2.4],[56,18,71,.7]],HAIR);
      ball(face,point([11,-32,115]),.0035,'#6b4439',1,.55,.82,6,4);
      line([[0,-54,106,2.9],[7,-53,105,3.5],[15,-55,103,2.3],[22,-55,99,.7]],'#ca8075');
      line([[0,-56,109,1],[12,-56,105,1],[22,-55,99,.55]],'#633233');
      if(!female && (tallCap||opts.seated||opts.joinHands)){
        line([[1,-43,104,2.2],[11,-45,103,5],[21,-49,98,5],[31,-53,91,3.4],[38,-51,85,.4]],HAIR);
      }
      face.add(sphere(.014,8,6),mat(...point([80,-8,0]),-.27,s*.44,-s*.21,1,2.08,.85),'#fff6ef');
      ball(face,point([83,-6,10]),.008,'#b37c6f',1,1.85,.42);
    }
    if(jewels!=='plain') ball(ornaments,[s*.084,hy-.037,.008],.01,'#ffffff');
  }
  ball(face,[0,hy-.059,.107],.008,'#d88e80',2.1,.53,.47,10,5);
  // Swept hairline follows the forehead and dips behind the ears.
  const crown=new kit.THREE.SphereGeometry(1,lite?9:24,lite?4:8,0,2*Math.PI,0,Math.PI*.72);
  const cp=crown.attributes.position;
  for(let i=0;i<cp.count;i++){
    const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
    // Parameterise the hairline by azimuth so the crown never cuts
    // across the brow or rides above the temples.
    const turn=Math.atan2(x,z);
    const edge=2.04+.44*Math.max(0,-Math.cos(turn))-.99*Math.max(0,Math.cos(turn))**2+.07*Math.cos(6*turn);
    const angle=Math.acos(Math.min(1,y))*edge/(Math.PI*.72);
    const r=Math.sin(angle)*(1+.037*Math.sin(11*turn+3*y));
    cp.setXYZ(i,.094*Math.sin(turn)*r,.133*Math.cos(angle),.124*Math.cos(turn)*r-.004);
  }
  crown.computeVertexNormals();
  face.add(crown,mat(0,hy+.012,-.006),HAIR);
  if(female) ball(face,[0,hy-.016,-.123],.059,HAIR,1.15,1,.89,10,6);
  else if(!opts.cap) ball(face,[0,hy+(opts.joinHands?.115:.076),-.089],.042,HAIR,1.1,1,.96,9,5);

  // ---- jewellery (Paes: collars, bracelets, armlets, girdles, anklets) ----
  if (jewels !== 'plain') {
    if(lite) gold.add(torus(.098,.013,3,8),mat(0,sh+.012,.012,Math.PI/2+.44,0,0,1,1.36,1),'#ffffff');
    else {
      const T=kit.THREE;
      const collar=new T.CatmullRomCurve3([[-.084,.022,-.043],[-.092,.026,.054],
        [-.081,-.018,.12],[0,-.055,.149],[.081,-.018,.12],[.092,.026,.054],
        [.084,.022,-.043],[0,.031,-.093]].map(([x,y,z])=>new T.Vector3(x,sh+y,z)),true);
      gold.add(new T.TubeGeometry(collar,24,.009,5,true),null,'#ffffff');
    }
    if (jewels === 'rich') {
      if(!lite){
        const T=kit.THREE;
        const chain=new T.CatmullRomCurve3([[-.098,.022,.043],[-.094,-.025,.122],
          [-.066,-.118,.135],[0,-.173,.136],[.066,-.118,.135],[.094,-.025,.122],
          [.098,.022,.043]].map(([x,y,z])=>new T.Vector3(x,sh+y,z)));
        gold.add(new T.TubeGeometry(chain,22,.006,5),null,'#ffffff');
        ball(gold,[0,sh-.188,.138],.022,'#ffffff',1,1.27,.38,9,5);
        ball(gold,[0,sh-.188,.146],.013,'#287970',1,1.17,.45);
      }
      if (!opts.seated) {
        ring(gold, [0, waist - 0.02, 0], 0.172, 0.014, '#ffffff', 0.82); // girdles, one below the other
        if(!lite)ring(gold, [0, waist - 0.09, 0], 0.184, 0.011, '#ffffff', 0.84);
        if(!lite)ring(gold, [0, waist - 0.16, 0], 0.195, 0.009, '#ffffff', 0.85);
        if(!lite)for (const s of [-1, 1]) ring(gold, [s * 0.085, 0.085, 0.01], 0.05, 0.012, '#ffffff');
      }
    }
  }

  // ---- headgear ----
  let cap = null;
  const top = hy + 0.05;
  if (tallCap) {
    // Tall cap with a rounded peak, about 0.30 m above the brow (Lepakshi
    // proportion), with a band at the brow.
    const cb = kit.builder();
    cb.add(kit.lathe([[0.112, top - 0.03], [0.106, top + 0.07], [0.08, top + 0.19], [0.052, top + 0.26], [0.03, top + 0.295], [0, top + 0.31]], lite?10:22), null, '#ffffff');
    cb.add(cyl(0.116, 0.116, 0.025, lite?10:22, true), mat(0, top - 0.012, 0), '#e6c36a');
    if(!lite) {
      for(const h of [.021,.043]) ring(ornaments,[0,hy+h,0],.115,.003,'#fff4da');
      ball(ornaments,[0,hy+.048,.113],.018,'#ffffff',1,1.35,.43,10,6);
      ball(ornaments,[0,hy+.048,.12],.011,'#b33a32',1,1.4,.58);
    }
    cap = cb.build();
  } else if (opts.cap === 'turban') {
    const cb = kit.builder();
    cb.add(sphere(0.128, 9, 5), mat(0, hy + 0.085, -0.005, 0, 0, 0, 1.06, 0.62, 1.1), '#ffffff');
    if(!lite){
      const T=kit.THREE;
      const wrap=new T.CatmullRomCurve3(Array.from({length:37},(_,i)=>{
        const t=i/36,a=t*Math.PI*4.8;
        return new T.Vector3(.118*Math.sin(a),hy+.036+.094*t+.017*Math.sin(a+.38),
          .126*Math.cos(a)-.006);
      }));
      cb.add(taper(T,wrap,40,5,t=>.014+.007*Math.sin(Math.PI*t)),null,'#f6e3c1');
    }
    cb.add(torus(0.1, 0.03, 5, 10), mat(0, hy + 0.06, 0, Math.PI / 2 - 0.18, 0, 0), '#ffffff');
    if(!lite)for(let j=0;j<4;j++) cb.add(torus(.119-j*.006,.017,5,16),
      mat(0,hy+.073+.018*j,0,Math.PI/2-.17,0,j%2?.14:-.13),j%2?'#f2e6ce':'#fffaf2');
    cap = cb.build();
  }
  if(cap && poseHead)cap.applyMatrix4(poseHead);
  let garmentGeo=cloth.build();
  if(shawl) {
    // Append already coloured vertices without re-tinting the woven edges.
    for(const [name,attr] of Object.entries(garmentGeo.attributes)){
      const strip=shawl.attributes[name], a=new Float32Array(attr.array.length+strip.array.length);
      a.set(attr.array); a.set(strip.array,attr.array.length);
      garmentGeo.setAttribute(name,new kit.THREE.BufferAttribute(a,attr.itemSize));
    }
  }
  if(hem){
    // The lower wrap is the first cloth part. Only tint the woven strip.
    const c=garmentGeo.attributes.color;
    for(let i=0;i<hem.count;i+=hem.stride)for(let j=i;j<i+12;j++)
      c.setXYZ(j,.72,.48,.25);
  }
  if(hem){
    // Baked occlusion in the valleys and under the tucked waist. Opposite
    // sides of the same seam use the same lathe sample.
    const c=garmentGeo.attributes.color, p=garmentGeo.attributes.position;
    for(let i=0;i<hem.count;i++){
      const a=Math.atan2(p.getX(i),p.getZ(i)/.8), y=p.getY(i);
      const drop=Math.max(0,(waist-y)/(waist-p.getY(0)));
      const fold=Math.cos(a*9+1.3*y+Math.sin(3*a)+drop*Math.sin(a+.7));
      const shade=1-.29*drop**.5*((1-fold)*.5)**3-.21*Math.exp(-((y-waist+.035)**2)*1200);
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  const result={joints,skin:skin.build(),garment:garmentGeo,cap,gold:gold.size?gold.build():null,frame:f};
  // Soft orbital, neck and clavicle occlusion in the painted skin. Keep
  // the eye and jewellery highlights separate from the shaded planes.
  if(!lite){
    const {position:p,color:c}=result.skin.attributes;
    for(let i=0;i<p.count;i++){
      if(c.getX(i)<.9 || c.getX(i)>1)continue;
      const x=Math.abs(p.getX(i)), y=p.getY(i)-hy, z=p.getZ(i);
      const orbit=z>.06?Math.exp(-(((x-.032)/.023)**2+((y-.006)/.014)**2)):0;
      const chin=Math.exp(-((y+.107)**2)*1200-220*x*x);
      const clavicle=Math.exp(-(((y+.16+.12*x)/.019)**2+((x-.075)/.066)**2));
      const spine=z<-.055?Math.exp(-((x/.026)**2+((y+.29)/.19)**2)):0;
      const shade=1-.36*orbit-.39*chin-.24*spine-(z>.048?.17*clavicle:0);
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  // Counterpose hips and shoulders. Return to the original wrist and neck
  // frames at either end so carried objects and rigid attachments stay put.
  if(!opts.walking && !opts.armMotion && !opts.mounted){
    const sign=opts.look<0?-1:1;
    for(const g of [result.skin,garmentGeo,result.gold]){
      if(!g)continue;
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        // Relax the free leg forward, without rotating a planted sole or
        // disturbing the hand contacts, seated poses or walking rig.
        const step=opts.seated?0:Math.max(0,1-y/.72)**2*Math.tanh(x*19);
        const w=Math.max(0,1-Math.abs(y-waist)/.39);
        const load=w*w*(3-2*w)*Math.max(0,1-Math.abs(z)*3.3)*Math.min(1,Math.max(0,y/.12));
        p.setXYZ(i,x+sign*load*(opts.seated?.013:.032),y-sign*x*load*.086,z+load*(opts.seated?.036:.008)+.088*sign*step);
      }
    }
  }
  for(const g of [result.skin,garmentGeo,result.gold]){
    if(g){ g.computeBoundingBox(); g.computeBoundingSphere(); }
  }
  return result;
}

// A horse, 1.45 m at the withers, facing +Z.
// Returns { hide, trappings, fringe, gold, flowers } geometries.
export function horse(THREE, kit, opts = {}) {
  const { mat, cyl, box, sphere, cone, torus } = kit;
  const hide = kit.builder();
  const lite = !!opts.lite; // fewer facets, for the massed night lines
  const seg = (b, A, B, ra, rb, color, n = 7) => b.add(kit.segment(A[0], A[1], A[2], B[0], B[1], B[2], ra, rb, lite ? Math.min(n, 6) : n), null, color);
  const ball = (b, P, r, color, sx = 1, sy = 1, sz = 1, ws = 8, hs = 6) => b.add(sphere(r, lite ? 5 : (r<.03?6:ws), lite ? 3 : (r<.03?4:hs)), mat(P[0], P[1], P[2], 0, 0, 0, sx, sy, sz), color);

  hide.add(sculpt(kit,lite?'horseLine':'horseBody'),null,'#ffffff','raw');
  for(const s of [-1,1]){
    ball(hide,[s*.102,1.724,.974],.021,'#694936',1,1.3,1.6);
    ball(hide,[s*.118,1.725,.981],.014,DARK,.65,.8,1.25);
    if(!lite){
      ball(hide,[s*.128,1.729,.985],.0035,'#ffffff');
      for(const lid of [-1,1]){
        const arc=new THREE.CatmullRomCurve3([[-.026,-.002],[0,.012*lid],[.026,.002]]
          .map(([z,y])=>new THREE.Vector3(s*(.127-.009*Math.abs(z)/.026),1.725+y,.981+z)));
        hide.add(taper(THREE,arc,7,5,t=>.002+.0025*Math.sin(t*Math.PI)),null,lid===1?'#39271d':'#8c6551');
      }
    }
    // Flared ala, inset nostril and labial crease following the jaw.
    hide.add(sphere(1,10,6),mat(s*.069,1.517,1.337,-.27,s*.53,.27*s,.023,.028,.038),'#886653');
    hide.add(sphere(1,9,6),mat(s*.084,1.52,1.349,-.47,s*.57,.31*s,.012,.014,.026),'#1d1614');
    const lip=new THREE.CatmullRomCurve3([[s*.073,1.484,1.251],[s*.083,1.463,1.304],
      [s*.055,1.454,1.368],[0,1.454,1.388]].map(v=>new THREE.Vector3(...v)));
    hide.add(taper(THREE,lip,9,5,t=>.002+.004*Math.sin(Math.PI*t)),null,'#281b18');
    const pinna=sphere(1,10,8), ear=pinna.attributes.position;
    for(let i=0;i<ear.count;i++){
      const x=ear.getX(i),y=ear.getY(i),z=ear.getZ(i);
      ear.setXYZ(i,x*(1-.39*y),y,z*.71-.39*Math.max(z,0)**2+.28*x*x);
    }
    pinna.computeVertexNormals();
    hide.add(pinna,mat(s*.052,1.877,.859,-.22,s*.33,-s*.29,.037,.094,.034),'#e6c7aa');
    if(!lite)hide.add(sphere(.022,6,4),mat(s*.056,1.88,.87,-.22,s*.33,-s*.29,.86,2.4,.28),'#744433');
    seg(hide,[s*.068,1.455,1.288],[s*.034,1.453,1.363],.005,.003,'#4f3b34');
  }
  // Legs: forearm and cannon, gaskin and hock, with dark hooves. The near
  // foreleg is set a little forward so the horse does not stand like a table.
  const legs = [
    [-0.15, [1.02, 0.44], [0.56, 0.5], [0.13, 0.5]],
    [0.15, [1.02, 0.44], [0.56, 0.43], [0.13, 0.4]],
    [-0.16, [1.06, -0.5], [0.6, -0.64], [0.13, -0.52]],
    [0.16, [1.06, -0.5], [0.6, -0.6], [0.13, -0.6]],
  ];
  const movingLegs=[];
  for (const [x, a, k, ft] of legs) {
    const part=opts.moving ? kit.builder() : hide;
    const fore=a[1]>0;
    const joint=[x,.829,fore?.48:-.372];
    if(!lite){
      const leg=new THREE.CatmullRomCurve3([[x,...a],joint,[x,...k]].map(v=>new THREE.Vector3(...v)));
      const profile=fore?[.112,.114,.099,.087,.076,.059,.05,.054]:[.139,.137,.119,.104,.099,.076,.057,.051];
      part.add(taper(THREE,leg,7,9,t=>profile[Math.round(7*t)]));
    }else{
      seg(part,[x,...a],joint,fore?.108:.128,fore?.086:.103,undefined,9);
      ball(part,joint,fore?.085:.105,undefined,1,1.26,1.07);
      seg(part,joint,[x,...k],fore?.079:.09,.051,undefined,8);
    }
    ball(part, [x, k[0], k[1]], 0.059,undefined,1,1.24,1.08);
    const lower=opts.moving?kit.builder():hide;
    if(lite) seg(lower,[x,...k],[x,...ft],.043,.033,undefined,8);
    else {
      const cannon=new THREE.LineCurve3(new THREE.Vector3(x,...k),new THREE.Vector3(x,...ft));
      // The flexor tendons run behind the cannon. A groove separates
      // their narrow line from the broad front of the bone.
      const shank=taper(THREE,cannon,10,12,t=>.035+.017*(1-t)**4+.013*t**6);
      const p=shank.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=cannon.getPointAt(Math.floor(i/13)/10), dz=p.getZ(i)-v.z;
        const hollow=.19*Math.exp(-(((dz+.016)/.008)**2));
        p.setXYZ(i,x+(p.getX(i)-x)*(.96-hollow),p.getY(i),v.z+dz*(dz<0?1.39:1.01));
      }
      shank.computeVertexNormals();
      lower.add(shank);
    }
    ball(lower, [x, ...ft], .05);
    seg(lower,[x,...ft],[x,.066,ft[1]+.03],.04,.056,'#533e30');
    const hoof=kit.lathe([[.068,0],[.069,.012],[.055,.077],[.049,.084]],lite?8:14);
    const hp=hoof.attributes.position;
    for(let j=0;j<hp.count;j++)hp.setZ(j,hp.getZ(j)*1.29-.31*hp.getY(j));
    hoof.computeVertexNormals();
    lower.add(hoof,mat(x,0,ft[1]+.054),'#38291e');
    if(opts.moving) movingLegs.push({geo:part.build(),lower:lower.build(),pivot:[x,...a],knee:[x,...k],foot:[x,...ft]});
  }
  // Mane along the crest and a full tail.
  // Sweep the mane over the crest as a single continuous fall. Unequal
  // lengths at the ends keep the silhouette soft as the horse nods.
  const mane=new THREE.PlaneGeometry(1,1,lite?12:36,lite?3:6);
  const mp=mane.attributes.position;
  for(let i=0;i<mp.count;i++){
    const u=mp.getX(i)+.5, v=.5-mp.getY(i);
    const curl=Math.sin(44*u+3*v), length=.116+.012*curl+.008*Math.cos(33*u);
    const root=1.45+.36*u+.047*Math.sin(Math.PI*u);
    mp.setXYZ(i,.015-.192*v+.012*curl,root+.061*Math.sin(v*Math.PI*1.5)-length*v*v,
      .31+.53*u-.058*v*v+.017*curl*v);
  }
  mane.computeVertexNormals();
  hide.add(mane,null,'#312520');
  const other=mane.clone().scale(-1,1,1);
  const ix=other.index.array;
  for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
  hide.add(other,null,HAIR);
  // Individual curved locks soften the silhouette below the dense crest.
  if(!lite)for(const s of [-1,1])for(let i=0;i<25;i++){
    const t=(i+.5)/25, z=.31+.53*t, y=1.45+.36*t+.047*Math.sin(Math.PI*t);
    const drop=.198+.042*Math.cos(i*3.74+s)+.021*Math.sin(i*.6);
    const path=new THREE.CatmullRomCurve3([[.024,y,z],[.106,y-.012,z-.016],
      [.172,y-.135,z-.059],[.169+.023*Math.cos(i*5),y-drop,z-.102+.029*Math.sin(i*4)]]
      .map(([x,h,v])=>new THREE.Vector3(x*s,h,v)));
    hide.add(taper(THREE,path,5,4,u=>.013*(1-u**3)+.001),null,i%3?'#281e18':'#48332a');
  }
  for(let j=lite?0:-1;j<=(lite?0:1);j++){
    const x=.029*j;
    if(!lite){
      const lock=new THREE.CatmullRomCurve3([[x,1.32,-.72],[x,1.125,-.818],
        [1.3*x,.73,-.868],[1.6*x+.031,.359+.043*j,-.93-.026*j]].map(v=>new THREE.Vector3(...v)));
      hide.add(taper(THREE,lock,9,7,t=>.046+.009*Math.sin(4*t)-.033*t**3),null,HAIR);
    }
    if(!lite)continue;
    seg(hide,[x,1.32,-.72],[x,1.125,-.818],.044,.047,HAIR);
    seg(hide,[x,1.125,-.818],[1.3*x,.73,-.868],.047,.04,HAIR);
    seg(hide,[1.3*x,.73,-.868],[1.6*x,.359+.037*j,-.91],.04,.009,HAIR);
  }

  // Trapping cloth over the back, hanging to mid-barrel, with a saddle pad.
  const tr = kit.builder();
  const drape = new THREE.CylinderGeometry(1, 1, 1.0, lite?12:20, lite?2:10, true, Math.PI / 2, Math.PI);
  const dp=drape.attributes.position;
  for(let i=0;i<dp.count;i++){
    const x=dp.getX(i),y=dp.getY(i),z=dp.getZ(i);
    const fold=Math.sin(25*y+2*z)*x*x;
    dp.setXYZ(i,x*(1+.034*fold),y,z-.027*fold*Math.abs(z));
  }
  drape.computeVertexNormals();
  tr.add(drape, mat(0, 1.1, -0.04, Math.PI / 2, 0, 0, 0.31, 1, 0.34), '#ffffff');
  tr.add(sphere(0.2, 8, 5), mat(0, 1.44, -0.02, 0, 0, 0, 1.1, 0.3, 1.5), '#ffffff');
  // Fringe along both lower edges (twisted silk; Paes at the review, by
  // analogy). 0.12 m deep, matching the fringe texture.
  const fr = kit.builder();
  for (const s of [-1, 1]) fr.add(kit.strip(1.0, 0.12), mat(s * 0.312, 1.1, -0.04, 0, s * Math.PI / 2, 0));

  // Bridle, reins, breast strap and crupper ("their bridles all gilded"),
  // with a gilded plate on the forehead (plates: Paes at the review).
  const gold = kit.builder();
  // Tack follows the remeshed cheek, crossing the bridge above the nostrils.
  const leather='#69432e';
  for(const s of [-1,1]){
    const path=[[0,1.833,1.005],[.087*s,1.805,.998],[.123*s,1.724,.931],
      [.136*s,1.64,1.019],[.096*s,1.55,1.207],[.088*s,1.518,1.265],
      [.074*s,1.577,1.283],[0,1.60,1.296]];
    for(let j=1;j<path.length;j++){
      seg(hide,path[j-1],path[j],.014,.014,leather,6);
      // Offset the gilding to the outside of the leather strap.
      const outer=([x,y,z])=>[x+.009*s,y+.005,z+.007];
      if(!lite)seg(gold,outer(path[j-1]),outer(path[j]),.008,.008,'#f0c475',6);
      ball(gold,path[j],.016,'#e8c083');
    }
    const rein=new THREE.QuadraticBezierCurve3(new THREE.Vector3(s*.095,1.532,1.222),
      new THREE.Vector3(s*.356,1.092,.735),new THREE.Vector3(s*.31,1.35,.197));
    hide.add(new THREE.TubeGeometry(rein,lite?5:12,.009,5,false),null,leather);
    if(!lite){
      const lid=new THREE.CatmullRomCurve3([[.099,1.717,1.005],[.119,1.739,.989],
        [.123,1.741,.969],[.114,1.724,.949]].map(([x,y,z])=>new THREE.Vector3(x*s,y,z)));
      hide.add(taper(THREE,lid,6,5,t=>.001+.006*Math.sin(t*Math.PI)),null,'#8c685a');
    }
    gold.add(torus(.035,.008,5,14),mat(s*.094,1.513,1.237,0,Math.PI/2));
    seg(gold,[s*.273,1.14,.48],[s*.311,1.24,.12],.012,.012,'#ffffff');
    seg(gold,[s*.27,1.25,-.3],[s*.14,1.3,-.72],.01,.01,'#ffffff');
  }
  gold.add(torus(.314,.017,5,22),mat(0,1.207,.531,.42,0,0,.835,1,1));
  // Roses and flowers on the head, and a garland round the neck at night.
  const fl = kit.builder();
  const rose = () => sphere(lite?.035:.023,5,3);
  const spots = [[0, 1.86, 0.9], [0.06, 1.84, 0.95], [-0.06, 1.84, 0.95], [0, 1.82, 1.0]];
  if (opts.neckFlowers) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      spots.push([Math.sin(a) * 0.2, 1.32 + Math.cos(a) * 0.17, 0.6 + Math.cos(a) * 0.1]);
    }
  }
  spots.forEach(([x,y,z],i)=>{
    const n=lite?1:6;
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n;
      fl.add(rose(),mat(x+Math.cos(a)*(lite?0:.019),y+Math.sin(a)*.016,z,.35,a,a,1,.77,.56),i%3===1?'#da7783':'#fff0d9');
    }
  });
  const coat=hide.build();
  const {position:p,color:c}=coat.attributes;
  for(let i=0;i<p.count;i++){
    if(c.getX(i)<.96)continue;
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    const muzzle=THREE.MathUtils.smoothstep(z,1.16,1.36);
    const eye=Math.exp(-((y-1.73)**2+(z-.98)**2)*285);
    const sock=1-THREE.MathUtils.smoothstep(y,.11,.58+.21*x);
    const flank=Math.exp(-((y-1.23)**2*36+(z+.48)**2*21));
    const throat=Math.exp(-((y-1.36)**2*44+(z-.77)**2*62));
    const dapple=.5+.5*Math.sin(44*z+3*Math.sin(27*y))*Math.cos(37*y+1.4*Math.sin(z*24));
    const value=1-.55*muzzle-.36*eye-.53*sock+.21*flank*dapple-.17*throat
      -.24*(1-THREE.MathUtils.smoothstep(y,.79,1.14))*Math.exp(-z*z*7);
    c.setXYZ(i,value,value*(1+.12*muzzle),value*(1+.19*muzzle));
  }
  return { movingLegs, hide: coat, trappings: tr.build(), fringe: fr.build(), gold: gold.build(), flowers: fl.build() };
}

// An elephant, 2.7 m at the shoulder, facing +Z.
// Returns { hide, cloth, band, fringe, gold, face, tusks, backY }: a velvet
// caparison (cloth) with a gold-embroidered band along its lower edges, a
// fringe and bells below, and a painted face cloth on the forehead.
export function elephant(THREE, kit) {
  const { mat, box, cyl, sphere, torus } = kit;
  const GREY = '#6f6a64';
  const GREY_D = '#5f5a55';
  const hide = kit.builder();
  const seg = (b, A, B, ra, rb, color, n = 8) => b.add(kit.segment(A[0], A[1], A[2], B[0], B[1], B[2], ra, rb, n), null, color);
  const ball = (b, P, r, color, sx = 1, sy = 1, sz = 1, ws = 10, hs = 7) => b.add(sphere(r, ws, hs), mat(P[0], P[1], P[2], 0, 0, 0, sx, sy, sz), color);

  const body=sculpt(kit,'elephantBody');
  hide.add(body,null,'#928780','raw');
  const earsBegin=body.attributes.position.count;
  let earsEnd=earsBegin;
  for(const s of [-1,1]){
    const ear=new THREE.SphereGeometry(1,28,18);
    const p=ear.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      // Thin scalloped flap, thick rolled root and a folded lower lobe.
      const rim=Math.sin(12*y+4*s*x)+.42*Math.sin(19*y-3*s*x);
      const w=x*s;
      p.setXYZ(i,x*(.87+.29*y+.043*rim),y+.048*w*rim,
        z*(.131-.056*w)-.48*w*w+.14*rim*(.52+.42*w)+.103*y+.17*Math.sin(7*w+2*y)*(1-y*y));
    }
    ear.computeVertexNormals();
    hide.add(ear,mat(s*.69,2.183,1.475,.08,s*.63,-s*.29,.57,.623,.438),'#83736e');
    earsEnd+=ear.index.count;
  }
  for(const s of [-1,1]){
    ball(hide,[s*.448,2.304,1.926],.083,'#958478',1.06,.64,1.1);
    ball(hide,[s*.496,2.30,1.992],.027,DARK,.95,.65,1.11);
    ball(hide,[s*.512,2.307,2.01],.006,'#efdfbd');
    for(const side of [-1,1]){
      const lid=new THREE.CatmullRomCurve3([[.473,2.30,2.027],[.505,2.30+side*.022,1.998],
        [.529,2.295,1.964]].map(([x,y,z])=>new THREE.Vector3(s*x,y,z)));
      hide.add(taper(THREE,lid,9,6,t=>.004+.006*Math.sin(t*Math.PI)),null,side===1?'#53433b':'#a38776');
    }
    const brow=new THREE.CatmullRomCurve3([[.454,2.303,2.026],[.485,2.33,2.007],
      [.517,2.322,1.978],[.547,2.293,1.933]].map(([x,y,z])=>new THREE.Vector3(s*x,y,z)));
    hide.add(taper(THREE,brow,8,6,t=>.005+.011*Math.sin(t*Math.PI)),null,'#716058');
    for(const z of [.93,-.94]){
      hide.add(cyl(.234,.254,.145,14),mat(s*.483,.0725,z+s*.079),'#81756b');
      for(let j=-2;j<=2;j++){
        const a=j*.4;
        ball(hide,[s*.483+Math.sin(a)*.237,.076,z+s*.079+.264*Math.cos(a)],.043,'#b8a38d',1,1.11,.45,6,4);
      }
    }
  }
  // Transverse creases follow the taper and bend of the trunk.
  const trunk=t=>new THREE.Vector3(-.178*t*t,2.139-1.751*Math.sin(2.16*t),2.007+.418*Math.sin(4.32*t));
  for(let i=0;i<16;i++){
    const t=.18+.024*i+.004*Math.cos(i*3);
    const r=.271-.208*t;
    const crease=torus(r-.006,.006+.002*Math.sin(i*2.17),4,16);
    const axis=trunk(t+.01).sub(trunk(t-.01)).normalize();
    crease.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),axis));
    hide.add(crease,mat(...trunk(t).toArray()),GREY_D);
  }
  seg(hide, [0, 1.95, -1.6], [0, 1.0, -1.76], 0.06, 0.03, GREY, 6);
  ball(hide, [0, 0.9, -1.77], 0.06, DARK, 0.8, 1.6, 0.8, 6, 4);

  // Tusks: curving forward and up.
  const tusks = kit.builder();
  for (const s of [-1, 1]) {
    const path=new THREE.CatmullRomCurve3([[.245,1.817,2.01],[.29,1.569,2.264],[.31,1.416,2.55],[.303,1.456,2.814]].map(([x,y,z])=>new THREE.Vector3(x*s,y,z)));
    tusks.add(taper(THREE,path,16,10,t=>.079*(1-t**1.3)+.001),null,'#f2e1bc');
    const at=path.getPointAt(.24);
    const ring=torus(.073,.012,5,14);
    ring.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),path.getTangentAt(.24)));
    tusks.add(ring,mat(...at.toArray()),'#e6c36a');
  }

  // Caparison: a cloth over the back with a quilted pad on top.
  const cloth = kit.builder();
  const A = 0.93; // half-width at the lower edge
  const Y0 = 1.55; // height of the lower edge
  const LEN = 2.3;
  const ZC = -0.05;
  const drape = new THREE.CylinderGeometry(1,1,LEN,28,36,true,Math.PI/2,Math.PI);
  // A padded backing floats clear of the shoulders. The fall and the sewn
  // border share a catenary and the same attachment points on both sides.
  const fold=z=>.026*Math.sin(z*23)+.015*Math.cos(z*14);
  const sag=z=>.072*(z*z-.78)+.016*Math.sin(9*z);
  const dp=drape.attributes.position;
  for(let i=0;i<dp.count;i++){
    const x=dp.getX(i),y=dp.getY(i),z=dp.getZ(i);
    const ripple=fold(y+z*.091);
    dp.setXYZ(i,x*(1+Math.abs(x)*ripple),y,z*(1.044+ripple*.4)-sag(y)*x*x/1.21);
  }
  drape.computeVertexNormals();
  cloth.add(drape, mat(0, Y0, ZC, Math.PI / 2, 0, 0, A, 1, 1.21), '#ffffff');
  cloth.add(sphere(0.6, 10, 5), mat(0, 2.766, ZC, 0, 0, 0, 0.9, 0.16, 1.5), '#ffffff');
  // Band, fringe and bells along the lower edges, built in metres so the
  // band and fringe textures fit exactly.
  const band = kit.builder();
  const fringe = kit.builder();
  const gold = kit.builder();
  const bandH = 0.25;
  for (const s of [-1, 1]) {
    const edge=z=>s*(A*(1+fold(z))+.003);
    for(const [b,h,top] of [[band,bandH,Y0+.003],[fringe,.12,Y0-bandH+.01]]){
      const border=new THREE.PlaneGeometry(LEN,h,36,1);
      const p=border.attributes.position;
      for(let i=0;i<p.count;i++){
        const z=-s*p.getX(i);
        p.setXYZ(i,edge(z),top+p.getY(i)-h*.5+sag(z),ZC+z);
      }
      border.computeVertexNormals();
      b.add(border,null,'#ffffff',[LEN,h]);
    }
    // The edge motif returns over the two short ends of the textile.
    for(const end of [-1,1]){
      const binding=new THREE.PlaneGeometry(1,1,24,2);
      const p=binding.attributes.position;
      for(let i=0;i<p.count;i++){
        const t=(p.getX(i)+.5)*Math.PI*.5,z=end*(LEN*.5-.062+p.getY(i)*.12);
        const x=Math.cos(t),v=-Math.sin(t),ripple=fold(z+v*.091);
        p.setXYZ(i,s*x*(A*(1+x*ripple)+.006),Y0-v*(1.21*(1.044+ripple*.4)+.006)+sag(z)*x*x,ZC+z);
      }
      binding.computeVertexNormals();
      band.add(binding,null,'#ffffff',[1.8,.25]);
    }
    // Repeated gilt cords, above and below the border. Ornament is interpretive.
    for(const drop of [-.006,.245]){
      const cord=new THREE.CatmullRomCurve3(Array.from({length:37},(_,i)=>{
        const z=LEN*(i/36-.5);
        return new THREE.Vector3(edge(z)+s*.005,Y0+sag(z)-drop,ZC+z);
      }));
      gold.add(new THREE.TubeGeometry(cord,24,.008,3,false));
    }
    const nb = 9;
    for (let b = 0; b < nb; b++) {
      const bz = ZC - LEN / 2 + ((b + 0.5) / nb) * LEN;
      const bx=edge(bz-ZC)+s*.02,by=Y0-bandH+sag(bz-ZC);
      gold.add(kit.lathe([[.042,-.068],[.029,-.049],[.026,-.023],[.01,-.015],[.006,.012]],6),mat(bx,by,bz));
      ball(gold,[bx,by-.069,bz],.014,'#ead197',1,1,1,4,3);
    }
    // Girth ropes and a bell hanging from the neck rope.
    seg(gold, [s * 0.9, 1.5, 0.75], [s * 0.3, 0.86, 0.78], 0.02, 0.02, '#ffffff', 5);
    for (const z of [.93, -.94]) gold.add(torus(.265, .023, 5, 16), mat(s*.483, .42, z+s*.079, Math.PI / 2, 0, 0), '#ffffff'); // anklets with bells
  }
  gold.add(torus(0.62, 0.03, 5, 14), mat(0, 1.92, 1.12, 0.25, 0, 0, 1, 1.25, 1), '#ffffff'); // neck rope
  gold.add(sphere(0.12, 8, 6), mat(0, 1.1, 1.3, 0, 0, 0, 1, 1.2, 1), '#ffffff'); // great bell
  // Forehead: a painted face cloth (Paes at the review: "painted faces of
  // giants and other kinds of great beasts"), with a gilt rim.
  const face = kit.builder();
  const panel=new THREE.PlaneGeometry(.827,.885,12,16);
  const fp=panel.attributes.position;
  function curve(x,y){
    return [x*(.88+.25*y),2.47+y,2.269-.32*y-.62*x*x-.39*y*y];
  }
  for(let i=0;i<fp.count;i++)fp.setXYZ(i,...curve(fp.getX(i),fp.getY(i)));
  panel.computeVertexNormals();
  face.add(panel,null,'#ffffff','raw');
  for(const s of [-1,1])for(let j=0;j<16;j++){
    const y=-.4425+j*.885/16;
    seg(gold,curve(s*.413,y),curve(s*.413,y+.885/16),.016,.016,'#ffffff',6);
    const x=-.413+j*.826/16;
    seg(gold,curve(x,s*.4425),curve(x+.826/16,s*.4425),.016,.016,'#ffffff',6);
  }
  // Depigmentation on the thin ear margins and trunk, deeper shade
  // where the fabric meets the skin. Use animal-local coordinates.
  const hideGeo=hide.build();
  const {position:p,color:c}=hideGeo.attributes;
  for(let i=0;i<earsEnd;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    const ear=i>=earsBegin;
    const fleck=.5+.5*Math.sin(109*x+65*y)*Math.cos(93*y-131*z);
    const pink=ear?THREE.MathUtils.smoothstep(x,.77,1.02)*fleck:
      z>1.53&&x<.27&&y<1.96?.49*fleck:0;
    const socket=Math.exp(-((y-2.302)**2*162+(z-1.99)**2*97+(x-.49)**2*132));
    const fold=ear?.14*Math.cos(17*y+7*x)*Math.sin(x*6):0;
    const shade=1-.5*socket+fold-.36*Math.exp(-((y-1.21)**2)*16)*Math.max(0,1-Math.abs(z)*.75)
      -.26*(1-THREE.MathUtils.smoothstep(y,0,.42));
    c.setXYZ(i,c.getX(i)*shade*(1+.98*pink),c.getY(i)*shade*(1+.36*pink),c.getZ(i)*shade*(1+.23*pink));
  }
  return {
    earsBegin, earsEnd, hide: hideGeo, cloth: cloth.build(), band: band.build(), fringe: fringe.build(),
    gold: gold.build(), face: face.build(), tusks: tusks.build(), backY: 2.84,
  };
}

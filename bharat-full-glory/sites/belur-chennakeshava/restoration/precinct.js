// The street is an illustrative setting. The pavilion pairs and elephants
// are described by Narasimhachar, but their exact forms are unknown.
import { groundOffset, BELUR } from '../../../src/restoration/ground.js';
import { wares } from '../../../src/restoration/wares.js';
import { belurMats, newGroup } from './court.js';

// Cut each band of the road from the actual triangulated ground, rather than
// resampling the height field at a different spacing and burying the kerbs.
function roadBand(T, surface, lo, hi, lift) {
  const p = surface.attributes.position, vertices = [], uv = [];
  const clip = (polygon, axis, bound, sign) => {
    const out = [];
    let a = polygon.at(-1);
    for (const b of polygon) {
      const inside = (b[axis] - bound) * sign >= 0;
      if (inside !== ((a[axis] - bound) * sign >= 0)) {
        out.push(a.clone().lerp(b, (bound - a[axis]) / (b[axis] - a[axis])));
      }
      if (inside) out.push(b);
      a = b;
    }
    return out;
  };
  for (let i = 0; i < p.count; i += 3) {
    if (Math.max(p.getX(i), p.getX(i+1), p.getX(i+2)) < 76) continue;
    let poly = [0,1,2].map(j => new T.Vector3().fromBufferAttribute(p, i+j));
    poly = clip(clip(clip(poly, 'x', 76, 1), 'z', lo, 1), 'z', hi, -1);
    for (let n = 2; n < poly.length; n++) {
      for (const {x,y,z} of [poly[0],poly[n-1],poly[n]]) {
        vertices.push(x,y+lift,z);
        uv.push(x,-z);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function buildStreet(ctx) {
  const { THREE, kit, mats, shared, L } = ctx;
  const id = 'east-street', g = newGroup(THREE,id);
  const { box, mat, segment } = kit;
  const clay = kit.builder(), wood = kit.builder(), masonry = kit.builder(), lime = kit.builder();
  const road = kit.builder(), axis = L.gate.cz;
  // The local graded sheet ends at x=130. Its outer seam is level.
  function band(builder, a, b, y, color) {
    const lo = axis + Math.min(a,b), hi = axis + Math.max(a,b);
    builder.add(roadBand(THREE,shared.streetSurface,lo,hi,y),null,color,'raw');
    builder.add(new THREE.PlaneGeometry(25,hi-lo),mat(142.5,y,(lo+hi)/2,-Math.PI/2),color);
  }
  band(road,-3.7,3.7,.021,'#e7c697');
  for (const side of [-1,1]) {
    band(masonry,3.7*side,4*side,.025,'#665444');
    for (const offset of [3.7,4]) band(masonry,(offset-.065)*side,(offset+.065)*side,.085,'#cab391');
    band(road,4*side,5.7*side,.023,'#cda680');
  }
  g.add(kit.mesh(road.build(),mats.earth,id));
  // Place feet against the exact road triangles, including their camber.
  const ground=shared.streetSurface.attributes.position;
  const tri=new THREE.Triangle(), hit=new THREE.Vector3(), point=new THREE.Vector3();
  const pathY=(x,z)=>{
    point.set(x,0,z);
    for(let i=0;i<ground.count;i+=3){
      if(Math.max(ground.getX(i),ground.getX(i+1),ground.getX(i+2))<x)continue;
      tri.setFromAttributeAndIndices(ground,i,i+1,i+2);
      const {a,b,c}=tri, ya=a.y,yb=b.y,yc=c.y;
      a.y=b.y=c.y=0;
      if(!tri.getBarycoord(point,hit))continue;
      if(Math.min(hit.x,hit.y,hit.z)>=0)return ya*hit.x+yb*hit.y+yc*hit.z;
    }
    return groundOffset(BELUR,x,z);
  };
  const awnings=kit.builder(), hardware=kit.builder(), earthenware=kit.builder(), goods=kit.builder();
  shared.streetPeople=[];

  // Narrow frontages, shaded platforms and deeper service buildings. Leave
  // breaks between groups for lanes. Each foundation cuts into the hillside.
  function house(x,z,width,side,n,front) {
    const loft=front && (n===1 || n===8 || n===11);
    const recessed=front && (n===4 || n===7 || n===13);
    const run = front ? 4.15 : 3.2, rise = 1.18 + .21*(n%4);
    // Break the matching ridgelines across the road. Keep the tile module fixed.
    const h = 2.9 + (n%3)*.21 + .19*Math.sin(.81*x+side)+(loft?1.53:recessed?-.23:0);
    const base = .26 + Math.max(...[-1,1].flatMap(i => [-1,1].map(j =>
      groundOffset(BELUR,x+i*width/2,z+j*run))));
    const place = (b,w,y,d,u,v,q,tint) => b.add(box(w,y,d),mat(x+u,base+v,z+side*q),tint);
    const wall = ['#f0d6ab','#c88258','#e7ddc5','#b4c0ad','#dca267'][n%5];
    const kiln=Math.sin(x*.92+z*1.17);
    const tile = ['#b66746','#98503a','#ab5b39','#98513c'][n%4];
    place(masonry,width,2.6,run*2,0,-1.3,0,'#9d8b75');
    const face = (recessed?2.14:1.7)-run;
    if(front) {
      // A returned lime wall with shaded reveals, recessed doors and shutters.
      const back=run-.3;
      place(lime,width-.16,h+.14,back-face-.63,0,(h+.14)/2,(back+face+.63)/2,wall);
      if(loft){
        // A shaded upper gallery, with screens between bearing posts.
        const y=2.82;
        place(wood,width,.19,1.94,0,y,.91-run,'#c49164');
        place(wood,width+.17,.21,.17,0,y-.04,.05-run,'#9e6c49');
        place(wood,width-.55,.11,.1,0,y+.83,.35-run,'#d7a06d');
        for(let i=-2;i<=2;i++){
          const dx=i*(width-.72)/4;
          place(wood,.12,h-y,.13,dx,(h+y)/2,.35-run,'#dda06c');
          place(wood,.28,.18,.23,dx,h-.16,.35-run,'#e6b678');
          if(i<2){
            place(wood,(width-.72)/4-.13,h-y-.38,.072,dx+(width-.72)/8,(h+y)/2,face-.05,'#38241e');
            for(let j=1;j<=5;j++)place(wood,.051,.78,.069,dx+j*(width-.72)/24,y+.44,.35-run,'#d3985a');
          }
        }
      }
      const edge=width/2-.08,mid=width*.29;
      place(lime,2*edge,h+.14-2.36,.63,0,(h+.14+2.36)/2,face+.315,wall);
      for(const d of [-1,1]){
        const pier=(a,b,lo,hi)=>place(lime,b-a,hi-lo,.63,d*(a+b)/2,(hi+lo)/2,face+.315,wall);
        pier(.78,mid-.54,0,2.36);
        pier(mid+.54,edge,0,2.36);
        pier(mid-.54,mid+.54,0,.98);
        pier(mid-.54,mid+.54,2.08,2.36);
        for(const [v,dh,c] of [[.18,.36,'#99563d'],[.405,.034,'#f1d6ae'],[2.56,.082,'#b48055']])
          place(lime,edge-.78,dh,.026,d*(edge+.78)/2,v,face-.008,c);
        place(wood,.13,2.32,.53,d*.715,1.16,face+.222,'#ad7147');
        for(let k=0;k<4;k++)place(wood,.158,2.21,.09,d*(.083+k*.164),1.15,face+.41,k%3?'#94633e':'#b07e52');
        for(const v of [.29,1.02,1.92])place(wood,.637,.078,.066,.33*d,v,face+.336,'#603b2b');
        // Through-bolts and drop rings sit on the strap, clear of the timber.
        const metal='#715238';
        for(const v of [.29,1.02,1.92])for(const t of [.117,.544])
          hardware.add(kit.cyl(.017,.02,.022,7),mat(x+t*d,base+v,z+side*(face+.297),Math.PI/2),metal);
        hardware.add(kit.torus(.062,.011,6,15),mat(x+d*.131,base+.968,z+side*(face+.269)),metal);
        place(wood,.077,.088,.072,d*.131,1.02,face+.285,'#8e6847');
        for(const t of [-1,1]){
          place(wood,.076,1.14,.32,d*mid+t*.508,1.535,face+.11,'#906041');
          const theta=recessed?.055:.38+Math.abs(Math.sin(n+d+t))*.89;
          wood.add(box(.46,1.03,.046),mat(x+d*mid+t*(.52+.23*Math.cos(theta)),base+1.537,
            z+side*(face-.091-.23*Math.sin(theta)),0,side*t*theta),t===1?'#aa7448':'#966343');
        }
        place(wood,1.2,.094,.41,d*mid,2.112,face-.055,'#966343');
        place(wood,1.04,1.13,.044,d*mid,1.535,face+.59,'#382a22');
      }
      place(masonry,1.48,.072,.67,0,.036,face+.174,'#aca296');
      place(wood,1.59,.17,.62,0,2.29,face+.289,'#684229');
      for(let j=0;j<4;j++){
        const count=6+j%2;
        for(let i=0;i<count;i++)place(masonry,width/count-.014,.23,.12,
          ((i+.5)/count-.5)*width,-.12-j*.243,-run-.034,(n+i+j)%3?'#b7ab96':'#8b8379');
      }
    }else{
      place(lime,width-.16,h+.14,run*2-2,0,(h+.14)/2,.7,wall);
      place(wood,1.4,2.24,.11,0,1.12,face-.04,'#614633');
    }
    for (const s of [-1,1]) {
      place(wood,.11,2.35,.19,s*.77,1.175,face-.07,'#e1b17d');
      if(!front)place(wood,.94,1.04,.08,s*width*.29,1.52,face-.04,'#493828');
      place(wood,.15,h,.15,s*(width/2-.36),h/2,.35-run,'#dbb380');
      if (front) {
        for (let i=-2; i<=2; i++) place(wood,.043,1.01,.06,s*width*.29+i*.17,1.52,face-.1,'#d2a679');
        // Keep the last tread embedded even on the steep gateway ramp.
        if(s===1){
          const drop=base-pathY(x,z-side*(run+1));
          const count=Math.max(2,Math.min(6,Math.ceil(drop/.184)));
          for(let j=0;j<count;j++)
            place(masonry,1.66+.037*j,1.6,.312,0,-.8-drop*(j+1)/(count+1),-run-.154-.312*j,'#baa994');
        }
      }
    }
    if(front) {
      place(wood,1.96,.19,.24,0,2.31,face-.1,'#c8a976');
      for(const s of [-1,1]) {
        place(wood,1.17,.12,.27,s*width*.29,.97,face-.12,'#daae7a');
        const u=x+s*(width/2-.36), v=base+h, q=z+side*(.35-run);
        wood.add(segment(u,v-.72,q,u-s*.65,v-.08,q,.079,.079,4),null,'#bf8851');
        place(masonry,.34,.32,.34,u-x,.16,.35-run,'#b69c7c');
      }
    }
    place(wood,width,.2,.2,0,h,.35-run,'#b88453');
    if(front && n%3!==1 && x<125){
      // An open shop bay beside the door. The cloth hangs on a pair of
      // bamboo spars with a central belly and a short, rippling valance.
      const u=(n%2?1:-1)*1.27;
      const anchor=loft?2.72:h-.28;
      const reach=2.02, span=2.73, drop=anchor-2.04;
      const tint=['#b45236','#d9b165','#596a81','#b77b50'][n%4];
      const sheet=new THREE.PlaneGeometry(1,1,20,9);
      const pp=sheet.attributes.position;
      for(let j=0;j<=9;j++)for(let i=0;i<=20;i++){
        const a=i/20, t=Math.min(1,j/8);
        const belly=Math.sin(Math.PI*a), wave=Math.sin(a*10*Math.PI+.6*t);
        pp.setXYZ(j*21+i,x+u+side*(a-.5)*span,
          base+anchor-t*drop-.155*belly*Math.sin(t*2.82)+.029*wave-(j===9?.19+.03*wave:0),
          z-side*(run-.35+reach*t+(j===9?.04*wave:0)));
      }
      sheet.computeVertexNormals();
      awnings.add(sheet,null,tint,'raw');
      for(const e of [-1,1]){
        const xx=x+u+e*span/2, zz=z-side*(run-.35+reach);
        wood.add(segment(xx,base+anchor,z-side*(run-.35),xx,base+2.04,zz,.035,.032,6),null,'#edc998');
        wood.add(segment(xx,pathY(xx,zz),zz,xx,base+2.1,zz,.048,.032,7),null,'#e5be8a');
      }
      place(wood,span+.15,.062,.07,u,2.005,.35-run-reach,'#eaca91');
      const q=.35-run;
      for(const k of [-1,1])for(const j of [-1,1])
        place(wood,.09,.66,.09,u+k*.92,.33,q+j*.27,'#76482b');
      place(wood,2.14,.09,.73,u,.68,q,'#c28d62');
      const trade={0:'flowers',2:'textiles',3:'produce',5:'pottery',6:'produce',8:'textiles',9:'flowers'}[n];
      const rail=anchor-.26;
      for(const d of [-1,1]){
        place(wood,.058,.39,.061,u+d*1.29,rail+.165,q-.39,'#f5cd8f');
        place(wood,1.94,.103,.066,u,.47,q+d*.27,'#ad7045');
      }
      place(wood,2.74,.063,.064,u,rail,q-.39,'#deb783');
      const stall=wares(THREE,kit,wood,awnings,earthenware,x+u,base+.725,z+side*q,side);
      stall.display(trade,rail-.725);
      // Stack smaller nested bowls in the recess, and rolled lengths
      // of woven cloth tied at the ends in the alternate bays.
      const end=u<0?1:-1;
      const shelf=end*(width*.29);
      if(trade==='textiles' || trade==='flowers'){
        for(let j=0;j<4;j++)for(let k=0;k<3-j;k++){
          const z0=z+side*(face-.37-.232*(k+j*.5));
          const yy=base+.115+j*.207;
          const dye=['#9b4932','#d6ac7e','#415a6e','#c49047'][(n+k+j)%4];
          goods.add(segment(x+shelf-.56,yy,z0,x+shelf+.56,yy,z0,.119,.114,12),null,dye);
          for(const t of [-1,1]){
            const xx=x+shelf+t*.56;
            goods.add(kit.cyl(.111,.111,.009,12),mat(xx,yy,z0,0,0,1.57),dye);
            goods.add(kit.torus(.117,.008,4,12),mat(x+shelf+t*.398,yy,z0,0,Math.PI/2),'#eed79d');
          }
        }
      }else if(trade==='produce'){
        const stock=wares(THREE,kit,wood,awnings,earthenware,x+shelf,base,z+side*(face-.63),side);
        stock.basket(-.38,0,.35,'#878439',false);
        stock.basket(.38,0,.32,'#dfac58',false);
      }else{
        for(let j=0;j<3;j++)for(let k=0;k<3+(n+j)%3;k++){
          const bowl=kit.lathe([[.093,0],[.13,.038],[.191,.142],[.193,.168],[.17,.17],[.09,.042],[0,.038]],14);
          earthenware.add(bowl,mat(x+shelf+.408*(j-1),base+k*.066,z+side*(face-.38-.087*j)),
            k%2?'#ba6642':'#aa5734');
        }
      }
      const customerZ=z+side*(q-1.28);
      shared.streetPeople.push({x:x+u,y:base,z:z+side*(q+.80),side,
        customerY:pathY(x+u+.32,customerZ)+.023,customerZ});
    }
    if(recessed){
      // Timber yard. Long planks stored off the wet paving, woven mat
      // pulled halfway down on one side of the deeper working porch.
      const u=(n%2?1:-1)*width*.27;
      for(const d of [-1,1])place(wood,.13,.2,.84,u+d*.56,.1,.81-run,'#b58255');
      for(let k=0;k<6;k++)place(wood,1.78+.16*Math.sin(k),.073,.68,u+.07*Math.sin(3*k),
        .24+k*.087,.8-run,k%2?'#f2c283':'#d9af83');
      for(let k=0;k<13;k++)place(wood,1.87,.083,.034,u,h-.206-k*.089,.35-run,k%3?'#f7d4a2':'#ce9f75');
      for(const d of [-1,1])place(wood,.04,1.26,.075,u+d*.6,h-.68,.35-run,'#825530');
    }
    const r = run+.23+(recessed?.31:loft?.18:0);
    if(front){
      // A sloping rafter seat projects beyond the supporting plate.
      const angle=Math.atan2(rise,r), length=Math.hypot(r,rise);
      for(let i=0;i<=10;i++){
        const dx=(i/10-.5)*(width-.13);
        wood.add(box(.091,.147,length+.12),mat(x+dx,base+h+rise/2-.143,z-side*r/2,-side*angle),'#b78956');
        place(wood,.116,.132,.127,dx,h-.153,-r-.039,'#996240');
      }
      // The soffit shows spaced battens, the back of the tile bed,
      // keyed knees on both cheeks and squared pegs through the tenons.
      for(let i=0;i<9;i++){
        const a=(i+.5)/9;
        wood.add(box(width-.073,.042,length/9-.006),mat(x,base+h+rise*a-.044,
          z-side*r*(1-a),-side*angle),i%3?'#b87748':'#b6875a');
      }
      for(const d of [-1,1]){
        const xx=x+d*(width/2-.36),zz=z+side*(.35-run);
        for(const v of [.54,.22]){
          wood.add(segment(xx-.117,base+h-v,zz,xx+.117,base+h-v,zz,.022,.022,7),null,'#603c25');
        }
        wood.add(segment(xx,base+h-.84,zz,xx,base+h+.116,zz+side*.73,.072,.095,4),null,'#b98452');
        place(wood,.212,.123,.21,xx-x,h-.786,.35-run,'#95633d');
      }
      for(let i=0;i<6;i++)place(wood,width,.072,.067,0,h+i*rise/6-.11,-r+i*r/6,'#94603e');
      place(wood,width+.25,.16,.066,0,h-.082,-r,'#805435');
      for(const d of [-1,1]){
        const u=d*(width/2-.36);
        for(const [w,v,dh] of [[.272,.394,.112],[.228,.513,.123],[.29,h-.393,.087],[.38,h-.28,.119],[.63,h-.167,.101]])
          place(wood,w,dh,Math.min(w,.28),u,v,.35-run,'#b08055');
      }
    }
    const roofY = base+h+rise;
    const gable = new THREE.Shape();
    gable.moveTo(-run,h-.1);
    gable.lineTo(0,h+rise);
    gable.lineTo(run,h-.1);
    gable.closePath();
    lime.add(new THREE.ExtrudeGeometry(gable,{depth:width-.16,bevelEnabled:false}),
      mat(x-width/2+.08,base,z,0,Math.PI/2),wall);
    for (const s of [-1,1]) {
      const end = z+s*r;
      // Use true slope length and the first roll as the firing grid origin.
      // A negative V on the underside distinguishes it from the weather face.
      const slope=Math.hypot(r,rise), sheet=box(width+.21,.16,slope);
      const {position,uv,normal}=sheet.attributes;
      for(let i=0;i<uv.count;i++){
        const u=(position.getX(i)+width/2)/.28;
        const v=(slope/2+s*position.getZ(i))/.345;
        uv.setXY(i,u,normal.getY(i)>.9?v+2:-1);
      }
      clay.add(sheet,mat(x,roofY-rise/2,z+s*r/2,s*Math.atan2(rise,r)),tile,'raw');
      // Projecting rolled noses with hand-set lengths.
      if(front && s===-side) for(let i=0;i<Math.ceil(width/.28);i++){
        const u=.28*i-width/2;
        const len=.33+.036*Math.sin(i*4+n);
        const roll=segment(x+u,roofY-rise+.106+len*rise/r,end-s*len,x+u,roofY-rise+.067,end+s*.098,.062,.085,8);
        clay.add(roll,null,(i+n)%3?'#be6643':'#cc8255','raw');
      }
      if(front) for(let dx=-width/2;dx<=width/2;dx+=.28) {
        const roll=segment(x+dx,roofY+.083,z,x+dx,roofY-rise+.083,end,.043,.06,5);
        const cap=roll.attributes.uv;
        for(let k=0;k<cap.count;k++)
          cap.setXY(k,(dx+width/2)/.28+.5,2.05+cap.getY(k)*slope/.345);
        clay.add(roll,null,kiln>.22?'#bd7957':'#ad6747','raw');
      }
    }
    clay.add(segment(x-width/2-.1,roofY+.095,z,x+width/2+.1,roofY+.095,z,.135,.135,7),null,'#c68159','raw');
  }
  for(const side of [-1,1]) {
    let x = 85;
    for(let i=0;i<9;i++) {
      const n = i+(side===1?5:0), w = 5.5+(n%3)*.72;
      house(x+w/2,axis+side*(10.63+.32*(n%3)),w,side,n,true);
      if(i!==3 && i!==7 && !(side>0 && i===5)) house(x+w/2,axis+side*(21+.5*(n%4)),w,side,n+1,false);
      if(i%3!==1 && !(side<0 && i===2)) house(x+w/2+.56*Math.sin(n),axis+side*(32+1.85*Math.cos(n)),w-.55,side,n+3,false);
      x+=w+(i===2 || i===(side===1?6:5) ? 4.2 : .58);
    }
  }
  delete shared.streetSurface;
  g.add(kit.mesh(hardware.build(),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.51}),id));
  g.add(kit.mesh(earthenware.build(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68}),id));
  if(goods.size)g.add(kit.mesh(goods.build(),mats.cotton,id));
  const cloth=mats.cotton.clone();
  cloth.side=THREE.DoubleSide;
  g.add(kit.mesh(awnings.build(),cloth,id));
  // Fired clay has no ashlar joints. The existing roll and ridge meshes
  // share this material. Only the crest keeps its original 0..1 UVs.
  const fired=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
  fired.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vKiln;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vKiln=uv;');
    shader.fragmentShader='varying vec2 vKiln;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      #include <map_fragment>
      float run=floor(vKiln.x);
      float row=vKiln.y+.045*sin(1.72*run);
      float footprint=max(fwidth(row),fwidth(vKiln.x));
      float kilnMask=step(1.5,vKiln.y)*(1.-smoothstep(.24,1.2,footprint));
      float batch=fract(52.982*fract(.06711*run+.005837*floor(row)))-.5;
      float lip=1.-smoothstep(0.,.19+min(footprint,.14),fract(row));
      float nose=smoothstep(.79,.96,fract(row));
      float ridge=abs(fract(vKiln.x)-.5);
      diffuseColor.rgb*=1.+kilnMask*(batch*vec3(.28,.42,.46)+.31*ridge-.092-.59*lip+.14*nose);
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor+=kilnMask*(.095*batch-.14*ridge+.045*lip);
      `);
  };
  for(const [b,m] of [[lime,belurMats(ctx).stucco],[clay,fired],[masonry,mats.stone],[wood,mats.timber]]) {
    g.add(kit.mesh(b.build(),m,id));
  }
  return g;
}

// Keep the treads and platform separate from overhead details for Walk.
export function buildArcadeFloor({THREE,kit,mats}) {
  const id='arcade-floor', g=newGroup(THREE,id), b=kit.builder();
  b.add(kit.box(17.6,.6,9.1),kit.mat(31.1,.3,19.35),'#bdb7ac');
  for(let i=0;i<3;i++) {
    const h=.15*(i+1);
    b.add(kit.box(.37,h,2.35),kit.mat(40.825-.37*i,h/2,17.48),'#d1bfac');
  }
  g.add(kit.mesh(b.build(),mats.paving,id));
  return g;
}

export function buildArcade(ctx) {
  const {THREE,kit}=ctx;
  const id='hall-ceiling', g=newGroup(THREE,id), b=kit.builder();
  const {mat,box}=kit;
  const beam='#d7caba', shadow='#aca698';
  for(let i=0;i<=4;i++) {
    const x=23.1+4*i;
    b.add(box(.39,.34,8.6),mat(x,3.81,19.35),beam);
    for(let j=0;j<3;j++) {
      const z=15.6+j*3.75;
      // Squared abacus and short diagonal brackets between post and architrave.
      b.add(box(.83,.12,.82),mat(x,3.46,z),beam);
      for(const side of [-1,1]) {
        if(i+side>=0 && i+side<=4)
          b.add(kit.segment(x+side*.18,3.09,z,x+side*.98,3.77,z,.15,.11,4),null,shadow);
        if(j+side>=0 && j+side<=2)
          b.add(kit.segment(x,3.09,z+side*.18,x,3.77,z+side*.98,.15,.11,4),null,shadow);
      }
      b.add(box(1.04,.22,.88),mat(x,3.61,z),shadow);
      b.add(box(1.42,.12,1.08),mat(x,3.74,z),beam);
      if(i<4) b.add(box(3.61,.29,.39),mat(x+2,3.835,z),beam);
    }
  }
  // Concentric recesses and downward-facing lotus bosses in the eight bays.
  for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
    const x=25.1+4*i,z=17.475+3.75*j;
    for(let n=0;n<3;n++) {
      b.add(kit.cyl(1.55-.23*n,1.48-.23*n,.084,16),mat(x,3.938-.084*n,z),n===1?shadow:beam);
    }
    for(let p=0;p<12;p++) {
      const a=p*Math.PI/6;
      b.add(kit.sphere(1,8,4),mat(x+.62*Math.sin(a),3.72,z+.62*Math.cos(a),0,a,0,.146,.147,.405),beam);
    }
    b.add(kit.lathe([[.02,0],[.19,.09],[.23,.22],[.33,.26],[.33,.31]],12),mat(x,3.43,z),shadow);
  }
  g.add(kit.mesh(b.build(),belurMats(ctx).soap,id));
  return g;
}

export function buildPond(ctx) {
  const {THREE,kit,mats}=ctx;
  const id='pond-shelters', g=newGroup(THREE,id), b=kit.builder();
  const {box,mat}=kit, stone='#c4bdac', dark='#88847c';
  // An interpreted western entrance and paired shelters beyond the step rings.
  for(const side of [-1,1]) {
    const z=-27.3+side*9.58;
    b.add(box(5.6,.34,4.2),mat(62,.17,z),stone);
    for(const i of [-2,0,2]) for(const k of [-1.45,1.45]) {
      b.add(kit.lathe([[.32,0],[.32,.3],[.19,.43],[.16,2.12],[.29,2.28],[.29,2.5]],8),
        mat(62+i,.34,z+k),dark);
    }
    b.add(box(5.88,.13,4.45),mat(62,.15,z),dark);
    b.add(box(2.14,.17,.36),mat(62,.085,z-side*2.28),stone);
    for(const k of [-1.45,1.45]) {
      b.add(box(5.18,.16,.34),mat(62,2.765,z+k),dark);
      for(const i of [-2,0,2]) b.add(box(.76,.15,.67),mat(62+i,2.62,z+k),stone);
    }
    b.add(box(5.8,.26,4.4),mat(62,2.97,z),stone);
    b.add(box(5.35,.24,4),mat(62,3.22,z),dark);
    b.add(box(5.58,.13,4.16),mat(62,3.405,z),stone);
    const ez=-27.3+side*2.05;
    b.add(box(2.45,.28,1.1),mat(53,.14,ez),stone);
    const round=(x,y,w,h,d)=>b.add(kit.sphere(1,12,8),mat(x,y,ez,0,0,0,w,h,d),dark);
    round(53.18,1.04,.75,.51,.45);
    round(52.56,1.15,.41,.46,.39);
    for(const cheek of [-1,1]) {
      const ball=(x,y,q,rx,ry,rz,color)=>b.add(kit.sphere(1,7,4),
        mat(x,y,ez+cheek*q,0,0,-.23,rx,ry,rz),color);
      ball(52.77,1.17,.371,.23,.315,.103,dark);
      ball(52.35,1.25,.319,.044,.034,.034,'#4a463c');
      ball(52.5,1.505,.14,.204,.125,.176,dark);
      b.add(kit.segment(52.37,1.03,ez+cheek*.21,52.04,.91,ez+cheek*.28,
        .072,.017,7),null,stone);
    }
    for(const u of [-1,1]) for(const v of [-1,1]) {
      b.add(kit.cyl(.175,.14,.62,8),mat(53.18+u*.44,.59,ez+v*.24),dark);
    }
    const trunk=[[52.38,1.22,.196],[52.22,.93,.145],[52.19,.61,.109],
      [52.07,.446,.086],[51.94,.49,.069],[51.91,.58,.055]];
    for(let i=1;i<trunk.length;i++) {
      const [x,y,r]=trunk[i-1], [u,v,t]=trunk[i];
      b.add(kit.segment(x,y,ez,u,v,ez,r,t,8),null,dark);
      round(u,v,t,t,t);
    }
  }
  // A stone-lined, open runnel against the western approach. Its route is
  // illustrative and deliberately stops short of the historical waterline.
  for(const s of [-1,1]) for(let i=0;i<10;i++) {
    b.add(box(.984,.12,.15),mat(45+i,.06,-30.42+s*.23),i%3?stone:'#ada599');
  }
  // Removable cover stones over the channel at the crossing.
  for(let i=0;i<3;i++) b.add(box(.45,.073,.69),mat(47+i*.47,.1565,-30.42),stone);
  b.add(box(10,.02,.31),mat(49.5,.01,-30.42),dark);
  for(let i=0;i<5;i++) b.add(box(1.94,.04,2.64),mat(45.68+i*1.965,.02,-27.3),i%2?stone:'#afa491');
  g.add(kit.mesh(b.build(),mats.stone,id));
  return g;
}

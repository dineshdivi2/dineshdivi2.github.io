// ASI Hampi Circle, Royal Enclosure, structures 2 and 14–16.
// Model coordinates follow the plan's topology, not registered survey points.
import {tankWater} from '../../../src/restoration/engine.js';
import { wares } from '../../../src/restoration/wares.js';
import { person } from '../../../src/restoration/figures.js';
import { newGroup } from './architecture.js';

export function buildRoyalCentre(ctx){
  const {THREE,kit,mats,L}=ctx;
  const id='royal-centre', group=newGroup(THREE,id);
  const datum=L.groundY-.02;
  const stone=kit.builder(),dark=kit.builder(),wood=kit.builder(),lime=kit.builder();
  const granite='#d7bf9d',schist='#aac3bc';
  function block(b,x,y,z,w,h,d,col=granite){
    b.add(kit.box(w,h,d),kit.mat(x,datum+y+h/2,z),col);
  }
  // The riser and coping arrises shed a narrow bevel. Separate, slightly
  // unequal blocks make the bond visible even at oblique viewing angles.
  function dressed(b,x,y,z,w,h,d,col,wear){
    const e=Math.min(.017*wear,.14*h,.09*w,.09*d);
    const verts=[],uv=[];
    function face(a,b,c,d,u,v){
      verts.push(...a,...b,...c,...a,...c,...d);
      uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
    }
    const ring=(a,b,t)=>[[-a,t,-b],[-a,t,b],[a,t,b],[a,t,-b]];
    const bottom=ring(w/2,d/2,0),shoulder=ring(w/2,d/2,h-e),top=ring(w/2-e,d/2-e,h);
    face(...top,d,w);
    for(let i=0;i<4;i++){
      const j=(i+1)%4, len=i%2?w:d;
      face(bottom[i],bottom[j],shoulder[j],shoulder[i],len,h-e);
      face(shoulder[i],shoulder[j],top[j],top[i],len,1.414*e);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    b.add(geo,kit.mat(x,datum+y,z),col,'raw');
  }
  // Coordinates relative to each edge. Stop the short returns at the
  // long sides. Course end faces meet without overlapping their tops.
  function edge(b,cx,w,d,k,offset,y,along,len,h,depth,col){
    const side=k%2,sign=k<2?-1:1;
    const cross=sign*((side?w:d)/2-offset-depth/2);
    const courses=h>1?4:1;
    const units=Math.max(1,Math.round(len/(depth>1?1.58:1.32)));
    for(let j=0;j<courses;j++){
      const split=(j+k+Math.round(100*y))&1;
      const pitch=len/units;
      let a=0;
      for(let i=0;i<units+(split&&units>1?1:0);i++){
        const phase=35*y+7*k+i*1.76+j*3.27+along;
        const last=i===units-1+(split&&units>1?1:0);
        const end=last?len:pitch*(i+1-.5*split+.093*Math.sin(phase));
        const mid=along+(a+end-len)/2;
        const length=end-a-.004;
        const tint=new THREE.Color(col).multiplyScalar((.92+.13*Math.cos(phase))*
          (y+h< (cx===-76?-4.6:-1.48)?.74:1));
        dressed(b,cx+(side?cross:mid),y+j*h/courses,82+(side?mid:cross),
          side?depth:length,h/courses,side?length:depth,tint,.75+.25*Math.cos(phase));
        a=end;
      }
    }
  }
  for(let k=0;k<4;k++){
    for(const [cx,w] of [[-76,22],[-15,67]]){
      edge(stone,cx,w,22,k,-.61,0,0,k%2?22:w+1.22,.13,.61,granite);
    }
    for(let tier=0;tier<5;tier++){
      const span=22-4*tier,n=9-2*tier, bottom=-1.4*(tier+1);
      edge(dark,-76,span,span,k,0,bottom,0,k%2?span-1.2:span,1.4,.6,schist);
      // Set a narrowing stack on each landing, leaving a flat lip
      // between the last tread and the following drop.
      edge(dark,-76,span,span,k,.6,bottom,0,k%2?span-4:span-1.2,.21,1.4,'#859d97');
      const pitch=(span-4)/n;
      for(let i=0;i<n;i++)for(let j=0;j<6;j++){
        const width=pitch*(.97-.134*j);
        edge(dark,-76,span,span,k,.6,bottom+.21+j*.17,(i-(n-1)/2)*pitch,
          width,.17,1.34-.21*j,(i+tier+k)%3===0?'#a1b8b5':schist);
      }
    }
    for(let i=0;i<10;i++){
      const off=i*.42;
      edge(stone,-15,67,22,k,off,-.32*(i+1),0,(k%2?21.16:67)-2*off,.32,.42,granite);
    }
    const x=-15+(k%2?(k===1?-1:1)*29:0),z=82+(k%2?0:(k===0?-1:1)*7);
    block(stone,x,-3.2,z,4.6,3.25,4.6);
    for(const dx of [-1.65,1.65])for(const dz of [-1.65,1.65]){
      block(stone,x+dx,.05,z+dz,.52,3.1,.52);
      block(stone,x+dx,3.15,z+dz,.84,.23,.84);
    }
  }
  block(dark,-76,-7.21,82,2,.21,2,schist);
  // The waterline crosses the fourth landing 5 cm above its lip, and
  // the sixth riser in the Great Tank. Meet the vertical stone faces
  // behind the submerged steps so no strip of sky shows at the edge.
  const square=22-3*4-2*.6, inset=5*.42;
  // Water level and hue are illustrative. Opaque water hides the bottom.
  const waves=mats.library.get('ripples');
  const water=new THREE.MeshStandardMaterial({map:waves.map,normalMap:waves.normalMap,
    roughnessMap:waves.ormMap,color:0x49796e,roughness:.82,metalness:.08});
  for(const [cx,w,d,y] of [[-76,square,square,-5.34],[-15,67-2*inset,22-2*inset,-1.82]]){
    const plane=new THREE.PlaneGeometry(w,d);
    const uv=plane.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/6,uv.getY(i)*d/6);
    plane.rotateX(-Math.PI/2);
    plane.translate(cx,datum+y,82);
    group.add(kit.mesh(plane,tankWater(ctx,plane,0x38665d),id));
  }
  // Raised U-channel and branch above the north rim.
  function channel(x,z,n,vertical){
    for(let i=0;i<n;i++){
      const px=x+(vertical?0:i*3),pz=z+(vertical?i*3:0);
      // Independent foot, bearing pier and projecting saddle below the conduit.
      for(const [lo,h,w] of [[0,.18,.92],[.18,.11,.76],[.29,1.26,.6],[1.55,.17,.75],[1.72,.22,1.06]])
        dressed(stone,px,lo,pz,w,h,w,granite,1);
      // Return a single ashlar at the bend. The trough is 56 cm clear
      // all the way to the lip and the water stops against the end cap.
      if(!vertical && !i){
        block(stone,px+.52,1.94,pz,1.96,.22,.92);
        block(stone,px+.52,2.16,pz-.37,1.96,.32,.18);
        block(stone,px-.37,2.16,pz+.09,.18,.32,.74);
        block(stone,px+.89,2.16,pz+.37,1.22,.32,.18);
        continue;
      }
      block(stone,px,1.94,pz,vertical?.92:3,.22,vertical?3:.92);
      for(const s of [-.37,.37]){
        block(stone,px+(vertical?s:0),2.16,pz+(vertical?0:s),vertical?.18:3,.32,vertical?3:.18);
      }
    }
  }
  channel(-76,62,36,false);
  channel(-76,63.96,3,true);
  block(stone,30.41,2.16,62,.18,.32,.56);
  // ASI 16, chamber between the tanks with a two-metre schist dais.
  block(stone,-56.75,0,82,13,.72,13);
  block(dark,-56.75,.72,82,2,.37,2,schist);
  for(const s of [-1,1]){
    block(lime,-56.75+s*3,.72,82,.42,2.4,6,'#cf926d');
    block(lime,-56.75+s*1.9,.72,78.8,2.6,2.4,.4,'#cf926d');
    for(let i=-2;i<=2;i++){
      block(stone,-56.75+s*5,.72,82+2.5*i,.54,2.92,.54);
      if(!i && s<0){
        // Frame the entry instead of putting a post on the door axis.
        for(const dx of [-1.25,1.25])block(stone,-56.75+dx,.72,77,.54,2.92,.54);
      }else if(Math.abs(i)<2)block(stone,-56.75+i*2.5,.72,82+s*5,.54,2.92,.54);
    }
  }
  const overhead=kit.builder();
  block(overhead,-56.75,2.81,78.8,1.2,.31,.44,'#956037');
  block(lime,-56.75,.72,85.2,6.42,2.4,.4,'#cf926d');
  // Keep the northern approach legible. The upper timber frame is a
  // hypothesis, with a single open floor above the granite base.
  for(let i=0;i<3;i++)block(stone,-128,i*.84,-4,40-i*.62,.84,40-i*.62);
  // Flush aisle stones share their edges with the upper plinth.
  for(const s of [-1,1]){
    block(stone,-128+s*10.285,2.52,-4,17.57,.84,38.14);
    block(dark,-128+s*1.405,2.52,-4,.19,.84,38.14,schist);
    for(let i=0;i<10;i++)
      block(stone,-128+s*3.22,0,-31.22+.76*i,.44,.336*(i+1)+.16,.76,'#b39576');
  }
  for(let j=0;j<20;j++)
    block(stone,-128,2.52,-23.07+1.907*(j+.5),2.62,.84,1.907,j%3?'#e3c79f':'#dbbc93');
  for(let j=0;j<20;j++)block(stone,-128,0,-31.41+j*.38,6,.168*(j+1),.38);
  block(stone,-128,2.52,-23.535,6,.84,.93);
  for(let i=0;i<10;i++){
    const x=-146+4*i;
    for(let j=0;j<10;j++){
      const z=-22+4*j;
      block(stone,x,3.36,z,.94,.52,.94);
      // Square tenon blocks frame a stopped chamfer on the shaft.
      block(wood,x,4.26,z,.49,.4,.49,'#c49469');
      const shaft=kit.lathe([[.32,0],[.269,.17],[.247,2.42],[.318,2.64]],8).toNonIndexed();
      shaft.computeVertexNormals();
      wood.add(shaft,kit.mat(x,datum+4.71,z,0,Math.PI/8),'#dbaf83');
      block(wood,x,7.4,z,.49,.32,.49,'#ca996f');
      for(const t of [4.66,7.35])block(wood,x,t,z,.56,.05,.56,'#a8764e');
      // Stepped shoes and collars break the long dark silhouette of each post.
      for (const [height,w,depth] of [[7.72,.58,.15],[7.87,.68,.20]]) {
        block(wood,x,height,z,w,depth,w,'#f6c178');
      }
      block(wood,x,8.48,z,1.46,.38,.71,'#b58862');
    }
    block(wood,x,8.86,-4,.65,.48,39);
    block(wood,-128,9.34,-22+4*i,39,.48,.65);
  }
  // Exposed rafter tails and the recessed drip below the lime fascia.
  for(const side of [-1,1]){
    for(let i=0;i<39;i++){
      const a=i-19;
      block(wood,-128+side*19.76,9.52,-4+a,1.10,.30,.155,'#b98455');
      block(wood,-128+a,9.52,-4+side*19.76,.155,.30,1.10,'#b98455');
    }
    block(wood,-128+side*20.07,9.82,-4,.14,.16,40.28,'#9a613d');
    block(wood,-128,9.82,-4+side*20.07,40,.16,.14,'#9a613d');
  }
  block(lime,-128,9.82,-4,40,.54,40,'#ead3af');
  block(lime,-128,10.36,-4,37,.31,37,'#e1c49b');
  // Designed circulation study. The western gate of the hypothetical
  // festival court opens onto a cross street. Keep the approach to the
  // stair and the apron beside the tanks clear of walls and posts.
  const paving=kit.builder(), drift=kit.builder();
  function path(x0,x1,z0,z1){
    block(paving,(x0+x1)/2,-.09,(z0+z1)/2,x1-x0,.15,z1-z0,'#ead4b4');
  }
  path(-97,-91,-38,99);
  path(-91,-57,-3.5,2.5);
  path(-131,-97,-38,-32);
  path(-131,-125,-32,-31.6);
  path(-91,-73,66,69.5);
  // Feed the west and south landings from the street without stepping
  // through the last channel pier on the northern approach.
  path(-91,-87.61,80.6,83.4);
  path(-77.4,-74.6,93.61,95);
  path(-16.4,-13.6,93.61,95);
  path(-91,22,95,99);
  path(20,24,66,95);
  path(-73,20,66,69.5);
  path(-58,-55.5,69.5,74.51);
  for(let i=0;i<3;i++)block(stone,-56.75,0,74.675+.33*i,2.5,.24*(i+1),.33);
  // Runoff gutters separate from the elevated supply. Low curbs and
  // spaced covers mark the cross street edges from above.
  for(const x of [-97.4,-90.6]){
    const runs=x<-94?[[3,46],[50.5,71],[75.5,94]]:[[3,6],[10.5,65]];
    for(const [z0,z1] of [[-31,-4],...runs]){
      const mid=(z0+z1)/2,d=z1-z0;
      block(dark,x,-.01,mid,.48,.03,d,'#605956');
      for(const dx of [-.31,.31])block(stone,x+dx,-.055,mid,.14,.195,d,'#b79d7e');
      for(let z=z0+.5;z<z1-.27;z+=4)block(stone,x,.14,z,.81,.06,.53,'#e5cb9d');
    }
  }
  // Hypothetical shade for people waiting outside the restricted court.
  // The cross street and the procession axis stay free of all uprights.
  const shades=kit.builder(), pots=kit.builder(), shadeFeet=[];
  for(const [x,d,width,cloth] of [[-85.7,-1,6.8,'#a33722'],[-83.4,1,6.1,'#dbac65']]){
    const front=-.5+d*3.45;
    const depth=3.12;
    const at=(u,y,v)=>kit.mat(x+u,datum+y,front+d*v);
    for(const u of [-width/2,0,width/2]){
      for(const v of [0,depth]){
        const h=v?3.28:2.58;
        shadeFeet.push(at(u,0,v));
        block(stone,x+u,-.08,front+d*v,.42,.27,.42,'#baa185');
        wood.add(kit.cyl(.054,.073,h-.1,8),at(u,.14+h/2,v),'#dfaf76');
        for(const y of [.32,h-.22,h+.026]){
          wood.add(kit.cyl(.084,.084,.077,8),at(u,y,v),'#ffe1a2');
        }
      }
      wood.add(kit.segment(x+u,datum+2.58,front,x+u,datum+3.28,front+d*depth,.046,.052,7),null);
    }
    for(const v of [0,depth]){
      block(wood,x,v?3.3:2.6,front+d*v,width+.48,.082,.082);
    }
    // Cut broad dyed panels between the rails, gathering into shallow
    // valleys. A weighted hem hangs below the low street-side rail.
    for(let i=0;i<2;i++){
      const start=(i-1)*width/2;
      for(const [a,b,tint] of [[0,.056,'#f2d6a2'],[.056,.944,cloth],[.944,1,'#f2d6a2']]){
        const panel=new THREE.PlaneGeometry(1,1,b-a>.2?16:2,12);
        const {position,uv}=panel.attributes;
        for(let j=0;j<position.count;j++){
          const t=a+uv.getX(j)*(b-a), v=uv.getY(j)*12;
          const run=Math.max(0,(v-2)/10);
          const fold=Math.sin(Math.PI*t);
          const sag=fold*(.225*4*run*(1-run)+.035*Math.sin(37*t));
          position.setXYZ(j,start+t*width/2,
            2.69+.7*run-sag-(v<2?(2-v)*(.148+.093*fold):0),
            d*(depth*run-(v<2?.112+.040*Math.sin(Math.PI*12*t):.065)));
        }
        panel.computeVertexNormals();
        shades.add(panel,at(0,0,0),tint);
      }
    }
    // Stores at the back of the shade, behind the waiting figures.
    // Lash the upper spar onto the two uprights. Stock stays under cover.
    const rack=x-d*width*.25;
    const stock=wares(THREE,kit,wood,shades,pots,rack,datum+.55,front+d*2.69,d);
    for(const j of [-1,1]){
      block(wood,rack+j*.91,0,front+d*2.69,.12,.51,.72,'#c18d55');
      block(wood,rack+j*.91,0,front+d*2.96,.098,2.63,.098,'#e9bd74');
    }
    block(wood,rack,2.54,front+d*2.96,2.26,.073,.101,'#ffdfac');
    block(wood,rack,.475,front+d*2.69,2.31,.075,.83,'#d59867');
    if(d<0){
      for(let j=-1;j<=1;j++){
        stock.stack(j*.69,0,j+1);
        stock.drape(j*.69,.27,2.03,1.24+.12*j,.63,j+2);
      }
    }else{
      stock.display('produce',2);
      for(let i=0;i<3;i++)stock.garland(-1.08+.72*i,-.36+.72*i,2.03,.55+.24*(i%2),.27,i%2);
    }
    const frontRack=wares(THREE,kit,wood,shades,pots,x,datum,front,d);
    for(const k of [-1,1]){
      frontRack.garland(k*.07,k*(width/2-.07),2.59,.51+.093*d*k,0,d>0?1:0);
    }
    const bench=x+d*1.78;
    block(stone,bench,-.04,front+d*1.5,2.1,.44,.86,'#a28b76');
    block(stone,bench,.4,front+d*1.5,2.27,.075,1,'#ddba95');
    for(let j=0;j<5;j++){
      const scale=[.94,.69,.52,1.1,.85][j];
      const u=d*(j<3?1.13+j*.56:1.49+(j-3)*.75);
      const vessel=kit.lathe([[.119,0],[.223,.109],[.278,.247],[.274,.34],[.22,.43],
        [.119,.491],[.107,.538],[.147,.57],[.142,.593],[.112,.593],[.087,.524],[.163,.39],[.001,.33]],14);
      const baseHeight=j<3?.475:0, offset=j<3?1.51:.54;
      shadeFeet.push(at(u,baseHeight,offset));
      pots.add(vessel,kit.mat(x+u,datum+baseHeight,front+d*offset,
        0,0,0,scale),['#bd6e4b','#8e5033','#dc975e'][j%3]);
    }
  }
  kit.contact(group,shadeFeet,.92,.86);
  for(const [b,m] of [[shades,mats.cotton],[pots,mats.paint]]){
    const mesh=kit.mesh(b.build(),m,id);
    mesh.userData.overhead=true;
    group.add(mesh);
  }
  // Interrupted precinct walls. The west row returns south past the
  // tanks and the north entrance remains aligned with the hall stair.
  function wall(x,z,length,alongZ=false){
    const row=(y,h,w,col)=>block(stone,x,y,z,alongZ?w:length,h,alongZ?length:w,col);
    row(-.15,.65,1.5,'#99826a');
    row(.5,1.55,1.15,'#bea586');
    row(2.05,.21,1.34,'#debb8e');
    const n=Math.ceil(length/10);
    for(let i=0;i<n;i++){
      const u=(i+.5)*length/n-length/2;
      block(stone,x+(alongZ?0:u),-.04,z+(alongZ?u:0),1.68,2.52,1.68,'#ac9177');
    }
  }
  wall(-157,28,134,true);
  wall(-144,-43,24);
  wall(-90,-43,68);
  wall(-122,102,66);
  wall(-24,102,114);
  wall(-138,35,32);
  wall(-108,35,18);
  // Open-fronted court buildings. Designed bays, continuous seat against
  // a plastered rear wall, projecting eaves and a shaded paved platform.
  function portico(cx,cz,n){
    const w=n*3.5;
    block(stone,cx,-.06,cz,w+1,.44,7);
    block(paving,cx,.38,cz,w+.98,.065,6.98,'#eed6ba');
    block(lime,cx,.445,cz+2.9,w+.42,3.46,.42,'#e1b38c');
    block(stone,cx,.445,cz+2.34,w,.395,.7,'#ae9176');
    for(let i=0;i<=n;i++){
      const x=cx-w/2+i*3.5;
      block(stone,x,.445,cz-2.4,.73,.41,.73);
      // An octagonal transition stops short of the square bearing faces.
      for(const [lo,h,w] of [[.855,.12,.59],[.975,.39,.43],[1.365,.09,.49],
        [2.98,.16,.43],[3.14,.08,.52],[3.22,.175,.58]])
        dressed(stone,x,lo,cz-2.4,w,h,w,'#bfaa8e',.82);
      const post=kit.lathe([[.227,0],[.204,.12],[.189,1.32],[.215,1.435],
        [.23,1.462],[.221,1.525]],8).toNonIndexed();
      post.computeVertexNormals();
      stone.add(post,kit.mat(x,datum+1.455,cz-2.4,0,Math.PI/8),'#c4af89');
      block(stone,x,3.395,cz-2.4,.67,.22,.67);
      block(wood,x,3.615,cz-2.4,1.46,.29,.57,'#d6a377');
      block(wood,x,4.18,cz,.21,.24,8.26,'#bc8a5f');
    }
    // Closely spaced purlins beneath the plaster bed and a deeper
    // fascia under the exposed lip of the gallery.
    for(let j=0;j<n;j++){
      const x=cx-w/2+j*3.5;
      for(let k=1;k<5;k++)
        block(wood,x+k*.7,4.237,cz,.113,.183,8.24,k%2?'#b58855':'#c39a68');
      for(let k=0;k<7;k++)
        dressed(stone,x+.25+k*.5,.84,cz+2.327,.496,.045,.723,'#ad896e',.53);
    }
    block(wood,cx,4.21,cz-4.17,w+.93,.21,.08,'#bc8967');
    block(wood,cx,3.905,cz-2.4,w+.98,.275,.48);
    block(wood,cx,3.905,cz+2.9,w+.42,.275,.42,'#a06a41');
    block(lime,cx,4.42,cz,w+1.94,.35,8.42,'#f7ddb5');
    block(lime,cx,4.77,cz,w+.8,.22,7.39,'#e4b583');
    block(stone,cx,0,cz-3.71,w,.22,.42);
  }
  portico(-76,14,6);
  portico(-118,54,7);
  portico(-134,79,5);
  path(-91,-65.5,6.5,10.08);
  path(-130,-97,46.5,50.08);
  path(-143,-97,71.5,75.08);
  // Articulated timber in the hundred-column hall. The surviving grid
  // constrains support positions only. Keep the central aisle open.
  for(let i=0;i<10;i++){
    const x=-146+4*i;
    for(let j=0;j<10;j++){
      const z=-22+4*j;
      dressed(stone,x,3.88,z,.775,.09,.775,'#a79078',1);
      dressed(stone,x,3.97,z,.67,.05,.67,'#c1a283',.57);
      block(wood,x,4.02,z,.57,.24,.57,'#9c623f');
      block(wood,x,8.07,z,.61,.23,.61,'#ce8c52');
      block(wood,x,8.3,z,.84,.18,.75,'#f5cd85');
      for(const s of [-1,1]){
        // A haunched knee bears on the post collar and keys into the
        // through-beam. A second pair stiffens the longitudinal joint.
        wood.add(kit.box(.21,1.04,.32),kit.mat(x+s*.47,datum+8.084,z,0,0,-s*.576),'#be905e');
        wood.add(kit.box(.29,1.66,.176),kit.mat(x,datum+8.24,z+s*.71,s*.74),'#c39160');
        wood.add(kit.cyl(.045,.045,.346,8),kit.mat(x+.625*s,datum+8.312,z,Math.PI/2),'#794c2b');
        block(wood,x+s*.667,8.72,z,.148,.14,.655,'#d0a56b');
      }
    }
    // Joists run across the span, between the primary beams.
    if(i<9)for(let r=1;r<4;r++)
      block(wood,-128,9.51,-22+4*i+r,38.95,.31,.15,'#dbb27e');
  }
  // Recessed coffer borders over the central aisle; avoid painting the
  // entire reconstruction with speculative ornament.
  for(let j=0;j<9;j++){
    const z=-20+4*j;
    for(let i=0;i<13;i++)
      block(wood,-129.5+.25*i,9.457,z,.242,.052,3.21,i%3?'#cba379':'#a87a4c');
    for(const u of [-1,0,1])block(wood,-128,9.335,z+u,.001+3.02,.122,.109,'#bb8954');
    for(const s of [-1,1]){
      block(wood,-128+s*1.59,9.28,z,.16,.23,3.34,'#f5ce8f');
      block(wood,-128,9.28,z+s*1.59,3.02,.23,.16,'#f5ce8f');
    }
  }
  // Illustrative water in the open conduit. Turn south at the principal
  // branch and project its lip beyond the north coping of the basin.
  block(drift,-22.98,2.16,62,106.6,.19,.56);
  block(drift,-76,2.16,67.12,.56,.19,9.68);
  block(stone,-76,1.94,71.71,.92,.22,.5);
  for(const s of [-1,1]){
    block(stone,-76+s*.37,2.16,71.71,.18,.25,.5,'#af9075');
  }
  // Short timber returns bear on the chamber walls and outer beams,
  // carrying the gallery edge over the open passage.
  for(const s of [-1,1])for(const u of [-2.4,0,2.4]){
    block(overhead,-56.75+s*3.94,3.12,82+u,1.50,.93,.25,'#b47e50');
    if(u)block(overhead,-56.75+u,3.12,82+s*3.94,.25,.93,1.50,'#b47e50');
  }
  // A separate, covered takeoff beside the Great Tank. A dark gully
  // opens between two stone cheeks at the head of its stepped section.
  block(dark,5,-.05,70.42,.55,.135,1.84,'#526161');
  for(const s of [-1,1]){
    block(stone,5+s*.4,0,70.42,.25,.28,1.84,'#b9a582');
  }
  block(stone,5,.28,70.04,1.14,.14,.75);
  // Perimeter beams and a shaded gallery around the chamber. Leave
  // the central recess open for inspection of the two-metre dais.
  for(const s of [-1,1]){
    block(overhead,-56.75+5*s,3.64,82,.63,.41,10.6,'#dbac7a');
    block(overhead,-56.75,3.64,82+5*s,9.37,.41,.63,'#dbac7a');
    block(lime,-56.75+4.53*s,4.05,82,3.28,.34,12.34,'#eccaa3');
    block(lime,-56.75,4.05,82+4.53*s,5.78,.34,3.28,'#eccaa3');
  }
  // The walk ray starts 3.5 m above the floor. The lintel and lower
  // beams clear a person but would be mistaken for tall steps.
  const beams=kit.mesh(overhead.build(),mats.timber,id);
  beams.userData.overhead=true;
  group.add(beams);
  group.add(kit.mesh(paving.build(),mats.paving,id));
  group.add(kit.mesh(drift.build(),water,id));
  for(const [b,m] of [[stone,mats.stone],[dark,mats.schist],[wood,mats.timber],[lime,mats.plaster]])
    group.add(kit.mesh(b.build(),m,id));
  // Small groups in the shade of the hypothetical porticoes. Keep the
  // channel, sightlines and stairs clear. The portico deck is 0.445 m high.
  for(const [i,sites] of [
    [[-82,12,.42],[-85.4,-5.09,1.1],[-84.12,4.32,-1.47],[-71,13,-1.4],[-120,53,1.1],[-130,78,-1.5]],
    [[-80.8,12.8,-2.1],[-84.1,-4.69,-1.87],[-85.42,4.48,1.79],[-118.7,53.5,-1.95],[-131.4,77.9,1.3]]
  ].entries()){
    const actor=person(kit,{lite:true,garment:i?'tunic':'dhoti',bareTorso:!i,
      cap:i?'turban':null,arms:i?['down','forward']:['down','down'],look:i?-.17:.09});
    const poses=sites.map(([x,z,yaw],j)=>kit.mat(x,datum+(Math.abs(z)<6?0:.445),z,0,yaw,0,
      1-.019*j,.953+.015*j,1));
    kit.contact(group,poses,.89,.71);
    for(const [geo,material,colors] of [
      [actor.skin,mats.skin,['#854e36','#a36b48','#76462c']],
      [actor.garment,mats.cotton,i?['#ddb972','#b5553b','#a1b3b6']:['#f4e7ce','#ddc799','#d5d3c5']],
      [actor.cap,mats.cotton,['#f2dfb1','#c78550']]]){
      if(!geo)continue;
      const mesh=kit.instanced(geo,material,id,poses,colors);
      mesh.userData.courtVisitor=true;
      group.add(mesh);
    }
  }
  return group;
}

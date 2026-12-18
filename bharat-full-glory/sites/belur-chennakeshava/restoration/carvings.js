// Narasimhachar pp. 3–7, Plates X–XV. Layouts are readings of the
// registers. Small, purpose-made reliefs, never facsimiles of a sculpture.
import { carvedBay } from './bay.js';
import { person, sculpt } from '../../../src/restoration/figures.js';

const rows = {
  R1:['kesava','court','lions'], R3:['lakshmi','stride','gift'],
  R8:['lakshmi','kaliya','music'], R9:['vishnu','nandi','guardians','battle'],
  R10:['lakshmi','narasimha','prahlada'], L1:['yoga','court2','lions'],
  L4:['seated','churn'], L7:['vishnu','kamsa','elephant','flute'],
  L9:['recline'], L10:['lakshmi','discus']
};
const PALE='#ede5ce', MID='#c6bfab', DARK='#837e72';
function relief(kit,b,base) {
  const {mat,box,sphere,torus}=kit;
  const put=(geo,m,c=PALE)=>b.add(geo,base.clone().multiply(m),c);
  const oval=(x,y,w,h,z=.08,c=PALE)=>put(sphere(1,8,5),mat(x,y,z,0,0,0,w,h,.061),c);
  const line=(x,y,u,v,r=.026,c=MID,z=.08)=>put(kit.segment(x,y,z,u,v,z,r,r*.87,6),mat(),c);
  const ring=(x,y,r,z=.08)=>put(torus(r,.02,4,14),mat(x,y,z));
  // y is the seat or ground line. Keep folded legs, hands and attributes
  // in successive planes in front of the recessed torso.
  const fig=(x,y,s,pose='stand',tilt=0,role='attendant')=>{
    const seated=['sit','prayer','teach','royal','yoga','lap'].includes(pose);
    const frame=base.clone().multiply(mat(x,y,pose==='lap'?.112:.02,0,0,tilt,s,s,.73))
      .multiply(mat(0,seated?-.191:0,0));
    const add=(geo,m,c=PALE)=>b.add(geo,frame.clone().multiply(m),c);
    const ball=(x,y,a,h,c=PALE,z=.07,depth=.09)=>add(sphere(1,7,4),mat(x,y,z,0,0,0,a,h,depth),c);
    const limb=(x,y,u,v,r,z=.11,c=PALE)=>add(kit.segment(x,y,z,u,v,z+.025,r,r*.77,6),mat(),c);
    const lion=role==='lion', plain=['teacher','disciple','officer','child'].includes(role);
    // Back of the carving runs into the screen, even at the narrow waist.
    ball(0,.543,.133,.28,DARK,-.015,.091);
    ball(0,.53,.152,.165,role==='officer'?DARK:MID);
    add(kit.cyl(.107,.162,.206,10),mat(0,.328,.066),MID);
    if(lion){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        ball(.137*Math.cos(a),.755+.145*Math.sin(a),.052,.055,MID,.069);
      }
    }
    ball(0,.76,lion?.141:.111,.136);
    if(plain)ball(0,.89,.078,.054,MID);
    else {
      add(kit.lathe([[.142,.854],[.138,.895],[.105,.905],[.104,.942],
        [.073,.975],[.083,.992],[.042,1.025],[0,1.06]],8),mat(0,0,.069));
    }
    for(const d of [-1,1]){
      ball(.044*d,.78,.025,.011,DARK,.158,.009);
      if(lion)ball(.042*d,.724,.055,.038,PALE,.174,.044);
      ball(d*.113,.701,.027,.052,PALE,.09,.04);
      limb(0,.526,.12*d,.629,.016,.157);
      const folded=pose==='prayer'||pose==='fold';
      const lift=pose==='lift'||pose==='royal'||(pose==='gesture'&&d>0)||(pose==='teach'&&d<0);
      const ex=d*(folded?.161:.208);
      const hx=d*(folded?.018:pose==='yoga'?.066:.243);
      const hy=folded?.566:lift?.68:pose==='yoga'?.34:.317;
      limb(.11*d,.6,ex,.434,.054);
      limb(ex,.434,hx,hy,.042,.17);
      ball(hx,hy,.035,.056,PALE,.21,.035);
      if(seated){
        const knee=pose==='yoga'?.478:.303;
        limb(.068*d,.287,.243*d,knee,.078,.125);
        limb(.243*d,knee,-.052*d,.246,.058,.201);
        ball(-.075*d,.257,.073,.032,PALE,.23,.04);
      } else {
        const stride=pose==='stride'&&d<0;
        limb(.06*d,.36,.139*d,stride?.53:.22,.079);
        limb(.139*d,stride?.53:.22,stride?-.48:.09*d,stride?.7:.02,.055);
        ball(stride?-.5:d*.118,stride?.712:.037,.075,.037);
      }
    }
    ball(0,.748,lion?.044:.019,.034,lion?DARK:PALE,.172,.03);
    if(role==='child'){
      for(const d of [-1,1])limb(0,.799,.029*d,.852,.009,.158,DARK);
    }
    if(pose==='royal'){
      limb(-.257,.58,-.316,.98,.026,.211);
      limb(-.308,.712,-.195,.694,.014,.23,MID);
      limb(.24,.68,.246,.803,.013,.213);
      for(let i=0;i<6;i++)ball(.246+.042*Math.cos(i*Math.PI/3),.81+.042*Math.sin(i*Math.PI/3),.024,.026,PALE,.22,.024);
      ball(.246,.81,.026,.026,MID,.232,.023);
    }
    add(torus(.146,.018,4,10),mat(0,.392,.07,Math.PI/2,0,0,1,.65,1));
  };
  return {put,oval,line,ring,fig};
}

// All coordinates in a register are normalised to a width of two and a height of one.
function register(kit,b,base,story,code){
  const {fig,oval,line,ring,put}=relief(kit,b,base);
  const pair=(x,s=.48,pose='gesture')=>{for(const d of [-1,1])fig(d*x,.03,s,pose);};
  const beast=(x,y,s,d=1)=>{
    oval(x,y,.245*s,.12*s);
    oval(x+d*.204*s,y+.128*s,.093*s,.114*s);
    for(const v of [-1,1])line(x+v*.13*s,y,x+v*.17*s,y-.19*s,.041*s);
  };
  // Low continuous thresholds on the entrance reliefs tie paws, hems
  // and feet into the return. Keep the flanking pierced cells open.
  if(code==='L1'||code==='R1'){
    const h=story==='lions'?.137:story.startsWith('court')?.079:.037;
    put(kit.box(2.02,h+.014,.246),kit.mat(0,h/2-.007,.084),MID);
    put(kit.box(2.05,.021,.267),kit.mat(0,h-.012,.092),PALE);
  }
  const coils=(y,n=8)=>{
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*.19;
      oval(x,y,.119,.105,.064,MID);
      ring(x,y,.087,.115);
    }
  };
  switch(story){
    case 'lions':
      for(const d of [-1,1]){
        // Seated animals inside the rearing pair.
        oval(d*.216,.283,.13,.164);
        oval(d*.346,.446,.114,.14,.089,MID);
        oval(d*.363,.447,.081,.084,.153);
        oval(d*.39,.425,.05,.032,.211,MID);
        for(const x of [.302,.38])line(d*x,.344,d*x,.127,.029,PALE,.137);
        oval(d*.73,.45,.15,.26); ring(d*.65,.68,.135);
        oval(d*.65,.68,.103,.11); line(d*.69,.51,d*.44,.61,.05);
        line(d*.757,.314,d*.829,.1,.046);
        line(d*.717,.309,d*.646,.11,.042);
        // Bent forepaw, haunch and jaw project in front of the mane.
        oval(d*.751,.315,.087,.111,.12,MID);
        oval(d*.599,.659,.073,.042,.15);
        oval(d*.714,.764,.034,.042,.11);
        oval(d*.614,.704,.017,.013,.187,DARK);
        line(d*.44,.61,d*.408,.564,.034,PALE,.118);
        for(const foot of [.302,.38,.646,.829])oval(d*foot,.147,.052,.029,.132);
        fig(d*.86,.34,.49,'lift',d*.13);
      } break;
    case 'court': case 'court2':
      // Left and right here are read facing the panel. Place the
      // subsidiary groups in two ranks, behind and beside the throne.
      oval(-.137,.142,.47,.086,.026,DARK);
      ring(0,.71,.18,.038);
      fig(0,.185,.862,'royal');
      fig(-.408,story==='court'?.185:.377,story==='court'?.692:.605,'sit');
      if(story==='court'){
        fig(-.758,.075,.737,'gesture');
        for(const d of [.42,.754])fig(d,.425,.439,'fold',0,'disciple');
        fig(.41,.065,.52,'teach',0,'teacher');
        fig(.766,.065,.52,'sit',0,'teacher');
      }else{
        oval(-.41,.316,.207,.071,.063,DARK);
        for(const x of [-.835,-.58,-.325])fig(x,.033,.391,'prayer',0,'officer');
        fig(.466,.065,.728,'gesture');
        fig(.814,.067,.579,'stand');
      }
      break;
    case 'churn':
      put(kit.cyl(.051,.18,.744,8),kit.mat(0,.48,.065),MID);
      for(let j=0;j<3;j++){
        const y=.327+j*.1;
        line(-.14,y,.14,y+.048,.034,PALE,.202);
      }
      for(const d of [-1,1]){
        for(let i=0;i<3;i++)fig(d*(.245+i*.246),.08,.563,'stand',-.21*d);
        line(.125*d,.402,.886*d,.293,.029,PALE,.193);
        for(let i=0;i<5;i++)oval(d*(.086+.19*i),.084,.106,.054,.05,MID);
      }
      break;
    case 'discus':
      fig(0,.544,.514,'sit');
      ring(0,.477,.083,.191);
      for(const d of [-1,1]){
        fig(.419*d,.067,.635,'gesture',.24*d);
        line(.121*d,.103,.072*d,.417,.063,PALE,.128);
        line(.405*d,.364,.117*d,.325,.036,PALE,.188);
        oval(.119*d,.328,.037,.041,.21);
      }break;
    case 'recline':
      coils(.218);coils(.353,7);
      // The single, tall opening would stretch a rotated standing
      // figure into a very wide torso. Give the body its own bedding plane.
      const bed=base.clone().multiply(kit.mat(-.735,.508,.078,0,0,.073,1.32,.38,1));
      relief(kit,b,bed).fig(0,0,1,'gesture',-Math.PI/2);
      line(.531,.264,.767,.686,.089,MID,.059);
      for(let i=0;i<5;i++){
        const x=.413+i*.1, y=.766-.016*(i-2)**2;
        oval(x,y,.079,.142,.093,MID);
        oval(x,y+.047,.045,.06,.141);
        oval(x-.014,y+.057,.012,.01,.203,DARK);
      }
      break;
    case 'kaliya': coils(.15,5);fig(0,.27,.65,'lift',-.13);pair(.69,.556,'fold');break;
    case 'prahlada': for(const x of [-.72,-.24,.24,.72])fig(x,.104,.758,'prayer',0,'child');break;
    case 'stride': fig(.1,.04,.88,'stride');
      fig(-.643,.046,.725,'lift');line(-.49,.569,-.345,.659,.037);
      fig(.521,.046,.493,'fold');fig(.82,.046,.51,'gesture');break;
    case 'gift': fig(-.3,.06,.78,'sit'); fig(.34,.04,.54,'gesture');oval(.34,.73,.26,.06);pair(.8,.46);break;
    case 'narasimha': case 'varaha': case 'kamsa':
      fig(0,.06,.8,'lift',0,story==='narasimha'?'lion':'attendant');fig(-.28,.38,.55,'stand',-1.44);
      if(story==='narasimha') ring(0,.68,.18);
      if(story==='varaha') oval(-.1,.69,.135,.064,.21);
      pair(.7);break;
    case 'music': case 'guardians': case 'battle':
      for(let i=0;i<6;i++){
        const x=-.8+i*.32;
        fig(x,story==='guardians'?.245:.12,.51,story==='guardians'?'sit':i%2?'lift':'stand',.12*(i%2?-1:1));
        if(story==='guardians')beast(x,.14,.49);
        else if(story==='music'){
          if(i%2)ring(x+.06,.32,.1,.21);
          else line(x-.092,.496,x+.178,.447,.016,PALE,.218);
        }
        else line(x,.39,x+.17,.83);
      }break;
    case 'nandi': beast(.03,.28,1.25);fig(0,.39,.65,'sit');pair(.54);pair(.854,.41,'lift');break;
    case 'flute':fig(0,.03,.83,'stand',.1);line(-.4,.615,.12,.601,.021,PALE,.22);for(const d of [-1,1])beast(d*.61,.27,.92,-d);break;
    case 'elephant':beast(-.43,.35,1.35);line(-.1,.52,-.08,.14,.062);fig(.29,.04,.7,'lift');fig(.7,.04,.65,'gesture');break;
    default:
      ring(0,.644,.247,.026);
      if(story==='yoga'){
        fig(0,.109,.955,'yoga',0,'lion');
        for(const d of [-1,1])line(0,.203,d*.23,.412,.018,MID,.233);
      }else if(story==='lakshmi'){
        fig(-.081,.132,.91,'sit');
        fig(.166,.285,.551,'lap');
      }else if(story==='seated')fig(0,.078,1.007,'sit');
      else fig(0,.023,.86,'lift');
      oval(0,.066,.322,.057,.097,MID);
      if(story==='seated')break;
      // Chauri bearers have a long handle and a swept tuft. The second
      // flanker on R10 is unnamed in the description.
      if(['R1','L1','R8','L10'].includes(code)){
        pair(.47,.585,'lift');
        for(const d of [-1,1]){
          line(.611*d,.421,.551*d,.763,.018,PALE,.191);
          oval(.515*d,.811,.066,.107,.168);
        }
      }
      if(code!=='L10')pair(code==='R1'||code==='L1'||code==='R8'?.821:.622,.528,'fold');
      break;
  }
}

// Pierced stone, modelled in section. Adjacent cells meet on the
// axes. A flat land between the bevels keeps the silhouette legible.
function tracery(THREE,kind){
  const n=[8,4,16,8][kind],pos=[],uv=[],idx=[];
  for(const [r,z] of [[.52,-.078],[.52,.043],[.46,.075],[.38,.075],[.337,.041],[.337,-.078]]){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      const radius=r*(i%2 ? [1,1,.71,.81][kind] : 1);
      const x=radius*Math.cos(a),y=radius*Math.sin(a);
      pos.push(x,y,z);
      uv.push(x+.5,y+.5+z*.28);
    }
  }
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;
    idx.push(a,b,a+n,b,b+n,a+n);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  return geo;
}

export function addTracery(ctx,g,BM,batches){
  for(const [kind,{matrices,details}] of batches){
    const cell=ctx.kit.builder().add(tracery(ctx.THREE,kind),null,PALE,[.31,.31]).build();
    const mesh=ctx.kit.instanced(cell,BM.soap,'main-temple',matrices);
    mesh.userData.details=details;
    g.add(mesh);
  }
}

export function addScreen(ctx,g,BM,M,code,w,h,batches){
  const {kit}=ctx;
  const {mat,box}=kit;
  const b=kit.builder();
  const at=m=>M.clone().multiply(m);
  const bar=(x,y,width,height,depth,z=0,c=MID)=>b.add(box(width,height,depth),at(mat(x,y,z)),c);
  const stories=rows[code];
  const index=Number(code.slice(1));
  // Dark recess and raised, pierced stone frame. The solid inner model ends the view.
  bar(0,h/2,w,h,.04,-.18,'#37332e');
  for(const d of [-1,1]){
    bar(d*(w/2-.045),h/2,.095,h,.24);
    bar(d*(w/2-.083),h/2,.036,h-.505,.075,.109,PALE);
    for(const [inset,depth] of [[.054,.32],[.14,.24],[.212,.29]])
      bar(0,d<0?inset:h-inset,w,.081,depth,.02,inset===.14?MID:PALE);
  }
  const span=stories?w*.74:0;
  const nx=stories?1:Math.max(3,Math.round(w/.34));
  const ny=stories?13:10+index%4;
  const dy=(h-.5)/ny;
  const kind=(index+(code[0]==='R'?1:0))%4;
  if(!batches.has(kind)) batches.set(kind,{matrices:[],details:[]});
  const batch=batches.get(kind);
  for(const side of stories?[-1,1]:[0]){
    const dx=(stories?(w-span)/2:w-.16)/nx;
    const start=stories?side*(span/2+dx/2):0;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=start+(i-(nx-1)/2)*dx,y=.25+(j+.5)*dy;
      batch.matrices.push(at(mat(x,y,.026,0,0,0,dx,dy,1)));
      batch.details.push(code);
      if(!stories && kind===1 && (i+j)%2===0){
        bar(x,y,dx*.85,.031,.11);
        bar(x,y,.032,dy*.85,.13);
      }
    }
  }
  if(stories) {
    let y=.23;
    const weights=stories.includes('lions') ? [.41,.36,.23] : stories.map(()=>1);
    const sum=weights.reduce((x,v)=>x+v,0);
    for(let i=stories.length-1;i>=0;i--){
      const dh=(h-.46)*weights[i]/sum;
      bar(0,y+dh/2,span-.05,dh,.09,-.065,'#a59d8d');
      for(let j=-7;j<=7;j++){
        const x=j*span/15;
        b.add(kit.torus(span/34,.016,3,8),at(mat(x,y+dh-.075,.05)),MID);
        bar(x,y+.052,span/24,.057,.16,.024);
      }
      const flutes=Math.max(7,Math.floor(span/.14));
      for(let j=0;j<flutes;j++){
        const x=(j-(flutes-1)/2)*span/flutes;
        bar(x,y+dh*.51,.028,dh*.8,.048,-.006,'#70665c');
      }
      bar(0,y,span+.06,.069,.24,.02,PALE);
      bar(0,y-.056,span+.04,.041,.18,.025,MID);
      for(const d of [-1,1]) bar(d*span/2,y+dh/2,.05,dh,.21,.016);
      register(kit,b,at(mat(0,y+.04,.01,0,0,0,span*.475,(dh-.08)/1.1,1)),stories[i],code);
      y+=dh;
    }
  }
  const mesh=kit.mesh(b.build(),BM.soap,'main-temple');
  mesh.userData.detail=code;
  g.add(mesh);
}

// A continuous cross-section through the hips, waist and shoulders avoids
// a stack of disconnected primitives. Rows are [height, centre x, half width,
// half depth, centre z]. A small harmonic gives the lower cloth ridges.
function sculptedForm(T,rows,folds=false){
  const n=folds?40:16, pos=[],uv=[],tri=[];
  for(const [j,[y,x,w,d,z]] of rows.entries()){
    for(let i=0;i<=n;i++){
      const a=i*2*Math.PI/n;
      const r=folds ? 1+.079*Math.cos(8*a+4*y+1.2*Math.sin(a))+.017*Math.cos(16*a+8*y) : 1;
      const hem=folds ? Math.max(0,.75-y)*(.18*Math.sin(a)-.13*Math.cos(2*a)) : 0;
      pos.push(x+r*w*Math.sin(a),y+hem,z+r*d*Math.cos(a));
      uv.push(i/n,y);
      const b=j*(n+1)+i;
      if(i&&j)tri.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const normal=geo.attributes.normal;
  for(let j=0;j<rows.length;j++){
    const start=j*(n+1);
    const v=new T.Vector3().fromBufferAttribute(normal,start)
      .add(new T.Vector3().fromBufferAttribute(normal,start+n)).normalize();
    for(const k of [start,start+n])normal.setXYZ(k,v.x,v.y,v.z);
  }
  return geo;
}

// East entrance studies after the photographs linked in BELUR_DETAIL.md.
// The left hand is on the viewer's right. An angled bracket frame is supplied
// by temple.js. Keep the base and the abacus square to their bearing planes.
function entranceFigure({THREE:T,kit},mirror){
  const {mat,sphere,torus,segment,lathe}=kit;
  const b=kit.builder(), side=mirror?1:-1;
  const oval=(x,y,z,w,h,d,c=PALE,rz=0,ry=0)=>
    b.add(sphere(1,9,6),mat(x,y,z,0,ry,rz,w,h,d),c);
  const rod=(a,q,r,t=r,c=MID)=>b.add(segment(...a,...q,r,t,9),null,c);
  const bead=(x,y,z,r,c=PALE)=>b.add(sphere(r,5,3),mat(x,y,z),c);
  const ring=(x,y,z,r,t,c=PALE,rx=0,ry=0)=>
    b.add(torus(r,t,5,20),mat(x,y,z,rx,ry),c);

  // Continuous sections along a curved axis. Transport the frame around
  // the elbow so the narrowing wrist does not introduce a twisted seam.
  function sweep(path,radii,colour,n=8){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const steps=(path.length-1)*2;
    const geo=new T.TubeGeometry(curve,steps,1,n,false);
    const p=geo.attributes.position, v=new T.Vector3();
    for(let j=0;j<=steps;j++){
      const center=curve.getPointAt(j/steps);
      const t=curve.getUtoTmapping(j/steps)*(path.length-1);
      const k=Math.min(path.length-2,Math.floor(t));
      const radius=radii[k]+(radii[k+1]-radii[k])*(t-k);
      for(let i=0;i<=n;i++){
        const idx=j*(n+1)+i;
        v.fromBufferAttribute(p,idx).sub(center).multiplyScalar(radius).add(center);
        p.setXYZ(idx,v.x,v.y,v.z);
      }
    }
    geo.computeVertexNormals();
    b.add(geo,null,colour);
  }
  // Support and stepped pediment behind the undercut silhouette.
  rod([0,0,-.24],[0,1.78,-.062],.152,.193,DARK);
  b.add(lathe([[0,-.079],[.334,-.079],[.356,-.047],[.326,-.024],
    [.304,-.019],[.316,.012],[.35,.039],[.35,.065],[0,.065]],24),
    mat(0,0,-.08,-.26,0,0,1,1,.71),MID);
  for(let i=-6;i<=6;i++)oval(.314*Math.sin(i*.23),.032,.223*Math.cos(i*.23)-.08,
    .042,.044,.031,PALE,i*.12);
  b.add(kit.box(.55,.098,.45),mat(0,1.81,-.043,-.26),MID);
  // Pierced branches, buds and curled leaves frame the headdress.
  for(const d of [-1,1]){
    let p=[d*.095,1.02,-.114];
    for(let j=1;j<=12;j++){
      const a=j*Math.PI/12;
      const q=[d*(.095+.267*Math.sin(a)),1.02+.67*j/12,-.071+.027*Math.sin(a)];
      rod(p,q,.022,.022);
      oval(q[0]+d*.038,q[1],q[2],.032,.078,.036,PALE,-d*(.46+a*.46));
      if(j%2===0){
        const [x,y,z]=q;
        sweep([[x,y-.04,z],[x-.058*d,y-.03,z+.018],[x-.074*d,y+.014,z+.04],
          [x-.035*d,y+.038,z+.052],[x-.024*d,y+.007,z+.061]],
          [.017,.017,.015,.013,.006],PALE,5);
      }
      p=q;
    }
  }
  // Cut the outer vegetal frame as a branching spray. The exposed
  // crest and recessed midrib are built into each curved lanceolate leaf.
  function leaf(x,y,z,dx,dy,scale){
    const geom=new T.PlaneGeometry(1,1,4,6),p=geom.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=Math.floor(i/5)/6,u=1-(i%5)/2;
      const spread=.032*scale*Math.sin(Math.PI*t)**.68;
      const w=spread*(u+.29*Math.sin(5*t));
      p.setXYZ(i,x+dx*t+w*dy/.12,y+dy*t-w*dx/.12,
        z+.045*Math.sin(2.8*t)+spread*(.36-.53*Math.abs(u)+.25*Math.cos(4*u)));
    }
    geom.computeVertexNormals();
    b.add(geom,null,PALE);
  }
  for(const d of [-1,1]){
    for(let i=0;i<12;i++){
      const a=.12+i*.24, x=d*(.084+.273*Math.sin(a)), y=1.026+.214*a;
      leaf(x,y,-.054,d*(.076+.053*Math.sin(a)),.124*Math.cos(a),1.26);
      leaf(x,y,-.04,d*.021,.105,.83);
    }
    // Looping stems bridge the bracket neck to the carved backplate.
    sweep([[.08*d,.31,-.13],[.133*d,.52,-.12],[.154*d,.79,-.112],
      [.166*d,1.003,-.066],[.215*d,1.117,-.055]],[.039,.044,.03,.019,.014],MID);
    for(let j=0;j<6;j++)leaf(.149*d,.49+.085*j,-.084,.092*d,.091,.95);
  }
  // Offset standing leg and bent knee. Both feet bear on the pedestal.
  for(const d of [-1,1]){
    const x=.083*d,knee=x+(d===side ? .034 : .006)*side,z=d===side ? .147 : .05;
    oval(x,.113,.103,.049,.04,.1,PALE,0,d*.32);
    b.add(sculptedForm(T,[[.107,x,.034,.041,.05],[.164,x,.038,.039,.051],
      [.295,knee,.065,.064,z*.78],[.404,knee,.059,.056,z],
      [.49,knee,.066,.072,z],[.66,x+.046*side,.088,.085,.049],
      [.813,x+.054*side,.096,.081,.034]]),null,PALE);
    for(const y of [.155,.19])ring(x,y,.059,.045,.011,MID,Math.PI/2);
  }
  b.add(sculptedForm(T,[[.49,.026*side,.155,.106,.093],[.535,.03*side,.169,.117,.088],
    [.679,.062*side,.178,.123,.042],[.773,.061*side,.179,.126,.031],
    [.85,.046*side,.148,.105,.03]],true),null,MID);
  b.add(sculptedForm(T,[[.79,.05*side,.155,.112,.031],[.869,.042*side,.126,.09,.035],
    [.95,.007*side,.109,.083,.033],[1.025,-.02*side,.127,.095,.031],
    [1.111,-.042*side,.166,.12,.046],[1.169,-.045*side,.176,.103,.033],
    [1.216,-.04*side,.166,.085,.028],[1.258,-.037*side,.066,.066,.033],
    [1.357,-.028*side,.059,.066,.049]]),null,PALE);
  // Scalloped belt and nested strings of beads.
  for(const [h,x,w,sag,z] of [[.819,.049,.164,.035,.164],[.776,.057,.179,.063,.177],
    [1.238,-.044,.13,.163,.177],[1.249,-.042,.096,.104,.173]]){
    for(let j=-10;j<=10;j++){
      const a=j/10;
      bead(x*side+a*w,h-sag*(1-a*a),z-.093*a*a,.014);
    }
  }
  oval(.053*side,.737,.183,.035,.069,.021);
  oval(-.044*side,1.073,.179,.028,.041,.017);
  // Festooned girdle, hanging chain and layered fan of a pleated drape.
  for(let k=-2;k<=2;k++){
    const ax=.053*side+.061*k;
    sweep([[ax-.032,.773,.151],[ax-.017,.702,.181],[ax,.687,.184],
      [ax+.02,.7,.18],[ax+.032,.773,.151]],[.008,.007,.007,.007,.008],PALE,5);
    bead(ax,.666,.178,.015);
    for(let i=-1;i<=1;i++)bead(ax+.011*i,.649+.009*Math.abs(i),.18,.007);
  }
  for(let j=-4;j<=4;j++){
    const x=.053*side+j*.011;
    sweep([[x,.716,.169],[x-.027*side,.615,.194],[x-.038*side+j*.009,.501,.208],
      [x-.053*side+j*.012,.44+.015*Math.abs(j),.196]],[.006,.009,.013,.004],j%2?MID:PALE,6);
  }
  // Face turns to the object. Ornaments and hair mass are carved in stone.
  const face=mat(-.035*side,1.387,.069,.086,side*.484,-.071*side);
  const head=(x,y,z,w,h,d,c=PALE,rz=0)=>b.add(sphere(1,11,7),
    face.clone().multiply(mat(x,y,z,0,0,rz,w,h,d)),c);
  head(0,.041,-.042,.129,.149,.12,MID);
  head(-.086*side,.115,-.052,.088,.084,.092,MID);
  b.add(sculpt(kit,'bracketFace'),face,PALE,'raw');
  for(let i=0;i<5;i++){
    b.add(torus(.078-.007*i,.009,5,16),
      face.clone().multiply(mat(-.086*side,.129+i*.012,-.052,1.57,0,0,1,.94,1)),PALE);
  }
  // Recessed kohl line, gently raised eyelids and pierced ear pendants.
  for(const d of [-1,1]){
    for(const upper of [0,1,2]){
      const arc=[];
      for(let j=0;j<=8;j++){
        const t=j/8,x=.014+.054*t, bow=Math.sin(Math.PI*t);
        const z=.106-.023*t*t+.004*bow;
        arc.push(new T.Vector3(d*x,-.007+.009*t+[0,.008,.022][upper]*bow,z));
      }
      const line=new T.TubeGeometry(new T.CatmullRomCurve3(arc),10,upper===1?.004:.0028,6,false);
      b.add(line,face,upper===1?PALE:MID);
    }
    head(d*.041,-.001,.105,.005,.005,.004,DARK);
    for(let k=-2;k<=2;k++)
      head(d*(.112+.019*k),-.11+.006*k*k,.018,.009,.014,.009,k%2?PALE:MID);
    head(d*.106,-.023,0,.022,.044,.018);
    b.add(torus(.035,.011,5,15),face.clone().multiply(mat(.112*d,-.077,.012)),PALE);
    head(.112*d,-.122,.013,.019,.027,.021);
  }
  for(let i=-6;i<=6;i++)head(.111*Math.sin(.23*i),.064+.009*Math.abs(i),
    .112*Math.cos(.23*i),.016,.023,.019);
  head(0,.048,.105,.011,.021,.009);

  const arm=(shoulder,elbow,hand)=>{
    const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    sweep([between(shoulder,elbow,-.16),shoulder,between(shoulder,elbow,.32),
      between(shoulder,elbow,.84),elbow,between(elbow,hand,.26),
      between(elbow,hand,.84),hand],[.016,.055,.059,.041,.043,.047,.028,.03],PALE,12);
    rod(between(shoulder,elbow,.39),between(shoulder,elbow,.48),.061,.06,MID);
    for(const t of [.68,.77,.86]){
      const pt=k=>elbow.map((v,i)=>v+(hand[i]-v)*k);
      rod(pt(t),pt(t+.055),.043,.043,MID);
    }
    oval(...hand,.042,.046,.037);
  };
  arm([-.175*side,1.197,.034],[-.291*side,1.045,.095],[-.128*side,.845,.133]);
  if(mirror){
    arm([.119,1.197,.037],[.251,1.039,.138],[.279,1.263,.24]);
    rod([.28,1.224,.24],[.28,1.338,.24],.013);
    oval(.28,1.407,.24,.087,.092,.019,MID,0,-.71);
    ring(.28,1.407,.24,.088,.012,PALE,0,-.71);
    ring(.266,1.407,.256,.071,.005,PALE,0,-.71);
    for(let i=-1;i<=2;i++)oval(.269,1.255+i*.013,.269,.031,.008,.012,PALE,.12);
    bead(.28,1.216,.24,.021);
  }else{
    arm([-.119,1.197,.037],[-.236,.992,.114],[-.296,1.208,.181]);
    oval(-.305,1.297,.181,.045,.075,.041,PALE,-.362);
    oval(-.31,1.29,.211,.027,.054,.015,MID,-.38);
    bead(-.278,1.36,.18,.038);
    bead(-.262,1.367,.211,.007,DARK);
    sweep([[-.259,1.36,.18],[-.231,1.354,.18],[-.224,1.328,.18]],
      [.019,.012,.001],PALE);
    for(let j=-1;j<=1;j++){
      const x=-.334+j*.013;
      sweep([[x,1.293,.212],[x-.014,1.244,.201],[x-.059,1.14,.167],
        [x-.065,1.111+j*j*.024,.16]],[.012,.012,.009,.001],j?PALE:MID,6);
    }
    for(let j=0;j<3;j++)oval(-.278+j*.011,1.22,.2+j*.006,.009,.027,.012,PALE,-.69);
  }
  // Shorter subsidiary figures lean inward under the projection. These
  // are compositional studies, with no claim for their attributes.
  for(const [x,h,z] of [[-.245,.368,.068],[.234,.394,.045],[.162,.256,.152]]){
    const d=Math.sign(x), w=h*.16;
    const hip=x+.014*d, shoulder=x-.018*d;
    b.add(sculptedForm(T,[
      [.063,x,w*.94,w,z],[h*.43,x,w,w*.9,z],[h*.57,hip,w*.86,w*.91,z+.015],
      [h*.7,hip,w*.63,w*.64,z+.012],[h*.9,shoulder,w*.98,w*.78,z+.02],
      [h*.96,shoulder,w*.46,w*.47,z+.021],[h,shoulder,w*.46,w*.47,z+.021]
    ]),null,MID);
    oval(shoulder-.007*d,h+.035,z+.041,.041,.053,.039,PALE,-.28*d);
    oval(shoulder+.007*d,h+.067,z+.021,.048,.043,.042,MID);
    oval(shoulder+.031*d,h+.095,z+.01,.027,.021,.024);
    bead(shoulder-.021*d,h+.031,z+.079,.008);
    sweep([[shoulder-d*w*.63,h*.88,z+.022],[x-.085*d,h*.85,z+.07],
      [x-.103*d,h+.056,z+.084]],[.022,.016,.012],PALE,6);
    sweep([[shoulder+d*w*.62,h*.86,z+.015],[x+.076*d,h*.69,z+.026],
      [x+.033*d,h*.6,z+.059]],[.024,.017,.013],PALE,6);
    bead(x-.103*d,h+.056,z+.084,.019);
    for(let i=-2;i<=2;i++){
      const a=i*.53;
      bead(hip+.8*w*Math.sin(a),h*.62,z+.021+.86*w*Math.cos(a),.011);
    }
  }
  // A flared bearing and pendent lobes, continuous into the abacus.
  b.add(lathe([[.139,1.55],[.176,1.596],[.227,1.633],[.233,1.659],
    [.191,1.671],[.201,1.698],[.257,1.735],[.259,1.788]],20),
    mat(0,0,-.064,0,0,0,1,1,.68),MID);
  for(let i=-5;i<=5;i++){
    const a=i*.28;
    oval(.224*Math.sin(a),1.661,.167*Math.cos(a)-.063,.035,.072,.029,PALE,-a*.35,a);
  }
  for(let j=-7;j<=7;j++){
    const a=j*.2;
    const x=.304*Math.sin(a),z=.195*Math.cos(a)-.08;
    leaf(x,.02,z,.026*Math.sin(a),.086,.87);
    bead(x,-.019,z,.013);
  }
  // Carved hem and hanging chain on the weight-bearing hip.
  for(let i=-2;i<=2;i++){
    const x=.134*side+i*.013;
    sweep([[x,.77,.153],[x+.063*side,.67,.119],[x+.064*side,.565,.11],
      [x+.034*side,.505,.139]],[.006,.01,.008,.004],i%2?MID:PALE,5);
  }
  // Subtle warm reflected light beneath the projecting eave. Bake only
  // the broad gradient into the existing colour channel of the two studies.
  const geo=b.build(), {position,color}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const w=1+.54*T.MathUtils.smoothstep(position.getY(i),.84,1.42);
    color.setXYZ(i,color.getX(i)*w,color.getY(i)*w,color.getZ(i)*w);
  }
  return geo;
}

export function addSculptures(ctx,g,BM,matrices,ids,bracket){
  const {kit}=ctx;
  const studies=bracket?['L1a','L1b']:[];
  for(const code of studies){
    const index=ids.indexOf(code);
    if(index<0)continue;
    const mesh=kit.instanced(entranceFigure(ctx,code==='L1a'),BM.soap,'main-temple',[matrices[index]]);
    mesh.userData.details=[code];
    g.add(mesh);
  }
  const poses=[['raised','down'],['forward','raised'],['forward','forward'],['down','forward']];
  poses.forEach((arms,k)=>{
    const p=person(kit,{garment:bracket?'skirt':'dhoti',arms,lite:true,jewels:'plain'});
    const b=kit.builder();
    for(const part of [p.skin,p.garment]){
      // Keep the silhouette and lose the colour of living skin and fabrics.
      part.deleteAttribute('color');
      b.add(part,kit.mat(0,0,0,0,0,(k-1.5)*.055),PALE);
    }
    if(bracket){
      b.add(kit.segment(0,0,-.36,0,1.72,.22,.11,.18),null,DARK);
      b.add(kit.sphere(.15,7,5),kit.mat(.07,1.49,-.09),MID);
    } else {
      b.add(kit.torus(.25,.035,4,16),kit.mat(0,1.45,-.09),MID);
      b.add(kit.cone(.132,.3,8),kit.mat(0,1.67,0),PALE);
    }
    const idx=ids.map((_,i)=>i).filter(i=>i%poses.length===k&&!studies.includes(ids[i]));
    const mesh=kit.instanced(b.build(),BM.soap,'main-temple',idx.map(i=>matrices[i]));
    mesh.userData.details=idx.map(i=>ids[i]);
    g.add(mesh);
  });
}

export function addPortal(ctx,g,BM,M,name){
  // Carry the projecting lintel back to the wall and bridge the gap
  // between the doorway and the eave. Profile and offsets are designed.
  const support=ctx.kit.builder();
  const add=(w,y,h,z,d,c)=>support.add(ctx.kit.box(w,h,d),M.clone().multiply(ctx.kit.mat(0,y,z)),c);
  add(3.17,3.21,6.42,-.18,1.57,DARK);
  add(3.38,5.48,.16,.43,1.37,MID);
  add(3.59,5.61,.1,.47,1.5,PALE);
  add(3.28,5.94,.56,.33,1.08,MID);
  add(3.54,6.28,.13,.45,1.47,PALE);
  add(3.71,6.39,.09,.48,1.68,MID);
  for(let i=-6;i<=6;i++){
    const m=M.clone().multiply(ctx.kit.mat(i*.243,5.938,.89));
    support.add(ctx.kit.box(.163,.42,.13),m,DARK);
    support.add(ctx.kit.torus(.083,.024,5,14),m.multiply(ctx.kit.mat(0,0,.088)),PALE);
    const k=ctx.kit;
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4;
      support.add(k.sphere(1,6,4),m.clone().multiply(k.mat(.043*Math.sin(a),.043*Math.cos(a),.008,0,0,-a,.014,.035,.027)),MID);
    }
    support.add(k.sphere(.027,7,4),m.clone().multiply(k.mat(0,0,.028)),PALE);
    for(const d of [-1,1]){
      support.add(k.box(.213,.034,.17),m.clone().multiply(k.mat(0,d*.191,-.028)),PALE);
      support.add(k.box(.19,.049,.125),m.clone().multiply(k.mat(0,d*.152,-.041)),MID);
    }
  }
  const lintel=ctx.kit.mesh(support.build(),BM.soap,'main-temple');
  lintel.userData.detail=name;
  g.add(lintel);
  if(name==='east' && ctx.L.bay) return carvedBay(ctx,g,BM,M,ctx.L.bay);
  const {kit,mats}=ctx;
  const {mat,box}=kit;
  const stone=kit.builder(),wood=kit.builder();
  const at=m=>M.clone().multiply(m);
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=d*(1.04+i*.128);
      stone.add(box(.12,3.5,.34+i*.13),at(mat(x,1.75,.8)),i%2?PALE:MID);
      if(d>0) stone.add(box(2.15+i*.25,.14,.34+i*.13),at(mat(0,3.23+i*.13,.8)),PALE);
    }
    for(let j=0;j<13;j++) stone.add(kit.sphere(.065,7,4),at(mat(d*1.29,.16+j*.239,1.135)),PALE);
    for(let k=0;k<5;k++)wood.add(box(.192,3.18,.14),at(mat(d*(.1+k*.196),1.59,.68)),'#70543a');
    for(let j=0;j<4;j++)wood.add(box(.94,.09,.08),at(mat(d*.49,.3+j*.85,.78)),'#432f22');
    wood.add(kit.torus(.087,.016,5,12),at(mat(d*.18,1.49,.85)),'#cd9d51');
    const f=relief(kit,stone,at(mat(d*1.48,.79,1.105,0,0,0,.77,1.24,1)));
    f.fig(0,0,1.08,name==='north'?'lift':'gesture');
  }
  stone.add(box(3.24,1.46,.52),at(mat(0,4.43,.74)),DARK);
  const fr=relief(kit,stone,at(mat(0,3.76,.98,0,0,0,1.52,1.3,1)));
  register(kit,stone,at(mat(0,3.8,1.01,0,0,0,1.43,1.24,1)),name==='east'?'narasimha':name==='south'?'varaha':'kesava');
  for(const d of [-1,1])for(let j=0;j<6;j++)fr.ring(d*(.1+.158*j),1.06-.014*j*j,.092,.19);
  stone.add(box(3.6,.19,1.24),at(mat(0,5.26,.68)),PALE);
  for(const [b,m] of [[stone,BM.soap],[wood,mats.timber]]){
    const mesh=kit.mesh(b.build(),m,'main-temple');
    mesh.userData.detail=name;
    g.add(mesh);
  }
}

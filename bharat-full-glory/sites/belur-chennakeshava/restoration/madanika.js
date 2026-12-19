// Front studies after the modern photographs linked in BELUR_DETAIL.md.
// The volumes and their reverse sides are interpretations. Axes in the
// bracket space are x to the viewer's right, y up and z towards the court.
import * as bodies from './bracket-studies.js';

function body(T, source) {
  const bytes=Uint8Array.from(atob(source),c=>c.charCodeAt(0));
  const view=new DataView(bytes.buffer), n=view.getUint16(0,true);
  const geo=new T.BufferGeometry(), pos=new Float32Array(3*n),uv=new Float32Array(2*n);
  for(let i=0;i<pos.length;i++) pos[i]=view.getInt16(2+i*2,true)*.0001;
  for(let i=0;i<n;i++){
    // Seat the toes on the continuous top of the expanded pedestal.
    pos[i*3+1]+=.018*(1-T.MathUtils.smoothstep(pos[i*3+1],.09,.159));
    uv[i*2]=pos[i*3]+.52*pos[i*3+2];
    uv[i*2+1]=pos[i*3+1]+.32*pos[i*3+2];
  }
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,2+6*n),1));
  geo.computeVertexNormals();
  return geo;
}

// Cheek, arched lid, nose, philtrum, smiling lips and chin are cut in one
// continuous front surface, then turned towards the hand-held attribute.
function portrait(T) {
  const pos=[],uv=[],idx=[],n=88,m=68;
  const gaussian=(x,y)=>Math.exp(-x*x-y*y);
  for(let j=0;j<=m;j++){
    const y=j/m*2-1, r=Math.sqrt(1-y*y);
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n, x=Math.sin(a)*r*(1+.094*y),u=Math.abs(x);
      let z=Math.cos(a)*r;
      if(z>0){
        const eye=(u-.39)/.29, arch=.03+.13*(u-.3)-.075*eye*eye;
        const lip=-.452+.038*(u/.28)**2;
        z+=.075*gaussian((u-.46)/.32,(y+.15)/.24)
          -.087*gaussian(eye,(y-.03)/.134)
          +.063*gaussian(eye,(y-arch)/.058)
          -.064*gaussian(eye,(y-arch+.048)/.019)
          +.09*gaussian(eye*.89,(y-arch-.151)/.056)
          -.062*gaussian(eye*.93,(y-arch-.108)/.02)
          +.179*gaussian(x/.107,(y+.045)/.262)
          +.235*gaussian(x/.144,(y+.197)/.084)
          +.115*gaussian((u-.122)/.075,(y+.211)/.053)
          -.079*gaussian((u-.109)/.046,(y+.242)/.029)
          +.088*gaussian((u-.077)/.145,(y-lip-.039)/.043)
          +.116*gaussian(x/.21,(y-lip+.046)/.054)
          -.064*gaussian(x/.233,(y-lip)/.016)
          +.108*gaussian(x/.295,(y+.69)/.16);
      }
      pos.push(.103*x,.122*y,.113*z);uv.push(.105*x,.12*y);
      if(j){
        const p=j*n+i,q=j*n+(i+1)%n;
        idx.push(p-n,q-n,q,p-n,q,p);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

export function carveFigure(kit,b,mirror){
  const {THREE:T,mat,sphere,torus}=kit;
  const s=mirror?1:-1, light='#fffdf6', high='#efeadd', mid='#c6c2b6', cut='#837e72';
  const {PI,sin,cos}=Math;
  b.add(body(T,mirror?bodies.mirror:bodies.parrot),null,light,'raw');
  const face=mat(-.093*s,1.404,.106,.111,.39,-.1*s);
  const put=(geo,m,c=high)=>b.add(geo,face.clone().multiply(m),c);
  const strand=(pts,r,c=high,n=5)=>{
    const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    b.add(new T.TubeGeometry(curve,Math.max(6,pts.length+2),r,n),null,c);
  };
  const gem=(x,y,z,r,c=light)=>b.add(sphere(r,5,3),mat(x,y,z),c);
  const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const festoon=(fn,n,r)=>{
    const points=sample(n,fn);
    strand(points,r*.68,mid);
    for(const p of points)gem(...p,r);
  };
  const head=portrait(T);
  // Keep the carved eyelids, brows and lips in register with the face.
  // A narrow shadow down each incision survives under diffuse eave light.
  const path=(fn,r,c)=>{
    const curve=new T.CatmullRomCurve3(sample(12,t=>new T.Vector3(...fn(t))));
    put(new T.TubeGeometry(curve,14,r,6),mat(),c);
  };
  for(const d of [-1,1]){
    for(const [h,bow,r,c] of [[.016,.013,.0038,mid],[.014,.013,.002,cut],
      [-.002,.009,.0035,light],[-.005,.003,.0025,cut],[-.007,-.002,.002,high]]){
      path(t=>{
        const x=.014+.056*t,y=h+.007*t+bow*sin(t*PI);
        const z=.113*Math.sqrt(1-(x/.103)**2-(y/.122)**2);
        return [d*x,y,z+(h>0?.009:.003)];
      },r,c);
    }
  }
  for(const [y,r,c] of [[-.049,.0035,high],[-.055,.002,cut],[-.06,.004,high]]){
    path(t=>[(t-.5)*.059,y+.004*(2*t-1)**2,.112-.014*(2*t-1)**2],r,c);
  }
  b.add(head,face,light,'raw');
  // Large ridged disc of hair behind the ears, with a beaded diadem.
  put(sphere(1,24,12),mat(0,.009,-.08,0,0,0,.173,.161,.089),cut);
  for(let i=0;i<5;i++)
    put(torus(.126+i*.01,.008,6,44),mat(0,.013,-.029-i*.008),i%2?mid:high);
  for(let i=-12;i<=12;i++){
    const a=i*.125;
    put(sphere(1,7,4),mat(.114*sin(a),.015+.097*cos(a),.076*cos(a),0,0,-a,.011,.017,.012));
    put(sphere(.007,5,3),mat(.109*sin(a),.015+.087*cos(a),.086*cos(a)),light);
  }
  for(const d of [-1,1]){
    put(sphere(1,10,6),mat(d*.103,-.023,.006,0,0,.16*d,.021,.044,.02));
    for(const [r,t] of [[.035,.008],[.022,.005]])
      put(torus(r,t,6,20),mat(d*.124,-.063,.023,0,.54*d,0,1,1.2,1));
    for(let j=0;j<14;j++){
      const a=2*j*PI/14;
      put(sphere(.007,5,3),mat(d*(.124+.03*cos(a)),-.063+.039*sin(a),.028-.017*cos(a)),light);
    }
    put(sphere(1,8,5),mat(d*.126,-.116,.022,0,0,.16*d,.014,.026,.016));
  }
  // Rest a deep triple rope on the chest and take its return around the
  // standing hip. Each line has a different fall and a raised centre cord.
  for(let j=-1;j<=1;j++){
    const near=j*.011;
    strand([[-.17*s+near,1.238,.133],[-.15*s+near,1.2,.192],
      [-.139*s+near,1.135,.241],[-.137*s+near,1.074,.234]],.005,high);
    const trail=[[.023*s+near,1.24,.139],[-.014*s+near,1.188,.21],
      [-.036*s+near,1.129,.238],[-.049*s+near,1.056,.23],
      [-.082*s+near,.986,.217],[-.132*s+near,.885,.259],
      [-.171*s+near,.751,.227],[-.24*s+near,.641,.176]];
    strand(trail,.006,j?high:mid);
    if(j===0){
      const curve=new T.CatmullRomCurve3(trail.map(p=>new T.Vector3(...p)));
      for(const v of curve.getSpacedPoints(42))gem(v.x,v.y,v.z+.003,.007);
    }
  }
  festoon(t=>[-.091*s+.089*sin((t-.5)*PI),1.257-.018*sin(PI*t),
    .095+.068*sin(PI*t)],16,.011);
  const belt=(t,y=0,z=0)=>[s*(.078+.209*sin(t)),.804+.065*sin(t)+y,.067+(.157+z)*cos(t)];
  for(let j=-1;j<=1;j++)strand(sample(20,t=>belt(3.45*(t-.5),j*.013)),.008,j?high:mid);
  for(let j=-2;j<=2;j++){
    for(let i=0;i<3;i++){
      const path=t=>belt(.54*j-.23*cos(t*PI),-.025-(.108+i*.019)*sin(PI*t),.016+i*.004);
      if(i===2)festoon(path,16,.009);
      else strand(sample(12,path),.006,i?light:mid);
    }
    gem(...belt(.54*j,-.022,.028),.019);
  }
  for(const [r,t] of [[.042,.008],[.027,.006]])
    b.add(torus(r,t,6,20),mat(.059*s,.807,.238),light);
  // Fluted waist ties. A single swept and flared sheet gives a scalloped
  // edge and distinct ridges instead of a row of separate hanging rods.
  for(const k of [-1,0,1]){
    const geo=new T.PlaneGeometry(1,1,20,18),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=i%21/10-1,v=Math.floor(i/21)/18;
      const w=.042+.026*v**4;
      const x=k?.096+.183*k+.109*k*v+.031*k*sin(2.9*PI*v):.06-.087*v;
      const y=(k?.82:.754)-v*(k?.49:.354)+.017*sin(u*9)*v**4;
      const z=(k?.093+.061*sin(v*PI):.232+.039*sin(PI*v))+.012*cos(u*14+v);
      p.setXYZ(i,s*x+u*w,y,z);
    }
    geo.computeVertexNormals();b.add(geo,null,high);
  }
  function cuff(pt,axis,r){
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...axis).normalize());
    const place=mat(...pt).multiply(new T.Matrix4().makeRotationFromQuaternion(q));
    for(let j=-1;j<=1;j++)b.add(torus(r,.009,5,20),place.clone().multiply(mat(0,0,.015*j)),j?high:mid);
  }
  if(mirror){
    cuff([-.31,1.1,.089],[-.42,-.85,.24],.074);
    cuff([.158,1.106,.123],[.6,-.65,.5],.074);
    cuff([-.262,.89,.269],[.98,-.18,.21],.048);
    cuff([.26,1.222,.314],[0,1,0],.047);
    cuff([-.185,.173,.12],[.29,1,.1],.056);cuff([.025,.17,.058],[.34,1,0],.056);
    const frame=mat(.155,1.345,.258,0,-1.238,-.061);
    b.add(sphere(1,24,8),frame.clone().multiply(mat(0,0,0,0,0,0,.096,.104,.016)),mid);
    for(const [r,t,z] of [[.101,.01,0],[.088,.004,.012],[.081,.003,.014]])
      b.add(torus(r,t,6,32),frame.clone().multiply(mat(0,0,z)),light);
    strand([[.184,1.386,.281],[.218,1.374,.295],[.228,1.304,.292],[.185,1.283,.275]],.011);
  }else{
    cuff([-.179,1.065,.115],[-.56,-.81,.24],.074);
    cuff([.321,1.078,.118],[.65,-.65,.4],.071);
    cuff([-.38,.844,.198],[-.76,-.6,.19],.054);
    cuff([.291,1.178,.297],[-.55,.73,.19],.05);
    cuff([-.047,.17,.13],[-.32,1,0],.054);cuff([-.043,.17,-.011],[.53,1,.15],.054);
    // Bird stands on the upturned palm on the viewer's right in the
    // cited photo. No speculative restoration of the broken opposite hand.
    b.add(sphere(1,16,10),mat(.218,1.31,.326,0,0,.95,.042,.074,.042),high);
    b.add(sphere(.034,12,8),mat(.168,1.37,.324),light);
    gem(.153,1.376,.354,.006,cut);
    strand([[.148,1.366,.324],[.124,1.357,.325],[.13,1.34,.325]],.009);
    for(let i=-2;i<=2;i++)strand([[.191,1.321,.368],[.243,1.31+i*.009,.362],
      [.308,1.277+i*.007,.347],[.395,1.212+i*.005,.336]],.007,i%2?mid:high);
    for(const x of [.205,.235])strand([[x,1.29,.328],[x,1.259,.332],[x-.02,1.25,.343]],.009);
  }
}

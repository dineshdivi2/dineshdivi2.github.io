// Interpretive jointed outcrops. A fractured footprint extruded through
// four erosion profiles keeps the broad faces while rounding their lips.
const {sin,cos,abs,hypot,max,min,PI}=Math;
export function granite(T,variant=0){
  const plan=[[-1,-.62],[-.72,-.99],[.32,-.97],[.91,-.68],[1,.5],[.69,.95],[-.47,1],[-.95,.7]];
  const pos=[],uv=[],colour=[],indices=[];
  const phase=variant*2.04;
  for(const [j,[height,scale]] of [[-.96,.75],[-.63,1],[.57,.96],[.94,.76]].entries()){
    for(let i=0;i<8;i++){
      const [u,v]=plan[i],a=sin(i*7+phase);
      const r=scale+.073*a+.055*cos(i*4-j+phase);
      const x=r*u+.11*height*sin(phase+.38),z=r*v-.118*height*cos(phase);
      const y=height+.08*sin(phase+i*2.3)+.13*x*cos(phase)+.087*z;
      pos.push(x,y,z);
      uv.push(3.2*(x+.42*z),2.4*(y-.46*z));
      const k=[.32,.71,.96,1.1][j]*(.92+.12*a+.08*cos(j+2*i));
      colour.push(k,k,k*.97);
      if(j){
        const p=8*j+i,q=8*j+(i+1)%8;
        indices.push(p-8,p,q,q,q-8,p-8);
      }
    }
  }
  for(let i=1;i<7;i++)indices.push(0,i,i+1,24,25+i,24+i);
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['color',colour,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(indices);
  g.computeVertexNormals();
  const shape=g.toNonIndexed(),smooth=shape.attributes.normal.clone();
  shape.computeVertexNormals();
  const normal=shape.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
  for(let i=0;i<normal.count;i++){
    v.fromBufferAttribute(normal,i).lerp(w.fromBufferAttribute(smooth,i),.54).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
  }
  return shape;
}

// Near and distant piles share three instanced fracture families. Restrict
// exposed dimensions in metres; build up the hill with smaller joint blocks.
export function outcrops(T,kit,mats,soil){
  let seed=1357;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const families=Array.from({length:3},()=>({matrix:[],colour:[]}));
  const tints=['#bd947a','#c5936f','#c89f7f','#a4785d','#956652','#d3a17c'];
  function block(x,y,z,w,h,d,axis,tilt){
    const f=families[Math.floor(3*rand())];
    f.matrix.push(kit.mat(x,y,z,tilt*.48,-axis+(rand()<.5?PI:0),tilt,w,h,d));
    f.colour.push(new T.Color(tints[Math.floor(tints.length*rand())]));
  }
  function spur(cx,cz,size,axis,grade,far){
    const c=cos(axis),s=sin(axis);
    const pitch=far?6.8:4.5;
    const rows=far?3:2;
    for(let j=-rows;j<=rows;j++){
      const v=(j+.63*rand())*pitch*.82;
      for(let u=-size*1.75+rand()*pitch;u<size*1.75;u+=pitch*(.76+.36*rand())){
        const x=cx+c*u-s*v,z=cz+s*u+c*v;
        const y=grade(x,z);
        if(y==null)continue;
        const crest=1-hypot(u/(size*1.85),v/(pitch*(rows+.4)))+.12*sin(x*.26+z*.2);
        if(crest<-.13 || rand()<.09)continue;
        const mass=min(1.08,max(.13,.33+crest+.23*(rand()-.5)));
        const w=pitch*mass*(.49+.27*rand()),d=pitch*mass*(.36+.16*rand());
        const rise=mass*mass*size*(.49+rand()*.5);
        const joint=axis+.24*(rand()-.5);
        let top=y-min(w*.64,rise*.61);
        for(let k=0;k<5 && top<y+rise*.77;k++){
          const a=1-.097*k,h=a*w*(.29+.47*rand());
          block(x+.18*k*s,top+h,z-.18*k*c,w*a,h,d*a,joint,.17*rand()-.085);
          top+=1.72*h;
        }
        if(crest>.53)continue;
        // Angular fragments and detached plates spread out at the toe.
        for(let k=0;k<(far?1:3);k++){
          const r=.24+.69*rand(),dx=(rand()-.5)*pitch*1.8,dz=(rand()-.5)*pitch*1.8;
          const h=grade(x+dx,z+dz);
          if(h!=null)block(x+dx,h+.08*r,z+dz,r,r*(.3+.45*rand()),.78*r,joint+rand(),.73*rand()-.4);
        }
      }
    }
  }
  for(let i=0;i<34;i++){
    const a=rand()*2*PI,r=85+rand()*66;
    spur(r*cos(a),r*sin(a),5+rand()*5,1.14+.56*sin(3*a),soil,false);
  }
  return (group,yAt,occupied)=>{
    const grade=(x,z)=>occupied(true,x,z,6)?null:yAt(x,z);
    for(const [x,z,size,axis] of [[-266,32,17,.3],[-237,-193,12,.5],[2,-251,14,1.5],
      [168,-86,12,-.31],[272,-163,15,.6],[-356,142,19,-.8],[237,194,13,.5],
      [-238,-354,25,.58],[200,-346,22,-.31],[396,68,22,.34]])
      spur(x,z,size,axis,grade,true);
    families.forEach(({matrix,colour},i)=>{
      if(matrix.length)group.add(kit.instanced(granite(T,i),mats.earth,'landscape',matrix,colour));
    });
  };
}

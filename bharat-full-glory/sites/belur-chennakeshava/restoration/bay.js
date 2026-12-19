// The Blender bake stores millimetres in a lossless 8-bit elevation.
// Decode once, before assembly. The synchronous procedural portal remains
// available for offline checks or a failed image request.
export async function loadBay(){
  const img=new Image();
  img.src=new URL('../east-relief.webp'+(window.HAMPI_VERSION_QUERY||''),import.meta.url).href;
  await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;
  if(w!==832 || h!==1296) throw Error('Unexpected relief size');
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  return {w,h,data:ctx.getImageData(0,0,w,h).data};
}

// The survey identifies a projecting Garuda panel below Narasimha (1919,
// pp. on the east doorway, Plate VII). The offsets, reveals and profiles
// below are model choices. The Blender file uses the same local metre frame.
function projection(x,y){
  // Keep the wing tips, plinth and figure on one projecting block. Ramp it
  // back into the lintel behind the separate lip and the upper moulding.
  const edge=Math.min(.621-Math.abs(x),y-3.38,3.91-y);
  return .082*Math.max(0,Math.min(1,edge/.065));
}

// Carry the stone through the depth of the reveal with mitred corners.
// Unlike a displaced front, this profile can turn back under a projecting
// bead. The narrowest return clears the raised wooden stiles at x=±.953.
function reveal(THREE){
  const profile=[
    [.982,.766],[.971,.777],[.968,.811],[.975,.818],
    [.975,.831],[.965,.833],[.959,.840],[.959,.861],
    [.964,.867],[.975,.870],[.975,.878],[.967,.881],
    [.964,.888],[.964,.899],[.970,.903],[.979,.903],
    [.985,.932],[.982,.954],[.964,.963],[.956,.969],
    [.946,.970],[.935,.976],[.931,.984],[.934,.993],
    [.950,.999],[.962,1.001],[.962,1.012],[.954,1.014],
    [.949,1.022],[.949,1.033],[.953,1.040],[.961,1.044],
    [.973,1.044],[.989,1.038],[.997,1.016]
  ];
  const positions=[],uv=[];
  const corners=([x,z])=>[[-x,0,z],[-x,2.14+x,z],[x,2.14+x,z],[x,0,z]];
  let distance=0;
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i];
    const next=distance+Math.hypot(b[0]-a[0],b[1]-a[1]);
    const start=corners(a),end=corners(b);
    for(let k=0;k<3;k++){
      const p=start[k],q=start[k+1],r=end[k],s=end[k+1];
      const along=point=>point[k===1?0:1];
      positions.push(...p,...q,...r,...r,...q,...s);
      uv.push(along(p),distance,along(q),distance,along(r),next,
        along(r),next,along(q),distance,along(s),next);
    }
    distance=next;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  return geo;
}

export function carvedBay(ctx,g,BM,M,bake){
  const {THREE,kit,mats}=ctx;
  const {w,h,data}=bake;
  const N=w*h, albedo=new Uint8Array(N*4),normals=new Uint8Array(N*4),orm=new Uint8Array(N*4);
  const grain=BM.soap.map.image;
  const scale=.80; // mm of relief per Blender depth unit in this interpretation
  const sx=scale*w/(2*3360), sy=scale*h/(2*5220);
  const relief=new Uint8Array(N);
  for(let i=0;i<N;i++) relief[i]=data[4*i];
  // Rounded crests, darker valleys and rubbed high points near the hands.
  // These are material hypotheses. Lighting is computed at runtime.
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=x+y*w, k=i*4;
    const z=relief[i], u=Math.abs(x/w-.5)*3.36,v=5.22*(1-y/h);
    const grainIndex=4*((x%grain.width)+(y%grain.height)*grain.width);
    const noise=(grain.data[grainIndex]-142)/85;
    // Average across the ridge as well as along it so sub-centimetre
    // changes in the carved profile catch a continuous grazing highlight.
    const left=x?i-1:i,right=x<w-1?i+1:i;
    const up=y?-w:0,down=y<h-1?w:0;
    const dx=(2*(relief[right]-relief[left])+relief[right+up]-relief[left+up]
      +relief[right+down]-relief[left+down])*.25;
    const dy=(2*(relief[i+down]-relief[i+up])+relief[left+down]-relief[left+up]
      +relief[right+down]-relief[right+up])*.25;
    let occlusion=0;
    for(const d of [3,11,26]){
      for(const offset of [d,-d,d*w,-d*w]){
        if((offset===d && x+d>=w) || (offset===-d && x<d))continue;
        occlusion+=Math.max(0,Math.min(1,((relief[i+offset]||0)-z)/(6*d)));
      }
    }
    const cavity=Math.min(.76,occlusion*.094);
    // Dust follows upward turns of the relief. At hand height only
    // the exposed ridges receive polish, leaving recessed stone matte.
    const ledge=Math.max(0,Math.min(1,dy*.18))*(1-cavity);
    const baseDust=Math.max(0,1-v/.39)+ledge*.34;
    const contact=Math.max(0,1-Math.abs(v-1.21)/.87)*Math.max(0,1-Math.abs(u-1)/.17);
    const exposed=Math.min(z/118,1);
    const stipple=((Math.imul(i^i>>>12,1597334677)>>>16)/65535-.5);
    const seam=Math.sin(.028*x+.012*y+2.1*Math.sin(y*.014)+noise*.45);
    const vein=Math.pow(Math.max(0,seam),16)*.064;
    const rubbed=contact*exposed*(1-cavity);
    const tone=.695+.31*exposed+.22*noise+.065*stipple-.48*cavity-.09*rubbed+vein;
    albedo.set([130*tone+14*baseDust,135*tone+9*baseDust,133*tone+4*baseDust,255],k);
    // Object-space normal maps replace the geometric normal. Include the
    // slope of the projecting panel and match slopes to the depth scale.
    const side=(x/w-.5)*3.36;
    const ax=projection(side-.005,v)-projection(side+.005,v);
    const ay=projection(side,v-.005)-projection(side,v+.005);
    const nx=-dx*sx+ax*100+noise*.09+stipple*.16,ny=dy*sy+ay*100-noise*.05-stipple*.09;
    const l=127/Math.hypot(1,nx,ny);
    normals.set([128+l*nx,128+l*ny,128+l,255],k);
    orm.set([255*(1-cavity),201-51*exposed-61*rubbed+24*cavity+10*baseDust,0,255],k);
  }
  function tex(bytes,color=false){
    const t=new THREE.DataTexture(bytes,w,h);
    if(color)t.colorSpace=THREE.SRGBColorSpace;
    t.generateMipmaps=true;
    t.anisotropy=4;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    return t;
  }
  const packed=tex(orm);
  const mat=new THREE.MeshStandardMaterial({map:tex(albedo,true),normalMap:tex(normals),
    normalMapType:THREE.ObjectSpaceNormalMap,aoMap:packed,roughnessMap:packed});
  // Local normals are expressed in the portal's own frame. Keep M on the mesh.
  // Low pass the displacement before sampling the coarser mesh. Small
  // ridges stay in the normals so they don't shear into spikes at grazing angles.
  const weights=[1,2,3,4,5,4,3,2,1];
  const points=[],uv=[],tri=[];
  function section(x0,x1,y0,y1,nx,ny){
    const base=points.length/3;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const x=x0+(x1-x0)*i/nx, y=y0+(y1-y0)*j/ny;
      const u=x/3.36+.5,v=1-y/5.22;
      const p=Math.round(u*(w-1))+w*Math.round(v*(h-1));
      let sum=0;
      for(let a=-4;a<=4;a++) for(let b=-4;b<=4;b++)
        sum+=weights[a+4]*weights[b+4]*(relief[p+a+b*w]||0);
      const bevel=Math.min(1,Math.max(0,Math.min(1.68-Math.abs(x),5.22-y,y,Math.max(Math.abs(x)-.98,y-3.12))/.035));
      points.push(x,y,1.012+projection(x,y)+bevel*sum*scale/625000);
      uv.push(u,v);
      if(i&&j){
        const t=base+j*(nx+1)+i;
        tri.push(t-nx-2,t-nx-1,t,t-nx-2,t,t-1);
      }
    }
  }
  for(const d of [-1,1])section(d<0?-1.68:.98,d<0?-.98:1.68,0,3.12,35,156);
  section(-1.68,1.68,3.12,5.22,168,105);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const face=kit.mesh(geo,mat,'main-temple');
  face.applyMatrix4(M);
  face.userData.detail='east';
  g.add(face);
  const slab=kit.builder(),wood=kit.builder(),metal=kit.builder(),posts=kit.builder();
  const {box,mat:at}=kit;
  const put=(b,geo,m,col)=>b.add(geo,M.clone().multiply(m),col);
  slab.add(reveal(THREE),M,'#aba997','raw');
  // Two deeply turned engaged jambs in the modern east photograph.
  // Retain the baked jamb figures outside their shafts. The stone courses
  // return across the caps into a stepped lintel carrying the central panel.
  const profile=[[.162,.658],[.162,.735],[.126,.763],[.127,.8],
    [.144,.809],[.142,.848],[.112,.868],[.117,.918],[.131,.944],
    [.149,1.07],[.155,1.164],[.169,1.172],[.169,1.208],[.148,1.228],
    [.143,1.27],[.163,1.283],[.164,1.315],[.12,1.332],[.116,1.397],
    [.127,1.461],[.124,1.896],[.147,1.95],[.151,1.993],[.143,2.001],
    [.147,2.038],[.159,2.041],[.159,2.076],[.118,2.092],[.118,2.147],
    [.142,2.156],[.144,2.183],[.12,2.196],[.119,2.238],[.154,2.263],
    [.157,2.291],[.119,2.304],[.114,2.358],[.129,2.416],[.154,2.471],
    [.158,2.51],[.132,2.534],[.119,2.571],[.12,2.694],[.14,2.757],
    [.162,2.805],[.175,2.831],[.176,2.878],[.158,2.889],[.152,2.911],
    [.171,2.922],[.176,2.956],[.135,2.968],[.129,3.003],[.146,3.042],
    [.201,3.068],[.204,3.12]];
  for(const d of [-1,1]){
    put(posts,kit.lathe(profile,34),at(d*1.191,0,1.147),'#dcd8ce');
    for(const [w,y,h,front] of [[.391,.076,.152,1.366],[.34,.386,.468,1.307],
      [.383,.641,.054,1.354],[.428,3.164,.088,1.36],[.495,3.233,.05,1.436],
      [.523,3.282,.048,1.41],[.59,3.342,.072,1.49],[.572,3.396,.036,1.45]])
      put(posts,box(w,h,front-.991),at(d*1.191,y,(front+.991)/2),'#e5dfce');
  }
  for(const [y,h,front] of [[3.143,.038,1.144],[3.181,.033,1.185],
    [3.236,.071,1.242],[3.291,.033,1.273],[3.335,.052,1.322]])
    put(posts,box(1.989,h,front-.99),at(0,y,(front+.99)/2),'#e0ddce');
  for(let j=-17;j<=17;j++)
    put(posts,kit.sphere(.026,7,4),at(j*.053,3.231,1.242),'#fff8e4');
  // Separate bearing courses under the projected relief. Overhanging
  // throats cast genuine shadows below the winged figure at an oblique view.
  for(const [width,y,height,front,colour] of [
    [1.052,3.357,.036,1.103,'#999885'],
    [1.108,3.388,.026,1.131,'#bdbcae'],
    [1.080,3.411,.020,1.115,'#8e9084'],
    [1.134,3.434,.026,1.158,'#bcb9a7'],
  ]){
    put(slab,box(width,height,front-.99),at(0,y,(front+.99)/2),colour);
  }
  for(const d of [-1,1]){
    put(slab,box(.70,3.12,.58),at(d*1.33,1.56,.72),'#b6b5a7');
    for(let j=0;j<5;j++){
      put(wood,box(.194,3.14,.14),at(d*(.098+j*.196),1.57,.69),['#d9c4ae','#e2cdb6','#cdb39d'][j%3]);
    }
    for(let j=0;j<5;j++){
      put(wood,box(.969,.078,.072),at(.49*d,.135+j*.702,.789),'#a88d77');
      for(let k=0;k<6;k++)put(metal,kit.sphere(.021,8,6),at(d*(.09+k*.16),.135+j*.702,.824),'#736153');
    }
    for(const x of [.054,.914])put(wood,box(.078,3.12,.058),at(x*d,1.56,.792),'#b5a592');
    for(let j=0;j<4;j++){
      const y=.488+j*.702;
      put(wood,box(.69,.52,.042),at(.49*d,y,.767),'#e1cbb3');
      for(const side of [-1,1]){
        put(wood,box(.702,.018,.02),at(.49*d,y+side*.25,.797),'#f0dbbd');
        put(wood,box(.018,.49,.02),at(.49*d+side*.339,y,.797),'#f0dbbd');
      }
    }
    // Shallow chip-carved petals and a turned boss on each leaf. Designed ornament.
    for(let row=0;row<4;row++){
      const cx=.49*d,cy=.488+row*.702;
      const n=row%2?12:8;
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n, x=Math.cos(a),y=Math.sin(a);
        const petal=new THREE.SphereGeometry(1,8,5);
        const p=petal.attributes.position;
        for(let k=0;k<p.count;k++){
          const u=p.getX(k),v=p.getY(k);
          p.setXYZ(k,u,v*(1-.55*u),p.getZ(k)*(1-Math.abs(v)*.36));
        }
        petal.computeVertexNormals();
        put(wood,petal,at(cx+x*.101,cy+y*.101,.791,0,0,a,.077,.265/n,.017),'#d8bd96');
      }
      for(const r of [.041,.19])put(wood,kit.torus(r,.008,5,32),at(cx,cy,.794),'#efccaa');
      put(wood,kit.sphere(.031,12,6),at(cx,cy,.788,0,0,0,1,1,.65),'#f0c895');
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      put(metal,kit.sphere(.013,6,4),at(d*.151+.058*Math.cos(a),1.54+.058*Math.sin(a),.832),'#937245');
    }
    put(metal,kit.sphere(.047,12,8),at(.151*d,1.54,.84),'#a48655');
    put(metal,kit.torus(.079,.013,7,24),at(.151*d,1.463,.878,-.18),'#b9a06a');
  }
  put(slab,box(3.36,2.1,.58),at(0,4.17,.72),'#b6b5a7');
  for(const [width,y,depth] of [[3.42,5.231,.82],[3.56,5.298,1.01],[3.66,5.369,1.18]])
    put(slab,box(width,.069,depth),at(0,y,.67),'#c7c3b5');
  const hardware=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.59,roughness:.49});
  const darkWood=mats.timber.clone();
  darkWood.color.set('#b6cfda');
  for(const [b,m] of [[slab,BM.soap],[posts,BM.carved],[wood,darkWood],[metal,hardware]]){
    const mesh=kit.mesh(b.build(),m,'main-temple');
    mesh.userData.detail='east';
    g.add(mesh);
  }
}

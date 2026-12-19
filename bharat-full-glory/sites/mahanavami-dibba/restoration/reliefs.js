// Subject-level study only. IDs refer to model surfaces, never accession numbers.
// See docs/HAMPI_RELIEFS.md for sources, omissions and the coordinate convention.
// The fallback atlas differs in slots 4 and 5. Never substitute its archer and
// warrior for a dancer and horse when the Blender bake is unavailable.
const baked = { elephant:0, horse:1, pair:2, drum:3, dancer:4, horseBack:5, elephantBack:6, people:7 };
const fallback = { ...baked, dancer:2, horseBack:1 };

// All exact sequences are authored. For each side the rows run from top to bottom.
const programs = {
  west: [
    'people dancer people pair', 'dancer drum pair people drum',
    'horse horse people horse', 'pair dancer drum pair drum', 'elephant elephant people',
  ],
  east: [
    'people pair people drum', 'horseBack horseBack people',
    'pair drum dancer people', 'elephantBack people elephantBack', 'horse people horse horse',
  ],
  north: [
    'drum dancer pair dancer', 'people horse horse people elephant',
    'elephantBack elephantBack people', 'people pair dancer drum dancer', 'horseBack people horseBack horseBack',
  ],
  south: [
    'people pair drum pair', 'people horseBack people horse',
    'dancer dancer drum pair people', 'people drum pair pair',
  ],
  // Selective reading of Berkeley ORIAS notes 9–10. Omitted subjects are
  // explicitly recorded in the exported inventory instead of fake stand-ins.
  southStudy: ['elephant', 'drum pair dancer', 'horse horse people'],
  chamberNorth: ['people pair people drum dancer pair', 'horse horse people elephant people horse', 'pair drum dancer dancer drum pair'],
  chamberSouth: ['dancer drum pair people pair dancer', 'elephantBack people horseBack horseBack people elephantBack', 'people pair drum dancer people pair'],
  parapetNorth: ['horse horse people elephant horse people'],
  parapetSouth: ['elephantBack elephantBack people horseBack horseBack people'],
  landingNorth: ['elephant horse horse people pair drum dancer', 'horse horse people elephant elephant people'],
  landingSouth: ['pair dancer drum people horseBack horseBack elephantBack elephantBack', 'people dancer pair drum dancer pair'],
};

export function reliefBand(region, row, width, height, hasBake, sculpt = false) {
  const subjects = programs[region][row].split(' ');
  const count = Math.max(1, Math.round(width / height));
  const atlas = hasBake ? baked : fallback;
  const key = region + '-' + (row + 1);
  const panels = Array.from({ length: count }, (_, i) => {
    const subject = subjects[i % subjects.length];
    const slot = atlas[subject];
    return {
      key: key + '-' + String(i + 1).padStart(3, '0'),
      subject: Object.keys(baked)[slot], slot,
    };
  });
  return {
    key, width, height, sculpt, panels,
    course: region.startsWith('parapet') ? 'coping' : region.startsWith('landing') ? (row ? 'return' : 'front')
      : region.startsWith('chamber') ? 'interior'
      : region==='southStudy' ? (row===2 ? 'base' : 'lower')
      : ['upper','upper','middle','middle','lower'][row],
    register: row+1,
    source: region === 'southStudy' ? 'illustrative extension' : region.startsWith('chamber') ? 'ASI-chamber' : 'ASI-platform',
    confidence: 'artistic',
    omitted: region === 'southStudy' ? [[], ['camels'], ['trainers and soldiers as distinct figures']][row] : [],
  };
}

// Each panel gets a full atlas cell. Duplicate the two edge vertices at each
// join so UV jumps do not interpolate across unrelated motifs. Keep a single
// buffer per band, merged with the other bands by the restoration kit.
export function reliefGeometry(T, band, heightAt) {
  const { width, height, panels, sculpt } = band;
  // Sample the landing more finely along the profile. Thin out quiet
  // stretches of the bed while keeping both rows at every silhouette.
  const segments = sculpt ? 69 : 1;
  const positions = [], uv = [], indices = [];
  for (const [j, panel] of panels.entries()) {
    let previous=[];
    for (let y = 0; y <= segments; y++) {
      const v=y/segments, row=[];
      const u=x=>(panel.slot + (.5 + x/segments*191)/192)/8;
      const depths=Array.from({length:segments+1},(_,x)=>sculpt ? heightAt(u(x),v) : 0);
      for(let x=0;x<=segments;x++){
        if(x>1 && x<segments-1 && x%5 &&
           depths[x-1]===depths[x] && depths[x]===depths[x+1])continue;
        const s=x/segments;
        // Lower the backing just behind the figures, easing up at the frame.
        const recess=sculpt ? .008*Math.min(1,Math.max(0,Math.min(v,1-v,s,1-s)*20-1)) : 0;
        row.push({x,k:positions.length/3});
        positions.push(((j+s)/panels.length-.5)*width,(v-.5)*height,depths[x]-recess);
        uv.push(u(x)*6.4,v*.8);
      }
      // Join two irregular rows without T junctions. Always advance on
      // the side with the nearest next sample in panel coordinates.
      if(y){
        let a=0,b=0;
        while(a<previous.length-1 || b<row.length-1){
          const lo=previous[a].k,hi=row[b].k;
          if(b===row.length-1 || (a<previous.length-1 && previous[a+1].x<=row[b+1].x))
            indices.push(lo,previous[++a].k,hi);
          else indices.push(lo,row[++b].k,hi);
        }
      }
      previous=row;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Four registers left of the stair in the ORIAS south-wall photograph.
// Authored low relief in a 1000 x 180 design frame per register. Nothing
// is sampled from an image at runtime. See docs/HAMPI_RELIEFS.md.
const studyRows = [
  ['elephants', [0,102,578,1000]],
  ['performers and camels', [0,118,319,777,1000]],
  ['horses and people', [0,220,517,734,1000]],
  ['hunter and two dogs', [0,274,498,771,1000]],
];

// Sample at four times the mesh frequency. A single tangent normal atlas
// carries smaller incisions. Rows have independent UVs and quiet margins.
const cols=152, rows=26, nx=cols*4, ny=rows*4, pitch=nx+1;
export function southNormals(T) {
  const t=new T.DataTexture(new Uint8Array(pitch*(ny+1)*4*4),pitch,(ny+1)*4);
  t.name='South staircase · fine carving';
  t.channel=1;
  t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.needsUpdate=true;
  return t;
}

export function southRelief(T,row,width,height,atlas) {
  const [subject, joints] = studyRows[row];
  // Deposit tapered strokes into a common relief. The union keeps legs,
  // harnesses and garments in the stone even when seen nearly edge on.
  const field=new Float32Array(pitch*(ny+1));
  function carve(z,...path){
    for(let i=3;i<path.length;i+=3){
      const x=path[i-3],y=path[i-2],r=path[i-1];
      const dx=path[i]-x,dy=path[i+1]-y,dr=path[i+2]-r;
      const pad=Math.max(r,r+dr)+4;
      const x0=Math.max(0, Math.floor((x+Math.min(0,dx)-pad)*nx/1000));
      const x1=Math.min(nx, Math.ceil((x+Math.max(0,dx)+pad)*nx/1000));
      const y0=Math.max(0, Math.floor((y+Math.min(0,dy)-pad)*ny/180));
      const y1=Math.min(ny, Math.ceil((y+Math.max(0,dy)+pad)*ny/180));
      for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
        const a=u*1000/nx-x,b=v*180/ny-y;
        const t=Math.max(0,Math.min(1,(a*dx+b*dy)/(dx*dx+dy*dy||1)));
        const d=Math.hypot(a-t*dx,b-t*dy)/(r+t*dr+2);
        const k=v*(nx+1)+u;
        if(d<1)field[k]=Math.max(field[k],z*Math.sqrt(1-d*d));
      }
    }
  }
  // Positive x points to the stair. Coordinates are authored within the
  // visible stone run. They are neither world measurements nor texture pixels.
  function stroke(x,y,s,flip=1){
    return (z,...p)=>carve(z,...p.map((n,i)=>i%3===0?x+n*s*flip:i%3===1?y+n*s:n*s));
  }
  function person(x,y,s,role,flip=1){
    const line=stroke(x,y,s,flip), dancing=role==='dance'||role==='drum';
    const mounted=role==='rider', hunt=role==='hunter';
    // Cheek, neck, hair, projecting nose, earring and high conical cap.
    line(21,1,103,9,0,126,12);
    line(28,-3,133,14,5,124,10);
    line(30,7,130,4,14,124,2);
    line(31,-7,128,4,-6,114,3);
    if(dancing)line(28,-4,142,13,-14,165,2);
    if(hunt)line(24,-10,138,8,-18,145,9);
    line(24,0,98,19,-4,72,11,-6,56,15);
    line(29,-11,109,3,1,96,4,13,106,2);
    if(mounted){
      line(32,-6,56,11,30,50,9,24,18,6,36,15,3);
      line(29,10,100,8,23,78,6,44,81,4);
      line(31,42,80,3,58,77,2,73,83,1);
      return;
    }
    line(17,-12,50,10,-29,26,7,dancing?-12:-40,10,5,dancing?-3:-29,8,4);
    line(26,5,50,11,24,32,8,17,10,6,29,7,4);
    line(25,-5,68,13,-5,50,dancing?25:18);
    line(29,-17,70,3,10,66,3,20,56,2);
    line(28,-6,65,3,-14,37,2);
    line(28,-2,65,3,4,38,2);
    line(21,-14,99,8,-33,80,6,-46,dancing?112:61,5);
    line(26,12,99,8,34,hunt?101:83,6,45,hunt?101:dancing?125:71,5);
    if(dancing){
      line(29,45,122,5,44,129,5,38,135,2);
      line(26,-46,111,5,-45,119,4,-39,124,1);
    }
    if(role==='drum'){
      line(31,-29,89,14,15,80,15);
      for(const p of [-25,8])line(34,p,73,2,p+5,97,2);
    }
  }
  function animal(x,s,kind,stride=1){
    const line=stroke(x,0,s), elephant=kind==='elephant',camel=kind==='camel';
    const leg=elephant?12:camel?6:7;
    for(const p of [40,121]){
      const step=(p<80?1:-1)*stride;
      line(16,p,72,leg+3,p-11*step,40,leg*.8,p-25*step,12,leg*.7);
      line(25,p,75,leg+4,p+15*step,42,leg,p+15*step,12,leg*.8,p+15*step+8,10,leg*.65);
      line(19,p-25*step,12,leg*.7,p-25*step+8,10,leg*.6);
      if(elephant)line(29,p+15*step-12,22,2,p+15*step+12,22,2);
    }
    line(26,41,80,elephant?35:22,87,84,elephant?41:19,120,82,elephant?36:24);
    line(16,28,90,5,15,79,3,8,45,elephant||camel?3:9,-1,31,3);
    if(elephant){
      line(32,133,94,26,154,105,24);
      line(26,165,95,11,176,50,8,188,42,6,199,54,3);
      line(37,133,112,12,134,81,16);
      line(35,157,101,3,160,102,2);
      line(32,156,85,5,187,72,2);
      line(33,56,115,3,61,72,4,101,70,4,108,118,3);
      for(let u=66;u<102;u+=10)line(31,u,70,2,u,63,2);
    }else{
      const h=camel?148:121;
      line(23,119,88,17,139,camel?86:110,camel?8:15,148,h,10,168,h-9,8);
      line(28,144,h+3,5,141,h+15,1);
      line(27,155,h,2,156,h,2);
      if(camel){
        line(26,49,94,13,72,120,18,96,94,14);
        line(29,160,149,2,163,130,2,147,109,1,121,94,2);
        line(29,51,112,4,60,79,3,85,77,3,95,108,3);
      }
      else{
        line(29,121,101,4,132,128,5,146,129,2);
        line(30,162,121,2,159,108,2,110,94,2);
        line(30,52,98,4,57,71,4,103,74,4,105,99,3);
      }
    }
  }
  function hound(x,y,s,stride){
    const line=stroke(x,y,s);
    line(21,36,60,12,68,62,7,102,60,15,126,83,8,146,81,4);
    line(25,124,85,4,114,92,1);
    line(16,31,63,4,9,82,3,0,71,2);
    line(25,40,55,7,25,33,4,9,19,2);
    line(16,44,54,6,55,34,4,46,12,2);
    line(25,104,56,7,129,37,4,138,stride?45:15,2);
    line(16,98,54,7,99,33,4,87,16,2);
  }
  if(row===0){
    animal(131,1.14,'elephant'); person(232,102,.47,'rider');
    person(422,6,.72,'attendant');
    animal(605,1.16,'elephant',-1); person(705,103,.46,'rider');
    person(927,6,.72,'attendant',-1);
  }else if(row===1){
    person(56,4,.94,'dance'); person(164,4,.96,'drum',-1);
    person(263,5,.92,'dance'); person(409,4,.98,'drum'); person(532,5,.97,'dance',-1);
    animal(592,.99,'camel'); animal(800,1,'camel',-1);
  }else if(row===2){
    person(44,4,.84,'attendant'); person(133,4,.82,'attendant',-1);
    for(const x of [219,370]){
      animal(x,.78,'horse',x===219?1:-1); person(x+57,38,.78,'rider');
    }
    person(560,4,.7,'attendant'); animal(602,.87,'horse');
    person(775,4,.7,'attendant',-1); animal(811,.99,'horse',-1);
  }else{
    person(116,5,1.08,'hunter'); hound(229,6,1.06,true); hound(396,17,.93,false);
  }

  // Use a small box filter for the geometric silhouette. Add only a fraction
  // of the full slope to avoid doubling the broad form in the normal map.
  if(atlas){
    const bytes=atlas.image.data;
    const sx=nx/(2000*width),sy=ny/(2000*height);
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
      const i=y*pitch+x, k=(row*pitch*(ny+1)+i)*4;
      const hash=Math.imul(i+row*397,1597334677);
      const grain=((Math.imul(hash^(hash>>>13),2246822519)>>>16)/65535-.5)*.14;
      const dx=(x&&x<nx?(field[i-1]-field[i+1])*sx*.58:0)+grain;
      const dy=(y&&y<ny?(field[i-pitch]-field[i+pitch])*sy*.58:0)-grain;
      const scale=127/Math.sqrt(1+dx*dx+dy*dy);
      bytes[k]=128+dx*scale; bytes[k+1]=128+dy*scale;
      bytes[k+2]=128+scale; bytes[k+3]=255;
    }
  }
  function sample(x,y){
    const i=Math.round(x*nx/1000)+y*4*pitch;
    let sum=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)sum+=field[i+a*pitch+b];
    return sum/9;
  }
  const pos=[],uv=[],indices=[];
  // Separate stones, each with a bevel down to the joint. A 3 mm reveal
  // exposes the continuous masonry behind. Vary edges by less than 2 mm.
  for(let i=1;i<joints.length;i++){
    const l=joints[i-1], r=joints[i], n=Math.round((r-l)*cols/1000);
    const stride=n+1;
    for(let v=0;v<=rows;v++)for(let u=0;u<=n;u++){
      const k=pos.length/3, a=u/n,b=v/rows, x=l+(r-l)*a;
      const edge=Math.min(u,n-u,v,rows-v);
      const h=edge?sample(x,v):0;
      const wear=(1+.68*Math.sin(5.1*k+i*17)+.32*Math.sin(.61*k))* .0009;
      const px=(x/1000-.5)*width+(.5-a)*.003, py=(b-.5)*(height-.003);
      const depth=edge===0?-.009-wear:.0015*Math.sin(i+row*2.3)+h*.001-(edge===1?wear:0);
      pos.push(px,py,depth);
      uv.push((.5+x*nx/1000)/pitch,(row+(.5+b*ny)/(ny+1))/4);
      if(u&&v) indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return {g,subject,joints:joints.map(x=>x*width/1000)};
}

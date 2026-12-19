// The platform as built, and the arena around it, c.1520.
//
// The drone scan shows a ruin: broken edges, rubble, lost facing. In the 1520
// and festival views the app fades the scan out and these elements stand
// in its place.
//
// rebuilt-platform: clean stone fitted to the scan. Tier outlines, ledge
//   heights and the west stair come from cross-sections measured on the scan
//   (sites/mahanavami-dibba/docs/REFERENCE.md "Rebuilt platform"). Mouldings, block sizes and the
//   frieze drawings are designed. The west stair block is tinted as the finer
//   chloritic schist of the final building phase; the rest as granite.
// stair-procession: illustrative panels indexed by wall and register.
// arena-enclosure: the things Paes names around the open space: the wall with
//   battlements and lamps, the gate with its tower, the low verandahs, and the
//   flagstone terrace under the platform. Their positions and sizes are designed.

import { groundOffset,HAMPI } from '../../../src/restoration/ground.js';
import { friezeHeight } from '../../../src/restoration/textures.js';
import { newGroup, flower } from './architecture.js';
import { reliefBand, reliefGeometry, southRelief, southNormals } from './reliefs.js';

const GRANITE = '#d9cbb2'; // fresh dressed granite, warm grey-buff (designed)
const GRANITE_DARK = '#c4b59b';
const SCHIST = '#8f9c8e'; // grey-green chloritic schist (designed shade)
const SCHIST_DARK = '#7d8a7d';
const PAVING = '#e6dcc8'; // flagstones, a little paler than the walls (designed)
const BAND_H = 0.8; // frieze band height = the frieze texture's v tile

// Top rectangle and tiers, measured from the scan (metres, site frame).
export const PLATFORM = {
  x0: -18, x1: 17, z0: -17, z1: 17,
  // o: how far the tier steps out beyond the top edge; bands: frieze band tops.
  tiers: [
    { o: 0, top: 0, bot: -2.2, bands: [-0.45, -1.3] },
    { o: 1.6, top: -2.2, bot: -4.8, bands: [-2.75, -3.6] },
    { o: 2.8, top: -4.8, bot: -6.3, bands: [-5.15] },
    { o: 4.0, top: -6.3, bot: -7.6, bands: [] },
  ],
  // West stair: a straight flight in the middle between two landing terraces.
  stair: { footX: -27.6, headX: -18, z0: -2.5, z1: 1.5, steps: 38 },
  flank: { x0: -26.4, x1: -21.6, z0: -8, z1: 8, top: -4.6 },
};

// A separate pick target and confidence tint for the designed reliefs.
export function buildStairProcession({ THREE, kit, mats, L }) {
  const id = 'stair-procession';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const P = PLATFORM, F = P.flank, S = P.stair;
  const ground = L.groundY;
  const fw = F.x1 - F.x0;
  const fcx = (F.x0 + F.x1) / 2;
  const halves = [[F.z0, S.z0], [S.z1, F.z1]];
  const cut = kit.builder();
  const frieze = kit.builder();
  const height=L.relief?applyBake(THREE,mats.frieze,L.relief):friezeHeight;
  const inventory = [];
  function band(region, row, width, x, top, z, yaw, color, h = BAND_H, sculpt = false) {
    const record = reliefBand(region, row, width, h, !!L.relief, sculpt);
    inventory.push({ ...record, x, top, z, yaw });
    const geometry = reliefGeometry(THREE, record, height);
    frieze.add(geometry, mat(x, top - h / 2, z, 0, yaw), color, 'raw');
  }
  let row = 0;
  for (const t of P.tiers) {
    const w = P.x1 - P.x0 + 2*t.o, d = P.z1 - P.z0 + 2*t.o;
    const cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2;
    for (const y of t.bands) {
      band('north', row, w, cx, y, P.z0-t.o-.012, Math.PI, GRANITE);
      band('east', row, d, P.x1+t.o+.012, y, cz, Math.PI/2, GRANITE);
      band('west', row, d, P.x0-t.o-(t.o ? .07 : .012), y, cz, -Math.PI/2, t.o ? SCHIST : GRANITE);
      if (row < 4) band('south', row, w, cx, y, P.z1+t.o+.012, 0, GRANITE);
      row++;
    }
  }
  // South stair. Fit the four selected subjects between the model's projecting
  // mouldings. These elevations and the extension around the stair are design.
  const first = P.tiers[2], base = P.tiers[3];
  const southZ = P.z1 + first.o + .012;
  const stairLeft=3.3, stairRight=7.2, studyWidth=2.15, studyLeft=stairLeft-studyWidth;
  const study=kit.builder(), courses=[], atlas=southNormals(THREE);
  function course(row,top,h,z) {
    const {g:geometry,subject,joints}=southRelief(THREE,row,studyWidth,h,atlas);
    const x=stairLeft-studyWidth/2;
    study.add(geometry,mat(x,top-h/2,z),GRANITE,'raw');
    courses.push({subject,joints,x,top,z,height:h,width:studyWidth,confidence:'artistic'});
  }
  course(0,first.top-.40,.38,southZ);
  course(1,first.top-.80,.35,southZ);
  const baseZ=P.z1+base.o+.012;
  course(2,base.top-.40,.267,baseZ);
  course(3,base.top-.673,.267,baseZ);
  // The study already has physical bevels and joints. A tiled ashlar
  // map would cut unrelated dark mortar lines through the carved figures.
  // Only this batch gets the second mapping. No additional draw call.
  const stone=mats.stone.clone(), geo=study.build();
  stone.map=stone.roughnessMap=stone.aoMap=stone.metalnessMap=null;
  stone.roughness=.92;
  stone.normalMap=atlas;
  stone.normalScale.set(1,1);
  const {position,uv,color}=geo.attributes;
  geo.setAttribute('uv1',uv);
  const metric=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i);
    metric[i*2]=x; metric[i*2+1]=y;
    const course=courses[Math.floor(uv.getY(i)*4)];
    const depth=position.getZ(i)-course.z;
    const fleck=.026*Math.sin(x*318+y*541)+.025*Math.cos(x*71-y*92);
    const shade=.54+Math.min(.41,Math.max(-.16,depth*21))+fleck;
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(metric,2));
  const carving=kit.mesh(geo,stone,id);
  carving.userData.detail='southStudy';
  carving.userData.courses=courses;
  // Break the illustrative atlas around the carved study and the stair.
  // Keep the detailed run in a separate batch so it is independently pickable.
  for (let j=0;j<3;j++) {
    const left=P.x0-(j===2?base:first).o,right=P.x1+(j===2?base:first).o;
    const top=[first.top-.40,first.top-.80,base.top-.40][j];
    for(const [a,b,side] of [[left,studyLeft,'west'],[stairRight,right,'east']]){
      band('southStudy',j,b-a,(a+b)/2,top,j===2?baseZ:southZ,0,GRANITE,[.38,.35,.54][j]);
      const split=inventory.at(-1);
      split.key+='-'+side;
      for(const p of split.panels) p.key+='-'+side;
    }
  }
  for (const d of [-1, 1]) {
    const z = -.5 + 4.86 * d;
    for (const [i,y] of [2.76,1.86,.96].entries()) {
      band(d < 0 ? 'chamberNorth' : 'chamberSouth', i, 4.76, 30, ground+y, z-.3*d, d===1 ? Math.PI : 0, GRANITE);
    }
  }
  const fy = F.top - .4;
  for (const [za, zb] of halves) {
    const north = za === F.z0;
    const region = north ? 'landingNorth' : 'landingSouth';
    band(region, 0, zb-za, F.x0-.016, fy, (za+zb)/2, -Math.PI/2, '#9caeaa', BAND_H, true);
    const count = inventory.at(-1).panels.length;
    // A low register of scalloped mouldings. Paired pointed facets
    // lift the central ridge while the roots recede into a continuous bed.
    const pitch=(zb-za)/(count*3);
    for(let i=0;i<count*3;i++){
      const z=za+(i+.5)*pitch;
      const form=new THREE.PlaneGeometry(pitch,.39,6,6);
      const {position,uv}=form.attributes;
      for(let k=0;k<position.count;k++){
        const u=uv.getX(k)*2-1,v=uv.getY(k);
        const lobe=Math.pow(Math.sin(v*Math.PI),.71);
        const lip=.026*lobe*(1-Math.abs(u));
        const fold=.028*lobe*Math.sin(Math.abs(u)*Math.PI);
        position.setXYZ(k,u*(.014+.422*pitch*lobe),.51*(v-.5),lip+fold);
      }
      form.computeVertexNormals();
      cut.add(form,mat(F.x0-.061,ground+.91,z,0,-Math.PI/2),i%3?SCHIST:'#99a597');
    }
    for(let i=0;i<count;i++){
      const a=za+i*(zb-za)/count,b=a+(zb-za)/count;
      // Coved drip at the head of each carved panel.
      cut.add(box(.195,.068,b-a-.011),mat(F.x0-.095,fy+.033,(a+b)/2),SCHIST);
      cut.add(box(.109,.034,b-a-.008),mat(F.x0-.056,fy-.019,(a+b)/2),SCHIST_DARK);
    }

    for(const dy of [.015,.785])cut.add(box(.083,.025,zb-za),mat(F.x0-.022,fy-dy,(za+zb)/2),SCHIST);
    // Follow the stepped profile over the landing with a smaller file of
    // riders. The placement is illustrative, like the lower carving.
    const regionKey=north?'parapetNorth':'parapetSouth';
    const a=north?za:za+.5,b=north?zb-.5:zb;
    band(regionKey,0,b-a,F.x0-.016,F.top+.54,(a+b)/2,-Math.PI/2,'#9fb1ae',.46);
    band(region, 1, fw, fcx, fy, north ? F.z0-.012 : F.z1+.012, north ? Math.PI : 0, SCHIST);
  }
  g.userData.reliefInventory = inventory;

  g.add(kit.mesh(cut.build(), mats.cutSchist, id));
  g.add(kit.mesh(frieze.build(), mats.frieze, id));
  g.add(carving);
  return g;
}

// A bedded facing stone. Set the arrises back along the four edges of
// its exposed face. Local +Z points out, U follows the length of the bed.
function ashlar(T,w,h,d,bevel,seed){
  const pos=[],uv=[];
  const u=seed*.591%7, v=seed*.893%5;
  function face(a,b,c,e){
    for(const [x,y,z] of [a,b,c,a,c,e]){
      pos.push(x,y,z);
      uv.push(u+x+.53*z,v+y+.73*z);
    }
  }
  const rect=(z,inset)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
    const b=inset*(1+.25*Math.sin(seed*45+i*5+j));
    return [i*(w/2-b),j*(h/2-b),z];
  });
  const back=rect(0,0),rim=rect(d-bevel,0),front=rect(d,bevel);
  face(...front);
  for(const [a,b] of [[back,rim],[rim,front]])for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(a[i],a[j],b[j],b[i]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  return geo;
}

export function buildRebuiltPlatform(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'rebuilt-platform';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const P = PLATFORM;
  const ground = L.groundY;

  const capOverhang = .18; // stair treads meet the cornice at its outer edge
  const stone = kit.builder(), facing = kit.builder(), cut = kit.builder();
  for (const t of P.tiers) {
    const r = { x0: P.x0 - t.o, x1: P.x1 + t.o, z0: P.z0 - t.o, z1: P.z1 + t.o };
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    const bot = t.bot; // tiers nest, so each box only needs its own height
    // Stop the masonry core at the underside of the cap. Two coincident
    // top faces of different colours used to flicker across every terrace.
    stone.add(box(w, t.top - .24 - bot, d), mat(cx, (t.top - .24 + bot) / 2, cz), GRANITE);
    // Cornice at the top of the tier and a base course at its foot.
    stone.add(box(w + 2*capOverhang, 0.24, d + 2*capOverhang), mat(cx, t.top - 0.12, cz), GRANITE_DARK);
    stone.add(box(w + 0.24, 0.3, d + 0.24), mat(cx, bot + 0.15, cz), GRANITE_DARK);
    if(t.o>0){
      facing.add(box(.105,t.top-bot-.51,d),mat(r.x0-.006,(t.top+bot)/2,cz),SCHIST);
    }
    for(const [dh,over] of [[.26,.22],[.36,.12],[t.top-bot-.31,.145]]){
      stone.add(box(w+over*2,.06,d+over*2),mat(cx,t.top-dh,cz),GRANITE_DARK);
    }
  }

  // ---- west stair block (schist) ----
  const S = P.stair;
  const F = P.flank;
  const fw = F.x1 - F.x0;
  const fcx = (F.x0 + F.x1) / 2;
  // Two landing blocks, one each side of the flight, so the stair runs
  // between them from the ground to the top without a break.
  const halves = [[F.z0, S.z0], [S.z1, F.z1]];
  for (const [za, zb] of halves) {
    const d = zb - za;
    const cz = (za + zb) / 2;
    facing.add(box(fw, F.top - .22 - ground, d), mat(fcx, (F.top - .22 + ground) / 2, cz), SCHIST);
    cut.add(box(fw + 0.3, 0.22, d + 0.15), mat(fcx, F.top - 0.11, cz + (za === F.z0 ? -0.075 : 0.075)), SCHIST_DARK);
    // The landing base terminates against the bottom tier's projecting foot.
    const start=F.x0-.1, end=P.x0-P.tiers.at(-1).o-.12;
    facing.add(box(end-start, .3, d + .1), mat((start+end)/2, ground + .15, cz + (za === F.z0 ? -0.05 : 0.05)), SCHIST_DARK);
  }
  // A continuous draught under the cornice. The joint pattern changes
  // with the depth of each course and returns down the side of the pier.
  function course(x,za,zb,y,h,d,stoneLength,seed,warm=false){
    const n=Math.round((zb-za)/stoneLength);
    const tint=warm?['#e0c7a3','#cfb798','#e0c9a9','#d8bc97']
      :['#9fa99a','#96a79d','#acb5a6','#a6b2a6'];
    let a=za;
    for(let i=1;i<=n;i++){
      const b=i===n?zb:za+(zb-za)*i/n+.107*Math.sin(17*i+seed);
      cut.add(ashlar(THREE,b-a-.008,h-.005,d,.013,i+seed),
        mat(x,y,(a+b)/2,0,-Math.PI/2),tint[(i+seed)%4],'raw');
      a=b;
    }
  }
  // Across and around the west front of each tier, the leading lip is
  // built of headers. The inset below throws the drip into relief.
  for(const t of P.tiers){
    const x=P.x0-t.o, a=P.z0-t.o-.18,b=P.z1+t.o+.18;
    course(x-.163,a,b,t.top-.106,.21,.041,1.25,13,t.o===0);
    course(x-.102,a+.056,b-.056,t.top-.345,.109,.059,1.56,7,t.o===0);
    for(const [z,yaw] of [[a+.014,Math.PI],[b-.014,0]]){
      for(let i=0;i<6;i++){
        const u=x+.805+1.6*i;
        cut.add(ashlar(THREE,1.59,.203,.036,.012,i+1),mat(u,t.top-.106,z,0,yaw),
          i%2?GRANITE:GRANITE_DARK,'raw');
      }
    }
  }
  // Two stepped courses below the carved landing faces. Larger
  // stretchers sit directly above the foot moulding.
  for(const [za,zb] of halves){
    const cz=(za+zb)/2,d=zb-za;
    course(F.x0-.128,za,zb,F.top-.111,.218,.047,1.04,7);
    course(F.x0-.101,za,zb,F.top-.297,.138,.054,1.38,5);
    course(F.x0-.011,za,zb,ground+1.669,.188,.097,.97,19);
    course(F.x0-.106,za,zb,ground+1.368,.143,.086,1.15,10);
    course(F.x0-.102,za,zb,ground+.161,.279,.07,1.33,8);
    // Use the same continuous worked stone on the stepped drip and
    // necking. Tiled masonry would split these mouldings mid-profile.
    for(const [y,h,w,c] of [[.35,.1,.27,SCHIST],[.47,.14,.18,SCHIST_DARK],
        [.58,.08,.13,SCHIST],[1.25,.09,.12,SCHIST_DARK],[1.37,.15,.16,SCHIST],
        [1.49,.09,.21,SCHIST_DARK],[1.57,.07,.135,SCHIST],[1.71,.11,.07,SCHIST_DARK],
        [2.66,.085,.13,SCHIST],[2.74,.065,.19,SCHIST_DARK]]){
      cut.add(box(w,h,d),mat(F.x0-w*.55+.02,ground+y,cz),c);
    }
    for(const [y,h,n] of [[.91,.57,5],[1.63,.059,6]]){
      for(let i=0;i<n;i++){
        const z=za+(i+.5)*d/n;
        facing.add(ashlar(THREE,d/n-.011,h,.059,.012,i),mat(F.x0,ground+y,z,0,-Math.PI/2),
          ['#869284','#9fa899','#8a9787'][i%3],'raw');
      }
    }
  }
  // Low parapet round the two landings (open towards the stair and the tiers).
  for (const z of [F.z0 + 0.2, F.z1 - 0.2]) cut.add(box(fw, 0.6, 0.4), mat(fcx, F.top + 0.3, z), SCHIST);
  for (const [za, zb] of [[F.z0 + .4, S.z0 - 0.5], [S.z1 + 0.5, F.z1 - .4]]) {
    cut.add(box(0.4, 0.6, zb - za), mat(F.x0 + 0.2, F.top + 0.3, (za + zb) / 2), SCHIST);
  }
  // Projecting coping with a recessed throat, returned around the corner.
  for(const sign of [-1,1]){
    const outer=sign<0?F.z0:F.z1, inner=sign<0?S.z0:S.z1;
    const depth=Math.abs(outer-inner)-.5;
    for(const [h,w,y,tint] of [[.065,.46,.6325,SCHIST_DARK],[.095,.54,.7125,SCHIST]]){
      cut.add(box(fw,h,w),mat(fcx,F.top+y,outer-sign*.2),tint);
      const end=outer-sign*(.2+w/2);
      const span=depth-.2-w/2;
      cut.add(box(w,h,span),mat(F.x0+.2,F.top+y,end-sign*span/2),tint);
    }
  }
  // The flight: each step is a full-height block so the sides are solid.
  const run = S.headX - S.footX;
  const rise = (0 - ground) / S.steps;
  const tread = run / S.steps;
  const sw = S.z1 - S.z0;
  const scz = (S.z0 + S.z1) / 2;
  for (let i = 0; i < S.steps; i++) {
    const top = ground + (i + 1) * rise;
    const edge=S.footX+i*tread;
    cut.add(box(tread,top-ground-.012,sw),mat(edge+tread/2,(top+ground-.012)/2,scz),'#515e52');
    // A small lip casts a shadow across each riser in oblique light.
    const trim = i === S.steps-1 ? capOverhang : 0;
    // Stagger the dressed tread joints and leave a recessed continuous
    // bearing course beneath them. Keep the same rise and clear width.
    // Face and tread cut from the same stones. One short header changes
    // ends with the course, keeping vertical joints out of alignment.
    const joins=[-2,-.82+.33*Math.sin(i*2.1),.61+.25*Math.cos(i*1.8),2];
    for(let j=1;j<joins.length;j++){
      const a=joins[j-1], b=joins[j],seed=i*3+j;
      const colour=['#92a08e','#869789','#9ca590','#939f98','#949a87'][seed%5];
      const width=b-a-.007;
      const u=mat(edge+tread-trim,top-rise/2,scz+(a+b)/2,0,-Math.PI/2);
      // Leave a slightly abraded arris in the centre of the traffic lane
      // and a rougher, shadowed fillet beneath the nosing on either side.
      const nose=.011+.006*(.5+.5*Math.sin(seed*3.46))+(j===2?.006:0);
      cut.add(ashlar(THREE,width,rise-.004,tread-trim+.015,nose,seed),u,colour,'raw');
      cut.add(ashlar(THREE,width-.003,.039,.017,.006,seed),
        mat(edge-.011,top-.039,scz+(a+b)/2,0,-Math.PI/2),j===2?'#a1ad9b':colour,'raw');
    }
  }
  // Cheek walls following the slope, with a post at the foot of each.
  const slope = Math.atan2(0 - ground, run);
  const len = Math.hypot(run, 0 - ground) + 0.4;
  for (const z of [S.z0 - 0.25, S.z1 + 0.25]) {
    cut.add(box(len, 1.0, 0.5), mat((S.footX + S.headX) / 2, ground / 2 + 0.45, z, 0, 0, slope), SCHIST);
    const cheek=mat((S.footX+S.headX)/2,ground/2+.45,z,0,0,slope);
    cut.add(box(len,.085,.575),cheek.clone().multiply(mat(0,.525,0)),SCHIST_DARK);
    // Coping stones bedded along the pitch, with a recessed fillet and
    // alternate half-length starts. Expose the dark bed in each join.
    const pitch=len/10, shift=z<S.z0?0:.5;
    for(let j=0;j<10+shift;j++){
      const a=Math.max(0,j-shift)*pitch,b=Math.min(10,j+1-shift)*pitch;
      for(const [y,h,w,tint] of [[.602,.069,.62,j%3?SCHIST:'#869184'],
        [.454,.038,.543,SCHIST],[.393,.067,.529,SCHIST_DARK],
        [-.006,.041,.525,SCHIST_DARK]]){
        cut.add(box(b-a-.008,h,w),cheek.clone().multiply(mat((a+b-len)/2,y,0)),tint);
      }
    }
    // Jointed cheek stones under the coping, a narrow shadow bed and
    // a rounded string that catches light along the climbed side.
    for(const side of [-1,1]){
      const frame=cheek.clone().multiply(mat(0,0,side*.249,0,side<0?Math.PI:0));
      for(let j=0;j<10;j++){
        const pose=frame.clone().multiply(mat((j-4.5)*pitch,.202,0));
        cut.add(ashlar(THREE,pitch-.008,.325,.034,.01,j),pose,j%2?SCHIST:'#929c8a','raw');
      }
      cut.add(kit.cyl(.042,.042,len,8),frame.clone().multiply(mat(0,.479,.03,0,0,Math.PI/2)),SCHIST);
    }
    // A rebated sloping string with raised flowers
    // at each foot. This is a designed termination of the model stair.
    for(const end of [-1,1]){
      const pose=mat(S.footX-.1,ground+.903,z+end*.37,0,end<0?Math.PI:0);
      cut.add(flower(THREE,.189,.081,8),pose,'#a4b2a3','raw');
    }
    cut.add(flower(THREE,.187,.075,8),mat(S.footX-.46,ground+.903,z,0,-Math.PI/2),'#b8bfb2','raw');
    cut.add(box(.86,.32,.86),mat(S.footX-.1,ground+.16,z),SCHIST);
    cut.add(box(.76,.07,.76),mat(S.footX-.1,ground+1.38,z),SCHIST);
    const terminal=kit.lathe([[.51,.32],[.52,.393],[.46,.425],[.46,.48],
      [.409,.56],[.41,.65],[.39,.681],[.39,1.12],[.427,1.18],[.399,1.23],
      [.488,1.29],[.488,1.35],[.43,1.39],[.52,1.46],[.52,1.5]],8);
    const sharp=terminal.toNonIndexed();
    sharp.computeVertexNormals();
    cut.add(sharp,mat(S.footX-.1,ground,z,0,Math.PI/8),SCHIST);
    cut.add(kit.lathe([[.36,1.66],[.36,1.69],[.287,1.735],[.25,1.78],[.14,1.81],[0,1.82]],12),
      mat(S.footX-.1,ground,z),SCHIST_DARK);
    cut.add(box(0.85, 0.16, 0.85), mat(S.footX - 0.1, ground + 1.58, z), SCHIST);
  }
  // ASI Hampi, Royal Enclosure, structure 1. Three approaches survive.
  // The twin-flight alignment, chamber dimensions and phase are conjectural.
  function flight(x,z,angle,run,width,height,n,detail) {
    const b=kit.builder();
    const at=m=>mat(x,ground,z,0,angle,0).multiply(m);
    for(let i=0;i<n;i++){
      const h=height*(i+1)/n,step=run/n;
      b.add(box(width,h-.042,step),at(mat(0,(h-.042)/2,(i+.5)*step)),i%3?GRANITE:GRANITE_DARK);
      const trim = i === n-1 && detail === 'east' ? capOverhang : 0;
      b.add(box(width,.042,step+.036-trim),at(mat(0,h-.021,(i+.5)*step-.018-trim/2)),GRANITE_DARK);
    }
    for(const d of [-1,1]) {
      b.add(box(.29,.65,Math.hypot(run,height)),at(mat(d*(width/2+.14),height/2+.23,run/2,-Math.atan2(height,run))),GRANITE_DARK);
      b.add(box(.44,1.18,.45),at(mat(d*(width/2+.14),.59,.04)),GRANITE);
    }
    const mesh=kit.mesh(b.build(),mats.stone,id);
    mesh.userData.detail=detail;
    g.add(mesh);
  }
  for(const z of [-2.72,1.72])flight(27.6,z,-Math.PI/2,10.6,3.35,-ground,39,'east');
  // The stair ends on the first broad ledge. The lower plinth is a course.
  flight(5.25,25.25,Math.PI,5.27,3.25,-4.8-ground,15,'south');
  const chamber=kit.builder();
  for(const d of [-1,1]){
    const z=-.5+4.86*d;
    chamber.add(box(4.95,3.42,.57),mat(29.98,ground+1.71,z),GRANITE);
    chamber.add(box(.65,3.42,2.63),mat(32.78,ground+1.71,z-d*1.03),GRANITE);
  }
  chamber.add(box(5.55,.31,10.9),mat(30.45,ground+3.54,-.5),GRANITE_DARK);
  chamber.add(box(5.8,.14,10.88),mat(30.3,ground+.04,-.5),GRANITE);
  const eastRoom=kit.mesh(chamber.build(),mats.stone,id);
  eastRoom.userData.detail='east';
  g.add(eastRoom);

  // Projecting offsets and framed panels in the lower facing.
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const z=side*(8.7+i*1.62);
      for(const y of [-3.58,-4.44]){
        facing.add(box(.135,.085,1.6),mat(-19.68,y,z),SCHIST_DARK);
        facing.add(box(.145,.79,.058),mat(-19.69,y+.4,z-.78),SCHIST_DARK);
      }
    }
  }
  g.add(kit.mesh(stone.build(), mats.stone, id));
  g.add(kit.mesh(facing.build(), mats.schist, id));
  const steps=cut.build();
  g.add(kit.mesh(steps,mats.cutSchist,id));


  // Paved top.
  const pave = kit.builder();
  const top = new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0);
  top.rotateX(-Math.PI / 2);
  pave.add(top, mat((P.x0 + P.x1) / 2, 0.012, (P.z0 + P.z1) / 2), GRANITE);
  g.add(kit.mesh(pave.build(), mats.paving, id));
  return g;
}

// ---------------------------------------------------------------- arena
// Enclosure bounds (designed): big enough to hold the arena west of the
// platform, the eleven scaffolds on the north, and the platform itself.
export const ENCLOSURE = { x0: -58, x1: 38, z0: -36, z1: 34, wallH: 4.2, wallT: 0.9, gateZ: -0.5, gateW: 6 };

export const VERANDAH = {depth:3.6, height:.5, inset:2.4};
// The portal has individually modelled joints. A speckled granite map
// without printed courses can therefore run around the whole turned jamb.
// One source texel is about 4 mm. Flecks also dull the specular response.
function gateGranite(T,stone) {
  const m=stone.clone();
  const n=256, colour=new Uint8Array(n*n*4);
  const normal=colour.slice(), orm=colour.slice();
  let state=192;
  const rng=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
  const strata=new Float32Array(16*16).map(()=>rng()-.5);
  const field=(x,y)=>strata[((y&15)<<4)+(x&15)];
  const mix=(a,b,t)=>a+(b-a)*t;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x), a=x>>4,b=y>>4,u=(x&15)/16,v=(y&15)/16;
    const mass=mix(mix(field(a,b),field(a+1,b),u),mix(field(a,b+1),field(a+1,b+1),u),v);
    const grain=rng(),dark=grain<.094;
    const albedo=195+mass*34+(dark?-55:grain*33);
    colour.set([albedo+4,albedo,albedo-5,255],i);
    normal.set([108+rng()*40,107+rng()*42,252,255],i);
    orm.set([dark?211:255,199+grain*42,0,255],i);
  }
  function map(source,data){
    const t=new T.DataTexture(data,n,n);
    t.name=source.name;
    t.colorSpace=source.colorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.generateMipmaps=true;
    t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.anisotropy=4;
    t.needsUpdate=true;
    return t;
  }
  m.map=map(stone.map,colour);
  m.normalMap=map(stone.normalMap,normal);
  m.roughnessMap=m.aoMap=map(stone.roughnessMap,orm);
  m.normalScale.setScalar(.74);
  return m;
}

export function buildArenaEnclosure(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'arena-enclosure';
  const g = newGroup(THREE, id);
  const { mat, box, cyl } = kit;
  const E = ENCLOSURE;
  const ground = L.groundY;
  const P = PLATFORM;

  // Packed earth floor, and the flagstone terrace under the platform.
  const earth = kit.builder();

  const pave = kit.builder();
  const tx0 = -31;
  const tx1 = P.x1 + 4 + 6;
  const tz0 = P.z0 - 4 - 6;
  const tz1 = P.z1 + 4 + 6;
  // Cut a true opening in the field for the paved terrace. The vertical
  // returns hide the shallow lip when walking across the edge.
  function field(x0,x1,z0,z1){
    const near=Math.max(Math.abs(x0),Math.abs(x1),Math.abs(z0),Math.abs(z1))<=60;
    const floor=new THREE.PlaneGeometry(x1-x0,z1-z0,near?Math.ceil((x1-x0)/2):1,near?Math.ceil((z1-z0)/2):1);
    floor.rotateX(-Math.PI/2);
    if(near){
      const p=floor.attributes.position;
      for(let i=0;i<p.count;i++)p.setY(i,groundOffset(HAMPI,p.getX(i)+(x0+x1)/2,p.getZ(i)+(z0+z1)/2));
      floor.computeVertexNormals();
    }
    earth.add(floor,mat((x0+x1)/2,ground-.02,(z0+z1)/2),'#ffffff');
  }
  field(-60,60,-60,tz0);
  field(-60,60,tz1,60);
  field(-60,tx0,tz0,tz1);
  field(tx1,60,tz0,tz1);
  field(-2010,1990,-2000,-60);
  field(-2010,-60,-60,60);
  field(60,1990,-60,60);
  // True openings under ASI 14 and 15. Nothing crosses the water.
  field(-2010,1990,60,71);
  field(-2010,-87,71,93);
  field(-65,-48.5,71,93);
  field(18.5,1990,71,93);
  field(-2010,1990,93,2000);
  g.add(kit.mesh(earth.build(),mats.earth,id));
  for(const x of [tx0,tx1])pave.add(new THREE.PlaneGeometry(tz1-tz0,.025),
    mat(x,ground-.0075,(tz0+tz1)/2,0,x===tx0?-Math.PI/2:Math.PI/2,0),PAVING);
  for(const z of [tz0,tz1])pave.add(new THREE.PlaneGeometry(tx1-tx0,.025),
    mat((tx0+tx1)/2,ground-.0075,z,0,z===tz0?Math.PI:0,0),PAVING);
  const terrace = new THREE.PlaneGeometry(tx1 - tx0, tz1 - tz0);
  terrace.rotateX(-Math.PI / 2);
  pave.add(terrace, mat((tx0 + tx1) / 2, ground + 0.005, (tz0 + tz1) / 2), PAVING);
  g.add(kit.mesh(pave.build(), mats.paving, id));

  // Walls: plastered masonry on a stone base course, with battlements.
  const plaster = kit.builder();
  const base = kit.builder();
  const merlons = [];
  const lamps = [];
  const wallTop = ground + E.wallH;
  function wall(ax, az, bx, bz, ends = 0) {
    const len = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(-(bz - az), bx - ax);
    const cx = (ax + bx) / 2;
    const cz = (az + bz) / 2;
    // Butt coping and wider foot courses against the through wall at each return.
    const endBias = az===E.z0 && bz===gz0 ? 1 : az===gz1 && bz===E.z1 ? -1 : 0;
    ends+=Math.abs(endBias);
    const half = E.wallT/2;
    plaster.add(box(len - ends*half, E.wallH - 1.14, E.wallT), mat(cx, ground + 1 + (E.wallH - 1.14) / 2, cz+endBias*half/2, 0, ry, 0), '#ffffff');
    base.add(box(len + 0.1 - ends * .58 - Math.abs(endBias)*.13, 1, E.wallT + 0.16), mat(cx, ground + 0.5, cz+endBias*.225, 0, ry, 0), GRANITE_DARK);
    plaster.add(box(len - ends * .52, 0.14, E.wallT + 0.14), mat(cx, wallTop - 0.07, cz+endBias*.26, 0, ry, 0), '#f2ead8');
    const n = Math.max(2, Math.round(len / 1.3));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      // Distribute battlements over the same clear span as their supporting wall.
      const x = cx + Math.sign(bx-ax)*(len-ends*half)*(t-.5);
      const z = cz + endBias*half/2 + Math.sign(bz-az)*(len-ends*half)*(t-.5);
      merlons.push(mat(x, wallTop + 0.3, z, 0, ry, 0));
      if (k % 2 === 0) lamps.push({ x, y: wallTop + 0.72, z, yaw: ry });
    }
  }
  const gz0 = E.gateZ - E.gateW / 2 - 2.2;
  const gz1 = E.gateZ + E.gateW / 2 + 2.2;
  wall(E.x0, E.z0, E.x1, E.z0); // north
  wall(E.x0, E.z1, E.x1, E.z1); // south
  wall(E.x1, E.z0, E.x1, E.z1, 2); // east
  wall(E.x0, E.z0, E.x0, gz0); // west, north of the gate
  wall(E.x0, gz1, E.x0, E.z1); // west, south of the gate

  // Gate: two piers, a passage, and a pillared upper storey ("a tower of
  // some height ... with its verandahs"). Form designed.
  const gateH = 6.2;
  const gateD = 5;
  for (const z of [E.gateZ - E.gateW / 2 - 1.1, E.gateZ + E.gateW / 2 + 1.1]) {
    plaster.add(box(gateD, gateH, 2.2), mat(E.x0, ground + gateH / 2, z), '#ffffff');
    base.add(box(gateD + 0.16, 1, 2.36), mat(E.x0, ground + 0.5, z), GRANITE_DARK);
  }
  const span = E.gateW + 4.4;
  base.add(box(gateD + 0.5, 0.5, span + 0.5), mat(E.x0, ground + gateH + 0.25, E.gateZ), GRANITE);
  const upH = 3.0;
  const upY = ground + gateH + 0.5;
  plaster.add(box(gateD - 2, upH, span - 3), mat(E.x0, upY + upH / 2, E.gateZ), '#ffffff');
  const posts = kit.builder();
  for (let k = 0; k <= 5; k++) {
    const z = E.gateZ - span / 2 + 0.35 + (k * (span - 0.7)) / 5;
    for (const dx of [-gateD / 2 + 0.3, gateD / 2 - 0.3]) posts.add(cyl(0.13, 0.15, upH, 8), mat(E.x0 + dx, upY + upH / 2, z));
  }
  base.add(box(gateD + 0.9, 0.3, span + 0.9), mat(E.x0, upY + upH + 0.15, E.gateZ), GRANITE);
  for (let k = 0; k < 9; k++) {
    const z = E.gateZ - span / 2 + (k + 0.5) * (span / 9);
    for (const dx of [-gateD / 2 - 0.1, gateD / 2 + 0.1]) merlons.push(mat(E.x0 + dx, upY + upH + 0.6, z, 0, Math.PI / 2, 0));
    if (k % 2 === 0) lamps.push({ x: E.x0 - gateD / 2 - 0.1, y: upY + upH + 1.02, z, yaw: Math.PI / 2 }, { x: E.x0 + gateD / 2 + 0.1, y: upY + upH + 1.02, z, yaw: Math.PI / 2 });
  }

  // Low verandahs along the north and south walls: a plinth, a row of timber
  // posts and a flat roof ("low verandahs where are seated the captains").
  // Two gates separated by a forecourt, as in the festival account.
  // The west alignment conflicts with the east gate in Sewell’s translation.
  const outer=E.x0-17;
  for(const d of [-1,1]){
    const z=E.gateZ+d*13.7;
    wall(outer,z,E.x0,z,2);
    wall(outer,E.gateZ+d*5.2,outer,z);
    plaster.add(box(gateD,gateH,2.2),mat(outer,ground+gateH/2,E.gateZ+d*4.1),'#efe6d3');
    base.add(box(gateD+.5,.8,2.54),mat(outer,ground+.4,E.gateZ+d*4.1),GRANITE);
    for(let i=-3;i<=3;i++)posts.add(cyl(.16,.19,2.7,8),mat(outer+d*1.98,ground+gateH+1.5,E.gateZ+i*1.46));
  }
  for(const y of [gateH,gateH+2.9])base.add(box(6,.38,11.25),mat(outer,ground+y,E.gateZ),GRANITE);
  plaster.add(box(3.3,2.8,6),mat(outer,ground+gateH+1.5,E.gateZ),'#efe4cf');
  // Recess the clear passages between paired jambs. Deep lintel beds
  // bridge the opening, leaving the paving and carriage line uninterrupted.
  for(const x of [outer,E.x0]){
    for(const side of [-1,1]){
      const face=x+side*(gateD/2-.08);
      for(const d of [-1,1]){
        const z=E.gateZ+d*(E.gateW/2+.14);
        base.add(box(.54,gateH-2,.55),mat(face,ground+gateH/2,z),GRANITE);
        base.add(box(.76,.32,.83),mat(face,ground+gateH-.84,z),GRANITE_DARK);
        base.add(box(.9,.18,1.09),mat(face,ground+gateH-.59,z),GRANITE);
      }
      posts.add(box(.76,.3,E.gateW+1.45),mat(face,ground+gateH-.35,E.gateZ),'#966e50');
    }
    posts.add(box(4.08,.18,E.gateW),mat(x,ground+gateH-(x===outer ? .28 : .09),E.gateZ),'#896347');
  }
  // Open leaves turn back into the reveals. Keep the threshold and
  // central passage clear. Ironwork and stepped surrounds are conjecture.
  // Individual dressed units have continuous stone grain. Keep the
  // texture that includes joints on broad, unarticulated masonry only.
  const fittings=kit.builder(), dressed=kit.builder();
  // Broken bond through the approach. Tread faces sit less than a
  // centimetre above a continuous joint bed to preserve walking contacts.
  function flags(x0,x1,z0,z1,y,rows){
    const dz=(z1-z0)/rows;
    for(let i=0;i<rows;i++){
      let a=x0;
      for(let j=0;a<x1;j++){
        const seed=i*43+j;
        const dx=1.34+.209*Math.cos(1.32*seed)+(j===0&&i%2?-.54:0);
        const b=x1-a<dx+.52?x1:a+dx;
        const z=z0+dz*(i+.5);
        const c=['#ccbaa1','#d9c8ad','#d8c6a8','#d2bda4','#cdbba0'][seed%5];
        dressed.add(ashlar(THREE,b-a-.009,dz-.009,.037,.009,seed),
          mat((a+b)/2,y-.037,z,-Math.PI/2),c,'raw');
        a=b;
      }
    }
  }
  flags(-78.3,-57,-3.5,2.5,ground+.046,8);
  flags(-30.995,-26.43,-8,8,ground+.012,20);
  // Raised, fluted stone corbels and folded leaves frame the plastered
  // panels. The lobe profile recurs in the pendant under the lintel.
  const niche=new THREE.Shape();
  niche.moveTo(-.467,0);
  niche.lineTo(-.467,.13);
  niche.bezierCurveTo(-.37,.13,-.35,.31,-.287,.32);
  niche.bezierCurveTo(-.127,.34,-.135,.52,0,.59);
  niche.bezierCurveTo(.135,.52,.127,.34,.287,.32);
  niche.bezierCurveTo(.35,.31,.37,.13,.467,.13);
  niche.lineTo(.467,0);
  niche.closePath();
  const crest=new THREE.ExtrudeGeometry(niche,{depth:.128,curveSegments:5,
    bevelSize:.012,bevelThickness:.015,bevelSegments:1});
  const bracket=new THREE.Shape();
  bracket.moveTo(0,0);
  bracket.lineTo(.24,0);
  bracket.bezierCurveTo(.4,.03,.38,.31,.558,.317);
  bracket.bezierCurveTo(.86,.343,.63,.6,1.1,.63);
  bracket.lineTo(1.13,.826);
  bracket.lineTo(0,.826);
  bracket.closePath();
  const haunch=new THREE.ExtrudeGeometry(bracket,{depth:.366,curveSegments:6,
    bevelSize:.021,bevelThickness:.017,bevelSegments:1}).translate(0,0,-.183);
  for(const x of [outer,E.x0]){
    for(const d of [-1,1]){
      const at=(u,y,v)=>mat(x+u,ground+y,E.gateZ+d*v);
      for(let k=0;k<10;k++){
        posts.add(box(.288,5.39,.14),at(-1.9+.293*(k+.5),2.75,2.81),
          ['#e0ae86','#db9867','#eebd8d'][k%3]);
      }
      for(const u of [-1.84,.94]){
        posts.add(box(.145,5.45,.24),at(u,2.76,2.80),'#b77d52');
      }
      for(const y of [.31,1.29,2.41,3.55,4.68,5.22]){
        posts.add(box(2.66,.16,.081),at(-.45,y,2.705),'#ab734a');
        for(let i=0;i<6;i++){
          fittings.add(cyl(.043,.067,.055,8),mat(x-1.59+.456*i,ground+y,
            E.gateZ+d*2.638,-d*Math.PI/2),'#99733e');
        }
      }
      fittings.add(box(.19,.24,.12),at(.56,1.47,2.68),'#88633f');
      fittings.add(new THREE.TorusGeometry(.114,.018,6,16),at(.56,1.401,2.59),'#c6a155');
      for(const s of [-1,1]){
        const pier=(b,w,h,l,u,y,v,c)=>b.add(box(w,h,l),at(s*u,y,v),c);
        // Deep-set pilasters flank a limewashed recess. The square
        // foot gives way to a faceted shaft and a bell-shaped capital.
        pier(plaster,.04,3.96,1.31,2.51,3.12,4.38,'#c78456');
        pier(plaster,.045,3.73,1.145,2.53,3.12,4.38,'#f7ddb0');
        for(const [y,h,w] of [[1.04,.12,.31],[1.16,.12,.2],[5.13,.14,.2],[5.3,.2,.31],[5.49,.18,.51],[5.84,.51,.32]]){
          pier(base,w,h,2.22+w*.39,2.48+w/2,y,4.1,y===5.3?GRANITE_DARK:GRANITE);
        }
        for(const [y,h,w] of [[.16,.32,.92],[.43,.22,.81],[.59,.1,.91],[.73,.18,.78],[.87,.1,.82],[.98,.12,.73],[1.11,.14,.81],[1.21,.06,.73]]){
          pier(base,w,h,w,2.42,y,3.14,y===.73?GRANITE_DARK:GRANITE);
        }
        const jamb=kit.lathe([[.414,1.24],[.414,1.4],[.472,1.42],[.472,1.52],
          [.368,1.57],[.327,1.67],[.328,1.76],[.399,1.81],[.399,1.858],
          [.36,1.875],[.338,3.98],[.373,4],[.373,4.08],[.291,4.16],[.291,4.27],
          [.389,4.32],[.441,4.41],[.416,4.5],[.281,4.64],[.296,4.74],
          [.325,4.79],[.421,4.84],[.494,4.99],[.494,5.18]],8).toNonIndexed();
        jamb.computeVertexNormals();
        dressed.add(jamb,at(s*2.615,0,3.14).multiply(mat(0,0,0,0,Math.PI/8)),GRANITE);
        for(const y of [1.86,3.98]){
          dressed.add(cyl(.381,.381,.057,8),at(s*2.615,y,3.14).multiply(mat(0,0,0,0,Math.PI/8)),GRANITE_DARK);
        }
        const arm=at(s*2.64,4.842,2.96).multiply(mat(0,0,0,0,d*Math.PI/2));
        dressed.add(haunch.clone(),arm,GRANITE);
        dressed.add(kit.lathe([[.002,-.26],[.105,-.11],[.072,-.047],[.112,0]],12),
          at(s*2.64,5.483,1.952),GRANITE_DARK);
        for(let i=0;i<6;i++){
          const sign=d*s;
          const block=mat(x+s*2.563,ground+1.54+.642*i,E.gateZ+d*5.02,0,s*Math.PI/2);
          dressed.add(ashlar(THREE,.427,.63,.204,.021,23*i+sign),block,i%3?GRANITE:GRANITE_DARK,'raw');
        }
        for(const y of [1.35,4.96])pier(base,1,.2,1,2.61,y,3.14,GRANITE);

        for(const v of [3.868,4.812]){
          pier(plaster,.184,3.49,.088,2.604,3.14,v,'#ffe9bf');
          pier(plaster,.112,3.49,.045,2.636,3.14,v-.064,'#ae5535');
        }
        // A recessed stone rosette within a framed dado.
        for(const y of [1.53,2.61,4.74])pier(base,.41,.113,1.17,2.54,y,4.36,GRANITE);
        const axis=at(s*2.58,2.08,4.34).multiply(mat(0,0,0,0,s*Math.PI/2));
        dressed.add(flower(THREE,.375,.127,12),axis.clone().multiply(mat(0,0,-.033)),GRANITE,'raw');
        const seat=at(s*2.548,4.041,4.34).multiply(mat(0,0,0,0,s*Math.PI/2));
        dressed.add(crest.clone(),seat,GRANITE);
        dressed.add(flower(THREE,.145,.055,8),seat.clone().multiply(mat(0,.168,.135)),GRANITE_DARK,'raw');
        // Lime field framed by the reveal and a pair of slender jambs.
        pier(plaster,.05,1.173,.762,2.56,3.363,4.34,'#ac5334');
        pier(plaster,.047,1.048,.618,2.587,3.357,4.34,'#e8b87e');
        for(const e of [-1,1]){
          const v=4.34+e*.406;
          dressed.add(kit.lathe([[.076,2.651],[.087,2.794],[.066,2.875],[.054,3.688],
            [.086,3.794],[.058,3.86],[.103,3.989],[.113,4.056]],8),at(s*2.649,0,v),GRANITE);
        }
        for(const y of [2.737,4.012])pier(dressed,.281,.107,1.054,2.614,y,4.34,GRANITE);
        dressed.add(flower(THREE,.246,.079,10),axis.clone().multiply(mat(0,1.267,.027)),GRANITE,'raw');
        // Projecting capital carries the long beam.
        for(let j=0;j<3;j++){
          pier(base,.67+j*.08,.14,1.04+j*.34,2.42,5.23+j*.14,3.06-j*.15,GRANITE);
        }
      }
    }
    for(const s of [-1,1]){
      for(const [h,w,y] of [[.11,.095,5.735],[.046,.12,5.86],[.084,.09,6.016]]){
        posts.add(box(w,h,7.3),mat(x+s*2.83,ground+y,E.gateZ),'#e2b57d');
      }
    }
    // The upper gallery rests on projecting purlins over a stone
    // drip course. The timber soffit turns the pier into a deep portal.
    const seat=ground+(x===outer?6.19:6.70);
    for(const d of [-1,1]){
      posts.add(box(.23,.25,11.85),mat(x+d*3.41,seat-.314,E.gateZ),'#d0a578');
      for(let j=-8;j<=8;j++){
        const z=E.gateZ+j*.69;
        posts.add(box(1.24,.155,.158),mat(x+d*3.048,seat-.071,z,0,0,-d*.18),'#d7b27a');
        posts.add(box(.21,.192,.183),mat(x+d*3.59,seat-.159,z),'#f7dc9c');
      }
      base.add(box(1.36,.123,11.98),mat(x+d*3.06,seat+.078,E.gateZ,0,0,-d*.18),GRANITE_DARK);
      for(const [w,h,dy] of [[.18,.12,.17],[.27,.075,.24],[.16,.11,.32]])
        plaster.add(box(w,h,11.3),mat(x+d*2.91,seat+dy,E.gateZ),dy===.24?'#bb6942':'#f8e4c7');
      const count=x===outer?6:5;
      const span=x===outer?8.76:9.7;
      const px=x+d*(x===outer?1.98:2.2);
      for(let j=0;j<=count;j++){
        const z=E.gateZ+span*(j/count-.5);
        posts.add(box(.39,.23,.39),mat(px,seat+.17,z),'#e6bb89');
        const cap=seat+(x===outer?2.42:2.77);
        posts.add(box(.37,.25,.62),mat(px,cap-.16,z));
        if(j<count){
          posts.add(box(.13,.11,span/count),mat(px,seat+1,z+span/count/2),'#f1c18b');
          for(let t=1;t<6;t++)
            posts.add(box(.075,.88,.075),mat(px,seat+.506,z+t*span/count/6));
        }
      }
    }
    for(let i=-2;i<=2;i++){
      posts.add(box(.18,.203,6.1),mat(x+i*.91,ground+gateH-(x===outer?.47:.283),E.gateZ),'#c18c58');
    }
  }
  g.add(kit.mesh(fittings.build(),mats.paint,id));
  g.add(kit.mesh(dressed.build(),gateGranite(THREE,mats.stone),id));
  const vDepth = VERANDAH.depth;
  const vPlinth = VERANDAH.height;
  const vPost = 2.6;
  const vx0 = E.x0 + 2;
  const vx1 = E.x1 - 2;
  const roof = kit.builder();
  for (const [zBack, dir] of [[E.z0 + E.wallT / 2, 1], [E.z1 - E.wallT / 2, -1]]) {
    const zc = zBack + dir * (vDepth / 2);
    base.add(box(vx1 - vx0, vPlinth, vDepth), mat((vx0 + vx1) / 2, ground + vPlinth / 2, zc), GRANITE);
    roof.add(box(vx1 - vx0 + 0.4, 0.22, vDepth + 0.5), mat((vx0 + vx1) / 2, ground + vPlinth + vPost + 0.11, zc + dir * 0.2));
    for (let x = vx0 + 0.4; x <= vx1 - 0.3; x += 3) {
      posts.add(cyl(0.12, 0.14, vPost, 8), mat(x, ground + vPlinth + vPost / 2, zBack + dir * (vDepth - 0.3)));
      posts.add(box(0.5, 0.14, 0.5), mat(x, ground + vPlinth + vPost - 0.07, zBack + dir * (vDepth - 0.3)));
    }
  }
  g.add(kit.mesh(plaster.build(), mats.plaster, id));
  g.add(kit.mesh(base.build(), mats.stone, id));
  g.add(kit.mesh(posts.build(), mats.timber, id));
  g.add(kit.mesh(roof.build(), mats.plaster, id));
  const mg = kit.builder().add(box(0.6, 0.6, E.wallT), null, '#ffffff').build();
  g.add(kit.instanced(mg, mats.plaster, id, merlons));

  // Night only: a lamp on every other battlement ("on all the battlements
  // are lighted lamps"). Emissive, no real lights.
  const night = new THREE.Group();
  night.userData.modes = ['festival'];
  const bowl = kit.builder().add(cyl(0.12, 0.06, 0.1, 8), null, '#b98a4a').build();
  night.add(kit.instanced(bowl, mats.paint, id, lamps.map((p) => mat(p.x, p.y - 0.06, p.z))));
  const items = lamps.map((p, i) => ({ x: p.x, y: p.y + 0.08, z: p.z, s: 0.09, phase: i * 2.3 }));
  const flameGeo = kit.builder().add(new THREE.OctahedronGeometry(1), null, '#ffffff').build();
  const flames = kit.instanced(flameGeo, mats.flame, id, items.map((f) => mat(f.x, f.y, f.z, 0, 0, 0, f.s, f.s * 2, f.s)));
  ctx.shared.battlementWicks=items;
  night.add(flames);
  // Warm the cap and exposed faces under each wick in one instanced draw.
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const u = 2 * (i % size + .5) / size - 1;
    const v = 2 * (Math.floor(i / size) + .5) / size - 1;
    pixels.set([255, 255, 255, Math.round(156 * Math.max(0, 1 - u*u - v*v)**2)], 4 * i);
  }
  const falloff = new THREE.DataTexture(pixels, size, size);
  falloff.minFilter = falloff.magFilter = THREE.LinearFilter;
  falloff.needsUpdate = true;
  const pools = [];
  for (const {x, y, z, yaw} of lamps) {
    const capY = y - .12;
    const matrix = mat(x, capY + .003, z, 0, yaw);
    matrix.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    matrix.scale(new THREE.Vector3(.59, E.wallT - .01, 1));
    pools.push(matrix);
    for (const side of [-1, 1]) {
      const depth = side * (E.wallT / 2 + .003);
      pools.push(mat(x + depth * Math.sin(yaw), capY - .148, z + depth * Math.cos(yaw),
        0, yaw + (side < 0 ? Math.PI : 0), 0, .58, .289, 1));
    }
  }
  const spill = kit.instanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: falloff, color: '#ff9b49', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }), id, pools);
  spill.userData.decoration = true;
  spill.raycast = () => {};
  night.add(spill);
  ctx.anim.flames.push({ mesh: flames, items });
  g.add(night);
  return g;
}

// Convert the authored elevation into stone shading maps. Rows start at the foot.
function applyBake(T,material,data){
  const w=1536,h=192,N=w*h;
  const sample=(x,y)=>data[4*(Math.min(h-1,Math.max(0,y))*w+(x+w)%w)];
  const colour=new Uint8Array(4*N),normal=new Uint8Array(4*N),orm=new Uint8Array(4*N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=x+y*w,k=4*i,z=sample(x,y);
    const dx=(sample(x-1,y)-sample(x+1,y))*.031;
    const dy=(sample(x,y-1)-sample(x,y+1))*.031;
    const scale=127/Math.hypot(1,dx,dy);
    // A second avalanche avoids a diagonal lattice across the flat bed.
    const hash=Math.imul(i^(i>>>9),1597334677);
    const grain=(Math.imul(hash^(hash>>>15),2246822519)>>>16)/65535-.5;
    let pit=0;
    for(const d of [3,9])for(const side of [-d,d])
      pit+=Math.max(0,sample(x+side,y)-z)+Math.max(0,sample(x,y+side)-z);
    pit=Math.min(1,pit/440);
    // Cut a bevel into each unit. The seam shadows and the chisel-scale
    // discontinuities belong to the stone, not the performer silhouette.
    const edge=Math.min(x%192,191-x%192,y,h-y-1);
    const vein=Math.sin(.065*x+.19*y+1.4*Math.sin(.053*x));
    const tone=Math.min(252,200+z*.105-47*pit+grain*31+5*vein-69*Math.max(0,1-edge*.34));
    colour.set([tone,tone+1,tone-1,255],k);
    const tool=grain*9;
    normal.set([Math.min(255,Math.max(0,128+dx*scale+tool)),
      Math.min(255,Math.max(0,128+dy*scale+tool*1.4)),128+scale,255],k);
    orm.set([255-127*pit,237-z*.21+19*grain,0,255],k);
  }
  function texture(base,values){
    const t=new T.DataTexture(values,w,h);
    t.wrapS=T.RepeatWrapping;
    t.repeat.copy(base.repeat);
    t.colorSpace=base.colorSpace;
    t.name=base.name;
    t.anisotropy=4;
    t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;
    t.needsUpdate=true;
    return t;
  }
  material.map=texture(material.map,colour);
  material.normalMap=texture(material.normalMap,normal);
  material.aoMap=material.roughnessMap=material.metalnessMap=texture(material.aoMap,orm);
  return (u,v)=>{
    const x=Math.round(u*w),y=Math.round(v*(h-1));
    let sum=0;
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)sum+=sample(x+j,y+k);
    return sum*.000405/9;
  };
}

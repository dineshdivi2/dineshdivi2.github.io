// Illustrative market goods. Local y=0 is the counter or plinth surface.
// All pieces join the street's existing fabric, timber and pottery draws.
export function wares(T,kit,wood,cloth,clay,x,y,z,side) {
  const {mat,box,segment,lathe}=kit;
  const {sin,cos,PI}=Math;
  const at=(u,v,w)=>[x+u,y+v,z+w*side];
  const board=(u,v,w,a,b,c,tint)=>wood.add(box(a,b,c),mat(...at(u,v,w)),tint);
  const dye=['#bc492b','#355578','#e5af45','#6c2e39','#77805b'];
  const blooms=['#ffb922','#fa7116','#fff1c5','#a72126'];
  function basket(u,w,r,tint,flowers){
    const h=r*.61;
    const pan=lathe([[.7,0],[.82,.1],[.98,.48],[1,.6],[.91,.61],[.8,.3],[0,.21]],14);
    clay.add(pan,mat(...at(u,0,w),0,0,0,r),'#ba7c40');
    for(const [width,v] of [[.87,.23],[.98,.605]])
      clay.add(kit.torus(width*r,.012,4,14),mat(...at(u,v*r,w),PI/2),'#f2c77e');
    // Spiralling piles with a raised centre, small enough to read over the lip.
    for(let i=0;i<21;i++){
      const a=i*2.4,l=Math.sqrt(i/21),size=r*(.19+.024*sin(i*8));
      const pos=at(u+r*.8*l*cos(a),h+r*(.32-.31*l*l),w+r*.8*l*sin(a));
      const colour=new T.Color(tint).multiplyScalar(.95+.22*cos(4*i));
      clay.add(new T.IcosahedronGeometry(size,0),mat(...pos,0,a,0,1,flowers?.92:1.24,1),colour);
    }
  }
  function garland(start,end,top,sag,w,colour=0){
    const n=Math.ceil((Math.abs(end-start)+sag*1.6)/.078);
    for(let i=0;i<=n;i++){
      const t=i/n,a=PI*t;
      const point=at(start+(end-start)*t,top-sag*sin(a)+.012*sin(5*i),w+.028*sin(3*a));
      const scale=.057+.009*sin(i*2);
      clay.add(new T.IcosahedronGeometry(scale,0),mat(...point,0,i,0,1,1.13,1),
        blooms[i%8===0?3:i%8<3?2:colour]);
    }
  }
  function drape(u,w,top,length,width,c){
    // The two selvedges follow the same wrinkled surface as the centre.
    for(const [a,b,col] of [[0,.072,'#f3ca7d'],[.072,.928,dye[c]],[.928,1,'#f3ca7d']]){
      const sheet=new T.PlaneGeometry(1,1,b-a>.4?12:2,6);
      const {position,uv}=sheet.attributes;
      for(let j=0;j<position.count;j++){
        const t=1-uv.getY(j),q=a+(b-a)*uv.getX(j);
        const f=sin(q*20+t*.76+c);
        position.setXYZ(j,...at(u+width*(q-.5)+.021*t*t,top-length*t+.021*f*t,
          w+(.028+.022*t)*f-.023*t*t));
      }
      sheet.computeVertexNormals();
      cloth.add(sheet,null,col);
    }
  }
  function stack(u,w,index){
    for(let j=0;j<4+index;j++){
      const colour=dye[(index+j)%5],xx=u+.027*sin(j*3.4);
      const yy=.039+.081*j;
      cloth.add(box(.56,.078,.44),mat(...at(xx,yy,w),0,.033*sin(j)),colour);
      cloth.add(segment(...at(xx-.28,yy,w-.215),...at(xx+.28,yy,w-.215),.04,.04,7),null,colour);
      for(const d of [-1,1])
        cloth.add(box(.033,.08,.485),mat(...at(xx+d*.21,yy,w-.016)),'#efc775');
    }
  }
  function display(type,rail){
    if(type==='textiles'){
      for(let i=-1;i<=1;i++){
        stack(i*.68,.035,i+1);
        drape(i*.68,-.39,rail,1.09+.17*sin(i*2),.53,i+1);
      }
    }else if(type==='pottery'){
      board(0,.051,.181,2.05,.102,.31,'#ad7755');
      for(let i=-2;i<=2;i++){
        const scale=.69+.23*sin(i*1.8);
        const jar=lathe([[.088,0],[.155,.058],[.201,.18],[.18,.261],[.086,.327],
          [.08,.366],[.116,.397],[.11,.416],[.076,.405],[.067,.29],[0,.22]],12);
        clay.add(jar,mat(...at(i*.405,.102,.166),0,0,0,1,scale,1),i%2?'#993e25':'#da8f59');
        clay.add(kit.torus(.2,.009,4,12),mat(...at(i*.405,.102+.18*scale,.166),PI/2),'#ffd48e');
      }
      for(let i=-2;i<=2;i++)for(let k=0;k<=1+(i+2)%3;k++)
        clay.add(lathe([[.06,0],[.145,.105],[.142,.12],[.13,.12],[.069,.042],[0,.04]],10),
          mat(...at(.37*i,k*.046,-.18)),k%2?'#e89f6c':'#b45e36');
    }else{
      const flowers=type==='flowers';
      const palette=flowers?blooms:['#98a644','#c79940','#657227','#bc7927'];
      for(let i=0;i<4;i++)basket((i-1.5)*.516,.04*sin(i),.247,palette[i],flowers);
      if(flowers){
        for(let j=0;j<3;j++)garland(-1.29+j*.86,-.43+j*.86,rail,.42+.16*(j%2),-.39,j%2);
        for(const d of [-1,1])garland(d*1.23,d*1.07,rail,1.02,-.38,1);
        for(let i=0;i<3;i++)garland(-1+i*.665,-.335+i*.665,-.015,.28+.071*i,-.391,i%2);
      }
    }
  }
  return {basket,garland,drape,stack,display};
}

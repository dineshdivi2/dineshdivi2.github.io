// Reduce only character prototypes. Keep the original animated attributes
// and change connectivity, so the same foot, head and cloth motion survives
// a distance change. A batch always honours its closest spectator.
export function crowdDetail(T, root) {
  const ids=new Set(['king-and-court','brahmans','festival-horses','festival-elephants',
    'wrestlers','dancing-women','captains','guard','night-horse-lines','kings-horse',
    'palace-women-procession','maids-of-honour-procession','people']);
  const cache=new Map(), batches=[];
  const eye=new T.Vector3(), local=new T.Vector3(), inv=new T.Matrix4();
  function reduce(g, cell) {
    const p=g.attributes.position, map=new Map(), ix=new Uint32Array(p.count);
    // Keep the lowest vertex in each cell at the sole. Prefer the closest
    // sample to the centre elsewhere, without moving the underlying mesh.
    const score=new Float32Array(p.count);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)/cell,y=p.getY(i)/cell,z=p.getZ(i)/cell;
      const a=Math.round(x),b=Math.round(y),c=Math.round(z);
      const key=(a*2048+b)*2048+c;
      score[i]=b===0?y:(x-a)**2+(y-b)**2+(z-c)**2;
      const old=map.get(key);
      if(old===undefined||score[i]<score[old])map.set(key,i);
    }
    for(let i=0;i<p.count;i++){
      const key=(Math.round(p.getX(i)/cell)*2048+Math.round(p.getY(i)/cell))*2048+Math.round(p.getZ(i)/cell);
      ix[i]=map.get(key);
    }
    const indices=[], seen=new Set();
    for(let i=0;i<p.count;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2];
      if(a===b||a===c||b===c)continue;
      const lo=Math.min(a,b,c), hi=Math.max(a,b,c);
      const key=(lo*p.count+(a+b+c-lo-hi))*p.count+hi;
      if(seen.has(key))continue;
      seen.add(key);
      indices.push(a,b,c);
    }
    // Preserve thin props and tiny accessories if the grid erases them.
    if(indices.length<12 || indices.length>=p.count)return g;
    const out=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))out.setAttribute(name,attr);
    out.setIndex(indices);
    out.boundingBox=g.boundingBox;
    out.boundingSphere=g.boundingSphere;
    return out;
  }
  root.traverse(mesh=>{
    if(!mesh.isMesh || (!ids.has(mesh.userData.elementId)&&!mesh.userData.courtVisitor))return;
    // The horse lines have their own lighter sculpt. Clustering their
    // animated topology destroys cannons, folded ears and trunk tips.
    if (/^restoration (coat|elephantSkin) /.test(mesh.material?.map?.name || '')) return;
    const g=mesh.geometry;
    if(g.index || g.attributes.position.count<180 || mesh.userData.decoration)return;
    if(!cache.has(g))cache.set(g,[g]);
    batches.push({mesh,levels:cache.get(g),level:0});
  });
  return (camera,xrView)=>{
    if(!camera && !xrView)return;
    // Three updates the XR eye's reference-space pose and projection before
    // this frame callback. Here the app camera is unparented and that space
    // is also the scene space used for AR placement.
    if(xrView)eye.copy(xrView.position);
    else camera.getWorldPosition(eye);
    const halfFovTan=xrView?1/xrView.projectionMatrix.elements[5]:Math.tan(camera.fov*Math.PI/360);
    root.updateWorldMatrix(true,true);
    for(const batch of batches){
      const {mesh,levels,level}=batch;
      let parent=mesh;
      while(parent && parent.visible)parent=parent.parent;
      if(parent)continue;
      local.copy(eye).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
      let d2=Infinity;
      if(mesh.isInstancedMesh){
        const a=mesh.instanceMatrix.array;
        for(let i=0;i<mesh.count*16;i+=16){
          const dx=local.x-a[i+12],dy=local.y-a[i+13],dz=local.z-a[i+14];
          d2=Math.min(d2,dx*dx+dy*dy+dz*dz);
        }
      } else {
        if(!levels[0].boundingSphere)levels[0].computeBoundingSphere();
        d2=local.distanceToSquared(levels[0].boundingSphere.center);
      }
      // Uniform site scale includes the AR placement transform.
      const d=Math.sqrt(d2)*mesh.matrixWorld.getMaxScaleOnAxis()*halfFovTan/.45;
      const next=d>(level===2?21:24)?2:d>(level===0?7:6)?1:0;
      if(next===level)continue;
      levels[next]??=reduce(levels[0],next===1?.052:.135);
      mesh.geometry=levels[next];
      batch.level=next;
    }
  };
}

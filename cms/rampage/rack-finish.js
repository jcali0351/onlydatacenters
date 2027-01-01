// Original decorative skins, in host-local metres. No mount, pick or collision nodes.
export function cabinet(T, orv3, lite) {
  const root=new T.Group(), door=new T.Group();
  root.name=orv3?'ORv3 finish':'EIA finish';
  door.name='Cabinet door';root.add(door);
  const h=orv3?2.286:2, f=orv3?.534:.600, mid=h/2;
  const coat=0x42494f, edge=0x86919b, seam=0x10151b, alloy=0x939da4;
  const cube=new T.BoxGeometry(), pos=[],col=[],idx=[],norm=[];
  function bar(x,y,z,w,b,d,c){
    const a=cube.attributes,v=a.position,k=pos.length/3,color=new T.Color(c);
    for(let i=0;i<v.count;i++){
      pos.push(x+w*v.getX(i),y+b*v.getY(i),z+d*v.getZ(i));
      norm.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
      col.push(color.r,color.g,color.b);
    }
    for(const i of cube.index.array)idx.push(i+k);
  }
  function batch(parent,name){
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(idx.slice());
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.59}));
    m.name=name;parent.add(m);pos.length=norm.length=col.length=idx.length=0;
  }
  // Frame perimeter stays outside the 482.6 mm EIA ear span and ORv3 post opening.
  for(const s of [-1,1]){
    bar(.282*s,mid,f+.001,.034,h-.088,.004,coat);
    bar(.267*s,mid,f+.003,.002,h-.113,.002,edge);
    for(const y of [.105,h-.105]){
      bar(.282*s,y,f+.004,.012,.012,.003,alloy);
      bar(.282*s,y,f+.006,.007,.002,.002,seam);
    }
    for(const y of [.026,h-.026]){
      bar(0,y,s*(f+.001),.598,.05,.004,coat);
      for(let i=-4;i<=4;i++)bar(i*.059,y,s*(f+.004),.041,.008,.002,seam);
    }
    if(!lite)for(const y of [mid-.26,mid+.26])
      bar(s*.283,y,f+.004,.016,.033,.003,seam);
  }
  batch(root,'Powdercoat frame');
  for(const s of [-1,1]){
    for(const sign of [-1,1]){
      const y=mid+sign*(h-.134)/4;
      bar(s*.2998,y,0,.0014,(h-.15)/2,2*f-.125,coat);
      bar(s*.3008,y,.33,.0018,.123,.041,seam);
      bar(s*.302,y,.335,.002,.085,.017,edge);
      if(!lite)for(let i=0;i<8;i++)bar(s*.3008,y+.14+i*.013,-.31,.0015,.006,.19,seam);
    }
    bar(.257*s,mid,f+.011,.04,h-.109,.016,coat);
    bar(.238*s,mid,f+.019,.003,h-.11,.003,edge);
    bar(.235*s,mid,f+.013,.004,h-.11,.006,seam);
    bar(0,mid+s*(mid-.076),f+.012,.473,.043,.014,coat);
    bar(0,mid+s*(mid-.097),f+.019,.47,.002,.002,edge);
    for(const y of [.24,mid,h-.24]){
      if(s===-1){
        bar(-.281,y,f+.016,.019,.089,.021,seam);
        bar(-.281,y,f+.028,.013,.046,.006,edge);
      }
    }
  }
  bar(.258,mid,f+.023,.038,.241,.011,seam);
  bar(.258,mid,f+.030,.028,.218,.009,edge);
  bar(.258,mid+.015,f+.038,.022,.157,.015,0x141b20);
  bar(.258,mid+.015,f+.046,.012,.148,.003,coat);
  bar(.258,mid-.081,f+.036,.014,.014,.005,alloy);
  bar(.258,mid-.081,f+.039,.003,.009,.002,seam);
  for(const s of [-1,1]){
    bar(.301*s,mid,0,.0015,.008,2*f-.139,seam);
    for(const y of [.175,h-.175]){
      bar(.301*s,y,-.37,.002,.046,.023,seam);
      bar(.303*s,y,-.37,.002,.026,.012,edge);
    }
  }
  batch(door,'Split panels and recessed latch');
  cube.dispose();
  // Staggered perforations. Mipmapped alpha preserves a clear view at distance.
  const c=document.createElement('canvas');c.width=128;c.height=128;
  const ctx=c.getContext('2d');ctx.fillStyle='#18232d';ctx.fillRect(0,0,128,128);
  ctx.globalCompositeOperation='destination-out';
  for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
    ctx.beginPath();ctx.arc(32*i+16*(j%2),32*j,14.2,0,Math.PI*2);ctx.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(lite?10:14,(h-.195)/(lite?.046:.034));
  const screen=new T.Mesh(new T.PlaneGeometry(.47,h-.195),new T.MeshBasicMaterial({
    map,transparent:true,opacity:lite?.5:.66,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }));
  screen.position.set(0,mid,f+.012);screen.name='Perforated steel';door.add(screen);
  return root;
}

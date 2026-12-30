/*
 * Section models for the engineering yard. Coordinates are exhibit units.
 * +Y up, +Z toward the open service faces. All static geometry in a finish
 * shares one indexed mesh, including the small terminals, cables and vents.
 */
export function equipment(T, type) {
  const root = new T.Group();
  root.name = 'Equipment · ' + type;
  const { PI, sin, cos } = Math, tau = 2 * PI;
  const navy = 0x183349, ink = 0x091928, dark = 0x102536, slate = 0x425e73;
  const zinc = 0x819cae, steel = 0xb2c9d3, pearl = 0xe4eff2, ice = 0xa6daf1;
  const blue = 0x146da2, teal = 0x087585, board = 0x105769, violet = 0x796bad;
  const brass = 0xe7aa56, amber = 0xff9c34, copper = 0xd86c38, red = 0xcb5145;
  const aqua = 0x27eada, sky = 0x55cffa, green = 0xaafe9a;
  const colors = new Map(), shapes = new Map();
  const position = new T.Vector3(), axis = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const temp = new T.Vector3(), normal = new T.Vector3(), orientation = new T.Quaternion();
  const transform = new T.Matrix4(), normals = new T.Matrix3();
  const scale = new T.Vector3(), rotation = new T.Euler();
  const batches = new Map();
  let group = root;

  // All coordinates except the footing are relative to the working deck.
  function draw(geometry, color) {
    const finish = color === aqua || color === sky || color === green ? 'signal' :
      (color === copper || color === zinc || color === steel || color === brass ? 'alloy' : 'paint');
    if (!batches.has(finish)) batches.set(finish, {xyz:[], rgb:[], normals:[], indices:[]});
    const data = batches.get(finish);
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    const c = colors.get(color);
    const {position:p, normal:n} = geometry.attributes;
    const base = data.xyz.length / 3;
    normals.getNormalMatrix(transform);
    for (let i = 0; i < p.count; i++) {
      temp.fromBufferAttribute(p, i).applyMatrix4(transform);
      normal.fromBufferAttribute(n, i).applyMatrix3(normals).normalize();
      data.xyz.push(temp.x, temp.y, temp.z);
      data.normals.push(normal.x, normal.y, normal.z);
      data.rgb.push(c.r, c.g, c.b);
    }
    const idx = geometry.index;
    for (let i = 0; i < (idx ? idx.count : p.count); i++) {
      data.indices.push(base + (idx ? idx.getX(i) : i));
    }
  }
  function flush() {
    for (const [finish, data] of batches) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(data.xyz, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(data.normals, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(data.rgb, 3));
      g.setIndex(data.indices);
      const m = finish === 'signal' ? new T.MeshBasicMaterial({vertexColors:true}) :
        new T.MeshStandardMaterial({vertexColors:true, roughness:finish === 'paint' ? .67 : .43,
                                    metalness:finish === 'paint' ? .05 : .34});
      const mesh = new T.Mesh(g, m);
      mesh.name = type + ' · ' + finish;
      mesh.castShadow = mesh.receiveShadow = finish !== 'signal';
      group.add(mesh);
    }
    batches.clear();
  }
  function shape(key, factory) {
    if (!shapes.has(key)) shapes.set(key, factory());
    return shapes.get(key);
  }
  function place(geometry, c, x,y,z, w,h,d, rx=0,ry=0,rz=0) {
    transform.compose(position.set(x,y,z),orientation.setFromEuler(rotation.set(rx,ry,rz)),scale.set(w,h,d));
    draw(geometry,c);
  }
  const cube = new T.BoxGeometry();
  function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    place(cube,c,x,y,z,w,h,d,rx,ry,rz);
  }
  function slab(c,x,y,z,w,h,d,b=.12) {
    const g = shape([w,d,b].join(','), () => {
      const a=w/2, f=d/2;
      const contour = new T.Shape();
      contour.moveTo(-a+b,-f);
      for (const [u,v] of [[a-b,-f],[a,b-f],[a,f-b],[a-b,f],[b-a,f],[-a,f-b],[-a,b-f]]) contour.lineTo(u,v);
      contour.closePath();
      return new T.ExtrudeGeometry(contour,{depth:1,bevelEnabled:false}).rotateX(-PI/2);
    });
    place(g,c,x,y-h/2,z,1,h,1);
  }
  function cylinder(c,x,y,z,r,h,dir='y',n=16,r2=r) {
    const ratio = r2/r;
    const g = shape('c'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n));
    place(g,c,x,y,z,r,h,r,dir==='z'? PI/2:0,0,dir==='x'? -PI/2:0);
  }
  function line(c,a,b,r,n=8) {
    axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length = axis.length();
    if (length < .0001) return;
    position.set(...a).addScaledVector(axis,.5);
    transform.compose(position,orientation.setFromUnitVectors(up,axis.normalize()),scale.set(r,length,r));
    draw(shape('c'+n+':1',()=>new T.CylinderGeometry(1,1,1,n)),c);
  }
  function pipe(c,r,...pts) {
    for (let i=1; i<pts.length; i++) {
      line(c,pts[i-1],pts[i],r);
      if (i < pts.length-1) place(shape('elbow',()=>new T.SphereGeometry(1,8,5)),c,...pts[i],r,r,r);
    }
  }
  function cable(c,r,...pts) {
    const curve = new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const g = new T.TubeGeometry(curve,pts.length*3, r, 6, false);
    transform.identity();
    draw(g,c);
    g.dispose();
  }
  function hoop(c,x,y,z,r,h,dir='y') {
    const g = shape('r'+h/r,()=>new T.TorusGeometry(1,h/r,5,24));
    place(g,c,x,y,z,r,r,r,dir==='y'? PI/2:0,dir==='x'? PI/2:0);
  }
  function vent(x,y,z,w,h,count=8,side=false) {
    if (side) box(ink,x,y,z,.05,h,w);
    else box(ink,x,y,z,w,h,.05);
    for (let i=0;i<count;i++) {
      const v = y-h/2+(i+.5)*h/count;
      if (side) box(slate,x+.04,v,z,.085,h*.46/count,w-.06);
      else box(slate,x,v,z+.04,w-.06,h*.46/count,.085);
    }
  }
  function controller(x,y,z,w=1,h=1.52) {
    box(pearl,x,y,z,w,h,.35);
    box(navy,x,y+.15*h,z+.19,w*.74,h*.38,.045);
    box(blue,x,y+.18*h,z+.22,w*.57,h*.21,.028);
    for(let i=0;i<3;i++) box(i===0?green:i===1?aqua:red,x+w*(i-1)*.19,y-.12*h,z+.2,w*.117,.08,.06);
    vent(x,y-.33*h,z+.19,w*.68,h*.15,3);
  }
  function rail(a,b,y,z) {
    for (let k=0;k<=4;k++) box(amber,a+(b-a)*k/4,y+.34,z,.048,.68,.048);
    for (const h of [.29,.67]) box(amber,(a+b)/2,y+h,z,b-a+.04,.045,.049);
  }
  function foundation() {
    slab(ink,0,-.204,0,7.56,.19,7.56,.45);
    slab(slate,0,-.123,0,7.8,.107,7.8,.47);
    slab(zinc,0,-.061,0,7.74,.12,7.74,.45);
    slab(steel,0,-.019,0,7.65,.036,7.65,.43);
    for (const v of [-2.5,-1.25,0,1.25,2.5]) {
      box(zinc,v,0,0,.018,.004,7.64);
      box(zinc,0,0,v,7.64,.004,.018);
    }
    for (const s of [-1,1]) {
      box(navy,s*3.66,.004,0,.139,.018,6.52);
      for(let i=-20;i<=20;i++) box(zinc,s*3.66,.016,i*.155,.145,.019,.055);
      for(const z of [-3.47,3.47]){
        box(pearl,s*3.08,.012,z,.6,.025,.052);
        box(pearl,s*3.35,.012,z*.91,.052,.025,.64);
      }
      for(let i=0;i<5;i++) box(amber,s*(2.32+i*.21),-.115,3.904,.12,.083,.01,0,0,.26);
    }
  }

  function powerStation() {
    // Rear intake/filtration house with divided ducts and access walkway.
    slab(navy,.67,.23,-1.98,5.25,.45,2.43);
    box(steel,.67,1.63,-2,5,2.62,2.24);
    for(let i=0;i<5;i++) {
      const x=-1.16+.92*i;
      vent(x,1.77,-.856,.79,1.85,11);
      box(pearl,x,2.84,-.827,.84,.11,.08);
    }
    vent(3.2,1.66,-2,1.85,1.89,12,true);
    slab(pearl,.67,2.99,-2,5.18,.16,2.39);
    for (const x of [-.68,.7,2.08]) {
      box(slate,x,3.17,-2,1.19,.23,1.57);
      for(let k=-3;k<=3;k++)box(steel,x,3.31,-2+k*.19,1.1,.055,.084);
    }
    rail(-1.8,3.12,3.04,-3.08);
    // Flue liner, rain lip, inspection bands and exhaust transition.
    const x=-2.62,z=-2.25;
    slab(slate,x,.28,z,1.73,.55,1.79);
    cylinder(steel,x,2.83,z,.73,4.94,'y',28,.51);
    for (let i=0;i<8;i++) cylinder(i===6?amber:zinc,x,.9+.61*i,z,.746-i*.027,i===6?.26:.062,'y',28);
    cylinder(navy,x,5.29,z,.54,.095,'y',28);
    cylinder(ink,x,5.34,z,.438,.02,'y',28);
    hoop(steel,x,5.32,z,.514,.043);
    pipe(zinc,.54,[x,1.39,-1.88],[x,1.39,1.02],[-1.94,1.39,1.02]);
    for (const v of [-1.27,-.22,.55])cylinder(steel,x,1.39,v,.61,.12,'z');
    // Turbine casing, shaft coupling and finned alternator.
    slab(navy,0,.21,1.02,6.71,.4,2.39);
    for (const u of [-1.78,-.38,1.17,2.76]) box(slate,u,.71,1.02,.33,.77,1.16);
    const shaft=(u,r,w,c,r2=r)=>cylinder(c,u,1.39,1.02,r,w,'x',24,r2);
    shaft(-1.66,.59,1.12,steel,.84);
    shaft(-.59,.84,1.08,zinc);
    for(let i=0;i<7;i++)shaft(-1.95+i*.3,.72+Math.min(i,3)*.059,.078,i===2?copper:steel);
    shaft(.24,.57,.61,amber);
    shaft(1.74,.88,2.37,teal);
    for(let k=0;k<22;k++) {
      const a=k*tau/22;
      box(blue,1.78,1.39+.89*cos(a),1.02+.89*sin(a),2.09,.117,.071,a);
    }
    for(const u of [.63,2.85])shaft(u,.97,.17,steel);
    shaft(3.05,.69,.27,navy);shaft(3.2,.42,.12,zinc);shaft(3.28,.22,.14,brass);
    for(const [i,c] of [copper,steel].entries()){
      const y=2.46+.2*i;
      pipe(c,.079,[-1.42+.3*i,1.83,1.1],[-1.42+.3*i,y,1.1],[.27+.26*i,y,1.1],[.27+.26*i,y,-.89]);
    }
    for(let i=0;i<3;i++) pipe(i===1?blue:copper,.058,[-2.67+.27*i,1.14,1.2],[-2.67+.27*i,.55+i*.17,2.27],[.34,.55+i*.17,2.27],[.34,.55+i*.17,1.42]);
    controller(2.56,.97,2.51,1.2,1.87);
    rail(-2.97,1.59,.09,2.98);
  }

  function substation() {
    const bushing=(x,y,z,h,r)=> {
      cylinder(steel,x,y+h/2,z,r*.53,h);
      for(let i=0;i<6;i++)cylinder(i%2?slate:navy,x,y+h*(i+1)/7,z,r,.087,'y',12,r*.72);
      cylinder(brass,x,y+h,z,r*.58,.12);
    };
    slab(slate,0,.18,.44,5.18,.34,3.57);
    box(zinc,0,1.43,.38,3.79,2.16,2.29);
    for(const y of [.52,2.45])box(steel,0,y,.38,4.05,.16,2.57);
    for(const s of [-1,1]) {
      for(let i=0;i<12;i++){
        box(slate,s*(.2+i*.139),1.48,1.72,.08,1.55,.59);
        box(steel,s*(.2+i*.139),1.48,2.018,.09,1.55,.049);
        box(slate,s*2.06,1.48,-.51+i*.165,.62,1.54,.093);
      }
      for(const y of [.68,2.28]) box(steel,s*.98,y,1.83,1.83,.118,.25);
    }
    // Oil conservator and level indicator.
    cylinder(steel,0,2.86,1.47,.353,3.52,'x',20);
    for(const x of [-1.28,1.28]) cylinder(slate,x,2.86,1.47,.39,.106,'x',20);
    cylinder(navy,1.78,2.86,1.47,.229,.052,'x');
    cylinder(amber,1.82,2.86,1.47,.13,.055,'x');
    for(const x of [-1.25,0,1.25]) {
      bushing(x,2.57,.22,1.1,.232);
      bushing(x,2.58,-.41,.63,.163);
    }
    // Open-frame lattice gantry and three suspended phases.
    for(const x of [-3.04,3.04]){
      slab(slate,x,.24,-2.25,.94,.47,1.09);
      for(const s of [-1,1]){
        for(const t of [-1,1])box(steel,x+s*.297,2.68,-2.25+.296*t,.071,4.67,.071);
        for(let i=0;i<6;i++){
          const y=.46+i*.73,flip=i%2?1:-1;
          line(zinc,[x-.297*flip,y,-2.25+.296*s],[x+.297*flip,y+.73,-2.25+.296*s],.035);
          line(zinc,[x+.297*s,y,-2.25-.296*flip],[x+.297*s,y+.73,-2.25+.296*flip],.035);
        }
      }
      controller(x,.79,.37,.82,1.48);
    }
    for(const z of [-2.55,-1.95]){
      for(const y of [4.74,5.18])box(steel,0,y,z,6.76,.078,.078);
      for(let i=0;i<16;i++){
        const y=i%2 ? 4.74:5.18;
        line(zinc,[-3.36+i*.42,y,z],[-2.94+i*.42,9.92-y,z],.036);
      }
    }
    for(let i=-1;i<=1;i++){
      const x=i*1.99;
      bushing(x,3.96,-1.95,.82,.158);
      cable(brass,.042,[x,3.96,-1.95],[i*1.76,3.62,-1.22],[i*1.37,3.83,-.46],[i*1.25,3.67,.22]);
      cylinder(zinc,x,1.01,-2.86,.104,2);
      bushing(x,2.01,-2.86,.92,.19);
      cable(copper,.039,[x,2.93,-2.86],[x,3.42,-2.52],[x,3.96,-1.95]);
    }
    for(const x of [-1.35,1.35])controller(x,.74,2.8,1.09,1.45);
  }

  function backup() {
    // Day tank, bedplate, acoustic enclosure and open service bay.
    slab(navy,0,.35,0,6.94,.66,4.43);
    for(const s of [-1,1]){
      box(zinc,0,.67,s*2.18,6.78,.135,.132);
      box(slate,0,.32,s*2.21,5.94,.31,.046);
      for(let i=0;i<10;i++)box(amber,-2.92+.644*i,.32,s*2.24,.102,.141,.03);
      for(const x of [-3.26,3.26])box(pearl,x,2.05,s*1.87,.147,2.86,.217);
    }
    box(steel,0,1.98,-1.87,6.58,2.74,.196);
    for (let i=-5;i<=5;i++)box(pearl,i*.58,2,-1.74,.12,2.66,.084);
    box(ink,2.37,1.96,0,1.87,2.58,3.68);
    for(const x of [1.43,3.24])box(steel,x,2,0,.136,2.61,3.9);
    vent(2.35,1.97,1.91,1.61,2.33,15);
    vent(3.356,1.98,0,3.37,2.28,16,true);
    box(steel,-3.18,1.93,0,.28,2.51,3.8);
    // Alternator, crankcase and six cylinders.
    cylinder(blue,-2.31,1.67,.13,.798,1.29,'x',24);
    for (let i=0;i<5;i++) cylinder(i===4?amber:teal,-2.88+i*.278,1.67,.13,.87,.12,'x');
    box(teal,-.18,1.43,.3,2.58,.93,1.31);
    for (let i=0;i<6;i++){
      const x=-1.29+i*.452;
      box(blue,x,2.02,.55,.383,.62,.97,.35);
      box(ice,x,2.372,.691,.385,.153,.88,.35);
      pipe(brass,.042,[x,2.1,1.04],[x,1.81,1.32],[x,1.4,1.32]);
      cylinder(slate,x,2.48,-.28,.135,.495);
    }
    cylinder(slate,-.1,2.68,-.28,.206,2.58,'x');
    pipe(copper,.121,[1.11,2.68,-.28],[1.11,2.68,1.43],[1.11,1.36,1.43],[-.94,1.36,1.43]);
    controller(-2.71,1.9,1.79,.95,2.36);
    // Rear portion of the roof, with silencer and exhaust outlet.
    slab(pearl,0,3.38,-.75,6.79,.22,2.59);
    box(steel,0,3.36,1.91,6.71,.175,.195);
    for(const x of [-3.25,-1.84,1.47,3.25])box(steel,x,3.34,1.24,.195,.184,1.51);
    for(const x of [-1.7,1.66])pipe(slate,.163,[x,2.52,-.31],[x,4,-.31],[x*.49,4,-.31]);
    cylinder(zinc,0,4,-.31,.405,3.01,'x',24);
    for(const x of [-1.11,1.11]){
      box(navy,x,3.66,-.31,.21,.36,.891);
      cylinder(steel,x,4,-.31,.442,.111,'x');
    }
    cylinder(slate,1.66,4.38,-.31,.206,.87);
    cylinder(ink,1.66,4.82,-.31,.158,.019);
    cylinder(steel,1.66,4.69,-.31,.255,.108);
  }

  function batteryGallery() {
    // Power conversion cabinets, rows of serviceable battery drawers.
    slab(slate,0,.14,-.15,6.6,.25,5.66);
    for(let i=0;i<5;i++){
      const x=(i-2)*1.22;
      box(navy,x,2.03,-1.58,1.195,3.58,1.98);
      box(steel,x,3.84,-1.58,1.16,.09,1.88);
      box(pearl,x,2.05,-.55,1.11,3.46,.135);
      box(zinc,x,2.07,-.463,.016,3.38,.02);
      vent(x,1.28,-.436,.89,1.54,11);
      vent(x,3.24,-.436,.89,.62,5);
      box(slate,x,2.61,-.425,.583,.413,.135);
      box(i===2?green:sky,x,2.63,-.35,.418,.23,.04);
      for (let j=-3;j<=3;j++)box(slate,x+.121*j,3.899,-1.53,.052,.026,1.37);
    }
    for(const s of [-1,1]) {
      const z=1.67;
      for (let i=0;i<2;i++){
        const x=s*(.89+1.53*i);
        box(ink,x,1.6,z,1.43,2.67,1.51);
        for (let j=0;j<6;j++){
          const y=.511+j*.432;
          box(slate,x,y,z+.755,1.33,.349,.32);
          box(steel,x,y,z+.91,1.23,.282,.05);
          for (const n of [-1,1]){
            box(n===s?red:navy,x+n*.48,y,z+.974,.117,.117,.082);
            box(navy,x+n*.16,y,z+.953,.174,.05,.05);
          }
          box(j===5?green:aqua,x,y+.077,z+.954,.36,.043,.025);
        }
        box(teal,x,2.991,z,1.42,.08,1.55);
        box(ice,x,3.05,z,1.12,.078,.709);
        for(const n of [-1,1])cylinder(n===s?red:navy,x+n*.49,3.092,z-.561,.091,.183);
      }
      // Feed and return, separated on individual supports.
      for (const n of [-1,1]){
        const x=s*(1.76+n*.241);
        const c=n===s?copper:brass;
        box(c,x,4.19,.19,.18,.079,3.73);
        box(c,x,3.57,2,.179,1.31,.087);
        box(c,x,4.02,-1.65,.179,.41,.089);
      }
      box(steel,s*1.76,4.07,.45,1.07,.13,.18);
      box(slate,s*2.25,2.14,.46,.116,3.68,.13);
    }
    for(const s of [-1,1])box(amber,s*3.29,.282,.25,.048,.042,4.27);
  }

  function dataHall() {
    slab(pearl,0,.148,0,6.92,.29,6.77);
    for(let i=-4;i<=4;i++){
      box(zinc,0,.3,i*.71,6.77,.018,.018);
      box(zinc,i*.71,.3,0,.018,.018,6.71);
    }
    box(steel,0,1.67,-3.16,6.72,2.72,.143);
    for(let i=-3;i<=3;i++)box(pearl,i*1.05,1.68,-3.03,.1,2.79,.121);
    for(const s of [-1,1]){
      const z=s*1.35;
      for(let i=-2;i<=2;i++){
        const x=i*1.114;
        box(navy,x,1.806,z,1.081,3,1.46);
        box(ink,x,1.84,z+.743,.943,2.795,.055);
        box(slate,x,3.31,z,1.046,.088,1.39);
        for(let n=-2;n<=2;n++)box(dark,x+n*.14,3.369,z,.075,.051,1.06);
        for(let j=0;j<11;j++){
          const y=.57+j*.242;
          box(j%4===2?slate:navy,x,y,z+.787,.87,.172,.065);
          box(j%3?green:sky,x-.33,y,z+.833,.067,.061,.03);
          if(j%4===2)box(aqua,x+.19,y,z+.833,.37,.057,.036);
        }
        for(const n of [-1,1])box(zinc,x+n*.49,1.85,z+.75,.031,2.87,.11);
        box(sky,x,3.063,z+.827,.79,.055,.03);
        pipe(blue,.065,[x,3.36,z],[x,3.72,z],[x,3.90,z-.23]);
      }
      for(const x of [-2.963,2.963]){
        box(steel,x,2.098,z,.123,3.57,.179);
        box(amber,x,.62,z,.178,.579,.232);
      }
      for(const n of [-1,1])box(steel,0,3.91,z+n*.402,6.24,.19,.081);
      for(let k=-10;k<=10;k++)box(zinc,k*.303,3.846,z,.059,.066,.753);
      for (let k=-1;k<=1;k++){
        const c=k===1?copper:k===0?blue:aqua;
        const offset=z+k*.177;
        pipe(c,.064,[-3.094,.63,offset],[-3.094,4.029,offset],[3.094,4.029,offset],[3.094,.63,offset]);
      }
      box(teal,0,.326,z+1.29,5.97,.037,.105);
    }
    // An overhead bridge leaves the central aisle open.
    for(const x of [-3.09,3.09]){
      box(steel,x,4.223,0,.23,.117,3.76);
      for(const s of [-1,1])box(s===1?amber:blue,x+s*.072,4.306,0,.061,.087,3.21);
    }
  }

  const fans=[];
  function chiller() {
    // Two mirrored dry coolers with V-bank heat exchangers.
    for(const s of [-1,1]) {
      const z=s*1.48;
      slab(slate,-.33,.191,z,5.82,.38,2.59);
      for (const x of [-2.99,-.32,2.31]){
        for (const n of [-1,1]){
          box(steel,x,1.29,z+.94*n,.155,1.96,.156);
          line(steel,[x,.41,z+.94*n],[x,1.74,z-.41*n],.072);
        }
      }
      for(const n of [-1,1]) {
        box(navy,-.33,1.784,z+.826*n,5.49,1.561,.167,.507*n);
        for(let i=-16;i<=16;i++)box(zinc,-.33+i*.164,1.735,z+.937*n,.048,1.49,.076,.507*n);
        box(steel,-.33,1.078,z+.56*n,5.58,.12,.29);
      }
      slab(pearl,-.33,2.577,z,5.883,.249,2.832);
      for (const x of [-2.169,-.33,1.509]){
        cylinder(slate,x,2.773,z,.896,.194,'y',32);
        cylinder(ink,x,2.855,z,.826,.107,'y',32);
        hoop(zinc,x,2.975,z,.856,.036);
        for(const radius of [.38,.623])hoop(slate,x,3.025,z,radius,.018);
        for(let k=0;k<4;k++)box(zinc,x,3.038,z,1.695,.029,.029,0,k*PI/4);
        fans.push([x,2.947,z]);
      }
    }
    // Supply and return manifolds and local control cabinet.
    for (const n of [-1,1]){
      const y=1.64+n*.271;
      const c=n===1?blue:copper;
      pipe(c,.132,[2.07,y,-1.48],[2.85,y,-1.48],[2.85,y,2.11],[2.85,.29,2.11]);
      for(const z of [-1.19,-.64,1.41,1.93]) cylinder(steel,2.85,y,z,.174,.088,'z');
      line(c,[2.85,y,1.48],[2.26,y,1.48],.132);
    }
    controller(2.949,1.28,2.545,1.01,2.48);
    pipe(blue,.095,[-2.74,.71,1.5],[-2.74,.71,2.94],[1.77,.71,2.94],[1.77,.71,1.54]);
  }

  function network() {
    // Patch fields and paired cages. Bundled links follow the service loops.
    slab(slate,0,.178,-.52,6.879,.355,3.21);
    for(const x of [-2.05,2.05]){
      box(navy,x,2.27,-.49,2.264,3.85,2.545);
      box(steel,x,4.231,-.49,2.338,.139,2.62);
      for(let k=-5;k<=5;k++)box(slate,x+k*.161,4.31,-.49,.071,.041,1.64);
      for(const n of [-1,1]){
        box(zinc,x+n*1.081,2.263,.835,.091,3.806,.182);
        for(let i=-2;i<=2;i++) box(slate,x+n*1.141,2.24,-.41+i*.405,.069,3.59,.155);
      }
      for(let i=0;i<6;i++){
        const y=.76+i*.59;
        box(steel,x,y,.912,2.005,.512,.192);
        for(let r=0;r<5;r++){
          const xx=x+(r-2)*.359;
          box(ink,xx,y,1.008,.316,.33,.108);
          box(r===4?sky:teal,xx,y+.055,1.074,.228,.089,.04);
          box(i===5?amber:green,xx,y-.093,1.074,.237,.042,.048);
        }
      }
      box(navy,x,4.314,.511,1.912,.05,.224);
      for(let i=-5;i<=5;i++)box(sky,x+i*.148,4.34,.511,.072,.021,.105);
    }
    for (let i=0;i<6;i++) {
      const y=.76+i*.59;
      const c=[amber,blue,sky,violet,aqua,brass][i];
      for (const j of [-1,1]){
        const x=1.5115+j*.1795,z=1.527+i*.122+j*.064;
        for (const s of [-1,1]) {
          box(navy,s*x,y,1.256,.194,.191,.394);
          box(c,s*x,y,1.433,.134,.139,.142);
        }
        cable(c,.043,[-x,y,1.419],[-x,y-.05,z],[-1.167,y-.151,z+.245],
          [0,y-.313,z+.344],[1.167,y-.151,z+.245],[x,y-.05,z],[x,y,1.419]);
      }
    }
    for(const z of [-1.432,-.96]){
      box(zinc,0,4.628,z,5.788,.136,.081);
      for(const x of [-2.816,2.816])box(steel,x,4.47,z,.095,.347,.105);
    }
    for(let j=-8;j<=8;j++)box(slate,.335*j,4.58,-1.18,.075,.063,.424);
    for(let k=-1;k<=1;k++){
      const z=-1.181+k*.134;
      pipe(k===0?sky:blue,.053,[-2.37,4.284,z],[-2.37,4.708,z],[2.37,4.708,z],[2.37,4.284,z]);
    }
  }

  function accelerator() {
    // An enlarged carrier, edge fingers, power stages and package substrate.
    slab(navy,0,.292,0,7.067,.53,6.684);
    slab(board,0,.618,0,6.943,.146,6.677);
    for (const s of [-1,1]) {
      for(const t of [-1,1]){
        cylinder(steel,s*3.11,.712,t*2.982,.184,.086);
        cylinder(navy,s*3.11,.768,t*2.982,.093,.045,'y',6);
      }
      for (let i=-4;i<=4;i++){
        const z=i*.578;
        box(navy,s*2.847,.866,z,.527,.356,.487);
        box(zinc,s*2.847,1.081,z,.454,.111,.445);
        box(slate,s*2.847,1.141,z,.267,.022,.096);
        cylinder(steel,s*3.253,.933,z,.129,.456);
        cylinder(ink,s*3.253,1.166,z,.111,.043);
        for (let j=-1;j<=1;j++)box(brass,s*2.01,.702,z+j*.103,1.04,.017,.039);
      }
      for(let i=0;i<3;i++){
        const x=s*(.58+i*.737);
        box(ink,x,.81,-2.78,.62,.242,.684);
        box(teal,x,1.006,-2.78,.455,.147,.551);
        for (let j=-1;j<=1;j++)box(ice,x+j*.111,1.085,-2.78,.041,.023,.442);
      }
      for (let k=0;k<4;k++){
        const z=(k-1.5)*.932;
        box(zinc,s*1.836,.866,z,.711,.357,.838);
        box(violet,s*1.836,1.078,z,.643,.136,.78);
        for(let n=0;n<3;n++)box(ice,s*1.836,1.153,z-.228+n*.15,.407,.019,.041);
      }
    }
    for(let k=-20;k<=20;k++){
      if(k===-10)continue;
      const x=k*.124;
      box(brass,x,.703,3.007,.087,.034,.649);
      box(copper,x,.698,2.373,.031,.023,.643);
    }
    slab(navy,0,.978,0,2.776,.603,3.864);
    slab(zinc,0,1.318,0,2.797,.136,3.886);
    slab(copper,0,1.561,0,2.715,.361,3.797,.234);
    slab(brass,0,1.767,0,2.401,.085,3.49,.209);
    for(let k=-6;k<=6;k++)box(copper,k*.168,1.832,.349,.085,.068,2.293);
    for(const s of [-1,1]) {
      for(const t of [-1,1])cylinder(steel,s*1.146,1.799,t*1.532,.102,.121,'y',6);
      const x=s*.637;
      for (let i=0;i<3;i++)cylinder(i===1?zinc:steel,x,1.959+i*.203,-1.078,.313-.037*i,.205,'y',8);
      const c=s===1?blue:red;
      cable(c,.153,[x,2.391,-1.078],[x,2.889,-1.078],[x*1.487,3.169,-1.535],[x*1.887,2.984,-2.615],[x*1.887,2.15,-2.869]);
      cylinder(steel,x*1.887,1.604,-2.869,.223,1.121);
      cylinder(c,x*1.887,2.141,-2.869,.241,.147);
    }
  }

  const models = {plant:powerStation,grid:substation,gen:backup,ups:batteryGallery,
                  hall:dataHall,cool:chiller,fiber:network,gpu:accelerator};
  if (!Object.prototype.hasOwnProperty.call(models,type)) throw new RangeError('Unknown circuit module: '+type);
  foundation();
  models[type]();
  flush();
  root.children.forEach(mesh=>{mesh.position.y=.3;});
  for (const [x,y,z] of fans) {
    group = new T.Group();
    group.position.set(x,y+.3,z);
    group.userData.spin = 1.6;
    group.name = 'Dry cooler rotor';
    root.add(group);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      box(zinc,sin(a)*.478,0,cos(a)*.478,.193,.035,.563,0,a+.268);
    }
    cylinder(zinc,0,0,0,.205,.108);
    flush();
  }
  cube.dispose();
  for (const geometry of shapes.values()) geometry.dispose();
  return root;
}

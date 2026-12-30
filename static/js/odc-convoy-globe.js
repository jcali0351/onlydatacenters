/* CONVOY • orthographic plant atlas. Distances and paths are illustrative. */
(() => {
  'use strict';
  const rad = Math.PI / 180, tau = Math.PI * 2;
  const {sin, cos, sqrt, abs, min, max, hypot} = Math;
  const clamp = (v, lo, hi) => min(hi, max(lo, v));
  const wrap = v => ((v + 180) % 360 + 360) % 360 - 180;
  const valid = p => p && Number.isFinite(p.lon) && Number.isFinite(p.lat) && abs(p.lat) <= 90 && abs(p.lon) <= 180;
  const unit = (lon, lat) => [cos(lat*rad)*cos(lon*rad), sin(lat*rad), cos(lat*rad)*sin(lon*rad)];
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const colors = {operating:'#57f2e0', planned:'#b6a5ff', under_construction:'#ffc478', not_confirmed:'#9cabc1'};
  const originColor = '#5cffe0', siteColor = '#ffbf73';
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x,y,r,0,tau); };
  function wash(g,x,y,r,stops) {
    const fill = g.createRadialGradient(x,y,0,x,y,r);
    for (const [t,color] of stops) fill.addColorStop(t,color);
    return fill;
  }

  // Interpolate in the tangent plane, including a stable choice for antipodes.
  function connection(a,b) {
    if (!a || !b) return [];
    const d = clamp(dot(a,b),-1,1), angle = Math.acos(d);
    if (angle < 1e-6) return [];
    let tangent = b.map((v,i) => v-d*a[i]);
    if (hypot(...tangent) < 1e-8) {
      const reference = abs(a[1]) < .9 ? [0,1,0] : [1,0,0];
      tangent = reference.map((v,i) => v-dot(reference,a)*a[i]);
    }
    const norm = hypot(...tangent);
    return Array.from({length:129}, (_,i) => {
      const t = i/128;
      const v = a.map((x,j) => x*cos(t*angle) + tangent[j]/norm*sin(t*angle));
      return {v, elevation:1 + sin(Math.PI*t)*min(.22, angle*.17)};
    });
  }

  // The local one-degree mask doubles as a coastal relief map.
  function terrain(land) {
    const key = (x,y) => y*360 + ((x+360)%360);
    const mask = new Set(land.map(([x,y]) => key(x,y)));
    return land.map(([x,y]) => {
      const coast = !mask.has(key(x+1,y)) || !mask.has(key(x-1,y)) ||
                    !mask.has(key(x,y+1)) || !mask.has(key(x,y-1));
      return {v:unit(x,y), coast, grain:.84+.16*sin(x*78.233+y*13.7), width:sqrt(cos(y*rad))};
    });
  }

  window.odcConvoyGlobe = (canvas, {land=[],onPick=()=>{}}={}) => {
    const g = canvas.getContext('2d'), surface = document.createElement('canvas');
    const sea = surface.getContext('2d'), dots = terrain(land);
    const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
    let width=0, height=0, cx, cy, r, dpr, lon=-32, lat=31, scale=1;
    let plants=[], selected=null, site=null, arc=[], pins=[], hovered=null;
    let drag=null, pan=null, dirty=true, visible=true, paused=false, frame=0, then=0, clock=0;
    let right, up, forward;
    const still = () => paused || motion.matches;
    function project(v, elevation=1) {
      const x=dot(v,right)*elevation, y=dot(v,up)*elevation, z=dot(v,forward);
      // Allow roundoff at the horizon, where antipodal endpoints both sit.
      return {x:cx+r*x, y:cy-r*y, visible:z>=-1e-9 || (elevation>1 && x*x+y*y>1)};
    }
    function parallel(start,end,position) {
      let drawing=false;
      sea.beginPath();
      for (let t=start;t<=end;t+=2) {
        const p=project(position(t));
        if (p.visible) drawing ? sea.lineTo(p.x,p.y) : sea.moveTo(p.x,p.y);
        drawing=p.visible;
      }
      sea.stroke();
    }

    // Cache all geographic detail. The animation only repaints the route and beacons.
    function paintSurface() {
      dirty=false;
      r=min(width,height)*.425*scale;
      forward=unit(lon,lat); right=unit(lon+90,0); up=unit(lon,lat+90);
      sea.clearRect(0,0,width,height);
      sea.fillStyle=wash(sea,cx,cy,r*1.27,[[0,'#0284ff00'],[.78,'#109aff4f'],[.83,'#0077ef21'],[1,'#0077ef00']]);
      sea.fillRect(0,0,width,height);
      sea.save();
      sea.translate(cx,cy);
      sea.strokeStyle='#63c7ff50'; sea.lineWidth=.75;
      circle(sea,0,0,r+10); sea.stroke();
      sea.beginPath();
      for(let i=0;i<120;i++) {
        sea.moveTo(r+10,0); sea.lineTo(r+(i%10===0?19:i%5===0?15:12),0);
        sea.rotate(tau/120);
      }
      sea.stroke();
      sea.strokeStyle='#79ddffcc'; sea.lineWidth=1.3;
      for(let i=0;i<4;i++) {
        sea.beginPath(); sea.arc(0,0,r+10,-.043,.043);
        sea.moveTo(r+7,0); sea.lineTo(r+19,0);
        sea.stroke();
        sea.rotate(Math.PI/2);
      }
      sea.restore();
      circle(sea,cx,cy,r);
      sea.save(); sea.clip();
      sea.fillStyle=wash(sea,cx-r*.4,cy-r*.59,r*1.6,[[0,'#134c80'],[.43,'#092851'],[.77,'#041831'],[1,'#020c21']]);
      sea.fillRect(0,0,width,height);
      sea.lineWidth=.72; sea.strokeStyle='#6cafeb35';
      for(let x=-180;x<180;x+=15) parallel(-90,90,y=>unit(x,y));
      for(let y=-75;y<=75;y+=15) {
        sea.strokeStyle=y===0?'#85daff72':'#6cafeb35';
        parallel(-180,180,x=>unit(x,y));
      }

      const size=r*rad;
      for(const tile of dots) {
        const z=dot(tile.v,forward);
        if(z<=0) continue;
        const x=dot(tile.v,right), y=dot(tile.v,up);
        const light=clamp(.55-.24*x+.29*y+.14*z,.16,1);
        const s=size*(.43+.32*z)*tile.width;
        sea.globalAlpha=tile.grain*light;
        sea.fillStyle=tile.coast?'#a4f6ff':'#43b3ff';
        const sy=s*clamp(1-.6*abs(y),.55,1);
        sea.fillRect(cx+r*x-s*.5,cy-r*y-sy*.5,s,sy);
      }
      sea.globalAlpha=1;
      sea.fillStyle=wash(sea,cx,cy,r,[[0,'#00132a00'],[.76,'#02163800'],[.92,'#01133658'],[.98,'#0082ff5e'],[1,'#4dcbffb8']]);
      sea.fillRect(0,0,width,height);
      sea.restore();

      const light=sea.createLinearGradient(cx-r*.5,cy-r,cx+r*.5,cy+r);
      light.addColorStop(0,'#c0f9ff'); light.addColorStop(.44,'#319ef0'); light.addColorStop(1,'#245c9b');
      circle(sea,cx,cy,r); sea.strokeStyle=light; sea.lineWidth=1.35; sea.stroke();
      pins=[];
      for(const plant of plants) {
        const p=project(plant.v);
        if(!p.visible) continue;
        const ink=colors[plant.status] || colors.not_confirmed;
        pins.push({...p,id:plant.id,ink});
        if(plant===selected) continue;
        sea.fillStyle=wash(sea,p.x,p.y,8,[[0,ink+'65'],[1,ink+'00']]);
        sea.fillRect(p.x-8,p.y-8,16,16);
      }
      for(const p of pins) {
        if(p.id===selected?.id) continue;
        circle(sea,p.x,p.y,width<450?2:2.4);
        sea.lineWidth=1.6; sea.strokeStyle='#031630'; sea.stroke();
        sea.fillStyle=p.ink; sea.fill();
      }
    }
    function ribbon(points,color,thickness) {
      g.beginPath();
      let drawing=false;
      for(const p of points) {
        if(p.visible) drawing ? g.lineTo(p.x,p.y) : g.moveTo(p.x,p.y);
        drawing=p.visible;
      }
      g.strokeStyle=color; g.lineWidth=thickness; g.stroke();
    }
    function link() {
      if(!arc.length) return false;
      const points=arc.map(({v,elevation})=>project(v,elevation));
      if(!points.some(p=>p.visible)) return false;
      const a=points[0], b=points[128];
      const ink=g.createLinearGradient(a.x,a.y,b.x,b.y);
      ink.addColorStop(0,originColor); ink.addColorStop(.5,'#b7e7ff'); ink.addColorStop(1,siteColor);
      g.save();
      g.lineCap='round';
      g.setLineDash([2,5]);
      ribbon(arc.map(p=>project(p.v)), '#98cdff90',1);
      g.setLineDash([]);
      ribbon(points,'#001932a1',4.5);
      g.shadowBlur=9; g.shadowColor='#31b7ff';
      ribbon(points,ink,1.85);
      const i=Math.floor(128*((clock/4700+.54)%1)), p=points[i];
      if(p.visible) {
        ribbon(points.slice(max(0,i-8),i+1),'#ffffffa9',2.6);
        circle(g,p.x,p.y,2.9); g.fillStyle='#fff'; g.fill();
      }
      g.restore();
      return true;
    }
    function beacon(p,ink,diamond) {
      if(!p?.visible) return;
      g.save(); g.translate(p.x,p.y);
      const phase=(clock/2900+(diamond ? .62 : .2))%1;
      g.strokeStyle=ink; g.lineWidth=1.25;
      g.globalAlpha=(1-phase)*.84;
      circle(g,0,0,11+phase*13); g.stroke();
      g.globalAlpha=1;
      if(diamond) g.rotate(Math.PI/4);
      if(diamond) {g.beginPath();g.rect(-7,-7,14,14);} else circle(g,0,0,9);
      g.fillStyle='#041b32'; g.fill();
      g.strokeStyle='#031630';g.lineWidth=4.1;g.stroke();
      g.strokeStyle=ink;g.lineWidth=1.7;g.stroke();
      g.fillStyle=ink; g.shadowColor=ink; g.shadowBlur=7;
      if(diamond) g.fillRect(-3,-3,6,6);
      else {circle(g,0,0,4.2); g.fill();}
      g.restore();
    }
    function draw() {
      if(dirty) paintSurface();
      g.clearRect(0,0,width,height);
      g.drawImage(surface,0,0,width,height);
      if(hovered) {
        const pin=pins.find(p=>p.id===hovered);
        if(pin) {circle(g,pin.x,pin.y,6);g.strokeStyle='#fff';g.lineWidth=1;g.stroke();}
      }
      const routeVisible=link();
      const a=selected && project(selected.v), b=site && project(site);
      const together=a?.visible && b?.visible && hypot(a.x-b.x,a.y-b.y)<19;
      if(together) {
        // Keep both endpoints readable for a local destination.
        const offset={x:b.x+(b.x>cx?-23:23),y:b.y+(b.y>cy?-22:22),visible:true};
        ribbon([b,offset],siteColor,1);
        beacon(offset,siteColor,true);
      } else beacon(b,siteColor,true);
      beacon(a,originColor,false);
      return routeVisible || a?.visible || b?.visible;
    }
    function request() {
      if(!frame && visible && !document.hidden && width && height) frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if(!visible || document.hidden || !width || !height) return;
      const elapsed=then?min(now-then,60):0;
      then=now;
      if(!still()) clock+=elapsed;
      if(pan) {
        pan.time+=elapsed;
        const t=still()?1:min(1,pan.time/750), ease=t*t*(3-2*t);
        lon=pan.lon+pan.dx*ease; lat=pan.lat+pan.dy*ease;
        dirty=true;
        if(t===1) pan=null;
      }
      const animated=draw();
      if(!still() && (pan || animated)) request();
      else then=0;
    }
    function move(x,y) {
      pan=null; lon=wrap(x); lat=clamp(y,-90,90); dirty=true; request();
    }
    function center(animate) {
      let v=arc[64]?.v || selected?.v || site || unit(-32,31);
      if(arc.length) {
        // Looking straight at a great-circle midpoint collapses its entire
        // arc to a line. Tilt across the route, keeping both ends in view.
        const a=arc[0].v;
        const n=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]];
        const length=hypot(...n);
        const tilt=(n[1]>0 ? -1 : 1)*min(.39,.15+.56*length);
        if(length>1e-9) v=v.map((x,i)=>x*cos(tilt)+n[i]/length*sin(tilt));
      }
      const x=Math.atan2(v[2],v[0])/rad, y=Math.asin(clamp(v[1],-1,1))/rad;
      if(animate && !still()) {
        pan={lon,lat,dx:wrap(x-lon),dy:y-lat,time:0};
        request();
      } else move(x,y);
    }
    function rotate(degrees) {move(lon+degrees,lat);}
    function zoom(factor) {scale=clamp(scale*factor,.76,4);dirty=true;request();}
    function reset() {scale=1; dirty=true; center(true);}
    function resize() {
      width=canvas.clientWidth; height=canvas.clientHeight;
      cx=width/2; cy=height/2;
      dpr=min(2,window.devicePixelRatio || 1);
      canvas.width=surface.width=Math.round(width*dpr);
      canvas.height=surface.height=Math.round(height*dpr);
      g.setTransform(dpr,0,0,dpr,0,0); sea.setTransform(dpr,0,0,dpr,0,0);
      dirty=true;request();
    }

    // Use the same projected centres for painting and hit-testing. Repeated taps
    // cycle coincident sites rather than silently hiding later plant records.
    function pick(e) {
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)*width/box.width, y=(e.clientY-box.top)*height/box.height;
      const radius=e.pointerType==='touch'?22:12;
      const nearby=pins.map(p=>({id:p.id,d:hypot(x-p.x,y-p.y)})).filter(p=>p.d<=radius).sort((a,b)=>a.d-b.d);
      if(!nearby.length) return null;
      const cluster=nearby.filter(p=>p.d-nearby[0].d<1);
      return cluster[(cluster.findIndex(p=>p.id===selected?.id)+1)%cluster.length].id;
    }
    canvas.tabIndex=0;
    if(!canvas.hasAttribute('aria-label')) canvas.setAttribute('aria-label','Manufacturing globe');
    canvas.setAttribute('aria-description','Arrow keys rotate, plus and minus zoom, Home resets, Enter selects the nearest visible plant to the centre.');
    canvas.style.touchAction='pan-y pinch-zoom';
    canvas.style.cursor='grab';
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,lon,lat,moved:false};
      pan=null; hovered=null;canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag) {
        const id=pick(e);
        if(id!==hovered) {hovered=id;canvas.style.cursor=id?'pointer':'grab';request();}
      } else if(drag.id===e.pointerId) {
        const x=e.clientX-drag.x, y=e.clientY-drag.y;
        if(hypot(x,y)>5) drag.moved=true;
        if(drag.moved) move(drag.lon-x/(r*rad),drag.lat+y/(r*rad));
      }
    });
    canvas.addEventListener('pointerleave',()=>{hovered=null;request();});
    function end(e) {
      if(drag?.id!==e.pointerId) return;
      const id=!drag.moved && e.type==='pointerup' ? pick(e) : null;
      drag=null;canvas.style.cursor='grab';
      if(id) onPick(id);
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,end);
    canvas.addEventListener('keydown',e=>{
      if(e.altKey || e.metaKey || e.ctrlKey) return;
      switch(e.key) {
        case 'ArrowLeft': rotate(-12/scale); break;
        case 'ArrowRight': rotate(12/scale); break;
        case 'ArrowUp': move(lon,lat+10/scale); break;
        case 'ArrowDown': move(lon,lat-10/scale); break;
        case 'Home': reset(); break;
        case '+': case '=': zoom(1.25); break;
        case '-': zoom(.8); break;
        case 'Enter': case ' ': {
          const nearest=pins.reduce((a,p)=>hypot(p.x-cx,p.y-cy)<hypot(a.x-cx,a.y-cy)?p:a,{x:Infinity,y:Infinity});
          if(nearest.id) onPick(nearest.id);
          break;
        }
        default:return;
      }
      e.preventDefault();
    });
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;then=0;request();}).observe(canvas);
    document.addEventListener('visibilitychange',()=>{then=0;request();});
    motion.addEventListener('change',request);
    resize();
    return {
      update({points,selected:id=selected?.id,destination,focus=false}) {
        const first=!plants.length;
        if(points) plants=points.filter(valid).map(p=>({...p,v:unit(p.lon,p.lat)}));
        selected=plants.find(p=>p.id===id);
        if(destination!==undefined) site=valid(destination)?unit(destination.lon,destination.lat):null;
        arc=connection(selected?.v,site);
        dirty=true;hovered=null;
        if(focus) {scale=1;center(!first);}
        request();
      },
      rotate,zoom,reset,
      pause(value) {paused=Boolean(value);then=0;request();}
    };
  };
})();

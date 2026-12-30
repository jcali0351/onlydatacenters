// Class references are separate from the item gallery. No renderer or model is fetched on page load.
(() => {
  'use strict';
  function equipmentClass(item,available) {
    const id = [item.sku_id,item.sku_name,item.part_number].join(' ').toLowerCase();
    let key;
    if (/\b(?:switch|nexus|qfx\d+|arista|n9k)\b/.test(id)) key='network_switch';
    else if (/power distribution|(?:^|\W)(?:pdu|px4|pro4x|rpdu)(?:\W|$)/.test(id)) key='power_distribution';
    else if (/manifold|disconnect|uqd/.test(id)) key='cooling_manifold';
    else if (/battery|bess|storage module/.test(id)) key='battery_storage';
    else if (/monitor|meter |recorder|relay/.test(id)) key='metering_acoustics';
    return available.includes(key) ? key : item.category_slug;
  }

  async function decode(name) {
    const url = '/static/models/glb/'+name+'.glb';
    const response = await fetch(url,{credentials:'omit'});
    if (!response.ok) throw Error('Missing reference mesh');
    const buffer = await response.arrayBuffer();
    const worker = new Worker('/static/js/odc-draco-worker.js');
    try {
      return await new Promise((resolve,reject) => {
        worker.onmessage = event => event.data.parts?.length ? resolve(event.data.parts) : reject(Error(event.data.error));
        worker.onerror = reject;
        worker.postMessage(buffer,[buffer]);
      });
    } finally { worker.terminate(); }
  }

  function createStage(T,pieces,panel) {
    const canvas = panel.querySelector('canvas');
    const spin = panel.querySelector('[data-spin]');
    const thermal = panel.querySelector('[data-heat]');
    const guide = panel.querySelector('[data-heat-guide]');
    const cut = panel.querySelector('[type=range]');
    const status = panel.querySelector('output');
    const gl = canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
    if (!gl) throw Error('WebGL2 unavailable');
    const renderer = new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio || 1));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.localClippingEnabled = true;
    const camera = new T.PerspectiveCamera(33,1,.02,90);
    const scene = new T.Scene();
    const model = new T.Group();
    const plane = new T.Plane(new T.Vector3(0,-1,0),2);
    // Vertical stratification study only. Keep the ramp fixed in model space as
    // the camera turns and preserve the surface shading and the clipping plane.
    const heat = {value:0}, height = {value:1};
    function shade(shader) {
      shader.uniforms.odcHeat = heat;
      shader.uniforms.odcHeight = height;
      shader.vertexShader = 'varying float odcY;\n' + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nodcY = (modelMatrix * vec4(transformed, 1.0)).y;');
      shader.fragmentShader = 'varying float odcY; uniform float odcHeight, odcHeat;\n' +
        shader.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
          if (odcHeat > 0.0) {
            float y = clamp(0.5 + odcY / odcHeight, 0.0, 1.0);
            vec3 ramp = mix(vec3(.15,.11,.36),vec3(.58,.21,.52),smoothstep(.0,.3,y));
            ramp = mix(ramp, vec3(.96,.53,.23), smoothstep(.3,.75,y));
            ramp = mix(ramp, vec3(1.,.98,.72), smoothstep(.75,1.,y));
            float value = dot(gl_FragColor.rgb, vec3(.2126,.7152,.0722));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, ramp * (.56 + .68 * value), odcHeat);
          }`);
    }
    for (const {positions,normals,indices,material,emissive} of pieces) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(positions,3));
      geo.setAttribute('normal',new T.BufferAttribute(normals,3));
      geo.setIndex(new T.BufferAttribute(indices,1));
      const surface = new T.MeshStandardMaterial({
        color:new T.Color().fromArray(material.baseColorFactor || [1,1,1]),
        metalness:material.metallicFactor ?? 1,
        roughness:Math.max(.16,material.roughnessFactor ?? 1),
        emissive:new T.Color().fromArray(emissive || [0,0,0]),
        side:T.DoubleSide,clippingPlanes:[plane]
      });
      surface.onBeforeCompile = shade;
      model.add(new T.Mesh(geo,surface));
    }
    const bounds = new T.Box3().setFromObject(model);
    const size = bounds.getSize(new T.Vector3());
    const center = bounds.getCenter(new T.Vector3());
    const scale = 2 / Math.max(size.x,size.y,size.z);
    model.position.copy(center).multiplyScalar(-scale);
    model.scale.setScalar(scale);
    size.multiplyScalar(scale);
    height.value = Math.max(.001,size.y);
    scene.add(model);
    const environment = new T.Scene();
    environment.background = new T.Color(0x445262);
    for (const [x,y,z,w,h,intensity,tint] of [
      [-3,4,3,4,3,4.0,0xfff5e6],[4,1,1,1.2,4,3.1,0xb9dfff],
      [0,2,-4,5,1.2,4.7,0x92dfff],[.5,5,0,3,3,2.4,0xe9faff],[-4,0,-1,.5,3,1.7,0xffffff]
    ]) {
      const box = new T.Mesh(new T.PlaneGeometry(w,h),
        new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(intensity),side:T.DoubleSide}));
      box.position.set(x,y,z);
      box.lookAt(0,0,0);
      environment.add(box);
    }
    const pmrem = new T.PMREMGenerator(renderer);
    const texture = pmrem.fromScene(environment,.06);
    scene.environment = texture.texture;
    pmrem.dispose();
    environment.children.forEach(child=>{child.geometry.dispose();child.material.dispose();});
    const key = new T.DirectionalLight(0xfff1df,2.4);
    key.position.set(-3,4,5);
    const rim = new T.DirectionalLight(0x80ddff,2.2);
    rim.position.set(3,1,-4);
    scene.add(key,rim,new T.HemisphereLight(0xe4f4ff,0x536877,.92));
    const floor = new T.GridHelper(6,30,0x496888,0x2a435f);
    floor.position.y = -size.y/2-.017;
    floor.material.transparent = true;
    floor.material.opacity = .26;
    scene.add(floor);
    const mat = document.createElement('canvas');
    mat.width=mat.height=160;
    const pen = mat.getContext('2d');
    const fade = pen.createRadialGradient(80,80,0,80,80,80);
    fade.addColorStop(0,'rgba(0,6,12,.98)');
    fade.addColorStop(.55,'rgba(0,6,12,.58)');
    fade.addColorStop(1,'rgba(0,6,12,0)');
    pen.fillStyle=fade;
    pen.fillRect(0,0,160,160);
    const map = new T.CanvasTexture(mat);
    const shadow = new T.Mesh(new T.PlaneGeometry(size.x*1.9+.6,size.z*1.9+.6),
      new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    shadow.position.y = floor.position.y+.008;
    shadow.rotation.x = -Math.PI/2;
    scene.add(shadow);
    let angle=.52, pitch=.35, zoom=1, visible=false, selected=true, raf=0, last=0, dragging;
    let speed=0, heatTarget=0;
    const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
    const rotate = () => selected && !motion.matches && !navigator.connection?.saveData;
    function draw() {
      if (panel.hidden) return;
      const radius = Math.hypot(size.x,size.z);
      const dist = Math.max(radius/camera.aspect,(size.y*Math.cos(pitch)+radius*Math.sin(pitch)))*1.92;
      const d = (dist + radius*.35)/zoom;
      camera.position.set(Math.sin(angle)*Math.cos(pitch)*d,Math.sin(pitch)*d,Math.cos(angle)*Math.cos(pitch)*d);
      camera.lookAt(0,0,0);
      camera.updateProjectionMatrix();
      plane.constant = (0.5-Number(cut.value)/100)*size.y + .0001;
      renderer.render(scene,camera);
    }
    function tick(time) {
      const dt = last ? Math.min(50,time-last) : 0;
      speed += ((rotate() ? .00028 : 0)-speed)*(1-Math.exp(-dt/210));
      angle += dt*speed;
      heat.value += (heatTarget-heat.value)*(1-Math.exp(-dt/88));
      if (Math.abs(heat.value-heatTarget)<.002) heat.value=heatTarget;
      draw();
      last=time;
      if (rotate() || heat.value!==heatTarget) raf=requestAnimationFrame(tick);
    }
    function play() {
      cancelAnimationFrame(raf);
      last=0;
      spin.disabled = motion.matches || !!navigator.connection?.saveData;
      spin.textContent = rotate()?'Pause orbit':'Start orbit';
      if (!rotate()) speed=0;
      if (!panel.hidden && !document.hidden && visible && !spin.disabled && (rotate() || heat.value!==heatTarget)) {
        raf=requestAnimationFrame(tick);
      } else {
        heat.value=heatTarget;
        draw();
      }
    }
    function move(x,y) {
      selected=false;
      angle+=x;
      pitch=Math.max(.06,Math.min(1.48,pitch+y));
      play();
    }
    function resize() {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      camera.aspect=canvas.clientWidth/canvas.clientHeight;
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      draw();
    }
    spin.onclick=()=>{selected=!selected;play();};
    thermal.onclick=()=>{
      heatTarget=1-heatTarget;
      thermal.setAttribute('aria-pressed',String(!!heatTarget));
      guide.hidden=!heatTarget;
      play();
    };
    cut.oninput=()=>{status.value=cut.value+'%';draw();};
    panel.querySelector('[data-reset]').onclick=()=>{
      angle=.52; pitch=.35; zoom=1; cut.value=0; cut.oninput();
    };
    for (const b of panel.querySelectorAll('[data-zoom]')) b.onclick=()=>{
      zoom=Math.max(.65,Math.min(2.25,zoom*+b.dataset.zoom)); draw();
    };
    canvas.onpointerdown=e=>{
      if (!e.isPrimary) return;
      dragging=[e.clientX,e.clientY];
      canvas.setPointerCapture(e.pointerId);
      move(0,0);
    };
    canvas.onpointermove=e=>{
      if (!dragging || !e.isPrimary) return;
      move((dragging[0]-e.clientX)*.012,(e.clientY-dragging[1])*.01);
      dragging=[e.clientX,e.clientY];
    };
    canvas.onlostpointercapture=()=>{dragging=null;};
    canvas.onkeydown=e=>{
      const delta={ArrowUp:[0,.1],ArrowDown:[0,-.1],ArrowLeft:[-.16,0],ArrowRight:[.16,0]}[e.key];
      if (delta) {e.preventDefault();move(...delta);}
    };
    const watcher = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play();});
    watcher.observe(canvas);
    new ResizeObserver(resize).observe(canvas);
    motion.addEventListener('change',play);
    navigator.connection?.addEventListener?.('change',play);
    document.addEventListener('visibilitychange',play);
    window.addEventListener('pagehide',e=>{cancelAnimationFrame(raf);if(!e.persisted)renderer.dispose();});
    window.addEventListener('pageshow',play);
    resize();
    play();
    panel.dataset.ready='true';
    return {resize,play};
  }

  async function mount() {
    const product = document.getElementById('odc-product');
    const inventory = document.getElementById('inventory');
    if (!product || !inventory) return;
    const available = (await window.odcAssets()).models || [];
    const item = JSON.parse(inventory.textContent).skus.find(s=>s.sku_id===location.pathname.split('/').pop());
    if (!item) return;
    const name = equipmentClass(item,available);
    if (!available.includes(name) || !/^[a-z0-9_-]+$/.test(name)) return;
    const tabs = document.createElement('div');
    tabs.className='odc-model odc-model-tabs';
    tabs.setAttribute('role','tablist');
    tabs.setAttribute('aria-label','Equipment reference');
    tabs.innerHTML = '<button role="tab" type="button" id="odc-photo-tab" aria-selected="true" aria-controls="odc-product">Reference</button>'+
      '<button role="tab" type="button" id="odc-model-tab" aria-selected="false" tabindex="-1" aria-controls="odc-cutaway">3D Interactive Cutaway</button>';
    const panel = document.createElement('div');
    panel.id='odc-cutaway';
    panel.className='odc-model';
    panel.hidden=true;
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby','odc-model-tab');
    product.setAttribute('role','tabpanel');
    product.setAttribute('aria-labelledby','odc-photo-tab');
    panel.innerHTML='<strong>3D Conceptual Model — Not a Product Photograph</strong>'+
      '<div class="odc-model-viewport"><canvas tabindex="0" aria-label="Equipment class model. Drag or use the arrow keys to turn the model."></canvas>'+
      '<div role="status">Loading the reference model…</div></div>'+
      '<div class="odc-model-bar"><button type="button" data-spin>Pause orbit</button><button type="button" data-zoom=".83" aria-label="Zoom out">−</button>'+
      '<button type="button" data-zoom="1.2" aria-label="Zoom in">+</button><button type="button" data-reset>Reset</button>'+
      '<button type="button" data-heat aria-pressed="false" aria-controls="odc-heat-guide">Thermal view</button></div>'+
      '<p id="odc-heat-guide" data-heat-guide hidden>Illustrative gradient only. Cool at the base, warm at the top. No temperatures measured or predicted.</p>'+
      '<label>Cut from top <input type="range" min="0" max="94" value="0" step="1"><output>0%</output></label>'+
      '<p>Generic 3D engineering reference model for this equipment class — not a vendor-specific photograph</p>';
    product.before(tabs);
    product.after(panel);
    const [primary,cutaway] = tabs.children;
    if (product.querySelector('#lens8 img')) primary.textContent='Product photograph';
    let job;
    async function setup() {
      const status=panel.querySelector('[role=status]');
      try {
        const [T,parts]=await Promise.all([import('/studio/vendor/three.module.min.js'),decode(name)]);
        const stage=createStage(T,parts,panel);
        status.hidden=true;
        return stage;
      } catch (error) {
        status.textContent='The interactive model could not open. Use the reference tab for the static view.';
        panel.dataset.ready='false';
        panel.querySelectorAll('button,input').forEach(b=>b.disabled=true);
      }
    }
    async function activate(target) {
      const show=target===cutaway;
      for (const tab of tabs.children) {
        tab.tabIndex=tab===target?0:-1;
        tab.setAttribute('aria-selected',String(tab===target));
      }
      panel.hidden=!show;
      product.hidden=show;
      if (show) job ||= setup();
      if (job) {
        const stage=await job;
        stage?.resize();
        stage?.play();
      }
    }
    for (const tab of tabs.children) {
      tab.addEventListener('click',()=>activate(tab));
      tab.addEventListener('keydown',event=>{
        if (!['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const target=event.key==='Home'?primary:event.key==='End'?cutaway:tab===cutaway?primary:cutaway;
        target.focus();
        activate(target);
      });
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();

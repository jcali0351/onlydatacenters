/**
 * GAME-PHYSICS-RAPIER-001
 * Three.js r160 procedural Data Hall scene & debug collider wireframe builder.
 * Zero external textures or private data.
 */

import * as THREE from '../vendor/three.module.min.js';
import { CONFIG } from './config.js';
import { HALL_LAYOUT } from './hallLayout.js';

function createLabelSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(13, 20, 30, 0.86)';
  ctx.strokeStyle = 'rgba(110, 185, 255, 0.75)';
  ctx.lineWidth = 4;
  ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.fillStyle = '#e6f2ff';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.9, 0.54, 1);
  return sprite;
}

export function buildDataHallScene(canvas, layout = HALL_LAYOUT, config = CONFIG) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d131c);
  scene.fog = new THREE.Fog(0x0d131c, 16, 36);

  const camera = new THREE.PerspectiveCamera(
    68,
    window.innerWidth / window.innerHeight,
    0.08,
    80
  );
  camera.rotation.order = 'YXZ';

  // Balanced data-hall lighting
  const hemiLight = new THREE.HemisphereLight(0xc7e0ff, 0x1c2430, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xf2f7ff, 1.15);
  dirLight.position.set(7, 14, 9);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 38;
  dirLight.shadow.camera.left = -14;
  dirLight.shadow.camera.right = 14;
  dirLight.shadow.camera.top = 14;
  dirLight.shadow.camera.bottom = -14;
  scene.add(dirLight);

  // Subtle floor grid overlay for clear spatial/speed perception
  const grid = new THREE.GridHelper(24, 24, 0x35506e, 0x243244);
  grid.position.y = 0.004;
  scene.add(grid);

  const worldGroup = new THREE.Group();
  const wireframeGroup = new THREE.Group();
  wireframeGroup.visible = false;
  scene.add(worldGroup);
  scene.add(wireframeGroup);

  const wireMat = new THREE.LineBasicMaterial({ color: 0x52ffa8 });

  function tile(kind){
    const c=document.createElement("canvas");c.width=c.height=512;
    const g=c.getContext("2d");
    const fill=(color,...rect)=>{g.fillStyle=color;g.fillRect(...rect)};
    fill("#1c2b39",0,0,512,512);
    if(kind==="rack"){
      for(let x=0;x<512;x+=128){
        fill("#506378",x+2,2,124,508);fill("#08121e",x+6,6,116,500);
        for(let i=0;i<22;i++){
          const y=38+i*21;
          fill("#2b4050",x+10,y,108,18);
          for(let j=0;j<15;j++)fill("#0a121c",x+16+j*5,y+3,3,12);
          fill(i%6?"#37f9cc":"#ffa638",x+102,y+6,8,5);
        }
        fill("#9ceaff",x+12,14,104,4);
      }
    }else{
      fill(kind==="floor"?"#8998a6":"#798b9d",3,3,506,506);
      for(let x of [14,498])for(let y of [14,498])fill("#58697d",x,y,4,4);
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
    if(kind==="floor")t.repeat.set(16,20);
    if(kind==="wall")t.repeat.set(8,2);
    return t;
  }
  const tiles={rack:tile("rack"),floor:tile("floor"),wall:tile("wall")};
  // 1. Build box meshes from layout
  for (const box of layout.boxes) {
    const sx = box.halfExtents.x * 2;
    const sy = box.halfExtents.y * 2;
    const sz = box.halfExtents.z * 2;
    const geom = new THREE.BoxGeometry(sx, sy, sz);
    const mat = new THREE.MeshStandardMaterial({
      color: tiles[box.category]?0xffffff:box.color,
      map: tiles[box.category]||null,
      emissive: box.category==="rack"?0xbbddff:0,
      emissiveMap:box.category==="rack"?tiles.rack:null,
      emissiveIntensity:0.55,
      roughness: box.category === 'rack' ? 0.45 : 0.78,
      metalness: box.category === 'rack' ? 0.35 : 0.12,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(box.center.x, box.center.y, box.center.z);
    mesh.receiveShadow = true;
    if (box.category !== 'floor') {
      mesh.castShadow = true;
    }
    worldGroup.add(mesh);

    // Decorative status LED strip on server racks (visual cue for data hall environment)
    if (box.category === 'rack') {
      const stripGeom = new THREE.BoxGeometry(0.04, sy * 0.72, 0.08);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const strip = new THREE.Mesh(stripGeom, stripMat);
      const signX = box.center.x < 0 ? 1 : -1;
      strip.position.set(
        box.center.x + signX * (box.halfExtents.x + 0.01),
        box.center.y,
        box.center.z
      );
      worldGroup.add(strip);
    }

    const edges = new THREE.EdgesGeometry(geom);
    const line = new THREE.LineSegments(edges, wireMat);
    line.position.copy(mesh.position);
    wireframeGroup.add(line);
  }

  // 2. Build wedge meshes (21.8 deg walkable ramp + 55.0 deg steep service slope)
  for (const wedge of layout.wedges) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(wedge.vertices, 3));
    geom.setIndex(new THREE.BufferAttribute(wedge.indices, 1));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: wedge.color,
      roughness: 0.65,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);

    const edges = new THREE.EdgesGeometry(geom);
    const line = new THREE.LineSegments(edges, wireMat);
    wireframeGroup.add(line);
  }

  // Illuminated aisle guides and service ceiling stay outside the walking volume.
  function trim(x,y,z,w,h,d,color){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));
    m.position.set(x,y,z);worldGroup.add(m);
  }
  trim(0,4.35,0,20,.1,24,0x172436);
  for(const x of [-8,-6,-4,-2,0,2,4,6,8]){
    trim(x,4.2,0,.13,.2,24,0x32465a);
    for(const z of [-10,-6,-2,2,6,10])trim(x,4.08,z,.10,.05,3.3,0xd8f6ff);
  }
  for(const x of [-7,-5.15,7])trim(x,.006,1.8,.05,.008,6.7,0x34bde2);
  for(const b of layout.boxes)if(b.category==='stair'||b.id.startsWith('stair-'))
    trim(b.center.x,b.center.y+b.halfExtents.y+.003,b.center.z+b.halfExtents.z-.025,2.14,.006,.045,0xffbf59);

  // 4. Player capsule proxy mesh (visible in 3rd-person orbit / collider debug view)
  const playerGeom = new THREE.CapsuleGeometry(
    config.player.radius,
    config.player.halfHeight * 2,
    8,
    16
  );
  const playerMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const playerMesh = new THREE.Mesh(playerGeom, playerMat);
  playerMesh.visible = false; // Hidden in 1st-person camera; shown when thirdPerson=true
  playerMesh.castShadow = true;
  scene.add(playerMesh);

  let thirdPerson = false;

  function setDebugWireframe(enabled) {
    wireframeGroup.visible = Boolean(enabled);
    return wireframeGroup.visible;
  }

  function setThirdPerson(enabled) {
    thirdPerson = Boolean(enabled);
    playerMesh.visible = thirdPerson;
    return thirdPerson;
  }

  function syncPlayerPose(interpPos, { yaw, pitch }) {
    playerMesh.position.set(interpPos.x, interpPos.y, interpPos.z);
    playerMesh.rotation.y = yaw;

    const eyeY = interpPos.y + config.player.eyeOffsetFromCenter;
    if (!thirdPerson) {
      camera.position.set(interpPos.x, eyeY, interpPos.z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
    } else {
      // Pull camera 2.6 m behind player along current yaw for capsule/stair inspection
      const backDist = 2.6;
      const camX = interpPos.x + Math.sin(yaw) * backDist;
      const camZ = interpPos.z + Math.cos(yaw) * backDist;
      const camY = eyeY + 0.75;
      camera.position.set(camX, camY, camZ);
      camera.rotation.set(pitch - 0.18, yaw, 0, 'YXZ');
    }
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  function render() {
    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    setDebugWireframe,
    setThirdPerson,
    syncPlayerPose,
    render,
    dispose,
  };
}

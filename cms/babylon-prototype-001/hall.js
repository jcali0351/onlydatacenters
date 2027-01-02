/**
 * Compact Benchmark Level Builder for GAME-BABYLON-PROTOTYPE-001:
 * - Playable exterior street, curbs, crosswalk, streetlights, bollards, and Havok environmental props
 * - Dimensional exterior stairs (5 steps) + ADA ramp leading to raised entrance plaza (+0.75m)
 * - Real 3D thick facade walls (0.38m), open double-door threshold, and recessed dimensional glass windows
 * - Bright ODC ("MATRIX") illuminated rooftop & totem signage
 * - Interior Furnished NOC / Operations Room (operator console, live telemetry monitors, chairs, ESD bench)
 * - Interior Enclosed High-Density Server Hall (600mm raised tile floor, busways, yellow fiber trays, CRAH cooling, mezzanine stairs & catwalk)
 * - High-quality PBR materials, dynamic reflection probe IBL, Cascaded/PCF shadows, and 3 graphics presets
 */

const COLLISION_MASKS={STATIC_WORLD:1};

function createProceduralTextures(BABYLON, scene) {
  const asphaltTex = new BABYLON.DynamicTexture("asphaltTex", { width: 512, height: 512 }, scene, true);
  const actx = asphaltTex.getContext();
  actx.fillStyle = "#1c2026";
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137 + Math.floor(i / 7)) % 512;
    const shade = 24 + (i % 26);
    actx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    actx.fillRect(x, y, 2, 2);
  }
  asphaltTex.update();
  asphaltTex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  asphaltTex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  asphaltTex.uScale = 8;
  asphaltTex.vScale = 4;

  const tileTex = new BABYLON.DynamicTexture("dcTileTex", { width: 512, height: 512 }, scene, true);
  const tctx = tileTex.getContext();
  tctx.fillStyle = "#cfd6df";
  tctx.fillRect(0, 0, 512, 512);
  tctx.strokeStyle = "#7c8796";
  tctx.lineWidth = 8;
  tctx.strokeRect(4, 4, 504, 504);
  tctx.fillStyle = "#596370";
  for (let gx = 44; gx <= 468; gx += 28) {
    for (let gy = 44; gy <= 468; gy += 28) {
      tctx.fillRect(gx - 4, gy - 4, 8, 8);
    }
  }
  tileTex.update();
  tileTex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tileTex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tileTex.uScale = 28;
  tileTex.vScale = 34;

  const odcSignTex = new BABYLON.DynamicTexture("odcSignTex", { width: 1024, height: 256 }, scene, true);
  const sctx = odcSignTex.getContext();
  const grad = sctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, "#041322");
  grad.addColorStop(0.5, "#07233b");
  grad.addColorStop(1, "#041322");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 1024, 256);

  sctx.strokeStyle = "#00e5ff";
  sctx.lineWidth = 10;
  sctx.strokeRect(10, 10, 1004, 236);

  sctx.fillStyle = "#ff6d00";
  sctx.fillRect(28, 28, 185, 200);
  sctx.fillStyle = "#050b12";
  sctx.font = "900 72px system-ui, sans-serif";
  sctx.fillText("ODC", 44, 154);

  sctx.fillStyle = "#ffffff";
  sctx.font = "800 62px system-ui, sans-serif";
  sctx.fillText("MATRIX", 242, 122);

  sctx.fillStyle = "#00e5ff";
  sctx.font = "bold 28px monospace";
  sctx.fillText("HALL 04   /   ENGINEERING WALKTHROUGH", 245, 188);
  odcSignTex.update();

  const nocTex = new BABYLON.DynamicTexture("nocScreenTex", { width: 1024, height: 256 }, scene, true);
  const nctx = nocTex.getContext();
  nctx.fillStyle = "#06111c";
  nctx.fillRect(0, 0, 1024, 256);
  for (let panel = 0; panel < 3; panel++) {
    const ox = 16 + panel * 336;
    nctx.strokeStyle = "#00b8d4";
    nctx.lineWidth = 3;
    nctx.strokeRect(ox, 16, 320, 224);
    nctx.fillStyle = "#00e5ff";
    nctx.font = "bold 20px monospace";
    const titles = ["COLD AISLE THERMALS", "LIQUID MANIFOLD LOOP", "FACILITY POWER / PUE"];
    nctx.fillText(titles[panel], ox + 16, 48);
    nctx.fillStyle = "#a7ffeb";
    nctx.font = "bold 36px monospace";
    const metrics = ["19.2 C  NOMINAL", "48.6 L/min  OK", "PUE 1.11  4.2 MW"];
    nctx.fillText(metrics[panel], ox + 16, 108);
    for (let b = 0; b < 8; b++) {
      const bh = 32 + ((b * 23 + panel * 17) % 72);
      nctx.fillStyle = b === 6 && panel === 1 ? "#ffab00" : "#00e676";
      nctx.fillRect(ox + 20 + b * 36, 216 - bh, 24, bh);
    }
  }
  nocTex.update();

  return { asphaltTex, tileTex, odcSignTex, nocTex };
}

export function buildBenchmarkScene({ town=false, BABYLON, scene }) {
  const staticAggregates = [];
  const dynamicPropAggregates = [];
  const shadowCasters = [];

  const textures = createProceduralTextures(BABYLON, scene);

  const mats = {};

  mats.asphalt = new BABYLON.PBRMaterial("matAsphalt", scene);
  mats.asphalt.albedoTexture = textures.asphaltTex;
  mats.asphalt.metallic = 0.05;
  mats.asphalt.roughness = 0.86;

  mats.concrete = new BABYLON.PBRMaterial("matConcrete", scene);
  mats.concrete.albedoColor = new BABYLON.Color3(0.56, 0.59, 0.63);
  mats.concrete.metallic = 0.04;
  mats.concrete.roughness = 0.78;

  mats.facadeWall = new BABYLON.PBRMaterial("matFacadeWall", scene);
  mats.facadeWall.albedoColor = new BABYLON.Color3(0.22, 0.26, 0.31);
  mats.facadeWall.metallic = 0.35;
  mats.facadeWall.roughness = 0.42;

  mats.interiorWall = new BABYLON.PBRMaterial("matInteriorWall", scene);
  mats.interiorWall.albedoColor = new BABYLON.Color3(0.76, 0.79, 0.84);
  mats.interiorWall.metallic = 0.08;
  mats.interiorWall.roughness = 0.58;

  mats.darkMetal = new BABYLON.PBRMaterial("matDarkMetal", scene);
  mats.darkMetal.albedoColor = new BABYLON.Color3(0.11, 0.13, 0.16);
  mats.darkMetal.metallic = 0.88;
  mats.darkMetal.roughness = 0.28;

  mats.brushedSteel = new BABYLON.PBRMaterial("matBrushedSteel", scene);
  mats.brushedSteel.albedoColor = new BABYLON.Color3(0.68, 0.72, 0.77);
  mats.brushedSteel.metallic = 0.92;
  mats.brushedSteel.roughness = 0.24;

  mats.dcFloor = new BABYLON.PBRMaterial("matDcFloor", scene);
  mats.dcFloor.albedoTexture = textures.tileTex;
  mats.dcFloor.metallic = 0.25;
  mats.dcFloor.roughness = 0.36;

  mats.nocFloor = new BABYLON.PBRMaterial("matNocFloor", scene);
  mats.nocFloor.albedoColor = new BABYLON.Color3(0.26, 0.30, 0.36);
  mats.nocFloor.metallic = 0.15;
  mats.nocFloor.roughness = 0.34;

  mats.windowGlass = new BABYLON.PBRMaterial("matWindowGlass", scene);
  mats.windowGlass.albedoColor = new BABYLON.Color3(0.55, 0.82, 0.96);
  mats.windowGlass.reflectivityColor = new BABYLON.Color3(0.92, 0.96, 1.0);
  mats.windowGlass.metallic = 0.12;
  mats.windowGlass.roughness = 0.06;
  mats.windowGlass.alpha = 0.24;
  mats.windowGlass.transparencyMode = BABYLON.PBRMaterial.PBRMATERIAL_ALPHABLEND;
  mats.windowGlass.backFaceCulling = false;

  mats.deskWood = new BABYLON.PBRMaterial("matDeskSurface", scene);
  mats.deskWood.albedoColor = new BABYLON.Color3(0.18, 0.21, 0.25);
  mats.deskWood.metallic = 0.22;
  mats.deskWood.roughness = 0.32;

  mats.esdMat = new BABYLON.PBRMaterial("matEsdBlue", scene);
  mats.esdMat.albedoColor = new BABYLON.Color3(0.06, 0.36, 0.58);
  mats.esdMat.metallic = 0.05;
  mats.esdMat.roughness = 0.62;

  mats.fiberTray = new BABYLON.PBRMaterial("matFiberYellow", scene);
  mats.fiberTray.albedoColor = new BABYLON.Color3(0.95, 0.72, 0.06);
  mats.fiberTray.metallic = 0.25;
  mats.fiberTray.roughness = 0.35;

  mats.cyanGlow = new BABYLON.PBRMaterial("matCyanGlow", scene);
  mats.cyanGlow.albedoColor = new BABYLON.Color3(0.0, 0.85, 1.0);
  mats.cyanGlow.emissiveColor = new BABYLON.Color3(0.0, 0.82, 1.0);
  mats.cyanGlow.metallic = 0.1;
  mats.cyanGlow.roughness = 0.2;

  mats.amberGlow = new BABYLON.PBRMaterial("matAmberGlow", scene);
  mats.amberGlow.albedoColor = new BABYLON.Color3(1.0, 0.45, 0.0);
  mats.amberGlow.emissiveColor = new BABYLON.Color3(1.0, 0.42, 0.0);
  mats.amberGlow.metallic = 0.1;
  mats.amberGlow.roughness = 0.25;

  mats.odcSign = new BABYLON.PBRMaterial("matOdcSign", scene);
  mats.odcSign.albedoTexture = textures.odcSignTex;
  mats.odcSign.emissiveTexture = textures.odcSignTex;
  mats.odcSign.emissiveColor = new BABYLON.Color3(0.92, 0.96, 1.0);
  mats.odcSign.metallic = 0.15;
  mats.odcSign.roughness = 0.25;

  mats.nocScreen = new BABYLON.PBRMaterial("matNocScreen", scene);
  mats.nocScreen.albedoTexture = textures.nocTex;
  mats.nocScreen.emissiveTexture = textures.nocTex;
  mats.nocScreen.emissiveColor = new BABYLON.Color3(0.9, 0.95, 1.0);
  mats.nocScreen.metallic = 0.1;
  mats.nocScreen.roughness = 0.18;

  const shellRoot = new BABYLON.TransformNode("PROCEDURAL_BENCHMARK_SHELL", scene);

  function addBox(name, { w, h, d, x = 0, y = 0, z = 0, rotX = 0, rotY = 0, rotZ = 0, mat, collide = true, castShadow = true, receiveShadow = true, visible = true }) {
    const mesh = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.parent = shellRoot;
    mesh.position.set(x, y, z);
    if (rotX || rotY || rotZ) mesh.rotation.set(rotX, rotY, rotZ);
    if (mat) mesh.material = mat;
    mesh.isVisible = visible;
    mesh.receiveShadows = receiveShadow;
    if (castShadow && visible) shadowCasters.push(mesh);

    if (collide) {
      const agg = new BABYLON.PhysicsAggregate(
        mesh,
        BABYLON.PhysicsShapeType.BOX,
        { mass: 0, friction: 0.7, restitution: 0.0 },
        scene
      );
      agg.shape.filterMembershipMask = COLLISION_MASKS.STATIC_WORLD;
      agg.shape.filterCollideMask = 0xffff;
      staticAggregates.push(agg);
    }
    return mesh;
  }

  const skyDome = BABYLON.MeshBuilder.CreateSphere("skyDome", { diameter: town?1140:260, segments: 24, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  const skyTex = new BABYLON.DynamicTexture("skyGradTex", { width: 64, height: 256 }, scene, false);
  const skCtx = skyTex.getContext();
  const skGrad = skCtx.createLinearGradient(0, 0, 0, 256);
  skGrad.addColorStop(0.0, "#143866");
  skGrad.addColorStop(0.45, "#4a82b8");
  skGrad.addColorStop(0.52, "#b5d3ea");
  skGrad.addColorStop(0.56, "#3a424d");
  skGrad.addColorStop(1.0, "#1a1e24");
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 64, 256);
  skyTex.update();

  const skyMat = new BABYLON.StandardMaterial("skyMat", scene);
  skyMat.emissiveTexture = skyTex;
  skyMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
  skyMat.specularColor = new BABYLON.Color3(0, 0, 0);
  skyMat.disableLighting = true;
  skyDome.material = skyMat;
  skyDome.isPickable = false;

  const hemiLight = new BABYLON.HemisphericLight("hemiFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.58;
  hemiLight.diffuse = new BABYLON.Color3(0.86, 0.92, 1.0);
  hemiLight.groundColor = new BABYLON.Color3(0.24, 0.26, 0.30);

  const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(0.38, -0.76, 0.52).normalize(), scene);
  sunLight.position = new BABYLON.Vector3(-18, 28, -22);
  sunLight.intensity = 2.45;
  sunLight.diffuse = new BABYLON.Color3(1.0, 0.97, 0.92);

  const accentLights = [];
  const nocLight = new BABYLON.PointLight("nocCeilingLight", new BABYLON.Vector3(0, 4.3, 1.4), scene);
  nocLight.intensity = 14;
  nocLight.range = 16;
  nocLight.diffuse = new BABYLON.Color3(0.92, 0.96, 1.0);
  accentLights.push(nocLight);

  const hallColdAisleLight = new BABYLON.PointLight("hallColdLight", new BABYLON.Vector3(0, 5.6, 13.5), scene);
  hallColdAisleLight.intensity = 22;
  hallColdAisleLight.range = 24;
  hallColdAisleLight.diffuse = new BABYLON.Color3(0.75, 0.93, 1.0);
  accentLights.push(hallColdAisleLight);

  const benchSpot = new BABYLON.SpotLight(
    "ddr5BenchSpot",
    new BABYLON.Vector3(7.1, 3.6, 0.85),
    new BABYLON.Vector3(0, -1, 0),
    Math.PI / 3,
    8,
    scene
  );
  benchSpot.intensity = 18;
  benchSpot.diffuse = new BABYLON.Color3(1.0, 0.98, 0.92);
  accentLights.push(benchSpot);

  // ZONE 1: PLAYABLE EXTERIOR STREET & SIDEWALKS
  addBox("streetAsphalt", { w: 40, h: 0.5, d: 22, x: 0, y: -0.25, z: -14.0, mat: mats.asphalt, castShadow: false });
  if(!town)addBox("streetBoundSouth", { w: 40, h: 4, d: 0.5, x: 0, y: 2, z: -24.8, collide: true, visible: false, castShadow: false });
  if(!town)addBox("streetBoundWest", { w: 0.5, h: 4, d: 50, x: -19.8, y: 2, z: 0, collide: true, visible: false, castShadow: false });
  if(!town)addBox("streetBoundEast", { w: 0.5, h: 4, d: 50, x: 19.8, y: 2, z: 0, collide: true, visible: false, castShadow: false });

  const stripeMat = new BABYLON.PBRMaterial("matStripeWhite", scene);
  stripeMat.albedoColor = new BABYLON.Color3(0.92, 0.93, 0.95);
  stripeMat.roughness = 0.65;
  stripeMat.metallic = 0.02;
  for (let i = -3; i <= 3; i++) {
    addBox(`crosswalk_${i}`, { w: 0.55, h: 0.015, d: 3.2, x: i * 0.95, y: 0.008, z: -10.8, mat: stripeMat, collide: false, castShadow: false });
  }
  for (let lx = -16; lx <= 16; lx += 4.2) {
    if (Math.abs(lx) < 4.2) continue;
    addBox(`laneDash_${lx}`, { w: 2.1, h: 0.015, d: 0.18, x: lx, y: 0.008, z: -15.5, mat: mats.fiberTray, collide: false, castShadow: false });
  }

  addBox("southSidewalk", { collide:!town, w: 40, h: town?.02:.14, d: 4.5, x: 0, y: town?0:.07, z: -22.5, mat: mats.concrete, castShadow: false });
  addBox("northLowerCurb", { w: 40, h: 0.02, d: 4.8, x: 0, y: 0.0, z: -6.4, mat: mats.concrete, castShadow: false });

  addBox("entrancePlazaLeft", { w: 12.2, h: 0.75, d: 2.8, x: -10.5, y: 0.375, z: -4.4, mat: mats.concrete });
  addBox("entrancePlazaCenter", { w: 8.8, h: 0.75, d: 2.4, x: 0.0, y: 0.375, z: -4.2, mat: mats.concrete });
  addBox("entrancePlazaRight", { w: 12.2, h: 0.75, d: 2.8, x: 10.5, y: 0.375, z: -4.4, mat: mats.concrete });

  const stepCount = 5;
  const stepTread = 0.42;
  const stepRise = 0.15;
  for (let s = 0; s < stepCount; s++) {
    const h = (s + 1) * stepRise;
    const z = -7.29 + s * stepTread;
    addBox(`extStairStep_${s}`, { w: 5.2, h, d: stepTread, x: 0, y: h * 0.5, z, mat: mats.concrete, collide: false });
  }
  const stairLen = Math.hypot(stepCount * stepTread, 0.75);
  const stairAngle = Math.atan2(0.75, stepCount * stepTread);
  addBox("extStairRampCollider", {
    w: 5.2,
    h: 0.12,
    d: stairLen,
    x: 0,
    y: 0.32,
    z: -6.45,
    rotX: -stairAngle,
    collide: true,
    visible: false,
    castShadow: false
  });

  const adaLen = Math.hypot(3.2, 0.75);
  const adaAngle = Math.atan2(0.75, 3.2);
  addBox("extAdaRamp", {
    w: 2.2,
    h: 0.18,
    d: adaLen,
    x: -3.7,
    y: 0.34,
    z: -6.95,
    rotX: -adaAngle,
    mat: mats.concrete,
    collide: true
  });

  for (const rx of [-2.55, 2.55]) {
    addBox(`stairRailTop_${rx}`, { w: 0.06, h: 0.06, d: stairLen, x: rx, y: 1.28, z: -6.45, rotX: -stairAngle, mat: mats.brushedSteel, collide: true });
    addBox(`stairPostBot_${rx}`, { w: 0.07, h: 0.95, d: 0.07, x: rx, y: 0.55, z: -7.35, mat: mats.brushedSteel, collide: false });
    addBox(`stairPostTop_${rx}`, { w: 0.07, h: 0.95, d: 0.07, x: rx, y: 1.22, z: -5.45, mat: mats.brushedSteel, collide: false });
  }

  for (const bx of [-11.5, -8.5, 5.5, 8.5, 11.5]) {
    const bollard = BABYLON.MeshBuilder.CreateCylinder(`streetBollard_${bx}`, { height: 0.95, diameter: 0.22, tessellation: 16 }, scene);
    bollard.parent = shellRoot;
    bollard.position.set(bx, 0.58, -8.2);
    bollard.material = mats.fiberTray;
    shadowCasters.push(bollard);
    const bAgg = new BABYLON.PhysicsAggregate(bollard, BABYLON.PhysicsShapeType.CYLINDER, { mass: 0 }, scene);
    bAgg.shape.filterMembershipMask = COLLISION_MASKS.STATIC_WORLD;
    staticAggregates.push(bAgg);
  }

  for (const lx of [-13.5, 13.5]) {
    addBox(`lampPole_${lx}`, { w: 0.18, h: 6.2, d: 0.18, x: lx, y: 3.1, z: -8.5, mat: mats.darkMetal });
    addBox(`lampArm_${lx}`, { w: 0.14, h: 0.14, d: 1.8, x: lx, y: 6.15, z: -9.3, mat: mats.darkMetal, collide: false });
    addBox(`lampHead_${lx}`, { w: 0.48, h: 0.08, d: 0.85, x: lx, y: 6.08, z: -9.9, mat: mats.cyanGlow, collide: false, castShadow: false });
  }

  addBox("odcTotemBase", { w: 1.6, h: 0.45, d: 0.7, x: 4.3, y: 0.95, z: -5.1, mat: mats.darkMetal });
  addBox("odcTotemBody", { w: 1.4, h: 2.8, d: 0.36, x: 4.3, y: 2.55, z: -5.1, mat: mats.facadeWall });
  addBox("odcTotemAccent", { w: 1.46, h: 0.18, d: 0.4, x: 4.3, y: 3.98, z: -5.1, mat: mats.cyanGlow, collide: false, castShadow: false });
  addBox("odcTotemPlaque", { w: 1.28, h: 0.55, d: 0.04, x: 4.3, y: 3.1, z: -4.9, mat: mats.odcSign, collide: false, castShadow: false });

  // ZONE 2: ENCLOSED BUILDING SHELL, DIMENSIONAL ENTRANCE & WINDOWS, ODC SIGN
  const wallT = 0.38;

  addBox("nocFloorSlab", { w: 28.0, h: 0.75, d: 8.6, x: 0, y: 0.375, z: 1.3, mat: mats.nocFloor, castShadow: false });
  addBox("hallFloorSlab", { w: 28.0, h: 0.75, d: 18.0, x: 0, y: 0.375, z: 14.6, mat: mats.dcFloor, castShadow: false });

  addBox("wallWest", { w: wallT, h: 6.4, d: 26.6, x: -13.81, y: 3.95, z: 10.25, mat: mats.interiorWall });
  addBox("wallEast", { w: wallT, h: 6.4, d: 26.6, x: 13.81, y: 3.95, z: 10.25, mat: mats.interiorWall });
  addBox("wallNorth", { w: 28.0, h: 6.4, d: wallT, x: 0, y: 3.95, z: 23.36, mat: mats.interiorWall });
  addBox("roofDeck", { w: 28.4, h: 0.36, d: 27.0, x: 0, y: 7.33, z: 10.2, mat: mats.facadeWall });

  addBox("facadePierFarWest", { w: 2.4, h: 6.4, d: wallT, x: -12.8, y: 3.95, z: -3.0, mat: mats.facadeWall });
  addBox("facadePierMidWest", { w: 1.35, h: 6.4, d: wallT, x: -2.325, y: 3.95, z: -3.0, mat: mats.facadeWall });
  addBox("facadePierMidEast", { w: 1.35, h: 6.4, d: wallT, x: 2.325, y: 3.95, z: -3.0, mat: mats.facadeWall });
  addBox("facadePierFarEast", { w: 2.4, h: 6.4, d: wallT, x: 12.8, y: 3.95, z: -3.0, mat: mats.facadeWall });

  addBox("facadeKneeWest", { w: 8.6, h: 1.0, d: wallT, x: -7.3, y: 1.25, z: -3.0, mat: mats.facadeWall });
  addBox("facadeKneeEast", { w: 8.6, h: 1.0, d: wallT, x: 7.3, y: 1.25, z: -3.0, mat: mats.facadeWall });

  addBox("facadeHeaderWest", { w: 8.6, h: 2.6, d: wallT, x: -7.3, y: 5.85, z: -3.0, mat: mats.facadeWall });
  addBox("facadeHeaderEast", { w: 8.6, h: 2.6, d: wallT, x: 7.3, y: 5.85, z: -3.0, mat: mats.facadeWall });
  addBox("facadeDoorHeader", { w: 3.3, h: 3.4, d: wallT, x: 0.0, y: 5.45, z: -3.0, mat: mats.facadeWall });

  for (const side of [-1, 1]) {
    const cx = side * 7.3;
    addBox(`winSill_${side}`, { w: 8.7, h: 0.1, d: 0.52, x: cx, y: 1.75, z: -3.0, mat: mats.darkMetal });
    addBox(`winHeaderTrim_${side}`, { w: 8.7, h: 0.1, d: 0.52, x: cx, y: 4.55, z: -3.0, mat: mats.darkMetal });
    addBox(`winTransom_${side}`, { w: 8.6, h: 0.08, d: 0.42, x: cx, y: 3.65, z: -3.0, mat: mats.darkMetal, collide: false });

    for (let m = 0; m <= 4; m++) {
      const mx = cx - 4.3 + m * 2.15;
      addBox(`winMullion_${side}_${m}`, { w: 0.09, h: 2.8, d: 0.44, x: mx, y: 3.15, z: -3.0, mat: mats.darkMetal, collide: false });
    }

    addBox(`winGlass_${side}`, {
      w: 8.55,
      h: 2.75,
      d: 0.06,
      x: cx,
      y: 3.15,
      z: -3.0,
      mat: mats.windowGlass,
      collide: true,
      castShadow: false,
      receiveShadow: false
    });
  }

  addBox("doorFrameLeft", { w: 0.14, h: 3.05, d: 0.56, x: -1.6, y: 2.275, z: -3.0, mat: mats.darkMetal });
  addBox("doorFrameRight", { w: 0.14, h: 3.05, d: 0.56, x: 1.6, y: 2.275, z: -3.0, mat: mats.darkMetal });
  addBox("doorCanopy", { w: 4.8, h: 0.16, d: 1.9, x: 0.0, y: 3.88, z: -3.95, mat: mats.darkMetal });
  addBox("doorCanopyGlow", { w: 4.6, h: 0.05, d: 0.12, x: 0.0, y: 3.79, z: -4.82, mat: mats.cyanGlow, collide: false, castShadow: false });

  for (const side of [-1, 1]) {
    const doorX = side * 1.54;
    addBox(`openGlassDoorFrame_${side}`, { w: 0.08, h: 2.85, d: 1.35, x: doorX, y: 2.18, z: -3.72, mat: mats.darkMetal });
    addBox(`openGlassDoorPane_${side}`, { w: 0.04, h: 2.65, d: 1.18, x: doorX, y: 2.18, z: -3.72, mat: mats.windowGlass, collide: false, castShadow: false });
  }

  addBox("odcFacadeBannerBack", { w: 15.6, h: 3.2, d: 0.35, x: 0, y: 8.9, z: -3.05, mat: mats.darkMetal });
  addBox("odcFacadeBannerFace", { w: 15.2, h: 2.9, d: 0.08, x: 0, y: 8.9, z: -3.25, mat: mats.odcSign, collide: false, castShadow: false });
  addBox("facadeCyanStripLeft", { w: 11.4, h: 0.12, d: 0.12, x: -7.8, y: 7.12, z: -3.22, mat: mats.cyanGlow, collide: false, castShadow: false });
  addBox("facadeCyanStripRight", { w: 11.4, h: 0.12, d: 0.12, x: 7.8, y: 7.12, z: -3.22, mat: mats.cyanGlow, collide: false, castShadow: false });

  // ZONE 3: FURNISHED NOC / OPERATIONS ROOM
  addBox("partitionFrameWest", { w: 11.2, h: 0.9, d: 0.24, x: -8.0, y: 1.2, z: 5.5, mat: mats.facadeWall });
  addBox("partitionGlassWest", { w: 11.0, h: 2.8, d: 0.06, x: -8.0, y: 3.05, z: 5.5, mat: mats.windowGlass, castShadow: false });
  addBox("partitionHeaderWest", { w: 11.2, h: 2.7, d: 0.24, x: -8.0, y: 5.8, z: 5.5, mat: mats.interiorWall });

  addBox("partitionFrameEast", { w: 11.2, h: 0.9, d: 0.24, x: 8.0, y: 1.2, z: 5.5, mat: mats.facadeWall });
  addBox("partitionGlassEast", { w: 11.0, h: 2.8, d: 0.06, x: 8.0, y: 3.05, z: 5.5, mat: mats.windowGlass, castShadow: false });
  addBox("partitionHeaderEast", { w: 11.2, h: 2.7, d: 0.24, x: 8.0, y: 5.8, z: 5.5, mat: mats.interiorWall });
  addBox("partitionPortalHeader", { w: 4.8, h: 2.7, d: 0.28, x: 0.0, y: 5.8, z: 5.5, mat: mats.darkMetal });
  addBox("partitionPortalGlow", { w: 4.6, h: 0.08, d: 0.32, x: 0.0, y: 4.42, z: 5.5, mat: mats.cyanGlow, collide: false, castShadow: false });

  addBox("nocDeskTop", { w: 4.6, h: 0.08, d: 1.15, x: -7.8, y: 1.52, z: 1.2, mat: mats.deskWood });
  addBox("nocDeskLegL", { w: 0.12, h: 0.75, d: 1.05, x: -9.95, y: 1.125, z: 1.2, mat: mats.darkMetal });
  addBox("nocDeskLegR", { w: 0.12, h: 0.75, d: 1.05, x: -5.65, y: 1.125, z: 1.2, mat: mats.darkMetal });
  addBox("nocDeskModesty", { w: 4.2, h: 0.55, d: 0.06, x: -7.8, y: 1.22, z: 0.7, mat: mats.facadeWall });
  addBox("nocMonitorStand", { w: 2.4, h: 0.32, d: 0.12, x: -7.8, y: 1.72, z: 0.92, mat: mats.darkMetal, collide: false });
  addBox("nocMonitorBezel", { w: 3.45, h: 0.86, d: 0.07, x: -7.8, y: 2.12, z: 0.92, mat: mats.darkMetal, collide: false });
  addBox("nocMonitorDisplay", { w: 3.36, h: 0.78, d: 0.02, x: -7.8, y: 2.12, z: 0.96, mat: mats.nocScreen, collide: false, castShadow: false });

  for (const cx of [-8.7, -6.9]) {
    addBox(`chairBase_${cx}`, { w: 0.58, h: 0.08, d: 0.58, x: cx, y: 0.79, z: 2.15, mat: mats.darkMetal });
    addBox(`chairPost_${cx}`, { w: 0.09, h: 0.42, d: 0.09, x: cx, y: 1.02, z: 2.15, mat: mats.brushedSteel, collide: false });
    addBox(`chairSeat_${cx}`, { w: 0.54, h: 0.09, d: 0.52, x: cx, y: 1.24, z: 2.15, mat: mats.facadeWall });
    addBox(`chairBack_${cx}`, { w: 0.50, h: 0.62, d: 0.08, x: cx, y: 1.58, z: 2.39, mat: mats.facadeWall });
  }

  addBox("esdBenchTop", { w: 3.6, h: 0.08, d: 1.1, x: 7.4, y: 1.61, z: 0.85, mat: mats.deskWood });
  addBox("esdAntiStaticMat", { w: 1.45, h: 0.015, d: 0.75, x: 7.1, y: 1.658, z: 0.85, mat: mats.esdMat, collide: false, castShadow: false });
  for (const lx of [5.7, 9.1]) {
    for (const lz of [0.38, 1.32]) {
      addBox(`esdLeg_${lx}_${lz}`, { w: 0.09, h: 0.82, d: 0.09, x: lx, y: 1.16, z: lz, mat: mats.brushedSteel });
    }
  }
  for (let sh = 0; sh < 4; sh++) {
    addBox(`partsShelf_${sh}`, { w: 0.85, h: 0.05, d: 3.2, x: 12.9, y: 0.95 + sh * 0.62, z: 1.6, mat: mats.darkMetal });
  }
  addBox("partsRackPostA", { w: 0.08, h: 2.5, d: 0.08, x: 12.5, y: 2.0, z: 0.05, mat: mats.brushedSteel });
  addBox("partsRackPostB", { w: 0.08, h: 2.5, d: 0.08, x: 12.5, y: 2.0, z: 3.15, mat: mats.brushedSteel });

  // ZONE 4: ENCLOSED HIGH-DENSITY SERVER HALL
  for (const tx of [-5.8, -2.2, 2.2, 5.8]) {
    addBox(`overheadBusway_${tx}`, { w: 0.42, h: 0.24, d: 16.5, x: tx, y: 5.35, z: 14.0, mat: mats.brushedSteel, collide: false });
  }
  for (const fx of [-3.6, 3.6]) {
    addBox(`fiberTrayRun_${fx}`, { w: 0.55, h: 0.1, d: 16.8, x: fx, y: 4.85, z: 14.0, mat: mats.fiberTray, collide: false });
  }
  for (const lz of [8.5, 13.5, 18.5]) {
    addBox(`hallLedBar_${lz}`, { w: 3.2, h: 0.07, d: 0.18, x: 0, y: 6.85, z: lz, mat: mats.cyanGlow, collide: false, castShadow: false });
  }

  for (const side of [-1, 1]) {
    const bx = side * 5.8;
    const matBay = side < 0 ? mats.amberGlow : mats.cyanGlow;
    addBox(`bayStripeFront_${side}`, { w: 5.2, h: 0.012, d: 0.1, x: bx, y: 0.756, z: 8.8, mat: matBay, collide: false, castShadow: false });
    addBox(`bayStripeBack_${side}`, { w: 5.2, h: 0.012, d: 0.1, x: bx, y: 0.756, z: 17.6, mat: matBay, collide: false, castShadow: false });
  }

  for (const pz of [9.5, 14.5]) {
    addBox(`westFacilityPdu_${pz}`, { w: 1.1, h: 2.25, d: 1.6, x: -12.8, y: 1.875, z: pz, mat: mats.darkMetal });
    addBox(`westPduStatus_${pz}`, { w: 0.05, h: 0.35, d: 0.6, x: -12.23, y: 2.35, z: pz, mat: mats.cyanGlow, collide: false, castShadow: false });

    addBox(`eastFacilityCrah_${pz}`, { w: 1.1, h: 2.35, d: 2.2, x: 12.8, y: 1.925, z: pz, mat: mats.facadeWall });
    addBox(`eastCrahStrip_${pz}`, { w: 0.05, h: 0.18, d: 1.8, x: 12.23, y: 2.75, z: pz, mat: mats.cyanGlow, collide: false, castShadow: false });
  }

  addBox("mezzanineDeck", { w: 23.2, h: 0.18, d: 2.7, x: 1.8, y: 2.65, z: 21.8, mat: mats.darkMetal });
  addBox("mezzanineGlassRail", { w: 22.8, h: 1.08, d: 0.06, x: 1.8, y: 3.28, z: 20.48, mat: mats.windowGlass, castShadow: false });
  addBox("mezzanineTopCap", { w: 22.9, h: 0.06, d: 0.12, x: 1.8, y: 3.84, z: 20.48, mat: mats.brushedSteel, collide: false });

  const mSteps = 10;
  const mRise = 1.9 / mSteps;
  const mTread = 0.42;
  for (let i = 0; i < mSteps; i++) {
    const sy = 0.75 + (i + 0.5) * mRise;
    const sz = 16.5 + i * mTread;
    addBox(`mezzStep_${i}`, { w: 1.9, h: mRise, d: mTread, x: -11.0, y: sy, z: sz, mat: mats.brushedSteel, collide: false });
  }
  const mRampLen = Math.hypot(mSteps * mTread, 1.9);
  const mRampAngle = Math.atan2(1.9, mSteps * mTread);
  addBox("mezzStairCollider", {
    w: 1.9,
    h: 0.14,
    d: mRampLen,
    x: -11.0,
    y: 1.68,
    z: 18.42,
    rotX: -mRampAngle,
    collide: true,
    visible: false,
    castShadow: false
  });
  addBox("mezzLanding", { w: 3.4, h: 0.18, d: 2.7, x: -11.5, y: 2.65, z: 21.8, mat: mats.darkMetal });
  addBox("mezzStairGuardRail", { w: 0.07, h: 1.05, d: mRampLen, x: -10.02, y: 2.25, z: 18.42, rotX: -mRampAngle, mat: mats.darkMetal });

  return {addBox, sunLight,shadowCasters};
}

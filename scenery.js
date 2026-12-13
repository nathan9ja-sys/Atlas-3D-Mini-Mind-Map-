import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function terrainHeight(x, z) {
  const dist = Math.hypot(x, z);
  const valleyBowl = Math.min(1, dist / 30) * 3.4;
  const hills =
    Math.sin(x * 0.075) * Math.cos(z * 0.075) * 3.3 +
    Math.sin(x * 0.16 + 1.1) * Math.sin(z * 0.13) * 1.45 +
    Math.cos(x * 0.31 - z * 0.27) * 0.38;

  // Waterfall cliff plateau around (-20, -28)
  const cliffDist = Math.hypot(x + 20, z + 28);
  const cliff = cliffDist < 14.5 ? Math.pow(1 - cliffDist / 14.5, 1.35) * 12.2 : 0;

  return -11.5 + valleyBowl + hills + cliff;
}

function createGrassBladeGeometry() {
  // Tapered, slightly curved 3-segment grass blade
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([
    -0.045, 0.0, 0.0,
     0.045, 0.0, 0.0,
    -0.032, 0.22, 0.02,
     0.032, 0.22, 0.02,
    -0.015, 0.44, 0.06,
     0.015, 0.44, 0.06,
     0.0,   0.64, 0.12,
  ]);
  const indices = [
    0, 1, 2,  1, 3, 2,
    2, 3, 4,  3, 5, 4,
    4, 5, 6,
  ];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPineTree(seed) {
  const tree = new THREE.Group();
  const trunkH = 2.6 + (seed % 3) * 0.45;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.26, trunkH, 7), trunkMat);
  trunk.position.y = trunkH / 2;
  tree.add(trunk);

  const foliageColors = [0x1b4d2e, 0x225c36, 0x2a6b3f];
  const tiers = 7;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const y = trunkH * 0.34 + frac * (trunkH * 0.72);
    const radius = (1.35 - frac * 0.98) * (0.9 + ((seed + t) % 3) * 0.08);
    const mat = new THREE.MeshStandardMaterial({
      color: foliageColors[(seed + t) % foliageColors.length],
      roughness: 0.88,
      flatShading: true,
    });

    // Build an irregular bough ring from 5 overlapping flattened foliage tufts
    const boughCount = t > tiers - 3 ? 3 : 5;
    for (let b = 0; b < boughCount; b++) {
      const ang = (b / boughCount) * Math.PI * 2 + t * 0.7;
      const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.56, 1), mat);
      tuft.scale.set(1.25, 0.52, 0.95);
      tuft.position.set(
        Math.cos(ang) * radius * 0.42,
        y - 0.08,
        Math.sin(ang) * radius * 0.42
      );
      tuft.rotation.set(0.18, -ang, 0.12);
      tree.add(tuft);
    }
  }
  return tree;
}

function createDeciduousTree(seed) {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523a28, roughness: 0.95 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.1, 7), trunkMat);
  trunk.position.y = 1.05;
  tree.add(trunk);

  // Two angled branches
  for (let b = 0; b < 2; b++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.3, 6), trunkMat);
    branch.position.set(b === 0 ? 0.35 : -0.32, 2.0, b === 0 ? 0.15 : -0.18);
    branch.rotation.z = b === 0 ? -0.55 : 0.5;
    branch.rotation.x = b === 0 ? 0.2 : -0.2;
    tree.add(branch);
  }

  const canopyColors = [0x2d6a3e, 0x3a7d44, 0x4b8f48, 0x265934];
  const clusters = [
    [0, 3.0, 0, 1.15],
    [0.75, 2.65, 0.35, 0.85],
    [-0.72, 2.55, -0.3, 0.88],
    [0.2, 2.8, -0.68, 0.82],
    [-0.25, 3.35, 0.35, 0.78],
  ];
  clusters.forEach(([cx, cy, cz, r], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: canopyColors[(seed + i) % canopyColors.length],
      roughness: 0.85,
      flatShading: true,
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.scale.set(1.1, 0.82, 1.05);
    puff.position.set(cx, cy, cz);
    tree.add(puff);
  });
  return tree;
}

function createSteamLocomotive() {
  const loco = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 });
  const boilerMat = new THREE.MeshStandardMaterial({ color: 0x273244, metalness: 0.55, roughness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });
  const trimRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Chassis frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.2, 2.75), ironMat);
  frame.position.set(0, 0.36, 0);
  loco.add(frame);

  // Cowcatcher front grille
  const catcher = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.6, 4), trimRedMat);
  catcher.rotation.x = Math.PI / 2;
  catcher.rotation.z = Math.PI / 4;
  catcher.scale.set(1, 1, 0.55);
  catcher.position.set(0, 0.25, 1.52);
  loco.add(catcher);

  // Cylindrical Boiler
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.65, 16), boilerMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.84, 0.32);
  loco.add(boiler);

  // Brass boiler bands
  for (const bz of [-0.2, 0.3, 0.8]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.022, 8, 20), brassMat);
    band.position.set(0, 0.84, bz);
    loco.add(band);
  }

  // Smokestack & Steam Dome
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.52, 12), ironMat);
  stack.position.set(0, 1.44, 0.92);
  const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 16), brassMat);
  stackRim.rotation.x = Math.PI / 2;
  stackRim.position.set(0, 1.7, 0.92);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), brassMat);
  dome.position.set(0, 1.26, 0.25);
  loco.add(stack, stackRim, dome);

  // Glowing Headlamp
  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 12), brassMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 1.05, 1.18);
  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), glowMat);
  lampLens.position.set(0, 1.05, 1.27);
  loco.add(lampHousing, lampLens);

  // Engineer Cab + Roof Overhang + Warm Windows
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.92, 0.88), trimRedMat);
  cab.position.set(0, 0.92, -0.88);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.05), ironMat);
  cabRoof.position.set(0, 1.42, -0.9);
  loco.add(cab, cabRoof);

  for (const side of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.34), glowMat);
    win.rotation.y = side * (Math.PI / 2);
    win.position.set(side * 0.535, 1.02, -0.88);
    loco.add(win);
  }

  // 6 Flanged Wheels + Side Connecting Rods
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const wz of [-0.9, -0.25, 0.45, 1.0]) {
      const wheel = new THREE.Mesh(wheelGeo, steelMat);
      wheel.position.set(side * 0.45, 0.24, wz);
      loco.add(wheel);
    }
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 1.95), steelMat);
    rod.position.set(side * 0.5, 0.24, 0.05);
    loco.add(rod);
  }

  return loco;
}

function createPassengerCoach(colorHex) {
  const coach = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.45 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 2.55), ironMat);
  chassis.position.set(0, 0.32, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 2.45), bodyMat);
  body.position.set(0, 0.79, 0);

  // Arched Clerestory Roof
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 2.52, 12, 1, false, 0, Math.PI), roofMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(1, 0.36, 1);
  roof.position.set(0, 1.18, 0);
  coach.add(chassis, body, roof);

  // Warm illuminated passenger windows along both sides
  for (const side of [-1, 1]) {
    for (const wz of [-0.78, -0.26, 0.26, 0.78]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.3), glowMat);
      win.rotation.y = side * (Math.PI / 2);
      win.position.set(side * 0.515, 0.84, wz);
      coach.add(win);
    }
  }

  // Bogie wheelsets
  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.07, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const wz of [-0.9, -0.55, 0.55, 0.9]) {
      const wheel = new THREE.Mesh(wheelGeo, steelMat);
      wheel.position.set(side * 0.44, 0.18, wz);
      coach.add(wheel);
    }
  }
  return coach;
}

export function buildScenery({ scene, state }) {
  const sceneryGroup = new THREE.Group();

  // 1. Dynamic Sky Dome
  const skyGeo = new THREE.SphereGeometry(120, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x161336) },
      midColor: { value: new THREE.Color(0x6d2e56) },
      horizonColor: { value: new THREE.Color(0xf9845b) },
      bottomColor: { value: new THREE.Color(0x1f3b2c) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, max(h, 0.0)));
        col = mix(col, topColor, smoothstep(0.24, 0.78, max(h, 0.0)));
        if (h < 0.0) {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.25, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  sceneryGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Sun, Halo, Moon & Stars
  const sunMesh = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd180, fog: false })
  );
  sunMesh.position.set(22, 11, -85);
  sceneryGroup.add(sunMesh);

  const haloMesh = new THREE.Mesh(
    new THREE.CircleGeometry(15, 36),
    new THREE.MeshBasicMaterial({ color: 0xff7e5f, transparent: true, opacity: 0.25, fog: false })
  );
  haloMesh.position.set(22, 11, -86);
  sceneryGroup.add(haloMesh);

  const moonMesh = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
  );
  moonMesh.position.set(-24, 34, -85);
  moonMesh.lookAt(0, 0, 0);
  sceneryGroup.add(moonMesh);

  const starCount = 280;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.45;
    const r = 108;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.65, fog: false, transparent: true, opacity: 0.85 })
  );
  sceneryGroup.add(starField);

  // 2b. Subtle Sky Glitters / Floating Motes
  const glitterCount = 85;
  const glitterPos = new Float32Array(glitterCount * 3);
  const glitterSeeds = [];
  for (let i = 0; i < glitterCount; i++) {
    const gx = (Math.random() - 0.5) * 110;
    const gy = 14 + Math.random() * 44;
    const gz = -20 - Math.random() * 65;
    glitterPos[i * 3] = gx;
    glitterPos[i * 3 + 1] = gy;
    glitterPos[i * 3 + 2] = gz;
    glitterSeeds.push({ x: gx, y: gy, z: gz, speed: 0.4 + Math.random() * 0.7, phase: Math.random() * Math.PI * 2 });
  }
  const glitterGeo = new THREE.BufferGeometry();
  glitterGeo.setAttribute('position', new THREE.BufferAttribute(glitterPos, 3));
  const glitterMat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.42,
    transparent: true,
    opacity: 0.55,
    fog: false,
  });
  const skyGlitters = new THREE.Points(glitterGeo, glitterMat);
  sceneryGroup.add(skyGlitters);

  // 2c. Shooting Stars (frequent, subtle streaks across the upper sky)
  const shootingStars = [];
  for (let s = 0; s < 3; s++) {
    const streakGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-4.5, 1.8, 0),
    ]);
    const streakMat = new THREE.LineBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const streak = new THREE.Line(streakGeo, streakMat);
    sceneryGroup.add(streak);
    shootingStars.push({
      mesh: streak,
      period: 6.5 + s * 3.1,
      offset: s * 2.4,
      start: new THREE.Vector3(-45 + s * 22, 42 + s * 6, -68 - s * 8),
      vel: new THREE.Vector3(36, -14, 4),
    });
  }

  // 2d. Distant High-Altitude Starships
  const starships = [];
  for (let i = 0; i < 2; i++) {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.4, 5),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, fog: false })
    );
    hull.rotation.x = Math.PI / 2;
    const engineGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : 0xf472b6, fog: false })
    );
    engineGlow.position.z = -0.75;
    ship.add(hull, engineGlow);
    sceneryGroup.add(ship);
    starships.push({
      mesh: ship,
      glow: engineGlow,
      y: 36 + i * 11,
      z: -62 - i * 14,
      dir: i === 0 ? 1 : -1,
      speed: 4.2 + i * 1.4,
      offset: i * 18,
    });
  }

  // 3. High-Resolution Sculpted Green Terrain
  const groundGeo = new THREE.PlaneGeometry(170, 170, 136, 136);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  const colors = [];
  const cHollow = new THREE.Color(0x163d28);
  const cMeadow = new THREE.Color(0x286b3e);
  const cCrest = new THREE.Color(0x4a934c);
  const cRock = new THREE.Color(0x475569);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);

    let col;
    if (y > -3.2) {
      col = cRock.clone().lerp(cCrest, 0.25);
    } else {
      const t = THREE.MathUtils.clamp((y + 12) / 7.5, 0, 1);
      col = t < 0.5 ? cHollow.clone().lerp(cMeadow, t * 2) : cMeadow.clone().lerp(cCrest, (t - 0.5) * 2);
    }
    colors.push(col.r, col.g, col.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });
  sceneryGroup.add(new THREE.Mesh(groundGeo, groundMat));

  // 4. Point-to-Point Scenic Railway (Tunnel to Tunnel)
  const rawTrackControl = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-64, 0, 26),
      new THREE.Vector3(-38, 0, 20),
      new THREE.Vector3(-16, 0, 16),
      new THREE.Vector3(6, 0, 10),
      new THREE.Vector3(24, 0, -2),
      new THREE.Vector3(44, 0, -14),
      new THREE.Vector3(66, 0, -26),
    ],
    false
  );

  const trackPts = rawTrackControl.getPoints(180).map((p) => {
    p.y = Math.max(terrainHeight(p.x, p.z) + 0.34, -9.85);
    return p;
  });
  const trainCurve = new THREE.CatmullRomCurve3(trackPts, false);

  const up = new THREE.Vector3(0, 1, 0);
  const leftRailPts = [];
  const rightRailPts = [];
  const ballastPts = [];
  const trackSamples = 220;
  for (let i = 0; i <= trackSamples; i++) {
    const t = i / trackSamples;
    const pt = trainCurve.getPointAt(t);
    const tan = trainCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    leftRailPts.push(pt.clone().addScaledVector(right, -0.38).add(new THREE.Vector3(0, 0.14, 0)));
    rightRailPts.push(pt.clone().addScaledVector(right, 0.38).add(new THREE.Vector3(0, 0.14, 0)));
    ballastPts.push(pt.clone().add(new THREE.Vector3(0, -0.06, 0)));
  }

  const railMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.85, roughness: 0.22 });
  const leftCurve = new THREE.CatmullRomCurve3(leftRailPts, false);
  const rightCurve = new THREE.CatmullRomCurve3(rightRailPts, false);
  sceneryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 220, 0.048, 6, false), railMat));
  sceneryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 220, 0.048, 6, false), railMat));

  // Gravel ballast bed ribbon
  const ballastRibbonGeo = new THREE.BufferGeometry();
  const bVerts = [];
  const bIdx = [];
  for (let i = 0; i <= trackSamples; i++) {
    const t = i / trackSamples;
    const pt = ballastPts[i];
    const tan = trainCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const l = pt.clone().addScaledVector(right, -0.85);
    const r = pt.clone().addScaledVector(right, 0.85);
    bVerts.push(l.x, l.y, l.z, r.x, r.y, r.z);
    if (i < trackSamples) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      bIdx.push(a, b, c, b, d, c);
    }
  }
  ballastRibbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(bVerts, 3));
  ballastRibbonGeo.setIndex(bIdx);
  ballastRibbonGeo.computeVertexNormals();
  sceneryGroup.add(
    new THREE.Mesh(
      ballastRibbonGeo,
      new THREE.MeshStandardMaterial({ color: 0x3f4756, roughness: 0.96, side: THREE.DoubleSide })
    )
  );

  // Stone Tunnel Portals at both destinations
  const portalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, flatShading: true });
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x05070d });
  for (const endT of [0.02, 0.98]) {
    const pt = trainCurve.getPointAt(endT);
    const tan = trainCurve.getTangentAt(endT).normalize();
    const portal = new THREE.Group();
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 2.6, 10, 1, false, 0, Math.PI), portalMat);
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.y = 0.2;
    const darkVoid = new THREE.Mesh(new THREE.CircleGeometry(1.45, 16), voidMat);
    darkVoid.position.set(0, 0.65, 0);
    portal.add(arch, darkVoid);
    portal.position.copy(pt);
    portal.lookAt(pt.clone().add(tan));
    sceneryGroup.add(portal);
  }

  // Instanced Wooden Sleepers + Metal Tie Plates
  const tieCount = 220;
  const tieGeo = new THREE.BoxGeometry(1.26, 0.09, 0.22);
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.92 });
  const tieInst = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);

  const plateGeo = new THREE.BoxGeometry(0.16, 0.04, 0.24);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 });
  const plateInst = new THREE.InstancedMesh(plateGeo, plateMat, tieCount * 2);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    const t = i / (tieCount - 1);
    const pt = trainCurve.getPointAt(t);
    const tan = trainCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    dummy.position.copy(pt);
    dummy.position.y += 0.04;
    dummy.lookAt(pt.clone().add(tan));
    dummy.updateMatrix();
    tieInst.setMatrixAt(i, dummy.matrix);

    dummy.position.copy(pt).addScaledVector(right, -0.38);
    dummy.position.y += 0.09;
    dummy.updateMatrix();
    plateInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.copy(pt).addScaledVector(right, 0.38);
    dummy.position.y += 0.09;
    dummy.updateMatrix();
    plateInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  sceneryGroup.add(tieInst, plateInst);

  // Helper to keep grass/trees off the track, water & building
  const buildingPos = { x: 25, z: -24 };
  function isNearTrackOrWater(x, z) {
    if (Math.hypot(x - buildingPos.x, z - buildingPos.z) < 10.5) return true; // large building footprint
    if (Math.hypot(x + 14.5, z + 18.5) < 9.8) return true; // waterfall pool
    for (let i = 0; i < 60; i++) {
      const p = trackPts[Math.floor((i / 60) * trackPts.length)];
      if (Math.hypot(x - p.x, z - p.z) < 2.1) return true;
    }
    return false;
  }

  // 5. Instanced 3D Grass Blades (5,500 blades in 1 draw call + wind sway)
  const grassCount = 5500;
  const bladeGeo = createGrassBladeGeometry();
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float sway = sin(uTime * 1.8 + instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.35) * 0.12;
      transformed.x += sway * position.y;
      transformed.z += sway * 0.5 * position.y;
      `
    );
  };

  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const gColor = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < grassCount && attempts < grassCount * 3) {
    attempts++;
    const x = (Math.random() - 0.5) * 92;
    const z = (Math.random() - 0.5) * 92;
    const y = terrainHeight(x, z);
    if (y > -3.5 || isNearTrackOrWater(x, z)) continue;

    dummy.position.set(x, y - 0.04, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    const s = 0.75 + Math.random() * 0.85;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed, dummy.matrix);

    gColor.setHSL(0.32 + (Math.random() - 0.5) * 0.06, 0.48 + Math.random() * 0.18, 0.25 + Math.random() * 0.14);
    grassInst.setColorAt(placed, gColor);
    placed++;
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  sceneryGroup.add(grassInst);

  // 6. Realistic BC Pine & Deciduous Trees (~3x denser forest across hills & valley)
  const treeCoords = [
    [-14, -14], [-28, -16], [-10, -24], [12, -22], [22, -18],
    [28, -8], [-24, 8], [-18, 18], [16, 16], [26, 12],
    [-34, -4], [34, -24], [6, -34], [-8, -36], [19, -32],
    [-32, 16], [-22, 26], [-4, 28], [10, 29], [25, 24],
    [35, 4], [36, -12], [-36, -20], [-28, -32], [2, -40],
    [15, -38], [-15, -38], [-38, 6], [38, 16], [-6, -28],
    [18, 2], [-18, 2], [8, -14], [-30, 24], [30, -28],
  ];

  // Add ~72 more naturally spaced trees across the surrounding hills and meadows
  let treeAttempts = 0;
  while (treeCoords.length < 108 && treeAttempts < 900) {
    treeAttempts++;
    const tx = (Math.random() - 0.5) * 108;
    const tz = (Math.random() - 0.5) * 108;
    if (isNearTrackOrWater(tx, tz)) continue;
    // Keep out of the river channel & steep cliff face
    if (tx > -14 && tz > -16 && Math.abs(tx - tz) < 4.8) continue;
    if (terrainHeight(tx, tz) > -3.4) continue;
    // Maintain natural spacing between trees
    const tooClose = treeCoords.some(([ex, ez]) => Math.hypot(tx - ex, tz - ez) < 3.5);
    if (tooClose) continue;
    treeCoords.push([tx, tz]);
  }

  treeCoords.forEach(([tx, tz], idx) => {
    if (isNearTrackOrWater(tx, tz)) return;
    const ty = terrainHeight(tx, tz);
    const tree = idx % 3 === 0 ? createDeciduousTree(idx) : createPineTree(idx);
    const scale = 0.85 + (idx % 5) * 0.14;
    tree.scale.setScalar(scale);
    tree.position.set(tx, ty - 0.12, tz);
    sceneryGroup.add(tree);
  });

  // 7. Realistic Rocky Cliff Wall, Multi-Tier Waterfall, Foam & Flush Valley River
  const wfTopX = -19;
  const wfTopZ = -25;
  const wfTopY = terrainHeight(wfTopX, wfTopZ) - 0.3;
  const wfBottomY = -10.55;
  const wfHeight = wfTopY - wfBottomY;

  // Solid rocky cliff wall behind and flanking the waterfall
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.94, flatShading: true });
  const cliffBack = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.2, wfHeight + 2.5, 9), rockMat);
  cliffBack.position.set(-20.2, wfBottomY + wfHeight * 0.45, -25.4);
  sceneryGroup.add(cliffBack);

  const cliffRocks = [
    [-22.4, wfTopY - 1.2, -23.5, 2.5],
    [-15.8, wfTopY - 1.5, -24.0, 2.4],
    [-21.8, wfBottomY + 2.0, -21.2, 2.3],
    [-15.2, wfBottomY + 1.8, -21.0, 2.2],
    [-18.6, wfBottomY + 4.4, -23.5, 1.8], // mid-cliff rock ledge
  ];
  for (const [rx, ry, rz, rs] of cliffRocks) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), rockMat);
    rock.scale.set(1.25, 0.8, 1.0);
    rock.rotation.set(rx * 0.3, rz * 0.2, 0.4);
    rock.position.set(rx, ry, rz);
    sceneryGroup.add(rock);
  }

  // Curved cascading waterfall flowing over the cliff lip & mid-ledge
  const wfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-19.2, wfTopY + 0.2, -24.6),
    new THREE.Vector3(-18.2, wfTopY - wfHeight * 0.32, -23.2),
    new THREE.Vector3(-17.4, wfTopY - wfHeight * 0.65, -22.2),
    new THREE.Vector3(-16.5, wfBottomY - 0.1, -21.0),
  ]);
  const wfSamples = 28;
  const wfHalfW = 1.9;
  const wfVerts = [];
  const wfUvs = [];
  const wfIdx = [];
  const wfSide = new THREE.Vector3(0.75, 0, -0.66).normalize();
  for (let i = 0; i <= wfSamples; i++) {
    const v = 1 - i / wfSamples;
    const pt = wfCurve.getPointAt(i / wfSamples);
    const widen = 1 + (1 - v) * 0.35;
    const l = pt.clone().addScaledVector(wfSide, -wfHalfW * widen);
    const r = pt.clone().addScaledVector(wfSide, wfHalfW * widen);
    wfVerts.push(l.x, l.y, l.z, r.x, r.y, r.z);
    wfUvs.push(0, v, 1, v);
    if (i < wfSamples) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      wfIdx.push(a, b, c, b, d, c);
    }
  }
  const wfGeo = new THREE.BufferGeometry();
  wfGeo.setAttribute('position', new THREE.Float32BufferAttribute(wfVerts, 3));
  wfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wfUvs, 2));
  wfGeo.setIndex(wfIdx);
  wfGeo.computeVertexNormals();

  const waterfallMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWaterColor: { value: new THREE.Color(0x38bdf8) },
      uFoamColor: { value: new THREE.Color(0xf0f9ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uWaterColor;
      uniform vec3 uFoamColor;
      varying vec2 vUv;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        vec2 flowUv = vec2(vUv.x * 6.0, vUv.y * 5.0 + uTime * 2.1);
        float streak = noise(flowUv) * 0.65 + noise(flowUv * 2.4 + vec2(0.0, uTime * 1.2)) * 0.35;
        float topFoam = smoothstep(0.8, 1.0, vUv.y) * 0.5;
        float ledgeFoam = smoothstep(0.18, 0.0, abs(vUv.y - 0.55)) * 0.45;
        float bottomFoam = (1.0 - smoothstep(0.0, 0.25, vUv.y)) * 0.8;
        float foam = clamp(smoothstep(0.46, 0.8, streak) + topFoam + ledgeFoam + bottomFoam, 0.0, 1.0);
        vec3 col = mix(uWaterColor, uFoamColor, foam);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        gl_FragColor = vec4(col, (0.65 + foam * 0.35) * edgeFade);
      }
    `,
  });
  sceneryGroup.add(new THREE.Mesh(wfGeo, waterfallMat));

  // Frothy plunge-pool foam ring & rising mist
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 3.0, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 })
  );
  foamRing.position.set(-16.3, wfBottomY + 0.08, -20.8);
  sceneryGroup.add(foamRing);

  const pCount = 120;
  const pPositions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3] = -16.3 + (Math.random() - 0.5) * 4.5;
    pPositions[i * 3 + 1] = wfBottomY + Math.random() * 2.4;
    pPositions[i * 3 + 2] = -20.8 + (Math.random() - 0.5) * 4.0;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const waterfallParticles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf0f9ff, size: 0.4, transparent: true, opacity: 0.65 })
  );
  sceneryGroup.add(waterfallParticles);

  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x1e6091,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.65,
    transparent: true,
    opacity: 0.88,
  });
  const waterPoolMesh = new THREE.Mesh(new THREE.CircleGeometry(8.5, 32).rotateX(-Math.PI / 2), poolMat);
  waterPoolMesh.position.set(-14.5, -10.5, -18.5);
  sceneryGroup.add(waterPoolMesh);

  // Flush flat river ribbon winding across the valley floor
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12, -10.48, -15),
    new THREE.Vector3(-4, -10.55, -6),
    new THREE.Vector3(6, -10.55, 4),
    new THREE.Vector3(18, -10.48, 16),
    new THREE.Vector3(34, -10.45, 30),
  ]);
  const rSamples = 48;
  const rVerts = [];
  const rIdx = [];
  for (let i = 0; i <= rSamples; i++) {
    const t = i / rSamples;
    const pt = riverCurve.getPointAt(t);
    const tan = riverCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const l = pt.clone().addScaledVector(right, -1.6);
    const r = pt.clone().addScaledVector(right, 1.6);
    rVerts.push(l.x, l.y, l.z, r.x, r.y, r.z);
    if (i < rSamples) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      rIdx.push(a, b, c, b, d, c);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  riverGeo.setIndex(rIdx);
  riverGeo.computeVertexNormals();
  sceneryGroup.add(new THREE.Mesh(riverGeo, poolMat));

  // 8. Detailed Heritage Steam Train + 3 Passenger Coaches + Steam Puffs
  const trainCars = [
    { mesh: createSteamLocomotive(), offset: 0 },
    { mesh: createPassengerCoach(0x166534), offset: 0.025 },
    { mesh: createPassengerCoach(0x1e40af), offset: 0.049 },
    { mesh: createPassengerCoach(0x7c2d12), offset: 0.073 },
  ];
  for (const car of trainCars) sceneryGroup.add(car.mesh);

  const steamPuffs = [];
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 10; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), puffMat.clone());
    puff.userData = { age: i / 10 };
    sceneryGroup.add(puff);
    steamPuffs.push(puff);
  }

  // 9. Walking Deer, Soaring Birds & Ridge Windmills
  const deerAgents = [];
  const deerMat = new THREE.MeshStandardMaterial({ color: 0xb47b4e, roughness: 0.85 });
  for (const cfg of [
    { cx: 10, cz: 10, rx: 5, rz: 4, speed: 0.18, phase: 0 },
    { cx: 12, cz: 11.5, rx: 4.5, rz: 3.5, speed: 0.16, phase: 1.4 },
    { cx: -8, cz: 14, rx: 6, rz: 4.5, speed: 0.14, phase: 2.8 },
    { cx: 20, cz: -8, rx: 5, rz: 5, speed: 0.15, phase: 4.1 },
  ]) {
    const deer = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.9), deerMat);
    torso.position.y = 0.58;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.34), deerMat);
    head.position.set(0, 0.92, 0.46);
    deer.add(torso, head);
    sceneryGroup.add(deer);
    deerAgents.push({ mesh: deer, ...cfg });
  }

  const birdAgents = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  for (let b = 0; b < 6; b++) {
    const bird = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 3), birdMat);
    bird.rotation.x = Math.PI / 2;
    sceneryGroup.add(bird);
    birdAgents.push({
      mesh: bird,
      radius: 14 + b * 3.5,
      height: 8 + (b % 3) * 3.2,
      speed: 0.22 + b * 0.03,
      phase: b * 1.1,
    });
  }

  const windmillBlades = [];
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  for (const [wx, wz] of [[-26, -12], [26, -20]]) {
    const wy = terrainHeight(wx, wz);
    const wm = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 4.2, 8), towerMat);
    tower.position.y = 2.1;
    const rotor = new THREE.Group();
    rotor.position.set(0, 4.0, 0.35);
    for (let k = 0; k < 3; k++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.06), bladeMat);
      blade.position.y = 0.9;
      const holder = new THREE.Group();
      holder.rotation.z = (k * Math.PI * 2) / 3;
      holder.add(blade);
      rotor.add(holder);
    }
    wm.add(tower, rotor);
    wm.position.set(wx, wy - 0.1, wz);
    wm.lookAt(0, wy, 0);
    sceneryGroup.add(wm);
    windmillBlades.push(rotor);
  }

  // 10. Custom Blender Building (./models/House.glb) as Interactive House Portal
  const buildingGroup = new THREE.Group();
  const by = terrainHeight(buildingPos.x, buildingPos.z);

  const portalGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    transparent: true,
    opacity: 0.7,
  });
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.16, 10, 48), portalGlowMat);
  portalRing.rotation.x = Math.PI / 2;
  portalRing.position.y = 0.25;
  portalRing.userData.isHousePortal = true;
  buildingGroup.add(portalRing);

  const gltfLoader = new GLTFLoader();
  gltfLoader.load('./models/House.glb', (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    box.getCenter(center);

    // Center X/Z and seat the bottom of the Blender model flush on y = 0
    model.position.set(-center.x, -box.min.y, -center.z);
    model.traverse((obj) => {
      obj.userData.isHousePortal = true;
      if (obj.isMesh && obj.material) {
        obj.material.side = THREE.DoubleSide;
      }
    });
    buildingGroup.add(model);
  });

  buildingGroup.position.set(buildingPos.x, by - 1.2, buildingPos.z);
  buildingGroup.rotation.y = -Math.PI * 0.72; // facing diagonally toward the valley & waterfall
  sceneryGroup.add(buildingGroup);

  sceneryGroup.visible = !state.highContrast;
  scene.add(sceneryGroup);

  function updateScenery(tSec) {
    if (!sceneryGroup.visible) return;
    grassUniforms.uTime.value = tSec;
    waterfallMat.uniforms.uTime.value = tSec;

    const posAttr = waterfallParticles.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i) + 0.025;
      if (y > wfBottomY + 2.8) y = wfBottomY + Math.random() * 0.4;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
    waterPoolMesh.material.emissiveIntensity = 0.3 + Math.sin(tSec * 2) * 0.08;

    // Reoccurring point-to-point train: travels from west tunnel to east tunnel, then reoccurs
    const cycle = (tSec * 0.045) % 1.15;
    for (const car of trainCars) {
      const t = cycle - car.offset;
      if (t < 0 || t > 1) {
        car.mesh.visible = false;
        continue;
      }
      car.mesh.visible = true;
      const p = trainCurve.getPointAt(t);
      const ahead = trainCurve.getPointAt(Math.min(1, t + 0.005));
      car.mesh.position.copy(p);
      car.mesh.lookAt(ahead);
    }

    // Steam puffs rising from locomotive smokestack
    const loco = trainCars[0].mesh;
    const stackWorld = new THREE.Vector3(0, 1.75, 0.92).applyMatrix4(loco.matrixWorld);
    for (const puff of steamPuffs) {
      puff.userData.age = (puff.userData.age + 0.009) % 1;
      const a = puff.userData.age;
      puff.position.set(
        stackWorld.x + Math.sin(tSec * 2 + a * 6) * 0.2,
        stackWorld.y + a * 2.8,
        stackWorld.z + Math.cos(tSec * 2 + a * 6) * 0.2
      );
      puff.scale.setScalar(0.6 + a * 2.2);
      puff.material.opacity = (1 - a) * 0.5;
    }

    for (const d of deerAgents) {
      const a = tSec * d.speed + d.phase;
      const x = d.cx + Math.cos(a) * d.rx;
      const z = d.cz + Math.sin(a) * d.rz;
      const nx = d.cx + Math.cos(a + 0.05) * d.rx;
      const nz = d.cz + Math.sin(a + 0.05) * d.rz;
      d.mesh.position.set(x, terrainHeight(x, z), z);
      d.mesh.lookAt(nx, terrainHeight(nx, nz), nz);
    }

    for (const b of birdAgents) {
      const a = tSec * b.speed + b.phase;
      const x = Math.cos(a) * b.radius;
      const z = Math.sin(a) * b.radius;
      b.mesh.position.set(x, b.height + Math.sin(tSec * 1.5 + b.phase) * 0.6, z);
      b.mesh.lookAt(Math.cos(a + 0.05) * b.radius, b.height, Math.sin(a + 0.05) * b.radius);
    }

    for (const rotor of windmillBlades) {
      rotor.rotation.z = tSec * 1.4;
    }

    // Subtle sky glitters & gentle star twinkle
    const gAttr = skyGlitters.geometry.attributes.position;
    for (let i = 0; i < glitterSeeds.length; i++) {
      const s = glitterSeeds[i];
      gAttr.setX(i, s.x + Math.sin(tSec * s.speed + s.phase) * 1.2);
      gAttr.setY(i, s.y + Math.cos(tSec * s.speed * 0.8 + s.phase) * 0.6);
    }
    gAttr.needsUpdate = true;
    glitterMat.opacity = 0.35 + Math.sin(tSec * 1.6) * 0.2;
    if (starField.visible) {
      starField.material.opacity = 0.7 + Math.sin(tSec * 1.3) * 0.18;
    }

    // Shooting stars streaking across the upper sky
    for (const m of shootingStars) {
      const localT = (tSec + m.offset) % m.period;
      if (localT < 1.15) {
        m.mesh.visible = true;
        m.mesh.position.copy(m.start).addScaledVector(m.vel, localT);
        m.mesh.material.opacity = Math.sin((localT / 1.15) * Math.PI) * 0.9;
      } else {
        m.mesh.visible = false;
      }
    }

    // Distant starships gliding slowly across the high sky
    for (const sh of starships) {
      const span = 150;
      const x = (((tSec * sh.speed + sh.offset) % span) - span / 2) * sh.dir;
      sh.mesh.position.set(x, sh.y + Math.sin(tSec * 0.5) * 0.6, sh.z);
      sh.mesh.lookAt(x + sh.dir * 5, sh.y, sh.z);
      sh.glow.scale.setScalar(0.85 + Math.sin(tSec * 6) * 0.25);
    }

    // Subtle blue portal ring pulse around the custom Blender landmark
    portalGlowMat.emissiveIntensity = 0.55 + Math.sin(tSec * 2.2) * 0.35;
  }

  return { sceneryGroup, buildingGroup, skyMat, sunMesh, haloMesh, moonMesh, starField, updateScenery };
}

export function buildHouseInterior({ scene }) {
  const houseGroup = new THREE.Group();
  houseGroup.visible = false;

  // Warm interior studio lighting so all Blender PBR materials & textures shine
  const warmLight = new THREE.PointLight(0xffdfb3, 3.2, 48);
  warmLight.position.set(-14.0, -0.5, 4.0);
  const fillLight = new THREE.PointLight(0xfff5e4, 2.2, 52);
  fillLight.position.set(12.0, 4.0, -8.0);
  houseGroup.add(warmLight, fillLight);

  let houseLoaded = false;
  let houseLoading = false;

  function loadHouseInterior() {
    if (houseLoaded || houseLoading) return;
    houseLoading = true;
    new GLTFLoader().load(
      './models/AntiHome.glb',
      (gltf) => {
        const interior = gltf.scene;
        interior.traverse((obj) => {
          if (obj.name === 'ExitPortalDoor' || obj.parent?.name === 'ExitPortalDoor') {
            obj.userData.isExitDoor = true;
          }
          if (obj.isMesh && obj.material) {
            obj.material.side = THREE.DoubleSide;
          }
        });
        houseGroup.add(interior);
        houseLoaded = true;
        houseLoading = false;
      },
      undefined,
      (err) => {
        houseLoading = false;
        console.error('Failed to load AntiHome.glb:', err);
      }
    );
  }

  scene.add(houseGroup);

  function updateHouse(tSec) {
    if (!houseGroup.visible) return;
    warmLight.intensity = 3.0 + Math.sin(tSec * 1.5) * 0.2;
  }

  return { houseGroup, updateHouse, loadHouseInterior };
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CLUSTERS, INITIAL_NODES, INITIAL_EDGES, RELATIONSHIP_TYPES } from './data.js';
import { buildScenery, buildHouseInterior } from './scenery.js';

// --- State ---
const state = {
  nodes: structuredClone(INITIAL_NODES),
  edges: structuredClone(INITIAL_EDGES),
  selectedId: 'me-center',
  hoveredId: null,
  hoveredHouse: false,
  domain: 'valley', // 'valley' | 'house'
  activeCluster: 'all',
  activeRel: 'all',
  searchQuery: '',
  viewMode: '3d', // '3d' | '2d'
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  highContrast: false,
  neighborIndex: 0,
};

// --- DOM Elements ---
const els = {
  announcer: document.getElementById('sr-announcer'),
  searchInput: document.getElementById('search-input'),
  btnView3d: document.getElementById('btn-view-3d'),
  btnView2d: document.getElementById('btn-view-2d'),
  btnReducedMotion: document.getElementById('btn-reduced-motion'),
  btnHighContrast: document.getElementById('btn-high-contrast'),
  btnAddNode: document.getElementById('btn-add-node'),
  btnShortcuts: document.getElementById('btn-shortcuts'),
  nodeCount: document.getElementById('node-count'),
  outlineTree: document.getElementById('outline-tree'),
  scene3dContainer: document.getElementById('scene-3d-container'),
  scene2dContainer: document.getElementById('scene-2d-container'),
  canvas: document.getElementById('mindmap-canvas'),
  labelLayer: document.getElementById('label-layer'),
  svg2dEdges: document.getElementById('svg-2d-edges'),
  nodes2dGrid: document.getElementById('nodes-2d-grid'),
  inspectorStatus: document.getElementById('inspector-status'),
  inspectorContent: document.getElementById('inspector-content'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnResetCam: document.getElementById('btn-reset-cam'),
  btnSkySync: document.getElementById('btn-sky-sync'),
  btnExitHouse: document.getElementById('btn-exit-house'),
  shortcutsDialog: document.getElementById('shortcuts-dialog'),
  addNodeDialog: document.getElementById('add-node-dialog'),
  addNodeForm: document.getElementById('add-node-form'),
  editNodeDialog: document.getElementById('edit-node-dialog'),
  editNodeForm: document.getElementById('edit-node-form'),
  newConnectSelect: document.getElementById('new-connect'),
};

// --- Helpers ---
function announce(text) {
  els.announcer.textContent = '';
  requestAnimationFrame(() => {
    els.announcer.textContent = text;
  });
}

function getFilteredNodes() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.nodes.filter((n) => {
    const matchesCluster = state.activeCluster === 'all' || n.cluster === state.activeCluster;
    if (!matchesCluster) return false;
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.description.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

function getConnections(nodeId) {
  const results = [];
  for (const edge of state.edges) {
    if (state.activeRel !== 'all' && edge.type !== state.activeRel) continue;
    if (edge.source === nodeId) {
      const target = state.nodes.find((n) => n.id === edge.target);
      if (target) results.push({ node: target, type: edge.type, direction: 'outgoing' });
    } else if (edge.target === nodeId) {
      const source = state.nodes.find((n) => n.id === edge.source);
      if (source) results.push({ node: source, type: edge.type, direction: 'incoming' });
    }
  }
  return results;
}

function shapeDotClass(clusterId) {
  if (clusterId === 'self') return 'self-dot';
  const shape = CLUSTERS[clusterId]?.shape;
  if (shape === 'sphere') return 'circle';
  if (shape === 'octahedron') return 'diamond';
  if (shape === 'box') return 'square';
  return 'triangle';
}

// --- Three.js Scene ---
let scene, camera, renderer, controls, raycaster, pointer;
const nodeMeshes = new Map();
const nodeLabels = new Map();
const edgeLines = [];
const edgePulses = [];
const edgeLabels = [];
const cameraTargetGoal = new THREE.Vector3(0, 0, 0);
const cameraPosGoal = new THREE.Vector3(0, 4, 21);
let isAnimatingCamera = false;
let sceneryGroup = null;
let buildingGroup = null;
let houseGroup = null;
let housePortalLabel = null;
let updateScenery = null;
let updateHouse = null;
let loadHouseInterior = null;
let skyMat = null;
let sunMesh = null;
let haloMesh = null;
let moonMesh = null;
let starField = null;
let hemiLight = null;
let sunLight = null;
let skyPreviewOverride = null; // null = live BC time, or 'sunrise' | 'day' | 'sunset' | 'night'

function initThreeScene() {
  scene = new THREE.Scene();

  const rect = els.scene3dContainer.getBoundingClientRect();
  camera = new THREE.PerspectiveCamera(48, Math.max(rect.width, 1) / Math.max(rect.height, 1), 0.1, 200);
  camera.position.copy(cameraPosGoal);

  renderer = new THREE.WebGLRenderer({ canvas: els.canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(rect.width, rect.height);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !state.reducedMotion;
  controls.dampingFactor = 0.07;
  controls.minDistance = 6;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.56; // keep camera above the valley floor

  // Atmospheric fog & lighting (driven by British Columbia time)
  scene.fog = new THREE.FogExp2(0x11182c, 0.0095);
  hemiLight = new THREE.HemisphereLight(0xffb38a, 0x1d4d3a, 0.95);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xffa96b, 1.35);
  sunLight.position.set(18, 12, -45);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.45);
  rimLight.position.set(-16, 10, 18);
  scene.add(rimLight);

  const built = buildScenery({ scene, state });
  sceneryGroup = built.sceneryGroup;
  buildingGroup = built.buildingGroup;
  skyMat = built.skyMat;
  sunMesh = built.sunMesh;
  haloMesh = built.haloMesh;
  moonMesh = built.moonMesh;
  starField = built.starField;
  updateScenery = built.updateScenery;

  const builtHouse = buildHouseInterior({ scene });
  houseGroup = builtHouse.houseGroup;
  updateHouse = builtHouse.updateHouse;
  loadHouseInterior = builtHouse.loadHouseInterior;

  housePortalLabel = document.createElement('div');
  housePortalLabel.className = 'node-label-3d selected';
  housePortalLabel.textContent = 'Enter Idea Workshop (Click House)';
  housePortalLabel.style.display = 'none';
  els.scene3dContainer.appendChild(housePortalLabel);

  updateBCSky();
  setInterval(updateBCSky, 60000);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  build3DGraph();
  bindCanvasEvents();
  window.addEventListener('resize', handleResize);
  requestAnimationFrame(animate);
}

function getBCTimeInfo() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Vancouver',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour') % 24;
  const minute = get('minute');
  const decimalHour = hour + minute / 60;

  // Approximate day of year & solar elevation at Vancouver, BC (49.28° N)
  const startOfYear = Date.UTC(year, 0, 0);
  const currentUtc = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((currentUtc - startOfYear) / 86400000);

  const latRad = (49.28 * Math.PI) / 180;
  const declRad = ((23.44 * Math.PI) / 180) * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  const hourAngleRad = ((decimalHour - 12) * 15 * Math.PI) / 180;
  const sinElev =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
  const elevDeg = (Math.asin(THREE.MathUtils.clamp(sinElev, -1, 1)) * 180) / Math.PI;

  const formattedTime = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Vancouver',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  let phase = 'night';
  if (elevDeg > 10) phase = 'day';
  else if (elevDeg > -6) phase = decimalHour < 12 ? 'sunrise' : 'sunset';

  return { decimalHour, elevDeg, phase, formattedTime };
}

function updateBCSky() {
  if (!skyMat || !sunMesh || !moonMesh || !starField) return;
  const bc = getBCTimeInfo();
  const phase = skyPreviewOverride || bc.phase;

  // Determine sun arc position
  let elevNorm = THREE.MathUtils.clamp(bc.elevDeg / 50, -0.2, 1);
  let sunX = (bc.decimalHour - 12) * -6.5;
  if (skyPreviewOverride === 'sunrise') {
    elevNorm = 0.14;
    sunX = 32;
  } else if (skyPreviewOverride === 'day') {
    elevNorm = 0.78;
    sunX = -8;
  } else if (skyPreviewOverride === 'sunset') {
    elevNorm = 0.14;
    sunX = -28;
  } else if (skyPreviewOverride === 'night') {
    elevNorm = -0.2;
  }

  const palettes = {
    day: {
      top: 0x1d4ed8,
      mid: 0x38bdf8,
      horizon: 0xbae6fd,
      bottom: 0x1f4d36,
      fog: 0x6ba7cc,
      sunColor: 0xfff3b0,
      haloColor: 0xfde047,
      hemiSky: 0xdbeafe,
      hemiGround: 0x22543d,
      hemiInt: 1.15,
      sunInt: 1.65,
      sunLightCol: 0xfff7ed,
    },
    sunrise: {
      top: 0x1e2959,
      mid: 0x8b4367,
      horizon: 0xfda47e,
      bottom: 0x1f3b2c,
      fog: 0x4b3048,
      sunColor: 0xffd580,
      haloColor: 0xfb923c,
      hemiSky: 0xffcdb2,
      hemiGround: 0x1d4d3a,
      hemiInt: 0.95,
      sunInt: 1.3,
      sunLightCol: 0xffb37a,
    },
    sunset: {
      top: 0x161336,
      mid: 0x6d2e56,
      horizon: 0xf9845b,
      bottom: 0x1f3b2c,
      fog: 0x3a243b,
      sunColor: 0xffd180,
      haloColor: 0xff7e5f,
      hemiSky: 0xffb38a,
      hemiGround: 0x1d4d3a,
      hemiInt: 0.95,
      sunInt: 1.35,
      sunLightCol: 0xffa96b,
    },
    night: {
      top: 0x050814,
      mid: 0x0f172a,
      horizon: 0x1e293b,
      bottom: 0x0b1f17,
      fog: 0x0b1120,
      sunColor: 0xffd180,
      haloColor: 0xff7e5f,
      hemiSky: 0x64748b,
      hemiGround: 0x0f2920,
      hemiInt: 0.55,
      sunInt: 0.5,
      sunLightCol: 0x93c5fd,
    },
  };

  const pal = palettes[phase];
  skyMat.uniforms.topColor.value.setHex(pal.top);
  skyMat.uniforms.midColor.value.setHex(pal.mid);
  skyMat.uniforms.horizonColor.value.setHex(pal.horizon);
  skyMat.uniforms.bottomColor.value.setHex(pal.bottom);
  scene.fog.color.setHex(pal.fog);

  hemiLight.color.setHex(pal.hemiSky);
  hemiLight.groundColor.setHex(pal.hemiGround);
  hemiLight.intensity = pal.hemiInt;
  sunLight.color.setHex(pal.sunLightCol);
  sunLight.intensity = pal.sunInt;

  const isNight = phase === 'night';
  sunMesh.visible = !isNight;
  haloMesh.visible = !isNight;
  moonMesh.visible = isNight;
  starField.visible = isNight;

  if (!isNight) {
    const sunY = 4 + elevNorm * 46;
    sunMesh.position.set(sunX, sunY, -85);
    sunMesh.material.color.setHex(pal.sunColor);
    sunMesh.lookAt(0, 0, 0);

    haloMesh.position.set(sunX, sunY, -86);
    haloMesh.material.color.setHex(pal.haloColor);
    haloMesh.lookAt(0, 0, 0);

    sunLight.position.set(sunX * 0.6, Math.max(sunY * 0.5, 8), -45);
  } else {
    moonMesh.position.set(-20, 34, -85);
    moonMesh.lookAt(0, 0, 0);
    sunLight.position.set(-18, 28, -45);
  }

  if (els.btnSkySync) {
    const labelPhase = phase.charAt(0).toUpperCase() + phase.slice(1);
    els.btnSkySync.textContent = skyPreviewOverride
      ? `Preview: ${labelPhase}`
      : `BC ${bc.formattedTime} · ${labelPhase}`;
  }
}

function createGeometryForCluster(clusterId) {
  const shape = CLUSTERS[clusterId]?.shape || 'sphere';
  switch (shape) {
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.75, 0);
    case 'box':
      return new THREE.BoxGeometry(1.1, 1.1, 1.1);
    case 'tetrahedron':
      return new THREE.TetrahedronGeometry(0.85, 0);
    default:
      return new THREE.SphereGeometry(0.68, 28, 20);
  }
}

function createCenterCharacter(nodeId) {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
  const giOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58 });
  const giBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.6 });
  const bootRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    metalness: 0.6,
    roughness: 0.3,
  });
  const coreGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Bounded Square Stage (~3x bigger: 12.6 x 12.6 — character stays strictly inside this square)
  const stageSize = 12.6;
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(stageSize, 0.16, stageSize),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 })
  );
  pad.position.y = -1.2;

  const rimThickness = 0.08;
  const half = stageSize / 2;
  for (const side of [-1, 1]) {
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(stageSize + rimThickness, 0.08, rimThickness), coreGlowMat);
    barZ.position.set(0, -1.11, side * half);
    const barX = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.08, stageSize + rimThickness), coreGlowMat);
    barX.position.set(side * half, -1.11, 0);
    root.add(barZ, barX);
  }

  const innerSquare = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-5.3, -1.105, -5.3),
      new THREE.Vector3(5.3, -1.105, -5.3),
      new THREE.Vector3(5.3, -1.105, 5.3),
      new THREE.Vector3(-5.3, -1.105, 5.3),
    ]),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
  );
  root.add(pad, innerSquare);

  // Orbiting Thought-Aura Ring above/around the center
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.024, 8, 56),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
  );
  auraRing.rotation.x = Math.PI * 0.44;
  auraRing.rotation.y = 0.2;
  root.add(auraRing);

  // Articulated Walking Character Group
  const walker = new THREE.Group();
  root.add(walker);

  // Baggy Orange Gi Legs & Navy/Red Martial-Arts Boots
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, -0.32, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, -0.32, 0);

  for (const pivot of [leftLegPivot, rightLegPivot]) {
    const baggyPant = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.46, 12), giOrangeMat);
    baggyPant.position.y = -0.22;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.3, 12), navyMat);
    bootShaft.position.y = -0.56;
    const bootStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.23), bootRedMat);
    bootStripe.position.set(0, -0.56, 0);
    const bootTie = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 6, 16), goldMat);
    bootTie.rotation.x = Math.PI / 2;
    bootTie.position.y = -0.45;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 6, 10), navyMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.72, 0.06);
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.36), bootRedMat);
    bootSole.position.set(0, -0.78, 0.06);
    pivot.add(baggyPant, bootShaft, bootStripe, bootTie, bootFoot, bootSole);
  }
  walker.add(leftLegPivot, rightLegPivot);

  // Torso (Orange Gi Tunic + Navy Undershirt + Blue Sash Belt + Chest Emblem)
  const bodyGroup = new THREE.Group();
  walker.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.66, 16), giOrangeMat);
  torso.position.y = 0.06;
  const undershirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 12), navyMat);
  undershirt.position.set(0, 0.28, 0.12);
  const sashBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.14, 16), giBlueMat);
  sashBelt.position.y = -0.2;
  const giSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.18, 14), giOrangeMat);
  giSkirt.position.y = -0.34;

  // Round Chest Emblem
  const emblemRing = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16), eyeWhiteMat);
  emblemRing.rotation.x = Math.PI / 2;
  emblemRing.position.set(0.13, 0.17, 0.26);
  const emblemCore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.026, 12), eyeMat);
  emblemCore.rotation.x = Math.PI / 2;
  emblemCore.position.set(0.13, 0.17, 0.265);
  bodyGroup.add(torso, undershirt, sashBelt, giSkirt, emblemRing, emblemCore);

  // Muscular Exposed Arms + Navy Cap Sleeves + Blue Wristbands
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.36, 0.29, 0);
  const leftSleeve = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), navyMat);
  const leftBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.44, 6, 12), skinMat);
  leftBicep.position.y = -0.26;
  const leftBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.11, 12), giBlueMat);
  leftBand.position.y = -0.46;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), skinMat);
  leftHand.position.y = -0.58;
  leftArmPivot.add(leftSleeve, leftBicep, leftBand, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.36, 0.29, 0);
  const rightSleeve = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), navyMat);
  const rightBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.44, 6, 12), skinMat);
  rightBicep.position.y = -0.26;
  const rightBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.11, 12), giBlueMat);
  rightBand.position.y = -0.46;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), skinMat);
  rightHand.position.y = -0.58;
  rightArmPivot.add(rightSleeve, rightBicep, rightBand, rightHand);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Head Group (Spiky Jet-Black Hair, Expressive Eyes, Bold Brows, Smile)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.14, 10), skinMat);
  neck.position.y = -0.22;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), skinMat);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.03, -0.02);
  hairCap.rotation.x = -0.2;
  headGroup.add(neck, head, hairCap);

  // Iconic Dynamic Spiky Hair Clusters
  const spikes = [
    [0.0, 0.34, -0.04, 0.12, 0.38, 0.0, -0.15, 0.0],
    [-0.22, 0.25, -0.04, 0.11, 0.36, 0.0, -0.1, 0.95],
    [-0.27, 0.11, -0.05, 0.1, 0.34, 0.0, -0.15, 1.35],
    [-0.2, -0.02, -0.08, 0.09, 0.3, 0.0, -0.25, 1.7],
    [0.22, 0.24, -0.04, 0.11, 0.36, 0.0, -0.1, -0.95],
    [0.27, 0.1, -0.05, 0.1, 0.34, 0.0, -0.15, -1.35],
    [0.18, 0.3, 0.04, 0.09, 0.28, 0.0, 0.2, -0.55],
    [-0.12, 0.18, 0.18, 0.06, 0.2, 0.0, 2.3, 0.3],
    [0.12, 0.18, 0.18, 0.06, 0.2, 0.0, 2.3, -0.3],
  ];
  for (const [sx, sy, sz, sr, sh, rxOff, rx, rz] of spikes) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 5), hairMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx + rxOff, 0, rz);
    headGroup.add(spike);
  }

  // Expressive Eyes, Bold Brows & Smile
  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eyeSclera = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.02), eyeWhiteMat);
    eyeSclera.position.set(side * 0.088, 0.02, 0.22);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    pupil.position.set(side * 0.088, 0.02, 0.232);
    eyes.push(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.02), hairMat);
    brow.position.set(side * 0.088, 0.08, 0.23);
    brow.rotation.z = side * -0.14;
    brows.push(brow);

    headGroup.add(eyeSclera, pupil, brow);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.011, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7c2d12 })
  );
  smile.position.set(0, -0.07, 0.225);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  root.userData.rig = {
    auraRing,
    walker,
    bodyGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headGroup,
    eyes,
    brows,
    smile,
    pos: new THREE.Vector2(0, 0),
    target: new THREE.Vector2(0.8, 0.5),
    heading: 0,
    mode: 'walk', // 'walk' | 'wave' | 'ponder' | 'spark' | 'look'
    modeTimer: 3.5,
    lastTime: 0,
  };

  root.traverse((obj) => {
    obj.userData.nodeId = nodeId;
  });
  return root;
}

function build3DGraph() {
  // Clear existing meshes, edges, pulses, and labels
  for (const mesh of nodeMeshes.values()) scene.remove(mesh);
  nodeMeshes.clear();
  for (const line of edgeLines) scene.remove(line);
  edgeLines.length = 0;
  for (const pulse of edgePulses) scene.remove(pulse.mesh);
  edgePulses.length = 0;
  edgeLabels.length = 0;
  els.labelLayer.innerHTML = '';
  nodeLabels.clear();

  // Create nodes
  for (const node of state.nodes) {
    const cluster = CLUSTERS[node.cluster];
    const colorHex = state.highContrast ? cluster.highContrastColor : cluster.color;
    const isCenter = node.id === 'me-center';

    let mesh;
    if (isCenter) {
      mesh = createCenterCharacter(node.id);
      mesh.position.set(...node.position);
      mesh.userData = { ...mesh.userData, nodeId: node.id, isCenter: true };
    } else {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.3,
        metalness: 0.15,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 1,
      });
      mesh = new THREE.Mesh(createGeometryForCluster(node.cluster), mat);
      mesh.position.set(...node.position);
      mesh.userData = { nodeId: node.id, isCenter: false };
    }

    scene.add(mesh);
    nodeMeshes.set(node.id, mesh);

    // Projected HTML label
    const labelEl = document.createElement('div');
    labelEl.className = 'node-label-3d';
    labelEl.textContent = node.title;
    els.labelLayer.appendChild(labelEl);
    nodeLabels.set(node.id, labelEl);
  }

  // Create lively, glare-free animated beams of light with rich pure-color emission
  const beadGeo = new THREE.SphereGeometry(0.21, 12, 12);
  state.edges.forEach((edge, idx) => {
    const sourceNode = state.nodes.find((n) => n.id === edge.source);
    const targetNode = state.nodes.find((n) => n.id === edge.target);
    if (!sourceNode || !targetNode) return;

    const rel = RELATIONSHIP_TYPES[edge.type] || RELATIONSHIP_TYPES.grounds;
    const start = new THREE.Vector3(...sourceNode.position);
    const end = new THREE.Vector3(...targetNode.position);
    const mid = start.clone().add(end).multiplyScalar(0.5);

    const dir = end.clone().sub(start);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    const archSign = idx % 2 === 0 ? 1 : -1;
    const curveControl = mid
      .clone()
      .add(new THREE.Vector3(0, 1.15 + dir.length() * 0.08, 0))
      .addScaledVector(perp, archSign * 0.65);

    const curve = new THREE.QuadraticBezierCurve3(start, curveControl, end);
    const relColor = new THREE.Color(rel.color);

    // 1. Lively animated emission core light beam (pure color emission, zero white glare)
    const coreTubeGeo = new THREE.TubeGeometry(curve, 44, 0.14, 10, false);
    const coreTubeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uOffset: { value: idx * 0.7 },
        uColor: { value: relColor },
        uOpacity: { value: 0.92 },
        uEmission: { value: 1.35 },
        uDash: { value: rel.dash ? 1.0 : 0.0 },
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
        uniform float uOffset;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uEmission;
        uniform float uDash;
        varying vec2 vUv;

        void main() {
          float wave = 0.75 + 0.55 * pow(0.5 + 0.5 * sin(vUv.x * 14.0 - uTime * 3.8 + uOffset), 2.0);
          float dashMask = uDash > 0.5 ? step(0.28, fract(vUv.x * 11.0 - uTime * 0.75)) : 1.0;
          vec3 col = uColor * (uEmission * wave);
          float alpha = uOpacity * (0.35 + 0.65 * dashMask);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const coreTube = new THREE.Mesh(coreTubeGeo, coreTubeMat);

    // 2. Smooth, glare-free outer light sheath (NormalBlending)
    const haloTubeGeo = new THREE.TubeGeometry(curve, 36, 0.32, 10, false);
    const haloTubeMat = new THREE.MeshBasicMaterial({
      color: relColor,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const haloTube = new THREE.Mesh(haloTubeGeo, haloTubeMat);

    const conduitGroup = new THREE.Group();
    conduitGroup.add(coreTube, haloTube);
    const edgeLabelEl = document.createElement('div');
    edgeLabelEl.className = 'edge-label-3d';
    edgeLabelEl.style.borderColor = rel.color;
    edgeLabelEl.style.color = rel.color;
    edgeLabelEl.textContent = rel.label;
    els.labelLayer.appendChild(edgeLabelEl);
    const edgeLabelItem = {
      el: edgeLabelEl,
      mid: curve.getPoint(0.5),
      source: edge.source,
      target: edge.target,
      type: edge.type,
    };
    edgeLabels.push(edgeLabelItem);

    conduitGroup.userData = {
      source: edge.source,
      target: edge.target,
      type: edge.type,
      coreMat: coreTubeMat,
      haloMat: haloTubeMat,
      coreTube,
      haloTube,
      curve,
      archSign,
      isCenterLink: edge.source === 'me-center' || edge.target === 'me-center',
      edgeLabelItem,
    };
    scene.add(conduitGroup);
    edgeLines.push(conduitGroup);

    // 3. Smooth colored energy beads gliding along the beam (pure emission, no glare)
    for (let p = 0; p < 2; p++) {
      const beadMat = new THREE.MeshStandardMaterial({
        color: relColor,
        emissive: relColor,
        emissiveIntensity: 1.5,
        roughness: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const beadMesh = new THREE.Mesh(beadGeo, beadMat);
      scene.add(beadMesh);
      edgePulses.push({
        mesh: beadMesh,
        curve,
        offset: p * 0.5 + (idx % 5) * 0.08,
        speed: rel.id === 'tensions' ? 0.34 : 0.24,
        source: edge.source,
        target: edge.target,
        type: edge.type,
      });
    }

    // (edgeLabelItem already added above)
  });

  update3DVisualStates();
}

function update3DVisualStates() {
  const visibleIds = new Set(getFilteredNodes().map((n) => n.id));
  const connectedIds = new Set(getConnections(state.selectedId).map((c) => c.node.id));

  for (const [id, mesh] of nodeMeshes.entries()) {
    const isVisible = visibleIds.has(id);
    const isSelected = id === state.selectedId;
    const isNeighbor = connectedIds.has(id);

    mesh.visible = isVisible;
    const label = nodeLabels.get(id);
    if (label) {
      label.style.display = isVisible && id === state.hoveredId ? 'block' : 'none';
      label.classList.toggle('selected', isSelected);
      label.classList.toggle('dimmed', false);
    }

    if (mesh.userData.isCenter) {
      mesh.scale.setScalar(isSelected ? 1.12 : 1.0);
      if (mesh.userData.auraRing) {
        mesh.userData.auraRing.material.opacity = isSelected ? 0.65 : 0.28;
      }
    } else if (isSelected) {
      mesh.scale.setScalar(1.38);
      mesh.material.emissiveIntensity = 0.55;
      mesh.material.opacity = 1;
    } else if (isNeighbor) {
      mesh.scale.setScalar(1.1);
      mesh.material.emissiveIntensity = 0.28;
      mesh.material.opacity = 1;
    } else {
      mesh.scale.setScalar(0.92);
      mesh.material.emissiveIntensity = 0.05;
      mesh.material.opacity = 0.32;
    }
  }

  for (const conduit of edgeLines) {
    const { source, target, type, coreMat, haloMat } = conduit.userData;
    const bothVisible = visibleIds.has(source) && visibleIds.has(target);
    const matchesRel = state.activeRel === 'all' || type === state.activeRel;
    conduit.visible = bothVisible && matchesRel;
    const touchesSelected = source === state.selectedId || target === state.selectedId;
    coreMat.uniforms.uOpacity.value = touchesSelected ? 0.94 : 0.65;
    coreMat.uniforms.uEmission.value = touchesSelected ? 1.55 : 1.15;
    haloMat.opacity = touchesSelected ? 0.26 : 0.12;
  }

  for (const pulse of edgePulses) {
    const bothVisible = visibleIds.has(pulse.source) && visibleIds.has(pulse.target);
    const matchesRel = state.activeRel === 'all' || pulse.type === state.activeRel;
    const touchesSelected = pulse.source === state.selectedId || pulse.target === state.selectedId;
    pulse.mesh.visible = bothVisible && matchesRel;
    pulse.mesh.scale.setScalar(touchesSelected ? 1.18 : 0.85);
    pulse.mesh.material.opacity = touchesSelected ? 0.95 : 0.65;
  }

  for (const item of edgeLabels) {
    const bothVisible = visibleIds.has(item.source) && visibleIds.has(item.target);
    const matchesRel = state.activeRel === 'all' || item.type === state.activeRel;
    const touchesSelected = item.source === state.selectedId || item.target === state.selectedId;
    item.visible = bothVisible && matchesRel && touchesSelected;
    item.el.style.display = item.visible ? 'block' : 'none';
  }
}

function focusCameraOnNode(nodeId) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node) return;
  const target = new THREE.Vector3(...node.position);
  const offset = new THREE.Vector3(0, 2.2, 10.5);
  const nextPos = target.clone().add(offset);

  if (state.reducedMotion) {
    controls.target.copy(target);
    camera.position.copy(nextPos);
    controls.update();
  } else {
    cameraTargetGoal.copy(target);
    cameraPosGoal.copy(nextPos);
    isAnimatingCamera = true;
  }
}

function resetCamera() {
  const origin = new THREE.Vector3(0, 0, 0);
  const home = new THREE.Vector3(0, 4, 21);
  if (state.reducedMotion) {
    controls.target.copy(origin);
    camera.position.copy(home);
    controls.update();
  } else {
    cameraTargetGoal.copy(origin);
    cameraPosGoal.copy(home);
    isAnimatingCamera = true;
  }
  announce('Camera reset to overview.');
}

function zoomCamera(factor) {
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(factor);
  const len = dir.length();
  if (len >= controls.minDistance && len <= controls.maxDistance) {
    camera.position.copy(controls.target.clone().add(dir));
    controls.update();
  }
}

function updateProjectedLabels() {
  if (state.viewMode !== '3d') return;
  const width = els.scene3dContainer.clientWidth;
  const height = els.scene3dContainer.clientHeight;
  const tempV = new THREE.Vector3();

  for (const [id, mesh] of nodeMeshes.entries()) {
    const label = nodeLabels.get(id);
    if (!label || !mesh.visible || id !== state.hoveredId) {
      if (label) label.style.display = 'none';
      continue;
    }

    tempV.copy(mesh.position).project(camera);
    const inFront = tempV.z < 1;
    if (!inFront) {
      label.style.display = 'none';
      continue;
    }
    label.style.display = 'block';
    const x = (tempV.x * 0.5 + 0.5) * width;
    const y = (-tempV.y * 0.5 + 0.5) * height;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
  }

  for (const item of edgeLabels) {
    if (!item.visible) continue;
    tempV.copy(item.mid).project(camera);
    if (tempV.z >= 1) {
      item.el.style.display = 'none';
      continue;
    }
    item.el.style.display = 'block';
    const x = (tempV.x * 0.5 + 0.5) * width;
    const y = (-tempV.y * 0.5 + 0.5) * height;
    item.el.style.left = `${x}px`;
    item.el.style.top = `${y}px`;
  }
}

function updateCharacterBehavior(rig, tSec) {
  const dt = rig.lastTime ? Math.min(0.05, tSec - rig.lastTime) : 0.016;
  rig.lastTime = tSec;

  rig.auraRing.rotation.z = tSec * 0.35;

  // Natural blinking every ~3.8 seconds
  const blinkCycle = tSec % 3.8;
  const eyeScaleY = blinkCycle > 3.65 ? 0.12 : 1.0;
  for (const eye of rig.eyes) eye.scale.y = eyeScaleY;

  rig.modeTimer -= dt;
  if (rig.modeTimer <= 0) {
    if (rig.mode === 'walk') {
      const expressions = ['wave', 'ponder', 'spark', 'look'];
      rig.mode = expressions[Math.floor(Math.random() * expressions.length)];
      rig.modeTimer = 2.4 + Math.random() * 1.8;
    } else {
      // Pick a new random destination strictly inside the square stage ([-5.3, 5.3])
      rig.target.set((Math.random() * 2 - 1) * 5.2, (Math.random() * 2 - 1) * 5.2);
      rig.mode = 'walk';
      rig.modeTimer = 4.8;
    }
  }

  // Smoothly reset joints toward neutral before applying current personality pose
  const lerp = THREE.MathUtils.lerp;
  if (rig.mode === 'walk') {
    const dx = rig.target.x - rig.pos.x;
    const dz = rig.target.y - rig.pos.y;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.1) {
      rig.modeTimer = 0; // arrived — switch to an expression
    } else {
      const speed = 1.15;
      rig.pos.x += (dx / dist) * speed * dt;
      rig.pos.y += (dz / dist) * speed * dt;
      // Hard clamp inside the square stage
      rig.pos.x = THREE.MathUtils.clamp(rig.pos.x, -5.3, 5.3);
      rig.pos.y = THREE.MathUtils.clamp(rig.pos.y, -5.3, 5.3);

      const targetHeading = Math.atan2(dx, dz);
      let diff = targetHeading - rig.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rig.heading += diff * Math.min(1, dt * 6);

      const stride = Math.sin(tSec * 7.5) * 0.55;
      rig.leftLegPivot.rotation.x = stride;
      rig.rightLegPivot.rotation.x = -stride;
      rig.leftArmPivot.rotation.x = -stride * 0.7;
      rig.rightArmPivot.rotation.x = stride * 0.7;
      rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, -0.08, dt * 6);
      rig.leftArmPivot.rotation.z = lerp(rig.leftArmPivot.rotation.z, 0.08, dt * 6);
      rig.bodyGroup.position.y = Math.abs(Math.sin(tSec * 7.5)) * 0.05;
      rig.headGroup.rotation.set(0, 0, 0);
      rig.smile.scale.setScalar(1.0);
    }
  } else {
    // Relax legs while standing
    rig.leftLegPivot.rotation.x = lerp(rig.leftLegPivot.rotation.x, 0, dt * 8);
    rig.rightLegPivot.rotation.x = lerp(rig.rightLegPivot.rotation.x, 0, dt * 8);
    rig.bodyGroup.position.y = Math.sin(tSec * 2.2) * 0.025;

    if (rig.mode === 'wave') {
      // Turn slightly toward viewer, wave cheerfully, raise eyebrows & smile
      rig.heading = lerp(rig.heading, 0, dt * 4);
      rig.rightArmPivot.rotation.z = -2.35 + Math.sin(tSec * 9) * 0.35;
      rig.rightArmPivot.rotation.x = -0.3;
      rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, 0.1, dt * 5);
      rig.leftArmPivot.rotation.z = 0.15;
      rig.headGroup.rotation.set(-0.06, Math.sin(tSec * 2.5) * 0.15, 0.08);
      rig.brows.forEach((b) => (b.position.y = 0.105));
      rig.smile.scale.setScalar(1.28);
    } else if (rig.mode === 'ponder') {
      // Hand up near chin, thoughtful head tilt
      rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, -1.35, dt * 6);
      rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, 0.45, dt * 6);
      rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, 0.15, dt * 5);
      rig.headGroup.rotation.set(0.1, Math.sin(tSec * 1.2) * 0.2, -0.14);
      rig.brows[0].position.y = 0.095;
      rig.brows[1].position.y = 0.078;
      rig.smile.scale.setScalar(0.85);
    } else if (rig.mode === 'spark') {
      // Gesturing upward toward connected ideas
      rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, -2.1, dt * 6);
      rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, -0.35, dt * 6);
      rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, -0.7, dt * 5);
      rig.headGroup.rotation.set(-0.22, Math.sin(tSec * 1.8) * 0.25, 0);
      rig.brows.forEach((b) => (b.position.y = 0.1));
      rig.smile.scale.setScalar(1.15);
    } else {
      // Look around the valley & waterfall
      rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, 0, dt * 6);
      rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, 0, dt * 6);
      rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, -0.1, dt * 6);
      rig.headGroup.rotation.set(0.02, Math.sin(tSec * 1.6) * 0.55, 0);
      rig.brows.forEach((b) => (b.position.y = 0.085));
      rig.smile.scale.setScalar(1.0);
    }
  }

  rig.walker.position.set(rig.pos.x, 0, rig.pos.y);
  rig.walker.rotation.y = rig.heading;
}

function animate(time) {
  requestAnimationFrame(animate);
  if (state.viewMode !== '3d') return;

  if (!state.reducedMotion) {
    const tSec = time * 0.001;
    const selectedMesh = nodeMeshes.get(state.selectedId);
    if (selectedMesh && !selectedMesh.userData.isCenter) {
      selectedMesh.rotation.y = time * 0.0008;
    }

    const centerChar = nodeMeshes.get('me-center');
    const rig = centerChar?.userData.rig;
    if (rig) {
      updateCharacterBehavior(rig, tSec);
    }

    updateScenery?.(tSec);
    updateHouse?.(tSec);

    const charAnchor = rig ? new THREE.Vector3(rig.pos.x, 0.12, rig.pos.y) : null;
    for (const conduit of edgeLines) {
      if (!conduit.visible) continue;
      const ud = conduit.userData;
      ud.coreMat.uniforms.uTime.value = tSec;

      if (ud.isCenterLink && charAnchor) {
        if (ud.source === 'me-center') ud.curve.v0.copy(charAnchor);
        if (ud.target === 'me-center') ud.curve.v2.copy(charAnchor);

        const dir = ud.curve.v2.clone().sub(ud.curve.v0);
        const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
        ud.curve.v1
          .copy(ud.curve.v0)
          .add(ud.curve.v2)
          .multiplyScalar(0.5)
          .add(new THREE.Vector3(0, 1.15 + dir.length() * 0.08, 0))
          .addScaledVector(perp, ud.archSign * 0.65);

        ud.coreTube.geometry.dispose();
        ud.coreTube.geometry = new THREE.TubeGeometry(ud.curve, 28, 0.14, 8, false);
        ud.haloTube.geometry.dispose();
        ud.haloTube.geometry = new THREE.TubeGeometry(ud.curve, 24, 0.32, 8, false);
        ud.edgeLabelItem.mid.copy(ud.curve.getPoint(0.5));
      }
    }
    for (const pulse of edgePulses) {
      if (!pulse.mesh.visible) continue;
      const t = (tSec * pulse.speed + pulse.offset) % 1;
      pulse.curve.getPoint(t, pulse.mesh.position);
    }
  }

  if (isAnimatingCamera) {
    controls.target.lerp(cameraTargetGoal, 0.08);
    camera.position.lerp(cameraPosGoal, 0.08);
    if (camera.position.distanceTo(cameraPosGoal) < 0.08) {
      isAnimatingCamera = false;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  updateProjectedLabels();

  if (housePortalLabel && state.domain === 'valley' && state.hoveredHouse && buildingGroup) {
    const width = els.scene3dContainer.clientWidth;
    const height = els.scene3dContainer.clientHeight;
    const pos = buildingGroup.position.clone().add(new THREE.Vector3(0, 24, 0)).project(camera);
    if (pos.z < 1) {
      housePortalLabel.style.display = 'block';
      housePortalLabel.style.left = `${(pos.x * 0.5 + 0.5) * width}px`;
      housePortalLabel.style.top = `${(-pos.y * 0.5 + 0.5) * height}px`;
    } else {
      housePortalLabel.style.display = 'none';
    }
  } else if (housePortalLabel) {
    housePortalLabel.style.display = 'none';
  }
}

function enterHouseDomain() {
  state.domain = 'house';
  state.hoveredHouse = false;
  if (sceneryGroup) sceneryGroup.visible = false;
  if (houseGroup) houseGroup.visible = !state.highContrast;
  loadHouseInterior?.();
  scene.fog.color.setHex(0x2b2118);
  scene.fog.density = 0.008;
  hemiLight.color.setHex(0xfff1dc);
  hemiLight.groundColor.setHex(0x4a3220);
  hemiLight.intensity = 1.25;
  sunLight.color.setHex(0xffe4b5);
  sunLight.intensity = 1.05;

  els.btnExitHouse?.classList.remove('hidden');
  els.btnSkySync?.classList.add('hidden');
  controls.maxDistance = 24;

  const target = new THREE.Vector3(0, 0.2, 0);
  const camPos = new THREE.Vector3(0, 3.6, 15.5);
  if (state.reducedMotion) {
    controls.target.copy(target);
    camera.position.copy(camPos);
    controls.update();
  } else {
    cameraTargetGoal.copy(target);
    cameraPosGoal.copy(camPos);
    isAnimatingCamera = true;
  }

  renderInspector();
  announce('Entered the Idea Workshop inside the house. You can now edit ideas and connections.');
}

function exitHouseDomain() {
  state.domain = 'valley';
  if (houseGroup) houseGroup.visible = false;
  if (sceneryGroup) sceneryGroup.visible = !state.highContrast;
  scene.fog.density = 0.0095;
  updateBCSky();

  els.btnExitHouse?.classList.add('hidden');
  els.btnSkySync?.classList.remove('hidden');
  controls.maxDistance = 42;
  resetCamera();
  renderInspector();
  announce('Returned to the outdoor valley.');
}

function handleResize() {
  const rect = els.scene3dContainer.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height);
  if (state.viewMode === '2d') render2DEdges();
}

function bindCanvasEvents() {
  let pointerDownPos = { x: 0, y: 0 };

  els.canvas.addEventListener('pointermove', (e) => {
    const rect = els.canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const visibleMeshes = Array.from(nodeMeshes.values()).filter((m) => m.visible);
    if (state.domain === 'valley' && buildingGroup && sceneryGroup?.visible) {
      visibleMeshes.push(buildingGroup);
    }
    if (state.domain === 'house' && houseGroup?.visible) {
      visibleMeshes.push(houseGroup);
    }

    const hits = raycaster.intersectObjects(visibleMeshes, true);
    const firstHit = hits[0]?.object;
    const hitNodeId = firstHit?.userData.nodeId || null;
    const hitHouse = Boolean(firstHit?.userData.isHousePortal);
    const hitExitDoor = Boolean(firstHit?.userData.isExitDoor);

    state.hoveredHouse = hitHouse;
    if (hitNodeId !== state.hoveredId) {
      state.hoveredId = hitNodeId;
    }
    els.canvas.style.cursor = hitNodeId || hitHouse || hitExitDoor ? 'pointer' : 'grab';
  });

  els.canvas.addEventListener('pointerleave', () => {
    state.hoveredId = null;
    state.hoveredHouse = false;
    els.canvas.style.cursor = 'grab';
  });

  els.canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    isAnimatingCamera = false; // user took manual control
  });

  els.canvas.addEventListener('pointerup', (e) => {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved > 5) return; // was a drag/orbit

    const rect = els.canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const visibleMeshes = Array.from(nodeMeshes.values()).filter((m) => m.visible);
    if (state.domain === 'valley' && buildingGroup && sceneryGroup?.visible) {
      visibleMeshes.push(buildingGroup);
    }
    if (state.domain === 'house' && houseGroup?.visible) {
      visibleMeshes.push(houseGroup);
    }

    const hits = raycaster.intersectObjects(visibleMeshes, true);
    if (hits.length > 0) {
      const obj = hits[0].object;
      if (obj.userData.isHousePortal) {
        enterHouseDomain();
        return;
      }
      if (obj.userData.isExitDoor) {
        exitHouseDomain();
        return;
      }
      const hitId = obj.userData.nodeId;
      if (hitId) {
        selectNode(hitId, { focusCamera: true });
        if (hitId === 'me-center') {
          const rig = nodeMeshes.get('me-center')?.userData.rig;
          if (rig) {
            rig.mode = 'wave';
            rig.modeTimer = 2.6;
          }
        }
      }
    }
  });

  // Double-click any floating 3D idea to edit its text & break it down into sub-sections
  els.canvas.addEventListener('dblclick', (e) => {
    const rect = els.canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const visibleMeshes = Array.from(nodeMeshes.values()).filter((m) => m.visible);
    const hits = raycaster.intersectObjects(visibleMeshes, true);
    const hitId = hits[0]?.object?.userData?.nodeId;
    if (hitId) {
      selectNode(hitId, { focusCamera: true });
      openEditNodeDialog(hitId);
    }
  });
}

function openEditNodeDialog(nodeId) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node || !els.editNodeDialog) return;

  els.editNodeForm.dataset.nodeId = node.id;
  document.getElementById('modal-edit-title').value = node.title;
  document.getElementById('modal-edit-cluster').value = node.cluster;
  document.getElementById('modal-edit-status').value = node.status;
  document.getElementById('modal-edit-desc').value = node.description;
  document.getElementById('modal-edit-tags').value = node.tags.join(', ');
  document.getElementById('modal-breakdown-lines').value = '';
  els.editNodeDialog.showModal();
}

// --- Synchronized Outline, Inspector & 2D View ---
function renderOutline() {
  const filtered = getFilteredNodes();
  els.nodeCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'node' : 'nodes'}`;
  els.outlineTree.innerHTML = '';

  for (const cluster of Object.values(CLUSTERS)) {
    const clusterNodes = filtered.filter((n) => n.cluster === cluster.id);
    if (clusterNodes.length === 0) continue;

    const groupLi = document.createElement('li');
    groupLi.className = 'outline-group';
    groupLi.setAttribute('role', 'treeitem');
    groupLi.setAttribute('aria-expanded', 'true');

    const titleDiv = document.createElement('div');
    titleDiv.className = 'outline-group-title';
    titleDiv.innerHTML = `<span class="shape-dot ${shapeDotClass(cluster.id)}" aria-hidden="true"></span><span>${cluster.name}</span>`;
    groupLi.appendChild(titleDiv);

    const ul = document.createElement('ul');
    ul.className = 'outline-group-list';
    ul.setAttribute('role', 'group');

    for (const node of clusterNodes) {
      const li = document.createElement('li');
      li.setAttribute('role', 'none');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tree-node-btn';
      btn.setAttribute('role', 'treeitem');
      btn.setAttribute('aria-selected', String(node.id === state.selectedId));
      btn.dataset.nodeId = node.id;

      const connCount = getConnections(node.id).length;
      btn.innerHTML = `<span>${node.title}</span><span class="tree-node-meta">${connCount}</span>`;
      btn.addEventListener('click', () => selectNode(node.id, { focusCamera: true }));

      li.appendChild(btn);
      ul.appendChild(li);
    }

    groupLi.appendChild(ul);
    els.outlineTree.appendChild(groupLi);
  }
}

function renderInspector() {
  const node = state.nodes.find((n) => n.id === state.selectedId);
  if (!node) return;

  const cluster = CLUSTERS[node.cluster];
  const connections = getConnections(node.id);

  els.inspectorStatus.textContent = node.status.charAt(0).toUpperCase() + node.status.slice(1);
  els.inspectorStatus.className = `status-pill ${node.status}`;

  const tagsHtml = node.tags.map((t) => `<span class="tag">#${t}</span>`).join('');

  const connectionsHtml =
    connections.length === 0
      ? `<p class="inspector-desc">No correlated nodes yet.</p>`
      : `<ul class="connection-list">
          ${connections
            .map((c) => {
              const rel = RELATIONSHIP_TYPES[c.type] || { label: c.type, color: '#38bdf8' };
              const dirText = c.direction === 'outgoing' ? rel.label : `Linked via ${rel.label}`;
              return `<li>
                <button type="button" class="connection-btn" data-jump-id="${c.node.id}">
                  <span class="connection-rel" style="color:${rel.color}">${dirText}</span>
                  <span class="connection-target">
                    <span class="shape-dot ${shapeDotClass(c.node.cluster)}" aria-hidden="true"></span>
                    ${c.node.title}
                  </span>
                </button>
              </li>`;
            })
            .join('')}
        </ul>`;

  const otherNodes = state.nodes.filter((n) => n.id !== node.id);
  const workshopEditorHtml =
    state.domain === 'house'
      ? `
    <form id="house-edit-form" class="house-edit-box" aria-label="Workshop Idea Editor">
      <h4>Workshop Editor</h4>
      <label>
        <span>Title</span>
        <input id="edit-node-title" type="text" value="${node.title.replace(/"/g, '&quot;')}" required />
      </label>
      <label>
        <span>Status</span>
        <select id="edit-node-status">
          <option value="active" ${node.status === 'active' ? 'selected' : ''}>Active</option>
          <option value="prototype" ${node.status === 'prototype' ? 'selected' : ''}>Prototype</option>
          <option value="idea" ${node.status === 'idea' ? 'selected' : ''}>Idea</option>
        </select>
      </label>
      <label>
        <span>Description</span>
        <textarea id="edit-node-desc" rows="3" required>${node.description}</textarea>
      </label>
      <label>
        <span>Tags (comma-separated)</span>
        <input id="edit-node-tags" type="text" value="${node.tags.join(', ')}" />
      </label>
      <div class="house-edit-actions">
        ${
          node.id !== 'me-center'
            ? `<button type="button" id="btn-delete-node" class="danger-btn">Delete Idea</button>`
            : '<span></span>'
        }
        <button type="submit" class="tool-btn primary">Save Changes</button>
      </div>
    </form>

    <form id="house-link-form" class="house-edit-box" aria-label="Connect Idea">
      <h4>Add Connection</h4>
      <label>
        <span>Connect to</span>
        <select id="link-target-id">
          ${otherNodes.map((n) => `<option value="${n.id}">${n.title}</option>`).join('')}
        </select>
      </label>
      <label>
        <span>Meaning</span>
        <select id="link-rel-type">
          ${Object.values(RELATIONSHIP_TYPES)
            .map((r) => `<option value="${r.id}">${r.label}</option>`)
            .join('')}
        </select>
      </label>
      <button type="submit" class="tool-btn">+ Link Ideas</button>
    </form>
  `
      : '';

  els.inspectorContent.innerHTML = `
    <div>
      <div class="inspector-cluster">
        <span class="shape-dot ${shapeDotClass(cluster.id)}" aria-hidden="true"></span>
        <span>${cluster.name} (${cluster.shapeLabel})</span>
      </div>
      <h3 class="inspector-title">${node.title}</h3>
    </div>
    <p class="inspector-desc">${node.description}</p>
    <div class="tag-list" aria-label="Tags">${tagsHtml}</div>
    ${workshopEditorHtml}
    <section class="connections-section" aria-label="Correlated ideas and projects">
      <h3>Correlated Nodes (${connections.length})</h3>
      ${connectionsHtml}
    </section>
  `;

  els.inspectorContent.querySelectorAll('[data-jump-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectNode(btn.dataset.jumpId, { focusCamera: true });
    });
  });

  if (state.domain === 'house') {
    document.getElementById('house-edit-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      node.title = document.getElementById('edit-node-title').value.trim() || node.title;
      node.status = document.getElementById('edit-node-status').value;
      node.description = document.getElementById('edit-node-desc').value.trim() || node.description;
      node.tags = document
        .getElementById('edit-node-tags')
        .value.split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      build3DGraph();
      renderOutline();
      renderInspector();
      if (state.viewMode === '2d') render2DView();
      announce(`Saved changes to ${node.title}.`);
    });

    document.getElementById('btn-delete-node')?.addEventListener('click', () => {
      if (node.id === 'me-center') return;
      state.nodes = state.nodes.filter((n) => n.id !== node.id);
      state.edges = state.edges.filter((edge) => edge.source !== node.id && edge.target !== node.id);
      build3DGraph();
      selectNode('me-center', { focusCamera: true });
      announce(`Deleted ${node.title}.`);
    });

    document.getElementById('house-link-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const targetId = document.getElementById('link-target-id').value;
      const relType = document.getElementById('link-rel-type').value;
      if (!targetId) return;
      state.edges.push({ source: node.id, target: targetId, type: relType });
      build3DGraph();
      renderOutline();
      renderInspector();
      if (state.viewMode === '2d') render2DView();
      announce(`Added connection to ${node.title}.`);
    });
  }
}

function render2DView() {
  const filtered = getFilteredNodes();
  const connectedIds = new Set(getConnections(state.selectedId).map((c) => c.node.id));
  els.nodes2dGrid.innerHTML = '';

  for (const node of filtered) {
    const cluster = CLUSTERS[node.cluster];
    const isSelected = node.id === state.selectedId;
    const isNeighbor = connectedIds.has(node.id);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `card-2d${isNeighbor ? ' neighbor' : ''}`;
    card.dataset.nodeId = node.id;
    card.setAttribute('role', 'listitem');
    if (isSelected) card.setAttribute('aria-current', 'true');

    card.innerHTML = `
      <div class="card-2d-head">
        <span class="shape-dot ${shapeDotClass(cluster.id)}" aria-hidden="true"></span>
        <span>${node.title}</span>
      </div>
      <p class="card-2d-desc">${node.description}</p>
      <div class="tag-list">${node.tags.slice(0, 3).map((t) => `<span class="tag">#${t}</span>`).join('')}</div>
    `;
    card.addEventListener('click', () => selectNode(node.id));
    card.addEventListener('dblclick', () => openEditNodeDialog(node.id));
    els.nodes2dGrid.appendChild(card);
  }

  requestAnimationFrame(render2DEdges);
}

function render2DEdges() {
  if (state.viewMode !== '2d') return;
  const containerRect = els.scene2dContainer.getBoundingClientRect();
  els.svg2dEdges.innerHTML = '';
  els.svg2dEdges.setAttribute('viewBox', `0 0 ${containerRect.width} ${els.scene2dContainer.scrollHeight}`);
  els.svg2dEdges.style.height = `${els.scene2dContainer.scrollHeight}px`;

  const cardMap = new Map();
  els.nodes2dGrid.querySelectorAll('.card-2d').forEach((card) => {
    const r = card.getBoundingClientRect();
    cardMap.set(card.dataset.nodeId, {
      x: r.left - containerRect.left + r.width / 2,
      y: r.top - containerRect.top + els.scene2dContainer.scrollTop + r.height / 2,
    });
  });

  for (const edge of state.edges) {
    const a = cardMap.get(edge.source);
    const b = cardMap.get(edge.target);
    if (!a || !b) continue;
    if (state.activeRel !== 'all' && edge.type !== state.activeRel) continue;
    const touchesSelected = edge.source === state.selectedId || edge.target === state.selectedId;
    if (!touchesSelected) continue; // Keep 2D lines clean by showing active node correlations

    const rel = RELATIONSHIP_TYPES[edge.type] || RELATIONSHIP_TYPES.grounds;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - 28;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', rel.color);
    path.setAttribute('stroke-width', '2.5');
    path.setAttribute('stroke-dasharray', rel.dash ? '6 5' : '10 4');
    path.setAttribute('stroke-opacity', '0.9');
    path.setAttribute('class', 'edge-2d-flow');
    els.svg2dEdges.appendChild(path);
  }
}

function selectNode(nodeId, { focusCamera = false } = {}) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node) return;
  state.selectedId = nodeId;
  state.neighborIndex = 0;

  renderOutline();
  renderInspector();
  update3DVisualStates();
  if (state.viewMode === '2d') render2DView();
  if (focusCamera && state.viewMode === '3d') focusCameraOnNode(nodeId);

  const cluster = CLUSTERS[node.cluster];
  const connCount = getConnections(node.id).length;
  announce(`Selected ${node.title}, ${cluster.name} cluster, ${connCount} correlated nodes.`);
}

// --- Controls & Interactions ---
function setViewMode(mode) {
  state.viewMode = mode;
  const is3d = mode === '3d';
  els.btnView3d.classList.toggle('active', is3d);
  els.btnView3d.setAttribute('aria-pressed', String(is3d));
  els.btnView2d.classList.toggle('active', !is3d);
  els.btnView2d.setAttribute('aria-pressed', String(!is3d));

  els.scene3dContainer.classList.toggle('hidden', !is3d);
  els.scene2dContainer.classList.toggle('hidden', is3d);
  document.querySelector('.canvas-hud').style.display = is3d ? 'flex' : 'none';

  if (is3d) {
    handleResize();
    announce('Switched to 3D Graph view.');
  } else {
    render2DView();
    announce('Switched to 2D Correlation view.');
  }
}

function setReducedMotion(enabled) {
  state.reducedMotion = enabled;
  document.body.classList.toggle('reduced-motion', enabled);
  els.btnReducedMotion.setAttribute('aria-pressed', String(enabled));
  els.btnReducedMotion.innerHTML = `<span aria-hidden="true">⏸</span> Motion: ${enabled ? 'Reduced' : 'On'}`;
  if (controls) controls.enableDamping = !enabled;
  announce(`Reduced motion ${enabled ? 'enabled' : 'disabled'}.`);
}

function setHighContrast(enabled) {
  state.highContrast = enabled;
  document.body.classList.toggle('high-contrast', enabled);
  els.btnHighContrast.setAttribute('aria-pressed', String(enabled));
  if (sceneryGroup) sceneryGroup.visible = !enabled;
  build3DGraph();
  announce(`High contrast ${enabled ? 'enabled' : 'disabled'}.`);
}

function populateConnectSelect() {
  els.newConnectSelect.innerHTML = state.nodes
    .map((n) => `<option value="${n.id}">${n.title}</option>`)
    .join('');
  els.newConnectSelect.value = state.selectedId;
}

function bindUIEvents() {
  els.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderOutline();
    update3DVisualStates();
    if (state.viewMode === '2d') render2DView();
  });

  document.querySelectorAll('.chip[data-cluster]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.activeCluster = chip.dataset.cluster;
      document.querySelectorAll('.chip[data-cluster]').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('active', active);
        c.setAttribute('aria-pressed', String(active));
      });
      renderOutline();
      update3DVisualStates();
      if (state.viewMode === '2d') render2DView();
      announce(`Filtered to ${chip.textContent.trim()} cluster.`);
    });
  });

  document.querySelectorAll('.chip[data-rel]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.activeRel = chip.dataset.rel;
      document.querySelectorAll('.chip[data-rel]').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('active', active);
        c.setAttribute('aria-pressed', String(active));
      });
      renderOutline();
      renderInspector();
      update3DVisualStates();
      if (state.viewMode === '2d') render2DView();
      announce(`Filtered connections to ${chip.textContent.trim()}.`);
    });
  });

  els.btnView3d.addEventListener('click', () => setViewMode('3d'));
  els.btnView2d.addEventListener('click', () => setViewMode('2d'));
  els.btnReducedMotion.addEventListener('click', () => setReducedMotion(!state.reducedMotion));
  els.btnHighContrast.addEventListener('click', () => setHighContrast(!state.highContrast));

  els.btnZoomIn.addEventListener('click', () => zoomCamera(0.8));
  els.btnZoomOut.addEventListener('click', () => zoomCamera(1.25));
  els.btnResetCam.addEventListener('click', resetCamera);
  els.btnExitHouse?.addEventListener('click', exitHouseDomain);

  els.btnSkySync?.addEventListener('click', () => {
    const order = [null, 'sunrise', 'day', 'sunset', 'night'];
    const nextIdx = (order.indexOf(skyPreviewOverride) + 1) % order.length;
    skyPreviewOverride = order[nextIdx];
    updateBCSky();
    announce(
      skyPreviewOverride
        ? `Previewing ${skyPreviewOverride} sky.`
        : 'Sky synced to live British Columbia time.'
    );
  });

  els.btnShortcuts.addEventListener('click', () => els.shortcutsDialog.showModal());
  els.btnAddNode.addEventListener('click', () => {
    populateConnectSelect();
    els.addNodeDialog.showModal();
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('dialog')?.close();
    });
  });

  els.addNodeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('new-title').value.trim();
    const cluster = document.getElementById('new-cluster').value;
    const status = document.getElementById('new-status').value;
    const connectId = els.newConnectSelect.value;
    const rel = document.getElementById('new-rel').value;
    const desc = document.getElementById('new-desc').value.trim();

    if (!title || !desc) return;
    const id = `idea-${Date.now()}`;
    const anchor = state.nodes.find((n) => n.id === connectId) || state.nodes[0];
    const angle = Math.random() * Math.PI * 2;
    const position = [
      anchor.position[0] + Math.cos(angle) * 4.2,
      Math.max(1.8, anchor.position[1] + (Math.random() - 0.5) * 3.0),
      anchor.position[2] + Math.sin(angle) * 4.2,
    ];

    state.nodes.push({
      id,
      title,
      cluster,
      status,
      tags: ['new', cluster],
      description: desc,
      position,
    });
    state.edges.push({ source: id, target: connectId, type: rel });

    build3DGraph();
    selectNode(id, { focusCamera: true });
    els.addNodeForm.reset();
    els.addNodeDialog.close();
  });

  els.editNodeForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nodeId = els.editNodeForm.dataset.nodeId;
    const node = state.nodes.find((n) => n.id === nodeId);
    if (!node) return;

    node.title = document.getElementById('modal-edit-title').value.trim() || node.title;
    node.cluster = document.getElementById('modal-edit-cluster').value;
    node.status = document.getElementById('modal-edit-status').value;
    node.description = document.getElementById('modal-edit-desc').value.trim() || node.description;
    node.tags = document
      .getElementById('modal-edit-tags')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // Optional: break down into sub-sections (each line becomes a new orbiting child node)
    const rawLines = document.getElementById('modal-breakdown-lines').value;
    const sections = rawLines
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const relType = document.getElementById('modal-breakdown-rel').value;

    sections.forEach((secTitle, idx) => {
      const childId = `sec-${Date.now()}-${idx}`;
      const angle = (idx / Math.max(sections.length, 1)) * Math.PI * 2 + 0.4;
      const radius = 3.2 + (idx % 2) * 0.6;
      const position = [
        node.position[0] + Math.cos(angle) * radius,
        Math.max(1.8, node.position[1] + ((idx % 3) - 1) * 1.15),
        node.position[2] + Math.sin(angle) * radius,
      ];
      state.nodes.push({
        id: childId,
        title: secTitle,
        cluster: node.cluster === 'self' ? 'practice' : node.cluster,
        status: 'idea',
        tags: ['sub-section', ...node.tags.slice(0, 2)],
        description: `Sub-section broken down from "${node.title}".`,
        position,
      });
      state.edges.push({ source: node.id, target: childId, type: relType });
    });

    build3DGraph();
    selectNode(node.id, { focusCamera: true });
    if (state.viewMode === '2d') render2DView();
    els.editNodeDialog.close();
    announce(
      sections.length
        ? `Updated ${node.title} and created ${sections.length} sub-sections.`
        : `Updated ${node.title}.`
    );
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (isTyping) {
      if (e.key === 'Escape') document.activeElement.blur();
      return;
    }

    if (e.key === '/') {
      e.preventDefault();
      els.searchInput.focus();
    } else if (e.key === '?') {
      e.preventDefault();
      els.shortcutsDialog.showModal();
    } else if (e.key.toLowerCase() === 'v') {
      setViewMode(state.viewMode === '3d' ? '2d' : '3d');
    } else if (e.key.toLowerCase() === 'm') {
      setReducedMotion(!state.reducedMotion);
    } else if (e.key.toLowerCase() === 'r') {
      resetCamera();
    } else if (e.key === '+' || e.key === '=') {
      zoomCamera(0.8);
    } else if (e.key === '-') {
      zoomCamera(1.25);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const visible = getFilteredNodes();
      if (visible.length === 0) return;
      const idx = visible.findIndex((n) => n.id === state.selectedId);
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % visible.length
          : (idx - 1 + visible.length) % visible.length;
      selectNode(visible[nextIdx].id, { focusCamera: true });
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const conns = getConnections(state.selectedId);
      if (conns.length === 0) return;
      state.neighborIndex =
        e.key === 'ArrowRight'
          ? (state.neighborIndex + 1) % conns.length
          : (state.neighborIndex - 1 + conns.length) % conns.length;
      selectNode(conns[state.neighborIndex].node.id, { focusCamera: true });
    } else if (e.key === 'Enter' && document.activeElement === els.canvas) {
      focusCameraOnNode(state.selectedId);
    }
  });
}

// --- Init ---
setReducedMotion(state.reducedMotion);
bindUIEvents();
renderOutline();
renderInspector();
initThreeScene();

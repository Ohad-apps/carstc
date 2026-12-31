(function() {
'use strict';

const WORLD_SIZE = 2400;
const CELL_SIZE = 48;
const MAX_PARTICLES = 800;
const MAX_TIRE_MARKS = 1200;
const MAX_AI_CARS = 4;

const BIOMES = {
  asphalt: { friction: 1.0, color: '#1c1f22', dustColor: '#4a4a4a', name: 'Asphalt' },
  dirt: { friction: 0.65, color: '#3d2f1f', dustColor: '#8b7355', name: 'Dirt' },
  grass: { friction: 0.45, color: '#1a2e1a', dustColor: '#4a6b4a', name: 'Grass' }
};

const CAR_SPECS = {
  rally: { name: 'Rally', mass: 1.1, wheelbase: 1.6, trackWidth: 1.1, cogHeight: 0.25, maxPower: 180, maxTorque: 220, diffLock: 0.4, tireGrip: 1.1, color: '#e04a3a', topSpeed: 65, accel: 8, handling: 7 },
  drift: { name: 'Drift', mass: 1.0, wheelbase: 1.55, trackWidth: 1.05, cogHeight: 0.22, maxPower: 160, maxTorque: 200, diffLock: 0.8, tireGrip: 0.85, color: '#3a7ce0', topSpeed: 60, accel: 6, handling: 9 },
  buggy: { name: 'Buggy', mass: 0.9, wheelbase: 1.45, trackWidth: 1.15, cogHeight: 0.3, maxPower: 140, maxTorque: 180, diffLock: 0.3, tireGrip: 1.0, color: '#3ae07a', topSpeed: 55, accel: 9, handling: 6 },
  truck: { name: 'Truck', mass: 1.5, wheelbase: 1.8, trackWidth: 1.25, cogHeight: 0.35, maxPower: 200, maxTorque: 280, diffLock: 0.5, tireGrip: 0.9, color: '#e0a03a', topSpeed: 50, accel: 7, handling: 5 },
  formula: { name: 'Formula', mass: 0.7, wheelbase: 1.5, trackWidth: 1.0, cogHeight: 0.18, maxPower: 220, maxTorque: 160, diffLock: 0.6, tireGrip: 1.2, color: '#a03ae0', topSpeed: 75, accel: 9, handling: 8 }
};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
const miniMapCanvas = document.getElementById('miniMapCanvas');
const miniMapCtx = miniMapCanvas.getContext('2d', { alpha: false });

const previewCanvases = {
  rally: document.getElementById('previewRally'),
  drift: document.getElementById('previewDrift'),
  buggy: document.getElementById('previewBuggy'),
  truck: document.getElementById('previewTruck'),
  formula: document.getElementById('previewFormula')
};

const hudSpeed = document.getElementById('hudSpeed');
const hudRpm = document.getElementById('hudRpm');
const hudGear = document.getElementById('hudGear');
const hudSurface = document.getElementById('hudSurface');
const hudLap = document.getElementById('hudLap');
const hudBestLap = document.getElementById('hudBestLap');
const hudPosition = document.getElementById('hudPosition');
const compassNeedle = document.getElementById('compassNeedle');
const compassRose = document.getElementById('compassRose');

const teleEngineTemp = document.getElementById('teleEngineTemp');
const teleThrottle = document.getElementById('teleThrottle');
const teleBrake = document.getElementById('teleBrake');
const teleClutch = document.getElementById('teleClutch');
const teleBoost = document.getElementById('teleBoost');
const teleChassisHealth = document.getElementById('teleChassisHealth');
const teleWeight = document.getElementById('teleWeight');
const teleRoll = document.getElementById('teleRoll');
const telePitch = document.getElementById('telePitch');
const teleYaw = document.getElementById('teleYaw');
const teleTireTemp = document.getElementById('teleTireTemp');
const teleSlipFL = document.getElementById('teleSlipFL');
const teleSlipFR = document.getElementById('teleSlipFR');
const teleSlipRL = document.getElementById('teleSlipRL');
const teleSlipRR = document.getElementById('teleSlipRR');
const teleSessionTime = document.getElementById('teleSessionTime');
const teleCurLap = document.getElementById('teleCurLap');
const teleLastLap = document.getElementById('teleLastLap');
const teleDelta = document.getElementById('teleDelta');
const teleFuel = document.getElementById('teleFuel');

const valQuality = document.getElementById('valQuality');
const selQuality = document.getElementById('selQuality');
const valVsync = document.getElementById('valVsync');
const togVsync = document.getElementById('togVsync');
const valMinimap = document.getElementById('valMinimap');
const togMinimap = document.getElementById('togMinimap');
const valTelemetry = document.getElementById('valTelemetry');
const togTelemetry = document.getElementById('togTelemetry');
const valParticles = document.getElementById('valParticles');
const sldParticles = document.getElementById('sldParticles');
const valAIDiff = document.getElementById('valAIDiff');
const selAIDiff = document.getElementById('selAIDiff');
const valVolume = document.getElementById('valVolume');
const sldVolume = document.getElementById('sldVolume');
const valSteerSens = document.getElementById('valSteerSens');
const sldSteerSens = document.getElementById('sldSteerSens');

const btnPause = document.getElementById('btnPause');
const btnCamera = document.getElementById('btnCamera');
const btnSettings = document.getElementById('btnSettings');
const btnCarDetails = document.getElementById('btnCarDetails');
const carCards = {
  rally: document.getElementById('cardRally'),
  drift: document.getElementById('cardDrift'),
  buggy: document.getElementById('cardBuggy'),
  truck: document.getElementById('cardTruck'),
  formula: document.getElementById('cardFormula')
};
const tabBtns = document.querySelectorAll('.tabBtn');
const panelSections = document.querySelectorAll('.panelSection');

let dpr = Math.min(window.devicePixelRatio || 1, 2);
let canvasWidth = 0, canvasHeight = 0;
let worldOffsetX = 0, worldOffsetY = 0;
let cameraZoom = 1.0;
let cameraTargetZoom = 1.0;
let cameraLerp = 0.08;
let cameraAngle = 0;
let paused = false;
let showMinimap = true;
let showTelemetry = true;
let particleDensity = 0.5;
let aiDifficulty = 'Medium';
let volume = 0.8;
let steerSensitivity = 1.0;
let quality = 'High';
let vsync = true;

let lastTime = 0;
let fps = 60;
let frameCount = 0;
let fpsTime = 0;

let input = { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false };
let keys = {};

let terrainGrid = null;
let terrainBiomeMap = null;
let biomeNoise = null;

let playerCar = null;
let aiCars = [];
let allCars = [];

let particles = [];
let tireMarks = [];

let carSprites = {};
let spriteCache = new Map();

let sessionStartTime = 0;
let currentLapStartTime = 0;
let bestLapTime = Infinity;
let lastLapTime = null;
let lapCount = 0;
let checkpointsPassed = 0;
const CHECKPOINTS = [
  { x: 1200, y: 300, r: 80 },
  { x: 2100, y: 1200, r: 80 },
  { x: 1200, y: 2100, r: 80 },
  { x: 300, y: 1200, r: 80 }
];
let currentCheckpoint = 0;

let selectedCarType = 'rally';
let quadtree = null;

function init() {
  generateTerrain();
  createCarSprites();
  createPreviewSprites();
  setupCarSelection();
  setupTabs();
  setupSettings();
  setupInput();
  spawnPlayerCar();
  spawnAICars();
  sessionStartTime = performance.now();
  currentLapStartTime = sessionStartTime;
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(gameLoop);
}

function generateTerrain() {
  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const rows = Math.ceil(WORLD_SIZE / CELL_SIZE);
  terrainGrid = new Uint8Array(cols * rows);
  terrainBiomeMap = new Uint8Array(cols * rows);
  biomeNoise = new Uint8Array(cols * rows);

  const noiseScale = 0.008;
  const detailScale = 0.03;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const wx = x * CELL_SIZE;
      const wy = y * CELL_SIZE;

      let n1 = noise(wx * noiseScale, wy * noiseScale) * 0.5;
      let n2 = noise(wx * noiseScale * 2.3, wy * noiseScale * 2.3) * 0.25;
      let n3 = noise(wx * noiseScale * 4.1, wy * noiseScale * 4.1) * 0.125;
      let n4 = noise(wx * detailScale, wy * detailScale) * 0.3;

      const elevation = n1 + n2 + n3 + n4;

      let biome = 0;
      if (elevation > 0.35) biome = 0;
      else if (elevation > 0.05) biome = 1;
      else biome = 2;

      const detail = noise(wx * detailScale * 3, wy * detailScale * 3);
      if (detail > 0.7 && biome === 0) biome = 1;
      if (detail < -0.7 && biome === 1) biome = 2;

      terrainGrid[y * cols + x] = biome;
      terrainBiomeMap[y * cols + x] = biome;
      biomeNoise[y * cols + x] = Math.floor((detail + 1) * 127);
    }
  }

  createRoadNetwork();
}

function createRoadNetwork() {
  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const rows = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const cx = Math.floor(cols / 2);
  const cy = Math.floor(rows / 2);
  const radius = Math.floor(300 / CELL_SIZE);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      if (dist < radius + 2 && dist > radius - 2) {
        terrainGrid[y * cols + x] = 0;
      }
      if (dist < radius - 2 && dist > radius - 4) {
        terrainGrid[y * cols + x] = 0;
      }

      const radialDist = Math.abs(dist - radius);
      if (radialDist < 1.5) {
        terrainGrid[y * cols + x] = 0;
      }
    }
  }

  const roadWidth = Math.floor(120 / CELL_SIZE);
  for (let y = 0; y < rows; y++) {
    const dy = Math.abs(y - cy);
    if (dy < roadWidth) {
      for (let x = 0; x < cx - radius - roadWidth; x++) {
        terrainGrid[y * cols + x] = 0;
      }
      for (let x = cx + radius + roadWidth; x < cols; x++) {
        terrainGrid[y * cols + x] = 0;
      }
    }
  }
  for (let x = 0; x < cols; x++) {
    const dx = Math.abs(x - cx);
    if (dx < roadWidth) {
      for (let y = 0; y < cy - radius - roadWidth; y++) {
        terrainGrid[y * cols + x] = 0;
      }
      for (let y = cy + radius + roadWidth; y < rows; y++) {
        terrainGrid[y * cols + x] = 0;
      }
    }
  }
}

function noise(x, y) {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  const u = fade(x);
  const v = fade(y);
  const A = perm[X] + Y;
  const B = perm[X + 1] + Y;
  return lerp(v, lerp(u, grad(perm[A], x, y), grad(perm[B], x - 1, y)),
    lerp(u, grad(perm[A + 1], x, y - 1), grad(perm[B + 1], x - 1, y - 1)));
}

const perm = new Array(512);
const p = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,88,203,197,140,36];
for (let i = 0; i < 256; i++) { perm[i] = perm[i + 256] = p[i]; }

function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
function lerp(t, a, b) { return a + t * (b - a); }
function grad(hash, x, y) {
  const h = hash & 3;
  const u = h < 2 ? x : y;
  const v = h < 2 ? y : x;
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
}

function getBiomeAt(x, y) {
  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const gx = Math.floor(x / CELL_SIZE);
  const gy = Math.floor(y / CELL_SIZE);
  if (gx < 0 || gx >= cols || gy < 0 || gy >= cols) return 0;
  return terrainGrid[gy * cols + gx];
}

function getFrictionAt(x, y) {
  const biome = getBiomeAt(x, y);
  const biomes = Object.values(BIOMES);
  return biomes[biome].friction;
}

function getBiomeNameAt(x, y) {
  const biome = getBiomeAt(x, y);
  const biomes = Object.values(BIOMES);
  return biomes[biome].name;
}

function createCarSprites() {
  const carTypes = Object.keys(CAR_SPECS);
  for (const type of carTypes) {
    const spec = CAR_SPECS[type];
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawCarSprite(ctx, size, spec.color, type);
    carSprites[type] = canvas;
  }
}

function drawCarSprite(ctx, size, color, type) {
  const cx = size / 2;
  const cy = size / 2;
  const scale = size / 128;
  const w = 40 * scale;
  const h = 70 * scale;

  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, h * 0.15, w * 0.45, h * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(-w/2, -h/2, w/2, h/2);
  grad.addColorStop(0, lightenColor(color, 40));
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, darkenColor(color, 40));
  ctx.fillStyle = grad;

  ctx.beginPath();
  const radius = 6 * scale;
  ctx.moveTo(-w/2 + radius, -h/2);
  ctx.lineTo(w/2 - radius, -h/2);
  ctx.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + radius);
  ctx.lineTo(w/2, h/2 - radius);
  ctx.quadraticCurveTo(w/2, h/2, w/2 - radius, h/2);
  ctx.lineTo(-w/2 + radius, h/2);
  ctx.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - radius);
  ctx.lineTo(-w/2, -h/2 + radius);
  ctx.quadraticCurveTo(-w/2, -h/2, -w/2 + radius, -h/2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(-w/2 * 0.6, -h/2 * 0.7);
  ctx.lineTo(w/2 * 0.6, -h/2 * 0.7);
  ctx.lineTo(w/2 * 0.4, -h/2 * 0.2);
  ctx.lineTo(-w/2 * 0.4, -h/2 * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  const windowW = w * 0.35;
  const windowH = h * 0.25;
  ctx.fillRect(-w/2 + 4*scale, -h/2 + 6*scale, windowW, windowH);
  ctx.fillRect(w/2 - 4*scale - windowW, -h/2 + 6*scale, windowW, windowH);
  ctx.fillRect(-w/2 + 4*scale, -h/2 + 6*scale + windowH + 4*scale, windowW, windowH * 0.8);
  ctx.fillRect(w/2 - 4*scale - windowW, -h/2 + 6*scale + windowH + 4*scale, windowW, windowH * 0.8);

  ctx.fillStyle = '#1a1a2e';
  const tireW = 10 * scale;
  const tireH = 22 * scale;
  const tireX = w/2 * 0.85;
  const tireY = h/2 * 0.6;
  ctx.fillRect(-tireX - tireW/2, -tireY - tireH/2, tireW, tireH);
  ctx.fillRect(tireX - tireW/2, -tireY - tireH/2, tireW, tireH);
  ctx.fillRect(-tireX - tireW/2, tireY - tireH/2, tireW, tireH);
  ctx.fillRect(tireX - tireW/2, tireY - tireH/2, tireW, tireH);

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(-tireX - tireW/2 + 1, -tireY - tireH/2 + 1, tireW - 2, 4);
  ctx.fillRect(tireX - tireW/2 + 1, -tireY - tireH/2 + 1, tireW - 2, 4);
  ctx.fillRect(-tireX - tireW/2 + 1, tireY - tireH/2 + 1, tireW - 2, 4);
  ctx.fillRect(tireX - tireW/2 + 1, tireY - tireH/2 + 1, tireW - 2, 4);

  if (type === 'formula') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -h/2 - 8*scale);
    ctx.lineTo(-12*scale, -h/2 + 4*scale);
    ctx.lineTo(12*scale, -h/2 + 4*scale);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'truck') {
    ctx.fillStyle = darkenColor(color, 20);
    ctx.fillRect(-w/2 * 0.9, h/2 * 0.4, w * 1.8, h * 0.35);
  } else if (type === 'buggy') {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(-w/2 * 0.5, -h/2 * 0.3);
    ctx.lineTo(0, -h/2 * 0.8);
    ctx.lineTo(w/2 * 0.5, -h/2 * 0.3);
    ctx.stroke();
  }

  ctx.restore();
}

function lightenColor(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xFF) + amount);
  const b = Math.min(255, (num & 0xFF) + amount);
  return `rgb(${r},${g},${b})`;
}

function darkenColor(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0xFF) - amount);
  const b = Math.max(0, (num & 0xFF) - amount);
  return `rgb(${r},${g},${b})`;
}

function createPreviewSprites() {
  for (const [type, canvas] of Object.entries(previewCanvases)) {
    const ctx = canvas.getContext('2d');
    const spec = CAR_SPECS[type];
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.scale(dpr, dpr);
    drawCarPreview(ctx, canvas.clientWidth, canvas.clientHeight, spec.color, type);
  }
}

function drawCarPreview(ctx, w, h, color, type) {
  ctx.save();
  ctx.translate(w/2, h/2);
  ctx.rotate(-Math.PI / 6);

  const scale = Math.min(w, h) / 140;
  const cw = 40 * scale;
  const ch = 70 * scale;

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, ch * 0.15, cw * 0.45, ch * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(-cw/2, -ch/2, cw/2, ch/2);
  grad.addColorStop(0, lightenColor(color, 30));
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, darkenColor(color, 30));
  ctx.fillStyle = grad;

  ctx.beginPath();
  const radius = 5 * scale;
  ctx.moveTo(-cw/2 + radius, -ch/2);
  ctx.lineTo(cw/2 - radius, -ch/2);
  ctx.quadraticCurveTo(cw/2, -ch/2, cw/2, -ch/2 + radius);
  ctx.lineTo(cw/2, ch/2 - radius);
  ctx.quadraticCurveTo(cw/2, ch/2, cw/2 - radius, ch/2);
  ctx.lineTo(-cw/2 + radius, ch/2);
  ctx.quadraticCurveTo(-cw/2, ch/2, -cw/2, ch/2 - radius);
  ctx.lineTo(-cw/2, -ch/2 + radius);
  ctx.quadraticCurveTo(-cw/2, -ch/2, -cw/2 + radius, -ch/2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  const tireW = 8 * scale;
  const tireH = 18 * scale;
  const tireX = cw/2 * 0.85;
  const tireY = ch/2 * 0.6;
  ctx.fillRect(-tireX - tireW/2, -tireY - tireH/2, tireW, tireH);
  ctx.fillRect(tireX - tireW/2, -tireY - tireH/2, tireW, tireH);
  ctx.fillRect(-tireX - tireW/2, tireY - tireH/2, tireW, tireH);
  ctx.fillRect(tireX - tireW/2, tireY - tireH/2, tireW, tireH);

  ctx.restore();
}

function setupCarSelection() {
  for (const [type, card] of Object.entries(carCards)) {
    card.addEventListener('click', () => selectCar(type));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') selectCar(type);
    });
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Select ${CAR_SPECS[type].name} car`);
  }
  selectCar(selectedCarType);
}

function selectCar(type) {
  selectedCarType = type;
  for (const [t, card] of Object.entries(carCards)) {
    card.classList.toggle('selected', t === type);
    card.setAttribute('aria-selected', t === type);
  }
  if (playerCar) {
    const spec = CAR_SPECS[type];
    playerCar.setSpec(spec, type);
    respawnPlayerCar();
  }
}

function setupTabs() {
  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      for (const b of tabBtns) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      }
      for (const panel of panelSections) {
        panel.classList.remove('visible');
      }
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById(tab).classList.add('visible');
    });
  }
}

function setupSettings() {
  selQuality.addEventListener('change', () => {
    quality = selQuality.value;
    valQuality.textContent = quality;
    dpr = quality === 'Low' ? 1 : quality === 'Medium' ? 1.5 : quality === 'High' ? 2 : 2.5;
    dpr = Math.min(dpr, window.devicePixelRatio || 2);
    resize();
  });

  togVsync.addEventListener('click', () => {
    vsync = !vsync;
    togVsync.classList.toggle('on', vsync);
    togVsync.setAttribute('aria-pressed', vsync);
    valVsync.textContent = vsync ? 'On' : 'Off';
  });

  togMinimap.addEventListener('click', () => {
    showMinimap = !showMinimap;
    togMinimap.classList.toggle('on', showMinimap);
    togMinimap.setAttribute('aria-pressed', showMinimap);
    valMinimap.textContent = showMinimap ? 'On' : 'Off';
    document.getElementById('miniMap').style.display = showMinimap ? 'block' : 'none';
  });

  togTelemetry.addEventListener('click', () => {
    showTelemetry = !showTelemetry;
    togTelemetry.classList.toggle('on', showTelemetry);
    togTelemetry.setAttribute('aria-pressed', showTelemetry);
    valTelemetry.textContent = showTelemetry ? 'On' : 'Off';
    document.getElementById('panelTelemetry').style.display = showTelemetry ? 'block' : 'none';
  });

  sldParticles.addEventListener('input', () => {
    particleDensity = sldParticles.value / 100;
    valParticles.textContent = `${sldParticles.value}%`;
  });

  selAIDiff.addEventListener('change', () => {
    aiDifficulty = selAIDiff.value;
    valAIDiff.textContent = aiDifficulty;
    for (const car of aiCars) {
      car.setDifficulty(aiDifficulty);
    }
  });

  sldVolume.addEventListener('input', () => {
    volume = sldVolume.value / 100;
    valVolume.textContent = `${sldVolume.value}%`;
  });

  sldSteerSens.addEventListener('input', () => {
    steerSensitivity = sldSteerSens.value / 100;
    valSteerSens.textContent = `${sldSteerSens.value}%`;
  });

  btnPause.addEventListener('click', togglePause);
  btnCamera.addEventListener('click', cycleCamera);
  btnSettings.addEventListener('click', () => {
    for (const b of tabBtns) {
      if (b.dataset.tab === 'panelSettings') b.click();
    }
  });
  btnCarDetails.addEventListener('click', showCarDetails);
}

function showCarDetails() {
  const spec = CAR_SPECS[selectedCarType];
  alert(`${spec.name} Specs:\nMass: ${spec.mass}t\nWheelbase: ${spec.wheelbase}m\nTrack: ${spec.trackWidth}m\nCoG Height: ${spec.cogHeight}m\nMax Power: ${spec.maxPower}kW\nMax Torque: ${spec.maxTorque}Nm\nDiff Lock: ${spec.diffLock * 100}%\nTire Grip: ${spec.tireGrip}\nTop Speed: ${spec.topSpeed} km/h\nAccel: ${spec.accel}/10\nHandling: ${spec.handling}/10`);
}

function setupInput() {
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape') togglePause();
    if (e.code === 'KeyC') cycleCamera();
    if (e.code >= 'Digit1' && e.code <= 'Digit5') {
      const types = ['rally', 'drift', 'buggy', 'truck', 'formula'];
      selectCar(types[parseInt(e.code[5]) - 1]);
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cameraTargetZoom = Math.max(0.4, Math.min(3.0, cameraTargetZoom - e.deltaY * 0.001));
  }, { passive: false });

  let isPanning = false;
  let panStartX = 0, panStartY = 0;
  let panStartOffsetX = 0, panStartOffsetY = 0;

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) {
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panStartOffsetX = worldOffsetX;
      panStartOffsetY = worldOffsetY;
      e.preventDefault();
    }
  });
  window.addEventListener('mousemove', (e) => {
    if (isPanning) {
      worldOffsetX = panStartOffsetX + (panStartX - e.clientX) / cameraZoom;
      worldOffsetY = panStartOffsetY + (panStartY - e.clientY) / cameraZoom;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 1) isPanning = false;
  });

  let touchStartDist = 0;
  let touchStartZoom = 0;
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      touchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      touchStartZoom = cameraTargetZoom;
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      cameraTargetZoom = Math.max(0.4, Math.min(3.0, touchStartZoom * (touchStartDist / dist)));
    }
  }, { passive: true });
}

function togglePause() {
  paused = !paused;
  btnPause.querySelector('svg').innerHTML = paused
    ? '<polygon points="5,3 19,12 5,21"/>'
    : '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
}

function cycleCamera() {
  const modes = [0, Math.PI/4, Math.PI/2, -Math.PI/4];
  const idx = modes.indexOf(cameraAngle);
  cameraAngle = modes[(idx + 1) % modes.length];
}

function resize() {
  canvasWidth = canvas.clientWidth;
  canvasHeight = canvas.clientHeight;
  canvas.width = canvasWidth * dpr;
  canvas.height = canvasHeight * dpr;
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  miniMapCanvas.width = miniMapCanvas.clientWidth * dpr;
  miniMapCanvas.height = miniMapCanvas.clientHeight * dpr;
  miniMapCtx.scale(dpr, dpr);
  miniMapCtx.imageSmoothingEnabled = true;

  for (const [type, pcanvas] of Object.entries(previewCanvases)) {
    pcanvas.width = pcanvas.clientWidth * dpr;
    pcanvas.height = pcanvas.clientHeight * dpr;
    const pctx = pcanvas.getContext('2d');
    pctx.scale(dpr, dpr);
    pctx.imageSmoothingEnabled = true;
    drawCarPreview(pctx, pcanvas.clientWidth, pcanvas.clientHeight, CAR_SPECS[type].color, type);
  }
}

function spawnPlayerCar() {
  const spec = CAR_SPECS[selectedCarType];
  playerCar = new Car(1200, 300, 0, spec, selectedCarType, true);
  allCars = [playerCar, ...aiCars];
}

function respawnPlayerCar() {
  playerCar.x = 1200;
  playerCar.y = 300;
  playerCar.angle = 0;
  playerCar.velX = 0;
  playerCar.velY = 0;
  playerCar.angularVel = 0;
  playerCar.gear = 1;
  playerCar.rpm = 800;
  playerCar.throttle = 0;
  playerCar.brake = 0;
  playerCar.health = 100;
  playerCar.fuel = 100;
  currentLapStartTime = performance.now();
  currentCheckpoint = 0;
  checkpointsPassed = 0;
}

function spawnAICars() {
  const types = ['rally', 'drift', 'buggy', 'truck', 'formula'];
  const positions = [
    { x: 1150, y: 300 },
    { x: 1250, y: 300 },
    { x: 1200, y: 350 },
    { x: 1100, y: 350 }
  ];
  for (let i = 0; i < MAX_AI_CARS; i++) {
    const type = types[i % types.length];
    const spec = CAR_SPECS[type];
    const pos = positions[i];
    const car = new Car(pos.x, pos.y, Math.random() * Math.PI * 2, spec, type, false);
    car.setDifficulty(aiDifficulty);
    aiCars.push(car);
    allCars.push(car);
  }
}

function gameLoop(time) {
  if (!paused) {
    const dt = Math.min((time - lastTime) / 1000, 1/30);
    lastTime = time;
    update(dt);
  } else {
    lastTime = time;
  }
  render();
  requestAnimationFrame(gameLoop);
}

function update(dt) {
  updateInput();
  updateCamera(dt);

  for (const car of allCars) {
    car.update(dt);
  }

  handleCollisions();
  updateParticles(dt);
  updateTireMarks(dt);
  updateHUD();
  updateTelemetry();
  updateMinimap();
  updateCompass();
  checkCheckpoints();
  updateQuadTree();
}

function updateInput() {
  input.throttle = (keys['KeyW'] || keys['ArrowUp']) ? 1 : 0;
  input.brake = (keys['KeyS'] || keys['ArrowDown']) ? 1 : 0;
  input.steer = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) input.steer -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) input.steer += 1;
  input.steer *= steerSensitivity;
  input.handbrake = keys['Space'];
  input.boost = keys['ShiftLeft'] || keys['ShiftRight'];

  if (playerCar) {
    playerCar.setInput(input);
  }
}

function updateCamera(dt) {
  if (!playerCar) return;

  const targetX = playerCar.x - canvasWidth / 2 / cameraZoom;
  const targetY = playerCar.y - canvasHeight / 2 / cameraZoom;

  worldOffsetX += (targetX - worldOffsetX) * cameraLerp;
  worldOffsetY += (targetY - worldOffsetY) * cameraLerp;

  cameraZoom += (cameraTargetZoom - cameraZoom) * 0.15;

  const margin = 200 / cameraZoom;
  worldOffsetX = Math.max(-margin, Math.min(WORLD_SIZE - canvasWidth / cameraZoom + margin, worldOffsetX));
  worldOffsetY = Math.max(-margin, Math.min(WORLD_SIZE - canvasHeight / cameraZoom + margin, worldOffsetY));
}

function handleCollisions() {
  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  for (let i = 0; i < allCars.length; i++) {
    const carA = allCars[i];
    const gx = Math.floor(carA.x / CELL_SIZE);
    const gy = Math.floor(carA.y / CELL_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= cols) continue;
        for (let j = i + 1; j < allCars.length; j++) {
          const carB = allCars[j];
          const dx2 = carB.x - carA.x;
          const dy2 = carB.y - carA.y;
          const dist2 = dx2 * dx2 + dy2 * dy2;
          const minDist = (carA.width + carB.width) / 2;
          if (dist2 < minDist * minDist && dist2 > 0.01) {
            const dist = Math.sqrt(dist2);
            const nx2 = dx2 / dist;
            const ny2 = dy2 / dist;
            const overlap = minDist - dist;
            const totalMass = carA.mass + carB.mass;
            carA.x -= nx2 * overlap * (carB.mass / totalMass);
            carA.y -= ny2 * overlap * (carB.mass / totalMass);
            carB.x += nx2 * overlap * (carA.mass / totalMass);
            carB.y += ny2 * overlap * (carA.mass / totalMass);

            const rvx = carB.velX - carA.velX;
            const rvy = carB.velY - carA.velY;
            const velAlongNormal = rvx * nx2 + rvy * ny2;
            if (velAlongNormal > 0) continue;

            const e = 0.3;
            const j = -(1 + e) * velAlongNormal / (1/carA.mass + 1/carB.mass);
            const impulseX = j * nx2;
            const impulseY = j * ny2;
            carA.velX -= impulseX / carA.mass;
            carA.velY -= impulseY / carA.mass;
            carB.velX += impulseX / carB.mass;
            carB.velY += impulseY / carB.mass;

            carA.angularVel += (Math.random() - 0.5) * 2;
            carB.angularVel += (Math.random() - 0.5) * 2;
          }
        }
      }
    }
  }

  for (const car of allCars) {
    if (car.x < 50) { car.x = 50; car.velX = Math.abs(car.velX) * 0.3; }
    if (car.x > WORLD_SIZE - 50) { car.x = WORLD_SIZE - 50; car.velX = -Math.abs(car.velX) * 0.3; }
    if (car.y < 50) { car.y = 50; car.velY = Math.abs(car.velY) * 0.3; }
    if (car.y > WORLD_SIZE - 50) { car.y = WORLD_SIZE - 50; car.velY = -Math.abs(car.velY) * 0.3; }
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.velX * dt;
    p.y += p.velY * dt;
    p.velX *= 0.98;
    p.velY *= 0.98;
    p.alpha = p.life / p.maxLife;
  }

  while (particles.length > MAX_PARTICLES * particleDensity) {
    particles.shift();
  }
}

function updateTireMarks(dt) {
  for (let i = tireMarks.length - 1; i >= 0; i--) {
    const m = tireMarks[i];
    m.life -= dt;
    if (m.life <= 0) {
      tireMarks.splice(i, 1);
    }
  }
  while (tireMarks.length > MAX_TIRE_MARKS) {
    tireMarks.shift();
  }
}

function addTireMark(x, y, angle, intensity, biome) {
  if (intensity < 0.15) return;
  const biomes = Object.values(BIOMES);
  tireMarks.push({
    x, y, angle,
    intensity: Math.min(1, intensity),
    color: biomes[biome].dustColor,
    life: 8 + Math.random() * 4,
    maxLife: 12
  });
}

function addDustParticles(x, y, angle, speed, biome, count) {
  if (count <= 0) return;
  const biomes = Object.values(BIOMES);
  const color = biomes[biome].dustColor;
  for (let i = 0; i < count * particleDensity; i++) {
    const spread = (Math.random() - 0.5) * 0.8;
    const pAngle = angle + spread + Math.PI;
    const pSpeed = speed * (0.3 + Math.random() * 0.5);
    particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 20,
      velX: Math.cos(pAngle) * pSpeed,
      velY: Math.sin(pAngle) * pSpeed,
      size: 2 + Math.random() * 4,
      color: color,
      alpha: 0.6,
      life: 0.5 + Math.random() * 1.0,
      maxLife: 1.5
    });
  }
}

function checkCheckpoints() {
  if (!playerCar) return;
  const cp = CHECKPOINTS[currentCheckpoint];
  const dx = playerCar.x - cp.x;
  const dy = playerCar.y - cp.y;
  if (dx * dx + dy * dy < cp.r * cp.r) {
    currentCheckpoint = (currentCheckpoint + 1) % CHECKPOINTS.length;
    checkpointsPassed++;
    if (currentCheckpoint === 0 && checkpointsPassed > 0) {
      const lapTime = (performance.now() - currentLapStartTime) / 1000;
      lastLapTime = lapTime;
      if (lapTime < bestLapTime) bestLapTime = lapTime;
      lapCount++;
      currentLapStartTime = performance.now();
      addDustParticles(playerCar.x, playerCar.y, playerCar.angle, 20, getBiomeAt(playerCar.x, playerCar.y), 30);
    }
  }
}

function updateQuadTree() {
  quadtree = new QuadTree(0, 0, WORLD_SIZE, WORLD_SIZE, 4);
  for (const car of allCars) {
    quadtree.insert(car);
  }
}

function render() {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  ctx.translate(-worldOffsetX * cameraZoom, -worldOffsetY * cameraZoom);
  ctx.scale(cameraZoom, cameraZoom);
  if (cameraAngle !== 0) {
    ctx.translate(playerCar.x, playerCar.y);
    ctx.rotate(cameraAngle);
    ctx.translate(-playerCar.x, -playerCar.y);
  }

  renderTerrain();
  renderTireMarks();
  renderParticles();
  renderCars();
  renderCheckpoints();

  ctx.restore();
}

function renderTerrain() {
  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const rows = Math.ceil(WORLD_SIZE / CELL_SIZE);

  const startX = Math.max(0, Math.floor(worldOffsetX / CELL_SIZE) - 1);
  const endX = Math.min(cols, Math.ceil((worldOffsetX + canvasWidth / cameraZoom) / CELL_SIZE) + 1);
  const startY = Math.max(0, Math.floor(worldOffsetY / CELL_SIZE) - 1);
  const endY = Math.min(rows, Math.ceil((worldOffsetY + canvasHeight / cameraZoom) / CELL_SIZE) + 1);

  const biomes = Object.values(BIOMES);

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const biome = terrainGrid[y * cols + x];
      const b = biomes[biome];
      const wx = x * CELL_SIZE;
      const wy = y * CELL_SIZE;
      const noise = biomeNoise[y * cols + x] / 255 * 2 - 1;

      ctx.fillStyle = b.color;
      ctx.fillRect(wx, wy, CELL_SIZE, CELL_SIZE);

      if (noise > 0.5) {
        ctx.fillStyle = lightenColor(b.color, 10);
        ctx.fillRect(wx + 2, wy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      } else if (noise < -0.5) {
        ctx.fillStyle = darkenColor(b.color, 10);
        ctx.fillRect(wx + 2, wy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      }

      if (biome === 0) {
        ctx.strokeStyle = '#2a2f36';
        ctx.lineWidth = 1;
        if (x % 4 === 0) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx, wy + CELL_SIZE);
          ctx.stroke();
        }
        if (y % 4 === 0) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + CELL_SIZE, wy);
          ctx.stroke();
        }
      }
    }
  }

  ctx.strokeStyle = '#3d444d';
  ctx.lineWidth = 2;
  ctx.setLineDash([20, 15]);
  const cx = WORLD_SIZE / 2;
  const cy = WORLD_SIZE / 2;
  const radius = 300;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function renderTireMarks() {
  for (const m of tireMarks) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.globalAlpha = m.intensity * 0.4 * (m.life / m.maxLife);
    ctx.fillStyle = m.color;
    ctx.fillRect(-12, -2, 24, 4);
    ctx.restore();
  }
}

function renderParticles() {
  for (const p of particles) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function renderCars() {
  for (const car of allCars) {
    if (car === playerCar) continue;
    renderCar(car);
  }
  if (playerCar) renderCar(playerCar);
}

function renderCar(car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const spec = car.spec;
  const sprite = carSprites[car.type];
  const w = spec.wheelbase * 40;
  const h = spec.trackWidth * 55;

  ctx.drawImage(sprite, -w/2, -h/2, w, h);

  if (car === playerCar) {
    ctx.strokeStyle = 'rgba(88,166,255,0.6)';
    ctx.lineWidth = 3 / cameraZoom;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(w, h) * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function renderCheckpoints() {
  ctx.strokeStyle = 'rgba(88,166,255,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    const cp = CHECKPOINTS[i];
    ctx.globalAlpha = i === currentCheckpoint ? 1 : 0.3;
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, cp.r, 0, Math.PI * 2);
    ctx.stroke();
    if (i === currentCheckpoint) {
      ctx.fillStyle = 'rgba(88,166,255,0.15)';
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function renderCarWithSprite(ctx, car, w, h) {
  const sprite = carSprites[car.type];
  ctx.drawImage(sprite, -w/2, -h/2, w, h);
}

function updateHUD() {
  if (!playerCar) return;

  const speed = Math.hypot(playerCar.velX, playerCar.velY) * 3.6;
  hudSpeed.textContent = `${Math.round(speed)} km/h`;
  hudRpm.textContent = Math.round(playerCar.rpm);
  hudGear.textContent = playerCar.gear === 0 ? 'R' : playerCar.gear === -1 ? 'N' : playerCar.gear;
  hudSurface.textContent = getBiomeNameAt(playerCar.x, playerCar.y);
  hudLap.textContent = lapCount;
  hudBestLap.textContent = bestLapTime === Infinity ? '--:--.---' : formatTime(bestLapTime);
  const pos = calculatePosition();
  hudPosition.textContent = `${pos}/${allCars.length}`;

  const speedVal = hudSpeed;
  speedVal.classList.remove('warn', 'danger', 'ok');
  if (speed > playerCar.spec.topSpeed * 0.9) speedVal.classList.add('danger');
  else if (speed > playerCar.spec.topSpeed * 0.7) speedVal.classList.add('warn');
  else speedVal.classList.add('ok');
}

function updateTelemetry() {
  if (!playerCar || !showTelemetry) return;

  teleEngineTemp.textContent = `${Math.round(90 + playerCar.throttle * 30)}°C`;
  teleThrottle.textContent = `${Math.round(playerCar.throttle * 100)}%`;
  teleBrake.textContent = `${Math.round(playerCar.brake * 100)}%`;
  teleClutch.textContent = `${Math.round(playerCar.clutch * 100)}%`;
  teleBoost.textContent = `${Math.round(playerCar.boost * 100)}%`;
  teleChassisHealth.textContent = `${Math.round(playerCar.health)}%`;
  teleWeight.textContent = `${playerCar.spec.mass.toFixed(1)}t`;
  teleRoll.textContent = `${playerCar.roll.toFixed(1)}°`;
  telePitch.textContent = `${playerCar.pitch.toFixed(1)}°`;
  teleYaw.textContent = `${playerCar.yawRate.toFixed(1)}°/s`;
  teleTireTemp.textContent = `${Math.round(80 + playerCar.tireTemp)}°C`;
  teleSlipFL.textContent = `${Math.round(playerCar.slipFL * 100)}%`;
  teleSlipFR.textContent = `${Math.round(playerCar.slipFR * 100)}%`;
  teleSlipRL.textContent = `${Math.round(playerCar.slipRL * 100)}%`;
  teleSlipRR.textContent = `${Math.round(playerCar.slipRR * 100)}%`;

  const sessionTime = (performance.now() - sessionStartTime) / 1000;
  teleSessionTime.textContent = formatTime(sessionTime);
  teleCurLap.textContent = formatTime((performance.now() - currentLapStartTime) / 1000);
  teleLastLap.textContent = lastLapTime ? formatTime(lastLapTime) : '--:--.---';
  const delta = lastLapTime && bestLapTime !== Infinity ? lastLapTime - bestLapTime : 0;
  teleDelta.textContent = (delta >= 0 ? '+' : '') + delta.toFixed(3);
  teleFuel.textContent = `${Math.round(playerCar.fuel)}%`;
}

function updateMinimap() {
  if (!showMinimap || !playerCar) return;

  const w = miniMapCanvas.clientWidth;
  const h = miniMapCanvas.clientHeight;
  const scale = Math.min(w, h) / WORLD_SIZE;

  miniMapCtx.save();
  miniMapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  miniMapCtx.clearRect(0, 0, w, h);

  miniMapCtx.scale(scale, scale);

  const cols = Math.ceil(WORLD_SIZE / CELL_SIZE);
  const biomes = Object.values(BIOMES);
  for (let y = 0; y < cols; y += 4) {
    for (let x = 0; x < cols; x += 4) {
      const biome = terrainGrid[y * cols + x];
      miniMapCtx.fillStyle = biomes[biome].color;
      miniMapCtx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE * 4, CELL_SIZE * 4);
    }
  }

  miniMapCtx.strokeStyle = '#3d444d';
  miniMapCtx.lineWidth = 2 / scale;
  miniMapCtx.setLineDash([20/scale, 15/scale]);
  miniMapCtx.beginPath();
  miniMapCtx.arc(WORLD_SIZE/2, WORLD_SIZE/2, 300, 0, Math.PI*2);
  miniMapCtx.stroke();
  miniMapCtx.beginPath();
  miniMapCtx.arc(WORLD_SIZE/2, WORLD_SIZE/2, 180, 0, Math.PI*2);
  miniMapCtx.stroke();
  miniMapCtx.setLineDash([]);

  for (const car of allCars) {
    miniMapCtx.fillStyle = car === playerCar ? '#58a6ff' : '#f85149';
    miniMapCtx.beginPath();
    miniMapCtx.arc(car.x, car.y, 8/scale, 0, Math.PI*2);
    miniMapCtx.fill();
  }

  for (const cp of CHECKPOINTS) {
    miniMapCtx.strokeStyle = 'rgba(88,166,255,0.5)';
    miniMapCtx.lineWidth = 2/scale;
    miniMapCtx.beginPath();
    miniMapCtx.arc(cp.x, cp.y, cp.r, 0, Math.PI*2);
    miniMapCtx.stroke();
  }

  miniMapCtx.restore();
}

function updateCompass() {
  if (!playerCar) return;
  compassNeedle.style.transform = `rotate(${-playerCar.angle}rad)`;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((-playerCar.angle + Math.PI/8) / (Math.PI/4)) % 8;
  compassRose.textContent = dirs[idx < 0 ? idx + 8 : idx];
}

function calculatePosition() {
  if (!playerCar) return 1;
  let pos = 1;
  const playerProgress = lapCount * CHECKPOINTS.length + currentCheckpoint + checkpointsPassed * 0.001;
  for (const car of aiCars) {
    const carProgress = car.lapCount * CHECKPOINTS.length + car.currentCheckpoint;
    if (carProgress > playerProgress) pos++;
  }
  return pos;
}

function formatTime(seconds) {
  if (!isFinite(seconds)) return '--:--.---';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}

class Car {
  constructor(x, y, angle, spec, type, isPlayer) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.spec = spec;
    this.type = type;
    this.isPlayer = isPlayer;
    this.mass = spec.mass * 1000;
    this.wheelbase = spec.wheelbase;
    this.trackWidth = spec.trackWidth;
    this.cogHeight = spec.cogHeight;
    this.maxPower = spec.maxPower * 1000;
    this.maxTorque = spec.maxTorque;
    this.diffLock = spec.diffLock;
    this.tireGrip = spec.tireGrip;

    this.width = spec.wheelbase * 0.7;
    this.length = spec.wheelbase * 1.4;

    this.velX = 0;
    this.velY = 0;
    this.angularVel = 0;

    this.throttle = 0;
    this.brake = 0;
    this.steer = 0;
    this.handbrake = false;
    this.boost = false;

    this.gear = 1;
    this.rpm = 800;
    this.maxRpm = 8500;
    this.gearRatios = [3.5, 2.2, 1.5, 1.1, 0.85];
    this.finalDrive = 3.8;

    this.slipFL = 0;
    this.slipFR = 0;
    this.slipRL = 0;
    this.slipRR = 0;
    this.tireTemp = 0;

    this.roll = 0;
    this.pitch = 0;
    this.yawRate = 0;

    this.clutch = 0;
    this.engineForce = 0;

    this.health = 100;
    this.fuel = 100;

    this.lapCount = 0;
    this.currentCheckpoint = 0;

    this.aiTargetAngle = angle;
    this.aiState = 'wander';
    this.aiTimer = 0;

    this.difficulty = 'Medium';
  }

  setSpec(spec, type) {
    this.spec = spec;
    this.type = type;
    this.mass = spec.mass * 1000;
    this.wheelbase = spec.wheelbase;
    this.trackWidth = spec.trackWidth;
    this.cogHeight = spec.cogHeight;
    this.maxPower = spec.maxPower * 1000;
    this.maxTorque = spec.maxTorque;
    this.diffLock = spec.diffLock;
    this.tireGrip = spec.tireGrip;
    this.width = spec.wheelbase * 0.7;
    this.length = spec.wheelbase * 1.4;
    this.maxRpm = 8500;
  }

  setInput(input) {
    this.throttle = input.throttle;
    this.brake = input.brake;
    this.steer = input.steer;
    this.handbrake = input.handbrake;
    this.boost = input.boost;
  }

  setDifficulty(diff) {
    this.difficulty = diff;
  }

  update(dt) {
    if (this.isPlayer) {
      this.updatePhysics(dt);
      this.updateTransmission(dt);
    } else {
      this.updateAI(dt);
      this.updatePhysics(dt);
      this.updateTransmission(dt);
    }
    this.updateSuspension(dt);
    this.updateTireTemps(dt);
    this.fuel = Math.max(0, this.fuel - dt * 0.02);
  }

  updateAI(dt) {
    this.aiTimer -= dt;

    const targetCp = CHECKPOINTS[this.currentCheckpoint];
    const dx = targetCp.x - this.x;
    const dy = targetCp.y - this.y;
    const distToCp = Math.sqrt(dx * dx + dy * dy);
    const targetAngle = Math.atan2(dy, dx);

    let angleDiff = targetAngle - this.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const speed = Math.hypot(this.velX, this.velY);
    const maxSpeed = this.spec.topSpeed / 3.6 * this.getAISpeedFactor();

    if (this.aiTimer <= 0) {
      this.aiTimer = 1 + Math.random() * 2;
      if (Math.abs(angleDiff) > 0.5 && speed > maxSpeed * 0.5) {
        this.aiState = 'slow';
      } else {
        this.aiState = 'race';
      }
    }

    if (this.aiState === 'slow') {
      this.throttle = 0.3;
      this.brake = 0.4;
    } else {
      this.throttle = 0.9;
      this.brake = 0;
    }

    this.steer = clamp(angleDiff * 2.5 * this.getAISteerFactor(), -1, 1);

    if (distToCp < 60) {
      this.currentCheckpoint = (this.currentCheckpoint + 1) % CHECKPOINTS.length;
      if (this.currentCheckpoint === 0) this.lapCount++;
    }

    for (const other of allCars) {
      if (other === this) continue;
      const odx = other.x - this.x;
      const ody = other.y - this.y;
      const odist = Math.sqrt(odx * odx + ody * ody);
      if (odist < 50 && odist > 0) {
        const avoidAngle = Math.atan2(ody, odx) + Math.PI/2;
        let adiff = avoidAngle - this.angle;
        while (adiff > Math.PI) adiff -= Math.PI * 2;
        while (adiff < -Math.PI) adiff += Math.PI * 2;
        this.steer += clamp(adiff * 1.5, -0.5, 0.5);
      }
    }
  }

  getAISpeedFactor() {
    switch (this.difficulty) {
      case 'Easy': return 0.6;
      case 'Medium': return 0.8;
      case 'Hard': return 0.95;
      case 'Expert': return 1.1;
      default: return 0.8;
    }
  }

  getAISteerFactor() {
    switch (this.difficulty) {
      case 'Easy': return 0.7;
      case 'Medium': return 1.0;
      case 'Hard': return 1.2;
      case 'Expert': return 1.4;
      default: return 1.0;
    }
  }

  updatePhysics(dt) {
    const friction = getFrictionAt(this.x, this.y) * this.tireGrip;
    const biome = getBiomeAt(this.x, this.y);

    const forwardX = Math.cos(this.angle);
    const forwardY = Math.sin(this.angle);
    const rightX = -forwardY;
    const rightY = forwardX;

    const velForward = this.velX * forwardX + this.velY * forwardY;
    const velRight = this.velX * rightX + this.velY * rightY;

    const wheelSpeedFL = velForward - this.angularVel * this.trackWidth / 2;
    const wheelSpeedFR = velForward + this.angularVel * this.trackWidth / 2;
    const wheelSpeedRL = velForward - this.angularVel * this.trackWidth / 2;
    const wheelSpeedRR = velForward + this.angularVel * this.trackWidth / 2;

    const engineTorque = this.getEngineTorque();
    const driveForce = engineTorque * this.gearRatios[Math.max(0, this.gear - 1)] * this.finalDrive * 0.01;

    let brakeForce = this.brake * 8000;
    if (this.handbrake) brakeForce *= 2;

    const drag = velForward * Math.abs(velForward) * 0.3;
    const rollingResistance = velForward * 50;

    const totalLongForce = driveForce - brakeForce * Math.sign(velForward || 1) - drag - rollingResistance;

    const loadTransfer = totalLongForce * this.cogHeight / this.wheelbase;
    const lateralLoadTransfer = this.mass * velRight * this.angularVel * this.cogHeight / this.trackWidth;

    const loadFL = this.mass * 9.81 / 4 - loadTransfer / 2 - lateralLoadTransfer / 2;
    const loadFR = this.mass * 9.81 / 4 - loadTransfer / 2 + lateralLoadTransfer / 2;
    const loadRL = this.mass * 9.81 / 4 + loadTransfer / 2 - lateralLoadTransfer / 2;
    const loadRR = this.mass * 9.81 / 4 + loadTransfer / 2 + lateralLoadTransfer / 2;

    const slipAngleFront = this.steer - Math.atan2(velRight + this.angularVel * this.wheelbase / 2, Math.abs(velForward) + 0.1);
    const slipAngleRear = -Math.atan2(velRight - this.angularVel * this.wheelbase / 2, Math.abs(velForward) + 0.1);

    const corneringStiffness = 15000 * friction;
    const maxLatForce = 9.81 * friction * 0.9;

    let latForceF = corneringStiffness * slipAngleFront;
    let latForceR = corneringStiffness * slipAngleRear;

    latForceF = clamp(latForceF, -maxLatForce * (loadFL + loadFR) / (this.mass * 9.81 / 2), maxLatForce * (loadFL + loadFR) / (this.mass * 9.81 / 2));
    latForceR = clamp(latForceR, -maxLatForce * (loadRL + loadRR) / (this.mass * 9.81 / 2), maxLatForce * (loadRL + loadRR) / (this.mass * 9.81 / 2));

    this.slipFL = Math.abs(slipAngleFront) * (1 - friction * 0.5);
    this.slipFR = Math.abs(slipAngleFront) * (1 - friction * 0.5);
    this.slipRL = Math.abs(slipAngleRear) * (1 - friction * 0.5);
    this.slipRR = Math.abs(slipAngleRear) * (1 - friction * 0.5);

    if (this.handbrake) {
      this.slipRL = this.slipRR = Math.max(this.slipRL, this.slipRR, 0.5);
      latForceR *= 0.3;
    }

    const totalLatForce = latForceF + latForceR;
    const yawMoment = latForceF * this.wheelbase / 2 - latForceR * this.wheelbase / 2;

    const ax = (totalLongForce * forwardX - totalLatForce * rightX) / this.mass;
    const ay = (totalLongForce * forwardY - totalLatForce * rightY) / this.mass;

    this.velX += ax * dt;
    this.velY += ay * dt;
    this.angularVel += yawMoment / (this.mass * (this.wheelbase * this.wheelbase + this.trackWidth * this.trackWidth) / 6) * dt;

    this.angularVel *= 0.98;

    this.x += this.velX * dt;
    this.y += this.velY * dt;
    this.angle += this.angularVel * dt;

    this.roll = -lateralLoadTransfer / (this.mass * 9.81) * 15;
    this.pitch = -loadTransfer / (this.mass * 9.81) * 10;
    this.yawRate = this.angularVel * 180 / Math.PI;

    if (Math.abs(velRight) > 2 && Math.random() < 0.3 * particleDensity) {
      addDustParticles(this.x + rightX * this.length/2, this.y + rightY * this.length/2, this.angle, Math.abs(velRight), biome, 2);
    }
    if (this.brake > 0.5 && Math.abs(velForward) > 5 && Math.random() < 0.4 * particleDensity) {
      addDustParticles(this.x - forwardX * this.length/2, this.y - forwardY * this.length/2, this.angle, Math.abs(velForward), biome, 3);
    }
    if ((this.slipFL > 0.2 || this.slipFR > 0.2 || this.slipRL > 0.2 || this.slipRR > 0.2) && Math.random() < 0.2 * particleDensity) {
      addTireMark(this.x, this.y, this.angle, Math.max(this.slipFL, this.slipFR, this.slipRL, this.slipRR), biome);
      addDustParticles(this.x, this.y, this.angle, Math.abs(velForward), biome, 1);
    }
  }

  getEngineTorque() {
    const rpmRatio = this.rpm / this.maxRpm;
    let torqueCurve = 0;
    if (rpmRatio < 0.3) torqueCurve = rpmRatio / 0.3 * 0.6;
    else if (rpmRatio < 0.8) torqueCurve = 0.6 + (rpmRatio - 0.3) / 0.5 * 0.4;
    else torqueCurve = 1.0 - (rpmRatio - 0.8) / 0.2 * 0.3;

    return this.maxTorque * torqueCurve * this.throttle * (this.boost ? 1.3 : 1.0) * this.clutch;
  }

  updateTransmission(dt) {
    const speed = Math.hypot(this.velX, this.velY);
    const wheelRpm = speed * 60 / (2 * Math.PI * 0.15) * this.finalDrive;
    const targetRpm = wheelRpm * this.gearRatios[Math.max(0, this.gear - 1)];

    if (this.gear > 0) {
      this.rpm += (targetRpm - this.rpm) * dt * 10;
      this.rpm = clamp(this.rpm, 800, this.maxRpm);
    } else {
      this.rpm = 800 + this.throttle * 2000;
    }

    this.clutch = this.gear === 0 ? 0.3 : 1.0;

    if (this.isPlayer) {
      if (this.rpm > this.maxRpm * 0.9 && this.gear < this.gearRatios.length && this.throttle > 0.5) {
        this.gear++;
        this.clutch = 0.2;
      } else if (this.rpm < this.maxRpm * 0.3 && this.gear > 1) {
        this.gear--;
        this.clutch = 0.2;
      }
    } else {
      if (this.rpm > this.maxRpm * 0.85 && this.gear < this.gearRatios.length) this.gear++;
      else if (this.rpm < this.maxRpm * 0.25 && this.gear > 1) this.gear--;
    }
  }

  updateSuspension(dt) {
    const biome = getBiomeAt(this.x, this.y);
    const roughness = biome === 0 ? 0.02 : biome === 1 ? 0.1 : 0.15;
    this.roll += (this.roll - this.roll) * 0.1;
    this.pitch += (this.pitch - this.pitch) * 0.1;
  }

  updateTireTemps(dt) {
    const avgSlip = (this.slipFL + this.slipFR + this.slipRL + this.slipRR) / 4;
    this.tireTemp += (avgSlip * 100 - this.tireTemp) * dt * 0.5;
    this.tireTemp = clamp(this.tireTemp, 0, 120);
  }
}

class QuadTree {
  constructor(x, y, w, h, maxObjects, maxLevels, level) {
    this.bounds = { x, y, w, h };
    this.maxObjects = maxObjects || 4;
    this.maxLevels = maxLevels || 4;
    this.level = level || 0;
    this.objects = [];
    this.nodes = [];
  }

  insert(obj) {
    if (this.nodes.length > 0) {
      const index = this.getIndex(obj);
      if (index !== -1) {
        this.nodes[index].insert(obj);
        return;
      }
    }
    this.objects.push(obj);
    if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
      if (this.nodes.length === 0) this.split();
      let i = 0;
      while (i < this.objects.length) {
        const index = this.getIndex(this.objects[i]);
        if (index !== -1) {
          this.nodes[index].insert(this.objects.splice(i, 1)[0]);
        } else i++;
      }
    }
  }

  split() {
    const subW = this.bounds.w / 2;
    const subH = this.bounds.h / 2;
    this.nodes[0] = new QuadTree(this.bounds.x + subW, this.bounds.y, subW, subH, this.maxObjects, this.maxLevels, this.level + 1);
    this.nodes[1] = new QuadTree(this.bounds.x, this.bounds.y, subW, subH, this.maxObjects, this.maxLevels, this.level + 1);
    this.nodes[2] = new QuadTree(this.bounds.x, this.bounds.y + subH, subW, subH, this.maxObjects, this.maxLevels, this.level + 1);
    this.nodes[3] = new QuadTree(this.bounds.x + subW, this.bounds.y + subH, subW, subH, this.maxObjects, this.maxLevels, this.level + 1);
  }

  getIndex(obj) {
    const verticalMidpoint = this.bounds.x + this.bounds.w / 2;
    const horizontalMidpoint = this.bounds.y + this.bounds.h / 2;
    const topQuadrant = obj.y < horizontalMidpoint;
    const bottomQuadrant = obj.y > horizontalMidpoint;
    const leftQuadrant = obj.x < verticalMidpoint;
    const rightQuadrant = obj.x > verticalMidpoint;

    if (topQuadrant) {
      if (leftQuadrant) return 1;
      else if (rightQuadrant) return 0;
    } else if (bottomQuadrant) {
      if (leftQuadrant) return 2;
      else if (rightQuadrant) return 3;
    }
    return -1;
  }

  retrieve(obj, returnObjects) {
    const index = this.getIndex(obj);
    if (index !== -1 && this.nodes.length > 0) {
      this.nodes[index].retrieve(obj, returnObjects);
    }
    returnObjects.push(...this.objects);
    return returnObjects;
  }
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

init();

})();
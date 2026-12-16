// Avatar Studio — real-time camera mocap avatar.
// Tracking: MediaPipe Pose Landmarker (lite), reused from Orbit Shift.
// Avatar: built-in mannequin by default; optional VRM (sample or user file).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const $ = s => document.querySelector(s);
const stage = $('#stage'), canvas = $('#gl'), video = $('#cam');
const statusDot = $('#statusDot'), statusText = $('#statusText');
const SAMPLE_VRM = 'https://pixiv.github.io/three-vrm/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm';

// ---------- status ----------
function setStatus(text, kind = '') {
  statusText.textContent = text;
  statusDot.className = 'dot' + (kind ? ' ' + kind : '');
}

// ---------- three.js scene ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2438, 1.15));
const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(1.6, 2.6, 2.4); scene.add(key);
const rim = new THREE.DirectionalLight(0x7dffeb, 1.1); rim.position.set(-2.2, 1.6, -1.6); scene.add(rim);
const fill = new THREE.DirectionalLight(0x8b7bff, 0.55); fill.position.set(-1.8, 0.8, 2.2); scene.add(fill);

function gradientTexture(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const studioBg = gradientTexture('#232040', '#0a0a14');
let videoTexture = null;

function setBackground(mode) {
  stage.classList.toggle('checker', mode === 'transparent');
  renderer.setClearAlpha(mode === 'transparent' ? 0 : 1);
  if (mode === 'studio') scene.background = studioBg;
  else if (mode === 'transparent') scene.background = null;
  else if (mode === 'chroma') scene.background = new THREE.Color(0x00b140);
  else if (mode === 'dark') scene.background = new THREE.Color(0x101018);
  else if (mode === 'light') scene.background = new THREE.Color(0xf2f0ea);
  else if (mode === 'camera') {
    if (!videoTexture) { videoTexture = new THREE.VideoTexture(video); videoTexture.colorSpace = THREE.SRGBColorSpace; }
    scene.background = videoTexture;
  }
}
setBackground('studio');

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Portrait phones: pull back so head + hips fit. Desktop: closer framing.
  const portrait = camera.aspect < 0.85;
  camera.position.set(0, portrait ? 1.32 : 1.28, portrait ? 3.6 : 3.0);
  camera.lookAt(0, 1.02, 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- mannequin avatar (default, zero download) ----------
const MAT = {
  body: new THREE.MeshStandardMaterial({ color: 0xe8e4f5, roughness: 0.42, metalness: 0.08 }),
  suit: new THREE.MeshStandardMaterial({ color: 0x3a3560, roughness: 0.55, metalness: 0.1 }),
  accent: new THREE.MeshStandardMaterial({ color: 0x123b36, emissive: 0x2ee6c8, emissiveIntensity: 0.9, roughness: 0.4 }),
  visor: new THREE.MeshStandardMaterial({ color: 0x14142a, roughness: 0.18, metalness: 0.55 }),
};
function joint(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
}
function limb(parent, to, radius, mat) {
  const dir = new THREE.Vector3(...to), len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.01, len - radius * 1.2), 6, 14), mat);
  mesh.position.copy(dir).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  parent.add(mesh); return mesh;
}
function ball(parent, r, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
  m.position.set(x, y, z); parent.add(m); return m;
}
function buildMannequin() {
  const root = new THREE.Group();
  const hips = joint(root, 0, 0.98, 0);
  const pelvis = ball(hips, 0.155, MAT.suit); pelvis.scale.set(1.15, 0.78, 0.85);
  const spine = joint(hips, 0, 0.15, 0);
  const belly = ball(spine, 0.145, MAT.body, 0, 0.05, 0); belly.scale.set(1.02, 1.05, 0.8);
  const chest = joint(spine, 0, 0.17, 0);
  const torso = ball(chest, 0.175, MAT.body, 0, 0.07, 0); torso.scale.set(1.22, 1.02, 0.82);
  ball(chest, 0.045, MAT.accent, 0, 0.1, 0.135); // chest light
  const neck = joint(chest, 0, 0.24, 0);
  limb(neck, [0, 0.09, 0], 0.045, MAT.body);
  const head = joint(neck, 0, 0.1, 0);
  const skull = ball(head, 0.125, MAT.body, 0, 0.09, 0); skull.scale.set(0.92, 1.08, 0.98);
  const visor = ball(head, 0.108, MAT.visor, 0, 0.1, 0.045); visor.scale.set(0.88, 0.62, 0.82);
  ball(head, 0.02, MAT.accent, -0.045, 0.105, 0.128);
  ball(head, 0.02, MAT.accent, 0.045, 0.105, 0.128);
  const bones = { hips, spine, chest, neck, head };
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1; // avatar left = +X (faces viewer)
    const shoulder = joint(chest, s * 0.2, 0.17, 0);
    ball(shoulder, 0.075, MAT.suit);
    const upperArm = joint(shoulder, 0, 0, 0);
    const elbowPos = [s * 0.23, -0.21, 0];
    limb(upperArm, elbowPos, 0.052, MAT.body);
    const lowerArm = joint(upperArm, ...elbowPos);
    ball(lowerArm, 0.05, MAT.accent);
    const wristPos = [s * 0.2, -0.19, 0.01];
    limb(lowerArm, wristPos, 0.044, MAT.body);
    const hand = joint(lowerArm, ...wristPos);
    ball(hand, 0.055, MAT.suit, s * 0.02, -0.03, 0.01).scale.set(0.8, 1.15, 0.9);
    const upperLeg = joint(hips, s * 0.1, -0.05, 0);
    limb(upperLeg, [0, -0.43, 0], 0.072, MAT.suit);
    const lowerLeg = joint(upperLeg, 0, -0.43, 0);
    ball(lowerLeg, 0.058, MAT.accent);
    limb(lowerLeg, [0, -0.43, 0], 0.055, MAT.body);
    const foot = joint(lowerLeg, 0, -0.43, 0);
    const shoe = ball(foot, 0.07, MAT.suit, 0, -0.035, 0.05); shoe.scale.set(0.85, 0.55, 1.7);
    bones['shoulder' + side] = shoulder;
    bones['upperArm' + side] = upperArm;
    bones['lowerArm' + side] = lowerArm;
    bones['hand' + side] = hand;
    bones['upperLeg' + side] = upperLeg;
    bones['lowerLeg' + side] = lowerLeg;
    bones['foot' + side] = foot;
  }
  return { root, bones, vrm: null };
}

// ---------- avatar state + retargeting ----------
let avatar = buildMannequin();
scene.add(avatar.root);
let rig = [];        // ordered bone drivers, parents first
let mirror = true;
let calib = new Map(); // bone name -> Quaternion correction

const LM = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16,
  ixL: 19, ixR: 20, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankL: 27, ankR: 28 };

// Bone driver table. `from`/`to` are landmark keys on the PERSON's side;
// mirror mode swaps sides so the avatar moves like your reflection.
function driverTable() {
  const A = mirror ? 'R' : 'L', B = mirror ? 'L' : 'R'; // person side driving avatar L / R
  return [
    { name: 'hips',     from: null,        to: null,        kind: 'up', weight: 0.45 },
    { name: 'spine',    from: null,        to: null,        kind: 'up', weight: 0.55 },
    { name: 'chest',    from: null,        to: null,        kind: 'up', weight: 0.8 },
    { name: 'upperArmL', from: 'sh' + A,  to: 'el' + A },
    { name: 'lowerArmL', from: 'el' + A,  to: 'wr' + A },
    { name: 'handL',     from: 'wr' + A,  to: 'ix' + A },
    { name: 'upperArmR', from: 'sh' + B,  to: 'el' + B },
    { name: 'lowerArmR', from: 'el' + B,  to: 'wr' + B },
    { name: 'handR',     from: 'wr' + B,  to: 'ix' + B },
    { name: 'upperLegL', from: 'hip' + A, to: 'knee' + A, legs: true },
    { name: 'lowerLegL', from: 'knee' + A, to: 'ank' + A, legs: true },
    { name: 'upperLegR', from: 'hip' + B, to: 'knee' + B, legs: true },
    { name: 'lowerLegR', from: 'knee' + B, to: 'ank' + B, legs: true },
  ];
}
const CHILD = { hips: 'spine', spine: 'chest', chest: 'neck', neck: 'head',
  upperArmL: 'lowerArmL', lowerArmL: 'handL', upperArmR: 'lowerArmR', lowerArmR: 'handR',
  upperLegL: 'lowerLegL', lowerLegL: 'footL', upperLegR: 'lowerLegR', lowerLegR: 'footR' };

function buildRig() {
  avatar.root.updateMatrixWorld(true);
  rig = driverTable().filter(d => avatar.bones[d.name] && avatar.bones[CHILD[d.name]]).map(d => {
    const node = avatar.bones[d.name], child = avatar.bones[CHILD[d.name]];
    const nodePos = node.getWorldPosition(new THREE.Vector3());
    const childPos = child.getWorldPosition(new THREE.Vector3());
    return { ...d, node,
      restDir: childPos.sub(nodePos).normalize(),
      restWorld: node.getWorldQuaternion(new THREE.Quaternion()),
      restLocal: node.quaternion.clone() };
  });
  // head/neck handled separately; capture their rest too
  for (const name of ['neck', 'head']) {
    const node = avatar.bones[name];
    if (node) rig.push({ name, kind: 'head', node, restLocal: node.quaternion.clone(),
      restWorld: node.getWorldQuaternion(new THREE.Quaternion()) });
  }
}
buildRig();

// One Euro filter — kills jitter, stays responsive on fast moves.
class OneEuro {
  constructor(minCutoff = 1.4, beta = 0.9) { this.minCutoff = minCutoff; this.beta = beta; this.x = null; this.dx = 0; this.t = 0; }
  alpha(cutoff, dt) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  filter(x, t) {
    if (this.x === null) { this.x = x; this.t = t; return x; }
    const dt = Math.max(1e-3, (t - this.t) / 1000); this.t = t;
    const dx = (x - this.x) / dt;
    this.dx += this.alpha(1.0, dt) * (dx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += this.alpha(cutoff, dt) * (x - this.x);
    return this.x;
  }
}
const filters = Array.from({ length: 33 }, () => [new OneEuro(), new OneEuro(), new OneEuro()]);
let smoothLM = null; // smoothed landmarks in avatar space

function toAvatarSpace(p) {
  return new THREE.Vector3((p.x - 0.5) * (mirror ? 1 : -1), -(p.y - 0.5), -p.z * 0.55);
}
function smoothLandmarks(raw, now) {
  if (!smoothLM) smoothLM = raw.map(p => toAvatarSpace(p));
  raw.forEach((p, i) => {
    const v = toAvatarSpace(p), f = filters[i];
    smoothLM[i].set(f[0].filter(v.x, now), f[1].filter(v.y, now), f[2].filter(v.z, now));
  });
  return smoothLM;
}

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();

function aimBone(d, targetDir, slerpK) {
  // calibration correction: at the calibrated pose the avatar sits at rest
  const corr = calib.get(d.name);
  _v3.copy(targetDir);
  if (corr) _v3.applyQuaternion(_q3.copy(corr).invert());
  _q1.setFromUnitVectors(d.restDir, _v3.normalize());          // world-space aim delta
  if (d.weight && d.weight < 1) _q1.slerp(new THREE.Quaternion(), 1 - d.weight);
  _q2.copy(_q1).multiply(d.restWorld);                          // desired world quaternion
  const parentWorld = d.node.parent.getWorldQuaternion(new THREE.Quaternion());
  _q2.premultiply(parentWorld.invert());                        // -> local
  d.node.quaternion.slerp(_q2, slerpK);
  d.node.updateMatrixWorld(true);
}

let tracking = false, lastSeen = -Infinity;
function poseAvatar(lm, raw, now, dt) {
  const k = 1 - Math.exp(-dt * 18); // rotation smoothing
  const hipC = _v1.copy(lm[LM.hipL]).add(lm[LM.hipR]).multiplyScalar(0.5).clone();
  const shC = _v2.copy(lm[LM.shL]).add(lm[LM.shR]).multiplyScalar(0.5).clone();
  const upDir = shC.sub(hipC).normalize();
  for (const d of rig) {
    if (d.kind === 'head') continue;
    if (d.kind === 'up') { aimBone(d, upDir, k); continue; }
    const a = lm[LM[d.from]], b = lm[LM[d.to]];
    const vis = Math.min(raw[LM[d.from]].visibility ?? 1, raw[LM[d.to]].visibility ?? 1);
    if (d.legs && vis < 0.5) { d.node.quaternion.slerp(d.restLocal, k * 0.6); d.node.updateMatrixWorld(true); continue; }
    aimBone(d, _v3.copy(b).sub(a).normalize(), k);
  }
  // head: yaw/pitch/roll from nose vs ears + shoulder line
  const head = rig.find(d => d.name === 'head'), neck = rig.find(d => d.name === 'neck');
  if (head) {
    const earMid = lm[LM.earL].clone().add(lm[LM.earR]).multiplyScalar(0.5);
    const earDist = Math.max(0.03, lm[LM.earL].distanceTo(lm[LM.earR]));
    const nose = lm[LM.nose];
    const yaw = THREE.MathUtils.clamp(Math.atan2(nose.x - earMid.x, earDist) * 0.9, -0.85, 0.85);
    const pitch = THREE.MathUtils.clamp(Math.atan2(earMid.y - nose.y, earDist) * 0.55 - 0.12, -0.55, 0.6);
    const shLine = lm[LM.shR].clone().sub(lm[LM.shL]);
    const roll = THREE.MathUtils.clamp(Math.atan2(shLine.y, Math.abs(shLine.x)) * (mirror ? 1 : -1), -0.5, 0.5);
    const e = new THREE.Euler(pitch, yaw, roll, 'YXZ');
    _q1.setFromEuler(e);
    if (neck) { _q2.identity().slerp(_q1, 0.35); neck.node.quaternion.slerp(_q2.multiply(neck.restLocal), k); neck.node.updateMatrixWorld(true); }
    _q2.identity().slerp(_q1, 0.75);
    head.node.quaternion.slerp(_q2.multiply(head.restLocal), k);
    head.node.updateMatrixWorld(true);
  }
  // gentle root sway from hips
  avatar.root.position.x += ((hipC.x * 0.55) - avatar.root.position.x) * k;
  avatar.root.position.y += ((hipC.y + 0.28) * 0.35 - avatar.root.position.y) * k * 0.7;
}
function idleAvatar(now, dt) {
  const k = 1 - Math.exp(-dt * 3.5), t = now / 1000;
  for (const d of rig) {
    _q1.setFromEuler(new THREE.Euler(Math.sin(t * 1.4) * (d.name === 'chest' ? 0.03 : 0.008), 0, Math.sin(t * 0.9) * 0.012));
    d.node.quaternion.slerp(_q1.multiply(d.restLocal), k);
    d.node.updateMatrixWorld(true);
  }
  avatar.root.position.x *= 1 - k; avatar.root.position.y *= 1 - k;
}

// ---------- camera + tracking (Orbit Shift pattern) ----------
let stream = null, tracker = null, lastVideoTime = -1, lastDetect = 0, latestRaw = null;
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Open this page in Safari/Chrome over HTTPS to use the camera.');
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
  const { FilesetResolver, PoseLandmarker } = await import('../orbit-shift/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks('../orbit-shift/wasm');
  tracker = await PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: '../orbit-shift/pose.task' },
    runningMode: 'VIDEO', numPoses: 1,
  });
}
function detect(now) {
  if (!tracker || video.readyState < 2 || video.currentTime === lastVideoTime) return;
  if (now - lastDetect < 33) return; // ~30 fps detection is plenty
  lastDetect = now; lastVideoTime = video.currentTime;
  const result = tracker.detectForVideo(video, now);
  const raw = result.landmarks?.[0];
  if (raw && (raw[LM.shL].visibility ?? 1) > 0.5 && (raw[LM.shR].visibility ?? 1) > 0.5) {
    latestRaw = raw; lastSeen = now;
    if (!tracking) { tracking = true; setStatus('Tracking you', 'ok'); }
  } else if (tracking && now - lastSeen > 650) {
    tracking = false; latestRaw = null;
    setStatus('Step into frame', 'warn');
  }
}

// ---------- recording ----------
let recorder = null, chunks = [], recordStart = 0, clipUrl = null, clipName = '';
function pickMime() {
  const candidates = [
    ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm;codecs=vp8', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [mime, ext] of candidates)
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(mime)) return { mime, ext };
  return null;
}
const recordBtn = $('#recordBtn'), recordLabel = $('#recordLabel'), downloadBtn = $('#downloadBtn');
recordBtn.onclick = () => {
  if (recorder?.state === 'recording') { recorder.stop(); return; }
  const pick = pickMime();
  if (!pick || !canvas.captureStream) { $('#hint').textContent = 'Recording is not supported in this browser — try Safari 17+ or Chrome.'; return; }
  chunks = [];
  recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: pick.mime, videoBitsPerSecond: 8_000_000 });
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: pick.mime });
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = URL.createObjectURL(blob);
    clipName = `avatar-clip.${pick.ext}`;
    downloadBtn.hidden = false;
    recordBtn.classList.remove('recording'); recordLabel.textContent = 'Record';
    setStatus(tracking ? 'Tracking you' : 'Step into frame', tracking ? 'ok' : 'warn');
    $('#hint').textContent = `Clip ready — ${(blob.size / 1048576).toFixed(1)} MB ${pick.ext.toUpperCase()}. Tap Download clip to save it.`;
  };
  recorder.start(250);
  recordStart = performance.now();
  recordBtn.classList.add('recording'); downloadBtn.hidden = true;
  setStatus('Recording', 'rec');
};
downloadBtn.onclick = () => {
  if (!clipUrl) return;
  const a = document.createElement('a');
  a.href = clipUrl; a.download = clipName; a.click();
};

// ---------- VRM avatars ----------
async function loadVRM(source, label) {
  setStatus(label, 'warn');
  const loader = new GLTFLoader();
  loader.register(parser => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(source);
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error('That file is not a VRM avatar.');
  VRMUtils.rotateVRM0(vrm);
  const h = name => vrm.humanoid.getNormalizedBoneNode(name);
  const bones = {
    hips: h('hips'), spine: h('spine'), chest: h('chest') || h('upperChest') || h('spine'),
    neck: h('neck'), head: h('head'),
    shoulderL: h('leftShoulder'), upperArmL: h('leftUpperArm'), lowerArmL: h('leftLowerArm'), handL: h('leftHand'),
    shoulderR: h('rightShoulder'), upperArmR: h('rightUpperArm'), lowerArmR: h('rightLowerArm'), handR: h('rightHand'),
    upperLegL: h('leftUpperLeg'), lowerLegL: h('leftLowerLeg'), footL: h('leftFoot'),
    upperLegR: h('rightUpperLeg'), lowerLegR: h('rightLowerLeg'), footR: h('rightFoot'),
  };
  scene.remove(avatar.root);
  avatar = { root: vrm.scene, bones, vrm };
  scene.add(avatar.root);
  calib.clear(); buildRig();
  setStatus(tracking ? 'Tracking you' : 'Avatar loaded', 'ok');
}

// ---------- UI wiring ----------
$('#enableBtn').onclick = async () => {
  const btn = $('#enableBtn'), err = $('#startError');
  btn.disabled = true; btn.textContent = 'Starting camera…'; err.textContent = '';
  try {
    setStatus('Loading tracking…', 'warn');
    await startCamera();
    $('#start').hidden = true;
    $('#controls').hidden = false;
    $('#preview').classList.remove('hidden');
    recordBtn.disabled = false;
    setStatus('Step into frame', 'warn');
  } catch (e) {
    console.error(e);
    btn.disabled = false; btn.textContent = 'Enable camera';
    err.textContent = stream
      ? 'Tracking failed to load. Check your connection and reload the page.'
      : 'Camera access was blocked. Allow it in your browser settings, then try again.';
    setStatus('Not started');
  }
};
$('#mirrorBtn').onclick = e => {
  mirror = !mirror;
  e.currentTarget.setAttribute('aria-pressed', mirror);
  smoothLM = null; calib.clear(); buildRig();
};
$('#previewBtn').onclick = e => {
  const p = $('#preview'), show = p.classList.contains('hidden');
  p.classList.toggle('hidden', !show);
  e.currentTarget.setAttribute('aria-pressed', show);
};
$('#bgSelect').onchange = e => setBackground(e.target.value);
$('#calibrateBtn').onclick = () => {
  if (!latestRaw || !smoothLM) { $('#hint').textContent = 'Step into frame first, then calibrate.'; return; }
  calib.clear();
  const hipC = smoothLM[LM.hipL].clone().add(smoothLM[LM.hipR]).multiplyScalar(0.5);
  const shC = smoothLM[LM.shL].clone().add(smoothLM[LM.shR]).multiplyScalar(0.5);
  const upDir = shC.sub(hipC).normalize();
  for (const d of rig) {
    if (d.kind === 'head') continue;
    const dir = d.kind === 'up' ? upDir
      : smoothLM[LM[d.to]].clone().sub(smoothLM[LM[d.from]]).normalize();
    calib.set(d.name, new THREE.Quaternion().setFromUnitVectors(d.restDir, dir));
  }
  $('#hint').textContent = 'Calibrated to your current pose. Recalibrate any time your framing changes.';
};
$('#sampleBtn').onclick = async () => {
  try { await loadVRM(SAMPLE_VRM, 'Downloading sample avatar (11 MB)…'); }
  catch (e) { console.error(e); setStatus('Sample avatar failed to load', 'warn'); }
};
$('#loadBtn').onclick = () => $('#avatarFile').click();
$('#avatarFile').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try { await loadVRM(URL.createObjectURL(file), 'Loading your avatar…'); }
  catch (err) { console.error(err); setStatus('Could not load that .vrm file', 'warn'); }
  e.target.value = '';
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && recorder?.state === 'recording') recorder.stop();
});

// ---------- main loop ----------
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  try { detect(now); } catch (e) { console.error(e); }
  if (tracking && latestRaw) poseAvatar(smoothLandmarks(latestRaw, now), latestRaw, now, dt);
  else idleAvatar(now, dt);
  if (avatar.vrm) avatar.vrm.update(dt);
  if (recorder?.state === 'recording')
    recordLabel.textContent = `Stop · ${Math.floor((now - recordStart) / 1000)}s`;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

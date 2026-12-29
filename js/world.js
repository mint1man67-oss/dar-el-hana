// world.js — بناء المستشفى: حيطة بطبقات، أبواب، بروبس، إضاءة، ديكور متهدّم
import * as THREE from './vendor/three.module.js';
import { PROP_INFO } from './props.js';
import { dressWorld } from './dress.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';

const CELL = 1;
export const WALL_H = 2.8;

/* ---------------- تكسشرز إجرائية ---------------- */
function canvasTex(w, h, draw){
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 1;
  return t;
}
function woodTexture(){
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#6f6049'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++){
      const y = Math.random() * 256;
      const a = 0.04 + Math.random() * 0.10;
      g.strokeStyle = `rgba(46,35,23,${a.toFixed(3)})`;
      g.lineWidth = 0.5 + Math.random() * 1.4;
      g.beginPath();
      for (let x = 0; x <= 256; x += 16){
        const yy = y + Math.sin(x * 0.05 + i) * 2.2 + Math.random() * 1.2;
        if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }
    for (let i = 0; i < 4; i++){
      const cx = Math.random() * 256, cy = Math.random() * 256;
      g.strokeStyle = 'rgba(48,36,24,.16)';
      g.lineWidth = 1;
      for (let r = 3; r < 16; r += 3){ g.beginPath(); g.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2); g.stroke(); }
    }
  });
}
function planarUV(geo, perMeter = 0.85){
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz){ u = x; v = z; }
    else if (nx >= nz){ u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u * perMeter; uv[i * 2 + 1] = v * perMeter;
  }
  return new THREE.BufferAttribute(uv, 2);
}
function stainTexture(){
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++){
      const x = 40 + Math.random() * 176, y = 40 + Math.random() * 176, r = 18 + Math.random() * 64;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(18,16,11,0.9)');
      grd.addColorStop(0.6, 'rgba(26,22,15,0.45)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  });
}
function tapeTexture(){
  return canvasTex(128, 32, (g) => {
    g.fillStyle = '#c9a227'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#1a1a1a';
    for (let i = -32; i < 128; i += 28){ g.save(); g.translate(i, 0); g.rotate(-0.35); g.fillRect(0, -20, 13, 80); g.restore(); }
  });
}
function paperTexture(){
  return canvasTex(128, 160, (g) => {
    g.fillStyle = '#e6dfcd'; g.fillRect(0, 0, 128, 160);
    g.strokeStyle = 'rgba(70,60,45,.35)'; g.lineWidth = 1;
    for (let y = 18; y < 150; y += 9){ g.beginPath(); g.moveTo(10, y); g.lineTo(118, y); g.stroke(); }
    g.fillStyle = 'rgba(120,100,70,.25)'; g.fillRect(0, 0, 128, 6);
  });
}
function signTexture(text, sub){
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#0f3b33'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#d9e6df'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
    g.fillStyle = '#eef6f1';
    g.font = 'bold 58px "Segoe UI",Tahoma,Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.direction = 'rtl';
    g.fillText(text, 256, sub ? 52 : 66);
    if (sub){ g.font = '26px "Segoe UI",Tahoma,Arial'; g.fillStyle = '#a8c4b8'; g.fillText(sub, 256, 98); }
  });
}
function posterTexture(title, lines, tone = 'paper'){
  return canvasTex(256, 340, (g) => {
    g.fillStyle = tone === 'paper' ? '#e9e4d6' : '#13302b';
    g.fillRect(0, 0, 256, 340);
    g.fillStyle = tone === 'paper' ? '#1b3a33' : '#dfe9e3';
    g.font = 'bold 30px "Segoe UI",Tahoma,Arial';
    g.textAlign = 'center'; g.direction = 'rtl';
    g.fillText(title, 128, 62);
    g.strokeStyle = tone === 'paper' ? '#9aa8a0' : '#3f6b60'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(30, 82); g.lineTo(226, 82); g.stroke();
    g.font = '22px "Segoe UI",Tahoma,Arial';
    lines.forEach((l, i) => g.fillText(l, 128, 130 + i * 40));
  });
}
function bloodTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  // رشات صغيرة
  for (let i = 0; i < 26; i++){
    const r = 1.5 + Math.random() * 3.5;
    g.beginPath();
    g.fillStyle = 'rgba(' + (58 + Math.random() * 26) + ',5,7,' + (0.6 + Math.random() * 0.35) + ')';
    g.ellipse(8 + Math.random() * 112, 8 + Math.random() * 112, r, r * (0.7 + Math.random() * 0.8), Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // خطوط بتنزل (دم سايح)
  for (let i = 0; i < 7; i++){
    const x = 20 + Math.random() * 88, y = 20 + Math.random() * 50;
    const h = 18 + Math.random() * 45, w = 2 + Math.random() * 3.5;
    g.fillStyle = 'rgba(' + (52 + Math.random() * 20) + ',4,6,' + (0.55 + Math.random() * 0.3) + ')';
    g.beginPath(); g.ellipse(x, y + h / 2, w, h / 2, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x, y + h, w * 1.8, w * 1.8, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function crackTexture(){
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 7; i++){
      let x = 60 + Math.random() * 136, y = 40 + Math.random() * 176;
      let a = Math.random() * 6.28;
      const w = 1.2 + Math.random() * 1.6;
      g.beginPath(); g.moveTo(x, y);
      g.lineWidth = w; g.strokeStyle = 'rgba(26,22,19,.88)';
      for (let k = 0; k < 7; k++){
        a += (Math.random() - .5) * 1.1;
        x += Math.cos(a) * (10 + Math.random() * 16); y += Math.sin(a) * (10 + Math.random() * 16);
        g.lineTo(x, y);
      }
      g.stroke();
      g.lineWidth = w * 0.5; g.strokeStyle = 'rgba(10,8,7,.55)';
      g.stroke();
    }
  });
}

/* ---------------- خريطة الحيطة ---------------- */
function buildMask(def){
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const a of def.areas){
    minX = Math.min(minX, a.x1); minZ = Math.min(minZ, a.z1);
    maxX = Math.max(maxX, a.x2); maxZ = Math.max(maxZ, a.z2);
  }
  minX = Math.floor(minX) - 1; minZ = Math.floor(minZ) - 1;
  maxX = Math.ceil(maxX) + 1;  maxZ = Math.ceil(maxZ) + 1;
  const W = Math.round(maxX - minX), H = Math.round(maxZ - minZ);
  const walk = new Uint8Array(W * H);
  const mark = (r, v) => {
    for (let i = Math.max(0, Math.floor(r.x1 - minX)); i < Math.min(W, Math.ceil(r.x2 - minX)); i++)
      for (let j = Math.max(0, Math.floor(r.z1 - minZ)); j < Math.min(H, Math.ceil(r.z2 - minZ)); j++)
        walk[j * W + i] = v;
  };
  def.areas.forEach(a => mark(a, 1));
  (def.holes || []).forEach(h => mark(h, 0));
  return { W, H, minX, minZ, walk, bounds: { x1: minX, z1: minZ, x2: maxX, z2: maxZ } };
}

function wallQuads(mask){
  const { W, H, minX, minZ, walk } = mask;
  const quads = [];
  for (let j = 0; j < H; j++){
    for (let i = 0; i < W; i++){
      if (walk[j * W + i]) continue;
      const x0 = minX + i, z0 = minZ + j;
      if (i + 1 < W && walk[j * W + i + 1])       quads.push([x0 + 1, z0, x0 + 1, z0 + 1, 1, 0]);
      if (i - 1 >= 0 && walk[j * W + i - 1])      quads.push([x0, z0 + 1, x0, z0, -1, 0]);
      if (j + 1 < H && walk[(j + 1) * W + i])     quads.push([x0 + 1, z0 + 1, x0, z0 + 1, 0, 1]);
      if (j - 1 >= 0 && walk[(j - 1) * W + i])    quads.push([x0, z0, x0 + 1, z0, 0, -1]);
    }
  }
  return quads;
}

function quadsMesh(quads, mat, y0, y1, off = 0, uScale = 2.4){
  const pos = [], nor = [], uv = [], idx = [];
  let vi = 0;
  for (const [ax, az, bx, bz, nx, nz] of quads){
    const ox = nx * off, oz = nz * off;
    const A = [ax + ox, y0, az + oz], B = [bx + ox, y0, bz + oz];
    const C = [bx + ox, y1, bz + oz], D = [ax + ox, y1, az + oz];
    const len = Math.hypot(bx - ax, bz - az);
    const h = y1 - y0;
    // اتجاه الوش لازم يطابق النورمال
    const e1x = B[0] - A[0], e1z = B[2] - A[2];
    const crx = -e1z * h, crz = e1x * h; // (B-A) x (C-A) للجزء الأفقي
    const flip = (crx * nx + crz * nz) < 0;
    const V = flip ? [A, D, C, B] : [A, B, C, D];
    const UV = flip ? [[0,0],[0,h/uScale],[len/uScale,h/uScale],[len/uScale,0]]
                    : [[0,0],[len/uScale,0],[len/uScale,h/uScale],[0,h/uScale]];
    for (let i = 0; i < 4; i++){
      pos.push(V[i][0], V[i][1], V[i][2]);
      nor.push(nx, 0, nz);
      uv.push(UV[i][0], UV[i][1]);
    }
    idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
    vi += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

function wallColliders(mask){
  const { W, H, minX, minZ, walk } = mask;
  const cols = [];
  const T = 0.34;
  for (let j = 0; j < H; j++){
    for (let i = 0; i < W; i++){
      if (walk[j * W + i]) continue;
      const x0 = minX + i, z0 = minZ + j;
      if (i + 1 < W && walk[j * W + i + 1])    cols.push({ x1: x0 + 1 - T, z1: z0, x2: x0 + 1, z2: z0 + 1 });
      if (i - 1 >= 0 && walk[j * W + i - 1])   cols.push({ x1: x0, z1: z0, x2: x0 + T, z2: z0 + 1 });
      if (j + 1 < H && walk[(j + 1) * W + i])  cols.push({ x1: x0, z1: z0 + 1 - T, x2: x0 + 1, z2: z0 + 1 });
      if (j - 1 >= 0 && walk[(j - 1) * W + i]) cols.push({ x1: x0, z1: z0, x2: x0 + 1, z2: z0 + T });
    }
  }
  return cols;
}

/* ---------------- مواد ---------------- */
function loadTex(loader, url){
  return new Promise(res => {
    loader.load(url, t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 1;
      res(t);
    }, undefined, () => res(null));
  });
}

const PALETTE = {
  clean: { wall: 0xe8ece8, band: 0xdfe6df, bandTile: 0xdfe6df, stripe: 0x2f7a63, skirt: 0x2c3438, floor: 0xcdd2cd, ceil: 0xd2d6d4, door: 0xd8d2c4, amb: 0xbfcede, ambI: 0.34 },
  ward7: { wall: 0xb0b0a4, band: 0x9aa398, bandTile: 0x9aa398, stripe: 0x4a6b58, skirt: 0x2a2e2c, floor: 0x9a9e97, ceil: 0x8a8f8e, door: 0x8a7f6c, amb: 0x8a8074, ambI: 0.16 },
  decay: { wall: 0x7a807a, band: 0x5e665e, bandTile: 0x5e665e, stripe: 0x3a5548, skirt: 0x1d2222, floor: 0x676b64, ceil: 0x4c5252, door: 0x6a6154, amb: 0x5d6a74, ambI: 0.14 },
  garage: { wall: 0x767c82, band: 0x4a5054, bandTile: 0x4a5054, stripe: 0x3a4246, skirt: 0x23282a, floor: 0x4f5459, ceil: 0x3a4043, door: 0x5d6469, amb: 0x55636e, ambI: 0.12 },
};


/* قياس المجسم: عظام + ميش في العالم */
function measureWorld(obj){
  obj.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  obj.traverse(o => {
    if (o.isBone){ box.expandByPoint(v.setFromMatrixPosition(o.matrixWorld)); }
    else if (o.isMesh && o.geometry){
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      box.union(bb);
    }
  });
  return box;
}

export async function buildWorld({ scene, kit, def, quality, audio }){
  const loader = new THREE.TextureLoader();
  const pal = PALETTE[def.variant] || PALETTE.clean;

  const texFloorName = def.variant === 'clean' ? 'concrete034' : 'concrete034';
  const [texWall, texFloor, texBand] = await Promise.all([
    loadTex(loader, 'assets/tex/paintedplaster017.jpg'),
    loadTex(loader, `assets/tex/${texFloorName}.jpg`),
    loadTex(loader, 'assets/tex/concrete034.jpg'),
  ]);

  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ metalness: 0, roughness: 0.85 }, o));
  const matWall = std({ map: texWall, color: pal.wall, roughness: 0.92 });
  const matBand = std({ map: texFloor, color: pal.bandTile || pal.band, roughness: 0.9 });
  const matSkirt = std({ color: pal.skirt, roughness: 0.75 });
  const matFloor = std({ map: texFloor, color: pal.floor, roughness: 0.72 });
  const matCeil  = std({ map: texBand, color: pal.ceil, roughness: 0.95 });
  const matDoor  = std({ map: texWall, color: pal.door, roughness: 0.7 });
  const matFrame = std({ color: 0x3a4247, roughness: 0.5, metalness: 0.35 });
  const matMetal = std({ color: 0x9aa3a8, roughness: 0.35, metalness: 0.6 });
  const matKey   = new THREE.MeshLambertMaterial({ color: 0xd9b23c, emissive: 0x4a3505 });

  const group = new THREE.Group();
  scene.add(group);

  const mask = buildMask(def);
  const b = mask.bounds;
  const quads = wallQuads(mask);

  group.add(quadsMesh(quads, matWall, 0, WALL_H, 0, 2.6));
  group.add(quadsMesh(quads, matBand, 0, 1.32, 0.006, 1.6));
  const matStripe = new THREE.MeshLambertMaterial({ color: pal.stripe || 0x2f7a63 });
  group.add(quadsMesh(quads, matStripe, 1.32, 1.46, 0.009, 2.6));
  group.add(quadsMesh(quads, matSkirt, 0, 0.11, 0.012, 2.6));
  const colliders = wallColliders(mask);

  const fw = b.x2 - b.x1, fd = b.z2 - b.z1;
  const floorGeo = new THREE.PlaneGeometry(fw, fd);
  {
    const uvA = floorGeo.attributes.uv;
    for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) * fw / 3.0, uvA.getY(i) * fd / 3.0);
  }
  const floor = new THREE.Mesh(floorGeo, matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(b.x1 + fw / 2, 0, b.z1 + fd / 2);
  group.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), matCeil);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(b.x1 + fw / 2, WALL_H, b.z1 + fd / 2);
  group.add(ceil);

  const world = {
    scene, group, def, colliders, doors: [], chairs: [], interactables: [], items: [],
    hides: [], lights: [], exits: [], mask, audio, quality,
    time: 0, update: null,
  };

  /* ---------- الأبواب + الحلق ---------- */
  for (const d of (def.doors || [])){
    const w = d.w || 2.0;
    const g = new THREE.Group();
    g.position.set(d.x, 0, d.z);
    g.rotation.y = d.rot;
    group.add(g);

    // حلق معدني (بيتخطى لو فيه مجسم فريم Doorway)
    if (!def.doorwayModel){
      const jamb = new THREE.BoxGeometry(0.09, 2.2, 0.22);
      const j1 = new THREE.Mesh(jamb, matFrame); j1.position.set(-w / 2, 1.1, 0);
      const j2 = new THREE.Mesh(jamb, matFrame); j2.position.set(w / 2, 1.1, 0);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.22), matFrame);
      lintel.position.set(0, 2.2, 0);
      g.add(j1, j2, lintel);
    }

    const panels = [];
    const mkPanel = (hingeSign) => {
      const pivot = new THREE.Group();
      pivot.position.x = hingeSign * w / 2;
      g.add(pivot);
      const pw = d.double ? w / 2 : w;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.04, 2.1, 0.06), matDoor);
      panel.position.set(-hingeSign * pw / 2, 1.05, 0);
      pivot.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), matMetal);
      knob.position.set(-hingeSign * (pw - 0.14), 1.02, 0.05);
      pivot.add(knob);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(pw * 0.42, 0.46),
        new THREE.MeshLambertMaterial({ color: 0x203038, emissive: 0x0a1418 }));
      glass.position.set(-hingeSign * pw / 2, 1.55, 0.041);
      pivot.add(glass);
      panels.push({ pivot, open: 0, hingeSign });
    };
    if (d.double){ mkPanel(1); mkPanel(-1); } else mkPanel(1);

    const hw = Math.abs(Math.cos(d.rot)) * w / 2 + Math.abs(Math.sin(d.rot)) * 0.14;
    const hd = Math.abs(Math.sin(d.rot)) * w / 2 + Math.abs(Math.cos(d.rot)) * 0.14;
    const collider = { x1: d.x - hw, z1: d.z - hd, x2: d.x + hw, z2: d.z + hd };

    const door = {
      id: d.id, x: d.x, z: d.z, rot: d.rot, w, label: d.label || 'باب',
      locked: !!d.locked, key: d.key || null, lockBehind: !!d.lockBehind,
      opened: !!d.opened, panels, collider, blocked: !d.opened, group: g,
      pos: new THREE.Vector3(d.x, 1.1, d.z),
    };
    collider.doorRef = door;
    colliders.push(collider);
    world.doors.push(door);
    world.interactables.push({
      kind: 'door', id: d.id, label: d.label || 'باب', pos: door.pos, door, enabled: true, radius: 2.5,
    });
  }

  /* ---------- فوق الأبواب: سد الفراغ من فوق الفريم للسقف ---------- */
  for (const d of (def.doors || [])){
    const w = (d.w || 1.0) + 0.02;
    const h = WALL_H - 2.1;
    const g2 = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), matWall);
    panel.position.y = 2.1 + h / 2;
    panel.castShadow = true; panel.receiveShadow = true;
    g2.add(panel);
    g2.position.set(d.x, 0, d.z);
    g2.rotation.y = d.rot;
    group.add(g2);
  }

  /* ---------- بروبس ---------------- */
  const addProp = (p) => {
    const info = PROP_INFO[p.n] || { col: false };
    const s = p.s || 1;
    const obj = kit.make(p.n, { x: p.x, z: p.z, y: p.y || 0, rot: p.rot || 0, scale: s });
    if (!obj) return null;
    if (p.tipped){ obj.rotation.z = Math.PI * 0.48; obj.position.y = 0.2; }
    if (p.dead){ obj.traverse(o => { if (o.isMesh && o.material){ const m = o.material.clone(); if (m.color) m.color.multiplyScalar(0.3); if (m.emissive) m.emissive.setHex(0); o.material = m; } }); }
    if (p.broken){
      obj.traverse(o => { if (o.isMesh && o.material && o.geometry && o.geometry.parameters && o.geometry.parameters.width > 0.3){
        const m = o.material.clone(); m.map = crackTexture(); m.color.setHex(0x8b939a); o.material = m;
      }});
    }
    group.add(obj);
    if (info.col && !p.noCol){
      const w = (info.w || 0.6) * s, dd = (info.d || 0.6) * s;
      const c = Math.abs(Math.cos(p.rot || 0)), sn = Math.abs(Math.sin(p.rot || 0));
      const ex = (w * c + dd * sn) / 2, ez = (w * sn + dd * c) / 2;
      colliders.push({ x1: p.x - ex, z1: p.z - ez, x2: p.x + ex, z2: p.z + ez });
    }
    return obj;
  };
  (def.props || []).forEach(addProp);

  /* ---------- مكتب: مجسم Quaternius (CC0) بمقاس حقيقي ---------- */
  /* مدير تحميل: بيبلّغ الواجهة بكام موديل اتحمّل من كام */
  const loadMgr = new THREE.LoadingManager();
  const expectedLoads = 9 + ((def && def.wardBeds) ? def.wardBeds.length : 0) + ((def && def.characters) ? def.characters.length : 0);
  const loadState = { done: 0, total: 0, pct: 0, cur: '', expected: Math.max(1, expectedLoads) };
  const pushLoad = () => {
    loadState.pct = Math.min(0.99, loadState.done / Math.max(loadState.expected, loadState.total, 1));
    if (typeof window.__loadProgress === 'function') window.__loadProgress(loadState.done, loadState.total, loadState.pct, loadState.cur);
  };
  loadMgr.onStart = (url) => { loadState.total++; loadState.cur = String(url).split('/').pop(); pushLoad(); };
  loadMgr.onLoad = () => { loadState.done++; pushLoad(); };
  loadMgr.onError = () => { loadState.done++; pushLoad(); };
  const gltfLoader = new GLTFLoader(loadMgr);
  if (def.desk){
    const D = def.desk;
    const woodTex = woodTexture();
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    const wood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb0a088, roughness: 0.62, metalness: 0.0,
      bumpMap: woodTex, bumpScale: 0.012 });
    let box = null;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/desk.glb');
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (D.h || 0.75) / size0.y;
      model.traverse(o => {
        if (!o.isMesh) return;
        if (!o.geometry.attributes.uv) o.geometry.setAttribute('uv', planarUV(o.geometry));
        o.material = wood;
        o.castShadow = true; o.receiveShadow = true;
      });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(D.x, 0, D.z);
      wrap.rotation.y = D.rot || 0;
      group.add(wrap);
      box = new THREE.Box3().setFromObject(wrap);
      world.desk = { model: wrap, scale: scl, raw: size0.toArray() };
    } catch (e) { console.warn('desk model failed', e && e.message); }
    if (box){
      const sz = new THREE.Vector3(); box.getSize(sz);
      world.desk.top = +box.max.y.toFixed(4);
      world.desk.w = +sz.x.toFixed(4);
      world.desk.h = +sz.y.toFixed(4);
      world.desk.d = +sz.z.toFixed(4);
      const hw = (Math.abs(Math.cos(D.rot || 0)) * sz.x + Math.abs(Math.sin(D.rot || 0)) * sz.z) / 2;
      const hd = (Math.abs(Math.sin(D.rot || 0)) * sz.x + Math.abs(Math.cos(D.rot || 0)) * sz.z) / 2;
      colliders.push({ x1: D.x - hw, z1: D.z - hd, x2: D.x + hw, z2: D.z + hd });
    }
  }

  /* ---------- مكتب المدير: مجسم CMHT Oculus (CC-BY 3.0) ---------- */
  if (def.mgrDesk){
    const D2 = def.mgrDesk;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/mgr-desk.glb');
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (D2.h || 0.75) / size0.y;
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(D2.x, 0, D2.z);
      wrap.rotation.y = D2.rot || 0;
      group.add(wrap);
      const box = new THREE.Box3().setFromObject(wrap);
      const sz = new THREE.Vector3(); box.getSize(sz);
      world.mgrDesk = { x: D2.x, z: D2.z, w: +sz.x.toFixed(3), d: +sz.z.toFixed(3), top: +box.max.y.toFixed(3) };
      const hw = sz.x / 2, hd = sz.z / 2;
      colliders.push({ x1: D2.x - hw, z1: D2.z - hd, x2: D2.x + hw, z2: D2.z + hd });
    } catch (e) { console.warn('manager desk failed', e && e.message); }
  }

  /* ---------- كراسي: مجسمات (CC0 / CC-BY) + مكان الجلوس ---------- */
  // نفس الكود لكل كرسي — أي كرسي في def.chairs بياخد نفس منطق الجلوس
  const chairDefs = def.chairs || (def.chair ? [def.chair] : []);
  for (let ci = 0; ci < chairDefs.length; ci++){
    const C = chairDefs[ci];
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/' + (C.file || 'office-chair.glb'));
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (C.h || 1.10) / size0.y;
      model.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (o.material){
          o.material = o.material.clone();
          o.material.roughness = 0.65; o.material.metalness = 0.05;
        }
      });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(C.x, 0, C.z);
      wrap.rotation.y = C.rot || 0;
      group.add(wrap);
      const box = new THREE.Box3().setFromObject(wrap);
      const sz = new THREE.Vector3(); box.getSize(sz);
      // ارتفاع المقعد = نسبة من ارتفاع المجسم × معامل التكبير
      const seatY = +((C.seatRaw || 0.494) * scl).toFixed(3);
      const data = { model: wrap, scale: scl, w: +sz.x.toFixed(3), h: +sz.y.toFixed(3), d: +sz.z.toFixed(3),
        x: C.x, z: C.z, rot: C.rot || 0, seatY, eye: C.eye || (seatY + 0.68), seatZ: C.seatZ || 0 };
      if (ci === 0) world.chair = data;      // توافق مع الكود القديم
      world.chairs.push(data);
      colliders.push({ x1: C.x - 0.30, z1: C.z - 0.30, x2: C.x + 0.30, z2: C.z + 0.30 });
      world.interactables.push({
        kind: 'chair', id: C.id || ('chair' + (ci + 1)), label: 'اقعد', enabled: true, radius: 1.5,
        pos: new THREE.Vector3(C.x, seatY, C.z), chair: data,
      });
    } catch (e) { console.warn('chair model failed', C.file || 'office-chair.glb', e && e.message); }
  }

  /* ---------- بروبس طبية بالكود (ترولي، حامل محلول، ستارة، كرسي متحرك) ---------- */
  const buildMedical = () => {
    const steel = new THREE.MeshLambertMaterial({ color: 0xaeb6ba });
    const dark = new THREE.MeshLambertMaterial({ color: 0x33393d });
    const cloth = new THREE.MeshLambertMaterial({ color: def.variant === 'clean' ? 0xcfe0d8 : 0x8a8f86, side: THREE.DoubleSide });
    const bagMat = new THREE.MeshLambertMaterial({ color: 0xd8e4ea, transparent: true, opacity: 0.85 });
    const out = {};
    out.ivstand = (x, z) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.7, 6), steel);
      pole.position.y = 0.85; g.add(pole);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 8), dark);
      base.position.y = 0.03; g.add(base);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.05), bagMat);
      bag.position.set(0.07, 1.5, 0); g.add(bag);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 4, 8), steel);
      hook.position.y = 1.68; g.add(hook);
      g.position.set(x, 0, z);
      group.add(g);
      return g;
    };
    out.cart = (x, z, rot) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.42), steel);
      top.position.y = 0.85; g.add(top);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.38), steel);
      shelf.position.y = 0.55; g.add(shelf);
      for (const [dx, dz] of [[-0.25, -0.17], [0.25, -0.17], [-0.25, 0.17], [0.25, 0.17]]){
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 5), steel);
        leg.position.set(dx, 0.43, dz); g.add(leg);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 6), dark);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(dx, 0.04, dz); g.add(wheel);
      }
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.2), new THREE.MeshLambertMaterial({ color: 0x8fa8a2 }));
      tray.position.set(0, 0.9, 0); g.add(tray);
      g.position.set(x, 0, z); g.rotation.y = rot || 0;
      group.add(g);
      colliders.push({ x1: x - 0.3, z1: z - 0.22, x2: x + 0.3, z2: z + 0.22 });
      return g;
    };
    out.curtain = (x, z, rot, len = 1.6) => {
      const g = new THREE.Group();
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 5), steel);
      rail.rotation.z = Math.PI / 2; rail.position.y = 2.05; g.add(rail);
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.55, 4, 1), cloth);
      cl.position.y = 1.25; g.add(cl);
      g.position.set(x, 0, z); g.rotation.y = rot || 0;
      group.add(g);
      return g;
    };
    out.wheelchair = (x, z, rot) => {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), dark);
      seat.position.y = 0.48; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.05), dark);
      back.position.set(0, 0.72, 0.2); g.add(back);
      for (const dx of [-0.26, 0.26]){
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 5, 12), steel);
        w.rotation.y = Math.PI / 2; w.position.set(dx, 0.27, 0.02); g.add(w);
      }
      g.position.set(x, 0, z); g.rotation.y = rot || 0;
      group.add(g);
      return g;
    };
    return out;
  };
  const med = buildMedical();
  for (const m of (def.medical || [])){
    if (m.t === 'iv') med.ivstand(m.x, m.z);
    if (m.t === 'cart') med.cart(m.x, m.z, m.rot);
    if (m.t === 'curtain') med.curtain(m.x, m.z, m.rot, m.len);
    if (m.t === 'chair') med.wheelchair(m.x, m.z, m.rot);
  }

  /* ---------- لافتات و بوسترات ---------- */
  for (const sg of (def.signs || [])){
    const mat = new THREE.MeshBasicMaterial({ map: signTexture(sg.text, sg.sub), transparent: true, side: THREE.FrontSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sg.w, sg.h), mat);
    m.position.set(sg.x, sg.y, sg.z);
    m.rotation.y = sg.rot;
    group.add(m);
  }
  for (const ps of (def.posters || [])){
    const mat = new THREE.MeshLambertMaterial({ map: posterTexture(ps.title, ps.lines || [], ps.tone), emissive: 0x0a0c0b });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ps.w || 0.6, ps.h || 0.8), mat);
    m.position.set(ps.x, ps.y || 1.7, ps.z);
    m.rotation.y = ps.rot;
    group.add(m);
  }

  /* ---------- العناصر (أوراق / أشرطة / مفاتيح) ---------- */
  const paperTex = paperTexture();
  // مفتاح: مجسم jeremy (CC-BY 3.0) — بيتحمّل مرة و يتنسخ
  let keyModel = null, keyBox = null;
  if ((def.items || []).some(i => i.t === 'key')){
    try {
      const gk = await gltfLoader.loadAsync('assets/models/key.glb');
      keyModel = gk.scene;
      keyBox = new THREE.Box3().setFromObject(keyModel);
    } catch (e) { console.warn('key model failed', e && e.message); }
  }
  for (const it of (def.items || [])){
    let mesh;
    // لو العنصر على المكتب، اقعد بالظبط على سطحه المقيس
    const onDesk = world.desk && (it.y || 0) >= 0.5 &&
      Math.abs(it.x - def.desk.x) <= world.desk.w / 2 && Math.abs(it.z - def.desk.z) <= world.desk.d / 2;
    const sy = onDesk ? world.desk.top : (it.y || 0);
    if (it.t === 'note'){
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297),
        new THREE.MeshLambertMaterial({ map: paperTex, side: THREE.DoubleSide }));
      if (!it.flat && sy >= 0.5){
        mesh.rotation.y = it.rot || 0;
        mesh.position.set(it.x, sy, it.z);
      } else {
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = it.rot || 0;
        mesh.position.set(it.x, sy + 0.004, it.z);
      }
    } else if (it.t === 'tape'){
      mesh = kit.make('radio', { x: it.x, z: it.z, y: sy, rot: it.rot || 0, scale: 0.9 });
      if (!mesh) continue;
      group.add(mesh);
    } else if (keyModel){
      const ks = new THREE.Vector3(); keyBox.getSize(ks);
      const s2 = (it.len || 0.065) / Math.max(ks.x, ks.y, ks.z);
      mesh = keyModel.clone(true);
      mesh.scale.setScalar(s2);
      mesh.position.set(it.x, sy - keyBox.min.y * s2 + 0.0015, it.z);
      mesh.rotation.y = it.rot2 || 0.7;
      mesh.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (o.material){
          o.material = o.material.clone();
          if (o.material.color) o.material.color.setHex(0xcaa961);
          o.material.metalness = 0.7; o.material.roughness = 0.32;
        }
      });
    } else {
      mesh = new THREE.Group();
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.016), matKey);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.004, 6, 10), matKey);
      r.position.x = -0.029; r.rotation.y = Math.PI / 2;
      mesh.add(k); mesh.add(r);
      mesh.position.set(it.x, sy + 0.012, it.z);
    }
    if (it.t !== 'tape') group.add(mesh);
    const pos = new THREE.Vector3(it.x, sy + 0.1, it.z);
    const item = { ...it, mesh, pos, taken: false, spin: it.t === 'key' && (it.y || 0) < 0.5 };
    world.items.push(item);
    world.interactables.push({
      kind: it.t, id: it.id, label: it.label || (it.t === 'key' ? 'مفتاح' : it.t === 'tape' ? 'تسجيل' : 'ورقة'),
      pos, item, enabled: true, radius: 2.0,
    });
  }

  /* ---------- أماكن الاستخباء ---------- */
  for (const h of (def.hides || [])){
    let mesh = null;
    if (h.type === 'locker'){
      mesh = kit.make('bookcaseClosed', { x: h.x, z: h.z, rot: h.rot, scale: 1.05 });
      if (mesh) group.add(mesh);
      colliders.push({ x1: h.x - 0.32, z1: h.z - 0.32, x2: h.x + 0.32, z2: h.z + 0.32 });
    }
    const pos = new THREE.Vector3(h.x, 1.1, h.z);
    world.hides.push({ ...h, pos, mesh });
    world.interactables.push({
      kind: 'hide', id: 'hide-' + h.x + '-' + h.z, label: h.label || 'استخبى', pos, hide: h, enabled: true, radius: 2.2,
    });
  }

  /* ---------- إضاءة ---------- */
  const amb = new THREE.AmbientLight(pal.amb, def.cleanScene ? 0.42 : pal.ambI);
  scene.add(amb);
  const hemi = new THREE.HemisphereLight(pal.amb, 0x0b0f12, (def.cleanScene ? 0.38 : pal.ambI) * 0.8);
  scene.add(hemi);

  (def.lights || []).slice(0, def.cleanScene ? 4 : 2).forEach((L, i) => {
    if (i === 0 && quality !== 'low'){
      const sp = new THREE.SpotLight(L.c, L.i * 11.5, L.r || 18, 1.05, 0.9, 1.4);
      sp.position.set(L.x, L.y || 2.7, L.z);
      sp.target.position.set(L.x, 0, L.z);
      sp.castShadow = true;
      sp.shadow.mapSize.set(1024, 1024);
      sp.shadow.camera.near = 0.4;
      sp.shadow.camera.far = 16;
      sp.shadow.bias = -0.0006;
      sp.shadow.normalBias = 0.03;
      sp.shadow.radius = 3;
      sp.userData.shadowLight = true;
      scene.add(sp); scene.add(sp.target);
      world.shadowLight = sp;
      world.lights.push({ light: sp, base: sp.intensity, flicker: L.flicker || 0, t: Math.random() * 10 });
    }
    const pl = new THREE.PointLight(L.c, L.i * (i === 0 ? 4 : 12), L.r || 16, 1.5);
    pl.position.set(L.x, L.y || 2.7, L.z);
    scene.add(pl);
    world.lights.push({ light: pl, base: pl.intensity, flicker: L.flicker || 0, t: Math.random() * 10 });
  });

  /* ---------- تفصيل ---------- */
  if (!def.cleanScene){
    const dressing = dressWorld({ group, scene, mask, def, variant: def.variant, quality });
    for (const L of dressing.lights) world.lights.push(L);
  }

  /* ---------- كمبيوتر: مجسم Poly by Google (CC-BY 3.0) ---------- */
  if (def.computer && world.desk){
    const K = def.computer;
    const D = def.desk;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/computer.glb');
      const model = gltf.scene;
      model.updateWorldMatrix(true, true);
      const mon = model.getObjectByName('Monitor');
      const mb = new THREE.Box3().setFromObject(mon);
      const scl = (K.monitorH || 0.30) / (mb.max.y - mb.min.y);
      const caseNames = new Set(['System_unit_1', 'System_unit_1_1', 'Drive']);
      const deskItems = new THREE.Group();
      const caseGrp = new THREE.Group();
      scene.add(deskItems); scene.add(caseGrp);
      const meshes = [];
      model.traverse(o => { if (o.isMesh) meshes.push(o); });
      for (const o of meshes){
        o.castShadow = true; o.receiveShadow = true;
        if (o.material){
          o.material = o.material.clone();
          if (o.material.color) o.material.color.setHex(0x23272b);
          // الشاشة و الكيسة و الماوس: لون غامق سادة زي الوصف، الكيبورد بيسيب تفاصيل الكيبورد
          if (o.name !== 'Keyboard1') o.material.map = null;
          o.material.roughness = 0.88; o.material.metalness = 0.0;
        }
        (caseNames.has(o.name) ? caseGrp : deskItems).attach(o);
      }
      deskItems.scale.setScalar(scl);
      deskItems.position.set(D.x + (K.dx || 0), world.desk.top, D.z + (K.dz || 0));
      deskItems.rotation.y = D.rot || 0;
      group.add(deskItems);
      const cb = new THREE.Box3().setFromObject(caseGrp);
      const csize = new THREE.Vector3(); cb.getSize(csize);
      const targetX = K.caseX != null ? K.caseX : (D.x - 0.55);
      const targetZ = K.caseZ != null ? K.caseZ : (D.z - 0.05);
      caseGrp.scale.setScalar(scl);
      caseGrp.position.set(targetX - cb.min.x * scl, -cb.min.y * scl, targetZ - cb.min.z * scl);
      group.add(caseGrp);
      const cs = { w: +(csize.x * scl).toFixed(3), h: +(csize.y * scl).toFixed(3), d: +(csize.z * scl).toFixed(3) };
      colliders.push({ x1: targetX - 0.02, z1: targetZ - 0.02, x2: targetX + cs.w + 0.02, z2: targetZ + cs.d + 0.02 });
      // شاشة سودا مطفية: پلان رقيق قدام وش الشاشة بلمحة خفيفة إنها شغالة
      deskItems.updateWorldMatrix(true, true);
      const monBox = new THREE.Box3().setFromObject(mon);
      const msz = new THREE.Vector3(); monBox.getSize(msz);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(msz.x * 0.84, msz.y * 0.56),
        new THREE.MeshBasicMaterial({ color: 0x07100f })
      );
      screen.position.set(
        (monBox.min.x + monBox.max.x) / 2,
        (monBox.min.y + monBox.max.y) / 2 + msz.y * 0.10,
        monBox.max.z + 0.004
      );
      screen.castShadow = false; screen.receiveShadow = false;
      group.add(screen);
      const kb = deskItems.getObjectByName('Keyboard1') || model.getObjectByName('Keyboard1');
      const kbb = kb ? new THREE.Box3().setFromObject(kb) : null;
      world.computer = {
        scale: +scl.toFixed(6),
        monitor: { w: +((mb.max.x - mb.min.x) * scl).toFixed(3), h: +((mb.max.y - mb.min.y) * scl).toFixed(3), d: +((mb.max.z - mb.min.z) * scl).toFixed(3) },
        keyboard: kbb ? { w: +((kbb.max.x - kbb.min.x) * scl).toFixed(3), d: +((kbb.max.z - kbb.min.z) * scl).toFixed(3) } : null,
        case: cs, caseAt: { x: targetX, z: targetZ },
      };
    } catch (e) { console.warn('computer model failed', e && e.message); }
  }

  /* ---------- كرسي الغرفة التانية: مجسم Quaternius (CC0) ---------- */
  if (def.floorLamp){
    const C = def.floorLamp;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/chair.glb');
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (C.h || 1.55) / size0.y;
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(C.x, 0, C.z);
      wrap.rotation.y = C.rot || 0;
      group.add(wrap);
      const sz = new THREE.Vector3(); new THREE.Box3().setFromObject(wrap).getSize(sz);
      world.floorLamp = { x: C.x, z: C.z, w: +sz.x.toFixed(3), h: +sz.y.toFixed(3) };
    } catch (e) { console.warn('chair2 model failed', e && e.message); }
  }

  /* ---------- أباجورة صغيرة على الكومودينو ---------- */
  if (def.tableLamp){
    const L = def.tableLamp;
    const g2 = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a4f52, roughness: 0.5, metalness: 0.4 }));
    base.position.y = 0.015;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x5a6064, roughness: 0.45, metalness: 0.5 }));
    pole.position.y = 0.13;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf3e2c2, emissive: 0xffcf8a, emissiveIntensity: 0.55, roughness: 0.85, side: THREE.DoubleSide }));
    shade.position.y = 0.30;
    g2.add(base); g2.add(pole); g2.add(shade);
    g2.position.set(L.x, L.y || 0.70, L.z);
    group.add(g2);
    const pl = new THREE.PointLight(0xffcf9a, L.i || 1.6, 4.5, 1.8);
    pl.position.set(L.x, (L.y || 0.70) + 0.32, L.z);
    scene.add(pl);
    world.lamp = { x: L.x, z: L.z, y: L.y || 0.70 };
  }

  /* ---------- فريم الباب: مجسم Doorway Front (Kenney CC0) ---------- */
  if (def.doorwayModel){
    const M = def.doorwayModel;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/doorway.glb');
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (M.h || 2.1) / size0.y;
      // نشيل الضلفة من المجسم و نسيب الفريم بس (الضلفة بتاعة نظام الأبواب هي اللي بتدور)
      const drop = [];
      model.traverse(o => { if (o.isMesh && /^door_1/.test(o.name)) drop.push(o); });
      drop.forEach(o => o.parent && o.parent.remove(o));
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(M.x, 0, M.z);
      wrap.rotation.y = M.rot || 0;
      group.add(wrap);
      world.doorway = { w: +(size0.x * scl).toFixed(3), h: +(size0.y * scl).toFixed(3), d: +(size0.z * scl).toFixed(3) };
    } catch (e) { console.warn('doorway model failed', e && e.message); }
  }

  /* ---------- ضلف أبواب بمجسمات حقيقية (CC0 / CC-BY) ---------- */
  // نفس المسار لكل باب: لو swing بيتعلق على محور المفصلة و بيفتح مع نظام الأبواب،
  // و لو مقفول بيتحط ثابت مكان الضلفة.
  world.doorLeaves = {};
  for (const L of (def.doorLeaves || [])){
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/' + L.file);
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (L.h || 2.1) / size0.y;
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      const door = (world.doors || []).find(dd => dd.id === L.doorId);
      if (!door){ console.warn('door leaf: door not found', L.doorId); continue; }
      if (L.swing && door.panels.length){
        // الضلفة أصلها ممدودة على +z و المفصلة عند z = 0
        model.rotation.y = -Math.PI / 2;
        model.scale.setScalar(scl);
        const pivot = door.panels[0].pivot;
        pivot.children.slice().forEach(c => pivot.remove(c));
        pivot.add(model);
        world.doorLeaves[door.id] = {
          w: +(size0.z * scl).toFixed(3), h: +(size0.y * scl).toFixed(3),
          t: +(size0.x * scl).toFixed(3), swing: true,
        };
      } else {
        for (const pnl of door.panels) pnl.pivot.children.slice().forEach(c => pnl.pivot.remove(c));
        model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
        const wrap = new THREE.Group();
        wrap.add(model);
        wrap.scale.setScalar(scl);
        wrap.position.set(door.x, 0, door.z);
        wrap.rotation.y = door.rot + (L.rotFix || 0);
        group.add(wrap);
        world.doorLeaves[door.id] = {
          w: +(size0.x * scl).toFixed(3), h: +(size0.y * scl).toFixed(3),
          t: +(size0.z * scl).toFixed(3), swing: false, wrap,
        };
      }
    } catch (e) { console.warn('door leaf failed', L.file, e && e.message); }
  }
  if (world.doorLeaves['d2']) world.exitDoor = world.doorLeaves['d2'];

  /* ---------- ملاءات على الأسرّة (بتغطي المريض النايم لحد رقبته) ---------- */
  if (def.blankets && def.blankets.length){
    const sheetMat = new THREE.MeshLambertMaterial({ color: 0xdfe4e3 });
    const sheetMat2 = new THREE.MeshLambertMaterial({ color: 0xcfd6d4 });
    for (const B of def.blankets){
      const g = new THREE.BoxGeometry(B.w || 0.95, 0.09, B.d || 1.35);
      const m = new THREE.Mesh(g, B.dark ? sheetMat2 : sheetMat);
      m.position.set(B.x, B.y, B.z);
      m.rotation.y = B.rot || 0;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    }
  }

  /* ---------- سرير: مجسم (CC0) ---------- */
  if (def.bed){
    const B = def.bed;
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/bed.glb');
      const model = gltf.scene;
      const box0 = new THREE.Box3().setFromObject(model);
      const size0 = new THREE.Vector3(); box0.getSize(size0);
      const scl = (B.len || 2.0) / Math.max(size0.x, size0.z);
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(scl);
      wrap.position.set(B.x, 0, B.z);
      wrap.rotation.y = B.rot || 0;
      group.add(wrap);
      const box = new THREE.Box3().setFromObject(wrap);
      const sz = new THREE.Vector3(); box.getSize(sz);
      world.bed = { x: B.x, z: B.z, rot: B.rot || 0, w: +sz.x.toFixed(3), h: +sz.y.toFixed(3), d: +sz.z.toFixed(3),
        top: +box.max.y.toFixed(3), eye: Math.max(B.eye || 1.02, +box.max.y.toFixed(3) + 0.17) };
      colliders.push({ x1: B.x - sz.x / 2, z1: B.z - sz.z / 2, x2: B.x + sz.x / 2, z2: B.z + sz.z / 2 });
      world.interactables.push({
        kind: 'bed', id: 'bed1', label: 'ارقد', enabled: true, radius: 2.2,
        pos: new THREE.Vector3(B.x, box.max.y, B.z), bed: world.bed,
      });
    } catch (e) { console.warn('bed model failed', e && e.message); }
  }


  /* ---------- أسرّة عنابر: مجسم سرير حقيقي 2.0×0.9 ---------- */
  if (def.wardBeds && def.wardBeds.length){
    world.bedTops = [];
    let bedGltf = null;
    for (const W of def.wardBeds){
      try {
        if (!bedGltf) bedGltf = await gltfLoader.loadAsync('assets/models/bed.glb');
        const model = bedGltf.scene.clone(true);
        const box0 = new THREE.Box3().setFromObject(model);
        const size0 = new THREE.Vector3(); box0.getSize(size0);
        const scl = (W.len || 2.0) / Math.max(size0.x, size0.z);
        model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
        model.position.set(-(box0.min.x + box0.max.x) / 2, -box0.min.y, -(box0.min.z + box0.max.z) / 2);
        const wrap = new THREE.Group();
        wrap.add(model);
        wrap.scale.set(scl * (W.sx || 1), scl, scl);
        wrap.position.set(W.x, 0, W.z);
        wrap.rotation.y = W.rot || 0;
        group.add(wrap);
        const box = new THREE.Box3().setFromObject(wrap);
        const sz = new THREE.Vector3(); box.getSize(sz);
        world.bedTops.push({ x: W.x, z: W.z, top: +box.max.y.toFixed(3), w: +sz.x.toFixed(3), d: +sz.z.toFixed(3) });
        colliders.push({ x1: W.x - sz.x / 2, z1: W.z - sz.z / 2, x2: W.x + sz.x / 2, z2: W.z + sz.z / 2 });
      } catch (e) { console.warn('ward bed failed', e && e.message); }
    }
  }

  /* ---------- شخصيات: مجسمات GLB حقيقية ---------- */
  if (def.characters){
    for (const C of def.characters){
      try {
        const gltf = await gltfLoader.loadAsync('assets/models/' + C.file);
        const model = gltf.scene;
        model.updateWorldMatrix(true, true);
        // قياس الطول من العظام (الميش متسكين بمقاس صغير)
        const bb = measureWorld(model);
        const rawH = Math.max(0.001, bb.max.y - bb.min.y);
        const scl = ((C.h || 1.75) / rawH) * (C.sclMul || 1);
        model.scale.setScalar(scl);
        model.position.y = -bb.min.y * scl;
        const wrap = new THREE.Group();
        wrap.add(model);
        wrap.position.set(C.x, C.y || 0, C.z);
        wrap.rotation.y = C.rot || 0;
        if (C.lying){ wrap.rotation.x = Math.PI / 2; if (C.roll !== undefined) wrap.rotation.z = C.roll; }
        group.add(wrap);
        // تصحيح تلقائي للمقاس: قيس الطول الفعلي بعد التركيب و ظبّط المقياس
        {
          const tgt = C.h || 1.75;
          const meas = () => {
            const b = measureWorld(wrap);
            return C.lying ? (b.max.z - b.min.z) : (b.max.y - b.min.y);
          };
          let got = meas();
          if (got > 0.01 && Math.abs(got - tgt) > 0.06){
            const k = tgt / got;
            model.scale.multiplyScalar(k);
            model.position.y *= k;
            wrap.updateMatrixWorld(true);
            got = meas();
          }
          world.charDebug = world.charDebug || [];
          world.charDebug.push({ f: C.file, lying: !!C.lying, target: +tgt.toFixed(2), got: +got.toFixed(3) });
        }
        if (C.bed || C.lying){
          let top = C.y || 0.6;
          if (C.bed && world.bedTops && world.bedTops.length){
            let best = null, bd = 1e9;
            for (const t of world.bedTops){
              const dd = (t.x - C.x) * (t.x - C.x) + (t.z - C.z) * (t.z - C.z);
              if (dd < bd){ bd = dd; best = t; }
            }
            if (best && bd < 2.5) top = best.top;
          }
          const wb = measureWorld(wrap);
          wrap.position.y += (top + 0.02) - wb.min.y + (C.yFix || 0);
          wrap.updateMatrixWorld(true);
          // توسيط الجسم على السرير (الأصل عند الرجلين، فبيزحف لبرة)
          const wb2 = measureWorld(wrap);
          wrap.position.x += C.x - (wb2.min.x + wb2.max.x) / 2;
          wrap.position.z += C.z - (wb2.min.z + wb2.max.z) / 2;
        }
        model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
        if (C.anim && gltf.animations && gltf.animations.length){
          const clip = THREE.AnimationClip.findByName(gltf.animations, C.anim) || gltf.animations[0];
          const mixer = new THREE.AnimationMixer(model);
          const act = mixer.clipAction(clip);
          if (C.animSpeed) act.timeScale = C.animSpeed;
          act.play();
          if (C.pose !== undefined){ act.time = C.pose; }
          mixer.update(0);
          if (!C.still){ world.mixers = world.mixers || []; world.mixers.push(mixer); }
        }
        world.chars = world.chars || [];
        world.chars.push({ file: C.file, lying: !!C.lying, wrap });
        if (C.dance){
          const byName = {};
          model.traverse(o => { if (o.isBone){ byName[o.name] = o; byName[o.name.replace(/\./g, '')] = o; byName[o.name.replace(/\./g, '_')] = o; } });
          const bone = (n) => byName[n] || byName[n.replace(/\./g, '')] || byName[n.replace(/\./g, '_')] || null;
          world.dancers = world.dancers || [];
          world.dancers.push({
            wrap, baseX: wrap.position.x, baseY: wrap.position.y, baseZ: wrap.position.z,
            hips: bone('Hips'), chest: bone('Chest'), head: bone('Head'),
            armL: bone('UpperArm.L'), armR: bone('UpperArm.R'),
            hipsY: bone('Hips') ? bone('Hips').rotation.y : 0,
            chestY: bone('Chest') ? bone('Chest').rotation.y : 0,
            headY: bone('Head') ? bone('Head').rotation.y : 0,
            armLX: bone('UpperArm.L') ? bone('UpperArm.L').rotation.x : 0,
            armRX: bone('UpperArm.R') ? bone('UpperArm.R').rotation.x : 0,
            armLZ: bone('UpperArm.L') ? bone('UpperArm.L').rotation.z : 0,
            armRZ: bone('UpperArm.R') ? bone('UpperArm.R').rotation.z : 0,
            t: Math.random() * 6.28,
          });
        }
        if (C.sway){
          world.swayers = world.swayers || [];
          world.swayers.push({ w: wrap, base: C.rot || 0, t: Math.random() * 6.28 });
        }
        if (!C.noCol) colliders.push({ x1: C.x - 0.26, z1: C.z - 0.26, x2: C.x + 0.26, z2: C.z + 0.26 });
      } catch (e) { console.warn('character failed', C.file, e && e.message); }
    }
  }

  /* ---------- ملاءات فوق النايمين ---------- */
  if (def.sheets){
    const sheetMat = new THREE.MeshLambertMaterial({ color: 0xe3e8e6, side: THREE.DoubleSide });
    for (const S of def.sheets){
      const geo = new THREE.PlaneGeometry(S.w, S.d, 12, 16);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++){
        const x = pos.getX(i), y = pos.getY(i);
        const ex = Math.min(1, Math.abs(x) / (S.w / 2));
        const ey = Math.min(1, Math.abs(y) / (S.d / 2));
        pos.setZ(i, -0.11 * Math.pow(ex, 3) - 0.05 * Math.pow(ey, 3));
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, sheetMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = S.rot || 0;
      m.position.set(S.x, S.y, S.z);
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    }
  }

  /* ---------- ظلال ---------- */
  if (quality !== 'low'){
    group.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
    floor.receiveShadow = true;
    ceil.receiveShadow = true;
  }

  /* ---------- لمبة السقف (شكل حقيقي للضوء) ---------- */
  for (const L of (def.lights || [])){
    const fx = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.66),
      new THREE.MeshStandardMaterial({ color: 0x6c757c, roughness: 0.5, metalness: 0.5 }));
    frame.position.y = WALL_H - 0.035;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 2.4, roughness: 0.5 }));
    panel.rotation.x = Math.PI / 2;
    panel.position.y = WALL_H - 0.067;
    fx.add(frame); fx.add(panel);
    fx.position.set(L.x, 0, L.z);
    world.lampPanels = world.lampPanels || [];
    world.lampPanels.push(panel);
    fx.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = false; } });
    group.add(fx);
  }

  /* ---------- الخروج ---------- */
  const ex = def.exit;
  const exZone = { x1: ex.x - ex.w / 2, z1: ex.z - ex.d / 2, x2: ex.x + ex.w / 2, z2: ex.z + ex.d / 2, label: ex.label };
  world.exits.push(exZone);
  const glow = new THREE.PointLight(0xff8a5a, 4.5, 8, 1.6);
  glow.position.set(ex.x, 1.7, ex.z);
  scene.add(glow);
  exZone.light = glow;

  /* ---------- ديكور التهدّم ---------- */
  if (def.variant === 'decay' || def.variant === 'garage' || def.variant === 'ward7'){
    const stainTex = stainTexture();
    const stainMat = new THREE.MeshBasicMaterial({ map: stainTex, transparent: true, opacity: 0.6, depthWrite: false });
    const tapeMat = new THREE.MeshLambertMaterial({ map: tapeTexture() });
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x0b1418, transparent: true, opacity: 0.75 });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.5 });
    const rnd = (a, c) => a + Math.random() * (c - a);
    for (let i = 0; i < 30; i++){
      const x = rnd(b.x1 + 2, b.x2 - 2), z = rnd(b.z1 + 2, b.z2 - 2);
      const s = rnd(1.2, 3.6);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), stainMat);
      p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z);
      group.add(p);
      if (i % 4 === 0){
        const w = new THREE.Mesh(new THREE.CircleGeometry(rnd(0.4, 1.1), 12), waterMat);
        w.rotation.x = -Math.PI / 2; w.position.set(x + rnd(-1, 1), 0.02, z + rnd(-1, 1));
        group.add(w);
      }
      if (i % 5 === 0){
        for (let g2 = 0; g2 < 4; g2++){
          const sh = new THREE.Mesh(new THREE.CircleGeometry(rnd(0.05, 0.14), 3), glassMat);
          sh.rotation.x = -Math.PI / 2; sh.rotation.z = Math.random() * 3;
          sh.position.set(x + rnd(-0.6, 0.6), 0.022, z + rnd(-0.6, 0.6));
          group.add(sh);
        }
      }
    }
    for (const door of world.doors){
      const t = new THREE.Mesh(new THREE.PlaneGeometry(door.w * 0.9, 0.16), tapeMat);
      t.position.set(0, 1.15, 0.045);
      door.panels[0].pivot.add(t);
    }
  }

  /* ---------- تحديث ---------- */
  /* ---------- حالة «متدمر»: نفس الفراغ بالظبط، بس مواد و إضاءة و ديكور ---------- */
  world.materials = { wall: matWall, band: matBand, stripe: matStripe, skirt: matSkirt,
                      floor: matFloor, ceil: matCeil, door: matDoor, frame: matFrame };
  world.decay = () => {
    if (world.decayed) return;
    world.decayed = true;
    const M = world.materials;
    if (M.wall.color) M.wall.color.setHex(0x8f948e);
    if (M.band.color) M.band.color.setHex(0x6a6f68);
    if (M.stripe.color) M.stripe.color.setHex(0x3d5a4c);
    if (M.skirt.color) M.skirt.color.setHex(0x1b2020);
    if (M.floor.color) M.floor.color.setHex(0x7b807a);
    if (M.ceil.color) M.ceil.color.setHex(0x4a4f4e);
    if (M.door.color) M.door.color.setHex(0x6a6154);
    // إضاءة مكسورة: أضعف + رمادية + وميض
    for (const L of world.lights){
      L.base = (L.base || L.light.intensity) * 0.35;
      L.light.color.setHex(0xbfc6c4);
      L.light.intensity = L.base;
      L.flicker = true; L.t = Math.random() * 3;
    }
    if (scene.fog){ scene.fog.density = Math.min(0.09, scene.fog.density * 1.8); scene.fog.color.setHex(0x080a0b); }
    // لمبات السقف: بتنطفي و بتبقى رمادية مكسورة
    for (const lp of (world.lampPanels || [])){
      if (lp.material){ lp.material.emissive.setHex(0x2a2e2c); lp.material.emissiveIntensity = 0.35; lp.material.color.setHex(0x6b6f6c); }
    }
    // دم على الأرض في أماكن ثابتة (نفس التخطيط)
    const bloodMat = new THREE.MeshLambertMaterial({ map: bloodTexture(), transparent: true, opacity: 0.9, depthWrite: false });
    const spots = (def.blood || [[4.0,5.0],[5.2,4.2],[10.0,5.0],[11.0,3.4],[4.5,9.6],[3.6,10.6]]);
    for (const [bx, bz] of spots){
      const s0 = 0.30 + Math.random() * 0.20;
      const q = new THREE.Mesh(new THREE.PlaneGeometry(s0 * 1.25, s0), bloodMat);
      q.rotation.x = -Math.PI / 2;
      q.rotation.z = Math.random() * Math.PI;
      q.position.set(bx, 0.012, bz);
      group.add(q);
      for (let k = 0; k < 4; k++){
        const s1 = 0.10 + Math.random() * 0.14;
        const q2 = new THREE.Mesh(new THREE.PlaneGeometry(s1 * 1.3, s1), bloodMat);
        q2.rotation.x = -Math.PI / 2;
        q2.rotation.z = Math.random() * Math.PI;
        q2.position.set(bx + (Math.random() - .5) * 1.1, 0.011, bz + (Math.random() - .5) * 1.1);
        group.add(q2);
      }
    }
    // شقوق و بقع على الحيطة (نفس التخطيط، مفيش جيومتري جديد)
    const crackMat = new THREE.MeshLambertMaterial({ map: crackTexture(), transparent: true, opacity: 0.95, depthWrite: false });
    for (const C of (def.cracks || [])){
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(C.w || 1.2, C.h || 2.2), crackMat);
      pl.position.set(C.x, (C.y || 1.4), C.z);
      pl.rotation.y = C.rot || 0;
      group.add(pl);
    }
    // دم على الحيطة
    for (const C of (def.wallBlood || [])){
      const pl = new THREE.Mesh(new THREE.PlaneGeometry((C.w || 1.4) * 0.45, (C.h || 1.6) * 0.45), bloodMat);
      pl.position.set(C.x, (C.y || 1.1), C.z);
      pl.rotation.y = C.rot || 0;
      group.add(pl);
    }
    // الضلفة الثابتة (باب عنبر ٧) بتتقلع و تترمي على الأرض
    for (const id in world.doorLeaves){
      const lf = world.doorLeaves[id];
      if (lf && lf.wrap && !lf.swing){
        const dd = world.doors.find(x => x.id === id);
        lf.wrap.rotation.set(-Math.PI / 2, (dd ? dd.rot : 0) + 0.25, 0);
        lf.wrap.position.set((dd ? dd.x : 0) + 0.35, 0.06, (dd ? dd.z : 0) + 0.55);
      }
    }
    // أبواب مكسورة: الضلفة مقلوعة و متكومة جانباً
    for (const d of world.doors){
      d.opened = true; d.blocked = false;
      for (const pnl of d.panels){
        pnl.pivot.rotation.set(0, 0, 0);
        pnl.pivot.position.set(pnl.hingeSign * d.w / 2, 0, 0);
        for (const ch of pnl.pivot.children){
          // الضلفة بتبقى مرمية على الأرض فعلاً
          ch.rotation.set(-Math.PI / 2, 0, 0.12);
          ch.position.set(0.12 * pnl.hingeSign, 0.035, 0.95);
        }
      }
    }
  };

  world.update = (dt) => {
    world.time += dt;
    for (const d of world.doors){
      const target = d.opened ? Math.PI * 0.62 : 0;
      for (const p of d.panels){
        p.open += (target - p.open) * Math.min(1, dt * 7);
        p.pivot.rotation.y = p.hingeSign * p.open;
      }
      d.blocked = !d.opened;
    }
    for (const L of world.lights){
      if (!L.flicker) continue;
      L.t += dt;
      const f = Math.sin(L.t * 13.7) * Math.sin(L.t * 3.1) * Math.sin(L.t * 0.7);
      const on = f > -0.25 ? 1 : 0.06;
      L.light.intensity = L.base * on * (0.85 + Math.random() * 0.15);
    }
    for (const it of world.items){
      if (it.taken) continue;
      if (it.spin && it.mesh){
        it.mesh.rotation.y += dt * (it.y >= 0.5 ? 0.9 : 1.6);
        if (!(it.y >= 0.5)) it.mesh.position.y = it.pos.y + Math.sin(world.time * 2.2) * 0.03;
      }
    }
  };

  world.dispose = () => {
    scene.remove(group);
    scene.remove(amb); scene.remove(hemi);
    for (const L of world.lights) scene.remove(L.light);
    group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); } });
  };

  return world;
}

// dress.js — تفصيل المستشفى: لمبات كتير بمدى صغير، بقع نور، لوحات، فتحات تكييف، شقوق، ورق
import * as THREE from './vendor/three.module.js';

const S = 3.0; // ارتفاع الحيطة

function tex(w, h, draw){
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 1;
  return t;
}
function poolTex(){
  return tex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  });
}
function posterTex(kind){
  return tex(256, 340, (g) => {
    if (kind === 0){
      g.fillStyle = '#eae5d6'; g.fillRect(0, 0, 256, 340);
      g.fillStyle = '#8c1f1a'; g.fillRect(0, 0, 256, 54);
      g.fillStyle = '#f3ede0'; g.font = 'bold 30px "Segoe UI",Tahoma'; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('ممنوع التدخين', 128, 38);
      g.fillStyle = '#2a2a26'; g.font = '20px "Segoe UI",Tahoma';
      g.fillText('داخل المستشفى نهائيًا', 128, 100);
      g.strokeStyle = '#b3312c'; g.lineWidth = 8; g.beginPath(); g.arc(128, 190, 56, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(90, 152); g.lineTo(166, 228); g.stroke();
      g.font = '17px "Segoe UI",Tahoma'; g.fillStyle = '#4a4a44';
      g.fillText('مخالفة التعليمات = خروج فوري', 128, 290);
    } else if (kind === 1){
      g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 256, 340);
      g.fillStyle = '#123c34'; g.font = 'bold 26px "Segoe UI",Tahoma'; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('غسل الإيدين', 128, 44);
      g.strokeStyle = '#123c34'; g.lineWidth = 3; g.beginPath(); g.moveTo(28, 62); g.lineTo(228, 62); g.stroke();
      g.fillStyle = '#2b2b26'; g.font = '19px "Segoe UI",Tahoma';
      ['قبل و بعد كل مريض', 'قبل الأكل', 'بعد دخول العنابر'].forEach((l, i) => g.fillText(l, 128, 108 + i * 34));
      g.strokeStyle = '#2b6b5c'; g.lineWidth = 6;
      g.beginPath(); g.arc(128, 250, 44, 0.4, 5.2); g.stroke();
      g.beginPath(); g.moveTo(128, 206); g.lineTo(128, 250); g.stroke();
    } else if (kind === 2){
      g.fillStyle = '#0f3b33'; g.fillRect(0, 0, 256, 340);
      g.strokeStyle = '#d9e6df'; g.lineWidth = 5; g.strokeRect(8, 8, 240, 324);
      g.fillStyle = '#eef6f1'; g.font = 'bold 28px "Segoe UI",Tahoma'; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('قسم الأمراض', 128, 60);
      g.fillText('النفسية و العصبية', 128, 96);
      g.font = '20px "Segoe UI",Tahoma'; g.fillStyle = '#a8c4b8';
      g.fillText('الدور الأرضي — مبنى أ', 128, 150);
      g.fillText('العنبر ٧: ممنوع الدخول', 128, 200);
      g.fillText('الزيارة: ٤ م — ٦ م', 128, 240);
      g.fillText('استعلامات: ١٠١', 128, 280);
    } else {
      g.fillStyle = '#e6e2d4'; g.fillRect(0, 0, 256, 340);
      g.fillStyle = '#1c1c18'; g.font = 'bold 24px "Segoe UI",Tahoma'; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('تعليمات الطاقم', 128, 44);
      g.font = '17px "Segoe UI",Tahoma'; g.textAlign = 'right';
      ['١ — التسليم قبل ١٢ بالليل', '٢ — العنبر ٧ مقفول', '٣ — متجاوبش على النداء', '٤ — الأدوية ٢ ص', '٥ — سجّل أي صوت غريب'].forEach((l, i) => g.fillText(l, 232, 92 + i * 42));
    }
  });
}
function peelTex(){
  return tex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 9; i++){
      g.beginPath();
      const x = Math.random() * 110, y = Math.random() * 110, r = 8 + Math.random() * 26;
      g.moveTo(x, y);
      for (let a = 0; a < 6; a++) g.lineTo(x + Math.cos(a) * r * (0.6 + Math.random() * 0.6), y + Math.sin(a) * r * (0.6 + Math.random() * 0.6));
      g.closePath();
      g.fillStyle = 'rgba(190,186,172,0.55)'; g.fill();
      g.strokeStyle = 'rgba(60,58,50,0.5)'; g.lineWidth = 1.4; g.stroke();
    }
  });
}
function handTex(){
  return tex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(40,32,22,0.5)';
    for (let i = 0; i < 5; i++){
      g.beginPath();
      g.ellipse(64 + (i - 2) * 11, 60 + Math.abs(i - 2) * 6, 5, 17, (i - 2) * 0.12, 0, 7);
      g.fill();
    }
    g.beginPath(); g.ellipse(64, 92, 20, 16, 0, 0, 7); g.fill();
  });
}
function crackTex(){
  return tex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(30,30,28,0.7)'; g.lineWidth = 1.6;
    for (let i = 0; i < 7; i++){
      g.beginPath(); let x = 64, y = 64; g.moveTo(x, y);
      let a = Math.random() * 6.28;
      for (let s = 0; s < 7; s++){ a += (Math.random() - .5); x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); }
      g.stroke();
    }
  });
}
function ventTex(){
  return tex(64, 64, (g) => {
    g.fillStyle = '#9aa0a2'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#5d6366';
    for (let y = 6; y < 60; y += 8) g.fillRect(6, y, 52, 4);
  });
}
function signTex(text, bg, fg){
  return tex(256, 96, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 96);
    g.fillStyle = fg; g.font = 'bold 44px "Segoe UI",Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.fillText(text, 128, 50);
  });
}

export function dressWorld({ group, scene, mask, def, variant, quality }){
  const walk = mask.walk, W = mask.W, H = mask.H, minX = mask.minX, minZ = mask.minZ;
  const isWalk = (i, j) => i >= 0 && j >= 0 && i < W && j < H && walk[j * W + i] === 1;
  const cool = variant === 'clean';
  const lightColor = cool ? 0xeaf2ff : 0xffd9a0;
  const rnd = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* ---------- لمبات السقف + بقع النور ---------- */
  const fixtureGeo = new THREE.BoxGeometry(0.7, 0.06, 0.7);
  const fixtureMat = new THREE.MeshLambertMaterial({ color: 0xf2f6ff, emissive: cool ? 0x9fb4c8 : 0x8a6a34 });
  const fixtures = [];
  const lampSpots = [];
  for (let j = 2; j < H - 1; j += 3){
    for (let i = 2; i < W - 1; i += 3){
      if (!isWalk(i, j)) continue;
      // لازم يكون في نص ممر أو أوضة (مش على الحيطة)
      lampSpots.push({ x: minX + i + 0.5, z: minZ + j + 0.5 });
    }
  }
  const fi = new THREE.InstancedMesh(fixtureGeo, fixtureMat, Math.max(1, lampSpots.length));
  const m4 = new THREE.Matrix4();
  lampSpots.forEach((p, k) => { m4.makeTranslation(p.x, S - 0.05, p.z); fi.setMatrixAt(k, m4); });
  fi.instanceMatrix.needsUpdate = true;
  group.add(fi);

  // بقع نور على الأرض (additive)
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    color: lightColor, opacity: cool ? 0.3 : 0.34,
  });
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, Math.max(1, lampSpots.length));
  lampSpots.forEach((p, k) => {
    m4.makeRotationX(-Math.PI / 2);
    m4.setPosition(p.x, 0.03, p.z);
    m4.scale(new THREE.Vector3(6.5, 6.5, 1));
    pools.setMatrixAt(k, m4);
  });
  pools.instanceMatrix.needsUpdate = true;
  group.add(pools);

  // إضاءة حقيقية محدودة (مدى صغير)
  const lights = [];
  const maxLights = quality === 'low' ? 6 : 9;
  const step = Math.max(1, Math.floor(lampSpots.length / maxLights));
  for (let k = 0; k < lampSpots.length && lights.length < maxLights; k += step){
    const p = lampSpots[k];
    const pl = new THREE.PointLight(lightColor, cool ? 6.5 : 4.5, 9.5, 2.0);
    pl.position.set(p.x, S - 0.15, p.z);
    scene.add(pl);
    lights.push({ light: pl, base: pl.intensity, flicker: cool ? 0 : (rnd() > 0.5 ? 0.85 : 0), t: rnd() * 10 });
  }

  /* ---------- ديكور الحيطة ---------- */
  const decals = [];
  const addQuad = (list, x, z, nx, nz, y0, y1, w, tex2, opacity = 1) => list.push({ x, z, nx, nz, y0, y1, w, tex: tex2, opacity });

  const posterA = posterTex(0), posterB = posterTex(1), posterC = posterTex(2), posterD = posterTex(3);
  const peel = peelTex(), hand = handTex(), crack = crackTex(), vent = ventTex();
  const exitSign = signTex('خروج', '#0d5c3a', '#d8f5e4');
  const wardSign = signTex('العنبر ٧', '#5c1b18', '#f0dcd8');

  const posters = [], peels = [], hands = [], cracks = [], vents = [], exits = [], ward = [];

  let n = 0;
  for (let j = 0; j < H; j++){
    for (let i = 0; i < W; i++){
      if (isWalk(i, j)) continue;
      const x0 = minX + i, z0 = minZ + j;
      const faces = [];
      if (isWalk(i + 1, j)) faces.push([x0 + 1, z0 + 0.5, 1, 0, 1.0]);
      if (isWalk(i - 1, j)) faces.push([x0, z0 + 0.5, -1, 0, 1.0]);
      if (isWalk(i, j + 1)) faces.push([x0 + 0.5, z0 + 1, 0, 1, 1.0]);
      if (isWalk(i, j - 1)) faces.push([x0 + 0.5, z0, 0, -1, 1.0]);
      for (const [fx, fz, nx, nz] of faces){
        n++;
        const r = rnd();
        const px = fx + nx * 0.03, pz = fz + nz * 0.03;
        if (r < 0.10){ posters.push({ x: px, z: pz, nx, nz, t: [posterA, posterB, posterC, posterD][n % 4] }); }
        else if (r < 0.17 && !cool){ peels.push({ x: px, z: pz, nx, nz }); }
        else if (r < 0.23){ hands.push({ x: px, z: pz, nx, nz }); }
        else if (r < 0.30 && !cool){ cracks.push({ x: px, z: pz, nx, nz }); }
        else if (r < 0.34){ vents.push({ x: px, z: pz, nx, nz }); }
        if (n % 37 === 0) exits.push({ x: px, z: pz, nx, nz });
        if (n % 53 === 0) ward.push({ x: px, z: pz, nx, nz });
      }
    }
  }

  const addPlane = (list, opts) => {
    const mat = new THREE.MeshLambertMaterial({
      map: opts.tex, transparent: true, depthWrite: false, opacity: opts.opacity ?? 1,
      emissive: opts.emissive || 0x000000, side: THREE.DoubleSide,
    });
    for (const d of list){
      const m = new THREE.Mesh(new THREE.PlaneGeometry(opts.w, opts.h), mat);
      m.position.set(d.x, (opts.y0 + opts.y1) / 2, d.z);
      m.rotation.y = Math.atan2(d.nx, d.nz);
      m.position.x += d.nx * 0.01; m.position.z += d.nz * 0.01;
      group.add(m);
    }
  };
  // لوحات (كل واحدة بتكسشرها)
  for (const p of posters){
    const mat = new THREE.MeshLambertMaterial({ map: p.t, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), mat);
    m.position.set(p.x, 1.62, p.z);
    m.rotation.y = Math.atan2(p.nx, p.nz);
    group.add(m);
  }
  addPlane(peels, { tex: peel, w: 1.1, h: 1.0, y0: 1.9, y1: 2.9, opacity: 0.8 });
  addPlane(hands, { tex: hand, w: 0.42, h: 0.42, y0: 1.0, y1: 1.42, opacity: 0.7 });
  addPlane(cracks, { tex: crack, w: 0.9, h: 0.9, y0: 1.7, y1: 2.6, opacity: 0.75 });
  addPlane(vents, { tex: vent, w: 0.5, h: 0.3, y0: 2.4, y1: 2.7, opacity: 1 });
  addPlane(exits, { tex: exitSign, w: 0.9, h: 0.34, y0: 2.35, y1: 2.69, opacity: 1, emissive: 0x2a4a38 });
  addPlane(ward, { tex: wardSign, w: 0.9, h: 0.34, y0: 2.0, y1: 2.34, opacity: 1 });

  /* ---------- أرضية: خطوط و ورق ---------- */
  const paperMat = new THREE.MeshLambertMaterial({ color: 0xd9d3c2, side: THREE.DoubleSide });
  const papers = [];
  for (let k = 0; k < 60; k++){
    const i = 1 + Math.floor(rnd() * (W - 2)), j = 1 + Math.floor(rnd() * (H - 2));
    if (!isWalk(i, j)) continue;
    if (rnd() > (cool ? 0.25 : 0.7)) continue;
    papers.push({ x: minX + i + rnd(), z: minZ + j + rnd() });
  }
  const paperGeo = new THREE.PlaneGeometry(0.28, 0.36);
  const papersMesh = new THREE.InstancedMesh(paperGeo, paperMat, Math.max(1, papers.length));
  papers.forEach((p, k) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rnd() * 3.14, 'XYZ'));
    m4.compose(new THREE.Vector3(p.x, 0.014, p.z), q, new THREE.Vector3(1, 1, 1));
    papersMesh.setMatrixAt(k, m4);
  });
  papersMesh.instanceMatrix.needsUpdate = true;
  group.add(papersMesh);

  return { lights, pools, lampSpots };
}

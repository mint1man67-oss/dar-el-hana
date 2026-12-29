// showroom.js — أوضة عرض كبيرة فيها كل مجسم مستعمل في اللعبة، كل واحد على قاعدة و مرقّم
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';

/* كل عنصر: file, اسم عربي, مفتاح الكريديت, و نوع التحميل */
const CHARACTERS = [
  { file: 'ch_r_doctor.glb',    ar: 'د. شريف (راجل ببالطو أبيض)', credit: 'ch_r_doctor',   h: 1.78 },
  { file: 'ch_r_oldwoman.glb',  ar: 'أم السيد (ست كبيرة بشعر أبيض)', credit: 'ch_r_oldwoman', h: 1.60 },
  { file: 'ch_r_patient.glb',   ar: 'مريض بقميص مستشفى', credit: 'ch_r_patient',  h: 1.70 },
  { file: 'ch_r_patient2.glb',  ar: 'مريض تاني (بيجاما)', credit: 'ch_r_patient2', h: 1.72 },
  { file: 'ch_q_dancer.glb',    ar: 'الراقص (بيرقص برمجي)', credit: 'ch_q_dancer',  h: 1.74 },
];

const FIXED = [
  { file: 'bed.glb',          ar: 'السرير', credit: 'bed' },
  { file: 'desk.glb',         ar: 'مكتب الاستقبال', credit: 'desk' },
  { file: 'mgr-desk.glb',     ar: 'مكتب المدير', credit: 'mgr-desk' },
  { file: 'office-chair.glb', ar: 'كرسي مكتب', credit: 'office-chair' },
  { file: 'chair.glb',        ar: 'كرسي / لمبة أرضية', credit: 'floor-lamp' },
  { file: 'computer.glb',     ar: 'الكمبيوتر', credit: 'computer' },
  { file: 'key.glb',          ar: 'المفتاح', credit: 'key' },
];

const DOORS = [
  { file: 'doorway.glb',   ar: 'إطار باب', credit: 'doorway' },
  { file: 'exit-door.glb', ar: 'باب خروج', credit: 'exit-door' },
  { file: 'ward-door.glb', ar: 'باب عنبر', credit: 'ward-door' },
];

/* بروبس الكيت المستعملة في المراحل */
const KIT = [
  ['deskCorner','مكتب زاوية'], ['computerScreen','شاشة'], ['computerKeyboard','كيبورد'],
  ['chairDesk','كرسي مكتب تاني'], ['bench','دكة'], ['rugRectangle','سجادة'],
  ['pottedPlant','نبات كبير'], ['plantSmall1','نبات صغير'], ['lampSquareCeiling','لمبة سقف مربعة'],
  ['lampRoundFloor','لمبة أرضية'], ['lampWall','لمبة حيطة'], ['coatRackStanding','شماعة'],
  ['trashcan','سلة زبالة'], ['bedSingle','سرير فردي'], ['bedDouble','سرير مزدوج'],
  ['chairRounded','كرسي مدور'], ['chair','كرسي'], ['kitchenCabinet','دولاب مطبخ'],
  ['cabinetBedDrawer','كومودينو'], ['cabinetBed','كابينة سرير'], ['bathroomSink','حوض'],
  ['bathroomMirror','مراية'], ['televisionModern','تليفزيون'], ['bear','دبدوب'],
  ['bookcaseClosed','رف كتب مقفول'], ['bookcaseOpen','رف كتب مفتوح'], ['stoolBar','ستول'],
  ['tableCross','ترابيزة'], ['tableRound','ترابيزة مدورة'], ['cardboardBoxClosed','كرتونة مقفولة'],
  ['cardboardBoxOpen','كرتونة مفتوحة'], ['pillow','مخدة'], ['kitchenFridgeSmall','تلاجة صغيرة'],
  ['stairsOpen','سلم'], ['dining-table','ترابيزة القهوة'], ['dining-chair','كرسي القهوة'],
];

/* حاجات متعمولة بالكود في اللعبة (مش مجسمات) */
const PROC = [
  { id: 'stripe',  ar: 'الشريط الأخضر على الحيطة' },
  { id: 'blood',   ar: 'بقع الدم' },
  { id: 'cracks',  ar: 'شقوق الحيطة' },
  { id: 'leaf',    ar: 'ضلفة الباب المكسورة' },
  { id: 'sheet',   ar: 'الملاءة (غطا النايمين)' },
];

/* الأرقام المشالة: أرقام الترقيم الأصلي (زي ما المستخدم شافها أول مرة).
   بنسيب مكانها فاضي و الترقيم ما بيتغيّرش لحد ما يخلص، بعدها نرقّم من الأول. */
const REMOVED = new Set([1, 2, 3, 4, 5, 6, 16, 20, 21, 22, 23, 28, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 41, 42, 43, 44, 45, 46, 47, 49, 50, 51, 55, 56]);

function skelBox(obj){
  obj.updateWorldMatrix(true, true);
  const box = new THREE.Box3(); const v = new THREE.Vector3(); let n = 0;
  obj.traverse(o => { if (o.isBone){ o.getWorldPosition(v); box.expandByPoint(v); n++; } });
  return n > 3 ? box : null;
}

function labelTexture(lines, opts = {}){
  const W = opts.w || 512, H = opts.h || 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.direction = 'rtl';
  if (opts.bg){
    g.fillStyle = opts.bg;
    const r = 26;
    g.beginPath();
    g.moveTo(r, 0); g.lineTo(W - r, 0); g.quadraticCurveTo(W, 0, W, r);
    g.lineTo(W, H - r); g.quadraticCurveTo(W, H, W - r, H);
    g.lineTo(r, H); g.quadraticCurveTo(0, H, 0, H - r);
    g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0);
    g.fill();
  }
  lines.forEach((ln, i) => {
    g.font = (ln.font || 'bold 120px system-ui, sans-serif');
    g.fillStyle = ln.color || '#fff';
    g.fillText(ln.text, W / 2, ln.y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

function panelTex(kind){
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, 256, 256);
  // نفس روح حيطة المستشفى: نص سفلي أغمق
  g.fillStyle = '#9c9a93'; g.fillRect(0, 150, 256, 106);
  if (kind === 'stripe'){ g.fillStyle = '#1f6b47'; g.fillRect(0, 120, 256, 34); }
  if (kind === 'blood'){
    for (let i = 0; i < 26; i++){
      const x = 40 + Math.random() * 176, y = 90 + Math.random() * 130, r = 3 + Math.random() * 12;
      g.fillStyle = `rgba(72,10,8,${(0.35 + Math.random() * 0.5).toFixed(2)})`;
      g.beginPath(); g.ellipse(x, y, r, r * (0.5 + Math.random()), Math.random(), 0, Math.PI * 2); g.fill();
    }
  }
  if (kind === 'cracks'){
    g.strokeStyle = 'rgba(30,28,26,.75)'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++){
      let x = Math.random() * 256, y = Math.random() * 120;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++){ x += (Math.random() - 0.5) * 30; y += 8 + Math.random() * 14; g.lineTo(x, y); }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* الأوض الأربع: كل واحدة مشهد لوحده، بتحمّل لوحدها، و الترقيم فيها من ١.
   التلاتة الفاضية مستنية المجسمات. */
export const ROOMS = {
  furniture: { id: 'showroom',       title: 'أوضة عرض أثاث',        sub: '٢٢ مجسم — أثاث و إضاءة و أبواب و تفاصيل حيطة' },
  chars:     { id: 'showroom-chars', title: 'أوضة شخصيات',          sub: 'فاضية — مستنية المجسمات' },
  ruined:    { id: 'showroom-ruined',title: 'أوضة مستشفى متدمرة',   sub: 'فاضية — مستنية المجسمات' },
  chars2:    { id: 'showroom-chars2',title: 'أوضة شخصيات ٢',        sub: 'فاضية — مستنية المجسمات' },
  exterior:  { id: 'showroom-exterior', title: 'الخارجي',              sub: 'المستشفى من بره — جنينة و شجر' },
};

/* ---------- المشهد الخارجي: مستشفى + جنينة + شجر ---------- */
async function buildExterior({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x9fc2e0);
  scene.fog = new THREE.Fog(0x9fc2e0, 55, 130);

  const colliders = [], mixers = [], lights = [], swayers = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshLambertMaterial({ color: 0x5d7f45 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  const amb = new THREE.AmbientLight(0xffffff, 0.85); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5c3a, 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.0); sun.position.set(20, 30, 14);
  sun.castShadow = false; scene.add(sun);

  const loader = new GLTFLoader();
  const total = 2; let done = 0;
  const report = () => { if (typeof window.__loadProgress === 'function') window.__loadProgress(done, total, Math.min(0.99, done / total), ''); };

  try {
    const g = await loader.loadAsync('assets/models/hospital_ext.glb');
    const m = g.scene;
    m.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(m); const sz = new THREE.Vector3(); box.getSize(sz);
    const sc = 34 / Math.max(0.001, Math.max(sz.x, sz.z));
    const wrap = new THREE.Group(); wrap.add(m); wrap.scale.setScalar(sc);
    const b2 = new THREE.Box3().setFromObject(wrap); const c2 = new THREE.Vector3(); b2.getCenter(c2);
    wrap.position.set(-c2.x, -b2.min.y, -c2.z - 26);
    group.add(wrap);
    const b3 = new THREE.Box3().setFromObject(wrap);
    colliders.push({ x1: b3.min.x, z1: b3.min.z, x2: b3.max.x, z2: b3.max.z });
  } catch(e){ console.warn('hospital failed', e && e.message); }
  done++; report();

  try {
    const g = await loader.loadAsync('assets/models/tree_quat.glb');
    const src = g.scene;
    const spots = [[-26,-4],[24,-6],[-30,-18],[30,-16],[-18,4],[18,2],[-34,6],[34,4],[-12,6],[12,5]];
    for (const [x, z] of spots){
      const t = src.clone(true);
      t.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
      const bb = new THREE.Box3().setFromObject(t); const ss = new THREE.Vector3(); bb.getSize(ss);
      t.scale.setScalar((6 + Math.random() * 3) / Math.max(0.001, ss.y));
      const b2 = new THREE.Box3().setFromObject(t);
      t.position.set(x - (b2.min.x + b2.max.x) / 2, -b2.min.y, z - (b2.min.z + b2.max.z) / 2);
      t.rotation.y = Math.random() * Math.PI * 2;
      group.add(t);
    }
  } catch(e){ console.warn('trees failed', e && e.message); }
  done++; report();

  return {
    def: { id: roomDef.id, room: 'exterior', cleanScene: true, fog: { color: 0x9fc2e0, density: 0 }, spawn: { x: 0, z: 22, yaw: 0 } },
    colliders, mixers, swayers, dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'exterior', roomDef, shadowLight: sun, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi); scene.remove(sun);
      scene.fog = null; scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); } });
    },
  };
}

export async function buildShowroom({ scene, quality, room = 'furniture' }){
  const roomDef = ROOMS[room] || ROOMS.furniture;
  if (room === 'exterior') return await buildExterior({ scene, quality, roomDef });
  const group = new THREE.Group();
  scene.add(group);

  const ROOM = 46, WALL_H = 4.0;
  const colliders = [];
  const mixers = [];
  const swayers = [];
  const lights = [];

  /* ---------- أرضية و حيطان ---------- */
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#7b8187'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64){
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  group.add(floor);

  // مساحة مفتوحة: مفيش حياط و لا سقف
  scene.background = new THREE.Color(0xc2c7cc);

  /* ---------- إضاءة ---------- */
  const amb = new THREE.AmbientLight(0xffffff, 1.15); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a7076, 0.7); scene.add(hemi);
  const shadowLight = new THREE.DirectionalLight(0xffffff, 0.85);
  shadowLight.position.set(6, 12, 8);
  shadowLight.castShadow = false;   // مفيش ظلال في وضع المعاينة: أخف على الجهاز
  if (shadowLight.castShadow){
    shadowLight.shadow.mapSize.set(1024, 1024);
    shadowLight.shadow.camera.left = -16; shadowLight.shadow.camera.right = 16;
    shadowLight.shadow.camera.top = 16; shadowLight.shadow.camera.bottom = -16;
    shadowLight.shadow.camera.far = 40;
  }
  scene.add(shadowLight);
  /* إضاءة محايدة: ambient + hemi + شمس بدون ظلال */

  /* ---------- قائمة العناصر ---------- */
  const allItems = [];
  for (const c of CHARACTERS) allItems.push({ kind: 'char', file: c.file, ar: c.ar, credit: c.credit, h: c.h });
  for (const f of FIXED) allItems.push({ kind: 'model', file: f.file, ar: f.ar, credit: f.credit });
  for (const d of DOORS) allItems.push({ kind: 'model', file: d.file, ar: d.ar, credit: d.credit });
  for (const [n, ar] of KIT) allItems.push({ kind: 'kit', file: n + '.glb', ar, credit: 'kenney-furniture' });
  for (const p of PROC) allItems.push({ kind: 'proc', id: p.id, ar: p.ar, credit: 'procedural' });
  // الحذف خلص: بنشيل المشال نهائياً و نرقّم الباقي من ١ من غير فجوات
  const furnitureItems = allItems.filter((_, idx) => !REMOVED.has(idx + 1));
  // التلاتة التانية فاضية دلوقتي
  const items = (room === 'furniture') ? furnitureItems : [];

  /* ---------- توزيع على شبكة ---------- */
  const COLS = 8, SPACING = 6.5;
  const rows = Math.ceil(items.length / COLS);
  const x0 = -((COLS - 1) * SPACING) / 2;
  const z0 = ((rows - 1) * SPACING) / 2;   // الصف الأول عند باب الدخول

  const labels = [];   // {num, name, x, z}
  const pedGeo = new THREE.BoxGeometry(1.35, 0.4, 1.35);
  const pedMat = new THREE.MeshLambertMaterial({ color: 0x2f3439 });

  const numTexCache = {};
  const numTex = (n) => {
    if (!numTexCache[n]) numTexCache[n] = labelTexture(
      [{ text: String(n), font: 'bold 170px system-ui, sans-serif', color: '#ffe9c9', y: 128 }],
      { bg: 'rgba(18,20,24,.92)' });
    return numTexCache[n];
  };

  const loader = new GLTFLoader();
  const total = items.filter(it => it.kind !== 'proc').length;
  let done = 0;
  const report = () => {
    if (typeof window.__loadProgress === 'function')
      window.__loadProgress(done, total, Math.min(0.99, done / Math.max(1, total)), items[done] ? items[done].file : '');
  };

  for (let i = 0; i < items.length; i++){
    const it = items[i];
    const col = i % COLS, row = Math.floor(i / COLS);
    const px = x0 + col * SPACING, pz = z0 - row * SPACING;

    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.set(px, 0.2, pz);
    ped.castShadow = true; ped.receiveShadow = true;
    group.add(ped);
    // حدود بسيطة على القاعدة
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(pedGeo), new THREE.LineBasicMaterial({ color: 0x9aa2ab, transparent: true, opacity: 0.55 }));
    edge.position.set(px, 0.2, pz);
    group.add(edge);
    colliders.push({ x1: px - 0.72, z1: pz - 0.72, x2: px + 0.72, z2: pz + 0.72 });

    // رقم على الأرض قدام القاعدة (بيبان من بعيد)
    const floorNumT = labelTexture([{ text: String(i + 1), font: 'bold 150px system-ui, sans-serif', color: '#2a2e33', y: 128 }], { w: 256, h: 256 });
    const floorNum = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: floorNumT, transparent: true, depthWrite: false }));
    floorNum.rotation.x = -Math.PI / 2;
    floorNum.position.set(px, 0.012, pz + 1.05);
    group.add(floorNum);

    // لوحة الرقم + الاسم: بتظهر بس لما تقرب
    const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(i + 1), transparent: true, depthWrite: false, opacity: 0.85 }));
    num.position.set(px, 2.42, pz);
    num.scale.set(0.5, 0.5, 1);
    group.add(num);

    const shortName = it.ar.length > 24 ? it.ar.slice(0, 23) + '…' : it.ar;
    const nameT = labelTexture([{ text: shortName, font: '600 46px system-ui, sans-serif', color: '#e9e2d4', y: 80 }], { w: 512, h: 140 });
    const nameS = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameT, transparent: true, depthWrite: false, opacity: 0.85 }));
    nameS.position.set(px, 2.02, pz);
    nameS.scale.set(1.35, 0.37, 1);
    group.add(nameS);
    labels.push({ num, name: nameS, x: px, z: pz });

    if (it.kind === 'proc'){
      const m = makeProc(it.id);
      m.position.set(px, 0.4, pz);
      group.add(m);
      continue;
    }

    try {
      const gltf = await loader.loadAsync('assets/models/' + it.file);
      const model = gltf.scene;
      model.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      // الشخصيات: نقيس من العظام (الميش متسكين بمقاس صغير)
      let size = new THREE.Vector3();
      if (it.kind === 'char'){
        const sb = skelBox(model);
        if (sb) sb.getSize(size);
        if (size.y < 0.05){ const bb = new THREE.Box3().setFromObject(model); bb.getSize(size); }
      } else {
        const bb = new THREE.Box3().setFromObject(model); bb.getSize(size);
      }
      const biggest = Math.max(size.x, size.y, size.z, 0.001);
      const s = it.kind === 'char'
        ? (it.h || 1.75) / Math.max(0.001, size.y)
        : Math.min(1.45 / biggest, 1.9 / Math.max(0.001, size.y));
      const wrap = new THREE.Group();
      wrap.add(model);
      wrap.scale.setScalar(s);
      const b2 = new THREE.Box3().setFromObject(wrap);
      const c2 = new THREE.Vector3(); b2.getCenter(c2);
      const useSkel = it.kind === 'char' ? skelBox(model) : null;
      if (useSkel){
        const sw = new THREE.Box3();
        const v = new THREE.Vector3();
        model.traverse(o => { if (o.isBone){ o.getWorldPosition(v); sw.expandByPoint(v); } });
        const sc = new THREE.Vector3(); sw.getCenter(sc);
        wrap.position.set(px - sc.x, 0.4 - sw.min.y, pz - sc.z);
      } else {
        wrap.position.set(px - c2.x, 0.4 - b2.min.y, pz - c2.z);
      }
      group.add(wrap);
      // مفيش تشغيل أنيميشن هنا: وقفة ثابتة عشان يبان المجسم نفسه
      void gltf;
    } catch (e){
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshLambertMaterial({ color: 0x8a2b26 }));
      box2.position.set(px, 0.7, pz);
      group.add(box2);
    }
    done++;
    report();
  }

  function makeProc(id){
    const g = new THREE.Group();
    if (id === 'sheet'){
      const geo = new THREE.PlaneGeometry(0.98, 1.34, 12, 16);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++){
        const x = p.getX(i), y = p.getY(i);
        const ex = (x / 0.49), ey = (y / 0.67);
        p.setZ(i, -0.11 * ex * ex * ex - 0.05 * ey * ey * ey);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xe3e8e6, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.22;
      g.add(m);
      return g;
    }
    if (id === 'leaf'){
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 2.0), new THREE.MeshLambertMaterial({ color: 0x6b4a33 }));
      m.position.y = 0.05; m.rotation.y = 0.4;
      g.add(m);
      return g;
    }
    const t = panelTex(id);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
    m.position.y = 0.85;
    g.add(m);
    return g;
  }

  /* ---------- لافتة العنوان ---------- */
  const titleT = labelTexture([
    { text: roomDef.title, font: 'bold 92px system-ui, sans-serif', color: '#ffe9c9', y: 90 },
    { text: roomDef.sub, font: '500 40px system-ui, sans-serif', color: '#cfc7b8', y: 165 },
  ], { w: 768, h: 220, bg: 'rgba(12,14,18,.85)' });
  const title = new THREE.Sprite(new THREE.SpriteMaterial({ map: titleT, transparent: true, depthWrite: false }));
  title.position.set(0, items.length ? 4.6 : 2.6, items.length ? (-z0 - 3.4) : -8);
  title.scale.set(8.2, 2.35, 1);
  group.add(title);

  const world = {
    def: { id: roomDef.id, room, cleanScene: true, fog: { color: 0xa9aeb4, density: 0.0 }, spawn: { x: 0, z: items.length ? z0 + 5.2 : 9.0, yaw: 0 } },
    colliders, mixers, swayers, dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: items, room, roomDef, shadowLight, group,
    time: 0,
    update(dt, player){
      this.time += dt;
      for (const mx of mixers) mx.update(dt);
      const px = player ? player.pos.x : 0, pz = player ? player.pos.z : 0;
      const near = 6 * 6;
      for (const L of labels){
        const dx = L.x - px, dz = L.z - pz;
        const vis = (dx * dx + dz * dz) <= near;
        if (L.num.visible !== vis){ L.num.visible = vis; L.name.visible = vis; }
      }
    },
    dispose(){
      scene.remove(group);
      scene.background = null;
      scene.remove(amb); scene.remove(hemi); scene.remove(shadowLight);
      for (const L of lights) scene.remove(L.light);
      group.traverse(o => {
        if (o.isMesh){
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          if (o.material && o.material.map && o.material.map.dispose) o.material.map.dispose();
          if (o.material && o.material.dispose) o.material.dispose();
        }
      });
    },
  };
  return world;
}

export const SHOWROOM_ITEMS = { CHARACTERS, FIXED, DOORS, KIT, PROC };

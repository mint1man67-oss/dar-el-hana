// building.js — تجميع المبنى: ٦ أدوار (بدروم + أرضي + ٣ أدوار) + السطح، ممرات و سلالم و مصاعد
// التخطيط كله من /workspace/plans/layout.py المعتمد. إحداثيات الخطة: x شرق ٠..٦٤، y شمال ٠..٤٦.
// في اللعبة: world.x = plan.x - 32 ، world.z = plan.y - 23 ، world.y = منسوب الدور.
import * as THREE from './vendor/three.module.js';

export const BUILDING_DEF = {
  id: 'building',
  variant: 'clean',
  cleanScene: true,
  fog: { color: 0xc3d0da, density: 0.0062 },
  spawn: { x: 0, y: 0, z: -41, yaw: Math.PI },
};

const W = 64, D = 46, FH = 3.4, WALL_H = 3.2, T = 0.16;
const X = (px) => px - 32;
const Z = (py) => py - 23;

export const LEVELS = [
  { key: 'basement', ar: 'البدروم',       en: 'BASEMENT',    y: -3.4 },
  { key: 'ground',   ar: 'الدور الأرضي',  en: 'GROUND',      y: 0    },
  { key: 'first',    ar: 'الدور الأول',   en: 'FIRST FLOOR', y: 3.4  },
  { key: 'second',   ar: 'الدور التاني',  en: 'SECOND FLOOR',y: 6.6  },
  { key: 'third',    ar: 'الدور التالت',  en: 'THIRD FLOOR', y: 9.8  },
  { key: 'roof',     ar: 'السطح',         en: 'ROOFTOP',     y: 13.0 },
];

/* الممرات (نفسها في كل دور) */
const CORR = [
  { x1: 0,    y1: 12.6, x2: 64,   y2: 15.6 },  // الممر الرئيسي
  { x1: 8.6,  y1: 15.6, x2: 11.6, y2: 46   },  // ممر الجناح الغربي
  { x1: 52.4, y1: 15.6, x2: 55.4, y2: 46   },  // ممر الجناح الشرقي
  { x1: 20,   y1: 43,   x2: 44,   y2: 46   },  // الممر الشمالي
];

/* الكور (مصاعد + سلالم) — المركزي هو اللي شغّال دلوقتي */
const CORE = { x1: 38, y1: 0, x2: 42, y2: 12.6 };
const SHAFT = { x1: 38.5, y1: 0.7, x2: 40.9, y2: 3.0 };
const STAIR = { x1: 38.7, y1: 6.2, x2: 41.3, y2: 11.8 };
const STAIR_RISE = 3.4, STAIR_RUN = 5.6, STAIR_STEPS = 17;

/* الكورات: أسانسير + سلم — من المخطط المعتمد.
   entry = ناحية دخول الكور من الممر (n = الشمال، s = الجنوب) */
const CORES = [
  { key: 'main', ar: 'مصاعد و سلم', en: 'LIFTS + STAIR', entry: 'n',
    doorA: 38.3, doorB: 41.7,
    core: { x1: 38, y1: 0, x2: 42, y2: 12.6 },
    shaft: { x1: 38.5, y1: 0.7, x2: 40.9, y2: 3.0 },
    stair: { x1: 38.7, y1: 6.2, x2: 41.3, y2: 11.8 }, rise: 3.4, steps: 17, dir: -1 },
  { key: 'west', ar: 'أسانسير و سلم غربي', en: 'WEST LIFT + STAIR', entry: 's',
    doorA: 12.6, doorB: 15.2,
    core: { x1: 11.6, y1: 16, x2: 20, y2: 22 },
    shaft: { x1: 17.2, y1: 19.6, x2: 19.6, y2: 21.7 },
    stair: { x1: 12.0, y1: 17.4, x2: 14.6, y2: 21.2 }, rise: 3.4, steps: 18, dir: 1 },
  { key: 'east', ar: 'أسانسير و سلم شرقي', en: 'EAST LIFT + STAIR', entry: 's',
    doorA: 44.8, doorB: 47.4,
    core: { x1: 44, y1: 16, x2: 52.4, y2: 22 },
    shaft: { x1: 49.6, y1: 19.6, x2: 52.0, y2: 21.7 },
    stair: { x1: 44.6, y1: 17.4, x2: 47.2, y2: 21.2 }, rise: 3.4, steps: 18, dir: 1 },
];

/* سلالم الطوارئ في الركنين الشماليين: قلبة واحدة + بَسطة عند أعلى القلبة */
const ESCAPES = [
  { key: 'escW', ar: 'سلم طوارئ غربي', en: 'WEST FIRE STAIR', entry: 'e',
    flight: { x1: 1.6, y1: 41.4, x2: 4.6, y2: 43.0 }, dir: -1, rise: 3.4, steps: 15,
    lobby: { x1: 5, y1: 41, x2: 8.6, y2: 46 }, doorY: [41.6, 42.9] },
  { key: 'escE', ar: 'سلم طوارئ شرقي', en: 'EAST FIRE STAIR', entry: 'w',
    flight: { x1: 59.4, y1: 41.4, x2: 62.4, y2: 43.0 }, dir: 1, rise: 3.4, steps: 15,
    lobby: { x1: 55.4, y1: 41, x2: 59, y2: 46 }, doorY: [41.6, 42.9] },
];

/* أوض كل دور: [x1,y1,x2,y2, عربي, إنجليزي, مفتاح أوضة العرض أو null] */
const ROOMS = {
  basement: [
    [0,0,30,16,'الجراج — الزوار','PARKING','garage'],
    [30,0,46,16,'الجراج — الموظفين','PARKING STAFF',null],
    [46,0,56,16,'جراج الإسعاف','AMBULANCE',null],
    [56,0,64,16,'البرامب','RAMP',null],
    [0,16,8.6,30,'المغسلة و البياض','LAUNDRY','laundry'],
    [0,30,8.6,41,'النفايات الطبية','MED WASTE',null],
    [11.6,22,20,34,'مخزن الخدمة','SERVICE STORE',null],
    [11.6,34,20,41,'غرفة المضخات','PUMPS',null],
    [44,22,52.4,34,'الكهرباء الرئيسية','ELECTRICAL','technical'],
    [55.4,16,64,26,'المولد و التحويل','GENERATOR',null],
    [55.4,26,64,34,'غرفة السيرفر','SERVER',null],
    [20,34,32,43,'مدخل المشاة','PEDESTRIAN',null],
    [32,34,44,43,'ممر الخدمة','SERVICE',null],
    [20,16,44,34,'جراج تحت الفناء','PARKING',null],
  ],
  ground: [
    [0,0,12,12.6,'الكافيتريا','CAFETERIA','cafeteria'],
    [12,0,18,12.6,'تبديل الملابس','LOCKER','locker'],
    [18,0,22,2.5,'حمام المدير','DIRECTOR BATH','bathmodern'],
    [18,2.5,22,12.6,'مكتب المدير','DIRECTOR',null],
    [22,0,26,12.6,'قسم الإدارة','ADMIN',null],
    [26,0,38,12.6,'لوبي الاستقبال','RECEPTION','lobby'],
    [42,0,48,12.6,'الحمام العام','PUBLIC WC',null],
    [48,0,54,12.6,'غرفة الكاميرات','CCTV','cameras'],
    [54,0,59,12.6,'صالة الموظفين','STAFF LOUNGE','stafflounge'],
    [59,0,64,12.6,'مدخل الموظفين','STAFF ENTRANCE',null],
    [0,16,8.6,30,'مخزن اللوكر','LOCKER STORE',null],
    [0,30,8.6,41,'غرف الخدمة','SERVICE',null],
    [11.6,22,20,34,'غرفة اجتماعات','MEETING','boardroom'],
    [11.6,34,20,41,'مخزن الأثاث','FURNITURE',null],
    [20,34,32,43,'صالة الأنشطة','ACTIVITIES',null],
    [32,34,44,43,'مخزن الأنشطة','ACT STORE',null],
    [44,22,52.4,34,'عنبر ٧ — قديم','WARD 7 OLD',null],
    [55.4,16,64,34,'عنبر ٧','WARD 7','ward7'],
    [55.4,34,64,41,'ملحق عنبر ٧','WARD 7 ANNEX',null],
  ],
  first: [
    [0,0,16,12.6,'الطوارئ و الإنعاش','EMERGENCY','er'],
    [16,0,28,12.6,'الأشعة و التحاليل','X-RAY',null],
    [28,0,30,12.6,'تحكم الأشعة','X-RAY CTRL',null],
    [30,0,34,12.6,'مخزن الأشعة','X-RAY STORE',null],
    [34,0,38,6,'أوضة الاستشارة','CONSULT','consult'],
    [34,6,38,12.6,'أوضة الهدوء','QUIET ROOM',null],
    [42,0,48,12.6,'استقبال العيادة','OPD RECEPTION',null],
    [48,0,56,12.6,'عيادات الفحص','EXAM ROOMS','clinic'],
    [56,0,62,12.6,'الصيدلية','PHARMACY','pharmacy'],
    [62,0,64,12.6,'مخزن الأدوية','DRUG STORE',null],
    [0,16,8.6,28,'سكن الأطباء','ON-CALL','oncall'],
    [0,28,8.6,38,'صالة الأطباء','ON-CALL LOUNGE',null],
    [0,38,8.6,41,'حمامات الزوار','RESTROOMS',null],
    [11.6,22,20,34,'مكاتب الأطباء','DOCTORS',null],
    [11.6,34,20,41,'مخزن طبي','MED STORE',null],
    [20,34,32,43,'انتظار و ممر','WAITING',null],
    [32,34,44,43,'غرفة معدات','EQUIPMENT',null],
    [44,22,52.4,34,'غرف مرضى','PATIENT ROOMS',null],
    [55.4,16,64,34,'صالات الجناح','WING LOUNGES',null],
    [55.4,34,64,41,'مخزن الجناح','WING STORE',null],
  ],
  second: [
    [0,16,8.6,30,'عنبر ٥ — سيدات','WARD 5','ward5'],
    [0,30,8.6,41,'عنبر ٥ — صالة','WARD 5 LOUNGE',null],
    [11.6,22,20,34,'عنبر ٥ — تمريض','WARD 5 NURSING',null],
    [11.6,34,20,41,'عنبر ٥ — غرف','WARD 5 BEDS',null],
    [44,22,52.4,34,'عنبر ١ — ذكور','WARD 1','ward1'],
    [55.4,16,64,34,'عنبر ١ — تمريض','WARD 1 NURSING',null],
    [55.4,34,64,41,'عنبر ١ — غرف','WARD 1 BEDS',null],
    [0,0,16,12.6,'عنبر ٦ — سيدات','WARD 6','ward6'],
    [16,0,30,12.6,'عنبر ٦ — صالة','WARD 6 LOUNGE',null],
    [30,0,34,12.6,'مخزن البياض','LINEN',null],
    [34,0,38,12.6,'غرفة نظافة','HOUSEKEEPING',null],
    [42,0,52,12.6,'عنبر ٢ — ذكور','WARD 2','ward2'],
    [52,0,64,12.6,'عنبر ٢ — تمريض','WARD 2 NURSING',null],
  ],
  third: [
    [0,0,10,12.6,'جلسات جماعية ١','GROUP 1','groups1'],
    [10,0,20,12.6,'جلسات جماعية ٢','GROUP 2','groups2'],
    [20,0,30,12.6,'قاعة الاجتماعات','CONFERENCE',null],
    [30,0,34,12.6,'مكتب تحضير','PREP',null],
    [34,0,38,12.6,'انتظار صغير','WAITING',null],
    [42,0,52,12.6,'ترفيه داخلي','RECREATION',null],
    [52,0,64,12.6,'حمامات','WCs',null],
    [0,16,8.6,30,'مكاتب الإدارة الطبية','ADMIN OFFICES',null],
    [0,30,8.6,41,'غرفة اجتماعات غربية','MEETING',null],
    [11.6,22,20,34,'مكتبة و أرشيف','LIBRARY',null],
    [11.6,34,20,41,'أرشيف مقفول','ARCHIVE',null],
    [44,22,52.4,34,'مكاتب الأطباء','DOCTORS',null],
    [55.4,16,64,34,'قاعة محاضرات','LECTURE',null],
    [55.4,34,64,41,'مخزن','STORE',null],
  ],
  roof: [
    [0,0,30,16,'التكييف و التهوية','HVAC',null],
    [30,0,38,16,'خزانات المياه','WATER TANKS',null],
    [42,0,46,16,'المضخات','PUMPS',null],
    [46,0,56,16,'معدات الاتصالات','COMMS',null],
    [0,16,8.6,30,'ورشة الصيانة','WORKSHOP',null],
    [0,30,8.6,41,'تراس الموظفين','STAFF TERRACE',null],
    [11.6,22,20,34,'معدات ميكانيكية','MECHANICAL',null],
    [11.6,34,20,41,'مخزن السطح','ROOF STORE',null],
    [44,22,52.4,34,'مداخن و شفاطات','STACKS',null],
    [55.4,16,64,34,'معدات تبريد','CHILLERS',null],
    [20,34,44,43,'ممرات الخدمة','WALKWAYS',null],
  ],
};

/* ---------------- أدوات ---------------- */
function gridTex(bg, line, cells, rep) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line; g.lineWidth = 2;
  const s = 256 / cells;
  for (let i = 0; i <= cells; i++) {
    g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i * s); g.lineTo(256, i * s); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mergeList(list) {
  let vc = 0, ic = 0;
  for (const g of list) {
    vc += g.attributes.position.count;
    ic += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
  const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
  let vo = 0, io = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
    const gi = g.index ? g.index.array : null;
    const n = g.attributes.position.count;
    if (gi) { for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
    else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
    vo += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/* ---------------- البناء ---------------- */
export async function buildBuilding({ scene, quality, renderer }) {
  const root = new THREE.Group(); scene.add(root);
  const colliders = [];
  const interactables = [];
  const lights = [];
  const geos = new Map();          // مادة → مصفوفة هندسات
  const add = (mat, g) => { if (!geos.has(mat)) geos.set(mat, []); geos.get(mat).push(g); };

  /* مواد */
  const floorMat = new THREE.MeshStandardMaterial({ map: gridTex('#cfd4d6', '#b3bcc0', 2, [26, 19]), roughness: 0.72, metalness: 0.02, envMapIntensity: 0.25 });
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xe9e4d9, roughness: 0.94, envMapIntensity: 0.22 });
  const dadoMat  = new THREE.MeshStandardMaterial({ color: 0x9aada8, roughness: 0.9, envMapIntensity: 0.2 });
  const slabMat  = new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.95, envMapIntensity: 0.18 });
  const concMat  = new THREE.MeshStandardMaterial({ color: 0xbfc3c6, roughness: 0.9, envMapIntensity: 0.2 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xb6c0c6, metalness: 0.35, roughness: 0.4, envMapIntensity: 0.5 });
  const doorMat  = new THREE.MeshStandardMaterial({ color: 0xa98c6b, roughness: 0.62, envMapIntensity: 0.3 });
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x7d7469, roughness: 0.72, envMapIntensity: 0.25 });
  const steelLite = new THREE.MeshStandardMaterial({ color: 0xc3ccd1, metalness: 0.22, roughness: 0.42, envMapIntensity: 0.45 });
  const visionMat = new THREE.MeshStandardMaterial({ color: 0x54646d, roughness: 0.55, envMapIntensity: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const lampMat  = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xfff2dc, emissiveIntensity: 1.1, roughness: 0.5 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3236, roughness: 0.85 });
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ad, roughness: 0.96, envMapIntensity: 0.2 });

  /* مواد الواجهة: حجر رملي ببلاطات، إطار معدني، عتبات، قاعدة داكنة */
  const stoneTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#d3cbb8'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = Math.random() * 2.2;
      g.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.05) + ')';
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(140,132,116,.55)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.4);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const stoneMat  = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xf2ecdf, roughness: 0.88, envMapIntensity: 0.24 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x8e887c, roughness: 0.96, envMapIntensity: 0.18 });
  const trimMat   = new THREE.MeshStandardMaterial({ color: 0xe8e1d1, roughness: 0.78, envMapIntensity: 0.22 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0x454c52, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.5 });
  const sillMat   = new THREE.MeshStandardMaterial({ color: 0xded6c4, roughness: 0.8, envMapIntensity: 0.24 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, metalness: 0.62, roughness: 0.34, envMapIntensity: 0.6 });

  /* أرض الموقع: أسفلت + رصيف + خطوط + شجر */
  const asphaltTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#4b4f52'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = 60 + Math.random() * 45;
      g.fillStyle = 'rgba(' + (v | 0) + ',' + ((v + 3) | 0) + ',' + ((v + 5) | 0) + ',' + (0.25 + Math.random() * 0.5) + ')';
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(28, 18);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.95, envMapIntensity: 0.12 });
  const paveTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#b9b7ae'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,118,110,.55)'; g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const paveMat  = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9, envMapIntensity: 0.16 });
  const curbMat  = new THREE.MeshStandardMaterial({ color: 0xd7d2c4, roughness: 0.85 });
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xe8e6de, roughness: 0.8 });
  const leafMat  = new THREE.MeshStandardMaterial({ color: 0x4d6b41, roughness: 0.95 });
  const leaf2Mat = new THREE.MeshStandardMaterial({ color: 0x5d7a4b, roughness: 0.95 });
  const barkMat  = new THREE.MeshStandardMaterial({ color: 0x5b4736, roughness: 0.95 });

  const box = (mat, px, py, pz, sx, sy, sz, rotY = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rotY) g.rotateY(rotY);
    g.translate(X(px), py, Z(pz));
    add(mat, g);
  };
  // صندوق بدوران حول X كمان (للدرابزين المايل)
  const boxR = (mat, px, py, pz, sx, sy, sz, rx = 0, ry = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (ry) g.rotateY(ry);
    if (rx) g.rotateX(rx);
    g.translate(X(px), py, Z(pz));
    add(mat, g);
  };
  const coll = (px1, py1, px2, py2, y1, y2) => colliders.push({
    x1: X(Math.min(px1, px2)), z1: Z(Math.min(py1, py2)),
    x2: X(Math.max(px1, px2)), z2: Z(Math.max(py1, py2)), y1, y2,
  });

  /* حيطة بفتحات: من (ax,ay) لـ (bx,by) — أفقية أو رأسية */
  const wallWithOpenings = (ax, ay, bx, by, y, openings, mat = wallMat, h = WALL_H) => {
    const horiz = Math.abs(by - ay) < 0.01;
    const a = horiz ? Math.min(ax, bx) : Math.min(ay, by);
    const b = horiz ? Math.max(ax, bx) : Math.max(ay, by);
    const ops = (openings || []).slice().sort((p, q) => p.a - q.a);
    let cur = a;
    const solid = (s, e) => {
      if (e - s < 0.02) return;
      const mid = (s + e) / 2, len = e - s;
      if (horiz) { box(mat, mid, y + h / 2, ay, len, h, T); coll(s, ay - T / 2, e, ay + T / 2, y, y + h); }
      else { box(mat, ax, y + h / 2, mid, T, h, len); coll(ax - T / 2, s, ax + T / 2, e, y, y + h); }
    };
    for (const op of ops) {
      const s = Math.max(a, op.a), e = Math.min(b, op.b);
      if (e <= s) continue;
      solid(cur, s);
      // عتب فوق الباب
      if (op.h && op.h < h) {
        const mid = (s + e) / 2, len = e - s;
        if (horiz) box(mat, mid, y + (op.h + h) / 2, ay, len, h - op.h, T);
        else box(mat, ax, y + (op.h + h) / 2, mid, T, h - op.h, len);
      }
      cur = e;
    }
    solid(cur, b);
  };

  /* ---------- ألواح الأدوار ---------- */
  const slabsFor = (lv, isBase, isRoof) => {
    const y = lv.y;
    const slab = (x1, y1, x2, y2) => {
      box(slabMat, (x1 + x2) / 2, y - 0.1, (y1 + y2) / 2, x2 - x1, 0.2, y2 - y1);
      if (!isRoof) {
        // بلاط الأرضية فوق اللوح
        const g = new THREE.PlaneGeometry(x2 - x1, y2 - y1);
        g.rotateX(-Math.PI / 2);
        g.translate(X((x1 + x2) / 2), y + 0.005, Z((y1 + y2) / 2));
        add(floorMat, g);
      }
    };
    // قطع مستطيل إلى ألواح مع خرم (شبكة على حدود الخرم)
    const slabMinus = (R, holes) => {
      const cuts = holes.filter(h => h.x2 > R.x1 && h.x1 < R.x2 && h.y2 > R.y1 && h.y1 < R.y2);
      const ys = [R.y1, R.y2];
      for (const h of cuts) { ys.push(Math.max(R.y1, h.y1), Math.min(R.y2, h.y2)); }
      const us = [...new Set(ys)].sort((a, b) => a - b);
      for (let i = 0; i < us.length - 1; i++) {
        const a = us[i], b = us[i + 1];
        if (b - a < 0.02) continue;
        const spans = cuts.filter(h => h.y1 < b - 0.001 && h.y2 > a + 0.001)
          .map(h => [Math.max(R.x1, h.x1), Math.min(R.x2, h.x2)])
          .filter(sp => sp[1] - sp[0] > 0.01)
          .sort((p2, q2) => p2[0] - q2[0]);
        let cur = R.x1;
        for (const [hx1, hx2] of spans) {
          if (hx1 > cur + 0.01) slab(cur, a, hx1, b);
          cur = Math.max(cur, hx2);
        }
        if (cur < R.x2 - 0.01) slab(cur, a, R.x2, b);
      }
    };
    if (isBase) {
      slab(0, 0, 64, 46);
      return;
    }
    // الجنوب (فيه فتحة المصعد و بئر السلم)
    slab(0, 0, 38, 16);
    slab(42, 0, 64, 16);
    slab(38, 0, 42, SHAFT.y1 - 0.05);
    slab(38, SHAFT.y2 + 0.05, 42, STAIR.y1 - 0.05);
    slab(38, STAIR.y2 + 0.05, 42, 16);
    // الغرب و الشرق و الشمال (الفناء مفتوح) — مع خرم الكورات و قلبات سلالم الطوارئ
    const holes = [];
    for (const c of CORES) {
      if (c.key === 'main') continue;
      holes.push({ x1: c.shaft.x1, y1: c.shaft.y1, x2: c.shaft.x2, y2: c.shaft.y2 });
      holes.push({ x1: c.stair.x1, y1: c.stair.y1, x2: c.stair.x2, y2: c.stair.y2 });
    }
    for (const e of ESCAPES) holes.push({ x1: e.flight.x1, y1: e.flight.y1, x2: e.flight.x2, y2: e.flight.y2 });
    slabMinus({ x1: 0, y1: 16, x2: 20, y2: 46 }, holes);
    slabMinus({ x1: 44, y1: 16, x2: 64, y2: 46 }, holes);
    slab(20, 34, 44, 46);
  };

  /* ---------- الأبواب: مشتقة من موقع الأوضة ---------- */
  /* حدود الممرات: كل حافة أفقية أو رأسية لممر */
  const CORR_EDGES = [];
  for (const c of CORR) {
    CORR_EDGES.push({ ax: 'h', v: c.y1, a: c.x1, b: c.x2 }, { ax: 'h', v: c.y2, a: c.x1, b: c.x2 });
    CORR_EDGES.push({ ax: 'v', v: c.x1, a: c.y1, b: c.y2 }, { ax: 'v', v: c.x2, a: c.y1, b: c.y2 });
  }
  /* هل الضلع على ممر؟ بتراكب معتبر */
  const edgeOnCorridor = (ax, v, a, b, tol = 0.62) => {
    for (const e of CORR_EDGES) {
      if (e.ax !== ax) continue;
      if (Math.abs(e.v - v) > tol) continue;
      if (Math.min(b, e.b) - Math.max(a, e.a) > 1.6) return true;
    }
    return false;
  };
  /* أقرب باب لممر: بيرجع الضلع و مكان الباب في وسط التراكب (مش وسط الأوضة) */
  const doorCandidates = (r) => {
    const [x1, y1, x2, y2] = r;
    const cands = [];
    for (const e of CORR_EDGES) {
      if (e.ax === 'h') {
        for (const side of ['n', 's']) {
          const y = side === 'n' ? y2 : y1;
          if (Math.abs(e.v - y) > 0.62) continue;
          const o1 = Math.max(x1, e.a), o2 = Math.min(x2, e.b);
          if (o2 - o1 < 1.8) continue;
          cands.push({ side, px: (o1 + o2) / 2, py: y, gap: Math.abs(e.v - y) });
        }
      } else {
        for (const side of ['e', 'w']) {
          const x = side === 'e' ? x2 : x1;
          if (Math.abs(e.v - x) > 0.62) continue;
          const o1 = Math.max(y1, e.a), o2 = Math.min(y2, e.b);
          if (o2 - o1 < 1.8) continue;
          cands.push({ side, px: x, py: (o1 + o2) / 2, gap: Math.abs(e.v - x) });
        }
      }
    }
    cands.sort((a, b) => a.gap - b.gap);
    return cands;
  };
  /* الأوض اللي ملهاش واجهة على ممر (حمام جوّه جناح، أوضة استشارة جوّه بلوك):
     الباب على الجدار المشترك مع أوضة تانية ليها ممر */
  const sharesEdge = (o, side, v, a, b) => {
    const [ox1, oy1, ox2, oy2] = o;
    if (side === 'n' || side === 's') {
      if (Math.abs(oy1 - v) > 0.3 && Math.abs(oy2 - v) > 0.3) return null;
      const o1 = Math.max(a, ox1), o2 = Math.min(b, ox2);
      if (o2 - o1 < 1.4) return null;
      return { px: (o1 + o2) / 2, py: v };
    }
    if (Math.abs(ox1 - v) > 0.3 && Math.abs(ox2 - v) > 0.3) return null;
    const o1 = Math.max(a, oy1), o2 = Math.min(b, oy2);
    if (o2 - o1 < 1.4) return null;
    return { px: v, py: (o1 + o2) / 2 };
  };
  const doorsFor = (lv) => {
    const list = [];
    const rooms = ROOMS[lv.key] || [];
    const hasCorr = (r) => {
      const [x1, y1, x2, y2] = r;
      return edgeOnCorridor('h', y1, x1, x2) || edgeOnCorridor('h', y2, x1, x2)
        || edgeOnCorridor('v', x1, y1, y2) || edgeOnCorridor('v', x2, y1, y2);
    };
    for (const r of rooms) {
      const [x1, y1, x2, y2, ar, en, show] = r;
      const c = doorCandidates(r);
      if (c.length) {
        list.push({ px: c[0].px, py: c[0].py, side: c[0].side, ar, en, show, r });
        continue;
      }
      // مفيش واجهة على ممر: نشوف أوضة جارة ليها ممر
      const sides = [
        { side: 'n', v: y2, a: x1, b: x2 }, { side: 's', v: y1, a: x1, b: x2 },
        { side: 'e', v: x2, a: y1, b: y2 }, { side: 'w', v: x1, a: y1, b: y2 },
      ];
      let placed = null;
      for (const sd of sides) {
        for (const o of rooms) {
          if (o === r) continue;
          const hit = sharesEdge(o, sd.side, sd.v, sd.a, sd.b);
          if (!hit) continue;
          if (!hasCorr(o)) continue;
          placed = { side: sd.side, px: hit.px, py: hit.py };
          break;
        }
        if (placed) break;
      }
      if (!placed) continue;
      list.push({ px: placed.px, py: placed.py, side: placed.side, ar, en, show, r });
    }
    return list;
  };

  const doorOpenings = (lv, edge) => {
    const ops = [];
    for (const d of doorsFor(lv)) {
      if (d.side !== edge) continue;
      ops.push({ a: (edge === 'n' || edge === 's' ? d.px : d.py) - 0.6, b: (edge === 'n' || edge === 's' ? d.px : d.py) + 0.6, h: 2.15 });
    }
    return ops;
  };

  /* ---------- لوحات اللافتات: أطلس واحد لكل دور ---------- */
  const makeSignAtlas = (doors, lv) => {
    const items = [{ ar: lv.ar, en: lv.en, head: true }].concat(doors.map(d => ({ ar: d.ar, en: d.en })));
    const liftIdx = items.length;
    items.push({ ar: 'أسانسير و سلم', en: 'LIFT + STAIR' });
    const fireIdx = items.length;
    items.push({ ar: 'مخرج طوارئ', en: 'FIRE EXIT' });
    const per = 8, cellW = 512, cellH = 128;
    const rows = Math.ceil(items.length / per);
    const c = document.createElement('canvas');
    c.width = per * cellW; c.height = rows * cellH;
    const g = c.getContext('2d');
    g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, c.width, c.height);
    items.forEach((it, i) => {
      const cx = (i % per) * cellW, cy = Math.floor(i / per) * cellH;
      g.fillStyle = it.head ? '#e7e2d4' : '#f7f4ec';
      g.fillRect(cx, cy, cellW, cellH);
      g.strokeStyle = '#b9b3a4'; g.lineWidth = 4; g.strokeRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
      g.fillStyle = '#20282c';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 54;
      g.font = `700 ${fs}px Tahoma, DejaVu Sans, sans-serif`;
      while (g.measureText(it.ar).width > cellW - 40 && fs > 22) { fs -= 4; g.font = `700 ${fs}px Tahoma, DejaVu Sans, sans-serif`; }
      g.fillText(it.ar, cx + cellW / 2, cy + cellH * 0.38);
      g.fillStyle = '#5a6569';
      g.font = '600 26px Segoe UI, DejaVu Sans, sans-serif';
      g.fillText(it.en || '', cx + cellW / 2, cy + cellH * 0.74);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 });
    return { tex: t, per, rows, count: items.length, mat, liftIdx, fireIdx };
  };

  const addSign = (atlas, idx, px, py, y, rotY, w = 1.15, h = 0.29, mat = null) => {
    const g = new THREE.PlaneGeometry(w, h);
    const col = idx % atlas.per, row = Math.floor(idx / atlas.per);
    const u0 = col / atlas.per, u1 = (col + 1) / atlas.per;
    const v1 = 1 - row / atlas.rows, v0 = 1 - (row + 1) / atlas.rows;
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    g.rotateY(rotY);
    g.translate(X(px), y, Z(py));
    add(mat || atlas.mat, g);
  };

  /* ---------- لافتات بنص عربي فوق و إنجليزي تحته (تكستشر مستقل لكل نوع) ---------- */
  const makeLabelMat = (ar, en, w = 1024, h = 320) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b9b3a4'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#20282c';
    let fs = 116;
    g.font = `700 ${fs}px Tahoma, DejaVu Sans, sans-serif`;
    while (g.measureText(ar).width > w - 60 && fs > 40) { fs -= 6; g.font = `700 ${fs}px Tahoma, DejaVu Sans, sans-serif`; }
    g.fillText(ar, w / 2, h * 0.36);
    g.fillStyle = '#5a6569';
    g.font = '600 60px Segoe UI, DejaVu Sans, sans-serif';
    g.fillText(en, w / 2, h * 0.77);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 });
  };
  const matLiftSign = makeLabelMat('أسانسير و سلم', 'LIFT + STAIR');
  const matFireSign = makeLabelMat('مخرج طوارئ', 'FIRE EXIT');
  const signQuad = (mat, px, py, y, rot, w, h) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(rot); g.translate(X(px), y, Z(py));
    add(mat, g);
  };

  /* لوحة إرشاد الدور: خريطة مبسطة + «أنت هنا» + أقسام الدور */
  const makeDirBoard = (lv) => {
    const w = 1024, h = 700;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#eef1ef'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7e8c8f'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#1f3a44'; g.fillRect(0, 0, w, 96);
    g.fillStyle = '#f2f5f3'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 52px Tahoma, DejaVu Sans, sans-serif';
    g.fillText('دليل الدور', w / 2, 40);
    g.font = '600 26px Segoe UI, DejaVu Sans, sans-serif';
    g.fillText('FLOOR DIRECTORY', w / 2, 76);
    // مخطط مبسط: مستطيل المبنى + الممر + الكورات
    const bx = 70, by = 150, bw = 470, bh = 470;
    g.strokeStyle = '#3c545c'; g.lineWidth = 8; g.strokeRect(bx, by, bw, bh);
    g.fillStyle = '#c9d6d3';
    g.fillRect(bx + 8, by + bh * 0.44, bw - 16, bh * 0.12);          // الممر الرئيسي
    g.fillRect(bx + bw * 0.13, by + bh * 0.44, bw * 0.05, bh * 0.56); // ممر غربي
    g.fillRect(bx + bw * 0.82, by + bh * 0.44, bw * 0.05, bh * 0.56); // ممر شرقي
    g.fillStyle = '#9fb3ae';
    g.fillRect(bx + bw * 0.58, by + 8, bw * 0.06, bh * 0.42);         // كور رئيسي
    g.fillRect(bx + bw * 0.16, by + bh * 0.44, bw * 0.1, bh * 0.1);   // كور غربي
    g.fillRect(bx + bw * 0.74, by + bh * 0.44, bw * 0.1, bh * 0.1);   // كور شرقي
    g.fillStyle = '#c0392b';
    g.beginPath(); g.arc(bx + bw * 0.21, by + bh * 0.5, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1f3a44'; g.font = '700 24px Tahoma, DejaVu Sans, sans-serif';
    g.fillText('أنت هنا', bx + bw * 0.21, by + bh * 0.5 + 40);
    // قائمة الأقسام
    const rows = (ROOMS[lv.key] || []).slice(0, 7).map(r => r[4]);
    g.textAlign = 'right'; g.fillStyle = '#1f3a44';
    g.font = '700 34px Tahoma, DejaVu Sans, sans-serif';
    rows.forEach((t, i) => {
      const yy = 180 + i * 62;
      g.fillStyle = i % 2 ? '#dde5e2' : '#e7ecea';
      g.fillRect(590, yy - 26, 390, 50);
      g.fillStyle = '#1f3a44';
      g.fillText(t, 960, yy);
    });
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.12 });
  };

  /* ---------- الدور: ألواح + حياط + أبواب ---------- */
  LEVELS.forEach((lv, li) => {
    const isBase = lv.key === 'basement';
    const isRoof = lv.key === 'roof';
    slabsFor(lv, isBase, isRoof);

    const doors = doorsFor(lv);
    const atlas = makeSignAtlas(doors, lv);

    // حواف الممر الرئيسي
    const southDoors = doorOpenings(lv, 'n');      // أبواب الأوض اللي جنوب الممر
    const northDoors = doorOpenings(lv, 's');      // أبواب الأوض اللي شمال الممر
    const mainSouthOps = southDoors.concat([{ a: CORE.x1, b: CORE.x2, h: 2.4 }]);
    const mainNorthOps = northDoors.concat([
      { a: 8.6, b: 11.6, h: 2.4 }, { a: 52.4, b: 55.4, h: 2.4 },
      { a: CORES[1].doorA, b: CORES[1].doorB, h: 2.4 },
      { a: CORES[2].doorA, b: CORES[2].doorB, h: 2.4 },
    ]);
    const escWestOps = [{ a: 41.6, b: 42.9, h: 2.2 }];
    const escEastOps = [{ a: 41.6, b: 42.9, h: 2.2 }];
    wallWithOpenings(0, 12.6, 64, 12.6, lv.y, mainSouthOps);
    wallWithOpenings(0, 15.6, 64, 15.6, lv.y, mainNorthOps);

    // حواف ممرات الأجنحة
    wallWithOpenings(8.6, 15.6, 8.6, 46, lv.y, doorOpenings(lv, 'e').concat(escWestOps));
    wallWithOpenings(11.6, 15.6, 11.6, 46, lv.y, doorOpenings(lv, 'w'));
    wallWithOpenings(52.4, 15.6, 52.4, 46, lv.y, doorOpenings(lv, 'w'));
    wallWithOpenings(55.4, 15.6, 55.4, 46, lv.y, doorOpenings(lv, 'e').concat(escEastOps));

    // الممر الشمالي
    wallWithOpenings(20, 43, 44, 43, lv.y, []);
    wallWithOpenings(20, 46, 44, 46, lv.y, []);

    // حوائط داخلية بين الأوض — من غير تكرار و من غير حواف الممرات أو الواجهة
    {
      const seenP = new Set();
      for (const r of (ROOMS[lv.key] || [])) {
        const [rx1, ry1, rx2, ry2] = r;
        const sides = [
          { ax: 'h', v: ry2, a: rx1, b: rx2, side: 'n' },
          { ax: 'h', v: ry1, a: rx1, b: rx2, side: 's' },
          { ax: 'v', v: rx2, a: ry1, b: ry2, side: 'e' },
          { ax: 'v', v: rx1, a: ry1, b: ry2, side: 'w' },
        ];
        for (const sd of sides) {
          if (sd.b - sd.a < 0.6) continue;
          if (sd.ax === 'h' && (sd.v < 0.2 || sd.v > 45.8)) continue;
          if (sd.ax === 'v' && (sd.v < 0.2 || sd.v > 63.8)) continue;
          if (edgeOnCorridor(sd.ax, sd.v, sd.a, sd.b, 0.32)) continue;
          const key = sd.ax + ':' + sd.v.toFixed(2) + ':' + sd.a.toFixed(2) + ':' + sd.b.toFixed(2);
          if (seenP.has(key)) continue;
          seenP.add(key);
          const ops = doorOpenings(lv, sd.side).filter(o => o.a >= sd.a - 0.2 && o.b <= sd.b + 0.2);
          if (sd.ax === 'h') wallWithOpenings(sd.a, sd.v, sd.b, sd.v, lv.y, ops);
          else wallWithOpenings(sd.v, sd.a, sd.v, sd.b, lv.y, ops);
        }
      }
    }

    // حواف المبنى الخارجية
    const entrance = (lv.key === 'ground') ? [{ a: 26, b: 38, h: 2.6 }] : [];
    const noWin = (lv.key === 'basement' || lv.key === 'roof');
    const winS = [], winW = [], winE = [];
    if (!noWin) {
      for (let x = 1.4; x < 62; x += 4.2) {
        if (lv.key === 'ground' && x > 24 && x < 39) continue;
        winS.push({ a: x, b: x + 3.0, h: 2.35 });
      }
      for (let y2 = 18; y2 < 44; y2 += 4.2) { winW.push({ a: y2, b: y2 + 3.0, h: 2.35 }); winE.push({ a: y2, b: y2 + 3.0, h: 2.35 }); }
    }
    wallWithOpenings(0, 0, 64, 0, lv.y, entrance.concat(winS), stoneMat);
    wallWithOpenings(0, 0, 0, 46, lv.y, winW, stoneMat);
    wallWithOpenings(64, 0, 64, 46, lv.y, winE, stoneMat);

    /* شباك حقيقي: حشوة تحته، زجاج مغمور، حلق معدني، ماسورة وسط، عتبة بارزة، عتب علوي */
    const windowOn = (face, a, b, y) => {
      const c = (a + b) / 2, w = b - a;
      const h0 = y + 0.95, h1 = y + 2.35, hc = (h0 + h1) / 2, hh = h1 - h0;
      const out = (face === 'e') ? 1 : -1;      // اتجاه بره
      const py0 = face === 's' ? 0 : null, px0 = face === 's' ? null : (face === 'w' ? 0 : 64);
      const put = (mat, along, yy, depth, sw, sh, sd) => {
        if (face === 's') box(mat, along, yy, depth, sw, sh, sd);
        else box(mat, depth, yy, along, sd, sh, sw);
      };
      // حشوة تحت الشباك
      put(stoneMat, c, y + 0.47, py0 !== null ? 0 : px0, w, 0.94, T + 0.02);
      // زجاج مغمور جوه الحيطة
      put(glassMat, c, hc, (py0 !== null ? 0 : px0) - out * 0.10, w - 0.14, hh, 0.04);
      // حلق: قائمتين + عارضتين
      put(frameMat, a + 0.05, hc, (py0 !== null ? 0 : px0) - out * 0.02, 0.1, hh + 0.2, 0.12);
      put(frameMat, b - 0.05, hc, (py0 !== null ? 0 : px0) - out * 0.02, 0.1, hh + 0.2, 0.12);
      put(frameMat, c, h1 + 0.05, (py0 !== null ? 0 : px0) - out * 0.02, w, 0.1, 0.12);
      put(frameMat, c, h0 - 0.05, (py0 !== null ? 0 : px0) - out * 0.02, w, 0.1, 0.12);
      // ماسورة وسط رأسية + عارضة أفقية
      put(frameMat, c, hc, (py0 !== null ? 0 : px0) - out * 0.06, 0.05, hh, 0.07);
      put(frameMat, c, hc + 0.32, (py0 !== null ? 0 : px0) - out * 0.06, w - 0.2, 0.045, 0.07);
      // عتبة بارزة بره
      put(sillMat, c, h0 - 0.13, (py0 !== null ? 0 : px0) - out * 0.07, w + 0.22, 0.08, T + 0.18);
      // عتب علوي (كورنيشة صغيرة)
      put(trimMat, c, h1 + 0.16, (py0 !== null ? 0 : px0) - out * 0.03, w + 0.18, 0.1, T + 0.08);
    };
    for (const w of winS) windowOn('s', w.a, w.b, lv.y);
    for (const w of winW) windowOn('w', w.a, w.b, lv.y);
    for (const w of winE) windowOn('e', w.a, w.b, lv.y);

    /* شريط أفقي بين الأدوار + قاعدة داكنة عند الأرض */
    const band = (yy, hgt, mat, extra) => {
      box(mat, 32, yy, -0.02 - extra, 64.4, hgt, T + 0.12 + extra * 2);
      box(mat, -0.02 - extra, yy, 23, T + 0.12 + extra * 2, hgt, 46.4);
      box(mat, 64.02 + extra, yy, 23, T + 0.12 + extra * 2, hgt, 46.4);
    };
    band(lv.y + 0.12, 0.24, trimMat, 0.02);
    if (lv.key === 'ground') { box(plinthMat, 32, 0.25, -0.03, 64.4, 0.5, T + 0.14); }
    wallWithOpenings(0, 46, 20, 46, lv.y, []);
    wallWithOpenings(44, 46, 64, 46, lv.y, []);

    // الكورات الثلاثة: حياط + باب المصعد + درابزين حوالين بئر السلم
    for (const c of CORES) {
      const C = c.core, S = c.shaft, R = c.stair;
      const cxm = (S.x1 + S.x2) / 2;
      const liftFace = c.entry === 'n' ? S.y2 : S.y1;
      if (c.entry !== 'n') wallWithOpenings(C.x1, C.y1, C.x2, C.y1, lv.y, [{ a: c.doorA, b: c.doorB, h: 2.4 }]);
      else wallWithOpenings(C.x1, C.y2, C.x2, C.y2, lv.y, [{ a: c.doorA, b: c.doorB, h: 2.4 }]);
      wallWithOpenings(C.x1, C.y1, C.x1, C.y2, lv.y, []);
      wallWithOpenings(C.x2, C.y1, C.x2, C.y2, lv.y, []);
      // حيطة المصعد بفتحة باب + باقي حوائط البئر
      wallWithOpenings(S.x1, liftFace, S.x2, liftFace, lv.y, [{ a: cxm - 0.55, b: cxm + 0.55, h: 2.2 }]);
      wallWithOpenings(S.x1, S.y1, S.x1, S.y2, lv.y, []);
      wallWithOpenings(S.x2, S.y1, S.x2, S.y2, lv.y, []);
      wallWithOpenings(S.x1, c.entry === 'n' ? S.y1 : S.y2, S.x2, c.entry === 'n' ? S.y1 : S.y2, lv.y, []);
      // درابزين حوالين بئر السلم
      if (!isBase) {
        const railY = lv.y + 0.55;
        for (const side of [R.x1, R.x2]) {
          box(metalMat, side, railY, (R.y1 + R.y2) / 2, 0.06, 1.1, R.y2 - R.y1);
          coll(side - 0.1, R.y1, side + 0.1, R.y2, lv.y, lv.y + 2);
        }
      }
      // لافتة الكور عند الباب
      const sy = c.entry === 'n' ? C.y2 + 0.09 : C.y1 - 0.09;
      const srot = c.entry === 'n' ? 0 : Math.PI;
      signQuad(matLiftSign, (c.doorA + c.doorB) / 2, sy, lv.y + 2.34, srot, 1.75, 0.52);
    }

    // سلالم الطوارئ: حياط + بَسطة + باب
    for (const e of ESCAPES) {
      const F = e.flight, L = e.lobby;
      if (e.entry === 'e') wallWithOpenings(5, L.y1, 5, L.y2, lv.y, [{ a: e.doorY[0], b: e.doorY[1], h: 2.2 }]);
      else wallWithOpenings(59, L.y1, 59, L.y2, lv.y, [{ a: e.doorY[0], b: e.doorY[1], h: 2.2 }]);
      wallWithOpenings(L.x1, L.y1, L.x2, L.y1, lv.y, []);
      const dx = e.entry === 'e' ? 5.09 : 58.91;
      const drot = e.entry === 'e' ? Math.PI / 2 : -Math.PI / 2;
      signQuad(matFireSign, dx, (e.doorY[0] + e.doorY[1]) / 2, lv.y + 2.46, drot, 0.98, 0.31);
      // ورقة باب مخرج حقيقية مفتوحة + بار دفع + لوحة إرشاد على حيطة اللوبي
      {
        const leafW = 1.24, leafH = 2.06;
        const hingeY = e.doorY[1];
        const sgn = e.entry === 'e' ? 1 : -1;              // ناحية فتح الورقة (جوه السلم)
        const hx = e.entry === 'e' ? 5 : 59;
        const ang = (e.entry === 'e' ? -Math.PI : 0) + 0.20 * sgn;
        const dirx = Math.cos(ang) * sgn, diry = -Math.sin(ang) * sgn;
        const cxp = hx + dirx * leafW / 2, cyp = hingeY + diry * leafW / 2;
        boxR(doorMat, cxp, lv.y + leafH / 2, cyp, leafW, leafH, 0.05, 0, ang + (e.entry === 'e' ? 0 : Math.PI));
        // شرحة رؤية صغيرة
        boxR(darkMat, cxp + diry * 0.03, lv.y + 1.55, cyp - dirx * 0.03, 0.28, 0.5, 0.02, 0, ang + (e.entry === 'e' ? 0 : Math.PI));
        // بار دفع أفقي على وش الورقة
        const bxp = cxp - diry * 0.06, byp = cyp + dirx * 0.06;
        boxR(steelLite, bxp, lv.y + 1.05, byp, 0.92, 0.07, 0.07, 0, ang + (e.entry === 'e' ? 0 : Math.PI));
        // لوحة إرشاد الدور على حيطة اللوبي
        const bw = 1.7, bh = 1.16;
        const lx = e.entry === 'e' ? (L.x1 + L.x2) / 2 + 0.4 : (L.x1 + L.x2) / 2 - 0.4;
        const g2 = new THREE.PlaneGeometry(bw, bh);
        g2.rotateY(Math.PI);
        g2.translate(X(lx), lv.y + 1.75, Z(45.82));
        add(makeDirBoard(lv), g2);
        box(doorFrameMat, lx, lv.y + 1.75, 45.90, bw + 0.12, bh + 0.12, 0.05);
      }
    }

    // دادة (شريط لون أسفل الحيطة) — بتتقطع عند الأبواب عشان الباب و الكيك بليت يبانوا
    const dado = (x1, y1, x2, y2, edge) => {
      const horiz = Math.abs(y2 - y1) < 0.01;
      const a = horiz ? Math.min(x1, x2) : Math.min(y1, y2);
      const b = horiz ? Math.max(x1, x2) : Math.max(y1, y2);
      const ops = doorOpenings(lv, edge).slice().sort((p2, q2) => p2.a - q2.a);
      const seg = (s2, e2) => {
        if (e2 - s2 < 0.05) return;
        if (horiz) box(dadoMat, (s2 + e2) / 2, lv.y + 0.55, y1, e2 - s2, 1.1, T + 0.02);
        else box(dadoMat, x1, lv.y + 0.55, (s2 + e2) / 2, T + 0.02, 1.1, e2 - s2);
      };
      let cur = a;
      for (const op of ops) {
        const s2 = Math.max(a, op.a), e2 = Math.min(b, op.b);
        if (e2 <= s2) continue;
        seg(cur, s2); cur = e2;
      }
      seg(cur, b);
    };
    dado(0, 12.6, 64, 12.6, 'n'); dado(0, 15.6, 64, 15.6, 's');
    dado(8.6, 15.6, 8.6, 46, 'e'); dado(11.6, 15.6, 11.6, 46, 'w');
    dado(52.4, 15.6, 52.4, 46, 'e'); dado(55.4, 15.6, 55.4, 46, 'w');

    // ألواح إضاءة في السقف (شكل بس، من غير إضاءة حقيقية)
    if (!isRoof) {
      for (let x = 4; x < 64; x += 8) box(lampMat, x, lv.y + 3.05, 14.1, 2.2, 0.08, 0.34);
      for (let y2 = 20; y2 < 44; y2 += 8) {
        box(lampMat, 10.1, lv.y + 3.05, y2, 0.34, 0.08, 2.2);
        box(lampMat, 53.9, lv.y + 3.05, y2, 0.34, 0.08, 2.2);
      }
      box(lampMat, 40, lv.y + 3.05, 9, 1.4, 0.08, 0.34);
      box(lampMat, 40, lv.y + 3.05, 4.4, 1.0, 0.08, 0.34);
    }

    // الأبواب + اللافتات — باب مستشفى حقيقي
    doors.forEach((d, i) => {
      // side = ضلع الأوضة اللي عليه الباب، فالاتجاه للخارج (ناحية الممر):
      //   n (y2) → +y  |  s (y1) → -y  |  e (x2) → +x  |  w (x1) → -x
      const alongX = (d.side === 'n' || d.side === 's');
      const nx = d.side === 'e' ? 1 : d.side === 'w' ? -1 : 0;
      const nz = d.side === 'n' ? 1 : d.side === 's' ? -1 : 0;
      const faceRot = d.side === 'n' ? 0 : d.side === 's' ? Math.PI : d.side === 'e' ? Math.PI / 2 : -Math.PI / 2;
      const put = (mat, out, along, yy, thickOut, wAlong, h) => {
        if (alongX) box(mat, d.px + nx * out + along, lv.y + yy, d.py + nz * out, wAlong, h, thickOut);
        else box(mat, d.px + nx * out, lv.y + yy, d.py + nz * out + along, thickOut, h, wAlong);
      };
      // حلق داخلي على جوانب الفتحة (عمق ظاهر)
      put(doorFrameMat, 0.015, -0.585, 1.07, 0.15, 0.035, 2.14);
      put(doorFrameMat, 0.015, 0.585, 1.07, 0.15, 0.035, 2.14);
      put(doorFrameMat, 0.015, 0, 2.125, 0.15, 1.21, 0.035);
      // ورقة الباب — مغروزة ٨ سم جوه الحيطة
      put(doorMat, -0.035, 0, 1.05, 0.05, 1.14, 2.08);
      // شرحة رؤية بزجاج في نص الورقة
      put(visionMat, 0.0, 0, 1.52, 0.02, 0.33, 0.67);
      put(glassMat, 0.014, 0, 1.52, 0.012, 0.27, 0.59);
      // كيك بليت ستيل
      put(steelLite, 0.0, 0, 0.26, 0.024, 1.06, 0.30);
      // مقبض ليفر: بلاك + ذراع بارز ٩ سم + قبضة
      put(steelLite, 0.014, -0.40, 1.03, 0.03, 0.085, 0.26);
      put(steelLite, 0.058, -0.335, 1.06, 0.095, 0.21, 0.045);
      put(steelLite, 0.103, -0.255, 1.06, 0.024, 0.04, 0.115);
      // حلق بارز على وش الممر — ٦ سم بروز
      put(doorFrameMat, 0.105, -0.685, 1.15, 0.06, 0.15, 2.30);
      put(doorFrameMat, 0.105, 0.685, 1.15, 0.06, 0.15, 2.30);
      put(doorFrameMat, 0.105, 0, 2.255, 0.06, 1.52, 0.15);
      // لوحة اسم/رقم الأوضة على الحيطة جنب الباب
      const sideOff = alongX ? [0.99, 0] : [0, 0.99];
      addSign(atlas, i + 1, d.px + nx * 0.09 + sideOff[0], d.py + nz * 0.09 + sideOff[1], lv.y + 1.46, faceRot, 0.44, 0.11, atlas.mat);
      // لافتة كبيرة فوق الباب على جهة الممر
      addSign(atlas, i + 1, d.px + nx * 0.145, d.py + nz * 0.145, lv.y + 2.46, faceRot, 1.25, 0.3, atlas.mat);
      if (d.show === 'ward7') {
        interactables.push({
          kind: 'custom', id: 'story', level: 1, label: 'ادخل عنبر ٧ — ابدأ الشيفت',
          pos: { x: X(d.px), y: lv.y, z: Z(d.py) }, radius: 2.0, enabled: true,
        });
      } else if (d.show) {
        interactables.push({
          kind: 'custom', id: 'door', roomKey: d.show, label: 'افتح ' + d.ar + ' — ' + lv.ar,
          pos: { x: X(d.px), y: lv.y, z: Z(d.py) }, radius: 2.0, enabled: true,
        });
      }
    });

    // لوحة الدور عند مدخل الكور
    addSign(atlas, 0, 40, 12.35, lv.y + 2.5, Math.PI, 1.6, 0.38, atlas.mat);
  });

  /* ---------- بارابيت السطح: بيمنع المبنى إنه يبان مقطوع من فوق ---------- */
  {
    const ry = 13.0, ph = 1.1;
    box(stoneMat, 32, ry + ph / 2, 0.06, 64.3, ph, 0.3);
    box(stoneMat, 0.06, ry + ph / 2, 23, 0.3, ph, 46.3);
    box(stoneMat, 63.94, ry + ph / 2, 23, 0.3, ph, 46.3);
    box(stoneMat, 32, ry + ph / 2, 45.94, 64.3, ph, 0.3);
    // كورنيش فوق البارابيت
    box(trimMat, 32, ry + ph + 0.07, 0.06, 64.6, 0.14, 0.44);
    box(trimMat, 0.06, ry + ph + 0.07, 23, 0.44, 0.14, 46.6);
    box(trimMat, 63.94, ry + ph + 0.07, 23, 0.44, 0.14, 46.6);
    box(trimMat, 32, ry + ph + 0.07, 45.94, 64.6, 0.14, 0.44);
    // شريط تحت السطح (كورنيشة)
    box(trimMat, 32, ry - 0.18, -0.02, 64.5, 0.22, T + 0.14);
    box(trimMat, -0.02, ry - 0.18, 23, T + 0.14, 0.22, 46.5);
    box(trimMat, 64.02, ry - 0.18, 23, T + 0.14, 0.22, 46.5);
  }

  /* ---------- السلالم: قلبة لكل كور + قلبات سلالم الطوارئ ---------- */
  const stairFlight = (R, base, rise, steps, dir) => {
    const stepRise = rise / steps;
    const stepRun = (R.y2 - R.y1) / steps;
    for (let s = 0; s < steps; s++) {
      const py = dir > 0 ? R.y1 + stepRun * (s + 0.5) : R.y2 - stepRun * (s + 0.5);
      const top = base + stepRise * (s + 1);
      // درجة صلدة من منسوب القلبة لحد النائمة (من غير فراغ تحتها)
      const hh = stepRise * (s + 1);
      box(concMat, (R.x1 + R.x2) / 2, base + hh / 2, py, R.x2 - R.x1, hh, stepRun + 0.01);
      box(darkMat, (R.x1 + R.x2) / 2, top - 0.012, py - dir * stepRun / 2 + dir * 0.03, R.x2 - R.x1 - 0.02, 0.024, 0.06);
    }
    for (const side of [R.x1 + 0.09, R.x2 - 0.09]) {
      let prev = null;
      for (let s = 0; s <= steps; s++) {
        const py = dir > 0 ? R.y1 + stepRun * s : R.y2 - stepRun * s;
        const top = base + stepRise * s;
        if (s % 2 === 0 || s === steps) box(steelMat, side, top + 0.5, py, 0.05, 1.0, 0.05);
        if (prev) {
          const dy = top - prev.top, dz = py - prev.py;
          const L = Math.hypot(dy, dz);
          const th = Math.atan2(-dy, dz);
          boxR(steelMat, side, (top + prev.top) / 2 + 0.97, (py + prev.py) / 2, 0.05, 0.05, L + 0.02, th, 0);
          boxR(steelMat, side, (top + prev.top) / 2 + 0.55, (py + prev.py) / 2, 0.03, 0.03, L, th, 0);
        }
        prev = { py, top };
      }
    }
    // إضاءة السلم على حيطة الكور
    box(lampMat, R.x2 + 0.5, base + 2.55, dir > 0 ? R.y1 + 0.7 : R.y2 - 0.7, 0.5, 0.1, 0.14);
    box(darkMat, R.x2 + 0.42, base + 2.55, dir > 0 ? R.y1 + 0.7 : R.y2 - 0.7, 0.06, 0.2, 0.3);
  };

  /* قلبة أفقية على محور x — سلالم الطوارئ */
  const escapeFlight = (e, base) => {
    const F = e.flight, steps = e.steps, stepRise = e.rise / steps;
    const stepRun = (F.x2 - F.x1) / steps;
    for (let s = 0; s < steps; s++) {
      const px = e.dir > 0 ? F.x1 + stepRun * (s + 0.5) : F.x2 - stepRun * (s + 0.5);
      const top = base + stepRise * (s + 1);
      const hh2 = stepRise * (s + 1);
      box(concMat, px, base + hh2 / 2, (F.y1 + F.y2) / 2, stepRun + 0.01, hh2, F.y2 - F.y1);
      box(darkMat, px + e.dir * (stepRun / 2 - 0.03), top - 0.012, (F.y1 + F.y2) / 2, 0.06, 0.024, F.y2 - F.y1 - 0.02);
    }
    for (const side of [F.y1 + 0.08, F.y2 - 0.08]) {
      let prev = null;
      for (let s = 0; s <= steps; s++) {
        const px = e.dir > 0 ? F.x1 + stepRun * s : F.x2 - stepRun * s;
        const top = base + stepRise * s;
        if (s % 2 === 0 || s === steps) box(steelMat, px, top + 0.5, side, 0.05, 1.0, 0.05);
        if (prev) {
          const dy = top - prev.top, dx = px - prev.px;
          const L = Math.hypot(dy, dx);
          const th = Math.atan2(dy, dx);
          const g1 = new THREE.BoxGeometry(L + 0.02, 0.05, 0.05);
          g1.rotateZ(th); g1.translate(X((px + prev.px) / 2), (top + prev.top) / 2 + 0.97, Z(side));
          add(steelMat, g1);
          const g2 = new THREE.BoxGeometry(L, 0.03, 0.03);
          g2.rotateZ(th); g2.translate(X((px + prev.px) / 2), (top + prev.top) / 2 + 0.55, Z(side));
          add(steelMat, g2);
        }
        prev = { px, top };
      }
    }
    box(lampMat, (F.x1 + F.x2) / 2, base + 2.6, F.y1 - 0.4, 0.5, 0.1, 0.14);
  };

  LEVELS.forEach((lv) => {
    if (lv.key === 'roof') return;
    for (const c of CORES) stairFlight(c.stair, lv.y, c.rise, c.steps, c.dir);
    for (const e of ESCAPES) escapeFlight(e, lv.y);
  });

  /* لوحة أزرار جوه العربية + مؤشر الدور (تكستشر مرة واحدة) */
  const matCarPanel = (() => {
    const w = 256, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#3b4448'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8b979b'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    const names = ['B', 'G', '1', '2', '3', 'R'];
    names.forEach((t, i) => {
      const yy = 60 + i * 74;
      g.beginPath(); g.arc(w / 2, yy, 26, 0, Math.PI * 2);
      g.fillStyle = i === 1 ? '#ffd88a' : '#d8dfe2'; g.fill();
      g.fillStyle = '#1c2326'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 30px Segoe UI, DejaVu Sans, sans-serif';
      g.fillText(t, w / 2, yy + 1);
    });
    const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t2, roughness: 0.7, emissive: 0xffffff, emissiveMap: t2, emissiveIntensity: 0.25 });
  })();
  const matCarInd = (() => {
    const w = 256, h = 96, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#20282c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcf7a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 62px Segoe UI, DejaVu Sans, sans-serif';
    g.fillText('1', w / 2, h / 2 + 2);
    const t3 = new THREE.CanvasTexture(c); t3.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t3, roughness: 0.6, emissive: 0xffffff, emissiveMap: t3, emissiveIntensity: 0.5 });
  })();

  /* ---------- المصاعد: عربية لكل كور ---------- */
  const lifts = CORES.map((c) => {
    const S = c.shaft;
    const carGroup = new THREE.Group();
    root.add(carGroup);
    const carW = S.x2 - S.x1 - 0.18, carD = S.y2 - S.y1 - 0.18;
    const cxm = (S.x1 + S.x2) / 2, cym = (S.y1 + S.y2) / 2;
    const floorM = new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.7, metalness: 0.2 });
    const wallM = new THREE.MeshStandardMaterial({ color: 0xc6ccd0, roughness: 0.45, metalness: 0.35 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.08, carD), floorM);
    floor.position.set(X(cxm), -0.04, Z(cym)); floor.receiveShadow = true; carGroup.add(floor);
    const back = new THREE.Mesh(new THREE.BoxGeometry(carW, 2.2, 0.06), wallM);
    const backFace = c.entry === 'n' ? S.y1 + 0.06 : S.y2 - 0.06;
    back.position.set(X(cxm), 1.1, Z(backFace)); carGroup.add(back);
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, carD), wallM);
      side.position.set(X(cxm + sx * carW / 2), 1.1, Z(cym)); carGroup.add(side);
    }
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.06, carD), wallM);
    ceil.position.set(X(cxm), 2.23, Z(cym)); carGroup.add(ceil);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.5), new THREE.MeshStandardMaterial({ color: 0x596166, roughness: 0.6 }));
    panel.position.set(X(cxm + carW / 2 - 0.05), 1.25, Z(S.y2 - 0.5));
    panel.rotation.y = -Math.PI / 2; carGroup.add(panel);
    const lamp = new THREE.PointLight(0xfff2dc, 1.6, 5, 2);
    lamp.position.set(X(cxm), 2.05, Z(cym)); carGroup.add(lamp); lights.push(lamp);
    const carPanelLight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), lampMat);
    carPanelLight.position.set(X(cxm), 2.2, Z(cym)); carGroup.add(carPanelLight);
    // لوحة أزرار الأدوار جوه العربية (على الحيطة الجانبية)
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.46), matCarPanel);
    pan.position.set(X(cxm + carW / 2 - 0.04), 1.2, Z(cym + 0.35));
    pan.rotation.y = -Math.PI / 2; carGroup.add(pan);
    // مؤشر الدور فوق فتحة العربية من جوه
    const indIn = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.16), matCarInd);
    const indZ = c.entry === 'n' ? S.y1 + 0.09 : S.y2 - 0.09;
    indIn.position.set(X(cxm), 2.18, Z(indZ));
    indIn.rotation.y = c.entry === 'n' ? Math.PI : 0; carGroup.add(indIn);
    // درابزين جوه العربية على الحيطة الخلفية
    const rail = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.24, 0.05, 0.05), steelLite);
    rail.position.set(X(cxm), 0.95, Z(c.entry === 'n' ? S.y1 + 0.12 : S.y2 - 0.12)); carGroup.add(rail);

    // كولايدر باب المصعد لما العربية تكون في دور تاني
    const liftFace = c.entry === 'n' ? S.y2 : S.y1;
    const block = { x1: X(cxm - 0.55), z1: Z(liftFace) - 0.12, x2: X(cxm + 0.55), z2: Z(liftFace) + 0.12, y1: -100, y2: 100, off: true };
    colliders.push(block);

    // أبواب المصعد: حلق + وشّين بيتفتحوا لما العربية تكون في الدور
    const drY = c.entry === 'n' ? liftFace + 0.07 : liftFace - 0.07;
    const doorGroup = new THREE.Group();
    root.add(doorGroup);
    const steelDoorMat = new THREE.MeshStandardMaterial({ color: 0xaab4ba, metalness: 0.32, roughness: 0.4 });
    const frameMatD = new THREE.MeshStandardMaterial({ color: 0x6f7a80, metalness: 0.35, roughness: 0.45 });
    const addDM = (geo, px2, py2, pz2, mat) => { const m = new THREE.Mesh(geo, mat); m.position.set(X(px2), py2, Z(pz2)); doorGroup.add(m); return m; };
    addDM(new THREE.BoxGeometry(0.09, 2.36, 0.13), cxm - 0.63, 1.18, drY, frameMatD);
    addDM(new THREE.BoxGeometry(0.09, 2.36, 0.13), cxm + 0.63, 1.18, drY, frameMatD);
    addDM(new THREE.BoxGeometry(1.35, 0.1, 0.13), cxm, 2.31, drY, frameMatD);
    for (const s2 of [-1, 1]) addDM(new THREE.BoxGeometry(0.56, 2.22, 0.05), cxm + s2 * 0.283, 1.11, drY, steelDoorMat);
    // لوحة الأزرار جنب الباب + مؤشر الدور فوقه
    const panY = c.entry === 'n' ? drY + 0.07 : drY - 0.07;
    addDM(new THREE.BoxGeometry(0.17, 0.36, 0.025), cxm + 0.95, 1.3, panY, frameMatD);
    for (const s3 of [-1, 1]) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), lampMat);
      btn.position.set(X(cxm + 0.95), 1.3 + s3 * 0.085, Z(panY + (c.entry === 'n' ? 0.014 : -0.014)));
      doorGroup.add(btn);
    }
    addDM(new THREE.BoxGeometry(0.42, 0.18, 0.07), cxm, 2.46, drY, frameMatD);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.02), lampMat);
    ind.position.set(X(cxm), 2.46, Z(drY + (c.entry === 'n' ? 0.04 : -0.04)));
    doorGroup.add(ind);

    const st = { key: c.key, carY: 0, targetY: 0, moving: false, carGroup, block, S, cxm, cym, carW, carD, liftFace, doorGroup };

    // زر جوه العربية
    interactables.push({
      kind: 'custom', id: 'lift-in', coreKey: c.key, label: 'اطلع دور', car: true,
      pos: { x: X(cxm + carW / 2 - 0.35), z: Z(liftFace === S.y2 ? S.y2 - 0.55 : S.y1 + 0.55) }, radius: 2.0, enabled: true,
    });
    // أزرار النداء في كل دور
    LEVELS.forEach((lv) => {
      if (lv.key === 'roof') return;
      const out = c.entry === 'n' ? 0.5 : -0.5;
      interactables.push({
        kind: 'custom', id: 'lift-call', coreKey: c.key, level: lv.y, label: 'نادي المصعد — ' + lv.ar,
        pos: { x: X(cxm + 1.1), y: lv.y, z: Z(liftFace + out) }, radius: 2.2, enabled: true,
      });
    });
    return st;
  });
  const liftByKey = (k) => lifts.find(l => l.key === k) || lifts[0];

  /* ---------- الخارج: أرضية و مدخل ---------- */
  {
    const g = new THREE.PlaneGeometry(150, 110);
    g.rotateX(-Math.PI / 2);
    g.translate(X(32), -0.03, Z(6));
    add(asphaltMat, g);

    // رصيف مرفوع حوالين المبنى (٣ جهات) + حد فاصل
    const pave = (px, py, sx, sz) => {
      box(paveMat, px, 0.075, py, sx, 0.15, sz);
    };
    pave(32, -2.4, 70, 4.6);          // الرصيف الجنوبي قدام المدخل
    pave(-2.6, 23, 5.4, 50);          // الرصيف الغربي
    pave(66.6, 23, 5.4, 50);          // الرصيف الشرقي
    // حد الرصيف (كيرب) على الحرف الجنوبي
    box(curbMat, 32, 0.09, -4.72, 70, 0.18, 0.22);
    box(curbMat, -5.32, 0.09, 23, 0.22, 0.18, 50);
    box(curbMat, 69.32, 0.09, 23, 0.22, 0.18, 50);

    // خطوط الأسفلت: خط متقطع في نص الطريق + ممر مشاه عند المدخل
    for (let x = -30; x < 94; x += 6) box(paintMat, x, 0.005, -26, 3.0, 0.01, 0.16);
    for (let i = 0; i < 7; i++) box(paintMat, 27 + i * 1.7, 0.005, -6.4, 0.9, 0.01, 2.6);
    box(paintMat, 32, 0.005, -5.4, 11.0, 0.01, 0.14);

    // أعمدة إضاءة على الرصيف
    for (const px of [-3.0, 14, 32, 50, 67.0]) {
      box(steelMat, px, 2.0, -4.4, 0.14, 4.0, 0.14);
      box(darkMat, px, 4.02, -4.4, 0.5, 0.12, 0.9);
      box(lampMat, px, 3.94, -4.4, 0.4, 0.05, 0.7);
    }

    // شجر بسيط: جذع + تاج من ٣ كرات — كله مدموج فمفيش تكلفة رسم زيادة
    const tree = (px, py, s2 = 1) => {
      const cyl = new THREE.CylinderGeometry(0.16 * s2, 0.22 * s2, 2.4 * s2, 6);
      cyl.translate(X(px), 0.15 + 1.2 * s2, Z(py));
      add(barkMat, cyl);
      const crown = (y, r, mat) => {
        const sp = new THREE.SphereGeometry(r * s2, 8, 6);
        sp.scale(1, 0.85, 1);
        sp.translate(X(px), y * s2 + 0.15, Z(py));
        add(mat, sp);
      };
      crown(2.9, 1.25, leafMat);
      crown(3.6, 0.95, leaf2Mat);
      crown(4.2, 0.6, leafMat);
    };
    for (const [px, py] of [[-4.6, -8], [-4.6, 4], [0.4, -6.5], [8, -6.5], [56, -6.5], [63.6, -6.5], [68.6, 2], [68.6, 14], [-4.6, 18], [8, -1.2], [56, -1.2]]) tree(px, py, 0.9 + ((px + py) % 3) * 0.08);
    // شجيرات قصيرة على حرف الرصيف
    for (let x = -2; x < 68; x += 5.4) {
      if (x > 24 && x < 41) continue;
      box(leafMat, x, 0.55, -3.6, 2.2, 0.8, 0.9);
    }
    // بورتيكو المدخل: عمودين حجر + مظلة عريضة + كورنيشة
    for (const px of [25.6, 38.4]) {
      box(plinthMat, px, 0.16, -4.3, 1.0, 0.32, 1.0);
      box(stoneMat, px, 2.1, -4.3, 0.8, 3.6, 0.8);
      box(trimMat, px, 3.94, -4.3, 1.0, 0.18, 1.0);
    }
    box(trimMat, 32, 4.12, -2.3, 15.4, 0.36, 5.6);          // بلاطة المظلة
    box(darkMat, 32, 3.92, -5.1, 15.4, 0.06, 0.1);          // حرف المظلة
    box(stoneMat, 32, 4.34, -2.3, 14.2, 0.12, 4.4);         // غطا المظلة
    // كشافات تحت المظلة
    for (const px of [27.5, 30.5, 33.5, 36.5]) box(lampMat, px, 3.9, -3.4, 0.7, 0.05, 0.7);
    // بيارات زرع على جنب المدخل
    for (const px of [24.4, 39.6]) {
      box(plinthMat, px, 0.3, -3.6, 1.5, 0.6, 1.5);
      box(new THREE.MeshStandardMaterial({ color: 0x3f5a3a, roughness: 0.95 }), px, 0.66, -3.6, 1.3, 0.2, 1.3);
    }
    // سلم خارجي قصير عند الباب
    box(concMat, 32, 0.02, -1.1, 13.0, 0.14, 1.4);
    // ممر مشي مبلط من الشارع للمدخل
    box(paveMat, 32, 0.06, -9, 8.0, 0.12, 18);
    for (const px of [-1, 1]) {
      box(metalMat, 32 + px * 6, 0.9, -9, 0.08, 0.08, 18);
      for (let zz = -18; zz <= -1; zz += 3) box(metalMat, 32 + px * 6, 0.45, zz, 0.08, 0.9, 0.08);
    }
    // المدخل: أعمدة حجر تسدّ الفتحة من الجناب + واجهة زجاج و أبواب بإطارات
    box(stoneMat, 27.5, 1.3, -0.02, 3.0, 2.6, T + 0.06);
    box(stoneMat, 36.5, 1.3, -0.02, 3.0, 2.6, T + 0.06);
    const gd = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.35, 0.05), glassMat);
    gd.position.set(X(32), 1.18, Z(0)); root.add(gd);
    // إطارات الأبواب
    for (const px of [29.0, 31.0, 33.0, 35.0]) box(frameMat, px, 1.18, -0.05, 0.09, 2.35, 0.14);
    box(frameMat, 32, 2.37, -0.05, 6.1, 0.1, 0.14);
    box(frameMat, 32, 0.03, -0.05, 6.1, 0.08, 0.14);
    box(frameMat, 32, 2.05, -0.05, 6.1, 0.06, 0.12);          // عارضة علوية (ترانسوم)
    for (const px of [30.15, 33.85]) { box(steelMat, px, 1.05, -0.12, 0.05, 0.7, 0.05); }  // مقابض
    box(trimMat, 32, 2.52, -0.02, 6.4, 0.14, T + 0.14);       // عتب علوي
    // سور و لافتة المبنى
    const plate = document.createElement('canvas'); plate.width = 2048; plate.height = 512;
    const pg = plate.getContext('2d');
    pg.fillStyle = '#22303a'; pg.fillRect(0, 0, 2048, 512);
    pg.strokeStyle = '#d9cfb6'; pg.lineWidth = 10; pg.strokeRect(14, 14, 2020, 484);
    pg.fillStyle = '#f4ecdc'; pg.textAlign = 'center'; pg.textBaseline = 'middle';
    pg.font = '700 190px Tahoma, DejaVu Sans, sans-serif';
    pg.fillText('دار الهنا', 1024, 176);
    pg.fillStyle = '#c9d6de';
    pg.font = '600 86px Segoe UI, DejaVu Sans, sans-serif';
    pg.fillText('DAR EL HANA HOSPITAL', 1024, 366);
    const pt = new THREE.CanvasTexture(plate); pt.colorSpace = THREE.SRGBColorSpace;
    // لوحة كبيرة على وش المظلة
    box(darkMat, 32, 4.52, -5.06, 9.0, 1.45, 0.16);
    box(trimMat, 32, 5.28, -5.06, 9.2, 0.12, 0.26);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.75, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.18 }));
    sign.position.set(X(32), 4.52, Z(-5.16)); sign.rotation.y = Math.PI; root.add(sign);
  }

  /* ---------- دمج ---------- */
  const meshes = [];
  for (const [mat, list] of geos) {
    const m = new THREE.Mesh(mergeList(list), mat);
    m.receiveShadow = false; m.castShadow = false;
    m.matrixAutoUpdate = false;
    root.add(m); meshes.push(m);
  }

  /* ---------- إضاءة ---------- */
  const amb = new THREE.AmbientLight(0xf2f4f6, 0.30); scene.add(amb); lights.push(amb);
  const hemi = new THREE.HemisphereLight(0xe6f0fa, 0x8f8a80, 0.62); scene.add(hemi); lights.push(hemi);
  // شمس نهار من الجنوب الغربي: بيدي إتجاه للواجهة بدل الإضاءة المسطحة
  const sun = new THREE.DirectionalLight(0xfff2df, 1.05);
  sun.position.set(X(32) + 48, 74, Z(6) - 62);
  sun.target.position.set(X(32), 0, Z(20));
  scene.add(sun); scene.add(sun.target); lights.push(sun);
  const follow = [];
  for (let i = 0; i < 4; i++) {
    const L = new THREE.PointLight(0xfff4e4, 0.0, 16, 1.7);
    scene.add(L); lights.push(L); follow.push(L);
  }

  /* ---------- منطق الأرضية و المصعد ---------- */
  const levelFor = (y) => {
    let best = LEVELS[0];
    for (const lv of LEVELS) if (lv.y <= y + 0.5) best = lv;
    return best;
  };
  const inRect = (r, px, py) => px > r.x1 && px < r.x2 && py > r.y1 && py < r.y2;

  // منسوب السلم عند نقطة: نختار القلبة اللي منسوبها أقرب لمنسوب اللاعب
  const stairHeight = (R, px, py, cur, rise, dir) => {
    const span = R.y2 - R.y1;
    const t = Math.min(1, Math.max(0, dir > 0 ? (py - R.y1) / span : (R.y2 - py) / span));
    let base = LEVELS[0].y, bestD = Infinity;
    for (const lv of LEVELS) {
      const h = lv.y + rise * t;
      const d = Math.abs(h - cur);
      if (d < bestD) { bestD = d; base = lv.y; }
    }
    return base + rise * t;
  };
  const groundAt = (wx, wz, curY) => {
    const px = wx + 32, py = wz + 23;
    const cur = (curY == null ? 0 : curY);
    for (const c of CORES) {
      if (inRect(c.shaft, px, py)) return liftByKey(c.key).carY;
      if (inRect(c.stair, px, py)) return stairHeight(c.stair, px, py, cur, c.rise, c.dir);
    }
    for (const e of ESCAPES) {
      const F = e.flight;
      if (px > F.x1 && px < F.x2 && py > F.y1 && py < F.y2) {
        const span = F.x2 - F.x1;
        const t = Math.min(1, Math.max(0, e.dir > 0 ? (px - F.x1) / span : (F.x2 - px) / span));
        let base = LEVELS[0].y, bestD = Infinity;
        for (const lv of LEVELS) {
          const h = lv.y + e.rise * t;
          const d = Math.abs(h - cur);
          if (d < bestD) { bestD = d; base = lv.y; }
        }
        return base + e.rise * t;
      }
    }
    if (px < 0 || px > W || py < 0 || py > D) return 0;   // بره المبنى
    return levelFor(cur).y;
  };

  const moveCarTo = (lift, lv) => {
    if (!lift || lift.moving) return;
    if (Math.abs(lv.y - lift.carY) < 0.02) return;
    lift.targetY = lv.y; lift.moving = true;
  };

  const onInteract = (it, game) => {
    if (!it) return;
    if (it.id === 'story' && game.enterStoryFromBuilding) {
      game.enterStoryFromBuilding(it.level || 1);
      return;
    }
    if (it.id === 'door' && it.roomKey && game.enterRoomFromBuilding) {
      game.enterRoomFromBuilding(it.roomKey);
      return;
    }
    if (it.id === 'lift-in') {
      const lift = liftByKey(it.coreKey);
      const cur = levelFor(lift.carY);
      const idx = LEVELS.findIndex(l => l.key === cur.key);
      const next = LEVELS[Math.min(LEVELS.length - 1, idx + 1)];
      moveCarTo(lift, next);
      if (game.say) game.say('المصعد', 'الطالع على ' + next.ar, 1800);
      return;
    }
    if (it.id === 'lift-call') {
      const lift = liftByKey(it.coreKey);
      const lv = LEVELS.find(l => Math.abs(l.y - it.level) < 0.05);
      if (lv) { moveCarTo(lift, lv); if (game.say) game.say('المصعد', 'المصعد جاي على ' + lv.ar, 1800); }
    }
  };

  let t = 0;
  const update = (dt, player) => {
    t += dt;
    // حركة المصاعد
    for (const lift of lifts) {
      if (lift.moving) {
        const dir = Math.sign(lift.targetY - lift.carY);
        lift.carY += dir * Math.min(Math.abs(lift.targetY - lift.carY), 1.25 * dt);
        if (Math.abs(lift.targetY - lift.carY) < 0.005) { lift.carY = lift.targetY; lift.moving = false; }
      }
      lift.carGroup.position.y = lift.carY;
    }
    if (player) {
      const lvl = levelFor(player.pos.y);
      const px = player.pos.x + 32, py = player.pos.z + 23;
      for (const lift of lifts) {
        const carHere = Math.abs(lift.carY - lvl.y) < 0.25;
        lift.block.off = carHere;
        lift.doorGroup.visible = !carHere;
        // لو اللاعب جوه العربية يمشي معاها
        if (inRect(lift.S, px, py)) {
          player.pos.y = lift.carY;
          player.grounded = true;
        }
      }
      // إضاءة تتبع اللاعب: ٤ لمبات في دور اللاعب
      const ly = lvl.y;
      const spots = [
        [player.pos.x - 6, ly + 2.9, player.pos.z],
        [player.pos.x + 6, ly + 2.9, player.pos.z],
        [player.pos.x, ly + 2.9, player.pos.z - 7],
        [player.pos.x, ly + 2.9, player.pos.z + 7],
      ];
      follow.forEach((L, i) => {
        L.position.set(spots[i][0], spots[i][1], spots[i][2]);
        L.intensity = 0.85;
      });
    }
  };

  const dispose = () => {
    scene.remove(root);
    root.traverse(o => {
      if (o.isMesh) {
        o.geometry && o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      }
    });
    lights.forEach(l => { if (l.parent) l.parent.remove(l); });
  };

  scene.background = new THREE.Color(0x9fb3c0);
  scene.fog = new THREE.Fog(0x9fb3c0, 30, 120);

  return {
    def: { ...BUILDING_DEF, spawn: BUILDING_DEF.spawn },
    colliders, interactables, lights, dispose, update, groundAt, onInteract,
    bg: new THREE.Color(0xcdd8e2),
    building: { lifts, cores: CORES, escapes: ESCAPES }, LEVELS,
    get info() {
      let tris = 0, calls = 0;
      root.traverse(o => { if (o.isMesh) { calls++; const p = o.geometry.attributes.position; tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3; } });
      return { calls, tris: Math.round(tris), levels: LEVELS.length };
    },
  };
}

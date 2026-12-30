// showroom.js — أوضة عرض كبيرة فيها كل مجسم مستعمل في اللعبة، كل واحد على قاعدة و مرقّم
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';
import { KTX2Loader } from './vendor/jsm/KTX2Loader.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';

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

/* مجسمات اتضافت بعد الترقيم الأول — بتتحط في آخر الطابور عشان تاخد الرقم اللي بعده */
const EXTRA = [
  { file: 'wheelchair.glb', ar: 'كرسي متحرك قابل للطي', credit: 'wheelchair' },
  { file: 'iv-stand.glb',    ar: 'ستاند محاليل',         credit: 'iv-stand' },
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
  furniture: { id: 'showroom',       title: 'أوضة عرض أثاث',        sub: '٢٤ مجسم — أثاث و إضاءة و أبواب و تفاصيل حيطة' },
  chars:     { id: 'showroom-chars', title: 'أوضة شخصيات',          sub: 'فاضية — مستنية المجسمات' },
  ruined:    { id: 'showroom-ruined',title: 'أوضة مستشفى متدمرة',   sub: 'فاضية — مستنية المجسمات' },
  chars2:    { id: 'showroom-chars2',title: 'أوضة شخصيات ٢',        sub: 'فاضية — مستنية المجسمات' },
  exterior:  { id: 'showroom-exterior', title: 'أوضة عرض الخارجي',     sub: 'عرض أساسيات المشهد الخارجي' },
  bath:      { id: 'showroom-bath', title: 'أوضة حمام مستشفى',     sub: 'هيكل بس — حيطان بلاط و أرضية و سقف و فتحة باب' },
  consult:   { id: 'showroom-consult', title: 'أوضة استشارة',       sub: 'أوضة استشارة نفسية صغيرة — كرسيين و ترابيزة و مراية سحرية' },
  ward7:     { id: 'showroom-ward7', title: 'عنبر ٧',               sub: 'أوضة مستشفى مهجورة — حشوات واقية و تراب و إضاءة ضعيفة' },
  bathmodern:{ id: 'showroom-bathmodern', title: 'حمام المدير',        sub: 'حمام صغير نضيف ٢٫٥ × ٢٫٠ م — بلاط أبيض و كروم، تواليت و حوض و مراية' },
  lobby:     { id: 'showroom-lobby', title: 'لوبي الاستقبال',      sub: 'لوبي ١٢ × ٩ م — أبواب زجاج أوتوماتيك، استقبال، ٨ كراسي انتظار، ممر انتقال مؤقت' },
  stafflounge: { id: 'showroom-stafflounge', title: 'صالة الموظفين', sub: 'صالة موظفين ٦ × ٥ م — صوفا L، مطبخ صغير، تربيزة سفرة، شباك بستاير' },
  rooftop:   { id: 'showroom-rooftop', title: 'السطح',          sub: 'سطح ٢٦ × ٢٠ م — تكييف و خزانات مياه و كهرباء و ورشة صيانة و تراس موظفين' },
  courtyard: { id: 'showroom-courtyard', title: 'الفناء و صالة الأنشطة', sub: 'فناء داخلي ٢٤ × ١٨ م محاط بالمبني + صالة أنشطة ١٢ × ٩ م بأبواب زجاج' },
  pharmacy:  { id: 'showroom-pharmacy', title: 'الصيدلية', sub: 'صيدلية ٨ × ٦ م — كاونتر زجاج، رفوف أدوية، ثلاجة، مخزن مؤمّن بكيباد' },
  clinic:    { id: 'showroom-clinic', title: 'العيادة الخارجية', sub: 'عيادة ١٢ × ٩ م — استقبال، صالة انتظار، غرفة كشف، غرفة استشارة' },
  er:        { id: 'showroom-er', title: 'الطوارئ', sub: 'طوارئ و إنعاش ١١ × ٨ م — سريرين، عربة طوارئ، ديفبريليتور، منطقة تحضير، باب مزدوج' },
  laundry:   { id: 'showroom-laundry', title: 'المغسلة و النفايات', sub: 'مغسلة و مخزن نفايات طبية ١٤ × ٩ م — ٤ غسالات، ٣ نشافات، فرز، مخزن نفايات منفصل، ممر خدمة' },
  technical: { id: 'showroom-technical', title: 'القسم التقني', sub: 'كهربا + مولد + سيرفرات ١٦ × ١٠ م — خزائن توزيع، مولد احتياطي، صفّين رفوف، ممر خدمة' },
  oncall:    { id: 'showroom-oncall', title: 'سكن الأطباء و دورات المياه', sub: 'سكن أطباء و خدمات زوار ١٨ × ١٢ م — أوضة نوم بثلاث أسرّة، صالة راحة، ركن تغيير، دورات مياه عامة' },
  boardroom: { id: 'showroom-boardroom', title: 'غرفة الاجتماعات', sub: 'غرفة اجتماعات الإدارة ١٢ × ٨ م — طرابيزة كبيرة بعشرة كراسي، شاشة عرض و بروجيكتور، لوح كتابة، بوفيه' },
  garage: { id: 'showroom-garage', title: 'الجراج', sub: 'جراج المستشفى ١٦ × ١٢ م — ٣ أرصفة، عربية إسعاف و عربية خدمة، شبّاك حديد، ركن ورشة بأدوات و براميل و كاوتش' },
  cameras: { id: 'showroom-cameras', title: 'غرفة الكاميرات', sub: 'غرفة كاميرات الأمن ٥ × ٤ م — حيطة فيديو ٩ شاشات ٣×٣، ديسك مراقبة بمحطتين، كرسيين، دولاب ملفات، إضاءة خفيفة و توهج أزرق' },
  groups1: { id: 'showroom-groups1', title: 'جلسات جماعية (١)', sub: 'أوضة جلسات ٧ × ٦ م — ١٠ كراسي في دايرة متساوية كلها في اتجاه المركز + كرسي معالج، تربيزة دائرية، مكتب، مكتبة، وايت بورد، شباك بستاير' },
  groups2: { id: 'showroom-groups2', title: 'جلسات جماعية (٢)', sub: 'أوضة جلسات ٨ × ٦ م — مينيمال حديث: أرضية خشب، سقف أكوستيك بلمبات مدورة، ١٢ كرسي في قوسين متقابلين، شباكين بستاير بيج، مكتب و لابتوب، وايت بورد و شاشة' },
  cafeteria: { id: 'showroom-cafeteria', title: 'كافيتريا المستشفى', sub: 'كافيتريا و مطبخ مفتوح ١٢ × ٩ م — ٨ ترابيزات سفرة بأربع كراسي و ممر مركزي، كونتور تقديم ٧.٢ م بوحدات عرض، مطبخ: ترابيزات تحضير، أفران، تلاجة، حوض صناعي، رفوف أطباق، مخزن، محطة إرجاع صواني' },
  locker: { id: 'showroom-locker', title: 'غرفة تبديل الملابس', sub: 'لوكر ٦ × ٥ م — ١٦ عمود خزائن ستيل (٦٤ باب) بأرقام، دكتين خشب، مراية طولية، علاقة هدوم، رف جزمة، شباك علوي مصنفر' },
  ward1: { id: 'showroom-ward1', title: 'عنبر ١', sub: 'عنبر داخلي ١٨ × ١٢ م — ٨ أسرّة بكابينة و ترابيزة فوق السرير و كرسي و ستارة خصوصية (سكة ٢١٠٠ مم)، ديسك تمريض بخزانة أدوية، ٦ شبابيك، دورة مياه، عربة بياضات و عربة أدوية' },
  ward2: { id: 'showroom-ward2', title: 'عنبر ٢', sub: 'عنبر داخلي ١٨ × ١٢ م — ٦ أسرّة بكابينة و ترابيزة فوق السرير و كرسي و ستارة خصوصية (سكة ٢١٠٠ مم)، محطة تمريض في خليج غربي بخزانة أدوية، غرفة علاج، غرفة خدمة، ٦ شبابيك، دورة مياه' },
  ward5: { id: 'showroom-ward5', title: 'عنبر ٥', sub: 'عنبر داخلي ١٨ × ١٢ م (جناح نسائي) — ٦ أسرّة + أوضة فردية، محطة تمريض بكاونتر L و خزانة أدوية، ركن جلوس نهاري، ٧ شبابيك، دورة مياه، بالِت دافي' },
  ward6: { id: 'showroom-ward6', title: 'عنبر ٦', sub: 'عنبر داخلي ١٨ × ١٢ م (جناح نسائي) — ٥ أسرّة في العنبر المفتوح + أوضة فردية و غرفة علاج، محطة تمريض جزيرة في النص، ركن جلوس غربي، ٧ شبابيك، دورة مياه، بالِت دافي' },
  ward3: { id: 'showroom-ward3', title: 'عنبر ٣', sub: 'عنبر داخلي ١٨ × ١٢ م (جناح رجالي) — ٦ أسرّة بصفّين + أوضة فردية في الحيطة الشمالية، محطة تمريض بكاونتر L على الحيطة الشرقية، ركن جلوس صغير، ٧ شبابيك، دورة مياه، بالِت بارد' },
  ward4: { id: 'showroom-ward4', title: 'عنبر ٤', sub: 'عنبر داخلي ١٨ × ١٢ م (جناح رجالي) — ٥ أسرّة على الحيطة الشمالية + أوضتين فرديتين على الجنوبية، محطة تمريض كاونتر مستقيم على الحيطة الغربية، ركن جلوس جنوب شرق، ٧ شبابيك، دورة مياه، بالِت بارد' },
};

/* ---------- أوضة عرض الخارجي: المبنى و نوعين شجر للمقارنة ---------- */
async function buildExterior({ scene, quality, roomDef, renderer }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xc2c7cc);
  scene.fog = new THREE.Fog(0xc2c7cc, 110, 240);

  const colliders = [], mixers = [], lights = [], swayers = [];
  // أرضية بشبكة خفيفة: بتوضح المقاس و المسافات
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#7b8187'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64){
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(50, 50);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: floorTex }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  const amb = new THREE.AmbientLight(0xffffff, 1.05); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a7076, 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 0.9); sun.position.set(18, 34, 16);
  sun.castShadow = false; scene.add(sun);

  const loader = new GLTFLoader();
  // مبنى tevy مضغوط بـmeshopt و KTX2، فمحتاج الديكودرز
  loader.setMeshoptDecoder(MeshoptDecoder);
  if (renderer){
    const ktx2 = new KTX2Loader().setTranscoderPath('js/vendor/libs/basis/').detectSupport(renderer);
    loader.setKTX2Loader(ktx2);
  }
  /* تلات قواعد في صف واحد. المقاس بارتفاع الشجرة/المبنى نفسه مش بأكبر ضلع،
     عشان الاتنين يبانوا بمقاس حقيقي و المقارنة تبقى عادلة. */
  const ITEMS = [
    { file: 'hosp_tevy_lod2.glb', label: 'مبنى المستشفى (tevy LOD2)', tris: '١٠٤٨ مثلث',  x: -13, wide: 18, deep: 15, targetH: 13, offsets: [[0, 0]] },
    { file: 'tree_quat_b.glb',    label: 'شجر Quaternius ٢',          tris: '٣٢٢٢٠ مثلث', x: 12,  wide: 20, deep: 16, targetH: 6.2, offsets: [[-4.4, 2.2], [4.4, -2.2]] },
  ];
  let done = 0; const total = ITEMS.length;
  const report = () => { if (typeof window.__loadProgress === 'function') window.__loadProgress(done, total, Math.min(0.99, done / total), ''); };

  for (let idx = 0; idx < ITEMS.length; idx++){
    const it = ITEMS[idx];
    const base = new THREE.Mesh(new THREE.BoxGeometry(it.wide, 0.35, it.deep), new THREE.MeshLambertMaterial({ color: 0x2f3439 }));
    base.position.set(it.x, 0.175, 0); base.receiveShadow = true; group.add(base);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(base.geometry), new THREE.LineBasicMaterial({ color: 0x9aa2ab, transparent: true, opacity: 0.55 }));
    edge.position.copy(base.position); group.add(edge);
    colliders.push({ x1: it.x - it.wide/2, z1: -it.deep/2, x2: it.x + it.wide/2, z2: it.deep/2 });

    let maxY = 6;
    try {
      const g = await loader.loadAsync('assets/models/' + it.file);
      const src = g.scene;
      const box0 = new THREE.Box3().setFromObject(src); const s0 = new THREE.Vector3(); box0.getSize(s0);
      const sc = it.targetH / Math.max(0.001, s0.y);
      const offs = it.offsets || [[0, 0]];
      for (let c = 0; c < offs.length; c++){
        const m = (c === 0) ? src : src.clone(true);
        m.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
        const wrap = new THREE.Group(); wrap.add(m); wrap.scale.setScalar(sc);
        const gx = offs[c][0], gz = offs[c][1];
        const b2 = new THREE.Box3().setFromObject(wrap);
        wrap.position.set(it.x + gx - (b2.min.x + b2.max.x)/2, 0.35 - b2.min.y, gz - (b2.min.z + b2.max.z)/2);
        group.add(wrap);
        const b3 = new THREE.Box3().setFromObject(wrap);
        maxY = Math.max(maxY, b3.max.y);
      }
    } catch(e){ console.warn('ext item failed', it.file, e && e.message); }

    // لوحة الاسم: الاسم + عدد المثلثات تحته
    const nmT = labelTexture([
      { text: it.label, font: '600 60px system-ui, sans-serif', color: '#f3ecdf', y: 66 },
      { text: it.tris,  font: '500 40px system-ui, sans-serif', color: '#b9c0c8', y: 126 },
    ], { w: 1024, h: 176, bg: 'rgba(18,20,24,.86)' });
    const nm = new THREE.Sprite(new THREE.SpriteMaterial({ map: nmT, transparent: true, depthWrite: false, opacity: 0.95 }));
    nm.position.set(it.x, maxY + 1.55, 0); nm.scale.set(9.0, 1.55, 1); group.add(nm);
    // رقم كبير فوق
    const numT = labelTexture([{ text: String(idx + 1), font: 'bold 170px system-ui, sans-serif', color: '#ffe9c9', y: 128 }], { bg: 'rgba(18,20,24,.92)' });
    const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numT, transparent: true, depthWrite: false, opacity: 0.9 }));
    num.position.set(it.x, maxY + 3.3, 0); num.scale.set(1.5, 1.5, 1); group.add(num);
    // رقم على الأرض قدام القاعدة
    const fnT = labelTexture([{ text: String(idx + 1), font: 'bold 150px system-ui, sans-serif', color: '#2a2e33', y: 128 }], { w: 256, h: 256 });
    const fn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: fnT, transparent: true, depthWrite: false }));
    fn.rotation.x = -Math.PI / 2; fn.position.set(it.x, 0.02, it.deep/2 + 2.2); group.add(fn);

    done++; report();
  }


  /* ---------- سور حديد حوالين مبنى المستشفى + بوّابة ---------- */
  /* Iron Fence — Poly Molly (مجاني للاستخدام التجاري) — 2,302 مثلث للقطعة، 6×1.8×0.14 م.
     المبنى بعد التكبير بياخد 24.5×17.4 م، فالسور مستطيل 30×24 حواليه بمسافة ٢٫٧٧ م من الجناب
     و ٣٫٣ م من القدّام و الضهر، و فيه فتحة ٤ م في النص القدّامي للبوّابة. */
  const FCX = -13.5, FHX = 15, FHZ = 12, GATE_W = 4;
  try {
    const fg = await loader.loadAsync('assets/models/fence_pm.glb');
    const proto = fg.scene;
    proto.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
    const placeFence = (cx, cz, rotY, len) => {
      const wrap = new THREE.Group();
      wrap.add(proto.clone(true));
      wrap.scale.set(len / 6, 1, 1);          // القطعة 6 م، بنمدّها لطول الجزء
      wrap.position.set(cx, 0, cz);
      wrap.rotation.y = rotY;
      group.add(wrap);
    };
    // الضهر (شمال): 30 م = 5 قطع
    for (let i = 0; i < 5; i++) placeFence(FCX - FHX + 3 + i * 6, -FHZ, 0, 6);
    // الجنبين (على طول z): 24 م = 4 قطع لكل ناحية
    for (let i = 0; i < 4; i++){
      placeFence(FCX - FHX, -FHZ + 3 + i * 6, Math.PI / 2, 6);
      placeFence(FCX + FHX, -FHZ + 3 + i * 6, Math.PI / 2, 6);
    }
    // القدّام (جنوب): جزئين 13 م، و فتحة 4 م في النص للبوّابة
    for (let i = 0; i < 2; i++){
      placeFence(FCX - FHX + 3.25 + i * 6.5, FHZ, 0, 6.5);
      placeFence(FCX + FHX - 3.25 - i * 6.5, FHZ, 0, 6.5);
    }
    // حواجز السور
    colliders.push({ x1: FCX - FHX - 0.15, z1: -FHZ - 0.15, x2: FCX + FHX + 0.15, z2: -FHZ + 0.15 });
    colliders.push({ x1: FCX - FHX - 0.15, z1: -FHZ, x2: FCX - FHX + 0.15, z2: FHZ });
    colliders.push({ x1: FCX + FHX - 0.15, z1: -FHZ, x2: FCX + FHX + 0.15, z2: FHZ });
    colliders.push({ x1: FCX - FHX, z1: FHZ - 0.15, x2: FCX - GATE_W / 2, z2: FHZ + 0.15 });
    colliders.push({ x1: FCX + GATE_W / 2, z1: FHZ - 0.15, x2: FCX + FHX, z2: FHZ + 0.15 });
  } catch(e){ console.warn('ext fence failed', e && e.message); }

  // البوّابة: عمودين + ضلفتين، كلها بالكود من نفس عناصر السور (حديد مطفي)
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x2c2a2c });
  const gatePost = (x) => {
    const gp = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.92, 0.16), ironMat);
    shaft.position.y = 0.96; gp.add(shaft);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), ironMat);
    cap.position.y = 1.95; gp.add(cap);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), ironMat);
    ball.position.y = 2.06; gp.add(ball);
    gp.position.set(x, 0, FHZ);
    group.add(gp);
    colliders.push({ x1: x - 0.15, z1: FHZ - 0.15, x2: x + 0.15, z2: FHZ + 0.15 });
  };
  gatePost(FCX - GATE_W / 2); gatePost(FCX + GATE_W / 2);

  const makeLeaf = (wLeaf) => {
    const leaf = new THREE.Group();          // المحور عند المفصلة x = 0
    const H = 1.72;
    [0.04, wLeaf - 0.04].forEach(x => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, H, 0.05), ironMat);
      st.position.set(x, H / 2 + 0.08, 0); leaf.add(st);
    });
    [0.14, 1.06, H + 0.08].forEach(y => {
      const rl = new THREE.Mesh(new THREE.BoxGeometry(wLeaf, 0.05, 0.05), ironMat);
      rl.position.set(wLeaf / 2, y, 0); leaf.add(rl);
    });
    for (let i = 1; i <= 8; i++){
      const x = (wLeaf * i) / 9;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, H, 6), ironMat);
      bar.position.set(x, H / 2 + 0.14, 0); leaf.add(bar);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 6), ironMat);
      tip.position.set(x, H + 0.20, 0); leaf.add(tip);
    }
    return leaf;
  };
  const leafW = GATE_W / 2;
  const leafL = makeLeaf(leafW);
  leafL.position.set(FCX - GATE_W / 2, 0, FHZ); leafL.rotation.y = 1.05;   // فتحة للداخل
  group.add(leafL);
  const leafR = makeLeaf(leafW);
  leafR.position.set(FCX + GATE_W / 2, 0, FHZ); leafR.rotation.y = Math.PI - 1.05;
  group.add(leafR);
  colliders.push({ x1: FCX - GATE_W / 2, z1: FHZ - 1.8, x2: FCX - 1.0, z2: FHZ });
  colliders.push({ x1: FCX + 1.0, z1: FHZ - 1.8, x2: FCX + GATE_W / 2, z2: FHZ });

  // لوحة تعريف صغيرة على جنب، فوق السور، بعيدة عن البوّابة
  {
    const ft = labelTexture([
      { text: 'سور حديد — Poly Molly', font: '600 56px system-ui, sans-serif', color: '#f3ecdf', y: 62 },
      { text: '٢٣٠٢ مثلث للقطعة · ١٧ قطعة', font: '500 38px system-ui, sans-serif', color: '#b9c0c8', y: 120 },
    ], { w: 1024, h: 168, bg: 'rgba(18,20,24,.86)' });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, opacity: 0.95 }));
    sp.position.set(FCX - 9.5, 3.05, FHZ); sp.scale.set(6.6, 1.15, 1); group.add(sp);
  }

  return {
    def: { id: roomDef.id, room: 'exterior', cleanScene: true, fog: { color: 0xc2c7cc, density: 0 }, spawn: { x: 0, z: 34, yaw: 0, pitch: -0.03 } },
    colliders, mixers, swayers, dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: ITEMS, room: 'exterior', roomDef, shadowLight: sun, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi); scene.remove(fill); scene.remove(sun);
      scene.fog = null; scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* لوحة اسم «د. شريف» بالكود: قاعدة + وش بميل، النص على canvas (عربي متصل، مش معكوس) */
function makeNamePlate(w = 0.66){
  const h = w * 0.215 / 0.66;
  const tex = (() => {
    const W = 1024, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#efe7d4'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#8c7a5c'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.direction = 'rtl';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1d1a16';
    g.font = 'bold 150px "Noto Naskh Arabic", "Geeza Pro", "Segoe UI", Tahoma, sans-serif';
    g.fillText('د. شريف', W / 2, H / 2 + 8);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const plate = new THREE.Group();
  const baseBar = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, 0.03, w * 0.333), new THREE.MeshLambertMaterial({ color: 0x3a2b1d }));
  plate.add(baseBar);
  const faceMat = new THREE.MeshLambertMaterial({ map: tex });
  const backMat = new THREE.MeshLambertMaterial({ color: 0x2a2018 });
  const face = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.014), [backMat, backMat, backMat, backMat, faceMat, backMat]);
  face.position.set(0, h / 2 + 0.03, 0);
  face.rotation.x = -0.34;   // ميل بسيط ناحية اللاعب
  plate.add(face);
  return plate;
}

/* كرسي القماش: بنفصل الرجلين (تحت 0.30 م) عن جسم القماش و نلوّن كل واحد بمادة لوحده،
   عشان القماش يبقى أبيض عاجي و الرجلين تفضل خشب غامق. المقاس من الملف نفسه ٠٫٧٩×٠٫٨٤×٠٫٩٤ م. */
function recolorArmchair(root, fabricColor = 0xf0e7d8, legColor = 0x35271c){
  let mesh = null;
  root.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  if (!mesh) return root;
  root.updateWorldMatrix(true, true);
  const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const idx = geo.index ? geo.index.array : null;
  const nTri = (idx ? idx.length : pos.count) / 3;
  const v = new THREE.Vector3();
  const wy = (i) => v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld).y;
  const parts = { fab: { p: [], n: [], u: [] }, leg: { p: [], n: [], u: [] } };
  for (let t = 0; t < nTri; t++){
    const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const dst = (wy(a) + wy(b) + wy(c)) / 3 < 0.30 ? parts.leg : parts.fab;
    [a, b, c].forEach(i => {
      dst.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (nor) dst.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (uv) dst.u.push(uv.getX(i), uv.getY(i));
    });
  }
  const build = (d) => {
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    if (d.n.length) g2.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    if (d.u.length) g2.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
    return g2;
  };
  const m0 = mesh.material;
  const fabMat = new THREE.MeshStandardMaterial({
    color: fabricColor, roughness: 0.95, metalness: 0,
    normalMap: (m0 && m0.normalMap) ? m0.normalMap : null, side: THREE.DoubleSide,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: legColor, roughness: 0.7, metalness: 0.05 });
  const fab = new THREE.Mesh(build(parts.fab), fabMat);
  const lg = new THREE.Mesh(build(parts.leg), legMat);
  [fab, lg].forEach(m => { m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale); });
  const parent = mesh.parent;
  parent.remove(mesh);
  parent.add(fab); parent.add(lg);
  return root;
}

/* ---------- أوضة المستشفى المتدمرة: هيكل بس (حيطان + سقف + أرضية + فتحة باب) ---------- */
async function buildRuined({ scene, quality, roomDef, renderer }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x14171a);
  const colliders = [], lights = [];
  const W = 12, D = 9, H = 2.8, T = 0.22;

  // أرضية بلاط المستشفى
  const tileTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#8f938c'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(40,44,46,.45)'; g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64){
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    // بقع و شقوق خفيفة
    for (let i = 0; i < 40; i++){
      g.fillStyle = `rgba(60,62,58,${(0.05 + Math.random() * 0.12).toFixed(2)})`;
      g.beginPath(); g.ellipse(Math.random()*256, Math.random()*256, 4+Math.random()*22, 3+Math.random()*16, Math.random()*3, 0, Math.PI*2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 9);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: tileTex }));
  floor.rotation.x = -Math.PI / 2; group.add(floor);

  // سقف
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: 0x3a3f44 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);

  // حيطة المستشفى: نفس بلاط الحيطة بتاع اللعبة
  const wallTex = panelTex('stripe');
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });

  const wall = (cx, cz, w, d, h, y) => {
    const t2 = wallTex.clone(); t2.needsUpdate = true;
    t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(Math.max(1, w / 1.6), Math.max(1, h / 1.6));
    t2.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ map: t2 }));
    m.position.set(cx, y + h / 2, cz);
    group.add(m);
    colliders.push({ x1: cx - w/2, z1: cz - d/2, x2: cx + w/2, z2: cz + d/2 });
    return m;
  };

  // حيطة قدامية فيها فتحة باب 1.1 متر في النص
  const OPEN = 1.1, openHalf = OPEN / 2;
  wall(-(W/2 + openHalf)/2, -D/2, W/2 - openHalf, T, H, 0);          // شمال يسار
  wall( (W/2 + openHalf)/2, -D/2, W/2 - openHalf, T, H, 0);          // شمال يمين
  wall(0, -D/2, OPEN, T, H - 2.1, 2.1);                              // عتبة فوق الباب
  wall(0,  D/2, W + T, T, H, 0);                                     // جنوب
  wall(-W/2, 0, T, D, H, 0);                                         // غرب
  wall( W/2, 0, T, D, H, 0);                                         // شرق

  /* ---------- مكتب خشب بسيط ١٫٦×٠٫٨×٠٫٧٥ + لوحة اسم «د. شريف» ---------- */
  const wood = new THREE.MeshLambertMaterial({ color: 0x6b4a30 });
  const woodDark = new THREE.MeshLambertMaterial({ color: 0x543a26 });
  const DESK_W = 1.6, DESK_D = 0.8, DESK_H = 0.75, TOP_T = 0.06, LEG = 0.07;
  const desk = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(DESK_W, TOP_T, DESK_D), wood);
  top.position.y = DESK_H - TOP_T / 2; desk.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]){
    const leg = new THREE.Mesh(new THREE.BoxGeometry(LEG, DESK_H - TOP_T, LEG), woodDark);
    leg.position.set(sx * (DESK_W / 2 - LEG / 2 - 0.03), (DESK_H - TOP_T) / 2, sz * (DESK_D / 2 - LEG / 2 - 0.03));
    desk.add(leg);
  }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(DESK_W - 0.2, 0.36, 0.03), woodDark);
  panel.position.set(0, DESK_H - TOP_T - 0.24, -DESK_D / 2 + 0.06); desk.add(panel);
  const deskX = 0, deskZ = -0.8;
  desk.position.set(deskX, 0, deskZ);
  desk.rotation.y = Math.PI;   // الوش ناحية اللاعب
  group.add(desk);
  colliders.push({ x1: deskX - DESK_W/2, z1: deskZ - DESK_D/2, x2: deskX + DESK_W/2, z2: deskZ + DESK_D/2 });

  const plate = makeNamePlate(0.66);
  plate.position.set(deskX - 0.52, DESK_H + 0.012, deskZ + 0.30);
  plate.rotation.y = 0.22;   // ميلة خفيفة ناحية نقطة بداية اللاعب
  group.add(plate);

  /* ---------- سرير مصحة: إطار حديد + قضبان + مرتبة و مخدة بيضا ---------- */
  const bed = (() => {
    const g2 = new THREE.Group();
    const iron = new THREE.MeshLambertMaterial({ color: 0x3a3d42 });
    const ironDark = new THREE.MeshLambertMaterial({ color: 0x2e3136 });
    const BW = 0.9, BL = 2.0;
    const post = new THREE.CylinderGeometry(0.022, 0.022, 0.60, 10);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const p2 = new THREE.Mesh(post, iron);
      p2.position.set(sx * (BW/2 - 0.02), 0.30, sz * (BL/2 - 0.02));
      g2.add(p2);
    }
    const sideRail = new THREE.CylinderGeometry(0.018, 0.018, BL - 0.04, 8);
    for (const sx of [-1, 1]){
      const r = new THREE.Mesh(sideRail, ironDark);
      r.rotation.x = Math.PI / 2; r.position.set(sx * (BW/2 - 0.02), 0.34, 0); g2.add(r);
    }
    const crossRail = new THREE.CylinderGeometry(0.018, 0.018, BW - 0.04, 8);
    const vbar = new THREE.CylinderGeometry(0.012, 0.012, 0.245, 8);
    for (const sz of [-1, 1]){
      const bar = new THREE.Mesh(crossRail, iron);
      bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.585, sz * (BL/2 - 0.02)); g2.add(bar);
      for (let i = 0; i < 5; i++){
        const bx = -BW/2 + 0.12 + i * ((BW - 0.24) / 4);
        const v = new THREE.Mesh(vbar, iron);
        v.position.set(bx, 0.4625, sz * (BL/2 - 0.02)); g2.add(v);
      }
    }
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.06, 0.16, BL - 0.10),
      new THREE.MeshLambertMaterial({ color: 0xf1f0ea }));
    mattress.position.set(0, 0.42, 0); g2.add(mattress);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.34),
      new THREE.MeshLambertMaterial({ color: 0xfbfaf6 }));
    pillow.position.set(0, 0.555, -(BL/2 - 0.30)); g2.add(pillow);
    return g2;
  })();
  bed.position.set(-3.4, 0, -2.5);
  bed.rotation.y = 0.13;   // ميل بسيط عن الحيطة
  group.add(bed);
  colliders.push({ x1: -3.95, z1: -3.6, x2: -2.85, z2: -1.4 });

  /* ---------- كرسي قماش أبيض جنب السرير (Fabric Armchair — tevy.dev، LOD1 ١٠٠٠ مثلث، CC0) ---------- */
  try {
    const l3 = new GLTFLoader();
    l3.setMeshoptDecoder(MeshoptDecoder);
    if (renderer) l3.setKTX2Loader(new KTX2Loader().setTranscoderPath('js/vendor/libs/basis/').detectSupport(renderer));
    const ch = await l3.loadAsync('assets/models/armchair_tevy_lod1.glb');
    const chair = recolorArmchair(ch.scene, 0xf0e7d8, 0x35271c);
    chair.position.set(-2.35, 0, -0.25);   // جنب السرير بمسافة ٠٫٦١ م صافية (مفيش لزق)
    chair.rotation.y = -0.95;              // الوش ناحية الأوضة و الباب
    group.add(chair);
    colliders.push({ x1: -3.0, z1: -0.9, x2: -1.7, z2: 0.4 });
  } catch(e){ console.warn('armchair failed', e && e.message); }

  /* ---------- شبك العنكبوت: على الحيطة و في الأركان و على فتحة الباب ---------- */
  try {
    const loader2 = new GLTFLoader();
    const cw = await loader2.loadAsync('assets/models/cobweb.glb');
    const src = cw.scene;
    src.traverse(o => { if (o.isMesh){ o.material = new THREE.MeshLambertMaterial({ color: 0xdfe4e8, side: THREE.DoubleSide }); } });
    const SPOTS = [
      [-5.62, 2.32, -4.12, 0.8, 1.45],   // ركن شمال غرب
      [ 5.62, 2.32, -4.12, -0.8, 1.45],  // ركن شمال شرق
      [-5.62, 2.32,  4.12, 2.4, 1.45],   // ركن جنوب غرب
      [ 5.62, 2.32,  4.12, -2.4, 1.45],  // ركن جنوب شرق
      [ 0.0,  2.35, -4.34, 0, 1.30],     // فوق فتحة الباب
      [-3.2,  1.95, -4.34, 0, 1.15],     // حيطة شمال
      [ 3.4,  2.10, -4.34, 0, 1.20],     // حيطة شمال تاني
      [-5.86, 1.85,  0.6, Math.PI/2, 1.15], // حيطة غرب
      [ 5.86, 2.05, -1.4, -Math.PI/2, 1.10], // حيطة شرق
      [-1.1,  2.30, -2.2, 0.5, 1.05],    // فوق السرير
    ];
    for (const [cx, cy, cz, ry, sc] of SPOTS){
      const m = src.clone(true);
      const w = new THREE.Group(); w.add(m); w.scale.setScalar(sc);
      w.position.set(cx, cy, cz); w.rotation.y = ry;
      group.add(w);
    }
  } catch(e){ console.warn('cobweb failed', e && e.message); }

  // إضاءة ضعيفة باردة
  const amb = new THREE.AmbientLight(0x9aa8b4, 0.55); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xaebbc7, 0x2a2d31, 0.35); scene.add(hemi);
  for (const [lx, lz] of [[-3.2, -1.8], [3.2, 1.6]]){
    const pl = new THREE.PointLight(0xbfd0dc, 1.15, 16, 2); pl.position.set(lx, H - 0.35, lz);
    scene.add(pl); lights.push(pl);
  }
  const sun = new THREE.DirectionalLight(0xdfe6ec, 0.25); sun.position.set(4, 8, 3); scene.add(sun);
  // لمبة دافئة فوق المكتب عشان لوحة الاسم تبان
  const deskLamp = new THREE.PointLight(0xffe3b8, 0.85, 6, 2); deskLamp.position.set(0, 2.3, -0.5); scene.add(deskLamp);

  return {
    def: { id: roomDef.id, room: 'ruined', cleanScene: true, fog: { color: 0x14171a, density: 0 }, spawn: { x: 0, z: D/2 - 1.8, yaw: 0 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ruined', roomDef, shadowLight: sun, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi); scene.remove(sun);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}


/* ---------- أوضة حمام مستشفى: بلاط سيراميك حقيقي + ٣ كبائن في آخر الأوضة + صف أحواض و مرايات ---------- */
async function buildBath({ scene, quality, roomDef, renderer }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x0e1113);
  const colliders = [], lights = [];
  const swingDoors = [];
  let corrLight = null;
  const W = 4.0, D = 5.0, H = 2.8, T = 0.18;
  const WALL_E = W / 2 - T / 2, WALL_W = -(W / 2 - T / 2);
  const WALL_S = D / 2 - T / 2, WALL_N = -(D / 2 - T / 2);

  const rnd = (() => { let x = 1337; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();

  /* بلاط الحيطة: ١٠ سم، ترويبة ٢ مم، تفاوت لون بسيط من بلاطة لبلاطة، لمعة سيراميك */
  const wallTex = (() => {
    const N = 4, PX = 128, S = N * PX, G = 3;      // ٤ بلاطات = ٠٫٤ م
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#9aa4a8'; g.fillRect(0, 0, S, S);   // ترويبة
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const even = (x + y) % 2 === 0;
      const j = (rnd() - 0.5) * 10;
      const base = even ? [238, 243, 245] : [206, 226, 236];
      g.fillStyle = `rgb(${Math.round(base[0] + j)},${Math.round(base[1] + j)},${Math.round(base[2] + j)})`;
      g.fillRect(x * PX + G, y * PX + G, PX - G * 2, PX - G * 2);
      // لمعة الزجاج أعلى البلاطة
      const grd = g.createLinearGradient(x * PX, y * PX, x * PX + PX, y * PX + PX);
      grd.addColorStop(0, 'rgba(255,255,255,.55)'); grd.addColorStop(0.45, 'rgba(255,255,255,0)');
      grd.addColorStop(1, 'rgba(120,140,150,.10)');
      g.fillStyle = grd; g.fillRect(x * PX + G, y * PX + G, PX - G * 2, PX - G * 2);
      // بقع مياه خفيفة
      if (rnd() > 0.75){
        g.fillStyle = 'rgba(140,155,160,.10)';
        g.beginPath(); g.ellipse(x * PX + PX * (0.3 + rnd() * 0.4), y * PX + PX * (0.3 + rnd() * 0.4), PX * 0.18, PX * 0.12, rnd() * 3, 0, Math.PI * 2); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  /* بلاط الأرضية: ٢٠ سم، رمادي فاتح، ترويبة أغمق */
  const floorTex = (() => {
    const N = 2, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#8b9599'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const j = (rnd() - 0.5) * 12;
      const v = (x + y) % 2 === 0 ? 214 : 202;
      g.fillStyle = `rgb(${Math.round(v + j)},${Math.round(v + 4 + j)},${Math.round(v + 6 + j)})`;
      g.fillRect(x * PX + G, y * PX + G, PX - G * 2, PX - G * 2);
      for (let k = 0; k < 6; k++){
        g.fillStyle = `rgba(120,135,140,${(0.03 + rnd() * 0.05).toFixed(2)})`;
        g.beginPath(); g.ellipse(x * PX + rnd() * PX, y * PX + rnd() * PX, 10 + rnd() * 60, 8 + rnd() * 40, rnd() * 3, 0, Math.PI * 2); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const ft = floorTex.clone(); ft.needsUpdate = true;
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 0.4, D / 0.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.45, metalness: 0.03 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xdfe3e5, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);

  const tileMat = (faceW, faceH) => {
    const t2 = wallTex.clone(); t2.needsUpdate = true;
    t2.wrapS = t2.wrapT = THREE.RepeatWrapping;
    t2.repeat.set(Math.max(1, faceW / 0.4), Math.max(1, faceH / 0.4));
    t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t2, roughness: 0.34, metalness: 0.02 });
  };
  const wall = (cx, cz, w, d, h, y) => {
    const sideX = tileMat(d, h), sideZ = tileMat(w, h);
    const cap = new THREE.MeshStandardMaterial({ color: 0xb9c3c8, roughness: 0.8 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideX, sideX, cap, cap, sideZ, sideZ]);
    m.position.set(cx, y + h / 2, cz);
    m.receiveShadow = true;
    group.add(m);
    colliders.push({ x1: cx - w/2, z1: cz - d/2, x2: cx + w/2, z2: cz + d/2 });
    return m;
  };

  // فتحة باب ٠٫٩ م في الحيطة الشمالية (ناحية اللاعب)
  const OPEN = 0.9, oh = OPEN / 2;
  wall(-(W/2 + oh)/2, -D/2, W/2 - oh, T, H, 0);
  wall( (W/2 + oh)/2, -D/2, W/2 - oh, T, H, 0);
  wall(0, -D/2, OPEN, T, H - 2.1, 2.1);
  wall(0,  D/2, W + T, T, H, 0);
  wall(-W/2, 0, T, D, H, 0);
  wall( W/2, 0, T, D, H, 0);

  /* قاعدة (سكيرتنغ) غامقة على كل الحيطان — شكل حمام حقيقي */
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x49565a, roughness: 0.55, metalness: 0.05 });
  const skirt = (cx, cz, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), skirtMat);
    m.position.set(cx, 0.07, cz); group.add(m);
  };
  skirt(0, WALL_S - 0.015, W, 0.03);
  skirt(WALL_E - 0.015, 0, 0.03, D);
  skirt(WALL_W + 0.015, 0, 0.03, D);
  skirt(-(W/2 + 0.45)/2, WALL_N + 0.015, W/2 - 0.45, 0.03);
  skirt( (W/2 + 0.45)/2, WALL_N + 0.015, W/2 - 0.45, 0.03);

  try {
    const ld = new GLTFLoader();
    ld.setMeshoptDecoder(MeshoptDecoder);
    if (renderer) ld.setKTX2Loader(new KTX2Loader().setTranscoderPath('js/vendor/libs/basis/').detectSupport(renderer));
    const loadScaled = async (file, targetH) => {
      const gl = await ld.loadAsync('assets/models/' + file);
      const root = gl.scene;
      root.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
      const bb = new THREE.Box3().setFromObject(root); const sz = new THREE.Vector3(); bb.getSize(sz);
      root.scale.setScalar(targetH / Math.max(sz.y, 0.001));
      return root;
    };
    const boxOf = (o) => new THREE.Box3().setFromObject(o);

    /* ---- ٣ كبائن في آخر الأوضة (على الحيطة الجنوبية، بعيدة عن الباب) ---- */
    const SW = 1.05, SD = 1.8, SH = 2.0, SX0 = -1.575;
    const FRONT = WALL_S - SD;                       // وش الكباين ناحية الباب (+٠٫٩١)
    const partitionMat = new THREE.MeshStandardMaterial({ color: 0xb3c2be, roughness: 0.6 });
    const doorMat      = new THREE.MeshStandardMaterial({ color: 0x9fb4b0, roughness: 0.55 });
    const doorInsetMat = new THREE.MeshStandardMaterial({ color: 0x93a8a4, roughness: 0.55 });
    const brassMat     = new THREE.MeshStandardMaterial({ color: 0xc9a95f, roughness: 0.38, metalness: 0.3 });
    const kickMat      = new THREE.MeshStandardMaterial({ color: 0x5d6b6d, roughness: 0.6 });
    const steelMat     = new THREE.MeshStandardMaterial({ color: 0xc6cbce, roughness: 0.42, metalness: 0.18 });
    const paperMat     = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.9 });
    const plasticMat   = new THREE.MeshStandardMaterial({ color: 0xe8eae9, roughness: 0.55 });

    for (let i = 0; i <= 3; i++){
      const x = SX0 + i * SW;
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.05, SH, SD), partitionMat);
      part.position.set(x, SH / 2, (FRONT + WALL_S) / 2);
      part.receiveShadow = true; group.add(part);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.12, SD - 0.02), kickMat);
      kick.position.set(x, 0.06, (FRONT + WALL_S) / 2); group.add(kick);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.056, SH, 0.012), kickMat);
      edge.position.set(x, SH / 2, FRONT - 0.006); group.add(edge);
      colliders.push({ x1: x - 0.025, z1: FRONT, x2: x + 0.025, z2: WALL_S });
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(SW * 3 + 0.05, 0.10, 0.06), partitionMat);
    head.position.set(SX0 + SW * 1.5, SH + 0.05, FRONT); group.add(head);

    for (let i = 0; i < 3; i++){
      const xc = SX0 + (i + 0.5) * SW;
      const xL = SX0 + i * SW;
      const hinge = new THREE.Group();
      hinge.position.set(xL + 0.03, 0, FRONT);
      group.add(hinge);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.90, 0.035), doorMat);
      panel.position.set(0.53, 0.95, 0); panel.receiveShadow = true; hinge.add(panel);
      const inset = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.34, 0.010), doorInsetMat);
      inset.position.set(0.53, 1.08, 0.021); hinge.add(inset);
      for (const hy of [0.35, 1.55]){
        const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 8), brassMat);
        kn.position.set(0.02, hy, 0); hinge.add(kn);
      }
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.10, 10), brassMat);
      knob.rotation.z = Math.PI / 2; knob.position.set(0.94, 1.02, 0.055); hinge.add(knob);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), brassMat);
      latch.position.set(0.94, 1.02, 0.03); hinge.add(latch);

      const coll = { x1: xL, z1: FRONT - 0.03, x2: xL + 1.02, z2: FRONT + 0.03 };
      colliders.push(coll);
      const door = { label: 'باب الكابينة ' + (i + 1), locked: false, opened: false,
                     pos: { x: xL + 0.53, y: 1.0, z: FRONT }, x: xL + 0.53, z: FRONT };
      swingDoors.push({ leaf: hinge, door, coll, ang: 0, open: -Math.PI / 2,
                        cx1: xL, cx2: xL + 1.02, cz1: FRONT - 0.03, cz2: FRONT + 0.03 });

      const wc = await loadScaled('toilet_tevy_lod2.glb', 0.78);
      wc.rotation.y = Math.PI;                       // الوش ناحية الباب
      let b = boxOf(wc);
      wc.position.set(xc - (b.max.x + b.min.x) / 2, -b.min.y, WALL_S - b.max.z);
      group.add(wc);
      b = boxOf(wc);
      colliders.push({ x1: b.min.x, z1: b.min.z, x2: b.max.x, z2: b.max.z });

      /* حامل ورق تواليت على الحيطة الجانبية جنب المرحاض */
      const holder = new THREE.Group();
      holder.position.set(xL + 0.035, 0.65, WALL_S - 0.42);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.16), steelMat);
      holder.add(plate);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), steelMat);
      arm.rotation.z = Math.PI / 2; arm.position.set(0.07, 0, 0); holder.add(arm);
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.105, 14), paperMat);
      roll.rotation.z = Math.PI / 2; roll.position.set(0.075, -0.005, 0); holder.add(roll);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.10, 0.095), paperMat);
      flap.position.set(0.082, -0.10, 0.012); holder.add(flap);
      group.add(holder);
    }

    /* ---- صف أحواض على الحيطة الغربية، مراية فوق كل حوض ---- */
    const mirTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 128, 128);
      grd.addColorStop(0, '#c9d8e2'); grd.addColorStop(0.45, '#9fb3bf'); grd.addColorStop(0.55, '#e7eef2'); grd.addColorStop(1, '#8fa4b1');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    for (const bz of [-1.90, -1.00, -0.10]){
      const sink = await loadScaled('washbasin_tevy_lod2.glb', 0.80);
      sink.rotation.y = Math.PI / 2;                 // الوش ناحية الأوضة (شرق)
      let b = boxOf(sink);
      sink.position.set(WALL_W - b.min.x, -b.min.y, bz - (b.max.z + b.min.z) / 2);
      group.add(sink);
      b = boxOf(sink);
      colliders.push({ x1: b.min.x, z1: b.min.z, x2: b.max.x, z2: b.max.z });

      const mir = await loadScaled('mirror_tevy_lod1.glb', 0.60);
      mir.rotation.y = Math.PI / 2;
      mir.traverse(o => { if (o.isMesh){
        if (/glass/i.test(o.name || '')) o.material = new THREE.MeshStandardMaterial({ map: mirTex, roughness: 0.15, metalness: 0.25, emissive: 0x0e161c });
        else o.material = new THREE.MeshStandardMaterial({ color: 0xbf9c58, roughness: 0.35, metalness: 0.65 });
      }});
      b = boxOf(mir);
      mir.position.set(WALL_W + 0.02 - b.min.x, 1.20 - (b.max.y + b.min.y) / 2, bz - (b.max.z + b.min.z) / 2);
      group.add(mir);
    }

    /* ---- موزّعات صابون بالزر جنب كل حوض ---- */
    for (const dz of [-1.45, -0.55, 0.35]){
      const g2 = new THREE.Group();
      g2.position.set(WALL_W + 0.06, 1.15, dz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.10), plasticMat);
      g2.add(body);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.09, 0.055), new THREE.MeshStandardMaterial({ color: 0x9fb9c6, roughness: 0.25, metalness: 0.1 }));
      win.position.set(0, 0.01, -0.03); g2.add(win);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 10), steelMat);
      btn.position.set(0, 0.118, 0); g2.add(btn);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), steelMat);
      nozzle.position.set(0, -0.125, 0.02); g2.add(nozzle);
      group.add(g2);
    }

    /* ---- ٢ مجفف إيدين على الحيطة المقابلة (الشرقية) ---- */
    for (const dz of [-0.9, -1.9]){
      const g3 = new THREE.Group();
      g3.position.set(WALL_E - 0.11, 1.15, dz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.30, 0.28), steelMat);
      g3.add(body);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.24), new THREE.MeshStandardMaterial({ color: 0xb4babd, roughness: 0.4, metalness: 0.15 }));
      face.position.set(-0.105, 0, 0); g3.add(face);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.16), new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.8 }));
      slot.position.set(-0.10, -0.13, 0); g3.add(slot);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, 0.014), new THREE.MeshStandardMaterial({ color: 0x7fe0a0, emissive: 0x2f7a48, emissiveIntensity: 1 }));
      led.position.set(-0.112, 0.06, 0.09); g3.add(led);
      group.add(g3);
    }

    /* ---- باب الأوضة: باب أبيض بالكود (لوح + مقبض معدني + مفصلة) ---- */
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xcfd4d3, roughness: 0.5 });
    const jambMat  = new THREE.MeshStandardMaterial({ color: 0xdadfde, roughness: 0.55 });
    const ZW = -D / 2;
    for (const jx of [-0.45, 0.45]){
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, T + 0.02), jambMat);
      j.position.set(jx, 1.06, ZW); group.add(j);
    }
    const jh = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, T + 0.02), jambMat);
    jh.position.set(0, 2.09, ZW); group.add(jh);

    const doorHinge = new THREE.Group();
    doorHinge.position.set(0.42, 0, ZW + 0.045);
    group.add(doorHinge);
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.04, 0.045), whiteMat);
    leafPanel.position.set(-0.42, 1.02, 0); leafPanel.receiveShadow = true; doorHinge.add(leafPanel);
    for (const iy of [0.55, 1.45]){
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.012, 0.008), new THREE.MeshStandardMaterial({ color: 0xb9bfbe, roughness: 0.6 }));
      groove.position.set(-0.42, iy, 0.026); doorHinge.add(groove);
    }
    for (const hy of [0.25, 1.80]){
      const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.10, 8), steelMat);
      hg.position.set(0.0, hy, 0); doorHinge.add(hg);
    }
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), steelMat);
    rose.rotation.x = Math.PI / 2; rose.position.set(-0.72, 1.02, 0.032); doorHinge.add(rose);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.025), steelMat);
    lever.position.set(-0.66, 1.02, 0.058); doorHinge.add(lever);
    const lever2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.05), steelMat);
    lever2.position.set(-0.72, 1.02, 0.05); doorHinge.add(lever2);

    const roomDoor = { label: 'باب الحمام', locked: false, opened: false, pos: { x: 0, y: 1.0, z: ZW }, x: 0, z: ZW };
    swingDoors.push({ leaf: doorHinge, door: roomDoor, coll: { x1: 0, x2: 0, z1: 0, z2: 0 }, ang: 0, open: Math.PI / 2,
                      cx1: -0.44, cx2: 0.44, cz1: ZW - 0.03, cz2: ZW + 0.06 });

    /* ---- طرقة قصيرة ورا الباب عشان ما يبانش فراغ أسود ---- */
    wall(-0.90, -3.35, 0.15, 1.75, H, 0);
    wall( 0.90, -3.35, 0.15, 1.75, H, 0);
    wall( 0.00, -4.20, 1.95, 0.15, H, 0);
    const cft = floorTex.clone(); cft.needsUpdate = true;
    cft.wrapS = cft.wrapT = THREE.RepeatWrapping; cft.repeat.set(1.8 / 0.4, 1.8 / 0.4); cft.colorSpace = THREE.SRGBColorSpace;
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ map: cft, roughness: 0.45 }));
    cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0.001, -3.35); cf.receiveShadow = true; group.add(cf);
    const cc = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0xdfe3e5, roughness: 0.95 }));
    cc.rotation.x = Math.PI / 2; cc.position.set(0, H, -3.35); group.add(cc);
    corrLight = new THREE.PointLight(0xb9cfe0, 0.55, 6, 2); corrLight.position.set(0, 2.35, -3.3); scene.add(corrLight);
  } catch(e){ console.warn('bath fixtures failed', e && e.message); }

  // إضاءة باردة (نيون حمام)
  const amb = new THREE.AmbientLight(0x93a6b4, 0.30); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xb9c9d6, 0x2b2f33, 0.20); scene.add(hemi);
  for (const lz of [-1.6, 0, 1.6]){
    const pl = new THREE.PointLight(0xd6e6f2, 0.85, 9, 2);
    pl.position.set(0, H - 0.22, lz);
    scene.add(pl); lights.push(pl);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.14), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x9dc3dd, emissiveIntensity: 1, roughness: 0.4 }));
    tube.position.set(0, H - 0.05, lz); group.add(tube);
  }
  const fill = new THREE.PointLight(0xbcd2e2, 0.55, 8, 2); fill.position.set(0, 1.8, 1.9); scene.add(fill);

  return {
    def: { id: roomDef.id, room: 'bath', cleanScene: true, fog: { color: 0x0e1113, density: 0 }, spawn: { x: 0, z: -D/2 + 1.85, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], doors: [], exits: [], lights,
    interactables: swingDoors.map(s => ({ kind: 'door', enabled: true, label: s.door.label, door: s.door,
                                          pos: s.door.pos, radius: s.door.label === 'باب الحمام' ? 2.6 : 2.4 })),
    bedTops: [], showroomItems: [], room: 'bath', roomDef, shadowLight: null, group, time: 0,
    update(dt, player){
      this.time += dt;
      const px = player ? player.pos.x : 0, pz = player ? player.pos.z : 0;
      for (const s of swingDoors){
        if (!s.door.opened && Math.hypot(s.door.pos.x - px, s.door.pos.z - pz) < 1.5) s.door.opened = true;
        const target = s.door.opened ? s.open : 0;
        const step = dt * 5.2;
        s.ang += Math.max(-step, Math.min(step, target - s.ang));
        s.leaf.rotation.y = s.ang;
        if (Math.abs(s.ang) < 0.35){
          s.coll.x1 = s.cx1; s.coll.x2 = s.cx2; s.coll.z1 = s.cz1; s.coll.z2 = s.cz2;
        } else { s.coll.x1 = 9999; s.coll.x2 = 9999; s.coll.z1 = 9999; s.coll.z2 = 9999; }
      }
    },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi); scene.remove(fill);
      if (corrLight) scene.remove(corrLight);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}



/* ---------- أوضة استشارة نفسية: أوضة صغيرة، حيطان أبيض مطفي، كرسيين و ترابيزة، مراية سحرية ---------- */
async function buildConsult({ scene, quality, roomDef, renderer }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x0c0e10);
  const colliders = [], lights = [];
  const W = 3.2, D = 3.6, H = 2.8, T = 0.16;
  const X = W / 2, Z = D / 2;

  const matWall  = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.95, metalness: 0 });
  const matFloor = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++){
      g.fillStyle = i % 2 ? '#d5d2ca' : '#dcd9d2';
      g.fillRect(0, i * 128, 512, 126);
      g.strokeStyle = 'rgba(120,118,112,.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
    }
    for (let k = 0; k < 40; k++){
      g.fillStyle = `rgba(150,148,142,${(0.02 + Math.random() * 0.04).toFixed(2)})`;
      g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 70, 10 + Math.random() * 40, Math.random() * 3, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(W / 2.4, D / 2.4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.02 });
  })();

  const box = (w, h, d, mat, x, y, z, solid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };

  /* أرضية و سقف */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), matFloor);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.95 }));
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* الحيطة الجنوبية فيها الباب، الشرقية فيها المراية السحرية */
  const DOOR = 0.9, dh = DOOR / 2, DOOR_H = 2.1;
  box((W - DOOR) / 2, H, T, matWall, -(DOOR/2 + (W - DOOR)/4), H/2, Z);
  box((W - DOOR) / 2, H, T, matWall,  (DOOR/2 + (W - DOOR)/4), H/2, Z);
  box(DOOR, H - DOOR_H, T, matWall, 0, DOOR_H + (H - DOOR_H)/2, Z);
  box(W + T, H, T, matWall, 0, H/2, -Z);                 // شمال
  box(T, H, D, matWall, -X, H/2, 0);                     // غرب

  /* الحيطة الشرقية: فتحة المراية السحرية (عتبة ١٫٠ م، ١٫٢ عرض × ١٫٠ ارتفاع) */
  const WW = 1.2, WH = 1.0, SILL = 1.0;
  const zL = -(WW/2), zR = (WW/2);
  const segN = (D/2 - WW/2);                              // عمق الجانبين
  box(T, H, segN, matWall, X, H/2, -(WW/2 + segN/2));
  box(T, H, segN, matWall, X, H/2,  (WW/2 + segN/2));
  box(T, SILL, WW, matWall, X, SILL/2, 0);                // تحت العتبة
  box(T, H - (SILL + WH), WW, matWall, X, SILL + WH + (H - SILL - WH)/2, 0);  // فوق

  /* المراية السحرية: زجاج غامق لامع + صندوق أسود وراها (مفيش أي حاجة تبان) */
  const glassTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0e1519'; g.fillRect(0, 0, 128, 128);
    const grd = g.createLinearGradient(0, 128, 128, 0);
    grd.addColorStop(0, 'rgba(126,156,170,.85)'); grd.addColorStop(0.35, 'rgba(40,58,68,.55)');
    grd.addColorStop(0.62, 'rgba(16,24,29,.55)'); grd.addColorStop(1, 'rgba(150,180,194,.8)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const gl2 = g.createLinearGradient(0, 0, 128, 128);
    gl2.addColorStop(0, 'rgba(255,255,255,0)'); gl2.addColorStop(0.45, 'rgba(220,236,244,.5)'); gl2.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.fillStyle = gl2; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH),
    new THREE.MeshStandardMaterial({ map: glassTex, color: 0xdfe8ec, roughness: 0.12, metalness: 0.25, emissive: 0x121a1f }));
  glass.rotation.y = -Math.PI / 2; glass.position.set(X - T/2 - 0.002, SILL + WH/2, 0); group.add(glass);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.02, WH, WW), new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 1 }));
  back.position.set(X + T/2 + 0.01, SILL + WH/2, 0); group.add(back);
  // إطار المراية
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x9aa1a4, roughness: 0.4, metalness: 0.25 });
  box(0.06, 0.05, WW + 0.10, frameMat, X - T/2 - 0.01, SILL - 0.025, 0, false);
  box(0.06, 0.05, WW + 0.10, frameMat, X - T/2 - 0.01, SILL + WH + 0.025, 0, false);
  box(0.06, WH + 0.10, 0.05, frameMat, X - T/2 - 0.01, SILL + WH/2, -(WW/2 + 0.025), false);
  box(0.06, WH + 0.10, 0.05, frameMat, X - T/2 - 0.01, SILL + WH/2,  (WW/2 + 0.025), false);

  /* باب أوضة أبيض بسيط */
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xdfe2e0, roughness: 0.6 });
  const jambMat  = new THREE.MeshStandardMaterial({ color: 0xe8eae8, roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc6cbce, roughness: 0.42, metalness: 0.18 });
  box(0.06, DOOR_H + 0.02, T + 0.02, jambMat, -dh - 0.03, (DOOR_H + 0.02)/2, Z, false);
  box(0.06, DOOR_H + 0.02, T + 0.02, jambMat,  dh + 0.03, (DOOR_H + 0.02)/2, Z, false);
  box(DOOR + 0.12, 0.06, T + 0.02, jambMat, 0, DOOR_H + 0.05, Z, false);
  const leaf = box(DOOR - 0.04, DOOR_H - 0.02, 0.045, whiteMat, 0, (DOOR_H - 0.02)/2, Z - 0.02, false);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), steelMat);
  knob.rotation.x = Math.PI / 2; knob.position.set(-0.34, 1.02, Z - 0.06); group.add(knob);
  colliders.push({ x1: -dh, z1: Z - 0.06, x2: dh, z2: Z + 0.06 });

  /* قاعدة بيضا على الحيطة */
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e0, roughness: 0.8 });
  box(W, 0.10, 0.02, skirtMat, 0, 0.05, -Z + 0.02, false);
  box(0.02, 0.10, D, skirtMat, -X + 0.02, 0.05, 0, false);
  box(0.02, 0.10, D, skirtMat,  X - 0.02, 0.05, 0, false);

  /* ساعة حيطة */
  const clockMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.7 });
  const rimMat   = new THREE.MeshStandardMaterial({ color: 0x3b4145, roughness: 0.5 });
  const clock = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 28), rimMat);
  rim.rotation.x = Math.PI / 2; clock.add(rim);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.04, 28), clockMat);
  face.rotation.x = Math.PI / 2; face.position.z = 0.020; clock.add(face);
  for (let i = 0; i < 12; i++){
    const a = (i / 12) * Math.PI * 2;
    const long = i % 3 === 0;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(long ? 0.012 : 0.006, long ? 0.024 : 0.014, 0.004), rimMat);
    tick.position.set(Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.044);
    tick.rotation.z = -a; clock.add(tick);
  }
  for (const [len, ang, wid] of [[0.088, 0.9, 0.012], [0.118, -0.7, 0.010]]){
    const hand = new THREE.Mesh(new THREE.BoxGeometry(wid, len, 0.006), rimMat);
    const pivot = new THREE.Group(); pivot.position.set(0, 0, 0.046);
    hand.position.y = len / 2 - 0.01; pivot.add(hand); pivot.rotation.z = ang;
    clock.add(pivot);
  }
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.012, 8), rimMat);
  dot.rotation.x = Math.PI / 2; dot.position.z = 0.050; clock.add(dot);
  clock.position.set(0.78, 2.06, -Z + T / 2 + 0.03);
  group.add(clock);

  /* كرسيين و ترابيزة صغيرة بينهم */
  try {
    const ld = new GLTFLoader();
    ld.setMeshoptDecoder(MeshoptDecoder);
    if (renderer) ld.setKTX2Loader(new KTX2Loader().setTranscoderPath('js/vendor/libs/basis/').detectSupport(renderer));
    const loadChair = async () => {
      const gl = await ld.loadAsync('assets/models/armchair_tevy_lod1.glb');
      const root = recolorArmchair(gl.scene, 0xe9e4d8, 0x4a3a2c);
      root.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
      return root;
    };
    const cA = await loadChair();
    cA.position.set(0, 0, -1.00); group.add(cA);
    colliders.push({ x1: -0.42, z1: -1.45, x2: 0.42, z2: -0.58 });
    const cB = await loadChair();
    cB.position.set(0, 0, 1.00); cB.rotation.y = Math.PI; group.add(cB);
    colliders.push({ x1: -0.42, z1: 0.58, x2: 0.42, z2: 1.45 });

    const tb = await ld.loadAsync('assets/models/coffee_table_tevy_lod1.glb');
    const table = tb.scene;
    table.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
    table.position.set(0, 0, 0); group.add(table);
    colliders.push({ x1: -0.56, z1: -0.31, x2: 0.56, z2: 0.31 });

    /* حاجات الترابيزة: منديل + نوتة + أقلام + كوباية مية (سطح الترابيزة ٠٫٤٢ م) */
    const TOP = 0.42;
    const tissueMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.85 });
    box(0.24, 0.085, 0.12, tissueMat, -0.30, TOP + 0.043, -0.14, false);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, 0.035), new THREE.MeshStandardMaterial({ color: 0xd2d2ce, roughness: 0.9 }));
    slot.position.set(-0.30, TOP + 0.087, -0.14); group.add(slot);
    const tissue = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.02), tissueMat);
    tissue.position.set(-0.30, TOP + 0.115, -0.14); tissue.rotation.z = 0.12; group.add(tissue);

    const coverMat = new THREE.MeshStandardMaterial({ color: 0x2f3a44, roughness: 0.7 });
    box(0.21, 0.016, 0.148, coverMat, -0.02, TOP + 0.008, 0.13, false);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.196, 0.012, 0.136), new THREE.MeshStandardMaterial({ color: 0xf3f1e8, roughness: 0.95 }));
    pages.position.set(-0.02, TOP + 0.020, 0.13); group.add(pages);

    for (const [px2, pz2, col] of [[0.20, 0.17, 0x1f3a6b], [0.245, 0.10, 0x202020]]){
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
      pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.2;
      pen.position.set(px2, TOP + 0.024, pz2); group.add(pen);
    }

    const glassMat = new THREE.MeshStandardMaterial({ color: 0xdfeef2, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.12, 16, 1, true), glassMat);
    cup.position.set(0.36, TOP + 0.06, -0.15); group.add(cup);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.004, 16), glassMat);
    bottom.position.set(0.36, TOP + 0.002, -0.15); group.add(bottom);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.028, 0.075, 16), new THREE.MeshStandardMaterial({ color: 0xbcd8e0, roughness: 0.1, transparent: true, opacity: 0.75 }));
    water.position.set(0.36, TOP + 0.040, -0.15); group.add(water);
  } catch(e){ console.warn('consult furniture failed', e && e.message); }

  /* إضاءة سقف ناعمة */
  const amb = new THREE.AmbientLight(0xdfe6ea, 0.55); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9a9a96, 0.35); scene.add(hemi);
  for (const lz of [-0.9, 0.9]){
    const pl = new THREE.PointLight(0xfff4e6, 0.75, 7, 2);
    pl.position.set(0, H - 0.18, lz); scene.add(pl); lights.push(pl);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.62), new THREE.MeshStandardMaterial({ color: 0xfbf7f0, emissive: 0xffe9cc, emissiveIntensity: 0.9, roughness: 0.5 }));
    panel.position.set(0, H - 0.03, lz); group.add(panel);
  }

  return {
    def: { id: roomDef.id, room: 'consult', cleanScene: true, fog: { color: 0x0c0e10, density: 0 }, spawn: { x: 1.02, z: Z - 0.38, yaw: 0, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'consult', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ---------- عنبر ٧: أوضة مستشفى مهجورة — حشوات واقية على الحيطة و الأرضية ---------- */
async function buildWard7({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x08090a);
  const colliders = [], lights = [];
  const W = 4.4, D = 5.4, H = 2.9, T = 0.18;
  const X = W / 2, Z = D / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* نسيج الحيطة: أبيض مصفر متوسخ */
  const wallTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#ded9c6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 220; i++){
      const r = 120 + Math.random() * 40, gg = 110 + Math.random() * 36, b = 82 + Math.random() * 30;
      g.fillStyle = `rgba(${r|0},${gg|0},${b|0},${(0.03 + Math.random() * 0.08).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,512), rnd(0,512), rnd(18,140), rnd(12,80), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    for (let i = 0; i < 24; i++){
      const x = rnd(0,512), w = rnd(2,9), h = rnd(50,220);
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(92,80,58,.17)'); grd.addColorStop(1, 'rgba(92,80,58,0)');
      g.fillStyle = grd; g.save(); g.translate(x, rnd(0,180)); g.fillRect(0, 0, w, h); g.restore();
    }
    const grd2 = g.createLinearGradient(0, 512, 0, 300);
    grd2.addColorStop(0, 'rgba(64,56,40,.36)'); grd2.addColorStop(1, 'rgba(64,56,40,0)');
    g.fillStyle = grd2; g.fillRect(0, 300, 512, 212);
    for (let i = 0; i < 800; i++){
      g.fillStyle = `rgba(58,52,38,${(0.02 + Math.random() * 0.06).toFixed(3)})`;
      g.fillRect(rnd(0,512), rnd(0,512), rnd(1,3), rnd(1,3));
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();

  /* نسيج الحشوة: قماش بيج قديم (border = خط الحياكة على الحدود) */
  const makePadTex = (border) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#e6e2d6'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3){
      g.fillStyle = `rgba(${186 + Math.random()*30|0},${180 + Math.random()*26|0},${158 + Math.random()*22|0},.35)`;
      g.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3){
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, 0, 1, 256);
    }
    for (let i = 0; i < 130; i++){
      g.fillStyle = `rgba(${118+Math.random()*36|0},${110+Math.random()*30|0},${88+Math.random()*24|0},${(0.02+Math.random()*0.07).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,256), rnd(0,256), rnd(6,44), rnd(4,30), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    for (let i = 0; i < 500; i++){
      g.fillStyle = `rgba(52,46,34,${(0.03+Math.random()*0.08).toFixed(3)})`;
      g.fillRect(rnd(0,256), rnd(0,256), rnd(1,2), rnd(1,2));
    }
    if (border){
      g.strokeStyle = 'rgba(104,96,78,.30)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, 251, 251);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.strokeRect(8, 8, 240, 240);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const padTex = makePadTex(true);
  const padTexPlain = makePadTex(false);

  /* نسيج أرضية فينيل متوسخة */
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#8b8779'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 320; i++){
      g.fillStyle = `rgba(${110+Math.random()*40|0},${104+Math.random()*36|0},${86+Math.random()*30|0},${(0.05+Math.random()*0.12).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,512), rnd(0,512), rnd(10,90), rnd(8,60), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    for (let i = 0; i < 40; i++){
      g.strokeStyle = `rgba(58,54,44,${(0.05+Math.random()*0.1).toFixed(3)})`; g.lineWidth = rnd(1,3);
      g.beginPath(); const sx = rnd(0,512), sy = rnd(0,512);
      g.moveTo(sx, sy); g.lineTo(sx + rnd(-90,90), sy + rnd(-90,90)); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W/2.2, D/2.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();

  /* نسيج تراب */
  const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++){
      g.fillStyle = `rgba(${196+Math.random()*40|0},${190+Math.random()*36|0},${172+Math.random()*30|0},${(0.05+Math.random()*0.30).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,256), rnd(0,256), rnd(3,26), rnd(2,16), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const box = (w, h, d, mat, x, y, z, solid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };

  /* أرضية و سقف */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.02 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ceilTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c9c7bd'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++){
      g.fillStyle = `rgba(${150+Math.random()*30|0},${140+Math.random()*26|0},${116+Math.random()*22|0},${(0.04+Math.random()*0.12).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,512), rnd(0,512), rnd(14,110), rnd(10,70), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.97, side: THREE.DoubleSide, emissive: 0x1b1c1a, emissiveIntensity: 1 }));
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* الحيطة: الداخل بالظبط على حدود الأوضة */
  const wallMatN = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.97, metalness: 0 });
  const wallMatE = new THREE.MeshStandardMaterial({ map: wallTex.clone(), roughness: 0.97, metalness: 0 });
  wallMatE.map.repeat.set(1.4, 1.1); wallMatE.map.needsUpdate = true;
  wallMatN.map.repeat.set(1.2, 1.1); wallMatN.map.needsUpdate = true;
  box(W + T*2, H, T, wallMatN, 0, H/2, -Z - T/2, false);            // شمال
  box(T, H, D, wallMatE, -X - T/2, H/2, 0, false);                  // غرب
  box(T, H, D, wallMatE,  X + T/2, H/2, 0, false);                  // شرق
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* الحيطة الجنوبية بفتحة الباب */
  const DOOR = 1.0, DOOR_H = 2.10;
  const sw = (W - DOOR) / 2;
  box(sw, H, T, wallMatN, -(DOOR/2 + sw/2), H/2, Z + T/2, false);
  box(sw, H, T, wallMatN,  (DOOR/2 + sw/2), H/2, Z + T/2, false);
  box(DOOR, H - DOOR_H, T, wallMatN, 0, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
  colliders.push({ x1: -X, z1: Z, x2: X, z2: Z + 0.4 });

  /* حواف الباب */
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: 0.85, metalness: 0.1 });
  box(0.06, DOOR_H, 0.14, frameMat, -DOOR/2 - 0.03, DOOR_H/2, Z - 0.02, false);
  box(0.06, DOOR_H, 0.14, frameMat,  DOOR/2 + 0.03, DOOR_H/2, Z - 0.02, false);
  box(DOOR + 0.12, 0.07, 0.14, frameMat, 0, DOOR_H + 0.035, Z - 0.02, false);

  /* الباب: تقيل قديم */
  const doorTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#6e736a'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 150; i++){
      g.fillStyle = `rgba(${80+Math.random()*40|0},${86+Math.random()*36|0},${78+Math.random()*30|0},${(0.08+Math.random()*0.2).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,256), rnd(0,512), rnd(4,40), rnd(4,30), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    for (let i = 0; i < 24; i++){
      g.strokeStyle = `rgba(40,44,40,${(0.10+Math.random()*0.2).toFixed(3)})`; g.lineWidth = rnd(1,2);
      g.beginPath(); const sx = rnd(0,256), sy = rnd(0,512); g.moveTo(sx, sy); g.lineTo(sx + rnd(-40,40), sy + rnd(-70,70)); g.stroke();
    }
    const grd = g.createLinearGradient(0, 512, 0, 380);
    grd.addColorStop(0, 'rgba(40,38,30,.4)'); grd.addColorStop(1, 'rgba(40,38,30,0)');
    g.fillStyle = grd; g.fillRect(0, 380, 256, 132);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.8, metalness: 0.08 });
  const leaf = box(DOOR - 0.03, DOOR_H - 0.02, 0.07, doorMat, 0, DOOR_H/2, Z - 0.06, false);
  leaf.receiveShadow = true;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8b908c, roughness: 0.58, metalness: 0.55 });
  box(0.80, 0.30, 0.014, steelMat, 0, 1.08, Z - 0.105, false);      // بلاك دفع
  box(0.86, 0.22, 0.014, steelMat, 0, 0.20, Z - 0.105, false);      // بلاك رجل
  for (const hy of [0.45, 1.25, 1.95]) box(0.05, 0.13, 0.05, steelMat, -DOOR/2 + 0.02, hy, Z - 0.045, false);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), steelMat);
  handle.rotation.z = Math.PI / 2; handle.position.set(DOOR/2 - 0.14, 1.02, Z - 0.12); group.add(handle);

  /* لوحة الاسم: عنبر 7 / WARD 7 */
  const plateTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288;
    const g = c.getContext('2d');
    g.fillStyle = '#9a9d97'; g.fillRect(0, 0, 512, 288);
    for (let x = 0; x < 512; x += 2){
      g.fillStyle = `rgba(${150+Math.random()*60|0},${152+Math.random()*60|0},${148+Math.random()*56|0},.35)`;
      g.fillRect(x, 0, 1, 288);
    }
    for (let i = 0; i < 60; i++){
      g.fillStyle = `rgba(70,72,68,${(0.04+Math.random()*0.12).toFixed(3)})`;
      g.beginPath(); g.ellipse(rnd(0,512), rnd(0,288), rnd(6,40), rnd(4,24), rnd(0,3), 0, Math.PI*2); g.fill();
    }
    g.strokeStyle = 'rgba(46,48,46,.85)'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 268);
    g.strokeStyle = 'rgba(228,230,226,.5)'; g.lineWidth = 3; g.strokeRect(20, 20, 472, 248);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.direction = 'rtl';
    g.fillStyle = '#23262a';
    g.font = 'bold 96px "Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.fillText('عنبر 7', 256, 104);
    g.direction = 'ltr';
    g.font = 'bold 62px "Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.fillStyle = '#2b2e31';
    g.fillText('WARD 7', 256, 205);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();
  const plateBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.19, 0.012), steelMat);
  plateBack.position.set(0.74, 1.45, Z - 0.012); group.add(plateBack);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.17), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5, metalness: 0.35 }));
  plate.position.set(0.74, 1.45, Z - 0.019); plate.rotation.y = Math.PI; group.add(plate);

  /* حشوات الحيطة: كل حشوة جسم لوحده */
  const padGeos = [];
  const padMats = [0xe9e4d4, 0xdcdad0, 0xf0ebdf, 0xd0cfc7].map(col => {
    const m = new THREE.MeshStandardMaterial({ map: padTex.clone(), color: col, roughness: 0.94, metalness: 0 });
    m.map.needsUpdate = true; return m;
  });
  const tornMat = new THREE.MeshStandardMaterial({ color: 0x8b8271, roughness: 0.98 });
  const matMats = [0xe2ddcd, 0xd6d3c7, 0xeae5d8, 0xcac8bf].map(col => {
    const m = new THREE.MeshStandardMaterial({ map: padTexPlain.clone(), color: col, roughness: 0.96, metalness: 0 });
    m.map.needsUpdate = true; return m;
  });
  const padGeo = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d, 2, 2, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++){
      const zz = p.getZ(i);
      if (zz > 0){
        const fx = 1 - Math.abs(p.getX(i)) / (w/2), fy = 1 - Math.abs(p.getY(i)) / (h/2);
        p.setZ(i, zz + 0.014 * Math.max(0, fx) * Math.max(0, fy));
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const ROWS = [0.46, 1.11, 1.76, 2.41];
  const panelInfo = [];
  const addPanel = (w, h, cx, cy, cz, rotY, damaged) => {
    const geo = padGeo(w, h, 0.10);
    const m = new THREE.Mesh(geo, padMats[(Math.random() * padMats.length) | 0]);
    m.position.set(cx, cy + rnd(-0.012, 0.012), cz);
    m.rotation.set(rnd(-0.012, 0.012), rotY, rnd(-0.02, 0.02));
    m.receiveShadow = true; group.add(m);
    padGeos.push(geo);
    panelInfo.push({ m, w, h, cx, cy, cz, rotY });
    if (damaged){
      const tear = new THREE.Mesh(new THREE.BoxGeometry(rnd(0.12, 0.22), rnd(0.08, 0.16), 0.012), tornMat);
      tear.position.set(cx + Math.sin(rotY) * 0.055, cy - 0.06, cz + Math.cos(rotY) * 0.055);
      tear.rotation.y = rotY; group.add(tear);
    }
    return m;
  };
  const colN = [-1.65, -0.55, 0.55, 1.65], colS = [-1.08, 0, 1.08, 2.16, -2.16];
  for (const cy of ROWS){
    for (const cx of colN) if (Math.random() > 0.06) addPanel(1.02, 0.60, cx, cy, -Z + 0.055, 0, Math.random() < 0.12);
    for (const cz of colS) if (Math.random() > 0.07){
      addPanel(1.02, 0.60, -X + 0.055, cy, cz, Math.PI/2, Math.random() < 0.12);
      addPanel(1.02, 0.60,  X - 0.055, cy, cz, -Math.PI/2, Math.random() < 0.12);
    }
    for (const cx of [-1.52, 1.52]) addPanel(1.14, 0.60, cx, cy, Z - 0.055, Math.PI, Math.random() < 0.14);
    if (cy > 2.2) addPanel(0.90, 0.50, 0, cy + 0.06, Z - 0.055, Math.PI, false);
  }


  /* ---- طلاسم مرسومة بدم متجلط على حشوة الحيطة الشمالية (على سطح الحشوة نفسها) ---- */
  const bloodTex = (() => {
    const CW = 1024, CH = 556;
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const g = c.getContext('2d');
    g.clearRect(0, 0, CW, CH);
    const r2 = (() => { let s2 = 99173; return () => (s2 = (s2 * 16807) % 2147483647) / 2147483647; })();
    const inkCol = (a) => 'rgba(' + (80 + (r2()*24|0)) + ',' + (20 + (r2()*10|0)) + ',' + (13 + (r2()*8|0)) + ',' + Math.min(1, a * 1.12).toFixed(2) + ')';
    /* خط مرسوم بالإيد: ٣ مرات بترجمة و سمك متغيّر — يبان مرسوم مش مطبوع */
    const pass = (trace, w, aMin, aMax) => {
      for (let k = 0; k < 3; k++){
        g.save();
        g.translate((r2() - 0.5) * 4.0, (r2() - 0.5) * 4.0);
        g.lineWidth = w * 1.28 * (0.72 + r2() * 0.6);
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = inkCol(aMin + r2() * (aMax - aMin));
        trace(); g.stroke();
        g.restore();
      }
    };
    /* دايرة مبعوجة شوية زي ما اليد بترسم */
    const ring = (cx2, cy2, rr, wob) => {
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.12; a += 0.10){
        const rw = rr + Math.sin(a * 3.1 + rr) * wob + (r2() - 0.5) * wob * 0.7;
        const px = cx2 + Math.cos(a) * rw, py = cy2 + Math.sin(a) * rw * 0.98;
        if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
    };
    const poly = (pts) => {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    };
    const CX2 = 470, CY2 = 244, R1 = 262, R2 = 212;

    /* ١) أثر الدم اللي اتشرّب في القماش حوالين الرسم */
    for (let i = 0; i < 30; i++){
      const a = r2() * Math.PI * 2, d = 40 + r2() * 200;
      g.fillStyle = 'rgba(96,50,36,.09)';
      g.beginPath(); g.ellipse(CX2 + Math.cos(a)*d, CY2 + Math.sin(a)*d*0.8, 34 + r2()*70, 26 + r2()*50, r2()*3, 0, Math.PI*2); g.fill();
    }
    /* ٢) بركة دم متجلط صغيرة تحت الرسم (مصدر «الحبر») */
    for (let i = 0; i < 14; i++){
      const a = r2() * Math.PI * 2, d = r2() * 30;
      g.fillStyle = inkCol(0.90);
      g.beginPath(); g.ellipse(CX2 + Math.cos(a)*d, CY2 + 176 + Math.sin(a)*d*0.7, 24 + r2()*30, 16 + r2()*20, r2()*3, 0, Math.PI*2); g.fill();
    }

    /* ٣) الدواير */
    pass(() => ring(CX2, CY2, R1, 5), 13, 0.55, 0.85);
    pass(() => ring(CX2, CY2, R2, 4), 9, 0.45, 0.75);
    /* دايرة تالتة مفتوحة (قوس) */
    pass(() => { g.beginPath(); g.arc(CX2, CY2, R1 + 34, 0.5, 2.6); }, 8, 0.35, 0.6);

    /* ٤) نجمة خماسية جوه الدايرة */
    const star = [];
    for (let i = 0; i < 5; i++){
      const a = -Math.PI/2 + i * (Math.PI * 4 / 5);
      star.push([CX2 + Math.cos(a) * (R2 - 8), CY2 + Math.sin(a) * (R2 - 8)]);
    }
    for (let i = 0; i < 5; i++){
      const p1 = star[i], p2 = star[(i + 2) % 5];
      pass(() => poly([p1, p2]), 11, 0.5, 0.8);
    }
    /* نقط دم على رؤوس النجمة */
    for (const pt of star){
      g.fillStyle = inkCol(0.92);
      g.beginPath(); g.ellipse(pt[0], pt[1], 11 + r2()*5, 10 + r2()*5, 0, 0, Math.PI*2); g.fill();
    }

    /* ٥) علامات/حروف مرسومة حوالين الدايرة */
    /* شيفرونات فوق و تحت */
    pass(() => poly([[CX2 - 26, CY2 - R1 - 46], [CX2, CY2 - R1 - 18], [CX2 + 26, CY2 - R1 - 46]]), 10, 0.45, 0.75);
    pass(() => poly([[CX2 - 26, CY2 + R1 + 50], [CX2, CY2 + R1 + 22], [CX2 + 26, CY2 + R1 + 50]]), 10, 0.45, 0.75);
    /* رونّة على الشمال: خط و عليه ٣ شُرط */
    pass(() => poly([[CX2 - R1 - 46, CY2 - 52], [CX2 - R1 - 46, CY2 + 52]]), 9, 0.45, 0.75);
    for (const yy of [-32, 0, 32]) pass(() => poly([[CX2 - R1 - 66, CY2 + yy], [CX2 - R1 - 26, CY2 + yy]]), 8, 0.4, 0.7);
    /* مثلث على اليمين */
    pass(() => poly([[CX2 + R1 + 74, CY2 - 40], [CX2 + R1 + 34, CY2 + 34], [CX2 + R1 + 114, CY2 + 34], [CX2 + R1 + 74, CY2 - 40]]), 9, 0.45, 0.75);
    /* علامة X صغيرة جوه المثلث */
    pass(() => poly([[CX2 + R1 + 58, CY2 - 6], [CX2 + R1 + 90, CY2 + 24]]), 7, 0.4, 0.65);
    pass(() => poly([[CX2 + R1 + 90, CY2 - 6], [CX2 + R1 + 58, CY2 + 24]]), 7, 0.4, 0.65);
    /* شُرط مايلة جوه الدايرة (زي علامات عدّ) */
    for (let i = 0; i < 7; i++){
      const a0 = -1.15 + i * 0.17;
      pass(() => poly([
        [CX2 + Math.cos(a0) * 120, CY2 + Math.sin(a0) * 120],
        [CX2 + Math.cos(a0) * 142, CY2 + Math.sin(a0) * 142]
      ]), 7, 0.35, 0.6);
    }
    /* ٦) رشّات متجلطة حوالين الرسم */
    for (let i = 0; i < 120; i++){
      const a = r2() * Math.PI * 2, d = 150 + r2() * 300;
      const px = CX2 + Math.cos(a) * d, py = CY2 + Math.sin(a) * d * 0.8;
      if (px < 8 || px > CW - 8 || py < 6 || py > CH - 6) continue;
      const rr = 1.3 + r2() * r2() * 6.5;
      g.fillStyle = inkCol(0.40 + r2() * 0.5);
      g.beginPath(); g.ellipse(px, py, rr, rr * (0.55 + r2()*0.7), r2()*3, 0, Math.PI*2); g.fill();
    }
    /* ٧) خط سايل نازل ناشف من تحت الدايرة */
    const drips = [[CX2 - 22, 168, 12], [CX2 + 30, 262, 10], [CX2 + 78, 128, 7], [CX2 - 96, 96, 6]];
    for (const dd of drips){
      const dx = dd[0], len = dd[1], w0 = dd[2];
      const y0 = CY2 + R1 - 6;
      const grd = g.createLinearGradient(0, y0, 0, y0 + len);
      grd.addColorStop(0, 'rgba(60,17,12,.85)');
      grd.addColorStop(0.72, 'rgba(50,14,10,.78)');
      grd.addColorStop(1, 'rgba(38,11,8,.5)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(dx - w0/2, y0);
      g.quadraticCurveTo(dx - w0*0.34, y0 + len*0.6, dx - w0*0.18, y0 + len);
      g.lineTo(dx + w0*0.18, y0 + len);
      g.quadraticCurveTo(dx + w0*0.34, y0 + len*0.6, dx + w0/2, y0);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(46,13,9,.72)';
      g.beginPath(); g.ellipse(dx, y0 + len + 2, w0*0.34, w0*0.42, 0, 0, Math.PI*2); g.fill();
    }
    /* ٨) حبيبات جافة */
    for (let i = 0; i < 700; i++){
      const px = r2()*CW, py = r2()*CH;
      g.fillStyle = 'rgba(' + (40 + (r2()*40|0)) + ',' + (12 + (r2()*16|0)) + ',' + (10 + (r2()*12|0)) + ',' + (0.05 + r2()*0.15).toFixed(2) + ')';
      g.fillRect(px, py, 1 + (r2()*1.6), 1 + (r2()*1.6));
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  {
    let target = null, best = 1e9;
    for (const pnl of panelInfo){
      if (Math.abs(pnl.rotY) > 0.01) continue;                 // الحيطة الشمالية بس
      const d = Math.hypot(pnl.cx + 0.55, pnl.cy - 1.76);
      if (d < best){ best = d; target = pnl; }
    }
    if (!target || best > 0.12){
      const mm = addPanel(1.02, 0.60, -0.55, 1.76, -Z + 0.055, 0, false);
      target = { m: mm, w: 1.02, h: 0.60 };
    }
    const bg = new THREE.PlaneGeometry(target.w * 0.98, target.h * 0.96, 2, 2);
    const bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++){
      const fx = 1 - Math.abs(bp.getX(i)) / (target.w/2), fy = 1 - Math.abs(bp.getY(i)) / (target.h/2);
      bp.setZ(i, 0.054 + 0.014 * Math.max(0, fx) * Math.max(0, fy));
    }
    bg.computeVertexNormals();
    const bmat = new THREE.MeshStandardMaterial({ map: bloodTex, transparent: true, opacity: 0.97, roughness: 0.94, metalness: 0, depthWrite: false, alphaTest: 0.02 });
    const bloodMesh = new THREE.Mesh(bg, bmat);
    target.m.add(bloodMesh);
  }

  /* الأرضية: مراتب و حشوات و مخدات — كل واحدة جسم مستقل */
  const matGeo = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d, 2, 1, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++){
      if (p.getY(i) > 0){
        const fx = 1 - Math.abs(p.getX(i)) / (w/2), fz = 1 - Math.abs(p.getZ(i)) / (d/2);
        p.setY(i, p.getY(i) + 0.018 * Math.max(0, fx) * Math.max(0, fz));
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const dustMat = new THREE.MeshStandardMaterial({ map: dustTex, transparent: true, opacity: 0.30, roughness: 1, depthWrite: false });
  const softBodies = [];
  const addMattress = (w, d, x, z, rotY, h = 0.17) => {
    const m = new THREE.Mesh(matGeo(w, h, d), matMats[(Math.random() * matMats.length) | 0]);
    m.position.set(x, h/2, z); m.rotation.y = rotY; m.receiveShadow = true; group.add(m);
    softBodies.push({ m, w, d, top: h });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, d * 0.96), dustMat);
    dm.rotation.x = -Math.PI/2; dm.rotation.z = rotY;
    dm.position.set(x, h + 0.008, z); group.add(dm);
    return m;
  };
  addMattress(1.95, 0.95, 0, -1.95, 0);
  addMattress(1.95, 0.95, -1.15, -0.65, 0.12);
  addMattress(1.95, 0.95, 1.20, 0.05, -0.08);
  addMattress(1.95, 0.95, 0.15, 1.30, 0.20);
  addMattress(1.60, 0.90, 1.25, 2.20, 1.35);

  const addCushion = (w, d, x, z, rotY, tilt) => {
    const h = 0.14;
    const m = new THREE.Mesh(matGeo(w, h, d), matMats[(Math.random() * matMats.length) | 0]);
    m.position.set(x, h/2 + rnd(0, 0.01), z);
    m.rotation.set(rnd(-tilt, tilt), rotY, rnd(-tilt, tilt));
    m.receiveShadow = true; group.add(m);
    softBodies.push({ m, w, d, top: h });
    return m;
  };
  for (let i = 0; i < 13; i++){
    const x = rnd(-X + 0.55, X - 0.55), z = rnd(-Z + 0.55, Z - 0.75);
    addCushion(rnd(0.48, 0.66), rnd(0.44, 0.62), x, z, rnd(0, Math.PI), 0.06);
  }
  const addPillow = (x, y, z, rotY, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(matGeo(0.52, 0.17, 0.36), matMats[(Math.random() * matMats.length) | 0]);
    m.position.set(x, y, z); m.rotation.set(rx, rotY, rz); m.receiveShadow = true; group.add(m);
    softBodies.push({ m, w: 0.52, d: 0.36, top: 0.17 });
    return m;
  };
  /* رصة مخدات في الركن الشمال شرقي */
  let py = 0.085;
  for (let i = 0; i < 5; i++){
    addPillow(1.72 + rnd(-0.05, 0.05), py, -2.25 + rnd(-0.05, 0.05), rnd(-0.25, 0.25), 0, rnd(-0.05, 0.05));
    py += 0.17;
  }
  /* رصة تانية صغيرة في الركن الجنوب غربي */
  py = 0.085;
  for (let i = 0; i < 3; i++){
    addPillow(-1.75 + rnd(-0.05, 0.05), py, 2.05 + rnd(-0.05, 0.05), rnd(-0.3, 0.3), 0, rnd(-0.06, 0.06));
    py += 0.17;
  }
  /* مخدات مرمية عشوائي */
  const lying = [[-0.65, -2.35, 0.6], [0.95, -1.15, 1.9], [-1.85, -0.15, 0.4], [0.35, 0.55, 2.6], [1.65, 1.45, 1.1], [-0.95, 1.75, 2.2]];
  for (const [lx, lz, r] of lying) addPillow(lx, 0.085, lz, r, 0, rnd(-0.08, 0.08));
  /* مخدات مسنودة على الحيطة */
  addPillow(-X + 0.20, 0.30, 0.55, Math.PI/2, 0, 0.9);
  addPillow(X - 0.20, 0.28, -1.55, -Math.PI/2, 0, -0.95);


  /* ---- دم متجلط قديم منشور في الأوضة (حيطان تانية + أرض + حشوات و مخدات) ---- */
  const mkBlood = (kind, seed) => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.clearRect(0, 0, S, S);
    const rr = (() => { let x2 = seed; return () => (x2 = (x2 * 16807) % 2147483647) / 2147483647; })();
    const ink = (a) => 'rgba(' + (64 + (rr()*16|0)) + ',' + (23 + (rr()*8|0)) + ',' + (16 + (rr()*6|0)) + ',' + Math.min(0.92, a * 0.94).toFixed(2) + ')';
    if (kind === 'splat' || kind === 'stain'){
      for (let i = 0; i < 26; i++){
        const a = rr()*Math.PI*2, d = rr()*70;
        g.fillStyle = 'rgba(96,50,36,.10)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 240 + Math.sin(a)*d*0.85, 26 + rr()*54, 20 + rr()*40, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 16; i++){
        const a = rr()*Math.PI*2, d = rr()*46;
        g.fillStyle = ink(0.90);
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 240 + Math.sin(a)*d*0.85, 34 + rr()*46, 26 + rr()*34, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 10; i++){
        const a = rr()*Math.PI*2, d = rr()*26;
        g.fillStyle = 'rgba(42,15,10,.88)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 240 + Math.sin(a)*d*0.8, 16 + rr()*22, 12 + rr()*16, rr()*3, 0, Math.PI*2); g.fill();
      }
    }
    if (kind === 'splat' || kind === 'spatter'){
      for (let i = 0; i < 110; i++){
        const a = rr()*Math.PI*2, d = 60 + rr()*180;
        const px = 256 + Math.cos(a)*d, py = 240 + Math.sin(a)*d*0.85;
        if (px < 6 || px > S-6 || py < 6 || py > S-6) continue;
        const s2 = 1.2 + rr()*rr()*5.5;
        g.fillStyle = ink(0.42 + rr()*0.5);
        g.beginPath(); g.ellipse(px, py, s2, s2*(0.55 + rr()*0.7), rr()*3, 0, Math.PI*2); g.fill();
      }
    }
    if (kind === 'splat'){
      for (const dd of [[-14, 128, 9], [24, 88, 7]]){
        const dx = 256 + dd[0], len = dd[1], w0 = dd[2], y0 = 274;
        const grd = g.createLinearGradient(0, y0, 0, y0 + len);
        grd.addColorStop(0, 'rgba(58,16,12,.82)');
        grd.addColorStop(1, 'rgba(40,11,8,.42)');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(dx - w0/2, y0);
        g.quadraticCurveTo(dx - w0*0.3, y0 + len*0.6, dx - w0*0.16, y0 + len);
        g.lineTo(dx + w0*0.16, y0 + len);
        g.quadraticCurveTo(dx + w0*0.3, y0 + len*0.6, dx + w0/2, y0);
        g.closePath(); g.fill();
      }
    }
    if (kind === 'smear'){
      for (let i = 0; i < 5; i++){
        const yy = 256 + (rr()-0.5)*110, hh = 20 + rr()*38;
        const grd = g.createLinearGradient(40, 0, S-40, 0);
        grd.addColorStop(0, 'rgba(66,18,13,.76)');
        grd.addColorStop(0.55, 'rgba(56,15,11,.5)');
        grd.addColorStop(1, 'rgba(48,13,9,0)');
        g.fillStyle = grd;
        g.beginPath(); g.ellipse(200 + rr()*80, yy, 150 + rr()*90, hh, rr()*0.12, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 30; i++){
        const y0 = 190 + rr()*150, x0 = 50 + rr()*150;
        g.strokeStyle = ink(0.22 + rr()*0.4); g.lineWidth = 1 + rr()*3.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 60 + rr()*190, y0 + (rr()-0.5)*16); g.stroke();
      }
    }
    if (kind === 'soak'){
      for (let i = 0; i < 90; i++){
        const a = rr()*Math.PI*2, d = Math.pow(rr(), 0.45) * 240;
        g.fillStyle = ink(0.62 + rr()*0.32);
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.95, 44 + rr()*90, 36 + rr()*74, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 50; i++){
        const a = rr()*Math.PI*2, d = 120 + rr()*150;
        g.fillStyle = 'rgba(40,13,9,.55)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.95, 18 + rr()*46, 14 + rr()*34, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 30; i++){
        const a = rr()*Math.PI*2, d = rr()*210;
        g.fillStyle = 'rgba(116,46,33,.22)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.95, 22 + rr()*60, 16 + rr()*40, rr()*3, 0, Math.PI*2); g.fill();
      }
    }
    if (kind === 'pool'){
      for (let i = 0; i < 70; i++){
        const a = rr()*Math.PI*2, d = Math.pow(rr(), 0.6) * 190;
        g.fillStyle = ink(0.85 + rr()*0.12);
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.86, 40 + rr()*70, 30 + rr()*55, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 44; i++){
        const a = rr()*Math.PI*2, d = 150 + rr()*72;
        g.fillStyle = 'rgba(38,13,9,.72)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.86, 14 + rr()*34, 10 + rr()*26, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 26; i++){
        const a = rr()*Math.PI*2, d = rr()*160;
        g.fillStyle = i % 3 === 0 ? 'rgba(112,44,32,.32)' : 'rgba(44,14,10,.42)';
        g.beginPath(); g.ellipse(256 + Math.cos(a)*d, 256 + Math.sin(a)*d*0.86, 20 + rr()*50, 14 + rr()*34, rr()*3, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 28; i++){
        const x0 = 110 + rr()*280, y0 = 130 + rr()*240;
        g.strokeStyle = 'rgba(30,10,8,.42)'; g.lineWidth = 1 + rr()*2;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (rr()-0.5)*64, y0 + (rr()-0.5)*64); g.stroke();
      }
    }
    if (kind === 'drips'){
      for (let i = 0; i < 7; i++){
        const dx = 90 + rr()*320, len = 180 + rr()*310, w0 = 6 + rr()*9;
        const grd = g.createLinearGradient(0, 0, 0, len);
        grd.addColorStop(0, 'rgba(58,16,12,.9)');
        grd.addColorStop(0.8, 'rgba(46,13,9,.7)');
        grd.addColorStop(1, 'rgba(36,10,8,.32)');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(dx - w0/2, 0);
        g.quadraticCurveTo(dx - w0*0.3, len*0.6, dx - w0*0.14, len);
        g.lineTo(dx + w0*0.14, len);
        g.quadraticCurveTo(dx + w0*0.3, len*0.6, dx + w0/2, 0);
        g.closePath(); g.fill();
      }
    }
    if (kind === 'drag'){
      for (let i = 0; i < 7; i++){
        const yy = 200 + (rr()-0.5)*140, hh = 16 + rr()*34;
        const grd = g.createLinearGradient(20, 0, S-20, 0);
        grd.addColorStop(0, 'rgba(60,17,12,.8)');
        grd.addColorStop(0.65, 'rgba(52,15,11,.42)');
        grd.addColorStop(1, 'rgba(46,13,9,0)');
        g.fillStyle = grd;
        g.beginPath(); g.ellipse(180 + rr()*90, yy, 170 + rr()*90, hh, rr()*0.1, 0, Math.PI*2); g.fill();
      }
      for (let i = 0; i < 40; i++){
        const y0 = 170 + rr()*180, x0 = 40 + rr()*180;
        g.strokeStyle = ink(0.2 + rr()*0.4); g.lineWidth = 1 + rr()*3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 70 + rr()*220, y0 + (rr()-0.5)*14); g.stroke();
      }
    }
    if (kind === 'mark'){
      for (let k = 0; k < 3; k++){
        g.save(); g.translate((rr()-0.5)*4, (rr()-0.5)*4);
        g.strokeStyle = ink(0.55 + rr()*0.3); g.lineWidth = 9*(0.75 + rr()*0.5); g.lineCap = 'round';
        g.beginPath();
        for (let a = 0; a <= Math.PI*2 + 0.15; a += 0.12){
          const rad = 108 + Math.sin(a*3 + 1)*5 + (rr()-0.5)*4;
          const px = 256 + Math.cos(a)*rad, py = 240 + Math.sin(a)*rad;
          if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
        g.beginPath(); g.moveTo(256, 132); g.lineTo(256, 306); g.stroke();
        g.beginPath(); g.moveTo(198, 194); g.lineTo(314, 194); g.stroke();
        g.restore();
      }
    }
    for (let i = 0; i < 320; i++){
      g.fillStyle = 'rgba(' + (40 + (rr()*40|0)) + ',' + (12 + (rr()*16|0)) + ',' + (10 + (rr()*12|0)) + ',' + (0.05 + rr()*0.14).toFixed(2) + ')';
      g.fillRect(rr()*S, rr()*S, 1 + rr()*1.6, 1 + rr()*1.6);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const bMat = (tex, op) => new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: op, roughness: 0.95, metalness: 0, depthWrite: false, alphaTest: 0.02 });
  const bloodOnPanel = (panel, tex, wFrac, hFrac, rot) => {
    if (!panel) return;
    const w = panel.w * wFrac, h = panel.h * hFrac;
    const geo = new THREE.PlaneGeometry(w, h, 2, 2);
    const pp = geo.attributes.position;
    for (let i = 0; i < pp.count; i++){
      const fx = 1 - Math.abs(pp.getX(i))/(w/2), fy = 1 - Math.abs(pp.getY(i))/(h/2);
      pp.setZ(i, 0.058 + 0.014*Math.max(0,fx)*Math.max(0,fy));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bMat(tex, 0.95));
    m.position.set(rnd(-panel.w*0.16, panel.w*0.16), rnd(-panel.h*0.10, panel.h*0.10), 0);
    m.rotation.z = rot || 0;
    panel.m.add(m);
  };
  const bloodOnTop = (obj, tex, wFrac, dFrac, rot) => {
    const w = obj.w * wFrac, d = obj.d * dFrac;
    const geo = new THREE.PlaneGeometry(w, d, 2, 2);
    geo.rotateX(-Math.PI/2);
    const pp = geo.attributes.position;
    for (let i = 0; i < pp.count; i++){
      const fx = 1 - Math.abs(pp.getX(i))/(w/2), fz = 1 - Math.abs(pp.getZ(i))/(d/2);
      pp.setY(i, obj.top/2 + 0.009 + 0.018*Math.max(0,fx)*Math.max(0,fz));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bMat(tex, 0.95));
    m.position.set(rnd(-obj.w*0.10, obj.w*0.10), 0, rnd(-obj.d*0.10, obj.d*0.10));
    m.rotation.y = rot || 0;
    obj.m.add(m);
  };
  const bloodOnFloor = (tex, w, d, x, z, rot) => {
    const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI/2);
    const m = new THREE.Mesh(geo, bMat(tex, 0.86));
    m.position.set(x, 0.011, z); m.rotation.y = rot; group.add(m);
  };

  const texSplat = mkBlood('splat', 4001), texSpatter = mkBlood('spatter', 7703), texStain = mkBlood('stain', 1559), texSmear = mkBlood('smear', 8821), texMark = mkBlood('mark', 3331);

  const nearestPanel = (arr, cy, cz) => {
    let best = null, bd = 1e9;
    for (const pnl of arr){
      const d = Math.abs(pnl.cy - cy) + Math.abs(pnl.cz - cz);
      if (d < bd){ bd = d; best = pnl; }
    }
    return best;
  };
  const nearestPanelX = (arr, cy, cx) => {
    let best = null, bd = 1e9;
    for (const pnl of arr){
      const d = Math.abs(pnl.cy - cy) + Math.abs(pnl.cx - cx);
      if (d < bd){ bd = d; best = pnl; }
    }
    return best;
  };
  const westP = panelInfo.filter(x => Math.abs(x.rotY - Math.PI/2) < 0.01);
  const eastP = panelInfo.filter(x => Math.abs(x.rotY + Math.PI/2) < 0.01);
  const southP = panelInfo.filter(x => Math.abs(Math.abs(x.rotY) - Math.PI) < 0.01);
  const northP = panelInfo.filter(x => Math.abs(x.rotY) < 0.01);

  /* حيطة تانية (غربية): بقعة بسيطة + خط نازل */
  bloodOnPanel(nearestPanel(westP, 1.11, 0), texSplat, 0.52, 0.86, 0.06);
  /* حيطة تالتة (شرقية): علامة صغيرة مرسومة + رشّات */
  bloodOnPanel(nearestPanel(eastP, 1.76, 1.08), texMark, 0.46, 0.8, -0.05);
  bloodOnPanel(nearestPanel(eastP, 0.46, -1.08), texSpatter, 0.6, 0.8, 0.3);
  /* حيطة الباب: رشّات بس */
  bloodOnPanel(nearestPanelX(southP, 1.11, 1.52), texSpatter, 0.5, 0.75, -0.4);
  /* الحيطة الشمالية: رشّات على حشوة تانية غير الطلاسم */
  bloodOnPanel(nearestPanelX(northP, 0.46, 0.55), texSpatter, 0.55, 0.8, 0.2);

  /* دم على الأرض: بقع متجلطة + أثر سحب */
  bloodOnFloor(texStain, 0.78, 0.62, -0.78, 0.34, 0.5);
  bloodOnFloor(texSmear, 1.35, 0.8, 1.72, 1.42, 0.35);
  bloodOnFloor(texSpatter, 0.95, 0.95, -1.88, 1.72, 0.9);
  bloodOnFloor(texStain, 0.55, 0.45, 1.72, -1.58, 1.2);

  /* دم على المراتب و الحشوات و المخدات — كل واحدة على سطحها هي */
  if (softBodies[0]) bloodOnTop(softBodies[0], texStain, 0.55, 0.6, 0.4);
  if (softBodies[2]) bloodOnTop(softBodies[2], texStain, 0.42, 0.5, -0.7);
  if (softBodies[6]) bloodOnTop(softBodies[6], texSpatter, 0.7, 0.7, 0.2);
  if (softBodies[12]) bloodOnTop(softBodies[12], texSpatter, 0.6, 0.6, 1.1);
  if (softBodies[19]) bloodOnTop(softBodies[19], texStain, 0.6, 0.6, 0.5);
  if (softBodies[24]) bloodOnTop(softBodies[24], texSpatter, 0.65, 0.65, 0.9);
  if (softBodies[30]) bloodOnTop(softBodies[30], texStain, 0.55, 0.55, -0.3);


  /* ---- مسرح الحادثة: الحيطة الشمالية اللي عليها الطلاسم ---- */
  const texPool = mkBlood('pool', 6123), texDrips = mkBlood('drips', 4487), texDrag = mkBlood('drag', 9109), texSoak = mkBlood('soak', 5511);
  const nWall = panelInfo.filter(x => Math.abs(x.rotY) < 0.01);
  /* آخر صفين من الحشوات (اللي تحت الرسم بالظبط) متشرّبين دم */
  bloodOnPanel(nearestPanelX(nWall, 0.46, -0.55), texSoak, 0.96, 0.98, 0);
  bloodOnPanel(nearestPanelX(nWall, 1.11, -0.55), texSoak, 0.96, 0.98, 0);
  bloodOnPanel(nearestPanelX(nWall, 0.46, -1.65), texSoak, 0.85, 0.9, 0.2);
  bloodOnPanel(nearestPanelX(nWall, 1.11, -1.65), texStain, 0.9, 0.92, 0.1);
  bloodOnPanel(nearestPanelX(nWall, 0.46, 0.55), texStain, 0.8, 0.85, -0.2);
  /* خطوط نازلة طويلة ناشفة من الرسم */
  bloodOnPanel(nearestPanelX(nWall, 1.11, -0.55), texDrips, 0.86, 0.98, 0);
  /* رشّات فوق الرسم */
  bloodOnPanel(nearestPanelX(nWall, 2.41, -0.55), texSpatter, 0.88, 0.95, 0.1);
  /* بركة دم متجلطة كبيرة على الأرض قدام الحيطة */
  bloodOnFloor(texPool, 2.1, 1.35, -0.55, -0.95, 0.15);
  bloodOnFloor(texPool, 1.15, 0.85, -1.45, -0.70, 1.1);
  bloodOnFloor(texPool, 0.9, 0.7, 0.35, -0.75, 0.6);
  /* أثر سحب/زحف من البركة ناحية الباب */
  bloodOnFloor(texDrag, 1.6, 0.9, -0.30, -0.20, -1.25);
  bloodOnFloor(texDrag, 1.35, 0.75, 0.10, 0.90, -1.25);
  bloodOnFloor(texDrag, 1.0, 0.6, 0.40, 1.75, -1.25);
  /* نقط على المرتبة اللي جنب الحيطة */
  if (softBodies[0]){
    bloodOnTop(softBodies[0], texStain, 0.42, 0.5, 0.6);
    bloodOnTop(softBodies[0], texSpatter, 0.5, 0.5, 1.4);
  }

  /* تراب: طبقة على الأرضية + أكوام في الأركان + غبار في الهوا */
  const dustFloor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: dustTex.clone(), transparent: true, opacity: 0.26, roughness: 1, depthWrite: false }));
  dustFloor.material.map.repeat.set(3, 3); dustFloor.material.map.needsUpdate = true;
  dustFloor.rotation.x = -Math.PI/2; dustFloor.position.y = 0.004; group.add(dustFloor);
  const pileMat = new THREE.MeshStandardMaterial({ color: 0x9d9788, roughness: 1 });
  for (const [px2, pz2] of [[-X + 0.35, -Z + 0.35], [X - 0.35, -Z + 0.35], [-X + 0.35, Z - 0.35], [X - 0.35, Z - 0.35]]){
    const pile = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.09, 10, 1), pileMat);
    pile.position.set(px2, 0.045, pz2); pile.scale.set(1, 1, 1); group.add(pile);
  }

  const dustCount = 520;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++){
    dustPos[i*3] = rnd(-X + 0.1, X - 0.1);
    dustPos[i*3+1] = rnd(0.1, H - 0.1);
    dustPos[i*3+2] = rnd(-Z + 0.1, Z - 0.1);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xdcd8c8, size: 0.0075, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true }));
  group.add(dustPts);

  /* سقف: لمبة واحدة ضعيفة باردة */
  const fixtureMat = new THREE.MeshStandardMaterial({ color: 0x6a6a64, roughness: 0.9, metalness: 0.1 });
  box(0.98, 0.09, 0.34, fixtureMat, 0, H - 0.045, 0, false);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.03, 0.27), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, emissive: 0xbdd0dd, emissiveIntensity: 0.75, roughness: 0.6 }));
  diffuser.position.set(0, H - 0.105, 0); group.add(diffuser);
  const mainLight = new THREE.PointLight(0xc6d8e4, 1.35, 12, 1.5);
  mainLight.position.set(0, H - 0.28, 0); scene.add(mainLight); lights.push(mainLight);
  const fill = new THREE.PointLight(0xbcc8d2, 0.28, 8, 2);
  fill.position.set(0, 0.85, 0.4); scene.add(fill); lights.push(fill);
  const amb = new THREE.AmbientLight(0xb9c2c8, 0.26); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xc8d4dc, 0x4a453c, 0.20); scene.add(hemi);

  return {
    def: { id: roomDef.id, room: 'ward7', cleanScene: true, fog: { color: 0x08090a, density: 0 }, spawn: { x: 0, z: Z - 0.85, yaw: 0, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward7', roomDef, shadowLight: null, group, time: 0,
    update(dt){
      this.time += dt;
      const p = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++){
        let y = p.getY(i) - dt * (0.012 + (i % 7) * 0.004);
        if (y < 0.06) y = H - 0.12;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(this.time * 0.4 + i) * dt * 0.012);
      }
      p.needsUpdate = true;
    },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
      dustGeo.dispose();
    },
  };
}

/* ---------- أوضة ٤: حمام حديث نضيف ٢٫٥ × ٢٫٠ م ---------- */
async function buildBathModern({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x181c1f);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 2.5, D = 2.0, H = 2.4, T = 0.14;
  const X = W / 2, Z = D / 2;
  const rnd = (() => { let x = 20260101; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* ---- بلاط سيراميك: نسيج من بلاطات حقيقية بترويبة رقيقة ---- */
  const tileTex = (nx, ny, base, grout, jit, gloss) => {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    const tw = S / nx, th = S / ny, GW = 3;
    g.fillStyle = grout; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++){
      const j = (rnd() - 0.5) * jit;
      g.fillStyle = 'rgb(' + Math.round(base[0]+j) + ',' + Math.round(base[1]+j) + ',' + Math.round(base[2]+j) + ')';
      g.fillRect(ix*tw + GW, iy*th + GW, tw - GW*2, th - GW*2);
      if (gloss){
        const grd = g.createLinearGradient(ix*tw, iy*th, ix*tw + tw, iy*th + th);
        grd.addColorStop(0, 'rgba(255,255,255,.42)');
        grd.addColorStop(0.5, 'rgba(255,255,255,0)');
        grd.addColorStop(1, 'rgba(150,168,176,.10)');
        g.fillStyle = grd; g.fillRect(ix*tw + GW, iy*th + GW, tw - GW*2, th - GW*2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  /* بلاط الحيطة ٣٠×٦٠ سم (النسيج بيغطي ١٫٢ × ٢٫٤ م) */
  const wallTex = tileTex(4, 4, [234, 238, 240], '#b4bec3', 7, true);
  /* بلاط رمادي فاتح ديكور ٣٠×٣٠ (النسيج بيغطي ١٫٢ × ٠٫٣ م) */
  const accTex = tileTex(4, 1, [192, 201, 207], '#a6b0b6', 6, true);
  /* أرضية بورسلين غير لامعة ٣٠×٣٠ (النسيج بيغطي ١٫٢ × ١٫٢ م) */
  const floorTex = tileTex(4, 4, [211, 214, 215], '#a7aeb1', 7, false);

  const matFor = (tex, rx, ry, rough, env = 0.9) => {
    const t = tex.clone(); t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0.02, envMapIntensity: env });
  };

  /* ---- خامات ثابتة ---- */
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f4, metalness: 0.68, roughness: 0.19, envMapIntensity: 1.1 });
  const chromeDull = new THREE.MeshStandardMaterial({ color: 0xdde3e6, metalness: 0.55, roughness: 0.34, envMapIntensity: 1.0 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafb, metalness: 0.0, roughness: 0.10, envMapIntensity: 1.0 });
  const ceramicIn = new THREE.MeshStandardMaterial({ color: 0xeef2f4, metalness: 0.0, roughness: 0.14, envMapIntensity: 1.0 });
  const plasticMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.42, metalness: 0.05 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0xe7ebed, roughness: 0.5, metalness: 0.1 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdfeef2, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.17, side: THREE.DoubleSide, envMapIntensity: 1.6, depthWrite: false });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xeef4f6, metalness: 0.22, roughness: 0.045, envMapIntensity: 2.4 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.92 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3a4247, roughness: 0.8 });

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), matFor(floorTex, W / 1.2, D / 1.2, 0.62, 0.7));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.94, side: THREE.DoubleSide }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);

  /* ---- حيطان: صندوق بنيوي + وش بلاط على الوش الداخلي ---- */
  const wallBody = new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.7 });
  const face = (w, h, rx, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matFor(wallTex, rx, ry, 0.2, 1.0));
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const band = (w, rx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.30), matFor(accTex, rx, 1, 0.2, 1.0));
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* شمال (z = -Z) */
  box(W + T*2, H, T, wallBody, 0, H/2, -Z - T/2, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  let f = face(W, H, W / 1.2, H / 2.4); f.position.set(0, H/2, -Z + 0.002); f.rotation.y = 0;
  let bd = band(W, W / 1.2); bd.position.set(0, 1.10, -Z + 0.006); bd.rotation.y = 0;

  /* جنوب (z = +Z) — فيها فتحة الباب ٠٫٧٠ × ٢٫٠٠ عند x = ٠٫٥٥ */
  const DW = 0.70, DH = 2.00, DCX = 0.55;
  box(W + T*2, H, T, wallBody, 0, H/2, Z + T/2, false);
  colliders.push({ x1: -X, z1: Z, x2: DCX - DW/2, z2: Z + 0.4 });
  colliders.push({ x1: DCX + DW/2, z1: Z, x2: X, z2: Z + 0.4 });
  {
    const leftW = (DCX - DW/2) - (-X);
    const rightW = X - (DCX + DW/2);
    const l = face(leftW, H, leftW / 1.2, H / 2.4); l.position.set(-X + leftW/2, H/2, Z - 0.002); l.rotation.y = Math.PI;
    const r = face(rightW, H, rightW / 1.2, H / 2.4); r.position.set(X - rightW/2, H/2, Z - 0.002); r.rotation.y = Math.PI;
    const hd = face(DW, H - DH, DW / 1.2, (H - DH) / 2.4); hd.position.set(DCX, DH + (H - DH)/2, Z - 0.002); hd.rotation.y = Math.PI;
    const bl = band(leftW, leftW / 1.2); bl.position.set(-X + leftW/2, 1.10, Z - 0.006); bl.rotation.y = Math.PI;
    const br = band(rightW, rightW / 1.2); br.position.set(X - rightW/2, 1.10, Z - 0.006); br.rotation.y = Math.PI;
  }

  /* غرب (x = -X) */
  box(T, H, D, wallBody, -X - T/2, H/2, 0, false);
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  f = face(D, H, D / 1.2, H / 2.4); f.position.set(-X + 0.002, H/2, 0); f.rotation.y = Math.PI / 2;
  bd = band(D, D / 1.2); bd.position.set(-X + 0.006, 1.10, 0); bd.rotation.y = Math.PI / 2;

  /* شرق (x = +X) */
  box(T, H, D, wallBody, X + T/2, H/2, 0, false);
  colliders.push({ x1: X, z1: -Z, x2: X + 0.4, z2: Z });
  f = face(D, H, D / 1.2, H / 2.4); f.position.set(X - 0.002, H/2, 0); f.rotation.y = -Math.PI / 2;
  bd = band(D, D / 1.2); bd.position.set(X - 0.006, 1.10, 0); bd.rotation.y = -Math.PI / 2;

  /* ---- الباب: أبيض حديث + مقبض كروم + فتحة تهوية ---- */
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf3f5f6, roughness: 0.35, metalness: 0.03 });
  box(0.06, DH + 0.06, 0.10, frameMat, DCX - DW/2 - 0.03, (DH + 0.06)/2, Z - 0.01);
  box(0.06, DH + 0.06, 0.10, frameMat, DCX + DW/2 + 0.03, (DH + 0.06)/2, Z - 0.01);
  box(DW + 0.12, 0.06, 0.10, frameMat, DCX, DH + 0.03, Z - 0.01);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.28, metalness: 0.02, envMapIntensity: 0.8 });
  box(DW - 0.02, DH - 0.02, 0.042, leafMat, DCX, DH/2, Z - 0.03);
  /* فتحة التهوية: ٤ شيش تحت */
  for (let i = 0; i < 4; i++){
    box(0.30, 0.018, 0.046, darkMat, DCX - 0.06, 0.30 + i * 0.055, Z - 0.032);
  }
  /* مقبض كروم */
  cyl(0.012, 0.012, 0.055, 12, chromeMat, DCX - DW/2 + 0.09, 1.05, Z - 0.055, 'z');
  const lever = box(0.11, 0.018, 0.022, chromeMat, DCX - DW/2 + 0.14, 1.05, Z - 0.072);
  lever.rotation.z = 0;

  /* ---- لوحة BATHROOM جانب الباب ---- */
  const signTex = (() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 240;
    const g = c.getContext('2d');
    g.fillStyle = '#e9edef'; g.fillRect(0, 0, 640, 240);
    g.strokeStyle = 'rgba(120,132,138,.75)'; g.lineWidth = 7; g.strokeRect(11, 11, 618, 218);
    g.strokeStyle = 'rgba(228,232,234,.6)'; g.lineWidth = 2; g.strokeRect(22, 22, 596, 196);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (txt, px, y, col, maxW) => {
      let f = px;
      g.font = 'bold ' + f + 'px "Tahoma","Segoe UI","DejaVu Sans",sans-serif';
      const w0 = g.measureText(txt).width;
      if (w0 > maxW){ f = Math.max(18, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px "Tahoma","Segoe UI","DejaVu Sans",sans-serif'; }
      g.fillStyle = col; g.fillText(txt, 320, y);
    };
    fit('حمام المدير', 74, 90, '#2c3438', 560);
    fit("DIRECTOR'S BATHROOM", 34, 176, '#3a4348', 560);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();
  box(0.40, 0.150, 0.010, chromeDull, 0.55, 1.55, Z - 0.056);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.375, 0.140), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, metalness: 0.2 }));
  sign.position.set(0.55, 1.55, Z - 0.062); sign.rotation.y = Math.PI; group.add(sign);

  const SX = -X;
  /* ---- التواليت: معلق على الحيطة الغربية ٣٧٠ × ٦٢٠ مم ---- */
  const tz = 0.35;
  box(0.06, 0.34, 0.40, ceramicMat, SX + 0.03, 0.32, tz);
  const bowl = cyl(0.155, 0.125, 0.40, 20, ceramicMat, SX + 0.26, 0.36, tz, 'x');
  bowl.scale.set(1, 1, 1.12);
  const seat = cyl(0.185, 0.185, 0.032, 24, ceramicMat, SX + 0.30, 0.415, tz);
  seat.scale.set(1.0, 1, 1.10);
  const lid = cyl(0.175, 0.175, 0.030, 24, ceramicIn, SX + 0.30, 0.446, tz);
  lid.scale.set(1.0, 1, 1.08);
  /* لوحة طرد كروم على الحيطة */
  box(0.014, 0.14, 0.20, chromeMat, SX + 0.008, 0.95, tz);
  box(0.008, 0.05, 0.07, chromeDull, SX + 0.018, 0.95, tz - 0.048);
  box(0.008, 0.05, 0.07, chromeDull, SX + 0.018, 0.95, tz + 0.048);
  colliders.push({ x1: -X, z1: tz - 0.24, x2: SX + 0.58, z2: tz + 0.24 });
  /* حامل ورق تواليت */
  box(0.02, 0.06, 0.13, chromeMat, SX + 0.012, 0.66, tz + 0.30);
  const roll = cyl(0.055, 0.055, 0.11, 16, paperMat, SX + 0.075, 0.66, tz + 0.30, 'x');

  /* ---- الحوض المعلق ٥٠٠ × ٤٠٠ × ١٥٠ مم على الحيطة الشرقية ---- */
  const sz = -0.10, sTop = 0.85, sDepth = 0.40, sWide = 0.50, sH = 0.15;
  const scx = X - sDepth / 2;
  /* حواف الحوض */
  box(sDepth, sH, 0.035, ceramicMat, scx, sTop - sH/2, sz - sWide/2 + 0.0175);
  box(sDepth, sH, 0.035, ceramicMat, scx, sTop - sH/2, sz + sWide/2 - 0.0175);
  box(0.035, sH, sWide, ceramicMat, X - 0.0175, sTop - sH/2, sz);
  box(0.035, sH, sWide, ceramicMat, X - sDepth + 0.0175, sTop - sH/2, sz);
  /* قاع الحوض */
  box(sDepth - 0.05, 0.025, sWide - 0.05, ceramicIn, scx, sTop - sH + 0.0125, sz);
  /* خلاط كروم */
  cyl(0.024, 0.028, 0.10, 14, chromeMat, X - 0.055, sTop + 0.05, sz);
  cyl(0.017, 0.017, 0.17, 12, chromeMat, X - 0.13, sTop + 0.115, sz, 'x');
  box(0.05, 0.014, 0.014, chromeMat, X - 0.045, sTop + 0.125, sz + 0.03);
  colliders.push({ x1: X - sDepth, z1: sz - sWide/2, x2: X, z2: sz + sWide/2 });

  /* ---- المراية ٥٠٠ × ٧٠٠ مم فوق الحوض ---- */
  box(0.012, 0.74, 0.54, chromeDull, X - 0.006, 1.58, sz);
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.70), mirrorMat);
  mir.position.set(X - 0.014, 1.58, sz); mir.rotation.y = -Math.PI / 2; group.add(mir);

  /* ---- موزّع صابون + منشفة ورق + معقم ---- */
  box(0.09, 0.17, 0.09, plasticMat, X - 0.045, 1.02, sz - 0.40);
  cyl(0.008, 0.008, 0.05, 8, chromeMat, X - 0.10, 0.94, sz - 0.40);
  box(0.085, 0.30, 0.24, plasticMat, X - 0.042, 1.32, 0.24);
  box(0.004, 0.12, 0.20, paperMat, X - 0.088, 1.14, 0.24);
  /* معقم جانب الباب على الحيطة الجنوبية */
  box(0.09, 0.16, 0.09, plasticMat, -0.15, 1.15, Z - 0.048);
  cyl(0.007, 0.007, 0.05, 8, chromeMat, -0.15, 1.05, Z - 0.095);

  /* ---- سلة مهملات ٥ لتر بدواسة ---- */
  const bin = cyl(0.100, 0.092, 0.246, 18, plasticMat, -1.02, 0.123, 0.75);
  cyl(0.104, 0.104, 0.014, 18, chromeDull, -1.02, 0.252, 0.75);
  box(0.05, 0.012, 0.05, chromeDull, -1.02, 0.012, 0.87);
  colliders.push({ x1: -1.14, z1: 0.63, x2: -0.90, z2: 0.87 });

  /* ---- مروحة شفط على الحيطة الشمالية ---- */
  cyl(0.090, 0.090, 0.020, 20, grilleMat, 0.85, 2.10, -Z + 0.014, 'z');
  cyl(0.062, 0.062, 0.008, 20, new THREE.MeshStandardMaterial({ color: 0xb7bfc3, roughness: 0.55, metalness: 0.15 }), 0.85, 2.10, -Z + 0.026, 'z');
  for (let i = 0; i < 5; i++) box(0.010, 0.100, 0.010, grilleMat, 0.85 - 0.044 + i * 0.022, 2.10, -Z + 0.030);

  /* ---- إضاءة: بانل LED أبيض ناعم ---- */
  box(0.62, 0.03, 0.32, new THREE.MeshStandardMaterial({ color: 0xf7fbff, emissive: 0xf2f8ff, emissiveIntensity: 0.9, roughness: 0.5 }), 0, H - 0.016, 0);
  box(0.66, 0.018, 0.36, new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.6, metalness: 0.2 }), 0, H - 0.002, 0);
  const mainLight = new THREE.PointLight(0xffffff, 1.08, 9, 1.7);
  mainLight.position.set(0, H - 0.10, 0); scene.add(mainLight); lights.push(mainLight);
  const fill = new THREE.PointLight(0xe6eff4, 0.55, 6, 2);
  fill.position.set(0.35, 1.55, 0.45); scene.add(fill); lights.push(fill);
  const amb = new THREE.AmbientLight(0xdfe6ea, 0.24); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xf4f8fa, 0x8d9498, 0.19); scene.add(hemi);

  return {
    def: { id: roomDef.id, room: 'bathmodern', cleanScene: true, fog: { color: 0x181c1f, density: 0 }, spawn: { x: 0.55, z: Z - 0.55, yaw: 0, pitch: -0.04 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'bathmodern', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ---------- أوضة ٥: لوبي الاستقبال الرئيسي ١٢ × ٩ م ---------- */
async function buildLobby({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xa9bccd);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 12, D = 9, H = 3.2, T = 0.20;
  const X = W / 2, Z = D / 2;                       // 6 , 4.5
  const rnd = (() => { let s = 7717; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* ---- نسيج بلاط الأرضية ٦٠×٦٠ سم ---- */
  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const j = (rnd() - 0.5) * 8;
      const v = 209 + j;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
      for (let k = 0; k < 5; k++){
        g.fillStyle = 'rgba(150,160,166,' + (0.03 + rnd()*0.05).toFixed(2) + ')';
        g.beginPath(); g.ellipse(ix*PX + rnd()*PX, iy*PX + rnd()*PX, 12 + rnd()*60, 8 + rnd()*40, rnd()*3, 0, Math.PI*2); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  /* ---- خامات ---- */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.92 });
  const wallBand = new THREE.MeshStandardMaterial({ color: 0xd9e0e4, roughness: 0.7 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.03, envMapIntensity: 0.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2, envMapIntensity: 1.1 });
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xd7e9f2, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.10, side: THREE.DoubleSide, envMapIntensity: 1.15, depthWrite: false });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.35, metalness: 0.02 });
  const greyMat = new THREE.MeshStandardMaterial({ color: 0xc9d0d4, roughness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.62 });
  const fabricBlue = new THREE.MeshStandardMaterial({ color: 0x7d94a8, roughness: 0.9 });
  const fabricGrey = new THREE.MeshStandardMaterial({ color: 0xa9b3ba, roughness: 0.92 });

  /* ---- لوحات نصية بالكانفس ---- */
  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.05 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx, fontFam) => {
    let f = px;
    const fam = fontFam || '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };

  /* ---- الأرضية و السقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحيطة: الشمالية فيها فتحة الكوريدور، الجنوبية فيها المدخل ---- */
  const OPEN_W = 2.4, OPEN_H = 2.4;                  // باب المدخل
  const COR_W = 2.2, COR_H = 2.4, COR_X = 3.7;       // فتحة الكوريدور

  /* شمال: فتحة الممر المؤقت على يمين الاستقبال (تجريبي) */
  {
    const lw = (COR_X - COR_W/2) + X;
    box(lw, H, T, wallMat, (-X + (COR_X - COR_W/2))/2, H/2, -Z - T/2, false);
    const rw = X - (COR_X + COR_W/2);
    box(rw, H, T, wallMat, (X + (COR_X + COR_W/2))/2, H/2, -Z - T/2, false);
  }
  colliders.push({ x1: -X, z1: -Z - 0.5, x2: COR_X - COR_W/2, z2: -Z });
  colliders.push({ x1: COR_X + COR_W/2, z1: -Z - 0.5, x2: X, z2: -Z });
  box(COR_W, H - COR_H, T, wallMat, COR_X, COR_H + (H - COR_H)/2, -Z - T/2, false);
  /* شرق و غرب */
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X - 0.5, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.5, z2: Z });
  /* جنوب: فتحة المدخل في النص */
  box(X - OPEN_W/2, H, T, wallMat, -(OPEN_W/2 + (X - OPEN_W/2)/2), H/2, Z + T/2, false);
  box(X - OPEN_W/2, H, T, wallMat,  (OPEN_W/2 + (X - OPEN_W/2)/2), H/2, Z + T/2, false);
  box(OPEN_W, H - OPEN_H, T, wallMat, 0, OPEN_H + (H - OPEN_H)/2, Z + T/2, false);
  colliders.push({ x1: -X, z1: Z, x2: -OPEN_W/2, z2: Z + 0.5 });
  colliders.push({ x1:  OPEN_W/2, z1: Z, x2: X, z2: Z + 0.5 });

  /* شريط حماية سفلي رمادي فاتح على الحيطة (دهان) */
  for (const [w, x, z, rot] of [[W, 0, -Z + 0.01, 0], [D, -X + 0.01, 0, Math.PI/2], [D, X - 0.01, 0, -Math.PI/2]]){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), wallBand);
    m.position.set(x, 0.45, z); m.rotation.y = rot; group.add(m);
  }

  /* ---- المدخل: أبواب زجاج منزلقة أوتوماتيك + حاجزين على الجناب ---- */
  const doorLeaves = [];
  const frameMat = aluMat;
  /* إطار المدخل */
  box(0.10, OPEN_H + 0.06, 0.14, frameMat, -OPEN_W/2 - 0.05, (OPEN_H + 0.06)/2, Z + 0.02);
  box(0.10, OPEN_H + 0.06, 0.14, frameMat,  OPEN_W/2 + 0.05, (OPEN_H + 0.06)/2, Z + 0.02);
  box(OPEN_W + 0.20, 0.10, 0.14, frameMat, 0, OPEN_H + 0.03, Z + 0.02);
  box(OPEN_W + 0.20, 0.05, 0.16, frameMat, 0, 0.025, Z + 0.02);
  /* حاجزين زجاج على الجناب (ثابتين) */
  for (const sx of [-1, 1]){
    const gw = (X - OPEN_W/2);
    const gp = new THREE.Mesh(new THREE.BoxGeometry(gw, OPEN_H, 0.012), glassMat);
    gp.position.set(sx * (OPEN_W/2 + gw/2), OPEN_H/2 + 0.02, Z + 0.02); group.add(gp);
    box(gw, 0.06, 0.10, frameMat, sx * (OPEN_W/2 + gw/2), 0.03, Z + 0.02);
    box(gw, 0.06, 0.10, frameMat, sx * (OPEN_W/2 + gw/2), OPEN_H + 0.02, Z + 0.02);
  }
  /* درفتين منزلقتين */
  for (const sx of [-1, 1]){
    const leaf = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W/2 - 0.04, OPEN_H - 0.10, 0.014), glassMat);
    glass.position.y = (OPEN_H - 0.10)/2 + 0.05; leaf.add(glass);
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W/2 - 0.04, 0.06, 0.04), frameMat); f1.position.y = 0.07; leaf.add(f1);
    const f2 = f1.clone(); f2.position.y = OPEN_H - 0.08; leaf.add(f2);
    const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.05, OPEN_H - 0.10, 0.04), frameMat);
    f3.position.set(sx * (OPEN_W/4 - 0.045), (OPEN_H - 0.10)/2 + 0.05, 0); leaf.add(f3);
    leaf.position.set(sx * (OPEN_W/4 - 0.02), 0, Z + 0.02);
    leaf.userData.baseX = leaf.position.x;
    leaf.userData.dir = sx;
    group.add(leaf); doorLeaves.push(leaf);
  }
  /* سجادة المدخل */
  const mat = box(2.2, 0.02, 1.0, new THREE.MeshStandardMaterial({ color: 0x4a5257, roughness: 1 }), 0, 0.011, Z - 0.75);
  /* لوحة اسم المستشفى فوق المدخل من جوه */
  const nameMat = plateMat(1024, 256, (g, cw, ch) => {
    g.fillStyle = '#f4f7f8'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = 'rgba(120,140,150,.6)'; g.lineWidth = 6; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, 'دار الهنا', 128, 100, '#20303a', 880, cw/2);
    fitText(g, 'DAR EL HANA HOSPITAL', 44, 196, '#3d4b54', 880, cw/2);
  });
  box(3.4, 0.86, 0.06, new THREE.MeshStandardMaterial({ color: 0xe7ecef, roughness: 0.6 }), 0, 2.78, Z - 0.06);
  const nameSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.78), nameMat);
  nameSign.position.set(0, 2.78, Z - 0.10); nameSign.rotation.y = Math.PI; group.add(nameSign);

  /* ---- واجهة المبنى من بره ---- */
  {
    const extGlassTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 320;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 320);
      grd.addColorStop(0, '#4b6474'); grd.addColorStop(0.55, '#2f4653'); grd.addColorStop(1, '#243743');
      g.fillStyle = grd; g.fillRect(0, 0, 512, 320);
      g.save(); g.globalAlpha = 0.16; g.fillStyle = '#dfeaf1';
      g.beginPath(); g.moveTo(-40, 320); g.lineTo(190, 0); g.lineTo(300, 0); g.lineTo(70, 320); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(240, 320); g.lineTo(430, 0); g.lineTo(470, 0); g.lineTo(280, 320); g.closePath(); g.fill();
      g.restore();
      g.strokeStyle = 'rgba(226,236,241,.55)'; g.lineWidth = 5;
      for (const x of [170, 342]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke(); }
      g.beginPath(); g.moveTo(0, 104); g.lineTo(512, 104); g.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return t;
    })();
    const extGlass = new THREE.MeshStandardMaterial({ map: extGlassTex, color: 0xffffff, metalness: 0.25, roughness: 0.12, envMapIntensity: 1.4 });
    const extFrame = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.3, roughness: 0.4 });
    for (const sx of [-1, 1]){
      box(2.60, 1.70, 0.05, extGlass, sx*3.9, 1.62, Z + 0.225, false);
      box(2.72, 0.07, 0.09, extFrame, sx*3.9, 2.50, Z + 0.235, false);
      box(2.72, 0.07, 0.09, extFrame, sx*3.9, 0.74, Z + 0.235, false);
      box(0.07, 1.70, 0.09, extFrame, sx*3.9 - 1.33, 1.62, Z + 0.235, false);
      box(0.07, 1.70, 0.09, extFrame, sx*3.9 + 1.33, 1.62, Z + 0.235, false);
    }
    /* مظلة قصيرة فوق المدخل — قصيرة عشان من جوه متبقاش سادة الأفق */
    box(4.90, 0.12, 0.85, new THREE.MeshStandardMaterial({ color: 0xe8edef, roughness: 0.5 }), 0, 2.90, Z + 0.42, false);
    box(4.90, 0.03, 0.85, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.7 }), 0, 2.83, Z + 0.42, false);
    box(4.90, 0.14, 0.06, new THREE.MeshStandardMaterial({ color: 0xe4e9ec, roughness: 0.55 }), 0, 2.88, Z + 0.83, false);
    /* لوحة الاسم من بره على الحيطة فوق الباب */
    const nameMatOut = plateMat(1200, 200, (g, cw, ch) => {
      g.fillStyle = '#eef2f4'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'دار الهنا', 92, 72, '#20303a', cw - 90, cw/2);
      fitText(g, 'DAR EL HANA HOSPITAL', 42, 150, '#3d4b54', cw - 90, cw/2);
    });
    box(4.60, 0.50, 0.06, new THREE.MeshStandardMaterial({ color: 0xe4e9ec, roughness: 0.55 }), 0, 2.70, Z + 0.245, false);
    const os = new THREE.Mesh(new THREE.PlaneGeometry(4.40, 0.42), nameMatOut);
    os.position.set(0, 2.70, Z + 0.282); group.add(os);
    /* كاب فوق الواجهة */
    box(2*X + 2*T + 0.30, 0.22, 0.55, new THREE.MeshStandardMaterial({ color: 0xd3dadd, roughness: 0.8 }), 0, H + 0.11, Z + 0.05, false);
  }

  /* ---- الخارج: رصيف + سماء + مبان بعيدة (ضوء نهاري) ---- */
  const paveTex = (() => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#9aa1a4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++){
      g.fillStyle = 'rgba(' + (120 + (rnd()*60|0)) + ',' + (124 + (rnd()*60|0)) + ',' + (126 + (rnd()*60|0)) + ',.25)';
      g.fillRect(rnd()*S, rnd()*S, 2 + rnd()*4, 2 + rnd()*4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 26);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(150, 130), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 }));
  outside.rotation.x = -Math.PI / 2; outside.position.set(0, -0.01, Z + 64); group.add(outside);
  /* رصيف + طريق */
  box(52, 0.14, 0.60, new THREE.MeshStandardMaterial({ color: 0xcfd4d6, roughness: 0.9 }), 0, 0.07, Z + 8.2, false);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(52, 9), new THREE.MeshStandardMaterial({ color: 0x565c60, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.005, Z + 13.1); group.add(road);
  for (let i = 0; i < 9; i++) box(2.0, 0.012, 0.14, new THREE.MeshStandardMaterial({ color: 0xd8d4c4, roughness: 0.9 }), -22 + i*5.6, 0.014, Z + 13.1, false);
  /* سماء */
  const skyTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#6fa3cf'); grd.addColorStop(0.45, '#a8cbe4'); grd.addColorStop(0.78, '#d9e7ef'); grd.addColorStop(1, '#eef1ee');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(240, 90), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.DoubleSide }));
  sky.position.set(0, 20, Z + 92); sky.rotation.y = Math.PI; group.add(sky);
  /* سور منخفض على جناب المدخل */
  {
    const wallMat2 = new THREE.MeshStandardMaterial({ color: 0xcfd5d8, roughness: 0.85 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xb9c1c5, roughness: 0.7 });
    for (const sx of [-1, 1]){
      const segW = 18;
      const cx = sx * (5.0 + segW/2);
      box(segW, 0.85, 0.26, wallMat2, cx, 0.425, Z + 7.6, false);
      box(segW, 0.07, 0.34, capMat, cx, 0.885, Z + 7.6, false);
    }
  }
  /* مبان بعيدة */
  {
    const bs = [[-30, 11, 50], [-17, 15, 54], [-5, 9, 58], [8, 17, 52], [21, 12, 56], [33, 10, 50]];
    for (const [bx, bh, bz] of bs){
      const m = new THREE.MeshStandardMaterial({ color: bx % 2 ? 0xc3ced4 : 0xcfd8dc, roughness: 0.9 });
      box(12, bh, 10, m, bx, bh/2, Z + bz, false);
      const wm = new THREE.MeshStandardMaterial({ color: 0xa7b7c0, roughness: 0.75 });
      for (let r = 0; r < Math.floor((bh - 2)/3); r++)
        box(10.4, 0.40, 0.10, wm, bx, 2.0 + r*3, Z + bz - 5.06, false);
    }
  }
  /* عمودين نور */
  for (const lx of [-3.2, 3.4]){
    cyl(0.07, 0.09, 5.0, 10, new THREE.MeshStandardMaterial({ color: 0x8f979b, roughness: 0.7 }), lx, 2.5, Z + 5.6, null);
    const arm = cyl(0.05, 0.05, 0.9, 8, new THREE.MeshStandardMaterial({ color: 0x8f979b, roughness: 0.7 }), lx - 0.42, 5.0, Z + 5.6, 'x');
    box(0.42, 0.14, 0.26, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6, emissive: 0x2a2a20, emissiveIntensity: 1 }), lx - 0.86, 4.92, Z + 5.6, false);
  }
  /* ضوء نهاري */
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.35);
  sun.position.set(4, 12, Z + 14); sun.target.position.set(0, 1, 0);
  scene.add(sun); scene.add(sun.target); lights.push(sun);
  const skyFill = new THREE.HemisphereLight(0xdfeaf4, 0x8d9498, 0.35); scene.add(skyFill); lights.push(skyFill);

  /* بقعة ضوء نهاري على الأرض عند المدخل */
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 8, 128, 128, 126);
    grd.addColorStop(0, 'rgba(255,246,228,.55)');
    grd.addColorStop(0.6, 'rgba(255,246,228,.22)');
    grd.addColorStop(1, 'rgba(255,246,228,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, depthWrite: false }));
    pm.rotation.x = -Math.PI/2; pm.position.set(0, 0.012, Z - 1.9); group.add(pm);
  }

  /* ---- استقبال: كونتور ٣٫٦ م قدام المدخل ---- */
  const DKZ = -1.4, DKW = 3.6, DKD = 0.75;
  box(DKW, 1.10, DKD, whiteMat, 0, 0.55, DKZ, true);
  box(DKW + 0.10, 0.05, DKD + 0.08, greyMat, 0, 1.125, DKZ);
  box(DKW - 0.10, 0.04, 0.60, new THREE.MeshStandardMaterial({ color: 0xe4e8ea, roughness: 0.45 }), 0, 0.78, DKZ - 0.05);
  /* لوحة RECEPTION على وش الكونتور */
  const recMat = plateMat(512, 128, (g, cw, ch) => {
    g.fillStyle = '#2f4a5a'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'RECEPTION', 62, ch/2, '#f2f7f9', cw - 60, cw/2);
  });
  const recSign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), recMat);
  recSign.position.set(0, 0.92, DKZ + DKD/2 + 0.004); group.add(recSign);
  /* شاشة + كيبورد + ماوس + تليفون + ورق */
  const screenTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#eef4f7'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#2b6f9a'; g.fillRect(0, 0, 512, 40);
    g.fillStyle = '#ffffff'; g.font = 'bold 22px "Segoe UI",sans-serif'; g.fillText('Ward Overview', 16, 27);
    g.fillStyle = '#cfdde6';
    for (let i = 0; i < 6; i++) g.fillRect(20, 62 + i*40, 300 - i*12, 22);
    g.fillStyle = '#8fb7cc'; g.fillRect(340, 62, 150, 200);
    g.fillStyle = '#5d7d8f'; for (let i = 0; i < 5; i++) g.fillRect(348, 76 + i*36, 134, 18);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveIntensity: 0.18, roughness: 0.4 });
  })();
  cyl(0.09, 0.09, 0.03, 16, darkMat, 0.62, 1.16, DKZ - 0.10);
  box(0.05, 0.24, 0.05, darkMat, 0.62, 1.28, DKZ - 0.10);
  box(0.56, 0.34, 0.02, darkMat, 0.62, 1.48, DKZ - 0.10);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.30), screenTex);
  scr.position.set(0.62, 1.48, DKZ - 0.088); group.add(scr);
  box(0.44, 0.018, 0.14, darkMat, 0.62, 1.16, DKZ + 0.12);
  box(0.06, 0.02, 0.10, darkMat, 0.90, 1.16, DKZ + 0.12);
  box(0.20, 0.05, 0.16, darkMat, -0.65, 1.18, DKZ + 0.10);
  box(0.05, 0.03, 0.12, darkMat, -0.65, 1.22, DKZ + 0.10);
  box(0.21, 0.006, 0.30, new THREE.MeshStandardMaterial({ color: 0xf6f7f7, roughness: 0.9 }), -1.25, 1.16, DKZ + 0.06);
  box(0.21, 0.006, 0.30, new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.9 }), -1.20, 1.17, DKZ + 0.06);
  /* كرسي مكتب ورا الكونتور */
  {
    const cx = 0.2, cz = DKZ - 0.95;
    box(0.50, 0.08, 0.48, darkMat, cx, 0.46, cz);
    box(0.48, 0.55, 0.07, darkMat, cx, 0.78, cz - 0.22);
    cyl(0.035, 0.035, 0.42, 12, chromeMat, cx, 0.24, cz);
    for (let i = 0; i < 5; i++){
      const a = i * Math.PI * 2 / 5;
      const arm = cyl(0.022, 0.022, 0.30, 8, darkMat, cx + Math.cos(a)*0.15, 0.06, cz + Math.sin(a)*0.15);
      arm.rotation.z = Math.PI/2; arm.rotation.y = -a;
    }
    colliders.push({ x1: cx - 0.3, z1: cz - 0.3, x2: cx + 0.3, z2: cz + 0.3 });
  }

  /* ---- لوحة معلومات + دليل الأقسام على الحيطة ورا الاستقبال ---- */
  const boardMat = plateMat(1024, 640, (g, cw, ch) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f4a5a'; g.fillRect(0, 0, cw, 86);
    fitText(g, 'DEPARTMENT DIRECTORY', 40, 44, '#f4f8fa', cw - 80, cw/2);
    const rows = [['Ward 1 – General Psychiatric', 'EAST'], ['Ward 2 – General Psychiatric', 'EAST'],
                  ['Wards 3 – 4 – Inpatient', 'EAST'], ['Wards 5 – 6 – Inpatient', 'WEST'],
                  ['Ward 7 – Special Care', 'SEPARATE'], ['Reception / Admissions', 'HERE'],
                  ['Cafeteria', 'GROUND'], ['Staff Lounge', 'STAFF']];
    rows.forEach((r, i) => {
      const y = 130 + i * 58;
      g.fillStyle = i % 2 ? '#f2f6f8' : '#e8eff3'; g.fillRect(24, y - 26, cw - 48, 50);
      g.fillStyle = '#2c3a42'; g.font = '26px "Segoe UI",sans-serif'; g.textAlign = 'left';
      g.fillText(r[0], 44, y + 8);
      g.textAlign = 'right'; g.fillStyle = '#5c7484'; g.font = 'bold 24px "Segoe UI",sans-serif';
      g.fillText(r[1], cw - 44, y + 8);
    });
  });
  box(2.9, 1.85, 0.05, new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.6 }), 0.2, 1.95, -Z + 0.03);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 1.72), boardMat);
  board.position.set(0.2, 1.95, -Z + 0.06); group.add(board);

  /* ---- كراسي الانتظار: ٨ كراسي في صفين ---- */
  const chair = (x, z, rotY, matSeat) => {
    const g2 = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.10, 0.48), matSeat); seat.position.y = 0.44; g2.add(seat);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.44), greyMat); frame.position.y = 0.375; g2.add(frame);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.46, 0.07), matSeat); back.position.set(0, 0.70, -0.225); back.rotation.x = -0.10; g2.add(back);
    for (const dx of [-0.17, 0.17]){
      const bs = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.04), greyMat);
      bs.position.set(dx, 0.58, -0.20); bs.rotation.x = -0.10; g2.add(bs);
    }
    for (const dx of [-0.20, 0.20]) for (const dz of [-0.18, 0.18]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.40, 8), chromeMat);
      leg.position.set(dx, 0.20, dz); g2.add(leg);
    }
    for (const sx of [-1, 1]){
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.40), greyMat); arm.position.set(sx*0.265, 0.63, -0.02); g2.add(arm);
      const sup = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.20, 0.045), greyMat); sup.position.set(sx*0.265, 0.53, 0.16); g2.add(sup);
      const sup2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.045), greyMat); sup2.position.set(sx*0.265, 0.55, -0.20); g2.add(sup2);
    }
    g2.position.set(x, 0, z); g2.rotation.y = rotY; group.add(g2);
    colliders.push({ x1: x - 0.28, z1: z - 0.28, x2: x + 0.28, z2: z + 0.28 });
    return g2;
  };
  for (let i = 0; i < 4; i++){
    chair(-5.15 + i * 0.78, 1.45, Math.PI, i % 2 ? fabricBlue : fabricGrey);
    chair(-5.15 + i * 0.78, 2.75, Math.PI, i % 2 ? fabricGrey : fabricBlue);
  }
  /* لافتة أرضية عند المدخل */
  {
    const af = new THREE.Group(); af.position.set(-2.35, 0, 0.75); af.rotation.y = -0.30;
    const bmat = new THREE.MeshStandardMaterial({ color: 0xdde3e6, roughness: 0.6 });
    const bA = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.90, 0.022), bmat); bA.position.set(0, 0.45, 0.055); bA.rotation.x = -0.13; af.add(bA);
    const bB = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.90, 0.022), bmat); bB.position.set(0, 0.45, -0.055); bB.rotation.x = 0.13; af.add(bB);
    const afMat = plateMat(256, 384, (g, cw, ch) => {
      g.fillStyle = '#1e3a48'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#2f6d8f'; g.fillRect(0, 0, cw, 54);
      fitText(g, 'الاستقبال', 34, 27, '#eaf3f7', cw - 40, cw/2);
      fitText(g, 'ADMISSIONS', 46, 120, '#f2f8fa', cw - 50, cw/2);
      g.fillStyle = '#9fc3d6';
      for (let i = 0; i < 3; i++) g.fillRect(40, 175 + i*42, cw - 80 - i*24, 20);
      fitText(g, '←', 64, 330, '#cfe4ee', cw - 80, cw/2);
    });
    const afp = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.76), afMat);
    afp.position.set(0, 0.46, 0.075); afp.rotation.x = -0.13; af.add(afp);
    group.add(af);
    colliders.push({ x1: -2.62, z1: 0.5, x2: -2.08, z2: 1.0 });
  }

  /* تربيزة صغيرة + مجلات */
  box(0.55, 0.05, 0.55, woodMat, -1.55, 0.44, 2.10, true);
  for (const dx of [-0.22, 0.22]) for (const dz of [-0.22, 0.22]) cyl(0.018, 0.018, 0.44, 8, woodMat, -1.55 + dx, 0.22, 2.10 + dz);
  box(0.24, 0.012, 0.32, new THREE.MeshStandardMaterial({ color: 0xd8554f, roughness: 0.8 }), -1.60, 0.472, 2.05);
  box(0.24, 0.012, 0.32, new THREE.MeshStandardMaterial({ color: 0x4f7fae, roughness: 0.8 }), -1.52, 0.484, 2.12);
  /* تليفزيون على الحيطة الغربية */
  box(0.06, 0.72, 1.20, darkMat, -X + 0.06, 1.95, 1.60);
  const tvTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288;
    const g = c.getContext('2d');
    g.fillStyle = '#12303f'; g.fillRect(0, 0, 512, 288);
    g.fillStyle = '#2b6f9a'; g.fillRect(0, 0, 512, 46);
    g.fillStyle = '#eaf2f6'; g.font = 'bold 24px "Segoe UI",sans-serif'; g.fillText('HOSPITAL INFORMATION', 16, 31);
    g.fillStyle = '#9dc0d4'; for (let i = 0; i < 4; i++) g.fillRect(24, 70 + i*48, 300 - i*20, 26);
    g.fillStyle = '#3c6d88'; g.fillRect(352, 70, 136, 180);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35 });
  })();
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.64), tvTex);
  tv.position.set(-X + 0.10, 1.95, 1.60); tv.rotation.y = Math.PI/2; group.add(tv);
  /* موزّع مياه في الركن */
  box(0.34, 1.02, 0.36, new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.5 }), -5.45, 0.51, 3.95, true);
  box(0.30, 0.26, 0.30, new THREE.MeshStandardMaterial({ color: 0xbfd8e6, roughness: 0.35 }), -5.45, 1.16, 3.95);
  cyl(0.012, 0.012, 0.07, 8, darkMat, -5.56, 0.86, 3.80, 'z');
  cyl(0.012, 0.012, 0.07, 8, darkMat, -5.34, 0.86, 3.80, 'z');
  /* نبات */
  {
    cyl(0.19, 0.15, 0.38, 14, new THREE.MeshStandardMaterial({ color: 0xb9bcbb, roughness: 0.7 }), -4.55, 0.19, -3.6, null);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++){
      const a = i * Math.PI * 2 / 9;
      const lf = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62 + rnd()*0.3, 0.012), leafMat);
      lf.position.set(-4.55 + Math.cos(a)*0.10, 0.66, -3.6 + Math.sin(a)*0.10);
      lf.rotation.set(Math.cos(a)*0.30, -a, Math.sin(a)*0.34);
      group.add(lf);
    }
    colliders.push({ x1: -4.75, z1: -3.8, x2: -4.35, z2: -3.4 });
  }
  /* ساعة على الحيطة الشرقية */
  cyl(0.24, 0.24, 0.05, 24, whiteMat, X - 0.04, 2.30, 1.20, 'x');
  cyl(0.245, 0.245, 0.03, 24, darkMat, X - 0.02, 2.30, 1.20, 'x');
  box(0.012, 0.16, 0.012, darkMat, X - 0.06, 2.36, 1.20);
  box(0.012, 0.012, 0.11, darkMat, X - 0.06, 2.30, 1.26);
  /* كاميرا أمن في ركن السقف */
  box(0.14, 0.12, 0.20, whiteMat, X - 0.35, H - 0.22, Z - 0.35);
  cyl(0.045, 0.045, 0.05, 12, darkMat, X - 0.35, H - 0.24, Z - 0.47, 'z');
  /* لوحة مخرج فوق فتحة الممر المؤقت */
  const exitMat = plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#0f7a44'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'EXIT  •  مخرج', 62, ch/2, '#ffffff', cw - 60, cw/2);
  });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.31), exitMat);
  exitSign.position.set(COR_X, COR_H + 0.28, -Z + 0.06); group.add(exitSign);
  /* لوحة اتجاهات على الحيطة الشرقية جنب المدخل */
  const dirMat = plateMat(640, 400, (g, cw, ch) => {
    g.fillStyle = '#f7fafb'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#9fb3bd'; g.lineWidth = 5; g.strokeRect(8, 8, cw - 16, ch - 16);
    g.fillStyle = '#2f4a5a'; g.fillRect(0, 0, cw, 70);
    fitText(g, 'DIRECTIONS', 36, 35, '#f4f8fa', cw - 60, cw/2);
    const items = ['Wards 1 – 4   →', 'Wards 5 – 6   ←', 'Ward 7   →  Service corridor', 'Cafeteria   ↑', 'Staff Lounge  ↑'];
    items.forEach((s, i) => {
      g.fillStyle = i % 2 ? '#eef4f7' : '#e2ebf0'; g.fillRect(18, 92 + i*56, cw - 36, 46);
      g.fillStyle = '#2c3a42'; g.font = '26px "Segoe UI",sans-serif'; g.textAlign = 'left';
      g.fillText(s, 34, 122 + i*56);
    });
  });
  const dirSign = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.82), dirMat);
  dirSign.position.set(X - 0.06, 1.75, 3.30); dirSign.rotation.y = -Math.PI/2; group.add(dirSign);

  /* ---- ممر انتقال مؤقت ورا الاستقبال (مش المدخل الرئيسي — المستشفى الكبير ليه مدخله الخاص) ---- */
  const COR_L = 7.0;
  const corFloor = new THREE.Mesh(new THREE.PlaneGeometry(COR_W, COR_L), floorMat.clone());
  corFloor.material.map = floorTex.clone(); corFloor.material.map.needsUpdate = true;
  corFloor.material.map.repeat.set(COR_W / 2.4, COR_L / 2.4);
  corFloor.rotation.x = -Math.PI/2; corFloor.position.set(COR_X, 0.002, -Z - COR_L/2); group.add(corFloor);
  box(T, H, COR_L, wallMat, COR_X - COR_W/2 - T/2, H/2, -Z - COR_L/2, false);
  box(T, H, COR_L, wallMat, COR_X + COR_W/2 + T/2, H/2, -Z - COR_L/2, false);
  colliders.push({ x1: COR_X - COR_W/2 - 0.3, z1: -Z - COR_L, x2: COR_X - COR_W/2, z2: -Z });
  colliders.push({ x1: COR_X + COR_W/2, z1: -Z - COR_L, x2: COR_X + COR_W/2 + 0.3, z2: -Z });
  box(COR_W + T*2, 0.06, COR_L, ceilMat, COR_X, H - 0.03, -Z - COR_L/2, false);
  box(COR_W + T*2, H, T, wallMat, COR_X, H/2, -Z - COR_L - T/2, false);
  colliders.push({ x1: COR_X - COR_W/2, z1: -Z - COR_L - 0.3, x2: COR_X + COR_W/2, z2: -Z - COR_L });
  for (let i = 0; i < 3; i++){
    box(0.5, 0.03, 0.5, new THREE.MeshStandardMaterial({ color: 0xf6fbfd, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.6 }), COR_X, H - 0.07, -Z - 1.2 - i * 2.2, false);
  }
  const corLight = new THREE.PointLight(0xffffff, 0.85, 12, 1.6);
  corLight.position.set(COR_X, H - 0.35, -Z - 3.4); scene.add(corLight); lights.push(corLight);
  /* شريط الدهان + باب في آخر الكوريدور */
  for (const sx of [-1, 1]){
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(COR_L, 0.9), wallBand);
    bp.position.set(COR_X + sx * (COR_W/2 + 0.005), 0.45, -Z - COR_L/2);
    bp.rotation.y = -sx * Math.PI/2; group.add(bp);
  }
  /* باب غرفة على حيطة الكوريدور الشرقية — بيدي عمق للممر من اللوبي */
  {
    const dz = -Z - 4.6;
    box(0.05, 2.10, 0.95, new THREE.MeshStandardMaterial({ color: 0xdde3e6, roughness: 0.55 }), COR_X + COR_W/2 - 0.03, 1.05, dz, false);
    box(0.10, 0.06, 1.07, aluMat, COR_X + COR_W/2 - 0.05, 2.13, dz, false);
    box(0.10, 2.10, 0.06, aluMat, COR_X + COR_W/2 - 0.05, 1.05, dz - 0.50, false);
    box(0.10, 2.10, 0.06, aluMat, COR_X + COR_W/2 - 0.05, 1.05, dz + 0.50, false);
    box(0.10, 0.03, 0.10, chromeMat, COR_X + COR_W/2 - 0.12, 1.05, dz + 0.36, false);
  }
  {
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xdde3e6, roughness: 0.55 });
    box(1.00, 2.10, 0.05, doorMat, COR_X, 1.05, -Z - COR_L + 0.04, false);
    box(1.12, 0.06, 0.10, aluMat, COR_X, 2.13, -Z - COR_L + 0.05, false);
    box(0.06, 2.10, 0.10, aluMat, COR_X - 0.53, 1.05, -Z - COR_L + 0.05, false);
    box(0.06, 2.10, 0.10, aluMat, COR_X + 0.53, 1.05, -Z - COR_L + 0.05, false);
    box(0.10, 0.03, 0.10, chromeMat, COR_X + 0.38, 1.05, -Z - COR_L + 0.12, false);
    box(0.32, 0.42, 0.02, new THREE.MeshStandardMaterial({ color: 0xc7d2d8, roughness: 0.3, metalness: 0.2 }), COR_X, 1.62, -Z - COR_L + 0.07, false);
  }

  /* ---- إضاءة اللوبي: بانلات سقف ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.95, roughness: 0.5 });
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 3; iz++){
    box(1.20, 0.04, 0.60, panelMat, -4.5 + ix * 3.0, H - 0.05, -3.0 + iz * 3.0, false);
  }
  const l1 = new THREE.PointLight(0xffffff, 1.55, 20, 1.6); l1.position.set(-2.8, H - 0.35, 0.4); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xffffff, 1.55, 20, 1.6); l2.position.set(2.8, H - 0.35, 0.4); scene.add(l2); lights.push(l2);
  const l3 = new THREE.PointLight(0xffffff, 1.15, 18, 1.6); l3.position.set(0, H - 0.35, -3.0); scene.add(l3); lights.push(l3);
  const spill = new THREE.PointLight(0xfff2dd, 1.30, 12, 1.7); spill.position.set(0, 1.9, Z - 0.9); scene.add(spill); lights.push(spill);
  const amb = new THREE.AmbientLight(0xe6eef4, 0.33); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xf2f7fb, 0x9aa2a6, 0.24); scene.add(hemi);

  return {
    def: { id: roomDef.id, room: 'lobby', cleanScene: true, fog: { color: 0xa9bccd, density: 0 }, spawn: { x: 0, z: Z - 1.6, yaw: 0, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'lobby', roomDef, shadowLight: null, group, time: 0,
    update(dt){
      this.time += dt;
      /* الأبواب بتفتح لوحدها لما حد يقرب */
      const g2 = (typeof window !== 'undefined') ? window.__game : null;
      const pl = g2 && g2.player ? g2.player.pos : null;
      const dz = pl ? Math.abs(pl.z - Z) : 99;
      const dx = pl ? Math.abs(pl.x) : 99;
      const near = (dz < 3.6 && dx < 3.2) ? 1 : 0;
      this._doorOpen = (this._doorOpen === undefined) ? 0 : this._doorOpen;
      this._doorOpen += (near - this._doorOpen) * Math.min(1, dt * 3.2);
      for (const leaf of doorLeaves){
        leaf.position.x = leaf.userData.baseX + leaf.userData.dir * this._doorOpen * 1.10;
      }
    },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ---------- أوضة عرض صالة الموظفين: ٦ × ٥ م ---------- */
async function buildStaffLounge({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 6, D = 5, H = 3.0, T = 0.20;
  const X = W / 2, Z = D / 2;                        // 3 , 2.5
  const rnd = (() => { let s = 4231; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* بلاط ٦٠×٦٠ */
  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 209 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
      for (let k = 0; k < 4; k++){
        g.fillStyle = 'rgba(150,160,166,' + (0.03 + rnd()*0.05).toFixed(2) + ')';
        g.beginPath(); g.ellipse(ix*PX + rnd()*PX, iy*PX + rnd()*PX, 12 + rnd()*60, 8 + rnd()*40, rnd()*3, 0, Math.PI*2); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.93 });
  const wallBand = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.7 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2, envMapIntensity: 1.1 });
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.35, metalness: 0.02 });
  const greyMat = new THREE.MeshStandardMaterial({ color: 0xc9d0d4, roughness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb98f5e, roughness: 0.6 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.62 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x8d9aa4, roughness: 0.95 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x9fa9b1, roughness: 0.95 });
  const fabricBeige = new THREE.MeshStandardMaterial({ color: 0xcfc3ae, roughness: 0.95 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.05 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx, fontFam) => {
    let f = px;
    const fam = fontFam || '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };

  /* أرضية و سقف */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* الأبواب و الفتحات */
  const DOOR_W = 1.00, DOOR_H = 2.10, DOOR_X = -1.55;   // باب على الحيطة الجنوبية
  const WIN_W = 2.40, WIN_Y0 = 0.95, WIN_H = 1.30;      // شباك على الحيطة الشمالية

  /* شمال: شباك */
  {
    const side = (X - WIN_W/2);
    box(side, H, T, wallMat, -(WIN_W/2 + side/2), H/2, -Z - T/2, false);
    box(side, H, T, wallMat,  (WIN_W/2 + side/2), H/2, -Z - T/2, false);
    box(WIN_W, WIN_Y0, T, wallMat, 0, WIN_Y0/2, -Z - T/2, false);
    box(WIN_W, H - (WIN_Y0 + WIN_H), T, wallMat, 0, (WIN_Y0 + WIN_H) + (H - (WIN_Y0 + WIN_H))/2, -Z - T/2, false);
    colliders.push({ x1: -X, z1: -Z - 0.5, x2: X, z2: -Z });
    /* إطار الشباك + زجاج */
    const fr = aluMat;
    box(WIN_W + 0.12, 0.07, 0.12, fr, 0, WIN_Y0 + WIN_H + 0.03, -Z - 0.02, false);
    box(WIN_W + 0.12, 0.07, 0.12, fr, 0, WIN_Y0 - 0.03, -Z - 0.02, false);
    box(0.07, WIN_H + 0.12, 0.12, fr, -WIN_W/2 - 0.03, WIN_Y0 + WIN_H/2, -Z - 0.02, false);
    box(0.07, WIN_H + 0.12, 0.12, fr,  WIN_W/2 + 0.03, WIN_Y0 + WIN_H/2, -Z - 0.02, false);
    box(0.05, WIN_H, 0.09, fr, 0, WIN_Y0 + WIN_H/2, -Z - 0.02, false);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(WIN_W, WIN_H, 0.012),
      new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, envMapIntensity: 1.2 }));
    gl.position.set(0, WIN_Y0 + WIN_H/2, -Z - 0.02); group.add(gl);
    box(WIN_W + 0.30, 0.05, 0.34, whiteMat, 0, WIN_Y0 - 0.10, -Z + 0.14, false);   // حرف الشباك
    /* ستاير على الجناب */
    for (const sx of [-1, 1]){
      const cur = new THREE.Mesh(new THREE.BoxGeometry(0.42, WIN_H + 0.34, 0.10),
        new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 1 }));
      cur.position.set(sx * (WIN_W/2 + 0.14), WIN_Y0 + WIN_H/2 + 0.06, -Z + 0.12); group.add(cur);
    }
    cyl(0.016, 0.016, WIN_W + 1.0, 10, chromeMat, 0, WIN_Y0 + WIN_H + 0.20, -Z + 0.12, 'x');
    /* الخارج: رصيف + سماء + مبنى */
    const pav = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.MeshStandardMaterial({ color: 0x9fa6a9, roughness: 0.9 }));
    pav.rotation.x = -Math.PI / 2; pav.position.set(0, -0.02, -Z - 24); group.add(pav);
    const skyTex = (() => {
      const c = document.createElement('canvas'); c.width = 32; c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, '#7fa9cd'); grd.addColorStop(0.6, '#c3d8e6'); grd.addColorStop(1, '#e8ecec');
      g.fillStyle = grd; g.fillRect(0, 0, 32, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 44), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.DoubleSide }));
    sky.position.set(0, 12, -Z - 52); group.add(sky);
    box(11, 7, 8, new THREE.MeshStandardMaterial({ color: 0xc4ced4, roughness: 0.9 }), -7, 3.5, -Z - 26, false);
    box(9, 10, 8, new THREE.MeshStandardMaterial({ color: 0xccd5da, roughness: 0.9 }), 8, 5, -Z - 30, false);
    box(14, 5, 8, new THREE.MeshStandardMaterial({ color: 0xd0d8dc, roughness: 0.9 }), 1, 2.5, -Z - 34, false);
    const sun = new THREE.DirectionalLight(0xfff4e2, 1.15);
    sun.position.set(-2, 9, -Z - 8); sun.target.position.set(0, 1, 0);
    scene.add(sun); scene.add(sun.target); lights.push(sun);
    const skyFill = new THREE.HemisphereLight(0xdfeaf4, 0x8d9498, 0.30); scene.add(skyFill); lights.push(skyFill);
  }
  /* جنوب: باب */
  {
    const lw = (DOOR_X - DOOR_W/2) + X;
    box(lw, H, T, wallMat, (-X + (DOOR_X - DOOR_W/2))/2, H/2, Z + T/2, false);
    const rw = X - (DOOR_X + DOOR_W/2);
    box(rw, H, T, wallMat, (X + (DOOR_X + DOOR_W/2))/2, H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, DOOR_X, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: DOOR_X - DOOR_W/2, z2: Z + 0.5 });
    colliders.push({ x1: DOOR_X + DOOR_W/2, z1: Z, x2: X, z2: Z + 0.5 });
    /* الباب نفسه + إطار */
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.6 });
    box(DOOR_W - 0.06, DOOR_H - 0.02, 0.05, doorMat, DOOR_X, DOOR_H/2, Z + 0.06, false);
    box(0.06, DOOR_H, 0.12, aluMat, DOOR_X - DOOR_W/2, DOOR_H/2, Z + 0.04, false);
    box(0.06, DOOR_H, 0.12, aluMat, DOOR_X + DOOR_W/2, DOOR_H/2, Z + 0.04, false);
    box(DOOR_W + 0.12, 0.06, 0.12, aluMat, DOOR_X, DOOR_H + 0.02, Z + 0.04, false);
    box(0.10, 0.03, 0.10, chromeMat, DOOR_X + 0.34, 1.02, Z - 0.02, false);
    /* لوحة الباب */
    const pMat = plateMat(512, 160, (g, cw, ch) => {
      g.fillStyle = '#2f4a5a'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'صالة الموظفين', 56, 52, '#eef6f9', cw - 40, cw/2);
      fitText(g, 'STAFF LOUNGE', 34, 112, '#bcd3de', cw - 60, cw/2);
    });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.20), pMat);
    pl.position.set(DOOR_X, 1.62, Z + 0.035); pl.rotation.y = Math.PI; group.add(pl);
  }
  /* شرق و غرب */
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X - 0.5, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.5, z2: Z });
  /* شريط الدهان */
  for (const [w, x, z, rot] of [[W, 0, -Z + 0.012, 0], [W, 0, Z - 0.012, Math.PI], [D, -X + 0.012, 0, Math.PI/2], [D, X - 0.012, 0, -Math.PI/2]]){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.85), wallBand);
    m.position.set(x, 0.425, z); m.rotation.y = rot; group.add(m);
  }

  /* ---- صوفا L في الركن الغربي/الجنوبي ---- */
  {
    const seatH = 0.42, seatD = 0.85;
    /* الضلع الطويل على الحيطة الغربية */
    box(seatD, 0.16, 2.30, sofaMat, -X + seatD/2 + 0.02, seatH, -0.35, true);
    box(0.20, 0.62, 2.30, sofaMat, -X + 0.10, 0.60, -0.35, false);          // ظهر
    box(seatD, 0.30, 0.22, sofaMat, -X + seatD/2 + 0.02, 0.55, -1.50, false);
    /* الضلع القصير على الحيطة الجنوبية */
    box(1.35, 0.16, seatD, sofaMat, -2.28, seatH, Z - seatD/2 - 0.02, true);
    box(1.35, 0.62, 0.20, sofaMat, -2.28, 0.60, Z - 0.10, false);
    /* كرسي مسند + مخدات */
    box(0.42, 0.12, 0.42, fabricBeige, -2.62, 0.52, -0.95, false);
    box(0.42, 0.12, 0.42, fabricBeige, -2.62, 0.52, 0.25, false);
    /* أرجل */
    for (const dz of [-1.45, 0.72]) for (const dx of [-2.85, -2.25]){
      cyl(0.025, 0.025, 0.16, 8, woodDark, dx, 0.08, dz);
    }
    colliders.push({ x1: -X, z1: -1.55, x2: -X + 0.95, z2: 0.85 });
    colliders.push({ x1: -3.0, z1: 1.35, x2: -1.55, z2: Z });
  }
  /* ---- تربيزة قهوة ---- */
  {
    box(1.05, 0.05, 0.58, woodMat, -1.85, 0.42, 0.55, false);
    box(1.05, 0.03, 0.58, woodDark, -1.85, 0.38, 0.55, false);
    for (const dx of [-0.44, 0.44]) for (const dz of [-0.22, 0.22]) cyl(0.022, 0.022, 0.40, 8, woodDark, -1.85 + dx, 0.20, 0.55 + dz);
    box(0.26, 0.02, 0.20, new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.6 }), -2.05, 0.46, 0.50);
    box(0.20, 0.09, 0.15, new THREE.MeshStandardMaterial({ color: 0x3f6b8a, roughness: 0.8 }), -1.62, 0.50, 0.62);
    colliders.push({ x1: -2.40, z1: 0.24, x2: -1.30, z2: 0.86 });
  }
  /* ---- كرسيين مقابليين ---- */
  const armchair = (x, z, rotY, mat) => {
    const g2 = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.60), mat); seat.position.y = 0.42; g2.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.50, 0.14), mat); back.position.set(0, 0.66, -0.24); back.rotation.x = -0.08; g2.add(back);
    for (const sx of [-1, 1]){
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.58), mat); arm.position.set(sx*0.30, 0.53, 0.0); g2.add(arm);
    }
    for (const sx of [-0.24, 0.24]) for (const sz of [-0.22, 0.22]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), woodDark);
      leg.position.set(sx, 0.17, sz); g2.add(leg);
    }
    g2.position.set(x, 0, z); g2.rotation.y = rotY; group.add(g2);
    colliders.push({ x1: x - 0.38, z1: z - 0.36, x2: x + 0.38, z2: z + 0.36 });
    return g2;
  };
  armchair(-0.75, -0.55, -Math.PI/2, chairMat);
  armchair(-0.75, 1.15, -Math.PI/2, chairMat);

  /* ---- تليفزيون على الحيطة الشرقية ---- */
  {
    box(0.05, 0.74, 1.24, darkMat, X - 0.05, 1.55, -0.30, false);
    const tvTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 288;
      const g = c.getContext('2d');
      g.fillStyle = '#16303d'; g.fillRect(0, 0, 512, 288);
      g.fillStyle = '#2b6f9a'; g.fillRect(0, 0, 512, 42);
      g.fillStyle = '#eaf2f6'; g.font = 'bold 22px "Segoe UI",sans-serif'; g.fillText('STAFF NOTICE', 16, 29);
      g.fillStyle = '#9dc0d4'; for (let i = 0; i < 4; i++) g.fillRect(24, 66 + i*46, 300 - i*18, 24);
      g.fillStyle = '#3c6d88'; g.fillRect(352, 66, 136, 176);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.35 });
    })();
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.64), tvTex);
    scr.position.set(X - 0.08, 1.55, -0.30); scr.rotation.y = -Math.PI/2; group.add(scr);
    /* وحدة تحت التليفزيون */
    box(0.42, 0.50, 1.60, woodMat, X - 0.24, 0.25, -0.30, true);
    box(0.44, 0.04, 1.64, woodDark, X - 0.24, 0.52, -0.30, false);
  }

  /* ---- مطبخ صغير على الحيطة الشمالية (شرق) ---- */
  {
    const kz = -Z + 0.32;
    box(2.40, 0.90, 0.62, whiteMat, 1.60, 0.45, kz, true);
    box(2.46, 0.05, 0.66, new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.35 }), 1.60, 0.925, kz, false);
    /* أدراج */
    for (let i = 0; i < 3; i++) box(0.72, 0.26, 0.02, greyMat, 0.72 + i*0.82, 0.62, kz + 0.32, false);
    for (let i = 0; i < 3; i++) box(0.14, 0.02, 0.03, chromeMat, 0.72 + i*0.82, 0.62, kz + 0.34, false);
    /* حوض صغير */
    box(0.46, 0.03, 0.34, chromeMat, 0.55, 0.945, kz, false);
    cyl(0.018, 0.018, 0.24, 8, chromeMat, 0.55, 1.06, kz - 0.12);
    /* دواليب فوق */
    box(2.40, 0.72, 0.34, whiteMat, 1.60, 1.98, kz - 0.14, false);
    box(2.44, 0.03, 0.36, greyMat, 1.60, 1.61, kz - 0.14, false);
    for (let i = 0; i < 3; i++) box(0.02, 0.60, 0.02, chromeMat, 0.80 + i*0.80, 1.98, kz + 0.03, false);
    /* تلاجة */
    box(0.62, 1.62, 0.60, new THREE.MeshStandardMaterial({ color: 0xe8edf0, roughness: 0.35, metalness: 0.15 }), 2.72, 0.81, kz, true);
    box(0.60, 0.02, 0.02, greyMat, 2.72, 1.05, kz + 0.31, false);
    box(0.04, 0.40, 0.03, chromeMat, 2.44, 1.25, kz + 0.32, false);
    /* ماكينة قهوة + كاتل + أكواب */
    box(0.30, 0.36, 0.28, darkMat, 1.95, 1.13, kz - 0.06, false);
    box(0.26, 0.06, 0.20, new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.6, roughness: 0.3 }), 1.95, 0.98, kz + 0.02, false);
    cyl(0.075, 0.065, 0.20, 14, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.4 }), 1.35, 1.05, kz - 0.02);
    for (let i = 0; i < 4; i++) cyl(0.038, 0.032, 0.09, 12, whiteMat, 0.95 + i*0.11, 1.00, kz + 0.10);
    /* موزّع مياه في الركن */
    box(0.34, 1.02, 0.36, new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.5 }), 0.02, 0.51, -1.95, true);
    box(0.30, 0.26, 0.30, new THREE.MeshStandardMaterial({ color: 0xbfd8e6, roughness: 0.35 }), 0.02, 1.16, -1.95);
  }

  /* ---- تربيزة سفرة ٤ كراسي ---- */
  {
    const tx = 1.55, tz = 0.95;
    box(1.10, 0.05, 0.76, woodMat, tx, 0.74, tz, false);
    for (const dx of [-0.46, 0.46]) for (const dz of [-0.30, 0.30]) cyl(0.026, 0.026, 0.72, 8, woodDark, tx + dx, 0.36, tz + dz);
    box(0.22, 0.02, 0.16, new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.6 }), tx - 0.18, 0.78, tz);
    const dchair = (x, z, rotY) => {
      const g2 = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), woodMat); seat.position.y = 0.45; g2.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.40, 0.05), woodMat); back.position.set(0, 0.66, -0.19); g2.add(back);
      for (const sx of [-0.17, 0.17]) for (const sz of [-0.17, 0.17]){
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), woodDark);
        leg.position.set(sx, 0.22, sz); g2.add(leg);
      }
      g2.position.set(x, 0, z); g2.rotation.y = rotY; group.add(g2);
      colliders.push({ x1: x - 0.26, z1: z - 0.26, x2: x + 0.26, z2: z + 0.26 });
    };
    dchair(tx, tz - 0.66, 0);
    dchair(tx, tz + 0.66, Math.PI);
    dchair(tx - 0.80, tz, Math.PI/2);
    dchair(tx + 0.80, tz, -Math.PI/2);
    colliders.push({ x1: tx - 0.60, z1: tz - 0.42, x2: tx + 0.60, z2: tz + 0.42 });
  }

  /* ---- مكتبة + لوحة إعلانات + شماعة + نبات + سلة ---- */
  {
    /* مكتبة على الحيطة الشرقية (جنوب) */
    const bz = 1.90;
    box(0.04, 1.70, 1.00, woodMat, X - 0.02, 0.85, bz, false);          // ضهر المكتبة
    for (const sz of [-1, 1]) box(0.34, 1.70, 0.04, woodMat, X - 0.19, 0.85, bz + sz*0.48, false);
    box(0.34, 0.04, 1.00, woodMat, X - 0.19, 1.68, bz, false);
    box(0.34, 0.04, 1.00, woodMat, X - 0.19, 0.03, bz, false);
    colliders.push({ x1: X - 0.36, z1: bz - 0.50, x2: X, z2: bz + 0.50 });
    for (let i = 0; i < 4; i++) box(0.30, 0.03, 0.94, woodDark, X - 0.19, 0.28 + i*0.42, bz, false);
    for (let i = 0; i < 12; i++){
      const bw = 0.03 + rnd()*0.02, bh = 0.20 + rnd()*0.07;
      box(0.24, bh, bw, new THREE.MeshStandardMaterial({ color: [0x9a4f43, 0x3f5f7a, 0x6b7f52, 0xb08a4a][i % 4], roughness: 0.85 }),
          X - 0.22, 0.30 + (i % 3) * 0.42 + bh/2, bz - 0.42 + Math.floor(i/3) * 0.28, false);
    }
    /* لوحة إعلانات على الحيطة الجنوبية (يمين الباب) */
    const nbMat = plateMat(640, 460, (g, cw, ch) => {
      g.fillStyle = '#efe9dc'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#2f4a5a'; g.fillRect(0, 0, cw, 64);
      fitText(g, 'STAFF NOTICE BOARD', 34, 34, '#eef6f9', cw - 40, cw/2);
      const cols = ['#c9dbe6', '#e8d9b8', '#d6e2c8'];
      for (let i = 0; i < 6; i++){
        g.fillStyle = cols[i % 3];
        g.fillRect(30 + (i % 3) * 200, 96 + Math.floor(i/3) * 170, 170, 140);
        g.fillStyle = 'rgba(60,80,92,.45)';
        for (let k = 0; k < 5; k++) g.fillRect(44 + (i % 3) * 200, 120 + Math.floor(i/3) * 170 + k*20, 140 - k*8, 8);
      }
    });
    box(1.10, 0.80, 0.04, new THREE.MeshStandardMaterial({ color: 0x9a7d55, roughness: 0.7 }), 1.35, 1.55, Z - 0.04, false);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.72), nbMat);
    nb.position.set(1.35, 1.55, Z - 0.062); nb.rotation.y = Math.PI; group.add(nb);
    /* ساعة */
    cyl(0.20, 0.20, 0.04, 24, whiteMat, 2.30, 2.30, Z - 0.04, 'z');
    cyl(0.205, 0.205, 0.02, 24, darkMat, 2.30, 2.30, Z - 0.015, 'z');
    /* شماعة قريبة من الباب */
    cyl(0.022, 0.022, 1.70, 10, woodDark, -0.55, 0.85, Z - 0.35);
    for (const a of [0, 2.1, 4.2]){
      const h = cyl(0.014, 0.014, 0.22, 8, woodDark, -0.55 + Math.cos(a)*0.10, 1.62, Z - 0.35 + Math.sin(a)*0.10);
      h.rotation.z = Math.cos(a) * 0.9; h.rotation.x = Math.sin(a) * 0.9;
    }
    colliders.push({ x1: -0.68, z1: Z - 0.48, x2: -0.42, z2: Z - 0.22 });
    /* نبات في الركن الجنوبي الشرقي */
    cyl(0.17, 0.13, 0.34, 14, new THREE.MeshStandardMaterial({ color: 0xb9bcbb, roughness: 0.7 }), 2.45, 0.17, Z - 0.55);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++){
      const a = i * Math.PI * 2 / 8;
      const lf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52 + rnd()*0.24, 0.012), leafMat);
      lf.position.set(2.45 + Math.cos(a)*0.09, 0.58, Z - 0.55 + Math.sin(a)*0.09);
      lf.rotation.set(Math.cos(a)*0.32, -a, Math.sin(a)*0.36);
      group.add(lf);
    }
    /* سلة */
    cyl(0.16, 0.13, 0.34, 14, new THREE.MeshStandardMaterial({ color: 0x8b9499, roughness: 0.8 }), 0.45, 0.17, -1.85);
  }

  /* ---- سقف: ٦ بانلات LED ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.95, roughness: 0.5 });
  for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 3; iz++){
    box(1.10, 0.04, 0.55, panelMat, -1.35 + ix * 2.7, H - 0.05, -1.6 + iz * 1.6, false);
  }
  const l1 = new THREE.PointLight(0xfff3e2, 1.35, 12, 1.6); l1.position.set(-1.4, H - 0.35, 0.3); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 1.20, 12, 1.6); l2.position.set(1.5, H - 0.35, -0.9); scene.add(l2); lights.push(l2);
  const amb = new THREE.AmbientLight(0xf0ece4, 0.34); scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xf6f2ea, 0x9aa2a6, 0.22); scene.add(hemi);

  return {
    def: { id: roomDef.id, room: 'stafflounge', cleanScene: true, fog: { color: 0xb9c4cc, density: 0 }, spawn: { x: -1.4, z: Z - 0.9, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'stafflounge', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb); scene.remove(hemi);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ================= السطح — أوضة ٢٦ ================= */
async function buildRooftop({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xc9d8e4);
  scene.fog = new THREE.Fog(0xc9d8e4, 55, 230);
  const colliders = [], lights = [];
  const W = 26, D = 20, H = 3.0;
  const X = W / 2, Z = D / 2;                        // 13 , 10
  const rnd = (() => { let s = 9713; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = false; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const foliage = (cx, cy, cz, rad, n, sc) => {
    const geos = [new THREE.IcosahedronGeometry(0.30, 0), new THREE.IcosahedronGeometry(0.22, 0), new THREE.IcosahedronGeometry(0.15, 0)];
    const mats = [new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.95, flatShading: true }),
                  new THREE.MeshStandardMaterial({ color: 0x527f56, roughness: 0.95, flatShading: true }),
                  new THREE.MeshStandardMaterial({ color: 0x2f5438, roughness: 0.95, flatShading: true })];
    for (let i = 0; i < n; i++){
      const a = rnd() * Math.PI * 2, r = rnd() * rad;
      const m = new THREE.Mesh(geos[i % 3], mats[i % 3]);
      const sc2 = sc * (0.75 + rnd() * 0.6);
      m.position.set(cx + Math.cos(a) * r, cy + (rnd() - 0.3) * rad * 0.9, cz + Math.sin(a) * r);
      m.scale.set(sc2, sc2 * 0.8, sc2); m.rotation.set(rnd(), rnd() * 3, rnd());
      group.add(m);
    }
  };
  const shadowPatch = (w, d, x, z, op) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: 0x2b3033, transparent: true, opacity: op || 0.13, depthWrite: false }));
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.006, z); group.add(p);
  };

  /* ---------- مواد ---------- */
  const concMat  = new THREE.MeshStandardMaterial({ color: 0xb6babb, roughness: 0.93 });
  const concDark = new THREE.MeshStandardMaterial({ color: 0x9aa0a1, roughness: 0.9 });
  const concEdge = new THREE.MeshStandardMaterial({ color: 0xa8adae, roughness: 0.88 });
  const metal    = new THREE.MeshStandardMaterial({ color: 0xbcc3c7, metalness: 0.72, roughness: 0.33, envMapIntensity: 1.0 });
  const metalMid = new THREE.MeshStandardMaterial({ color: 0x8f979b, metalness: 0.6, roughness: 0.42 });
  const metalDark= new THREE.MeshStandardMaterial({ color: 0x646c70, metalness: 0.5, roughness: 0.5 });
  const whiteMet = new THREE.MeshStandardMaterial({ color: 0xdde3e6, metalness: 0.45, roughness: 0.42 });
  const paintWh  = new THREE.MeshStandardMaterial({ color: 0xe6ebed, roughness: 0.75 });
  const paintYl  = new THREE.MeshStandardMaterial({ color: 0xe0bb36, roughness: 0.75 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.9, side: THREE.DoubleSide });
  const greenDark= new THREE.MeshStandardMaterial({ color: 0x2f5537, roughness: 0.92 });
  const soilMat  = new THREE.MeshStandardMaterial({ color: 0x4a3d31, roughness: 1 });
  const fabricMat= new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 1, side: THREE.DoubleSide });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xb08a5e, roughness: 0.65 });
  const doorMat  = new THREE.MeshStandardMaterial({ color: 0x5d6a70, metalness: 0.4, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xd8e8f0, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 1.2 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.02 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx, fam) => {
    let f = px; const fontFam = fam || '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fontFam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fontFam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  /* لوحة معدنية: عنوان عربي + سطر إنجليزي */
  const plate = (ar, en, w, h) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#e9edef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = '#1d2a31'; g.fillRect(0, 0, cw, 8);
    fitText(g, ar, 62, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 40, 118, '#4d5c63', cw - 40, cw / 2);
  });
  const signBoard = (mat, w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; group.add(m); return m;
  };

  /* ---------- أرضية السطح العازلة ---------- */
  const floorTex = (() => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#a9aeaf'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++){
      const v = 158 + Math.round(rnd() * 26);
      g.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 3) + ',0.5)';
      g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 5);
    }
    g.strokeStyle = 'rgba(120,128,130,0.55)'; g.lineWidth = 3;
    for (let i = 0; i <= S; i += 128){
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 4, D / 4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.04, envMapIntensity: 0.5 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);

  /* ---------- المبني تحت السطح + المدينة + السما ---------- */
  {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc3c9cc, roughness: 0.9 });
    box(W - 1.2, 26, D - 1.2, bodyMat, 0, -13.2, 0, false);          // كتلة المبني
    box(W + 0.3, 0.42, D + 0.3, concEdge, 0, -0.21, 0, false);        // بلاطة السطح
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x8d9598, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -26; group.add(ground);
    /* مباني المدينة البعيدة */
    const cityCols = [0xb8c2c8, 0xa9b4bb, 0xc6cfd4, 0x9fa9b0];
    /* شبابيك المباني البعيدة — تكستشر واحد مشترك */
    const cityTex = (() => {
      const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d');
      g.fillStyle = '#d9e0e4'; g.fillRect(0, 0, S, S);
      for (let y = 4; y < S; y += 8) for (let x = 4; x < S; x += 8){
        const v = 176 + Math.round(rnd() * 40);
        g.fillStyle = 'rgb(' + (v - 10) + ',' + (v - 4) + ',' + v + ')';
        g.fillRect(x, y, 5, 4);
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const cityMats = cityCols.map((col, i) => {
      const t = cityTex.clone(); t.needsUpdate = true; t.repeat.set(2 + i, 3 + i);
      return new THREE.MeshStandardMaterial({ color: col, map: t, roughness: 0.95, emissive: 0x2a3136, emissiveIntensity: 0.35 });
    });
    for (let i = 0; i < 34; i++){
      const a = (i / 34) * Math.PI * 2 + 0.12;
      const rad = 78 + rnd() * 95;
      const bw = 10 + rnd() * 18, bd = 10 + rnd() * 18, bh = 32 + rnd() * 58;
      box(bw, bh, bd, cityMats[i % 4], Math.cos(a) * rad, -26 + bh / 2, Math.sin(a) * rad, false);
    }
    /* قبة سما */
    const skyTex = (() => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0.00, '#4a80bb'); grd.addColorStop(0.42, '#7fabd4');
      grd.addColorStop(0.70, '#a9c3d8'); grd.addColorStop(1.00, '#cdd9e0');
      g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(170, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
    dome.position.y = -6; group.add(dome);
  }

  /* ---------- الحرف: بوزار خرسانة + درابزين معدني ---------- */
  const CURB = 0.34, RAIL = 1.02;
  {
    const sides = [
      { w: W, d: 0.28, x: 0, z: -Z + 0.14 },
      { w: W, d: 0.28, x: 0, z:  Z - 0.14 },
      { w: 0.28, d: D, x: -X + 0.14, z: 0 },
      { w: 0.28, d: D, x:  X - 0.14, z: 0 },
    ];
    for (const s of sides){
      box(s.w, CURB, s.d, concEdge, s.x, CURB / 2, s.z, false);
      box(s.w + 0.02, 0.06, s.d + 0.02, concDark, s.x, CURB + 0.03, s.z, false);
      /* ٣ قضبان أفقية */
      const horiz = s.w > s.d;
      for (let i = 0; i < 3; i++){
        const y = CURB + 0.30 + i * 0.33;
        if (horiz) box(s.w, 0.045, 0.045, metal, s.x, y, s.z, false);
        else box(0.045, 0.045, s.d, metal, s.x, y, s.z, false);
      }
      /* قوائم كل ٢ م */
      const len = horiz ? s.w : s.d, n = Math.round(len / 2);
      for (let i = 0; i <= n; i++){
        const t = -len / 2 + (len * i) / n;
        if (horiz) box(0.05, RAIL, 0.05, metalMid, s.x + t, CURB + RAIL / 2, s.z, false);
        else box(0.05, RAIL, 0.05, metalMid, s.x, CURB + RAIL / 2, s.z + t, false);
      }
    }
    /* حواجز منع الاقتراب من الحرف */
    colliders.push({ x1: -X, z1: -Z, x2: X, z2: -Z + 0.3 });
    colliders.push({ x1: -X, z1: Z - 0.3, x2: X, z2: Z });
    colliders.push({ x1: -X, z1: -Z, x2: -X + 0.3, z2: Z });
    colliders.push({ x1: X - 0.3, z1: -Z, x2: X, z2: Z });
  }

  /* ---------- بيت السلم + باب الوصول + مخرج الطوارئ ---------- */
  {
    const sx = -1.6, sz = Z - 1.8, bw = 4.0, bd = 2.8, bh = 2.9;
    box(bw, bh, bd, concMat, sx, bh / 2, sz, true);
    box(bw + 0.24, 0.18, bd + 0.24, concDark, sx, bh + 0.09, sz, false);
    /* باب معدني على الوش الشمالي */
    const dw = 1.05, dh = 2.15, dz = sz - bd / 2 - 0.03;
    box(dw + 0.16, dh + 0.10, 0.08, metalDark, sx, (dh + 0.10) / 2, dz, false);
    box(dw, dh, 0.07, doorMat, sx, dh / 2, dz - 0.04, false);
    box(0.05, 0.16, 0.05, metal, sx - dw / 2 + 0.12, 1.02, dz - 0.10, false);   // أكرة
    box(dw, 0.30, 0.05, metalDark, sx, dh + 0.22, dz - 0.05, false);            // فتحة تهوية
    signBoard(plate('مدخل السطح', 'ROOF ACCESS', 1.6, 0.5), 1.30, 0.40, sx, dh + 0.62, dz - 0.02);
    /* لوحة مخرج طوارئ خضرا */
    const exMat = plateMat(256, 96, (g, cw, ch) => {
      g.fillStyle = '#137a45'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#0d5c33'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      fitText(g, 'مخرج طوارئ', 40, 34, '#ffffff', cw - 30, cw / 2);
      fitText(g, 'EMERGENCY EXIT', 26, 72, '#d9f2e4', cw - 30, cw / 2);
    });
    signBoard(exMat, 1.10, 0.34, sx + 0.05, dh + 1.02, dz - 0.02);
    /* فتحة سلم داخلية مقفولة — شكل فتحة مش حيطة */
    box(0.9, 0.06, 0.06, metalMid, sx + 1.55, 1.05, dz - 0.02, false);
  }

  /* ---------- بيت ماكينة الأسانسير ---------- */
  {
    const ex = 2.5, ez = Z - 1.8, ew = 3.6, ed = 2.8, eh = 2.7;
    box(ew, eh, ed, concMat, ex, eh / 2, ez, true);
    box(ew + 0.22, 0.16, ed + 0.22, concDark, ex, eh + 0.08, ez, false);
    /* شبكة تهوية */
    for (let i = 0; i < 6; i++) box(ew * 0.7, 0.05, 0.05, metalMid, ex, 1.25 + i * 0.16, ez - ed / 2 - 0.03, false);
    box(ew * 0.72, 0.9, 0.04, metalDark, ex, 1.6, ez - ed / 2 - 0.02, false);
    signBoard(plate('ماكينة الأسانسير', 'ELEVATOR MACHINE ROOM', 1.7, 0.52), 1.35, 0.42, ex, eh - 0.42, ez - ed / 2 - 0.04);
  }

  /* ---------- مشايات الصيانة + شبكة الصرف ---------- */
  {
    const paint = (w, d, x, z, mat) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); group.add(m);
    };
    paint(0.12, 9.4, -3.2, 1.2, paintWh);          // مشاية شمال-جنوب
    paint(9.6, 0.12, -8.0, 3.1, paintWh);          // مشاية شرق-غرب
    paint(11.0, 0.12, 3.4, -0.6, paintWh);
    /* أسهم اتجاه */
    for (const z of [5.6, 1.2, -3.2]) paint(0.5, 0.16, -3.2, z, paintYl);
    /* قنوات صرف على الحرف */
    box(W - 1.0, 0.03, 0.22, concDark, 0, 0.014, -Z + 0.9, false);
    box(0.22, 0.03, D - 1.0, concDark, X - 0.9, 0.014, 0, false);
    box(0.22, 0.03, D - 1.0, concDark, -X + 0.9, 0.014, 0, false);
    /* مصافي */
    for (const p of [[-8.5, -Z + 0.9], [-1.0, -Z + 0.9], [6.5, -Z + 0.9], [X - 0.9, -4.5], [X - 0.9, 4.0], [-X + 0.9, 5.5], [-X + 0.9, -3.0]]){
      box(0.44, 0.05, 0.44, metalDark, p[0], 0.02, p[1], false);
      for (let i = 0; i < 4; i++) box(0.36, 0.02, 0.03, metalMid, p[0], 0.045, p[1] - 0.15 + i * 0.10, false);
    }
  }

  /* ---------- منطقة التكييف و التهوية ---------- */
  {
    const zc = -Z + 3.4;      // مركز المنطقة على المحور z
    /* لوحة تعريف المنطقة */
    const post = (x, z) => { box(0.08, 2.0, 0.08, metalMid, x, 1.0, z, false); };
    post(-6.9, zc + 3.0); post(-5.1, zc + 3.0);
    box(1.90, 0.05, 0.05, metalMid, -6.0, 1.72, zc + 3.0, false);
    signBoard(plate('التكييف و التهوية', 'HVAC & VENTILATION', 1.7, 0.5), 1.70, 0.50, -6.0, 1.62, zc + 3.0);
    /* ٢ وحدة مناولة هواء كبيرة على قواعد */
    for (const ax of [-11.2, -7.4]){
      box(3.2, 1.7, 1.9, whiteMet, ax, 0.62 + 0.85, zc, true);
      box(3.0, 0.10, 1.7, metalMid, ax, 0.62, zc, false);
      for (const lx of [-1.3, 1.3]) for (const lz of [-0.7, 0.7]) box(0.12, 0.6, 0.12, metalDark, ax + lx, 0.31, zc + lz, false);
      /* أبواب صيانة */
      for (const ox of [-0.9, 0, 0.9]) box(0.7, 1.1, 0.04, new THREE.MeshStandardMaterial({ color: 0xc6cdd1, metalness: 0.5, roughness: 0.4 }), ax + ox, 1.5, zc - 0.97, false);
      box(3.2, 0.10, 1.9, metalMid, ax, 0.62 + 1.75, zc, false);
      /* دكت خارج */
      box(0.85, 0.6, 1.1, metal, ax, 1.9, zc - 1.3, false);
      shadowPatch(3.8, 2.4, ax, zc, 0.14);
    }
    /* ٣ مكثفات + مراوح */
    for (let i = 0; i < 3; i++){
      const cx = -10.8 + i * 2.3, cz = zc + 2.6;
      box(1.5, 1.0, 1.1, whiteMet, cx, 0.42 + 0.5, cz, true);
      box(1.5, 0.08, 1.1, metalMid, cx, 0.42, cz, false);
      cyl(0.42, 0.42, 0.06, 16, metalDark, cx, 1.46, cz);
      for (let b = 0; b < 4; b++){
        const a = b * Math.PI / 2;
        const bl = box(0.34, 0.02, 0.10, metalMid, cx + Math.cos(a) * 0.18, 1.50, cz + Math.sin(a) * 0.18, false);
        bl.rotation.y = -a;
      }
    }
    /* شفاطين على قاعدة */
    for (const fx of [-11.6, -8.6]){
      box(1.2, 0.5, 1.2, concDark, fx, 0.25, zc + 4.3, true);
      cyl(0.46, 0.46, 0.7, 16, metal, fx, 0.85, zc + 4.3);
      cyl(0.50, 0.50, 0.10, 16, metalDark, fx, 1.24, zc + 4.3);
    }
    /* دكت رأسي طالع */
    {
      const dx = -4.6, dz = -Z + 2.0;
      box(0.72, 2.6, 0.72, metal, dx, 1.30, dz, true);                    // الدكت الرأسي
      for (const fy of [0.55, 1.30, 2.05]) box(0.80, 0.06, 0.80, metalDark, dx, fy, dz, false);   // وصلات
      box(0.62, 0.18, 0.62, metalMid, dx, 2.68, dz, false);              // قاعدة المروحة
      cyl(0.30, 0.30, 0.26, 14, metalDark, dx, 2.90, dz);                // مروحة السحب
      box(0.94, 0.08, 0.94, metalDark, dx, 3.08, dz, false);             // طربوش
      box(0.72, 0.72, 1.5, metal, dx, 2.30, dz + 1.05, false);           // كوع أفقي
      box(0.80, 0.06, 0.06, metalDark, dx, 2.30, dz + 1.78, false);
      box(0.72, 1.4, 0.72, metal, dx, 1.60, dz + 1.85, false);           // نزول للأسفل
      box(0.80, 0.06, 0.80, metalDark, dx, 0.94, dz + 1.85, false);
      box(0.9, 0.9, 0.9, concDark, dx, 0.45, dz + 1.85, false);          // قاعدة الدكت
    }
  }

  /* ---------- خزانات المياه ---------- */
  {
    const tz = -Z + 4.0, t1 = 4.4, t2 = 8.6;
    for (const [tx, lbl] of [[t1, 'T1'], [t2, 'T2']]){
      box(3.6, 0.36, 3.6, concDark, tx, 0.18, tz, true);                 // قاعدة
      cyl(1.55, 1.55, 3.0, 24, whiteMet, tx, 0.36 + 1.5, tz);            // جسم الخزان
      cyl(1.58, 1.58, 0.10, 24, metalMid, tx, 0.36 + 1.05, tz);          // حلقة
      cyl(1.58, 1.58, 0.10, 24, metalMid, tx, 0.36 + 2.15, tz);
      cyl(1.45, 1.55, 0.42, 24, metal, tx, 0.36 + 3.21, tz);             // غطا
      cyl(0.10, 0.10, 0.26, 10, metalDark, tx, 0.36 + 3.52, tz);         // فتحة تنفيس
      /* سلم وصول */
      for (const lz of [-1.62, 1.62]) box(0.05, 2.9, 0.05, metalMid, tx + 1.72, 0.36 + 1.45, tz + lz, false);
      for (let i = 0; i < 7; i++) box(0.05, 0.04, 3.2, metalMid, tx + 1.72, 0.7 + i * 0.4, tz, false);
      /* أنابيب نازلة */
      cyl(0.09, 0.09, 2.2, 10, metal, tx - 1.35, 1.0, tz - 1.5);
      cyl(0.09, 0.09, 2.6, 10, metal, tx - 1.35, 1.3, tz - 2.3, 'z');
      /* لوحة رقم */
      signBoard(plate(lbl, 'WATER TANK', 0.8, 0.32), 0.62, 0.26, tx, 1.35, tz - 1.57);
      shadowPatch(4.4, 4.4, tx, tz, 0.13);
    }
    /* طلمبة + لوحة ضغط */
    box(1.5, 0.9, 1.0, metalMid, 6.5, 0.45, tz - 3.2, true);
    cyl(0.22, 0.22, 1.0, 12, metal, 6.2, 1.0, tz - 3.2, 'x');
    cyl(0.10, 0.10, 1.6, 10, metal, 6.5, 1.35, tz - 2.4, 'z');
    box(0.9, 1.7, 0.55, whiteMet, 9.4, 0.85, tz - 3.3, true);
    box(0.66, 0.5, 0.04, new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 }), 9.4, 1.35, tz - 3.02, false);
    /* أنبوب توزيع على طول المنطقة */
    cyl(0.12, 0.12, 7.4, 10, metal, 6.5, 1.9, -Z + 1.3, 'x');
    signBoard(plate('خزانات المياه', 'WATER STORAGE', 2.2, 0.58), 2.0, 0.52, 6.5, 2.6, -Z + 0.9);
  }

  /* ---------- الكهرباء و الاتصالات ---------- */
  {
    const ez = 4.2;
    box(4.4, 0.12, 1.0, concDark, 9.6, 0.06, ez, false);
    for (let i = 0; i < 3; i++){
      const cx = 8.0 + i * 1.6;
      box(1.15, 1.75, 0.75, whiteMet, cx, 0.12 + 0.875, ez, true);
      box(1.02, 0.9, 0.03, new THREE.MeshStandardMaterial({ color: 0xb9c0c4, metalness: 0.5, roughness: 0.4 }), cx, 1.25, ez - 0.39, false);
      box(0.10, 0.10, 0.03, paintYl, cx + 0.38, 1.55, ez - 0.40, false);
      box(1.15, 0.10, 0.80, metalMid, cx, 1.92, ez, false);
    }
    /* صاري هوائي + أطباق */
    cyl(0.09, 0.12, 4.6, 10, metalMid, 12.0, 2.3, 1.6);
    for (let i = 0; i < 3; i++){
      const a = i * Math.PI * 2 / 3;
      box(0.05, 0.05, 0.9, metal, 12.0 + Math.cos(a) * 0.2, 4.4 + i * 0.1, 1.6 + Math.sin(a) * 0.2, false).rotation.y = a;
    }
    const d1 = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 16), whiteMet);
    d1.position.set(11.5, 2.9, 1.9); d1.rotation.set(0.9, 0.5, 0); group.add(d1);
    const d2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), whiteMet);
    d2.position.set(12.4, 3.5, 1.3); d2.rotation.set(0.8, -0.4, 0); group.add(d2);
    /* مانعة صواعق */
    cyl(0.025, 0.025, 1.2, 6, metal, 12.0, 5.2, 1.6);
    /* مواسير كهربا */
    for (let i = 0; i < 2; i++) cyl(0.05, 0.05, 3.4, 8, metalDark, 8.4 + i * 0.2, 0.30, 2.4, 'z');
    signBoard(plate('لوحة الكهرباء', 'ELECTRICAL PANEL', 1.9, 0.5), 1.7, 0.45, 9.6, 2.5, ez - 0.3);
  }

  /* ---------- ورشة الصيانة ---------- */
  {
    const wx = 9.0, wz = 7.0, ww = 5.6, wd = 3.6, wh = 2.6;
    /* حيطة خلفية + سقف مايل */
    box(ww, wh, 0.16, concMat, wx, wh / 2, wz + wd / 2, true);
    const roof = box(ww + 0.3, 0.12, wd + 0.4, concDark, wx, wh, wz, false);
    roof.rotation.x = -0.05;
    for (const px of [-1, 1]) for (const pz of [-1, 1]) box(0.10, wh, 0.10, metalMid, wx + px * (ww / 2 - 0.1), wh / 2, wz + pz * (wd / 2 - 0.1), false);
    /* منضدة عمل */
    box(2.2, 0.08, 0.9, woodMat, wx - 1.9, 0.9, wz + 0.9, true);
    for (const px of [-1, 1]) for (const pz of [-1, 1]) box(0.08, 0.9, 0.08, metalDark, wx - 1.9 + px * 1.0, 0.45, wz + 0.9 + pz * 0.36, false);
    /* تايجر (منشار) و صندوق عدد */
    box(0.42, 0.22, 0.30, paintYl, wx - 1.9, 1.05, wz + 0.9, false);
    box(0.50, 0.26, 0.34, metalDark, wx - 1.1, 1.07, wz + 0.9, false);
    /* دولاب معدني + رفوف */
    box(1.0, 1.9, 0.5, metalMid, wx + 2.3, 0.95, wz + 1.55, true);
    for (let i = 0; i < 3; i++) box(0.92, 0.04, 0.04, metalDark, wx + 2.3, 0.6 + i * 0.45, wz + 1.28, false);
    for (const ry of [0.55, 1.05, 1.55]){
      box(1.6, 0.05, 0.45, metalMid, wx + 0.7, ry, wz + 1.7, false);
      for (let i = 0; i < 3; i++){
        const bw = 0.28 + rnd() * 0.2, bh = 0.18 + rnd() * 0.12;
        box(bw, bh, 0.3, new THREE.MeshStandardMaterial({ color: [0xc0a97b, 0x9fb0b8, 0xcfd6d9][i % 3], roughness: 0.9 }), wx + 0.2 + i * 0.5, ry + 0.03 + bh / 2, wz + 1.7, false);
      }
    }
    /* فلتر هواء احتياطي + صناديق + عربة */
    box(0.7, 0.7, 0.12, new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.95 }), wx - 2.9, 0.36, wz + 1.6, false).rotation.z = 0.06;
    box(0.6, 0.45, 0.5, new THREE.MeshStandardMaterial({ color: 0xc0a97b, roughness: 0.9 }), wx - 2.6, 0.23, wz + 0.2, false);
    box(0.55, 0.4, 0.45, new THREE.MeshStandardMaterial({ color: 0xb5a07a, roughness: 0.9 }), wx - 1.9, 0.2, wz + 0.15, false);
    box(0.9, 0.10, 0.6, metalMid, wx + 1.0, 0.62, wz - 1.4, false);
    for (const px of [-1, 1]) for (const pz of [-1, 1]) box(0.05, 0.6, 0.05, metalDark, wx + 1.0 + px * 0.4, 0.3, wz - 1.4 + pz * 0.24, false);
    /* لوحة إعلانات + جدول صيانة */
    signBoard(plate('ورشة الصيانة', 'MAINTENANCE WORKSHOP', 2.0, 0.55), 1.8, 0.48, wx - 2.4, 1.95, wz + wd / 2 - 0.09);
    const sched = plateMat(420, 300, (g, cw, ch) => {
      g.fillStyle = '#eef1f2'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#7d878b'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      fitText(g, 'جدول الصيانة', 40, 40, '#1d2a31', cw - 30, cw / 2);
      fitText(g, 'MAINTENANCE SCHEDULE', 22, 74, '#54646b', cw - 30, cw / 2);
      g.strokeStyle = '#b3bcc0'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++){
        const y = 100 + i * 38;
        g.beginPath(); g.moveTo(24, y); g.lineTo(cw - 24, y); g.stroke();
        for (let k = 0; k < 4; k++) g.strokeRect(30 + k * 92, y + 6, 84, 26);
      }
    });
    signBoard(sched, 0.95, 0.68, wx + 1.9, 1.55, wz + wd / 2 - 0.09);
    /* علامة أرضية */
    box(ww, 0.02, 0.10, paintYl, wx, 0.012, wz - wd / 2, false);
  }

  /* ---------- تراس الموظفين ---------- */
  {
    const tx = -8.4, tz = 7.0;
    /* فاصل زرع بين المعدات و التراس */
    box(8.2, 0.85, 0.6, concMat, -7.9, 0.42, 3.4, true);
    box(7.9, 0.10, 0.5, soilMat, -7.9, 0.88, 3.4, false);
    for (let i = 0; i < 16; i++){
      const px = -11.7 + i * 0.50;
      cyl(0.035, 0.03, 0.28, 5, greenDark, px, 1.05, 3.4 + (rnd() - 0.5) * 0.22);
      foliage(px, 1.36, 3.4, 0.15, 3, 0.80);
    }
    /* أرضية خشب للتراس */
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xab8a61, roughness: 0.88 });
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.4), deckMat);
    deck.rotation.x = -Math.PI / 2; deck.position.set(-8.4, 0.008, 6.5); group.add(deck);
    for (let i = 0; i < 12; i++) box(7.6, 0.006, 0.02, new THREE.MeshStandardMaterial({ color: 0x8b6f4d, roughness: 0.9 }), -8.4, 0.016, 4.0 + i * 0.46, false);
    /* دكتين خشب على البارابيت الغربي */
    for (const dz2 of [5.2, 7.4]){
      box(1.7, 0.10, 0.52, woodMat, -X + 1.35, 0.46, dz2, true);
      box(0.10, 0.46, 0.52, metalDark, -X + 0.55, 0.23, dz2, false);
      box(0.10, 0.46, 0.52, metalDark, -X + 2.15, 0.23, dz2, false);
    }
    /* مظلة قماش على ٤ قوائم */
    for (const px of [-1, 1]) for (const pz of [-1, 1]) box(0.08, 2.35, 0.08, metalMid, tx + px * 2.1, 1.17, tz + pz * 1.7, true);
    const can = box(4.8, 0.08, 4.0, fabricMat, tx, 2.42, tz, false);
    can.rotation.z = 0.02;
    for (const pz of [-1, 1]) box(4.8, 0.10, 0.10, metalMid, tx, 2.36, tz + pz * 2.0, false);
    /* ٤ كراسي + ٢ ترابيزة */
    const chairAt = (cx, cz, ry) => {
      const g2 = new THREE.Group(); group.add(g2);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.50), new THREE.MeshStandardMaterial({ color: 0x8e9aa2, roughness: 0.95 }));
      seat.position.y = 0.44; g2.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.06), new THREE.MeshStandardMaterial({ color: 0x8e9aa2, roughness: 0.95 }));
      back.position.set(0, 0.67, -0.23); g2.add(back);
      for (const px of [-1, 1]) for (const pz of [-1, 1]){
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), metalDark);
        leg.position.set(px * 0.21, 0.22, pz * 0.20); g2.add(leg);
      }
      g2.position.set(cx, 0, cz); g2.rotation.y = ry;
      colliders.push({ x1: cx - 0.32, z1: cz - 0.32, x2: cx + 0.32, z2: cz + 0.32 });
    };
    chairAt(tx - 1.5, tz - 1.2, 0.2); chairAt(tx + 1.5, tz - 1.2, -0.2);
    chairAt(tx - 1.5, tz + 1.2, Math.PI); chairAt(tx + 1.5, tz + 1.2, Math.PI);
    for (const [ttx, ttz] of [[tx - 0.55, tz + 0.15], [tx + 0.75, tz + 0.35]]){
      cyl(0.42, 0.42, 0.06, 18, new THREE.MeshStandardMaterial({ color: 0xb9a98d, roughness: 0.8 }), ttx, 0.62, ttz);
      cyl(0.05, 0.05, 0.62, 8, metalDark, ttx, 0.31, ttz);
      colliders.push({ x1: ttx - 0.45, z1: ttz - 0.45, x2: ttx + 0.45, z2: ttz + 0.45 });
    }
    /* ٣ أحواض زرع كبيرة + نباتات */
    for (const [px, pz] of [[-12.0, 8.6], [-4.4, 8.6], [-12.0, 4.6]]){
      box(1.2, 0.62, 1.2, concDark, px, 0.31, pz, true);
      box(1.06, 0.08, 1.06, soilMat, px, 0.64, pz, false);
      for (let i = 0; i < 4; i++){
        const a = rnd() * Math.PI * 2, r = rnd() * 0.30;
        cyl(0.035, 0.03, 0.46, 5, greenDark, px + Math.cos(a) * r, 0.92, pz + Math.sin(a) * r);
      }
      foliage(px, 1.26, pz, 0.34, 10, 1.10);
    }
    /* إضاءة حائط دافية */
    for (const px of [-11.4, -5.2]){
      box(0.18, 0.30, 0.12, metalDark, px, 2.0, Z - 0.35, false);
      box(0.14, 0.20, 0.04, new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffc07a, emissiveIntensity: 1.2 }), px, 1.99, Z - 0.42, false);
      const wl = new THREE.PointLight(0xffc98a, 0.55, 7, 1.6);
      wl.position.set(px, 1.9, Z - 0.7); scene.add(wl); lights.push(wl);
    }
    signBoard(plate('تراس الموظفين', 'STAFF TERRACE — STAFF ONLY', 2.2, 0.54), 2.00, 0.48, -8.4, 0.72, Z - 0.29, Math.PI);
  }

  /* ---------- لوحة منع الاقتراب من الحرف ---------- */
  {
    const warn = plateMat(420, 200, (g, cw, ch) => {
      g.fillStyle = '#f0c93a'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#1d2a31'; g.fillRect(0, 0, cw, 14); g.fillRect(0, ch - 14, cw, 14);
      fitText(g, 'ممنوع الاقتراب من الحرف', 40, 70, '#1d2a31', cw - 30, cw / 2);
      fitText(g, 'KEEP BACK FROM EDGE', 28, 128, '#3c474d', cw - 30, cw / 2);
    });
    signBoard(warn, 1.15, 0.55, -1.4, 0.72, -Z + 0.29);
    signBoard(plate('منطقة المعدات', 'PLANT AREA — MAINTENANCE ONLY', 2.2, 0.54), 1.90, 0.46, 4.6, 0.72, -Z + 0.29);
  }

  /* ---------- إضاءة ---------- */
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.30);
  sun.position.set(-16, 24, -12); sun.target.position.set(0, 0, 0);
  scene.add(sun); scene.add(sun.target); lights.push(sun);
  const hemi = new THREE.HemisphereLight(0xdceaf6, 0x8f9698, 0.40); scene.add(hemi); lights.push(hemi);
  const amb = new THREE.AmbientLight(0xe9eef2, 0.20); scene.add(amb);

  return {
    def: { id: roomDef.id, room: 'rooftop', cleanScene: true, fog: { color: 0xc9d8e4, density: 0 }, spawn: { x: -2.6, z: 6.2, yaw: Math.PI, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'rooftop', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null; scene.fog = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ================= الفناء و صالة الأنشطة — أوضة ٢٢ ================= */
async function buildCourtyard({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xcbdce8);
  scene.fog = new THREE.Fog(0xcbdce8, 70, 210);
  const colliders = [], lights = [];
  const X = 12, Z = 9;                     // الفناء ٢٤ × ١٨ م
  const rnd = (() => { let s = 3391; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const foliage = (cx, cy, cz, rad, n, sc) => {
    const geos = [new THREE.IcosahedronGeometry(0.30, 0), new THREE.IcosahedronGeometry(0.22, 0), new THREE.IcosahedronGeometry(0.15, 0)];
    const mats = [new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.95, flatShading: true }),
                  new THREE.MeshStandardMaterial({ color: 0x527f56, roughness: 0.95, flatShading: true }),
                  new THREE.MeshStandardMaterial({ color: 0x2f5438, roughness: 0.95, flatShading: true })];
    for (let i = 0; i < n; i++){
      const a = rnd() * Math.PI * 2, r = rnd() * rad;
      const m = new THREE.Mesh(geos[i % 3], mats[i % 3]);
      const sc2 = sc * (0.75 + rnd() * 0.6);
      m.position.set(cx + Math.cos(a) * r, cy + (rnd() - 0.25) * rad * 0.9, cz + Math.sin(a) * r);
      m.scale.set(sc2, sc2 * 0.85, sc2); m.rotation.set(rnd(), rnd() * 3, rnd());
      group.add(m);
    }
  };
  const tex = (w, h, draw, rx, ry) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (rx){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
    return t;
  };
  const fitText = (g, txt, px, y, col, maxW, cx, fam) => {
    let f = px; const fontFam = fam || '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fontFam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fontFam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plateMat = (ar, en, bg, fg) => {
    const t = tex(512, 160, (g, cw, ch) => {
      g.fillStyle = bg || '#eef1f2'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      fitText(g, ar, 60, 60, fg || '#1d2a31', cw - 40, cw / 2);
      fitText(g, en, 38, 116, fg || '#4d5c63', cw - 40, cw / 2);
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.03 });
  };
  const sign = (mat, w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; group.add(m); return m;
  };

  /* ---------- مواد ---------- */
  const paveTex = tex(512, 512, (g, S) => {
    g.fillStyle = '#cfc9bd'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < 4; iy++) for (let ix = 0; ix < 4; ix++){
      const v = 196 + Math.round(rnd() * 18);
      g.fillStyle = 'rgb(' + v + ',' + (v - 5) + ',' + (v - 14) + ')';
      g.fillRect(ix * 128 + 3, iy * 128 + 3, 122, 122);
      for (let k = 0; k < 6; k++){
        g.fillStyle = 'rgba(150,144,132,' + (0.05 + rnd() * 0.07).toFixed(2) + ')';
        g.beginPath(); g.ellipse(ix * 128 + rnd() * 128, iy * 128 + rnd() * 128, 8 + rnd() * 34, 6 + rnd() * 22, rnd() * 3, 0, Math.PI * 2); g.fill();
      }
    }
  }, 12, 9);
  const grassTex = tex(256, 256, (g, S) => {
    g.fillStyle = '#5f8a4e'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2400; i++){
      const v = 70 + Math.round(rnd() * 70);
      g.fillStyle = 'rgba(' + Math.round(v * 0.7) + ',' + v + ',' + Math.round(v * 0.55) + ',0.75)';
      g.fillRect(rnd() * S, rnd() * S, 2, 2 + rnd() * 3);
    }
  }, 8, 5);

  const paveMat  = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcac3b5, roughness: 0.92 });
  const stoneDark= new THREE.MeshStandardMaterial({ color: 0xb2ab9d, roughness: 0.9 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xb08a5e, roughness: 0.72 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, metalness: 0.65, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f4, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xd6e8f2, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false, envMapIntensity: 1.2 });
  const fabricMat= new THREE.MeshStandardMaterial({ color: 0xdcd3c0, roughness: 1, side: THREE.DoubleSide });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.95 });
  const blueMat  = new THREE.MeshStandardMaterial({ color: 0x7f9fb5, roughness: 0.85 });

  /* ---------- أرضية الفناء ---------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2), paveMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  /* ---------- مباني المستشفى حوالين الفناء (وش بيفتح على الفناء) ---------- */
  const facadeTex = tex(512, 512, (g, S) => {
    g.fillStyle = '#e3ddd0'; g.fillRect(0, 0, S, S);
    /* ٣ أدوار شبابيك */
    for (let row = 0; row < 3; row++){
      const y0 = 60 + row * 150;
      for (let col = 0; col < 6; col++){
        const x0 = 22 + col * 82;
        g.fillStyle = '#8fa3ae'; g.fillRect(x0, y0, 56, 96);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + 4, y0 + 4, 22, 88);
        g.strokeStyle = '#cfc7b7'; g.lineWidth = 5; g.strokeRect(x0 - 2, y0 - 2, 60, 100);
      }
      g.fillStyle = '#d5cec0'; g.fillRect(0, y0 + 116, S, 12);
    }
  }, 2, 1);
  const facadeMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.92 });
  const WALL_H = 13.2;
  const walls = [
    { w: X * 2 + 0.8, d: 0.4, x: 0, z: -Z - 0.2, ry: 0 },
    { w: 0.4, d: Z * 2, x: -X - 0.2, z: 0, ry: Math.PI / 2 },
    { w: 0.4, d: Z * 2, x: X + 0.2, z: 0, ry: -Math.PI / 2 },
    { w: 6, d: 0.4, x: -9, z: Z + 0.2, ry: Math.PI },
    { w: 6, d: 0.4, x: 9, z: Z + 0.2, ry: Math.PI },
  ];
  for (const w of walls){
    const m = box(w.w, WALL_H, w.d, facadeMat, w.x, WALL_H / 2, w.z, false);
    m.material = facadeMat;
    if (w.d > w.w) m.rotation.y = 0;
    colliders.push({ x1: w.x - w.w / 2, z1: w.z - w.d / 2, x2: w.x + w.w / 2, z2: w.z + w.d / 2 });
    /* كسوة سفلية */
    box(w.w + (w.d > w.w ? 0.02 : 0), 0.5, w.d + (w.d > w.w ? 0 : 0.02), stoneDark, w.x, 0.25, w.z, false);
  }
  /* كورنيش فوق */
  for (const w of walls) box(w.w + 0.3, 0.35, w.d + 0.3, stoneMat, w.x, WALL_H + 0.15, w.z, false);

  /* ---------- سما و شمس ---------- */
  {
    const skyTex = tex(16, 256, (g) => {
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0.00, '#4d84bd'); grd.addColorStop(0.45, '#7fadd6');
      grd.addColorStop(0.72, '#b9d0e2'); grd.addColorStop(1.00, '#dde7ec');
      g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 20, 14), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
    dome.position.y = -4; group.add(dome);
  }
  const sun = new THREE.DirectionalLight(0xfff3dc, 1.55);
  sun.position.set(10, 22, -8); sun.target.position.set(0, 0, 0); scene.add(sun); scene.add(sun.target); lights.push(sun);
  const hemi = new THREE.HemisphereLight(0xdcebf7, 0x8f9a8c, 0.55); scene.add(hemi); lights.push(hemi);
  const amb = new THREE.AmbientLight(0xeef2f5, 0.22); scene.add(amb);

  /* ---------- الحديقة الوسطى ---------- */
  {
    const gw = 9.5, gd = 5.5;
    const g1 = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), grassMat);
    g1.rotation.x = -Math.PI / 2; g1.position.set(0, 0.012, -0.5); group.add(g1);
    /* كرانيش حول النجيلة */
    for (const s of [-1, 1]){
      box(gw + 0.36, 0.14, 0.18, stoneMat, 0, 0.07, -0.5 + s * (gd / 2 + 0.09), false);
      box(0.18, 0.14, gd, stoneMat, s * (gw / 2 + 0.09), 0.07, -0.5, false);
    }
    /* أحواض زهور ملوّنة */
    const flowerCols = [0xd9544d, 0xe3a83c, 0xc85f9b, 0xe8e0d0, 0x8f6cc4];
    for (const [fx, fz] of [[-3.6, -2.3], [3.6, -2.3], [-3.6, 1.3], [3.6, 1.3]]){
      box(1.5, 0.22, 1.1, stoneDark, fx, 0.11, fz, false);
      for (let i = 0; i < 12; i++){
        const fxm = fx + (rnd() - 0.5) * 1.2, fzm = fz + (rnd() - 0.5) * 0.85;
        cyl(0.02, 0.02, 0.16, 4, greenMat, fxm, 0.30, fzm);
        const lv = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: 0x4a7350, roughness: 0.95, flatShading: true }));
        lv.position.set(fxm, 0.32, fzm); lv.scale.set(1.2, 0.7, 1.2); group.add(lv);
        const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0),
          new THREE.MeshStandardMaterial({ color: flowerCols[i % 5], roughness: 0.85, flatShading: true }));
        fl.position.set(fxm, 0.40, fzm); group.add(fl);
      }
    }
    /* ٣ شجرات صغيرة */
    for (const [tx, tz, th] of [[-2.2, -1.2, 2.5], [2.4, -0.4, 2.9], [0.2, 1.1, 2.2]]){
      cyl(0.10, 0.15, th, 8, woodDark, tx, th / 2, tz);
      foliage(tx, th + 0.35, tz, 0.55, 9, 1.35);
    }
    /* مسار حجر جوه النجيلة */
    box(0.9, 0.03, 4.6, stoneMat, 0, 0.02, -0.5, false);
    /* إنارة حديقة */
    for (const [lx, lz] of [[-4.6, -2.6], [4.6, -2.6], [-4.6, 1.6], [4.6, 1.6]]){
      cyl(0.07, 0.09, 0.7, 8, metalMat, lx, 0.35, lz);
      cyl(0.16, 0.13, 0.12, 10, new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffd79a, emissiveIntensity: 0.8 }), lx, 0.74, lz);
    }
  }

  /* ---------- قعدات و برجولات ---------- */
  const bench = (bx, bz, ry) => {
    const g2 = new THREE.Group(); group.add(g2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.10, 0.52), woodMat); seat.position.y = 0.45; g2.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.08), woodMat); back.position.set(0, 0.70, -0.22); g2.add(back);
    for (const px of [-0.7, 0.7]){ const l = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.45, 0.46), stoneDark); l.position.set(px, 0.22, 0); g2.add(l); }
    g2.position.set(bx, 0, bz); g2.rotation.y = ry;
    colliders.push({ x1: bx - 0.95, z1: bz - 0.45, x2: bx + 0.95, z2: bz + 0.45 });
  };
  const pergola = (px, pz, w, d) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.14, 2.5, 0.14, woodDark, px + sx * (w / 2), 1.25, pz + sz * (d / 2), true);
    for (const sz of [-1, 1]) box(w + 0.3, 0.14, 0.12, woodDark, px, 2.55, pz + sz * (d / 2), false);
    for (let i = 0; i <= 8; i++) box(0.10, 0.10, d + 0.3, woodMat, px - w / 2 + (w * i) / 8, 2.66, pz, false);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, d * 0.8), fabricMat);
    cloth.rotation.x = -Math.PI / 2; cloth.position.set(px, 2.60, pz); group.add(cloth);
  };
  const table = (tx, tz, w, d, mat) => {
    box(w, 0.08, d, mat || woodMat, tx, 0.72, tz, false);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.07, 0.72, 0.07, metalMat, tx + sx * (w / 2 - 0.12), 0.36, tz + sz * (d / 2 - 0.12), false);
  };
  const stool = (sx2, sz2) => { cyl(0.20, 0.18, 0.06, 12, woodMat, sx2, 0.46, sz2); cyl(0.05, 0.05, 0.46, 8, metalMat, sx2, 0.23, sz2); };

  pergola(-8.6, -3.4, 4.2, 3.2);
  bench(-8.6, -1.4, 0);
  bench(-6.4, -5.0, Math.PI);
  pergola(8.6, -3.4, 4.2, 3.2);
  bench(8.6, -1.4, 0);
  bench(6.4, -5.0, Math.PI);
  /* ترابيزات بيك نيك */
  for (const [px, pz] of [[-8.6, 3.6], [8.6, 3.6]]){
    table(px, pz, 1.9, 0.9);
    for (const sz of [-1, 1]) box(1.9, 0.08, 0.34, woodMat, px, 0.44, pz + sz * 0.78, false);
  }
  /* ترابيزات شطرنج */
  for (const [px, pz] of [[-3.4, 5.6], [3.4, 5.6]]){
    const topTex = tex(256, 256, (g, S) => {
      const n = 8, c = S / n;
      for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++){
        g.fillStyle = ((ix + iy) % 2) ? '#e8e3d6' : '#4a4640';
        g.fillRect(ix * c, iy * c, c, c);
      }
    });
    box(0.92, 0.06, 0.92, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.7 }), px, 0.72, pz, false);
    cyl(0.07, 0.09, 0.72, 8, metalMat, px, 0.36, pz);
    stool(px - 0.78, pz); stool(px + 0.78, pz);
  }
  /* أحواض زرع كبيرة + نبات */
  for (const [px, pz] of [[-10.4, 6.6], [10.4, 6.6], [-10.4, -6.4], [10.4, -6.4]]){
    box(1.3, 0.7, 1.3, stoneMat, px, 0.35, pz, true);
    box(1.14, 0.06, 1.14, new THREE.MeshStandardMaterial({ color: 0x4a3d31, roughness: 1 }), px, 0.70, pz, false);
    foliage(px, 1.0, pz, 0.38, 8, 1.1);
  }
  /* نافورة شرب */
  {
    box(0.6, 0.9, 0.6, stoneMat, 0, 0.45, -6.6, true);
    cyl(0.28, 0.24, 0.08, 14, metalMat, 0, 0.94, -6.6);
    cyl(0.02, 0.02, 0.14, 6, metalMat, 0, 1.02, -6.6);
  }
  /* سلات */
  for (const [px, pz] of [[-5.4, -6.6], [5.4, -6.6], [0, 6.9]]){
    cyl(0.20, 0.17, 0.62, 12, new THREE.MeshStandardMaterial({ color: 0x7d8789, roughness: 0.85 }), px, 0.31, pz);
  }
  /* لوحة الفناء */
  sign(plateMat('الفناء الداخلي', 'INNER COURTYARD', '#eef1f2'), 2.2, 0.7, -6.0, 1.7, Z - 0.02, Math.PI);

  /* ---------- صالة الأنشطة: ١٢ × ٩ م على الجنب الجنوبي ---------- */
  const AX = 6, AZ0 = Z, AZ1 = Z + 9, AH = 3.4;
  {
    /* أرضية و سقف */
    const floorTex = tex(256, 256, (g, S) => {
      g.fillStyle = '#c6c9c6'; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
      for (let i = 0; i <= S; i += 64){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
    }, 6, 5);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, 9), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.01, (AZ0 + AZ1) / 2); group.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, 9), new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xdfe6e9, emissiveIntensity: 1.25 }));
    ce.rotation.x = Math.PI / 2; ce.position.set(0, AH, (AZ0 + AZ1) / 2); group.add(ce);
    /* حيطان: شرق، غرب، جنوب */
    box(0.3, AH, 9, wallMat, -AX, AH / 2, (AZ0 + AZ1) / 2, true);
    box(0.3, AH, 9, wallMat, AX, AH / 2, (AZ0 + AZ1) / 2, true);
    box(AX * 2 + 0.6, AH, 0.3, wallMat, 0, AH / 2, AZ1, true);
    /* وش زجاجي على الفناء بفتحة ٣٫٦ م في النص */
    const gw2 = 3.6;
    for (const s of [-1, 1]){
      const wSeg = AX - gw2 / 2;
      box(wSeg, AH, 0.10, glassMat, s * (gw2 / 2 + wSeg / 2), AH / 2, AZ0 + 0.05, false);
      box(wSeg, 0.28, 0.16, metalMat, s * (gw2 / 2 + wSeg / 2), AH - 0.14, AZ0 + 0.05, false);
      box(wSeg, 0.28, 0.16, metalMat, s * (gw2 / 2 + wSeg / 2), 0.14, AZ0 + 0.05, false);
      for (let i = 1; i < 4; i++) box(0.10, AH, 0.14, metalMat, s * (gw2 / 2 + (wSeg * i) / 4), AH / 2, AZ0 + 0.05, false);
      colliders.push({ x1: s > 0 ? gw2 / 2 : -AX, z1: AZ0 - 0.1, x2: s > 0 ? AX : -gw2 / 2, z2: AZ0 + 0.1 });
    }
    /* ضلفتين زجاج مفتوحين على الجناب */
    for (const s of [-1, 1]){
      box(1.6, 2.4, 0.06, glassMat, s * (gw2 / 2 + 0.8), 1.2, AZ0 - 0.12, false);
      box(1.62, 0.06, 0.08, metalMat, s * (gw2 / 2 + 0.8), 2.42, AZ0 - 0.12, false);
      box(1.62, 0.06, 0.08, metalMat, s * (gw2 / 2 + 0.8), 0.04, AZ0 - 0.12, false);
    }
    box(gw2 + 0.2, 0.10, 0.16, metalMat, 0, 2.52, AZ0 + 0.02, false);
    sign(plateMat('صالة الأنشطة', 'ACTIVITIES ROOM', '#eef1f2'), 2.4, 0.66, 0, 2.95, AZ0 + 0.02);
    /* بانلات إضاءة */
    const panel = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.95, roughness: 0.5 });
    for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) box(1.2, 0.05, 0.6, panel, -3 + ix * 6, AH - 0.06, AZ0 + 2.4 + iz * 4.2, false);
    const l1 = new THREE.PointLight(0xfff3e2, 1.15, 14, 1.7); l1.position.set(-3, AH - 0.5, AZ0 + 3.0); scene.add(l1); lights.push(l1);
    const l2 = new THREE.PointLight(0xfff3e2, 1.05, 14, 1.7); l2.position.set(3, AH - 0.5, AZ0 + 6.4); scene.add(l2); lights.push(l2);
    const l3 = new THREE.PointLight(0xfff6ea, 0.85, 12, 1.6); l3.position.set(0, AH - 0.6, AZ0 + 1.4); scene.add(l3); lights.push(l3);

    /* ٤ ترابيزات أنشطة + كراسي */
    const chair = (cx, cz, ry) => {
      const g2 = new THREE.Group(); group.add(g2);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), blueMat); seat.position.y = 0.44; g2.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.05), blueMat); back.position.set(0, 0.65, -0.20); g2.add(back);
      for (const px of [-1, 1]) for (const pz of [-1, 1]){
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), metalMat);
        leg.position.set(px * 0.17, 0.22, pz * 0.17); g2.add(leg);
      }
      g2.position.set(cx, 0, cz); g2.rotation.y = ry;
    };
    for (const [tx, tz] of [[-3.6, AZ0 + 2.4], [3.6, AZ0 + 2.4], [-3.6, AZ0 + 6.2], [3.6, AZ0 + 6.2]]){
      box(1.9, 0.07, 1.0, woodMat, tx, 0.74, tz, true);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.07, 0.74, 0.07, metalMat, tx + sx * 0.85, 0.37, tz + sz * 0.42, false);
      chair(tx - 0.55, tz - 0.85, 0); chair(tx + 0.55, tz - 0.85, 0);
      chair(tx - 0.55, tz + 0.85, Math.PI); chair(tx + 0.55, tz + 0.85, Math.PI);
      colliders.push({ x1: tx - 1.0, z1: tz - 0.55, x2: tx + 1.0, z2: tz + 0.55 });
    }
    /* ركن الرسم: منضدتين مايلين */
    for (const [dx2, dz2] of [[-5.0, AZ0 + 4.3], [5.0, AZ0 + 4.3]]){
      box(0.9, 0.06, 0.7, whiteMat, dx2, 1.0, dz2, false).rotation.x = -0.35;
      box(0.09, 1.0, 0.09, metalMat, dx2, 0.5, dz2, false);
      stool(dx2, dz2 + 0.7);
    }
    /* رفوف ألعاب و أرفف ألوان */
    for (const [sx2, sz2, ry] of [[-5.6, AZ0 + 0.5, 0], [5.6, AZ0 + 0.5, 0]]){
      box(1.6, 1.9, 0.42, woodMat, sx2, 0.95, sz2, true);
      for (let i = 0; i < 4; i++) box(1.5, 0.04, 0.38, woodDark, sx2, 0.35 + i * 0.42, sz2, false);
      for (let i = 0; i < 8; i++){
        const bw = 0.12 + rnd() * 0.16, bh = 0.16 + rnd() * 0.12;
        box(bw, bh, 0.26, new THREE.MeshStandardMaterial({ color: [0xc0625a, 0x5f7fa8, 0xd0a44a, 0x6f9b6a][i % 4], roughness: 0.9 }),
            sx2 - 0.6 + (i % 4) * 0.34, 0.39 + Math.floor(i / 4) * 0.42 + bh / 2, sz2, false);
      }
    }
    /* ركن التلفزيون */
    box(1.7, 0.95, 0.45, new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.6 }), 0, 1.38, AZ1 - 0.3, false);
    box(1.55, 0.82, 0.03, new THREE.MeshStandardMaterial({ color: 0x1a2226, emissive: 0x24404f, emissiveIntensity: 0.6, roughness: 0.4 }), 0, 1.38, AZ1 - 0.53, false);
    for (const sx2 of [-1, 1]){
      box(2.0, 0.7, 0.85, blueMat, sx2 * 2.4, 0.42, AZ1 - 1.9, true);
      box(2.0, 0.55, 0.22, blueMat, sx2 * 2.4, 0.95, AZ1 - 2.25, false);
    }
    box(1.2, 0.08, 0.7, woodMat, 0, 0.40, AZ1 - 1.7, false);
    for (const sx2 of [-1, 1]) for (const sz2 of [-1, 1]) box(0.06, 0.40, 0.06, metalMat, sx2 * 0.52, 0.20, AZ1 - 1.7 + sz2 * 0.28, false);
    colliders.push({ x1: -0.62, z1: AZ1 - 2.08, x2: 0.62, z2: AZ1 - 1.32 });
    /* سجادة */
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshStandardMaterial({ color: 0xbcc9d1, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.014, AZ1 - 1.75); group.add(rug);
    /* فوتبول + تنس طاولة */
    box(1.5, 0.9, 0.8, woodDark, -4.6, 0.45, AZ1 - 1.6, true);
    for (const sx2 of [-1, 1]) for (let i = 0; i < 3; i++) cyl(0.03, 0.03, 1.4, 6, metalMat, -4.6 + sx2 * 0.6, 1.0 + i * 0.12, AZ1 - 1.6, 'x');
    box(2.6, 0.06, 1.4, new THREE.MeshStandardMaterial({ color: 0x2f6a86, roughness: 0.6 }), 4.4, 0.78, AZ1 - 1.7, true);
    for (const sx2 of [-1, 1]) for (const sz2 of [-1, 1]) box(0.07, 0.78, 0.07, metalMat, 4.4 + sx2 * 1.25, 0.39, AZ1 - 1.7 + sz2 * 0.65, false);
    box(2.6, 0.02, 0.04, whiteMat, 4.4, 0.83, AZ1 - 1.7, false);
    /* سبورة + جدول أنشطة + ساعة */
    box(1.9, 1.1, 0.05, whiteMat, 5.6, 1.75, AZ1 - 0.20, false);
    sign(plateMat('جدول الأنشطة', 'ACTIVITY SCHEDULE', '#eef1f2'), 1.3, 0.46, -3.0, 1.85, AZ1 - 0.18, Math.PI);
    cyl(0.19, 0.19, 0.05, 16, whiteMat, 3.4, 2.35, AZ1 - 0.18, 'z');
    /* حيطة عرض رسومات الأطفال */
    {
      const arts = [0xc0625a, 0x5f7fa8, 0xd0a44a, 0x6f9b6a, 0xb07aa8, 0x4f8fa8];
      for (let i = 0; i < 6; i++){
        const ax2 = -AX + 0.20, az2 = AZ0 + 1.4 + i * 1.15;
        box(0.05, 0.66, 0.52, whiteMat, ax2, 1.72, az2, false);
        box(0.03, 0.52, 0.38, new THREE.MeshStandardMaterial({ color: arts[i], roughness: 0.9 }), ax2 + 0.03, 1.72, az2, false);
      }
      sign(plateMat('حيطة الأعمال', 'ARTWORK WALL', '#eef1f2'), 1.3, 0.42, -AX + 0.22, 2.30, AZ0 + 4.2, Math.PI / 2);
    }
    /* نباتات داخلية */
    for (const [px, pz] of [[-5.4, AZ1 - 0.7], [5.4, AZ1 - 0.7]]){
      cyl(0.20, 0.16, 0.42, 12, stoneMat, px, 0.21, pz);
      foliage(px, 0.72, pz, 0.22, 7, 1.0);
    }
    /* باب خلفي للطوارئ */
    box(1.0, 2.1, 0.08, new THREE.MeshStandardMaterial({ color: 0x5d6a70, metalness: 0.35, roughness: 0.5 }), -5.0, 1.05, AZ1 - 0.14, false);
    sign(plateMat('مخرج طوارئ', 'EMERGENCY EXIT', '#137a45', '#ffffff'), 0.9, 0.3, -5.0, 2.35, AZ1 - 0.16, Math.PI);
  }

  return {
    def: { id: roomDef.id, room: 'courtyard', cleanScene: true, fog: { color: 0xcbdce8, density: 0 }, spawn: { x: 0, z: 5.2, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'courtyard', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null; scene.fog = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ================= الصيدلية — أوضة ١٦ ================= */
async function buildPharmacy({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 8, D = 6, H = 3.0, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 4 , 3
  const rnd = (() => { let s = 7717; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* بلاط ٦٠×٦٠ زي باقي المستشفى */
  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 209 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.93 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.35 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2 });
  const aluMat   = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xb98f5e, roughness: 0.6 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.62 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.95 });
  const tealMat  = new THREE.MeshStandardMaterial({ color: 0x4f8a86, roughness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xe4e8ea, roughness: 0.6 });
  const backMat  = new THREE.MeshStandardMaterial({ color: 0xcfd7db, roughness: 0.75 });
  const boxCols  = [0xf4f6f7, 0xe3d3b6, 0xa9cfc9, 0xd9b8b8, 0xc7cfe0];

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 60, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 38, 118, '#4d5c63', cw - 40, cw / 2);
  });

  /* أرضية و سقف */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* الأبواب: باب عام في الجنوب، و باب الصيدلية الداخلي */
  const DOOR_W = 1.0, DOOR_H = 2.10, DOOR_X = -2.6;
  const IN_DOOR_X = 1.4;                      // باب الصيدلية (خلف الكاونتر)

  /* حيطة جنوبية بفتحة باب */
  {
    const seg = (X - DOOR_W / 2);
    box(seg, H, T, wallMat, -(DOOR_W/2 + seg/2), H/2, Z + T/2, false);
    box(seg, H, T, wallMat,  (DOOR_W/2 + seg/2), H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, 0, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: -DOOR_W/2, z2: Z + 0.4 });
    colliders.push({ x1: DOOR_W/2, z1: Z, x2: X, z2: Z + 0.4 });
    /* إطار الباب */
    box(0.08, DOOR_H + 0.06, 0.14, aluMat, -DOOR_W/2 - 0.04, DOOR_H/2, Z + 0.02, false);
    box(0.08, DOOR_H + 0.06, 0.14, aluMat,  DOOR_W/2 + 0.04, DOOR_H/2, Z + 0.02, false);
    box(DOOR_W + 0.16, 0.08, 0.14, aluMat, 0, DOOR_H + 0.04, Z + 0.02, false);
    /* لوحة الصيدلية فوق الباب */
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), plate('الصيدلية', 'PHARMACY', 2.2, 0.55));
    p.position.set(0, DOOR_H + 0.45, Z - 0.01); p.rotation.y = Math.PI; group.add(p);
  }
  /* حيطة شمالية و شرقية و غربية */
  box(W, H, T, wallMat, 0, H/2, -Z - T/2, false);
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* ---- وش الكاونتر: حاجز نصه زجاج، بفتحة خدمة ---- */
  const CNT_Z = 0.6;                          // مكان الكاونتر
  const GAP_X0 = -0.9, GAP_X1 = 0.9;          // فتحة الخدمة
  {
    for (const [x0, x1] of [[-X + 0.1, GAP_X0], [GAP_X1, X - 0.1]]){
      const w = x1 - x0, cx = (x0 + x1) / 2;
      box(w, 0.95, 0.10, whiteMat, cx, 0.48, CNT_Z, true);         // رخام تحت
      box(w + 0.06, 0.06, 0.42, new THREE.MeshStandardMaterial({ color: 0xe6e9ea, roughness: 0.3 }), cx, 0.98, CNT_Z, false);
      box(w, 1.25, 0.06, glassMat, cx, 1.64, CNT_Z, false);        // زجاج فوق
      box(w, 0.06, 0.10, aluMat, cx, 2.30, CNT_Z, false);
      box(0.06, 1.30, 0.10, aluMat, x0, 1.65, CNT_Z, false);
      box(0.06, 1.30, 0.10, aluMat, x1, 1.65, CNT_Z, false);
    }
    /* الكاونتر الوسط (سطح الخدمة) */
    box(GAP_X1 - GAP_X0 + 0.4, 0.10, 0.62, new THREE.MeshStandardMaterial({ color: 0xe6e9ea, roughness: 0.3 }), 0, 0.95, CNT_Z, false);
    box(GAP_X1 - GAP_X0 + 0.4, 0.85, 0.62, whiteMat, 0, 0.48, CNT_Z, true);
    /* شريط لوني على وش الكاونتر */
    for (const [x0, x1] of [[-X + 0.1, GAP_X0], [GAP_X1, X - 0.1]]){
      const w = x1 - x0, cx = (x0 + x1) / 2;
      box(w + 0.02, 0.06, 0.02, tealMat, cx, 0.90, CNT_Z + 0.06, false);
    }
    /* لوحة الصيدلية فوق الكاونتر، في وش الزجاج */
    box(2.0, 0.50, 0.06, new THREE.MeshStandardMaterial({ color: 0xeef2f3, roughness: 0.6 }), 0, 2.62, CNT_Z + 0.02, false);
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.44), plate('الصيدلية', 'PHARMACY', 1.92, 0.44));
    hp.position.set(0, 2.62, CNT_Z + 0.06); group.add(hp);
  }

  /* ---- الجزء العام: كراسي انتظار + منصة ---- */
  {
    for (let i = 0; i < 4; i++){
      const cx = -2.4 + i * 1.1;
      box(0.5, 0.08, 0.48, new THREE.MeshStandardMaterial({ color: 0x9aa6ae, roughness: 0.9 }), cx, 0.44, Z - 1.1, false);
      box(0.5, 0.44, 0.06, new THREE.MeshStandardMaterial({ color: 0x9aa6ae, roughness: 0.9 }), cx, 0.66, Z - 1.32, false);
      for (const px of [-0.2, 0.2]) box(0.05, 0.44, 0.05, aluMat, cx + px, 0.22, Z - 1.1, false);
      colliders.push({ x1: cx - 0.28, z1: Z - 1.4, x2: cx + 0.28, z2: Z - 0.85 });
    }
    /* رقم الدور */
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.4), plate('اسأل عن دوائك هنا', 'PLEASE ASK AT THE COUNTER', 1.5, 0.4));
    q.position.set(2.2, 1.75, Z - 0.03); q.rotation.y = Math.PI; group.add(q);
  }

  /* ---- خلف الكاونتر: رفوف أدوية + ثلاجة + حوض + كمبيوتر ---- */
  {
    /* رفوف على الحيطة الشمالية */
    for (let i = 0; i < 3; i++){
      const rx = -2.9 + i * 1.55;
      const ZB = -Z + 0.10, ZF = -Z + 0.46;
      box(1.35, 1.94, 0.04, backMat, rx, 0.97, ZB + 0.02, false);              // ظهر الرف
      for (const sx of [-0.665, 0.665]) box(0.05, 1.94, 0.38, shelfMat, rx + sx, 0.97, ZB + 0.19, false);
      box(1.35, 0.05, 0.38, shelfMat, rx, 1.92, ZB + 0.19, false);             // سطح الرف
      const lv = [0.10, 0.56, 1.02, 1.48];
      for (const y of lv) box(1.32, 0.04, 0.36, shelfMat, rx, y, ZB + 0.19, false);
      /* علب أدوية ملوّنة على كل دور */
      for (let k = 0; k < 18; k++){
        const bw = 0.09 + rnd() * 0.07, bh = 0.10 + rnd() * 0.10;
        const row = Math.floor(k / 6);
        box(bw, bh, 0.14, new THREE.MeshStandardMaterial({ color: boxCols[(k + i) % 5], roughness: 0.78 }),
            rx - 0.50 + (k % 6) * 0.19, lv[row] + 0.02 + bh / 2, ZF - 0.09, false);
      }
    }
    /* لوحة الأدوية على الحيطة الشمالية */
    const np = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.40), plate('الأدوية', 'MEDICINES', 1.7, 0.4));
    np.position.set(-0.6, 2.45, -Z + 0.02); group.add(np);
    /* ثلاجة أدوية */
    box(1.0, 1.85, 0.68, new THREE.MeshStandardMaterial({ color: 0xeef2f3, metalness: 0.25, roughness: 0.4 }), 1.45, 0.93, -Z + 0.45, true);
    box(0.86, 1.35, 0.04, new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.5, roughness: 0.1 }), 1.45, 1.05, -Z + 0.80, false);
    box(0.06, 0.34, 0.05, aluMat, 1.85, 1.05, -Z + 0.83, false);
    /* حوض ستانلس على خزانة */
    box(1.0, 0.80, 0.55, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.55 }), -2.9, 0.40, -Z + 1.15, true);
    box(0.94, 0.05, 0.50, new THREE.MeshStandardMaterial({ color: 0xc3cbcf, roughness: 0.5 }), -2.9, 0.82, -Z + 1.15, false);
    box(1.0, 0.14, 0.55, chromeMat, -2.9, 0.90, -Z + 1.15, false);
    box(0.9, 0.20, 0.45, new THREE.MeshStandardMaterial({ color: 0xd3dade, metalness: 0.6, roughness: 0.3 }), -2.9, 0.80, -Z + 1.15, false);
    cyl(0.02, 0.02, 0.26, 8, chromeMat, -2.9, 1.05, -Z + 1.38);
    /* كمبيوتر الكاشير + كرسي */
    box(1.3, 0.06, 0.6, woodMat, 1.2, 0.98, 0.05, false);
    for (const dx2 of [-0.58, 0.58]) for (const dz2 of [-0.24, 0.24]) box(0.05, 0.98, 0.05, aluMat, 1.2 + dx2, 0.49, 0.05 + dz2, false);
    box(0.5, 0.34, 0.05, new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 }), 1.2, 1.22, 0.0, false);
    box(0.44, 0.30, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), 1.2, 1.22, 0.03, false);
    box(0.36, 0.02, 0.14, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), 1.2, 1.03, 0.22, false);
    /* كرسي دوّار */
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 1.2, 0.48, -0.55);
    cyl(0.04, 0.04, 0.44, 8, aluMat, 1.2, 0.24, -0.55);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 1.2, 0.70, -0.73, false);
  }

  /* ---- غرفة التخزين المؤمّن (ركن شمال شرق، خلف الكاونتر) ---- */
  {
    const SX0 = 2.0, SZ1 = -0.6;               // حدود الغرفة: x من ٢ لـ ٤ ، z من -٣ لـ -٠٫٦
    const DOOR_X0 = 2.45, DOOR_X1 = 3.40;      // فتحة الباب في الحيطة الجنوبية للغرفة
    /* حيطة فاصلة على x = ٢ */
    box(0.14, H, 2.4, wallMat, SX0, H/2, -1.8, true);
    /* الحيطة الجنوبية للغرفة بفتحة باب */
    box(DOOR_X0 - SX0, H, 0.14, wallMat, (SX0 + DOOR_X0) / 2, H/2, SZ1, true);
    box(X - DOOR_X1, H, 0.14, wallMat, (DOOR_X1 + X) / 2, H/2, SZ1, true);
    box(DOOR_X1 - DOOR_X0, H - 2.10, 0.14, wallMat, (DOOR_X0 + DOOR_X1) / 2, 2.10 + (H - 2.10) / 2, SZ1, false);
    /* إطار الباب */
    box(0.07, 2.14, 0.16, aluMat, DOOR_X0 - 0.035, 1.07, SZ1, false);
    box(0.07, 2.14, 0.16, aluMat, DOOR_X1 + 0.035, 1.07, SZ1, false);
    box(DOOR_X1 - DOOR_X0 + 0.14, 0.07, 0.16, aluMat, (DOOR_X0 + DOOR_X1) / 2, 2.13, SZ1, false);
    /* الباب نفسه (مقفول) */
    const dw = DOOR_X1 - DOOR_X0 - 0.06, dcx = (DOOR_X0 + DOOR_X1) / 2;
    box(dw, 2.05, 0.06, new THREE.MeshStandardMaterial({ color: 0x5d6a70, metalness: 0.35, roughness: 0.5 }), dcx, 1.03, SZ1 + 0.03, false);
    box(0.04, 0.26, 0.10, chromeMat, DOOR_X1 - 0.16, 1.05, SZ1 + 0.09, false);
    colliders.push({ x1: DOOR_X0, z1: SZ1 - 0.08, x2: DOOR_X1, z2: SZ1 + 0.10 });
    /* كيباد على الحيطة جنب الباب */
    box(0.26, 0.34, 0.03, new THREE.MeshStandardMaterial({ color: 0xe4e8ea, roughness: 0.6 }), 3.66, 1.32, SZ1 + 0.09, false);
    box(0.18, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.4 }), 3.66, 1.30, SZ1 + 0.12, false);
    box(0.10, 0.04, 0.02, new THREE.MeshStandardMaterial({ color: 0x9fe0c0, emissive: 0x2f7a58, emissiveIntensity: 1.4 }), 3.66, 1.38, SZ1 + 0.15, false);
    /* لوحة STAFF ONLY على الباب */
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.28), plate('للموظفين فقط', 'STAFF ONLY', 1.0, 0.28));
    sp.position.set(dcx, 1.72, SZ1 + 0.07); group.add(sp);
    /* رفوف التخزين جوه الغرفة على الحيطة الشرقية */
    for (let i = 0; i < 2; i++){
      const rz = -2.35 + i * 1.15;
      box(0.04, 1.94, 1.02, backMat, 3.95, 0.97, rz, false);
      for (const dz of [-0.51, 0.51]) box(0.36, 1.94, 0.05, shelfMat, 3.80, 0.97, rz + dz, false);
      box(0.36, 0.05, 1.02, shelfMat, 3.80, 1.92, rz, false);
      const lv2 = [0.10, 0.56, 1.02, 1.48];
      for (const y of lv2) box(0.34, 0.04, 0.98, shelfMat, 3.80, y, rz, false);
      for (let k = 0; k < 12; k++){
        const bw = 0.10 + rnd() * 0.08, bh = 0.10 + rnd() * 0.10;
        const row = Math.floor(k / 4);
        box(0.24, bh, bw, new THREE.MeshStandardMaterial({ color: boxCols[(k + i) % 5], roughness: 0.8 }),
            3.78, lv2[row] + 0.02 + bh / 2, rz - 0.36 + (k % 4) * 0.24, false);
      }
    }
    /* نور المخزن */
    box(0.60, 0.04, 0.30, new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.8, roughness: 0.5 }), 3.0, H - 0.05, -1.9, false);
    const sl = new THREE.PointLight(0xf4f8ff, 0.45, 4.0, 2); sl.position.set(3.0, H - 0.45, -1.9); scene.add(sl); lights.push(sl);
    /* كاميرا سقف جوه المخزن */
    box(0.16, 0.10, 0.16, new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 }), 3.0, H - 0.12, -2.7, false);
  }

  /* ---- إضاءة و سقف ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.75, roughness: 0.5 });
  for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) box(1.10, 0.04, 0.55, panelMat, -1.6 + ix * 3.2, H - 0.05, -1.4 + iz * 2.4, false);
  const l1 = new THREE.PointLight(0xfff3e2, 0.62, 11, 1.9); l1.position.set(-1.4, H - 0.45, 1.4); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 0.55, 11, 1.9); l2.position.set(1.6, H - 0.45, -1.2); scene.add(l2); lights.push(l2);
  const amb = new THREE.AmbientLight(0xf0ece4, 0.30); scene.add(amb);

  return {
    def: { id: roomDef.id, room: 'pharmacy', cleanScene: true, fog: { color: 0xb9c4cc, density: 0 }, spawn: { x: -0.6, z: Z - 0.9, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'pharmacy', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

async function buildClinic({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 12, D = 9, H = 3.0, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 6 , 4.5
  const rnd = (() => { let s = 4421; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  /* بلاط ٦٠×٦٠ زي باقي المستشفى */
  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 209 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xefe7d9, roughness: 0.93 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2 });
  const aluMat   = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xb98f5e, roughness: 0.6 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.62 });
  const greyMat  = new THREE.MeshStandardMaterial({ color: 0x9aa6ae, roughness: 0.9 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x3f6b46, roughness: 0.95 });
  const leafMat  = new THREE.MeshStandardMaterial({ color: 0x4c7a52, roughness: 0.95 });
  const fabricMat= new THREE.MeshStandardMaterial({ color: 0xdbe4e6, roughness: 0.95 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 60, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 38, 118, '#4d5c63', cw - 40, cw / 2);
  });

  /* أرضية و سقف */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحوائط الخارجية + باب الدخول في الحيطة الجنوبية ---- */
  const DOOR_W = 1.5, DOOR_H = 2.15, ENTRY_X = -2.4;
  {
    const a0 = -X, a1 = ENTRY_X - DOOR_W/2, b0 = ENTRY_X + DOOR_W/2, b1 = X;
    box(a1 - a0, H, T, wallMat, (a0 + a1)/2, H/2, Z + T/2, false);
    box(b1 - b0, H, T, wallMat, (b0 + b1)/2, H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, ENTRY_X, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: ENTRY_X - DOOR_W/2, z2: Z + 0.4 });
    colliders.push({ x1: ENTRY_X + DOOR_W/2, z1: Z, x2: X, z2: Z + 0.4 });
    /* إطار الدخول */
    box(0.08, DOOR_H + 0.06, 0.16, aluMat, ENTRY_X - DOOR_W/2 - 0.04, DOOR_H/2, Z + 0.02, false);
    box(0.08, DOOR_H + 0.06, 0.16, aluMat, ENTRY_X + DOOR_W/2 + 0.04, DOOR_H/2, Z + 0.02, false);
    box(DOOR_W + 0.16, 0.08, 0.16, aluMat, ENTRY_X, DOOR_H + 0.04, Z + 0.02, false);
    /* لوحة العيادة فوق الباب */
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), plate('العيادة الخارجية', 'OUTPATIENT CLINIC', 2.6, 0.6));
    p.position.set(ENTRY_X, DOOR_H + 0.50, Z - 0.02); p.rotation.y = Math.PI; group.add(p);
  }
  box(W, H, T, wallMat, 0, H/2, -Z - T/2, false);
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* ---- الحوائط الداخلية: كشف + استشارة + كوريدور ---- */
  const CZ = -0.9;                            // الحيطة الفاصلة بين الكوريدور و غرف الكشف
  const SPLIT = -0.7;                         // الفاصل بين غرفة الاستشارة و غرفة الكشف
  const EX_DOOR = 3.4, CO_DOOR = -3.4;        // أماكن أبواب الغرف على حيطة الكوريدور
  {
    /* حيطة الكوريدور الغربية (الاستشارة) بفتحة باب */
    const s0 = -X, s1 = CO_DOOR - 0.5, s2 = CO_DOOR + 0.5, s3 = SPLIT - 0.1;
    box(s1 - s0, H, T, wallMat, (s0 + s1)/2, H/2, CZ, true);
    box(s3 - s2, H, T, wallMat, (s2 + s3)/2, H/2, CZ, true);
    box(1.0, H - 2.10, T, wallMat, CO_DOOR, 2.10 + (H - 2.10)/2, CZ, false);
    /* حيطة الكوريدور الشرقية (الكشف) بفتحة باب */
    const e0 = SPLIT + 0.1, e1 = EX_DOOR - 0.5, e2 = EX_DOOR + 0.5, e3 = X;
    box(e1 - e0, H, T, wallMat, (e0 + e1)/2, H/2, CZ, true);
    box(e3 - e2, H, T, wallMat, (e2 + e3)/2, H/2, CZ, true);
    box(1.0, H - 2.10, T, wallMat, EX_DOOR, 2.10 + (H - 2.10)/2, CZ, false);
    /* الفاصل بين الغرفتين */
    box(T, H, (CZ + 0.1) - (-Z), wallMat, SPLIT, H/2, ((-Z) + CZ + 0.1)/2, true);
    /* أبواب الغرف (مفتوحة على الكوريدور) */
    for (const dx of [CO_DOOR, EX_DOOR]){
      box(0.07, 2.14, 0.16, aluMat, dx - 0.53, 1.07, CZ, false);
      box(0.07, 2.14, 0.16, aluMat, dx + 0.53, 1.07, CZ, false);
      box(1.13, 0.07, 0.16, aluMat, dx, 2.14, CZ, false);
      box(0.05, 2.05, 0.95, woodDark, dx - 0.50, 1.03, CZ + 0.55, false);   // الباب مفتوح للداخل
    }
    /* لوحة اتجاه غرف الكشف */
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), plate('غرف الكشف', 'EXAM ROOMS', 1.5, 0.36));
    d.position.set(1.2, 2.55, CZ + 0.12); group.add(d);
  }

  /* ---- الاستقبال ---- */
  {
    const DZ = 2.15, DX = 1.1, DW = 3.4;
    box(DW, 1.05, 0.12, whiteMat, DX, 0.52, DZ + 0.34, true);              // وش الاستقبال
    box(DW + 0.1, 0.07, 0.86, new THREE.MeshStandardMaterial({ color: 0xe6e9ea, roughness: 0.3 }), DX, 1.08, DZ, false);
    box(DW - 0.2, 0.90, 0.70, whiteMat, DX, 0.45, DZ - 0.02, true);
    /* شريط خشبي */
    box(DW, 0.06, 0.04, woodMat, DX, 0.92, DZ + 0.40, false);
    /* مونيتورين + كيبورد + ماوس + تليفون + طابعة */
    box(0.52, 0.34, 0.04, darkMat, DX - 0.55, 1.28, DZ - 0.10, false);
    box(0.46, 0.30, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), DX - 0.55, 1.28, DZ - 0.07, false);
    box(0.52, 0.34, 0.04, darkMat, DX + 0.10, 1.28, DZ - 0.10, false);
    box(0.46, 0.30, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), DX + 0.10, 1.28, DZ - 0.07, false);
    box(0.42, 0.02, 0.14, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), DX - 0.30, 1.13, DZ + 0.18, false);
    box(0.07, 0.02, 0.11, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), DX + 0.02, 1.13, DZ + 0.18, false);
    box(0.20, 0.08, 0.22, darkMat, DX + 0.70, 1.16, DZ + 0.02, false);
    box(0.44, 0.22, 0.34, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), DX + 1.30, 1.22, DZ - 0.05, false);
    box(0.40, 0.05, 0.30, whiteMat, DX + 1.30, 1.34, DZ - 0.05, false);
    /* كرسي موظف */
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), DX + 0.4, 0.48, DZ - 0.62);
    cyl(0.04, 0.04, 0.44, 8, aluMat, DX + 0.4, 0.24, DZ - 0.62);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), DX + 0.4, 0.70, DZ - 0.80, false);
    /* دوسية أوراق */
    box(0.34, 0.03, 0.26, whiteMat, DX - 1.0, 1.13, DZ + 0.10, false);
  }

  /* ---- صالة الانتظار ---- */
  {
    /* ٨ كراسي: ٤ على الحيطة الغربية + ٤ على الحيطة الجنوبية */
    const chair = (cx, cz, rot) => {
      const g2 = new THREE.Group();
      const add = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); m.receiveShadow = true; g2.add(m);
      };
      add(0.50, 0.07, 0.46, greyMat, 0, 0.44, 0);
      add(0.50, 0.42, 0.06, greyMat, 0, 0.66, -0.20);
      for (const px of [-0.20, 0.20]) for (const pz of [-0.18, 0.18]) add(0.05, 0.44, 0.05, aluMat, px, 0.22, pz);
      g2.position.set(cx, 0, cz); g2.rotation.y = rot; group.add(g2);
      colliders.push({ x1: cx - 0.32, z1: cz - 0.32, x2: cx + 0.32, z2: cz + 0.32 });
    };
    for (let i = 0; i < 4; i++) chair(-5.35, 0.55 + i * 0.72, Math.PI / 2);
    for (let i = 0; i < 4; i++) chair(-4.65 + i * 0.78, 3.95, 0);
    /* طرابيزتين قهوة */
    for (const [tx, tz] of [[-4.35, 2.55], [-3.45, 1.35]]){
      cyl(0.32, 0.32, 0.04, 16, woodMat, tx, 0.46, tz);
      cyl(0.04, 0.04, 0.44, 10, aluMat, tx, 0.22, tz);
      cyl(0.22, 0.22, 0.03, 16, aluMat, tx, 0.02, tz);
      colliders.push({ x1: tx - 0.34, z1: tz - 0.34, x2: tx + 0.34, z2: tz + 0.34 });
    }
    /* نباتات */
    const plant = (px, pz) => {
      cyl(0.20, 0.16, 0.36, 12, new THREE.MeshStandardMaterial({ color: 0xcfd4d2, roughness: 0.8 }), px, 0.18, pz);
      cyl(0.03, 0.03, 0.42, 8, new THREE.MeshStandardMaterial({ color: 0x6b5a42, roughness: 0.9 }), px, 0.55, pz);
      for (let k = 0; k < 5; k++){
        const a = k * 1.26;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), leafMat);
        m.position.set(px + Math.cos(a) * 0.14, 0.82 + (k % 2) * 0.12, pz + Math.sin(a) * 0.14);
        m.scale.set(1, 0.7, 1); group.add(m);
      }
      colliders.push({ x1: px - 0.24, z1: pz - 0.24, x2: px + 0.24, z2: pz + 0.24 });
    };
    plant(-5.55, 4.05); plant(-1.05, 4.05); plant(5.55, 4.05);
    /* شبابيك على الحيطة الغربية + ستائر */
    for (const wz of [1.5, 3.3]){
      box(0.05, 1.55, 1.70, new THREE.MeshStandardMaterial({ color: 0xf2f7fa, emissive: 0xdcecf5, emissiveIntensity: 0.85, roughness: 0.4 }), -X + 0.08, 1.62, wz, false);
      box(0.06, 1.65, 0.10, aluMat, -X + 0.10, 1.62, wz - 0.90, false);
      box(0.06, 1.65, 0.10, aluMat, -X + 0.10, 1.62, wz + 0.90, false);
      box(0.06, 0.08, 1.90, aluMat, -X + 0.10, 2.44, wz, false);
      box(0.06, 0.08, 1.90, aluMat, -X + 0.10, 0.80, wz, false);
      /* ستارة */
      box(0.14, 1.86, 0.40, new THREE.MeshStandardMaterial({ color: 0xcdb894, roughness: 0.98 }), -X + 0.20, 1.52, wz - 1.02, false);
      box(0.14, 1.86, 0.40, new THREE.MeshStandardMaterial({ color: 0xcdb894, roughness: 0.98 }), -X + 0.20, 1.52, wz + 1.02, false);
      box(0.06, 0.06, 2.30, aluMat, -X + 0.20, 2.46, wz, false);
    }
    /* تلفزيون على الحيطة الغربية */
    box(0.08, 0.62, 1.05, darkMat, -X + 0.10, 1.95, -0.30, false);
    box(0.02, 0.54, 0.96, new THREE.MeshStandardMaterial({ color: 0x1a2730, emissive: 0x24333d, emissiveIntensity: 0.6 }), -X + 0.15, 1.95, -0.30, false);
    /* برادة مياه */
    box(0.36, 1.10, 0.36, new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.6 }), -2.05, 0.55, 4.05, true);
    cyl(0.14, 0.14, 0.34, 12, new THREE.MeshStandardMaterial({ color: 0x9fc6d8, transparent: true, opacity: 0.6, roughness: 0.2 }), -2.05, 1.28, 4.05);
    /* رف مجلات */
    box(0.42, 0.90, 0.30, woodDark, -1.45, 0.45, 4.05, true);
    for (let k = 0; k < 3; k++) box(0.36, 0.03, 0.26, woodMat, -1.45, 0.30 + k * 0.26, 4.05, false);
    /* سلة مهملات */
    cyl(0.16, 0.13, 0.42, 12, new THREE.MeshStandardMaterial({ color: 0x8d979b, roughness: 0.8 }), -0.85, 0.21, 4.10);
    /* لوحة المواعيد + دليل العيادة على الحيطة الشرقية */
    const ab = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), plateMat(512, 288, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 44);
      fitText(g, 'مواعيد العيادة', 34, 23, '#eef2f3', cw - 40, cw / 2);
      g.strokeStyle = '#c3cbcf'; g.lineWidth = 3;
      for (let k = 0; k < 4; k++){ const y = 80 + k * 46; g.beginPath(); g.moveTo(30, y); g.lineTo(cw - 30, y); g.stroke(); }
    }));
    ab.position.set(X - 0.03, 1.85, 2.9); ab.rotation.y = -Math.PI / 2; group.add(ab);
    const dir = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), plateMat(400, 308, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      fitText(g, 'الدليل', 40, 44, '#1d2a31', cw - 40, cw / 2);
      const rows = ['الاستقبال', 'غرف الكشف', 'الاستشارة', 'دورات المياه'];
      for (let k = 0; k < rows.length; k++){
        fitText(g, rows[k], 30, 110 + k * 52, '#3c4a51', cw - 60, cw / 2 + 20);
        g.fillStyle = '#2f6f6a'; g.beginPath(); g.arc(52, 110 + k * 52, 7, 0, Math.PI * 2); g.fill();
      }
    }));
    dir.position.set(X - 0.03, 1.70, 1.3); dir.rotation.y = -Math.PI / 2; group.add(dir);
    /* ساعة */
    cyl(0.20, 0.20, 0.05, 20, whiteMat, X - 0.06, 2.55, 0.6, 'x');
  }

  /* ---- غرفة الكشف ---- */
  {
    const RX0 = SPLIT + 0.1, RX1 = X, RZ0 = -Z, RZ1 = CZ;
    const cx = (RX0 + RX1) / 2;
    /* سرير كشف */
    const bx = cx + 0.6, bz = RZ0 + 1.35;
    box(1.90, 0.10, 0.70, whiteMat, bx, 0.68, bz, false);
    box(1.86, 0.16, 0.66, new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.9 }), bx, 0.80, bz, false);
    box(0.44, 0.13, 0.54, new THREE.MeshStandardMaterial({ color: 0xeef3f5, roughness: 0.95 }), bx - 0.68, 0.94, bz, false);
    box(0.36, 0.10, 0.46, new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.95 }), bx - 0.66, 1.05, bz, false);
    for (const px of [-0.80, 0.80]) for (const pz of [-0.26, 0.26]) box(0.05, 0.60, 0.05, aluMat, bx + px, 0.33, bz + pz, false);
    box(1.90, 0.05, 0.05, aluMat, bx, 0.63, bz + 0.36, false);
    box(1.90, 0.05, 0.05, aluMat, bx, 0.63, bz - 0.36, false);
    colliders.push({ x1: bx - 0.98, z1: bz - 0.40, x2: bx + 0.98, z2: bz + 0.40 });
    /* مكتب الدكتور */
    box(1.50, 0.06, 0.68, woodMat, RX0 + 1.05, 0.96, RZ1 - 1.05, false);
    for (const px of [-0.68, 0.68]) for (const pz of [-0.28, 0.28]) box(0.05, 0.94, 0.05, aluMat, RX0 + 1.05 + px, 0.47, RZ1 - 1.05 + pz, false);
    box(0.48, 0.32, 0.04, darkMat, RX0 + 0.85, 1.18, RZ1 - 1.20, false);
    box(0.42, 0.28, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), RX0 + 0.85, 1.18, RZ1 - 1.17, false);
    box(0.36, 0.02, 0.13, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), RX0 + 1.05, 1.00, RZ1 - 0.95, false);
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), RX0 + 1.05, 0.48, RZ1 - 1.72);
    cyl(0.04, 0.04, 0.44, 8, aluMat, RX0 + 1.05, 0.24, RZ1 - 1.72);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), RX0 + 1.05, 0.70, RZ1 - 1.90, false);
    /* كرسيين للزوار */
    for (let i = 0; i < 2; i++){
      const vx = RX0 + 2.25 + i * 0.62, vz = RZ1 - 1.05;
      box(0.46, 0.07, 0.44, greyMat, vx, 0.44, vz, false);
      box(0.46, 0.40, 0.06, greyMat, vx, 0.65, vz - 0.19, false);
      for (const px of [-0.18, 0.18]) box(0.05, 0.44, 0.05, aluMat, vx + px, 0.22, vz, false);
    }
    /* كابينة أدوات */
    box(1.10, 1.70, 0.42, whiteMat, RX1 - 0.75, 0.85, RZ0 + 0.35, true);
    box(0.98, 0.62, 0.03, new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.45, roughness: 0.15 }), RX1 - 0.75, 1.35, RZ0 + 0.57, false);
    box(0.98, 0.62, 0.03, new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.45, roughness: 0.15 }), RX1 - 0.75, 0.65, RZ0 + 0.57, false);
    for (const hy of [1.35, 0.65]) box(0.20, 0.02, 0.03, aluMat, RX1 - 0.75, hy, RZ0 + 0.60, false);
    /* حوض غسيل + صابون */
    box(0.70, 0.14, 0.44, chromeMat, RX0 + 0.75, 0.90, RZ0 + 0.40, false);
    box(0.64, 0.62, 0.40, whiteMat, RX0 + 0.75, 0.52, RZ0 + 0.40, true);
    cyl(0.02, 0.02, 0.26, 8, chromeMat, RX0 + 0.75, 1.05, RZ0 + 0.58);
    box(0.10, 0.18, 0.10, whiteMat, RX0 + 0.40, 1.05, RZ0 + 0.34, false);
    /* ستارة خصوصية */
    const curA = new THREE.MeshStandardMaterial({ color: 0xd7e4e8, roughness: 0.99 });
    const curB = new THREE.MeshStandardMaterial({ color: 0xbfd2d8, roughness: 0.99 });
    for (let k = 0; k < 8; k++)
      box(0.08 + (k % 2) * 0.05, 1.76, 0.33, k % 2 ? curB : curA, bx - 1.18 + (k % 2) * 0.07, 1.04, bz - 0.95 + k * 0.27, false);
    box(0.07, 0.07, 2.30, aluMat, bx - 1.15, 1.96, bz, false);
    for (const rz of [-0.95, 0.95]) box(0.09, 0.09, 0.09, aluMat, bx - 1.15, 1.96, bz + rz, false);
    /* منشر ضغط + سماعة على الحيطة */
    box(0.26, 0.34, 0.10, whiteMat, RX1 - 0.06, 1.45, RZ1 - 0.60, false);
    cyl(0.10, 0.10, 0.05, 14, whiteMat, RX1 - 0.06, 1.45, RZ1 - 0.60, 'x');
    box(0.02, 0.16, 0.12, darkMat, RX1 - 0.08, 1.45, RZ1 - 0.60, false);
    /* لمبة كشف متنقلة */
    cyl(0.14, 0.16, 0.04, 14, aluMat, RX0 + 3.05, 0.02, RZ1 - 1.85);
    cyl(0.03, 0.03, 1.85, 8, aluMat, RX0 + 3.05, 0.94, RZ1 - 1.85);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 14), whiteMat);
    lamp.position.set(RX0 + 3.05, 1.92, RZ1 - 1.85); lamp.rotation.x = 0.6; group.add(lamp);
    const pl = new THREE.PointLight(0xfff6e8, 0.55, 4.2, 2); pl.position.set(RX0 + 3.05, 1.85, RZ1 - 1.75); scene.add(pl); lights.push(pl);
    /* لوحة معلومات طبية + ساعة */
    const mb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), plateMat(360, 240, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      fitText(g, 'إرشادات الكشف', 30, 34, '#1d2a31', cw - 30, cw / 2);
      for (let k = 0; k < 4; k++){ g.strokeStyle = '#c3cbcf'; g.lineWidth = 3; g.beginPath(); g.moveTo(28, 80 + k * 40); g.lineTo(cw - 28, 80 + k * 40); g.stroke(); }
    }));
    mb.position.set(RX1 - 0.03, 1.90, RZ0 + 2.05); mb.rotation.y = -Math.PI / 2; group.add(mb);
    cyl(0.16, 0.16, 0.04, 18, whiteMat, RX1 - 0.05, 2.60, RZ1 - 0.35, 'x');
  }

  /* ---- غرفة الاستشارة ---- */
  {
    const OX0 = -X, OX1 = SPLIT - 0.1, OZ0 = -Z, OZ1 = CZ;
    const ocx = (OX0 + OX1) / 2;
    /* مكتب خشبي */
    box(1.80, 0.07, 0.80, woodMat, ocx + 0.2, 0.97, OZ0 + 1.35, false);
    box(1.80, 0.70, 0.06, woodDark, ocx + 0.2, 0.62, OZ0 + 1.72, false);
    for (const px of [-0.82, 0.82]) box(0.06, 0.94, 0.72, woodDark, ocx + 0.2 + px, 0.47, OZ0 + 1.35, false);
    colliders.push({ x1: ocx - 0.72, z1: OZ0 + 0.93, x2: ocx + 1.12, z2: OZ0 + 1.77 });
    /* مونيتور + لمبة مكتب */
    box(0.48, 0.32, 0.04, darkMat, ocx + 0.2, 1.20, OZ0 + 1.50, false);
    box(0.42, 0.28, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), ocx + 0.2, 1.20, OZ0 + 1.53, false);
    cyl(0.09, 0.11, 0.03, 12, darkMat, ocx + 1.05, 1.02, OZ0 + 1.10);
    cyl(0.02, 0.02, 0.34, 8, aluMat, ocx + 1.05, 1.20, OZ0 + 1.10);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.7, side: THREE.DoubleSide }));
    shade.position.set(ocx + 1.05, 1.38, OZ0 + 1.10); group.add(shade);
    /* ٣ كراسي */
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), ocx + 0.2, 0.48, OZ0 + 2.20);
    cyl(0.04, 0.04, 0.44, 8, aluMat, ocx + 0.2, 0.24, OZ0 + 2.20);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), ocx + 0.2, 0.70, OZ0 + 2.38, false);
    for (const [vx, vz] of [[ocx - 0.85, OZ0 + 2.35], [ocx + 1.05, OZ0 + 2.35]]){
      box(0.46, 0.07, 0.44, greyMat, vx, 0.44, vz, false);
      box(0.46, 0.40, 0.06, greyMat, vx, 0.65, vz + 0.19, false);
      for (const px of [-0.18, 0.18]) box(0.05, 0.44, 0.05, aluMat, vx + px, 0.22, vz, false);
    }
    /* مكتبة كتب على الحيطة الغربية */
    box(0.06, 1.90, 1.60, woodDark, OX0 + 0.12, 0.95, OZ0 + 1.90, false);          // ظهر المكتبة
    for (const dz of [-0.79, 0.79]) box(0.34, 1.90, 0.05, woodDark, OX0 + 0.26, 0.95, OZ0 + 1.90 + dz, false);
    box(0.34, 0.06, 1.60, woodDark, OX0 + 0.26, 1.87, OZ0 + 1.90, false);
    colliders.push({ x1: OX0, z1: OZ0 + 1.10, x2: OX0 + 0.44, z2: OZ0 + 2.70 });
    for (let k = 0; k < 4; k++){
      const sy = 0.24 + k * 0.44;
      box(0.32, 0.04, 1.56, woodMat, OX0 + 0.26, sy, OZ0 + 1.90, false);
      let bz = OZ0 + 1.20;
      for (let b = 0; b < 7; b++){
        const bw = 0.07 + rnd() * 0.05, bh = 0.20 + rnd() * 0.10;
        box(0.20, bh, bw, new THREE.MeshStandardMaterial({ color: [0x8a4b3c, 0x3c5a6b, 0x6b6a4a, 0x5a4a6b][(b + k) % 4], roughness: 0.85 }),
            OX0 + 0.26, sy + 0.02 + bh / 2, bz, false);
        bz += bw + 0.03;
      }
    }
    /* دولاب ملفات */
    box(0.50, 1.35, 0.60, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.6 }), OX1 - 0.55, 0.68, OZ0 + 0.55, true);
    for (let k = 0; k < 3; k++) box(0.03, 0.30, 0.52, aluMat, OX1 - 0.81, 0.35 + k * 0.36, OZ0 + 0.55, false);
    /* طرابيزة جانبية + نبات */
    box(0.50, 0.50, 0.50, woodDark, OX1 - 0.55, 0.25, OZ1 - 0.70, true);
    cyl(0.18, 0.15, 0.32, 12, new THREE.MeshStandardMaterial({ color: 0xcfd4d2, roughness: 0.8 }), OX1 - 0.55, 0.66, OZ1 - 0.70);
    for (let k = 0; k < 4; k++){
      const a = k * 1.57;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), leafMat);
      m.position.set(OX1 - 0.55 + Math.cos(a) * 0.11, 0.92, OZ1 - 0.70 + Math.sin(a) * 0.11);
      m.scale.set(1, 0.7, 1); group.add(m);
    }
    /* شباك على الحيطة الشمالية + ستارة */
    box(1.70, 1.50, 0.05, new THREE.MeshStandardMaterial({ color: 0xf2f7fa, emissive: 0xdcecf5, emissiveIntensity: 0.85, roughness: 0.4 }), ocx - 0.6, 1.62, OZ0 + 0.09, false);
    box(1.90, 0.08, 0.06, aluMat, ocx - 0.6, 2.42, OZ0 + 0.11, false);
    box(1.90, 0.08, 0.06, aluMat, ocx - 0.6, 0.82, OZ0 + 0.11, false);
    box(0.10, 1.80, 0.34, fabricMat, ocx - 1.60, 1.55, OZ0 + 0.16, false);
    box(0.10, 1.80, 0.34, fabricMat, ocx + 0.40, 1.55, OZ0 + 0.16, false);
  }

  /* ---- مساحة الموظفين: محطتين + خزائن ---- */
  {
    const WX = 3.9, WZ = 0.05;
    for (let i = 0; i < 2; i++){
      const wx = WX + i * 1.35;
      box(1.20, 0.06, 0.66, woodMat, wx, 0.95, WZ, false);
      for (const px of [-0.54, 0.54]) for (const pz of [-0.26, 0.26]) box(0.05, 0.92, 0.05, aluMat, wx + px, 0.46, WZ + pz, false);
      box(0.46, 0.30, 0.04, darkMat, wx, 1.18, WZ - 0.14, false);
      box(0.40, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), wx, 1.18, WZ - 0.11, false);
      box(0.34, 0.02, 0.12, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), wx, 0.99, WZ + 0.10, false);
      cyl(0.19, 0.21, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), wx, 0.48, WZ + 0.66);
      cyl(0.04, 0.04, 0.44, 8, aluMat, wx, 0.24, WZ + 0.66);
      box(0.34, 0.34, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), wx, 0.70, WZ + 0.84, false);
      colliders.push({ x1: wx - 0.62, z1: WZ - 0.36, x2: wx + 0.62, z2: WZ + 0.36 });
    }
    /* خزائن تخزين + لوحة إعلانات */
    box(1.60, 1.90, 0.42, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), 4.55, 0.95, CZ + 0.42, true);
    for (let k = 0; k < 3; k++) box(0.03, 1.80, 0.02, aluMat, 4.00 + k * 0.55, 0.95, CZ + 0.64, false);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), plateMat(400, 280, (g, cw, ch) => {
      g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#9a8a6a'; g.lineWidth = 8; g.strokeRect(4, 4, cw - 8, ch - 8);
      g.fillStyle = '#ffffff'; g.fillRect(40, 60, 140, 90); g.fillRect(220, 60, 140, 90);
      g.fillStyle = '#f2e6c8'; g.fillRect(40, 180, 320, 70);
    }));
    nb.position.set(4.55, 1.70, CZ + 0.02); group.add(nb);
    /* طابعة */
    box(0.46, 0.24, 0.38, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), 6.35 - 0.9, 1.02, CZ + 0.55, false);
  }

  /* ---- إضاءة و سقف ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.8, roughness: 0.5 });
  for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 2; iz++)
    box(1.10, 0.04, 0.55, panelMat, -4.0 + ix * 4.0, H - 0.05, -1.9 + iz * 3.6, false);
  const l1 = new THREE.PointLight(0xfff3e2, 0.55, 12, 1.9); l1.position.set(-3.6, H - 0.45, 1.6); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 0.55, 12, 1.9); l2.position.set(2.4, H - 0.45, 1.6); scene.add(l2); lights.push(l2);
  const l3 = new THREE.PointLight(0xfff3e2, 0.45, 9, 1.9); l3.position.set(-3.4, H - 0.45, -2.6); scene.add(l3); lights.push(l3);
  const l4 = new THREE.PointLight(0xfff3e2, 0.45, 9, 1.9); l4.position.set(2.6, H - 0.45, -2.6); scene.add(l4); lights.push(l4);
  const amb = new THREE.AmbientLight(0xf0ece4, 0.30); scene.add(amb);

  return {
    def: { id: roomDef.id, room: 'clinic', cleanScene: true, fog: { color: 0xb9c4cc, density: 0 }, spawn: { x: ENTRY_X, z: Z - 1.0, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'clinic', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

async function buildER({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 11, D = 8, H = 3.0, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 5.5 , 4
  const rnd = (() => { let s = 9137; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 209 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.93 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2 });
  const aluMat   = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const blueMat  = new THREE.MeshStandardMaterial({ color: 0x8fb6c9, roughness: 0.7 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.35, roughness: 0.45 });
  const redMat   = new THREE.MeshStandardMaterial({ color: 0xa83c3c, roughness: 0.7 });
  const curMat   = new THREE.MeshStandardMaterial({ color: 0xe6eef0, roughness: 0.99 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 60, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 38, 118, '#4d5c63', cw - 40, cw / 2);
  });

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحيطة الجنوبية: باب مزدوج عريض لنقل السرير ---- */
  const DOOR_W = 1.9, DOOR_H = 2.20, ENTRY_X = -2.6;
  {
    const a0 = -X, a1 = ENTRY_X - DOOR_W/2, b0 = ENTRY_X + DOOR_W/2, b1 = X;
    box(a1 - a0, H, T, wallMat, (a0 + a1)/2, H/2, Z + T/2, false);
    box(b1 - b0, H, T, wallMat, (b0 + b1)/2, H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, ENTRY_X, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: ENTRY_X - DOOR_W/2, z2: Z + 0.4 });
    colliders.push({ x1: ENTRY_X + DOOR_W/2, z1: Z, x2: X, z2: Z + 0.4 });
    /* دفتين زجاج */
    for (const sgn of [-1, 1]){
      const dx = ENTRY_X + sgn * DOOR_W/4;
      box(DOOR_W/2 - 0.04, DOOR_H, 0.06, glassMat, dx, DOOR_H/2, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.10, 0.10, aluMat, dx, DOOR_H - 0.05, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.16, 0.10, aluMat, dx, 0.08, Z + 0.06, false);
      box(0.06, DOOR_H, 0.10, aluMat, dx - sgn * (DOOR_W/4 - 0.02), DOOR_H/2, Z + 0.06, false);
    }
    box(DOOR_W + 0.2, 0.08, 0.16, aluMat, ENTRY_X, DOOR_H + 0.04, Z + 0.02, false);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), plate('الطوارئ', 'EMERGENCY', 2.6, 0.6));
    p.position.set(ENTRY_X, DOOR_H + 0.52, Z - 0.02); p.rotation.y = Math.PI; group.add(p);
  }
  box(W, H, T, wallMat, 0, H/2, -Z - T/2, false);
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* ---- سريرين + ستائر + مونيتورات + ستاندات محاليل ---- */
  const bed = (bx, bz) => {
    box(1.95, 0.12, 0.86, steelMat, bx, 0.62, bz, false);
    box(1.90, 0.18, 0.80, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0 }), bx, 0.78, bz, false);
    box(1.90, 0.03, 0.80, new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 1.0 }), bx, 0.88, bz, false);
    box(0.44, 0.12, 0.56, new THREE.MeshStandardMaterial({ color: 0xeef3f5, roughness: 0.95 }), bx - 0.70, 0.93, bz, false);
    for (const px of [-0.85, 0.85]) for (const pz of [-0.32, 0.32]) box(0.06, 0.56, 0.06, aluMat, bx + px, 0.30, bz + pz, false);
    for (const px of [-0.85, 0.85]) box(0.06, 0.05, 0.72, aluMat, bx + px, 0.58, bz, false);
    /* مسند راس و رجل */
    box(0.08, 0.42, 0.86, steelMat, bx - 0.98, 0.94, bz, false);
    box(0.08, 0.34, 0.86, steelMat, bx + 0.98, 0.90, bz, false);
    /* عجلات */
    for (const px of [-0.82, 0.82]) for (const pz of [-0.34, 0.34]) cyl(0.07, 0.07, 0.04, 10, darkMat, bx + px, 0.07, bz + pz, 'x');
    colliders.push({ x1: bx - 1.05, z1: bz - 0.48, x2: bx + 1.05, z2: bz + 0.48 });
    /* طرابيزة سرير متحركة */
    box(0.56, 0.05, 0.42, steelMat, bx + 1.35, 0.92, bz, false);
    box(0.05, 0.88, 0.05, aluMat, bx + 1.35, 0.45, bz + 0.18, false);
    cyl(0.16, 0.16, 0.03, 12, aluMat, bx + 1.35, 0.03, bz + 0.18);
    /* مونيتور على الحيطة */
    box(0.42, 0.30, 0.06, darkMat, bx, 1.62, -Z + 0.10, false);
    box(0.36, 0.24, 0.02, new THREE.MeshStandardMaterial({ color: 0x1d3a2e, emissive: 0x2e6b52, emissiveIntensity: 0.7 }), bx, 1.62, -Z + 0.14, false);
    /* منافذ أكسجين و شفط */
    for (const ox of [-0.35, 0.35]){
      box(0.16, 0.22, 0.05, steelMat, bx + ox, 1.18, -Z + 0.10, false);
      cyl(0.04, 0.04, 0.06, 8, blueMat, bx + ox, 1.22, -Z + 0.14, 'z');
    }
    /* ستاند محلول */
    cyl(0.16, 0.16, 0.03, 12, aluMat, bx + 1.05, 0.03, bz - 0.55);
    cyl(0.025, 0.025, 1.90, 8, aluMat, bx + 1.05, 0.95, bz - 0.55);
    box(0.30, 0.02, 0.02, aluMat, bx + 1.05, 1.85, bz - 0.55, false);
    box(0.16, 0.24, 0.10, new THREE.MeshStandardMaterial({ color: 0xd8e8ef, transparent: true, opacity: 0.7, roughness: 0.2 }), bx + 1.05, 1.72, bz - 0.55, false);
    /* لمبة كشف سقفية */
    cyl(0.02, 0.02, 0.42, 8, aluMat, bx, H - 0.21, bz);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.16, 14), whiteMat);
    lamp.position.set(bx, H - 0.46, bz); group.add(lamp);
    const pl = new THREE.PointLight(0xfff6e8, 0.5, 4.0, 2); pl.position.set(bx, H - 0.55, bz); scene.add(pl); lights.push(pl);
  };
  bed(-2.3, -2.75); bed(1.6, -2.75);
  /* ستائر خصوصية بين السريرين و حولهم */
  {
    box(0.05, 0.05, 3.4, aluMat, 0.0, 2.02, -2.6, false);
    for (let k = 0; k < 9; k++)
      box(0.05 + (k % 2) * 0.03, 1.80, 0.26, curMat, 0.0 + (k % 2) * 0.05, 1.06, -3.6 + k * 0.26, false);
  }

  /* ---- عربة الطوارئ + ديفبريليتور ---- */
  {
    const tx = 4.85, tz = -3.2;
    box(0.62, 0.92, 0.48, new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.3, roughness: 0.5 }), tx, 0.50, tz, true);
    for (let k = 0; k < 4; k++) box(0.56, 0.17, 0.02, new THREE.MeshStandardMaterial({ color: 0xeef2f3, roughness: 0.5 }), tx, 0.16 + k * 0.22, tz + 0.25, false);
    for (let k = 0; k < 4; k++) box(0.20, 0.02, 0.03, aluMat, tx, 0.20 + k * 0.22, tz + 0.27, false);
    for (const px of [-0.26, 0.26]) for (const pz of [-0.20, 0.20]) cyl(0.06, 0.06, 0.04, 10, darkMat, tx + px, 0.05, tz + pz, 'x');
    /* ديفبريليتور فوقها */
    const defMat = new THREE.MeshStandardMaterial({ color: 0x2f4a5c, roughness: 0.55 });
    box(0.44, 0.14, 0.34, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.5 }), tx, 1.03, tz, false); /* قاعدة */
    box(0.42, 0.26, 0.32, defMat, tx, 1.22, tz, false);                                                     /* جسم */
    box(0.34, 0.20, 0.02, new THREE.MeshStandardMaterial({ color: 0x0e1a22, roughness: 0.3 }), tx - 0.02, 1.24, tz + 0.17, false); /* شاشة */
    box(0.30, 0.13, 0.01, new THREE.MeshStandardMaterial({ color: 0x0a1a12, emissive: 0x35c46a, emissiveIntensity: 0.85 }), tx - 0.02, 1.24, tz + 0.185, false);
    box(0.08, 0.03, 0.02, new THREE.MeshStandardMaterial({ color: 0xd94b4b, emissive: 0x8a2020, emissiveIntensity: 0.6 }), tx + 0.13, 1.33, tz + 0.17, false); /* زرار أحمر */
    box(0.10, 0.03, 0.02, new THREE.MeshStandardMaterial({ color: 0x3f6b46 }), tx + 0.13, 1.28, tz + 0.17, false);
    /* مسند + أقطاب */
    box(0.20, 0.02, 0.12, darkMat, tx, 1.36, tz - 0.06, false);
    for (const px of [-0.13, 0.13]) box(0.09, 0.05, 0.09, new THREE.MeshStandardMaterial({ color: 0xc9d0d4, roughness: 0.5 }), tx + px, 1.39, tz - 0.06, false);
    cyl(0.015, 0.015, 0.30, 6, darkMat, tx + 0.19, 1.42, tz - 0.06, 'x');
  }
  /* ---- خزائن مستلزمات + PPE + معقم ---- */
  {
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xe8edef, roughness: 0.6 });
    const cabIn  = new THREE.MeshStandardMaterial({ color: 0xd2dade, roughness: 0.85 });
    const cw2 = 1.30, cd2 = 0.42, cx2 = 3.4, cz2 = -Z + 0.12 + cd2 / 2;
    box(cw2, 1.92, 0.02, cabIn, cx2, 0.96, -Z + 0.12, false);            /* ضهر */
    for (const px of [-cw2/2, cw2/2]) box(0.03, 1.92, cd2, cabMat, cx2 + px, 0.96, cz2, false);
    box(cw2, 0.04, cd2, cabMat, cx2, 1.90, cz2, false);
    box(cw2, 0.06, cd2, cabMat, cx2, 0.03, cz2, false);
    for (const sy of [0.52, 1.02, 1.50]) box(cw2 - 0.06, 0.025, cd2 - 0.04, cabMat, cx2, sy, cz2, false);
    /* محتويات: علب و مستلزمات ملوّنة */
    const supCols = [0xd8e3e8, 0xc9d8df, 0xe6e0d2, 0xd7e4d8, 0xdfe4e6];
    for (let si = 0; si < 3; si++){
      const sy = (si === 0 ? 0.52 : si === 1 ? 1.02 : 1.50) + 0.015;
      for (let k = 0; k < 4; k++){
        const bw = 0.24, bh = 0.20 + (k % 2) * 0.06;
        box(bw, bh, 0.26, new THREE.MeshStandardMaterial({ color: supCols[(si + k) % supCols.length], roughness: 0.8 }),
            cx2 - 0.44 + k * 0.29, sy + bh / 2, cz2 + 0.02, false);
      }
    }
    /* أبواب زجاج */
    for (const px of [-0.32, 0.32]){
      box(0.60, 1.80, 0.02, new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.30, roughness: 0.08 }), cx2 + px, 0.96, -Z + 0.13 + cd2 + 0.01, false);
      box(0.60, 0.03, 0.03, aluMat, cx2 + px, 1.86, -Z + 0.13 + cd2 + 0.01, false);
      box(0.60, 0.03, 0.03, aluMat, cx2 + px, 0.07, -Z + 0.13 + cd2 + 0.01, false);
    }
    box(0.03, 0.34, 0.03, aluMat, cx2 - 0.03, 1.05, -Z + 0.16 + cd2, false);
    box(0.03, 0.34, 0.03, aluMat, cx2 + 0.03, 1.05, -Z + 0.16 + cd2, false);
    box(cw2 + 0.06, 0.05, cd2 + 0.04, steelMat, cx2, 1.94, cz2, false);
    /* معلق PPE */
    box(0.46, 0.02, 0.30, aluMat, 4.75, 1.75, -Z + 0.20, false);
    box(0.30, 0.60, 0.10, new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.95 }), 4.75, 1.42, -Z + 0.20, false);
    /* معقم على الحيطة */
    box(0.14, 0.24, 0.10, whiteMat, 5.2, 1.30, -Z + 0.10, false);
    /* معلق قفازات + معقم + خزانة مجاري تنفس */
    box(0.26, 0.14, 0.09, whiteMat, 2.35, 1.35, -Z + 0.10, false);
    box(0.20, 0.26, 0.08, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), 2.75, 1.30, -Z + 0.10, false);
    box(0.52, 0.40, 0.20, new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.3, roughness: 0.5 }), 4.20, 1.55, -Z + 0.16, false);
    box(0.46, 0.03, 0.02, aluMat, 4.20, 1.55, -Z + 0.27, false);
    /* ساعة كبيرة + لوحة إجراءات الطوارئ */
    cyl(0.24, 0.24, 0.05, 20, whiteMat, 2.0, 2.55, -Z + 0.06, 'z');
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), plateMat(420, 280, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#a83c3c'; g.fillRect(0, 0, cw, 40);
      fitText(g, 'إجراءات الطوارئ', 30, 21, '#eef2f3', cw - 40, cw / 2);
      for (let k = 0; k < 5; k++){ g.strokeStyle = '#c3cbcf'; g.lineWidth = 3; g.beginPath(); g.moveTo(28, 72 + k * 40); g.lineTo(cw - 28, 72 + k * 40); g.stroke(); }
    }));
    pb.position.set(0.6, 1.95, -Z + 0.06); group.add(pb);
  }

  /* ---- منطقة التحضير: ستانلس + حوض + ثلاجة أدوية + كمبيوتر ---- */
  {
    const cz = 2.95, cx0 = 2.2, cx1 = 5.2;
    box(cx1 - cx0, 0.90, 0.60, new THREE.MeshStandardMaterial({ color: 0xeef2f3, roughness: 0.65 }), (cx0 + cx1)/2, 0.45, cz, true);
    box(cx1 - cx0 - 0.10, 0.10, 0.52, new THREE.MeshStandardMaterial({ color: 0x5a666c, roughness: 0.9 }), (cx0 + cx1)/2, 0.05, cz - 0.02, false);
    for (let k = 0; k < 4; k++)
      box(0.70, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.6 }), cx0 + 1.05 + k * 0.74, 0.62, cz - 0.31, false);
    for (let k = 0; k < 4; k++)
      box(0.24, 0.025, 0.03, aluMat, cx0 + 1.05 + k * 0.74, 0.70, cz - 0.33, false);
    for (let k = 0; k < 4; k++)
      box(0.02, 0.30, 0.02, new THREE.MeshStandardMaterial({ color: 0xc2cacd, roughness: 0.8 }), cx0 + 0.70 + k * 0.74, 0.62, cz - 0.32, false);
    box(cx1 - cx0 - 0.04, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xc2cacd, roughness: 0.8 }), (cx0 + cx1)/2, 0.86, cz - 0.32, false);
    box(cx1 - cx0 + 0.06, 0.06, 0.64, new THREE.MeshStandardMaterial({ color: 0xf0f3f4, metalness: 0.35, roughness: 0.35 }), (cx0 + cx1)/2, 0.93, cz, false);
    /* حوض مدمج */
    box(0.62, 0.05, 0.46, new THREE.MeshStandardMaterial({ color: 0xdde3e6, metalness: 0.45, roughness: 0.28 }), cx0 + 0.55, 0.955, cz, false);
    box(0.50, 0.03, 0.34, new THREE.MeshStandardMaterial({ color: 0x8f9aa0, metalness: 0.5, roughness: 0.35 }), cx0 + 0.55, 0.935, cz, false);
    box(0.44, 0.12, 0.28, new THREE.MeshStandardMaterial({ color: 0x7d888e, metalness: 0.5, roughness: 0.4 }), cx0 + 0.55, 0.88, cz, false);
    cyl(0.02, 0.02, 0.28, 8, chromeMat, cx0 + 0.55, 1.10, cz - 0.18);
    box(0.10, 0.16, 0.10, whiteMat, cx0 + 0.85, 1.04, cz - 0.22, false);
    box(0.14, 0.20, 0.08, whiteMat, cx0 + 1.10, 1.06, cz - 0.22, false);
    /* خزائن فوق */
    const upMat = new THREE.MeshStandardMaterial({ color: 0xf2f6f7, roughness: 0.55 });
    const upFace = new THREE.MeshStandardMaterial({ color: 0xe6ecee, roughness: 0.6 });
    box(1.64, 0.72, 0.36, upMat, cx0 + 1.9, 1.95, cz - 0.12, false);
    for (let k = 0; k < 3; k++)
      box(0.50, 0.64, 0.03, upFace, cx0 + 1.9 - 0.54 + k * 0.54, 1.95, cz + 0.05, false);
    for (let k = 0; k < 2; k++)
      for (const hx of [-0.03, 0.03]) box(0.025, 0.16, 0.025, aluMat, cx0 + 1.9 - 0.27 + k * 0.54 + hx, 1.88, cz + 0.08, false);
    box(1.64, 0.02, 0.36, new THREE.MeshStandardMaterial({ color: 0xdfe6e8, roughness: 0.7 }), cx0 + 1.9, 1.585, cz - 0.12, false);
    /* ثلاجة أدوية */
    box(0.70, 1.55, 0.62, new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.55, roughness: 0.32 }), 5.05, 0.78, 1.75, true);
    box(0.62, 1.36, 0.03, new THREE.MeshStandardMaterial({ color: 0xdbe3e6, metalness: 0.5, roughness: 0.3 }), 5.05, 0.80, 2.07, false);
    box(0.62, 0.06, 0.05, aluMat, 5.05, 1.50, 2.07, false);
    box(0.56, 1.10, 0.04, new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.5, roughness: 0.1 }), 5.05, 0.90, 2.08, false);
    box(0.06, 0.30, 0.05, aluMat, 4.78, 0.90, 2.10, false);
    box(0.30, 0.10, 0.02, new THREE.MeshStandardMaterial({ color: 0x1b262c, roughness: 0.4 }), 5.05, 1.52, 2.08, false);
    box(0.24, 0.06, 0.01, new THREE.MeshStandardMaterial({ color: 0x0a1a12, emissive: 0x46c07a, emissiveIntensity: 0.8 }), 5.05, 1.52, 2.10, false);
    for (let k = 0; k < 3; k++) box(0.50, 0.02, 0.01, aluMat, 5.05, 0.45 + k * 0.35, 2.07, false);
    /* محطة كمبيوتر */
    box(1.10, 0.06, 0.60, whiteMat, 3.35, 0.96, 1.75, false);
    for (const px of [-0.48, 0.48]) for (const pz of [-0.24, 0.24]) box(0.05, 0.94, 0.05, aluMat, 3.35 + px, 0.47, 1.75 + pz, false);
    box(0.46, 0.30, 0.04, darkMat, 3.35, 1.18, 1.62, false);
    box(0.40, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), 3.35, 1.18, 1.65, false);
    box(0.34, 0.02, 0.12, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), 3.35, 1.00, 1.92, false);
    box(0.20, 0.08, 0.22, darkMat, 3.90, 1.00, 1.80, false);
    box(0.42, 0.22, 0.34, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), 4.20, 1.08, 1.80, false);
    /* كرسي مكتب + كيبورد + تليفون + ملفات */
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 3.35, 0.48, 2.35);
    cyl(0.04, 0.04, 0.44, 8, aluMat, 3.35, 0.24, 2.35);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 3.35, 0.70, 2.53, false);
    box(0.34, 0.02, 0.12, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), 3.35, 1.00, 1.95, false);
    box(0.18, 0.07, 0.20, darkMat, 3.72, 1.02, 1.78, false);
    box(0.24, 0.06, 0.30, whiteMat, 2.95, 1.02, 1.80, false);
  }

  /* ---- مكتب الموظفين + خزانة ملفات + لوحة إشعارات ---- */
  {
    box(1.70, 0.06, 0.70, whiteMat, 1.2, 0.96, 1.55, false);
    for (const px of [-0.76, 0.76]) for (const pz of [-0.28, 0.28]) box(0.05, 0.94, 0.05, aluMat, 1.2 + px, 0.47, 1.55 + pz, false);
    box(0.46, 0.30, 0.04, darkMat, 1.2, 1.18, 1.42, false);
    box(0.40, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), 1.2, 1.18, 1.45, false);
    for (const [cx2, cz2] of [[0.75, 2.10], [1.65, 2.10]]){
      cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), cx2, 0.48, cz2);
      cyl(0.04, 0.04, 0.44, 8, aluMat, cx2, 0.24, cz2);
      box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), cx2, 0.70, cz2 + 0.18, false);
    }
    box(0.55, 1.30, 0.60, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.6 }), 0.05, 0.65, 1.55, true);
    for (let k = 0; k < 3; k++) box(0.03, 0.28, 0.52, aluMat, 0.05, 0.32 + k * 0.34, 1.85, false);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.68), plateMat(400, 272, (g, cw, ch) => {
      g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#9a8a6a'; g.lineWidth = 8; g.strokeRect(4, 4, cw - 8, ch - 8);
      g.fillStyle = '#ffffff'; g.fillRect(40, 56, 140, 90); g.fillRect(220, 56, 140, 90);
      g.fillStyle = '#f2e6c8'; g.fillRect(40, 172, 320, 66);
    }));
    nb.position.set(1.2, 1.90, -0.02); nb.rotation.y = Math.PI; group.add(nb);
  }

  /* ---- محطة غسل اليدين عند المدخل ---- */
  {
    box(0.80, 0.90, 0.46, whiteMat, -4.85, 0.45, 2.60, true);
    box(0.84, 0.06, 0.50, steelMat, -4.85, 0.93, 2.60, false);
    box(0.52, 0.08, 0.34, chromeMat, -4.85, 0.94, 2.60, false);
    cyl(0.02, 0.02, 0.26, 8, chromeMat, -4.85, 1.08, 2.42);
    box(0.12, 0.22, 0.09, whiteMat, -5.12, 1.12, 2.60, false);
    box(0.16, 0.26, 0.10, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.6 }), -4.55, 1.14, 2.60, false);
  }

  /* ---- كرسي متحرك + ستراتشر في منطقة النقل ---- */
  {
    /* كرسي متحرك */
    const wx = -3.6, wz = 2.2;
    const wcFab = new THREE.MeshStandardMaterial({ color: 0x33454f, roughness: 0.85 });
    const wcTyre = new THREE.MeshStandardMaterial({ color: 0x2a3136, roughness: 0.95 });
    const wcHub = new THREE.MeshStandardMaterial({ color: 0xd6dde1, metalness: 0.6, roughness: 0.3 });
    /* الكرسي بمواجهة الباب (شمال) */
    box(0.46, 0.06, 0.44, wcFab, wx, 0.50, wz, false);                       /* القعدة */
    box(0.46, 0.44, 0.05, wcFab, wx, 0.74, wz - 0.20, false);                /* الضهر */
    for (const px of [-0.25, 0.25]){                                          /* العجل الكبير */
      cyl(0.28, 0.28, 0.04, 18, wcTyre, wx + px, 0.30, wz - 0.06, 'x');
      cyl(0.20, 0.20, 0.045, 16, wcHub, wx + px, 0.30, wz - 0.06, 'x');
      cyl(0.05, 0.05, 0.05, 10, aluMat, wx + px, 0.30, wz - 0.06, 'x');
      for (let k = 0; k < 4; k++) box(0.02, 0.36, 0.02, aluMat, wx + px * 1.02, 0.30, wz - 0.06, false);
    }
    for (const px of [-0.19, 0.19]){                                          /* العجل الصغير */
      cyl(0.08, 0.08, 0.035, 12, wcTyre, wx + px, 0.09, wz + 0.24, 'x');
      box(0.03, 0.22, 0.03, aluMat, wx + px, 0.20, wz + 0.24, false);
    }
    for (const px of [-0.25, 0.25]){                                          /* الهيكل + المسند */
      box(0.035, 0.30, 0.035, aluMat, wx + px, 0.72, wz - 0.20, false);
      box(0.035, 0.52, 0.035, aluMat, wx + px, 0.26, wz + 0.20, false);
      box(0.035, 0.035, 0.46, aluMat, wx + px, 0.50, wz - 0.02, false);
      box(0.05, 0.04, 0.36, new THREE.MeshStandardMaterial({ color: 0x22282c, roughness: 0.9 }), wx + px, 0.68, wz - 0.02, false);
      box(0.06, 0.03, 0.20, aluMat, wx + px, 0.16, wz + 0.36, false);          /* مسند القدم */
    }
    box(0.46, 0.03, 0.03, aluMat, wx, 0.18, wz + 0.36, false);
    box(0.44, 0.03, 0.03, aluMat, wx, 0.30, wz - 0.20, false);
    colliders.push({ x1: wx - 0.35, z1: wz - 0.4, x2: wx + 0.35, z2: wz + 0.35 });
    /* ستراتشر متحرك */
    const sx = 3.4, sz = 3.3;
    box(1.95, 0.10, 0.70, steelMat, sx, 0.72, sz, false);
    box(1.90, 0.12, 0.64, new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.95 }), sx, 0.82, sz, false);
    for (const px of [-0.80, 0.80]) for (const pz of [-0.24, 0.24]) cyl(0.08, 0.08, 0.05, 10, darkMat, sx + px, 0.08, sz + pz, 'x');
    for (const px of [-0.80, 0.80]) box(0.06, 0.62, 0.06, aluMat, sx + px, 0.40, sz - 0.24, false);
    box(1.95, 0.05, 0.05, aluMat, sx, 1.00, sz + 0.34, false);
    colliders.push({ x1: sx - 1.05, z1: sz - 0.42, x2: sx + 1.05, z2: sz + 0.42 });
    /* لوحة اتجاه الطوارئ */
    const es = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.34), plate('مدخل الطوارئ', 'EMERGENCY ENTRANCE', 1.2, 0.34));
    es.position.set(ENTRY_X + 2.2, 2.30, Z - 0.03); es.rotation.y = Math.PI; group.add(es);
  }

  /* ---- إضاءة و سقف ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.8, roughness: 0.5 });
  for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 2; iz++)
    box(1.10, 0.04, 0.55, panelMat, -3.4 + ix * 3.4, H - 0.05, -1.2 + iz * 3.4, false);
  const l1 = new THREE.PointLight(0xfff3e2, 0.55, 12, 1.9); l1.position.set(-3.0, H - 0.45, 1.6); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 0.55, 12, 1.9); l2.position.set(2.6, H - 0.45, 1.6); scene.add(l2); lights.push(l2);
  const l3 = new THREE.PointLight(0xfff3e2, 0.40, 9, 1.9); l3.position.set(-3.0, H - 0.45, -2.6); scene.add(l3); lights.push(l3);
  const l4 = new THREE.PointLight(0xfff3e2, 0.40, 9, 1.9); l4.position.set(3.0, H - 0.45, -2.6); scene.add(l4); lights.push(l4);
  const amb = new THREE.AmbientLight(0xf0ece4, 0.30); scene.add(amb);

  return {
    def: { id: roomDef.id, room: 'er', cleanScene: true, fog: { color: 0xb9c4cc, density: 0 }, spawn: { x: ENTRY_X, z: Z - 1.2, yaw: Math.PI, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'er', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #19 المغسلة و مخزن النفايات الطبية ============ */
async function buildLaundry({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 14, D = 9, H = 3.0, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 7 , 4.5
  const rnd = (() => { let s = 4211; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 206 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.93 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2 });
  const aluMat   = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const blueMat  = new THREE.MeshStandardMaterial({ color: 0x8fb6c9, roughness: 0.7 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.35, roughness: 0.45 });
  const redMat   = new THREE.MeshStandardMaterial({ color: 0xa83c3c, roughness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 60, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 38, 118, '#4d5c63', cw - 40, cw / 2);
  });

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحيطة الجنوبية: باب مزدوج ---- */
  const DOOR_W = 1.9, DOOR_H = 2.20, ENTRY_X = -2.6;
  {
    const a0 = -X, a1 = ENTRY_X - DOOR_W/2, b0 = ENTRY_X + DOOR_W/2, b1 = X;
    box(a1 - a0, H, T, wallMat, (a0 + a1)/2, H/2, Z + T/2, false);
    box(b1 - b0, H, T, wallMat, (b0 + b1)/2, H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, ENTRY_X, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: ENTRY_X - DOOR_W/2, z2: Z + 0.4 });
    colliders.push({ x1: ENTRY_X + DOOR_W/2, z1: Z, x2: X, z2: Z + 0.4 });
    for (const sgn of [-1, 1]){
      const dx = ENTRY_X + sgn * DOOR_W/4;
      box(DOOR_W/2 - 0.04, DOOR_H, 0.06, glassMat, dx, DOOR_H/2, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.10, 0.10, aluMat, dx, DOOR_H - 0.05, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.16, 0.10, aluMat, dx, 0.08, Z + 0.06, false);
      box(0.06, DOOR_H, 0.10, aluMat, dx - sgn * (DOOR_W/4 - 0.02), DOOR_H/2, Z + 0.06, false);
    }
    box(DOOR_W + 0.2, 0.08, 0.16, aluMat, ENTRY_X, DOOR_H + 0.04, Z + 0.02, false);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), plate('المغسلة', 'LAUNDRY', 2.6, 0.6));
    p.position.set(ENTRY_X, DOOR_H + 0.52, Z - 0.02); p.rotation.y = Math.PI; group.add(p);
  }
  box(W, H, T, wallMat, 0, H/2, -Z - T/2, false);
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* ---- جدار مخزن النفايات (شمال شرق) ---- */
  const WX = 2.8, WZ = -0.9;                 // حائط فاصل عند x=2.8 و z=-0.9
  const WDOOR_X = 5.4, WDOOR_W = 1.05;
  {
    /* الحائط الفاصل الرأسي */
    box(T, H, Z + WZ, wallMat, WX, H/2, (WZ - Z)/2 - 0.0, false);
    colliders.push({ x1: WX - T/2, z1: -Z, x2: WX + T/2, z2: WZ });
    /* الحائط الأفقي بدور */
    const g0 = WX, g1 = WDOOR_X - WDOOR_W/2, h0 = WDOOR_X + WDOOR_W/2, h1 = X;
    box(g1 - g0, H, T, wallMat, (g0 + g1)/2, H/2, WZ, false);
    box(h1 - h0, H, T, wallMat, (h0 + h1)/2, H/2, WZ, false);
    box(WDOOR_W, H - 2.15, T, wallMat, WDOOR_X, 2.15 + (H - 2.15)/2, WZ, false);
    colliders.push({ x1: WX, z1: WZ - T/2, x2: WDOOR_X - WDOOR_W/2, z2: WZ + T/2 });
    colliders.push({ x1: WDOOR_X + WDOOR_W/2, z1: WZ - T/2, x2: X, z2: WZ + T/2 });
    /* باب معدني ثقيل */
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x9aa4a9, metalness: 0.45, roughness: 0.45 });
    box(WDOOR_W - 0.06, 2.10, 0.07, leafMat, WDOOR_X, 1.05, WZ + 0.05, false);
    box(WDOOR_W - 0.06, 0.22, 0.085, steelMat, WDOOR_X, 0.20, WZ + 0.055, false);
    box(0.05, 0.90, 0.09, chromeMat, WDOOR_X - WDOOR_W/2 + 0.14, 1.10, WZ + 0.09, false);
    box(0.10, 0.16, 0.05, darkMat, WDOOR_X + WDOOR_W/2 - 0.16, 1.35, WZ + 0.10, false);
    box(WDOOR_W + 0.14, 0.09, 0.14, aluMat, WDOOR_X, 2.19, WZ + 0.02, false);
    for (const sx of [-1, 1]) box(0.07, 2.15, 0.13, aluMat, WDOOR_X + sx * (WDOOR_W/2 + 0.02), 1.08, WZ + 0.02, false);
    /* لوحة نفايات طبية */
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), plate('نفايات طبية', 'MEDICAL WASTE', 1.5, 0.42, '#b8862f'));
    wp.position.set(WDOOR_X, 2.62, WZ + 0.13); group.add(wp);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), plate('للموظفين فقط', 'STAFF ONLY', 0.9, 0.26, '#8d3b3b'));
    sp.position.set(WDOOR_X + 1.35, 1.55, WZ + 0.13); group.add(sp);
  }

  /* ---- خطوط مسار النظيف و مسار النفايات على الأرض ---- */
  {
    const lineMat = new THREE.MeshStandardMaterial({ color: 0x9dc3b4, roughness: 0.6 });
    const wasteLine = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.6 });
    const mk = (mat, w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI/2; m.position.set(x, 0.012, z); group.add(m); };
    mk(wasteLine, 0.10, 6.2, 6.0, 2.0);        /* مسار النفايات من الباب لبره */
    mk(wasteLine, 0.10, 0.55, 5.4, 1.25);
    mk(lineMat, 0.10, 4.0, -4.6, 1.7);         /* مسار النظيف للمغسلة */
    mk(lineMat, 3.2, 0.10, -3.0, 3.3);
  }

  /* ---- أربع غسالات صناعية على الحيطة الشمالية ---- */
  {
    const wx = [-6.0, -4.9, -3.8, -2.7];
    for (const x of wx){
      const z = -Z + 0.50;
      box(1.00, 1.22, 0.92, new THREE.MeshStandardMaterial({ color: 0xeef2f3, metalness: 0.25, roughness: 0.4 }), x, 0.61, z, true);
      box(0.92, 0.20, 0.06, new THREE.MeshStandardMaterial({ color: 0xdde3e6, roughness: 0.5 }), x, 1.13, z + 0.48, false);
      for (let k = 0; k < 4; k++) box(0.10, 0.035, 0.03, k === 0 ? redMat : aluMat, x - 0.30 + k * 0.20, 1.13, z + 0.52, false);
      cyl(0.27, 0.27, 0.10, 20, aluMat, x, 0.66, z + 0.47, 'z');
      cyl(0.22, 0.22, 0.06, 20, new THREE.MeshStandardMaterial({ color: 0x38424a, roughness: 0.25, metalness: 0.4 }), x, 0.66, z + 0.52, 'z');
      cyl(0.16, 0.16, 0.05, 16, glassMat, x, 0.66, z + 0.56, 'z');
      box(0.14, 0.05, 0.04, chromeMat, x + 0.34, 0.86, z + 0.50, false);
      box(0.80, 0.10, 0.60, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.8 }), x, 0.05, z, false);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), plateMat(256, 96, (g, cw, ch) => {
        g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
        fitText(g, 'غسيل', 40, ch/2, '#1d2a31', cw - 20, cw/2);
      }));
      l.position.set(x, 1.40, z + 0.47); group.add(l);
    }
  }

  /* ---- ثلاث نشافات صناعية على الحيطة الغربية ---- */
  {
    const dz = [-3.5, -2.3, -1.1];
    for (const z of dz){
      const x = -X + 0.52;
      box(0.98, 1.30, 0.98, new THREE.MeshStandardMaterial({ color: 0xe9eef0, metalness: 0.25, roughness: 0.42 }), x, 0.65, z, true);
      box(0.06, 0.22, 0.90, new THREE.MeshStandardMaterial({ color: 0xdbe1e4, roughness: 0.5 }), x + 0.50, 1.18, z, false);
      cyl(0.26, 0.26, 0.09, 20, aluMat, x + 0.50, 0.70, z, 'x');
      cyl(0.21, 0.21, 0.05, 20, new THREE.MeshStandardMaterial({ color: 0x2f3940, roughness: 0.3, metalness: 0.4 }), x + 0.55, 0.70, z, 'x');
      for (let k = 0; k < 3; k++) box(0.03, 0.05, 0.10, k === 0 ? redMat : aluMat, x + 0.53, 1.18, z - 0.24 + k * 0.24, false);
      box(0.60, 0.10, 0.80, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.8 }), x, 0.05, z, false);
    }
  }

  /* ---- طربيزة طي ستانلس + رف تحت ---- */
  {
    const tx = -3.1, tz = 0.9;
    box(2.60, 0.07, 1.10, new THREE.MeshStandardMaterial({ color: 0xeef3f4, metalness: 0.4, roughness: 0.3 }), tx, 0.92, tz, false);
    box(2.50, 0.05, 1.00, steelMat, tx, 0.30, tz, false);
    for (const px of [-1.18, 1.18]) for (const pz of [-0.46, 0.46]) box(0.06, 0.88, 0.06, aluMat, tx + px, 0.44, tz + pz, false);
    colliders.push({ x1: tx - 1.32, z1: tz - 0.58, x2: tx + 1.32, z2: tz + 0.58 });
    /* باسكت + بياضات مطوية على الطربيزة */
    for (let k = 0; k < 3; k++){
      box(0.42, 0.16, 0.34, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), tx - 0.75 + k * 0.55, 1.04, tz - 0.18, false);
      box(0.40, 0.14, 0.32, new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.95 }), tx - 0.75 + k * 0.55, 1.18, tz - 0.18, false);
    }
    box(0.44, 0.22, 0.36, blueMat, tx + 0.85, 1.06, tz + 0.22, false);
  }

  /* ---- كاونترات فرز + ميزان + حاويات مسمّاة ---- */
  {
    const sx0 = -6.6, sx1 = -3.9, sz = Z - 0.55;
    box(sx1 - sx0, 0.90, 0.70, new THREE.MeshStandardMaterial({ color: 0xeef2f3, roughness: 0.6 }), (sx0 + sx1)/2, 0.45, sz, true);
    box(sx1 - sx0 + 0.06, 0.05, 0.76, new THREE.MeshStandardMaterial({ color: 0xf0f3f4, metalness: 0.35, roughness: 0.35 }), (sx0 + sx1)/2, 0.925, sz, false);
    for (let k = 0; k < 3; k++) box(0.86, 0.24, 0.02, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.6 }), sx0 + 0.48 + k * 0.90, 0.60, sz - 0.36, false);
    for (let k = 0; k < 3; k++) box(0.22, 0.02, 0.03, aluMat, sx0 + 0.48 + k * 0.90, 0.68, sz - 0.38, false);
    /* ميزان */
    box(0.34, 0.10, 0.30, whiteMat, sx0 + 0.55, 1.00, sz, false);
    box(0.30, 0.02, 0.26, steelMat, sx0 + 0.55, 1.06, sz, false);
    box(0.16, 0.05, 0.02, darkMat, sx0 + 0.55, 1.02, sz - 0.16, false);
    /* حاويات مسمّاة تحت الكاونتر */
    for (const [cx2, col] of [[-5.6, 0x8fb6c9], [-4.6, 0xc9c2a8]]){
      box(0.50, 0.44, 0.42, new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }), cx2, 0.22, sz - 0.10, false);
      box(0.52, 0.05, 0.44, new THREE.MeshStandardMaterial({ color: 0xd8dee1, roughness: 0.7 }), cx2, 0.46, sz - 0.10, false);
    }
    /* بياضات مطوية على الكاونتر */
    for (let k = 0; k < 2; k++) box(0.40, 0.18, 0.32, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), sx0 + 1.85 + k * 0.55, 1.04, sz, false);
  }

  /* ---- رفوف بياضات عالية على الحائط الفاصل ---- */
  {
    const rx = WX - 0.34, rw = 0.60;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xcdd6da, metalness: 0.35, roughness: 0.5 });
    for (const rz of [1.0, 2.6]){
      /* خلفية + جوانب + أرفف مفتوحة من الغرب */
      box(0.04, 2.10, 1.50, frameMat, rx + rw/2 - 0.02, 1.05, rz, false);
      for (const pz of [-0.75, 0.75]) box(rw, 2.10, 0.04, frameMat, rx, 1.05, rz + pz, false);
      box(rw, 0.05, 1.50, frameMat, rx, 2.10, rz, false);
      box(rw, 0.06, 1.50, frameMat, rx, 0.03, rz, false);
      for (let k = 0; k < 4; k++){
        const sy = 0.42 + k * 0.50;
        box(rw - 0.04, 0.04, 1.42, steelMat, rx, sy, rz, false);
        for (let j = 0; j < 3; j++)
          box(0.40, 0.17, 0.36, new THREE.MeshStandardMaterial({ color: k % 2 ? 0xffffff : 0xf2f6f8, roughness: 0.95 }), rx - 0.05, sy + 0.105, rz - 0.45 + j * 0.45, false);
      }
      colliders.push({ x1: rx - 0.32, z1: rz - 0.78, x2: rx + 0.32, z2: rz + 0.78 });
    }
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.30), plate('بياضات نظيفة', 'CLEAN LINEN', 1.1, 0.30));
    lp.position.set(WX - 0.02, 2.34, 1.8); lp.rotation.y = -Math.PI/2; group.add(lp);
  }

  /* ---- حوض ستانلس كبير + خزائن منظفات ---- */
  {
    const hx = -1.1, hz = -Z + 0.45;
    box(1.20, 0.86, 0.66, new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.6 }), hx, 0.43, hz, true);
    box(1.26, 0.06, 0.70, new THREE.MeshStandardMaterial({ color: 0xf0f3f4, metalness: 0.4, roughness: 0.3 }), hx, 0.89, hz, false);
    box(0.52, 0.04, 0.40, new THREE.MeshStandardMaterial({ color: 0x9aa5ab, metalness: 0.5, roughness: 0.35 }), hx - 0.26, 0.90, hz, false);
    box(0.44, 0.14, 0.34, new THREE.MeshStandardMaterial({ color: 0x848f95, metalness: 0.5, roughness: 0.4 }), hx - 0.26, 0.84, hz, false);
    cyl(0.022, 0.022, 0.30, 8, chromeMat, hx - 0.26, 1.06, hz - 0.18);
    box(0.16, 0.02, 0.14, chromeMat, hx - 0.26, 1.20, hz - 0.11, false);
    /* خزانة منظفات على الحيطة */
    box(0.90, 1.10, 0.40, new THREE.MeshStandardMaterial({ color: 0xdfe6e8, roughness: 0.6 }), hx + 1.45, 1.35, -Z + 0.22, false);
    for (const dx2 of [-0.20, 0.20]) box(0.02, 1.00, 0.02, aluMat, hx + 1.45 + dx2, 1.35, -Z + 0.43, false);
    box(0.10, 0.16, 0.04, aluMat, hx + 1.33, 1.35, -Z + 0.45, false);
    box(0.10, 0.16, 0.04, aluMat, hx + 1.57, 1.35, -Z + 0.45, false);
    /* رف مستلزمات تنظيف */
    for (let k = 0; k < 2; k++) box(0.90, 0.04, 0.34, steelMat, hx + 1.45, 0.60 + k * 0.34, -Z + 0.20, false);
    for (let k = 0; k < 4; k++) box(0.12, 0.22, 0.12, new THREE.MeshStandardMaterial({ color: [0xa9c3c9, 0xc9c2a8, 0x9dc3b4, 0xd9c8b6][k], roughness: 0.8 }), hx + 1.12 + k * 0.20, 0.73, -Z + 0.20, false);
  }

  /* ---- عربات متحركة + سلال + حاوية قماش ---- */
  {
    const cart = (cx2, cz2, bagCol) => {
      box(0.70, 0.04, 0.50, steelMat, cx2, 0.80, cz2, false);
      box(0.70, 0.04, 0.50, steelMat, cx2, 0.28, cz2, false);
      for (const px of [-0.32, 0.32]) for (const pz of [-0.22, 0.22]) box(0.04, 0.76, 0.04, aluMat, cx2 + px, 0.40, cz2 + pz, false);
      for (const px of [-0.32, 0.32]) for (const pz of [-0.22, 0.22]) cyl(0.05, 0.05, 0.03, 8, darkMat, cx2 + px, 0.05, cz2 + pz, 'x');
      box(0.62, 0.46, 0.42, new THREE.MeshStandardMaterial({ color: bagCol, roughness: 0.9 }), cx2, 0.53, cz2, false);
      colliders.push({ x1: cx2 - 0.38, z1: cz2 - 0.28, x2: cx2 + 0.38, z2: cz2 + 0.28 });
    };
    cart(-0.6, 1.9, 0xd8dee1);
    cart(-5.4, 2.0, 0xc6d3d8);
    cart(1.4, 3.2, 0xd8dee1);
    /* سلال مكدسة */
    for (let k = 0; k < 3; k++) box(0.50, 0.24, 0.38, new THREE.MeshStandardMaterial({ color: 0xc9d4d9, roughness: 0.85 }), -1.9, 0.14 + k * 0.25, 2.6, false);
  }

  /* ---- مكتب الموظفين + كمبيوتر + لوحة إشعارات + ساعة ---- */
  {
    const dx2 = -0.9, dz2 = 3.55;
    box(1.50, 0.06, 0.68, whiteMat, dx2, 0.95, dz2, false);
    for (const px of [-0.66, 0.66]) for (const pz of [-0.26, 0.26]) box(0.05, 0.92, 0.05, aluMat, dx2 + px, 0.47, dz2 + pz, false);
    box(0.46, 0.30, 0.04, darkMat, dx2, 1.16, dz2 - 0.12, false);
    box(0.40, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x20303a, emissive: 0x2b4652, emissiveIntensity: 0.7 }), dx2, 1.16, dz2 - 0.09, false);
    box(0.34, 0.02, 0.12, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), dx2, 1.00, dz2 + 0.12, false);
    box(0.18, 0.36, 0.18, darkMat, dx2 + 0.52, 0.20, dz2 + 0.10, false);
    cyl(0.20, 0.22, 0.08, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), dx2, 0.48, dz2 - 0.62);
    cyl(0.04, 0.04, 0.44, 8, aluMat, dx2, 0.24, dz2 - 0.62);
    box(0.36, 0.36, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), dx2, 0.70, dz2 - 0.80, false);
    /* لوحة الفرز فوق الكاونتر */
    const sp2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.34), plate('فرز الغسيل', 'LINEN SORTING', 1.3, 0.34));
    sp2.position.set(-5.2, 2.10, Z - 0.03); sp2.rotation.y = Math.PI; group.add(sp2);
    /* لوحة إشعارات */
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.72), plateMat(420, 280, (g, cw, ch) => {
      g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#9a8a6a'; g.lineWidth = 8; g.strokeRect(4, 4, cw - 8, ch - 8);
      g.fillStyle = '#ffffff'; g.fillRect(34, 52, 150, 96); g.fillRect(212, 52, 150, 96);
      g.fillStyle = '#f2e6c8'; g.fillRect(34, 172, 328, 68);
    }));
    nb.position.set(1.5, 1.75, Z - 0.03); nb.rotation.y = Math.PI; group.add(nb);
    /* ساعة */
    cyl(0.24, 0.24, 0.05, 20, whiteMat, 2.4, 2.20, Z - 0.06, 'z');
    cyl(0.03, 0.03, 0.02, 8, darkMat, 2.4, 2.20, Z - 0.10, 'z');
  }

  /* ---- مخزن النفايات: حاويات ملوّنة + حوض + خزانة PPE ---- */
  {
    const wxc = 4.9, wzc = -2.6;
    /* حاويات مرمّزة بأغطية */
    const bins = [[-0.95, -0.55, 0xd8b64a, 'معدية'], [0.05, -0.55, 0xa83c3c, 'حادة'], [1.05, -0.55, 0x5d7f96, 'صيدلي'], [-0.95, 0.55, 0x3a4145, 'عام']];
    for (const [ox, oz, col, lab] of bins){
      const bx = wxc + ox, bz = wzc + oz;
      box(0.56, 0.72, 0.50, new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }), bx, 0.36, bz, true);
      box(0.60, 0.07, 0.54, new THREE.MeshStandardMaterial({ color: 0xd2d8db, roughness: 0.6 }), bx, 0.76, bz, false);
      box(0.16, 0.03, 0.04, aluMat, bx, 0.80, bz + 0.26, false);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.13), plateMat(300, 96, (g, cw, ch) => {
        g.fillStyle = '#f4f6f7'; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = '#8d979b'; g.lineWidth = 4; g.strokeRect(2, 2, cw - 4, ch - 4);
        fitText(g, lab, 44, ch/2, '#1d2a31', cw - 16, cw/2);
      }));
      l.position.set(bx, 0.48, bz + 0.26); group.add(l);
    }
    /* براميل محكمة */
    for (const ox of [-0.35, 0.65]){
      const bx = wxc + ox, bz = wzc + 1.45;
      cyl(0.27, 0.27, 0.80, 16, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, metalness: 0.3, roughness: 0.5 }), bx, 0.40, bz);
      cyl(0.29, 0.29, 0.06, 16, steelMat, bx, 0.82, bz);
      cyl(0.10, 0.10, 0.04, 10, darkMat, bx, 0.86, bz);
      box(0.10, 0.22, 0.02, whiteMat, bx, 0.50, bz + 0.27, false);
    }
    /* حوض تنظيف ستانلس */
    box(0.70, 0.86, 0.60, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.6 }), X - 0.50, 0.43, -3.6, true);
    box(0.76, 0.06, 0.66, steelMat, X - 0.50, 0.89, -3.6, false);
    box(0.44, 0.04, 0.36, new THREE.MeshStandardMaterial({ color: 0x9aa5ab, metalness: 0.5, roughness: 0.35 }), X - 0.50, 0.90, -3.6, false);
    cyl(0.022, 0.022, 0.26, 8, chromeMat, X - 0.50, 1.03, -3.78);
    /* معقم + خزانة PPE */
    box(0.14, 0.26, 0.09, whiteMat, X - 0.14, 1.35, -2.2, false);
    box(0.70, 0.90, 0.34, new THREE.MeshStandardMaterial({ color: 0xdfe6e8, roughness: 0.6 }), wxc - 1.55, 1.45, -Z + 0.19, false);
    for (const dx3 of [-0.18, 0.18]) box(0.02, 0.80, 0.02, aluMat, wxc - 1.55 + dx3, 1.45, -Z + 0.37, false);
    box(0.09, 0.14, 0.04, aluMat, wxc - 1.66, 1.45, -Z + 0.39, false);
    /* فتحة تهوية */
    box(0.44, 0.30, 0.05, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.7 }), X - 0.10, 2.45, -2.4, false);
    for (let k = 0; k < 4; k++) box(0.40, 0.02, 0.02, darkMat, X - 0.13, 2.35 + k * 0.06, -2.4, false);
    /* أرضية سهلة التنظيف + مصفاة */
    const drain = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ color: 0x8b959a, roughness: 0.6 }));
    drain.rotation.x = -Math.PI/2; drain.position.set(X - 1.6, 0.013, -3.9); group.add(drain);
    /* منطقة التجميع المعلّمة */
    const zone = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.8 }));
    zone.rotation.x = -Math.PI/2; zone.position.set(wxc, 0.011, -2.6); group.add(zone);
    /* مواسير و فتحات على حيطة المغسلة الشمالية */
    cyl(0.05, 0.05, 9.0, 8, new THREE.MeshStandardMaterial({ color: 0xb2bbc0, metalness: 0.4, roughness: 0.5 }), -3.0, H - 0.20, -Z + 0.16, 'x');
    cyl(0.035, 0.035, 9.0, 8, new THREE.MeshStandardMaterial({ color: 0xc0c8cc, metalness: 0.4, roughness: 0.5 }), -3.0, H - 0.34, -Z + 0.16, 'x');
    for (const vz of [-5.6, -2.0]) box(0.66, 0.22, 0.06, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.7 }), vz, 2.55, -Z + 0.04, false);
    for (const vz of [-6.2, -3.4, 0.4]) box(0.10, 0.14, 0.04, whiteMat, vz, 1.12, -Z + 0.03, false);
    /* لوحة «منطقة تجميع» */
    const zp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.28), plate('منطقة تجميع', 'COLLECTION', 1.0, 0.28, '#b8862f'));
    zp.position.set(wxc, 1.9, -Z + 0.03); group.add(zp);
  }

  /* ---- ممر الخدمة: لوحات + مواسير + فتحات ---- */
  {
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), plate('ممر الخدمة', 'SERVICE CORRIDOR', 1.6, 0.4));
    cp.position.set(3.55, 2.30, WZ + 0.13); group.add(cp);
    /* مواسير على السقف */
    for (const px of [3.4, 6.2]){
      cyl(0.07, 0.07, 8.6, 10, new THREE.MeshStandardMaterial({ color: 0xa9b2b7, metalness: 0.4, roughness: 0.5 }), px, H - 0.22, 0.0, 'z');
    }
    box(0.34, 0.26, 6.0, new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.3, roughness: 0.5 }), 4.8, H - 0.16, 1.6, false);
    for (const vz of [0.4, 3.0]) box(0.26, 0.10, 0.60, new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.7 }), 4.8, H - 0.34, vz, false);
    /* فتحات تكييف + بريز */
    for (const vz of [-3.2, 1.2]) box(0.70, 0.24, 0.06, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.7 }), -0.4, 2.55, Z - 0.05, false);
    for (const vz of [1.9, 3.4]) box(0.10, 0.14, 0.04, whiteMat, WX + 0.02, 1.15, vz, false);
    /* طفاية حريق */
    cyl(0.09, 0.09, 0.46, 12, redMat, X - 0.14, 1.20, 1.6);
    box(0.06, 0.12, 0.06, darkMat, X - 0.14, 1.50, 1.6, false);
    box(0.20, 0.03, 0.20, redMat, X - 0.14, 0.96, 1.6, false);
  }

  /* ---- إضاءة و سقف ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.8, roughness: 0.5 });
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 2; iz++)
    box(1.20, 0.04, 0.55, panelMat, -5.1 + ix * 3.4, H - 0.05, -1.9 + iz * 3.6, false);
  const l1 = new THREE.PointLight(0xfff3e2, 0.55, 13, 1.9); l1.position.set(-3.2, H - 0.45, 1.6); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 0.50, 12, 1.9); l2.position.set(-4.6, H - 0.45, -3.2); scene.add(l2); lights.push(l2);
  const l3 = new THREE.PointLight(0xfff3e2, 0.45, 11, 1.9); l3.position.set(1.6, H - 0.45, 3.0); scene.add(l3); lights.push(l3);
  const l4 = new THREE.PointLight(0xf2f7ff, 0.55, 8, 1.9); l4.position.set(4.9, H - 0.45, -2.6); scene.add(l4); lights.push(l4);
  const amb = new THREE.AmbientLight(0xdfe6ea, 0.45); scene.add(amb); lights.push(amb);

  return {
    def: { id: roomDef.id, room: 'laundry', cleanScene: true, fog: { color: 0xa9aeb4, density: 0 }, spawn: { x: -2.6, z: 3.0, yaw: 0.133, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'laundry', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #20 القسم التقني: كهربا + مولد + سيرفرات ============ */
async function buildTechnical({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c4cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 16, D = 10, H = 3.1, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 8 , 5
  const CZ = 2.6;                             // حائط الكوريدور
  const rnd = (() => { let s = 7703; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* دمج المكعبات الصغيرة المتطابقة في mesh واحد لكل مادة (أداء) */
  const _batch = new Map();
  const bAdd = (mat, w, h, d, x, y, z) => {
    if (!_batch.has(mat)) _batch.set(mat, []);
    _batch.get(mat).push([w, h, d, x, y, z]);
  };
  const bFlush = () => {
    for (const [mat, items] of _batch){
      const geos = items.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index.array;
        for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
        vo += g.attributes.position.count; io += gi.length;
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
    _batch.clear();
  };


  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };

  const floorTex = (() => {
    const N = 4, PX = 256, S = N * PX, G = 4;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bec1'; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++){
      const v = 206 + (rnd() - 0.5) * 8;
      g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v + 3) + ',' + Math.round(v + 5) + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xeef1f2, roughness: 0.94 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.03, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.7, roughness: 0.2 });
  const aluMat   = new THREE.MeshStandardMaterial({ color: 0xc8ced2, metalness: 0.6, roughness: 0.35 });
  const blueMat  = new THREE.MeshStandardMaterial({ color: 0x8fb6c9, roughness: 0.7 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.35, roughness: 0.45 });
  const redMat   = new THREE.MeshStandardMaterial({ color: 0xa83c3c, roughness: 0.7 });
  const cabMat   = new THREE.MeshStandardMaterial({ color: 0xc3cbd0, metalness: 0.35, roughness: 0.5 });
  const rackMat  = new THREE.MeshStandardMaterial({ color: 0x272d31, metalness: 0.3, roughness: 0.55 });
  const brkDark  = new THREE.MeshStandardMaterial({ color: 0x8d979b, roughness: 0.6 });
  const brkLight = new THREE.MeshStandardMaterial({ color: 0xb9c1c5, roughness: 0.6 });
  const brkDiv   = new THREE.MeshStandardMaterial({ color: 0x8a9499, roughness: 0.7 });
  const hangMat  = new THREE.MeshStandardMaterial({ color: 0x9aa2a6, roughness: 0.7 });
  const acSlat   = new THREE.MeshStandardMaterial({ color: 0xcfd6d9, roughness: 0.55 });
  const greenL   = new THREE.MeshStandardMaterial({ color: 0x4fd08a, emissive: 0x2f9e63, emissiveIntensity: 1.1 });
  const amberL   = new THREE.MeshStandardMaterial({ color: 0xe8c46a, emissive: 0xa8842c, emissiveIntensity: 1.0 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 60, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 38, 118, '#4d5c63', cw - 40, cw / 2);
  });

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحيطة الجنوبية: باب مزدوج + باقي الحياط ---- */
  const DOOR_W = 1.9, DOOR_H = 2.20, ENTRY_X = -4.0;
  {
    const a0 = -X, a1 = ENTRY_X - DOOR_W/2, b0 = ENTRY_X + DOOR_W/2, b1 = X;
    box(a1 - a0, H, T, wallMat, (a0 + a1)/2, H/2, Z + T/2, false);
    box(b1 - b0, H, T, wallMat, (b0 + b1)/2, H/2, Z + T/2, false);
    box(DOOR_W, H - DOOR_H, T, wallMat, ENTRY_X, DOOR_H + (H - DOOR_H)/2, Z + T/2, false);
    colliders.push({ x1: -X, z1: Z, x2: ENTRY_X - DOOR_W/2, z2: Z + 0.4 });
    colliders.push({ x1: ENTRY_X + DOOR_W/2, z1: Z, x2: X, z2: Z + 0.4 });
    for (const sgn of [-1, 1]){
      const dx = ENTRY_X + sgn * DOOR_W/4;
      box(DOOR_W/2 - 0.04, DOOR_H, 0.06, new THREE.MeshStandardMaterial({ color: 0xdcecf4, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }), dx, DOOR_H/2, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.10, 0.10, aluMat, dx, DOOR_H - 0.05, Z + 0.06, false);
      box(DOOR_W/2 - 0.02, 0.16, 0.10, aluMat, dx, 0.08, Z + 0.06, false);
      box(0.06, DOOR_H, 0.10, aluMat, dx - sgn * (DOOR_W/4 - 0.02), DOOR_H/2, Z + 0.06, false);
    }
    box(DOOR_W + 0.2, 0.08, 0.16, aluMat, ENTRY_X, DOOR_H + 0.04, Z + 0.02, false);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.6), plate('القسم التقني', 'TECHNICAL', 2.8, 0.6));
    p.position.set(ENTRY_X, DOOR_H + 0.52, Z - 0.02); p.rotation.y = Math.PI; group.add(p);
  }
  box(W, H, T, wallMat, 0, H/2, -Z - T/2, false);
  box(T, H, D, wallMat, -X - T/2, H/2, 0, false);
  box(T, H, D, wallMat,  X + T/2, H/2, 0, false);
  colliders.push({ x1: -X, z1: -Z - 0.4, x2: X, z2: -Z });
  colliders.push({ x1: -X - 0.4, z1: -Z, x2: -X, z2: Z });
  colliders.push({ x1:  X, z1: -Z, x2: X + 0.4, z2: Z });

  /* ---- حوائط فاصلة: كهربا | مولد | سيرفر + حائط الكوريدور ---- */
  const WALL_A = -1.2, WALL_B = 3.6;
  const wallAlongZ = (wx, z0, z1) => {
    box(T, H, z1 - z0, wallMat, wx, H/2, (z0 + z1)/2, false);
    colliders.push({ x1: wx - T/2, z1: z0, x2: wx + T/2, z2: z1 });
  };
  wallAlongZ(WALL_A, -Z, CZ);
  wallAlongZ(WALL_B, -Z, CZ);
  const wallWithDoor = (x0, x1, doorX, doorW, label, accent) => {
    const g1 = doorX - doorW/2, h0 = doorX + doorW/2;
    box(g1 - x0, H, T, wallMat, (x0 + g1)/2, H/2, CZ, false);
    box(x1 - h0, H, T, wallMat, (h0 + x1)/2, H/2, CZ, false);
    box(doorW, H - 2.15, T, wallMat, doorX, 2.15 + (H - 2.15)/2, CZ, false);
    colliders.push({ x1: x0, z1: CZ - T/2, x2: g1, z2: CZ + T/2 });
    colliders.push({ x1: h0, z1: CZ - T/2, x2: x1, z2: CZ + T/2 });
    /* إطار معدني */
    for (const sx of [-1, 1]) box(0.08, 2.16, 0.14, aluMat, doorX + sx * (doorW/2 + 0.01), 1.08, CZ, false);
    box(doorW + 0.20, 0.09, 0.14, aluMat, doorX, 2.19, CZ, false);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.34), plate(label[0], label[1], 1.3, 0.34, accent));
    pl.position.set(doorX, 2.44, CZ + 0.13); group.add(pl);
  };
  wallWithDoor(-X, WALL_A - T/2, -5.0, 1.05, ['قسم الكهرباء', 'ELECTRICAL'], '#b8862f');
  wallWithDoor(WALL_A + T/2, WALL_B - T/2, 1.2, 1.05, ['المولد', 'GENERATOR'], '#8d3b3b');
  wallWithDoor(WALL_B + T/2, X, 6.2, 1.05, ['غرفة السيرفرات', 'SERVER ROOM'], '#2f6f6a');

  /* ================= قسم الكهرباء ================= */
  {
    const x0 = -X, x1 = WALL_A - T/2;
    /* خزائن توزيع من الأرض للسقف على الحيطة الغربية */
    for (let k = 0; k < 6; k++){
      const cz2 = -4.2 + k * 1.15, cx2 = x0 + 0.38;
      box(0.62, 2.30, 1.05, cabMat, cx2, 1.15, cz2, true);
      box(0.04, 2.16, 0.92, new THREE.MeshStandardMaterial({ color: 0xdfe5e8, metalness: 0.1, roughness: 0.6 }), cx2 + 0.33, 1.15, cz2, false);
      /* شباك قواطع غاطس */
      box(0.05, 0.62, 0.66, new THREE.MeshStandardMaterial({ color: 0x30383c, roughness: 0.65 }), cx2 + 0.35, 1.15, cz2, false);
      for (let rr = 0; rr < 4; rr++) for (let cc = 0; cc < 3; cc++)
        bAdd(rr === 0 ? brkDark : brkLight, 0.03, 0.09, 0.14, cx2 + 0.38, 0.94 + rr * 0.14, cz2 - 0.20 + cc * 0.20);
      box(0.05, 0.30, 0.04, chromeMat, cx2 + 0.36, 1.62, cz2 + 0.40, false);
      for (let j = 0; j < 3; j++) bAdd(j === 2 ? redMat : greenL, 0.03, 0.05, 0.05, cx2 + 0.36, 2.02, cz2 - 0.34 + j * 0.15);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.17), plateMat(320, 105, (g, cw, ch) => {
        g.fillStyle = '#f2f5f6'; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = '#b3bcc0'; g.lineWidth = 5; g.strokeRect(2, 2, cw - 4, ch - 4);
        fitText(g, 'توزيع', 62, ch/2, '#1d2a31', cw - 22, cw/2);
      }));
      lb.position.set(cx2 + 0.36, 1.90, cz2); lb.rotation.y = Math.PI/2; group.add(lb);
    }
    /* لوحة التوزيع الرئيسية على الحيطة الشمالية */
    box(2.60, 1.90, 0.55, cabMat, -5.2, 1.10, -Z + 0.34, true);
    for (let k = 0; k < 3; k++) box(0.80, 1.74, 0.03, new THREE.MeshStandardMaterial({ color: 0xd6dde1, metalness: 0.3, roughness: 0.5 }), -6.05 + k * 0.85, 1.10, -Z + 0.63, false);
    for (let k = 0; k < 3; k++) box(0.06, 0.22, 0.05, chromeMat, -6.05 + k * 0.85 + 0.32, 1.10, -Z + 0.66, false);
    /* صفوف قواطع */
    box(2.24, 1.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x2f373b, roughness: 0.7 }), -5.16, 0.85, -Z + 0.655, false);
    for (let r = 0; r < 4; r++){
      bAdd(brkDiv, 2.18, 0.02, 0.02, -5.16, 0.44 + r * 0.22, -Z + 0.672);
      for (let c = 0; c < 9; c++)
        bAdd(brkLight, 0.12, 0.12, 0.05, -6.10 + c * 0.235, 0.55 + r * 0.22, -Z + 0.68);
    }
    /* بانل تحكم بشاشة */
    box(0.90, 0.70, 0.30, new THREE.MeshStandardMaterial({ color: 0x3a444a, roughness: 0.5 }), -3.4, 1.55, -Z + 0.20, false);
    box(0.56, 0.34, 0.02, new THREE.MeshStandardMaterial({ color: 0x14202a, emissive: 0x2a4a5e, emissiveIntensity: 0.9 }), -3.4, 1.60, -Z + 0.37, false);
    for (let k = 0; k < 3; k++) cyl(0.035, 0.035, 0.04, 10, k === 0 ? redMat : greenL, -3.62 + k * 0.22, 1.36, -Z + 0.37, 'z');
    /* أدراج كابلات على السقف */
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xb4bcc0, metalness: 0.12, roughness: 0.62 });
    for (const tx of [-6.4, -4.6, -2.8]){
      box(0.26, 0.05, 7.0, trayMat, tx, H - 0.40, -1.3, false);
      for (const e of [-0.11, 0.11]) box(0.03, 0.07, 7.0, trayMat, tx + e, H - 0.44, -1.3, false);
      for (let k = 0; k < 9; k++) bAdd(trayMat, 0.26, 0.035, 0.025, tx, H - 0.44, -4.4 + k * 0.80);
      for (let k = 0; k < 4; k++) bAdd(hangMat, 0.022, 0.42, 0.022, tx, H - 0.21, -4.4 + k * 2.2);
    }
    /* طربيزة صيانة + أدوات */
    box(1.80, 0.06, 0.70, steelMat, -3.2, 0.94, 1.2, false);
    for (const px of [-0.82, 0.82]) for (const pz of [-0.28, 0.28]) box(0.05, 0.92, 0.05, aluMat, -3.2 + px, 0.47, 1.2 + pz, false);
    box(0.34, 0.22, 0.24, new THREE.MeshStandardMaterial({ color: 0x3a444a, roughness: 0.6 }), -3.7, 1.08, 1.2, false);
    box(0.18, 0.10, 0.12, amberL, -3.7, 1.22, 1.2, false);
    box(0.42, 0.10, 0.30, redMat, -2.6, 1.02, 1.2, false);
    box(0.20, 0.06, 0.14, darkMat, -3.2, 1.00, 1.32, false);
    colliders.push({ x1: -4.10, z1: 0.85, x2: -2.30, z2: 1.55 });
    /* خزانة عدد */
    box(0.90, 1.60, 0.55, cabMat, -1.9, 0.80, 1.6, true);
    for (let k = 0; k < 4; k++) box(0.84, 0.03, 0.02, aluMat, -1.9, 0.28 + k * 0.36, 1.88, false);
    /* إضاءة طوارئ + لوحة خطر */
    box(0.36, 0.16, 0.12, whiteMat, -7.6, 2.55, 2.2, false);
    box(0.30, 0.10, 0.04, new THREE.MeshStandardMaterial({ color: 0xd8f0d0, emissive: 0x8ed07a, emissiveIntensity: 1.2 }), -7.6, 2.52, 2.28, false);
    const hv = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.36), plateMat(512, 150, (g, cw, ch) => {
      g.fillStyle = '#f4e9c8'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#b8862f'; g.fillRect(0, 0, cw, 12); g.fillRect(0, ch - 12, cw, 12);
      g.strokeStyle = '#a8823a'; g.lineWidth = 6; g.strokeRect(4, 4, cw - 8, ch - 8);
      fitText(g, 'خطر جهد عالي', 54, 58, '#3a2f14', cw - 40, cw/2);
      fitText(g, 'HIGH VOLTAGE', 34, 110, '#5c4a22', cw - 40, cw/2);
    }));
    hv.position.set(-2.6, 2.10, CZ - 0.02); hv.rotation.y = Math.PI; group.add(hv);
    /* خط تحذير على الأرض */
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 6.6), new THREE.MeshStandardMaterial({ color: 0xd8c27a, roughness: 0.8 }));
    yl.rotation.x = -Math.PI/2; yl.position.set(-7.25, 0.013, -1.0); group.add(yl);
  }

  /* ================= المولد ================= */
  {
    const gx = 0.9, gz = -2.6;
    /* جسم المولد + غلاف */
    /* قاعدة + جسم + غطاء */
    box(2.80, 0.16, 1.72, new THREE.MeshStandardMaterial({ color: 0x3f484d, metalness: 0.4, roughness: 0.6 }), gx, 0.08, gz, false);
    box(2.60, 1.20, 1.55, new THREE.MeshStandardMaterial({ color: 0x939da1, metalness: 0.12, roughness: 0.5 }), gx, 0.76, gz, true);
    box(2.66, 0.14, 1.60, new THREE.MeshStandardMaterial({ color: 0x6f797e, metalness: 0.12, roughness: 0.5 }), gx, 1.42, gz, false);
    /* مشعاع + مروحة على الطرف الشرقي */
    box(0.10, 1.10, 1.40, new THREE.MeshStandardMaterial({ color: 0x5f696e, metalness: 0.12, roughness: 0.55 }), gx + 1.33, 0.78, gz, false);
    cyl(0.42, 0.42, 0.08, 20, new THREE.MeshStandardMaterial({ color: 0x8d979b, metalness: 0.5, roughness: 0.4 }), gx + 1.40, 0.80, gz, 'x');
    for (let k = 0; k < 5; k++) box(0.04, 0.80, 0.05, darkMat, gx + 1.42, 0.80, gz - 0.30 + k * 0.15, false);
    /* لوحة اسم */
    box(0.60, 0.16, 0.02, new THREE.MeshStandardMaterial({ color: 0xe8edef, metalness: 0.05, roughness: 0.5 }), gx - 0.55, 1.10, gz + 0.79, false);
    /* شبكات تهوية جانبية */
    for (let k = 0; k < 7; k++) box(2.30, 0.04, 0.03, darkMat, gx, 0.35 + k * 0.10, gz + 0.79, false);
    for (let k = 0; k < 6; k++) box(0.03, 0.04, 1.20, darkMat, gx + 1.32, 0.55 + k * 0.13, gz, false);
    /* بانل تحكم */
    box(0.46, 0.42, 0.06, new THREE.MeshStandardMaterial({ color: 0x2c3439, roughness: 0.5 }), gx - 0.80, 1.20, gz + 0.80, false);
    box(0.30, 0.18, 0.02, new THREE.MeshStandardMaterial({ color: 0x14202a, emissive: 0x2a4a5e, emissiveIntensity: 0.9 }), gx - 0.80, 1.24, gz + 0.84, false);
    cyl(0.045, 0.045, 0.03, 12, redMat, gx - 0.62, 1.10, gz + 0.84, 'z');
    /* أبواب صيانة */
    for (const ox of [-0.60, 0.60]) box(0.90, 1.10, 0.03, new THREE.MeshStandardMaterial({ color: 0x60696f, metalness: 0.35, roughness: 0.5 }), gx + ox, 0.80, gz + 0.79, false);
    /* خزان وقود */
    box(1.30, 0.95, 0.85, new THREE.MeshStandardMaterial({ color: 0xb0b8bc, metalness: 0.35, roughness: 0.55 }), gx - 1.85, 0.50, gz - 0.15, true);
    box(1.34, 0.06, 0.89, steelMat, gx - 1.85, 0.99, gz - 0.15, false);
    cyl(0.05, 0.05, 0.20, 8, chromeMat, gx - 1.85, 1.12, gz - 0.15);
    box(0.30, 0.10, 0.02, amberL, gx - 1.85, 0.75, gz + 0.29, false);
    for (let k = 0; k < 3; k++) box(0.90, 0.02, 0.02, aluMat, gx - 1.85, 0.35 + k * 0.22, gz + 0.30, false);
    /* عادم للأعلى و للمخرج */
    cyl(0.13, 0.13, 2.10, 12, new THREE.MeshStandardMaterial({ color: 0x9aa2a6, metalness: 0.12, roughness: 0.5 }), gx + 1.10, 1.85, gz + 0.40);
    box(0.30, 0.26, 1.90, new THREE.MeshStandardMaterial({ color: 0x9aa2a6, metalness: 0.12, roughness: 0.5 }), gx + 1.10, H - 0.30, gz + 0.40, false);
    /* بانلات عزل صوتي على الحيطة */
    const insMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.9 });
    for (let k = 0; k < 4; k++) box(0.92, 1.60, 0.06, insMat, -0.95 + k * 0.98, 1.30, -Z + 0.05, false);
    /* لمبة خدمة معلقة */
    cyl(0.02, 0.02, 0.50, 8, aluMat, gx, H - 0.25, gz + 1.4);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 14), whiteMat);
    lamp.position.set(gx, H - 0.52, gz + 1.4); group.add(lamp);
    /* طفاية + لوحة صيانة */
    cyl(0.09, 0.09, 0.46, 12, redMat, WALL_B - 0.16, 1.20, -4.2);
    box(0.06, 0.12, 0.06, darkMat, WALL_B - 0.16, 1.50, -4.2, false);
    const mb = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), plateMat(400, 250, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#4d5c63'; g.fillRect(0, 0, cw, 34);
      fitText(g, 'صيانة المولد', 28, 17, '#eef2f3', cw - 30, cw/2);
      for (let k = 0; k < 4; k++){ g.strokeStyle = '#c3cbcf'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 66 + k * 40); g.lineTo(cw - 26, 66 + k * 40); g.stroke(); }
    }));
    mb.position.set(WALL_A + 0.14, 1.80, -3.0); mb.rotation.y = Math.PI/2; group.add(mb);
    /* لوحة المولد فوق الباب من جوّه */
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.32), plate('المولد الاحتياطي', 'STANDBY GENERATOR', 1.2, 0.32, '#8d3b3b'));
    gp.position.set(gx, 2.30, CZ - 0.02); gp.rotation.y = Math.PI; group.add(gp);
  }

  /* ================= غرفة السيرفرات ================= */
  {
    const sx0 = WALL_B + T/2, sx1 = X;
    /* أرضية مرفوعة */
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(sx1 - sx0 - 0.1, CZ + Z - 0.1), new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.6 }));
    rf.rotation.x = -Math.PI/2; rf.position.set((sx0 + sx1)/2, 0.014, (CZ - Z)/2); group.add(rf);
    /* صفّين رفوف */
    const rackFaceMat = new THREE.MeshStandardMaterial({ color: 0x1e2428, roughness: 0.62 });
    const unitMat = new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.7 });
    const blankMat = new THREE.MeshStandardMaterial({ color: 0x2b3339, roughness: 0.75 });
    const cableCols = [0x4a90c2, 0xd8b64a, 0x5aa87a, 0xc26a6a, 0x8a7ac2, 0xc2a86a];
    const cableMats = cableCols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    const rack = (rx, rz, w, idx) => {
      const hgt = idx % 3 === 1 ? 1.85 : 2.05;                 // ارتفاعات مختلفة
      const base = 1.03 - (2.05 - hgt) / 2;
      box(w, hgt, 1.00, rackMat, rx, base, rz, true);
      box(w - 0.06, hgt - 0.15, 0.03, rackFaceMat, rx, base, rz + 0.52, false);
      /* وحدات مختلفة لكل رف */
      let y = 0.24;
      const seed = (idx * 37) % 11;
      while (y < base + hgt/2 - 0.22){
        const tall = (seed + Math.round(y * 10)) % 4 === 0;
        const uh = tall ? 0.26 : 0.13;
        bAdd((y * 10) % 3 < 1 ? blankMat : unitMat, w - 0.16, uh - 0.02, 0.02, rx, y + uh/2, rz + 0.545);
        if ((seed + Math.round(y * 10)) % 3 === 0){
          const n = 2 + ((idx + Math.round(y * 7)) % 3);
          for (let k = 0; k < n; k++) bAdd(k % 2 ? amberL : greenL, 0.028, 0.028, 0.02, rx - w/2 + 0.12 + k * 0.09, y + uh/2, rz + 0.558);
        }
        y += uh + 0.015;
      }
      /* بانل باتش ملوّن على رفوف مختارة */
      if (idx % 3 !== 2){
        box(w - 0.18, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: 0x151b1f, roughness: 0.7 }), rx, base + hgt/2 - 0.30, rz + 0.548, false);
        for (let k = 0; k < 4; k++)
          bAdd(cableMats[(idx + k) % 6], 0.018, 0.22, 0.018, rx - w/2 + 0.16 + k * 0.09, base + hgt/2 - 0.19, rz + 0.56);
      }
      box(w - 0.10, 0.05, 0.05, aluMat, rx, base + hgt/2 - 0.02, rz + 0.52, false);
      /* رقم الرف */
      const num = String(idx + 1).padStart(2, '0');
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.09), plateMat(256, 80, (g, cw, ch) => {
        g.fillStyle = '#e9edef'; g.fillRect(0, 0, cw, ch);
        fitText(g, 'RACK ' + num, 40, ch/2, '#1d2a31', cw - 14, cw/2);
      }));
      lb.position.set(rx, base + hgt/2 - 0.24, rz + 0.556); group.add(lb);
    };
    const rowZ1 = -4.35, rowZ2 = -2.35;
    for (let k = 0; k < 5; k++) rack(4.35 + k * 0.72, rowZ1, 0.66, k);
    for (let k = 0; k < 5; k++) rack(4.35 + k * 0.72, rowZ2, 0.66, k + 5);
    /* أدراج كابلات فوق الصفّين */
    const trayMat2 = new THREE.MeshStandardMaterial({ color: 0xb4bcc0, metalness: 0.12, roughness: 0.62 });
    for (const tz of [rowZ1, rowZ2]){
      box(3.6, 0.05, 0.26, trayMat2, 5.80, H - 0.46, tz, false);
      for (const e of [-0.11, 0.11]) box(3.6, 0.07, 0.03, trayMat2, 5.80, H - 0.50, tz + e, false);
      for (let k = 0; k < 7; k++) bAdd(trayMat2, 0.025, 0.035, 0.26, 4.20 + k * 0.53, H - 0.50, tz);
      for (let k = 0; k < 3; k++) bAdd(hangMat, 0.022, 0.44, 0.022, 4.4 + k * 1.4, H - 0.23, tz);
    }
    /* وحدتين تكييف على الحيطة الشرقية */
    for (const az of [-4.0, -1.4]){
      box(0.42, 1.90, 0.95, new THREE.MeshStandardMaterial({ color: 0xe6ebed, roughness: 0.6 }), X - 0.24, 1.00, az, false);
      /* شبكة غاطسة بشريطات عريضة */
      box(0.04, 1.16, 0.76, new THREE.MeshStandardMaterial({ color: 0x8d979b, roughness: 0.7 }), X - 0.44, 0.86, az, false);
      for (let k = 0; k < 7; k++)
        bAdd(acSlat, 0.05, 0.11, 0.74, X - 0.45, 0.36 + k * 0.165, az);
      box(0.20, 0.12, 0.30, new THREE.MeshStandardMaterial({ color: 0x2c3439, roughness: 0.5 }), X - 0.46, 1.72, az, false);
    }
    /* شاشة حرارة و رطوبة */
    box(0.44, 0.30, 0.05, new THREE.MeshStandardMaterial({ color: 0x1b2125, roughness: 0.5 }), X - 0.10, 2.30, 0.6, false);
    box(0.36, 0.20, 0.02, new THREE.MeshStandardMaterial({ color: 0x0e1a22, emissive: 0x2e6b8a, emissiveIntensity: 0.9 }), X - 0.14, 2.30, 0.6, false);
    /* شاشة حالة الشبكة */
    box(0.90, 0.56, 0.06, new THREE.MeshStandardMaterial({ color: 0x1b2125, roughness: 0.5 }), 4.10, 1.95, CZ - 0.03, false);
    box(0.80, 0.46, 0.02, new THREE.MeshStandardMaterial({ color: 0x101d26, emissive: 0x2a4a5e, emissiveIntensity: 0.8 }), 4.10, 1.95, CZ - 0.06, false);
    /* مكتب مراقبة بشاشتين */
    const dx2 = 6.0, dz2 = 1.5;
    box(2.40, 0.06, 0.80, whiteMat, dx2, 0.96, dz2, false);
    for (const px of [-1.10, 1.10]) for (const pz of [-0.32, 0.32])
      box(0.07, 0.94, 0.07, new THREE.MeshStandardMaterial({ color: 0x9aa3a8, metalness: 0.2, roughness: 0.5 }), dx2 + px, 0.47, dz2 + pz, false);
    box(2.16, 0.52, 0.04, new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.6 }), dx2, 0.66, dz2 + 0.34, false);
    box(0.34, 0.30, 0.26, new THREE.MeshStandardMaterial({ color: 0x2c3439, roughness: 0.55 }), dx2 + 0.95, 0.17, dz2 + 0.10, false);
    box(0.24, 0.10, 0.02, new THREE.MeshStandardMaterial({ color: 0x14202a, emissive: 0x2a4a5e, emissiveIntensity: 0.9 }), dx2 + 0.95, 0.22, dz2 - 0.04, false);
    for (const px of [-0.42, 0.42]){
      box(0.62, 0.40, 0.04, darkMat, dx2 + px, 1.28, dz2 + 0.14, false);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), plateMat(320, 200, (g, cw, ch) => {
        g.fillStyle = '#0d1b24'; g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#1c3b4c'; g.fillRect(0, 0, cw, 22);
        for (let r = 0; r < 4; r++){
          g.fillStyle = '#8fb6c9'; g.fillRect(14, 40 + r * 34, 90, 8);
          g.fillStyle = r % 2 ? '#4fd08a' : '#d8b64a'; g.fillRect(14, 52 + r * 34, 150 + (r * 37) % 110, 10);
        }
        g.strokeStyle = '#2f6f6a'; g.lineWidth = 2; g.strokeRect(1, 1, cw - 2, ch - 2);
      }));
      scr.position.set(dx2 + px, 1.28, dz2 + 0.095); scr.rotation.y = Math.PI; group.add(scr);
      box(0.06, 0.10, 0.06, aluMat, dx2 + px, 1.06, dz2 + 0.14, false);
    }
    box(0.50, 0.02, 0.16, new THREE.MeshStandardMaterial({ color: 0xd9dee0, roughness: 0.6 }), dx2, 1.00, dz2 - 0.10, false);
    box(0.06, 0.02, 0.10, darkMat, dx2 + 0.34, 1.00, dz2 - 0.10, false);
    box(0.18, 0.07, 0.22, darkMat, dx2 - 0.85, 1.02, dz2 - 0.12, false);
    /* كرسي دوّار بقاعدة خمسة */
    const chMat = new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 });
    cyl(0.22, 0.24, 0.09, 16, chMat, dx2, 0.47, dz2 - 0.78);
    box(0.42, 0.44, 0.07, chMat, dx2, 0.74, dz2 - 0.99, false);
    cyl(0.035, 0.035, 0.30, 10, aluMat, dx2, 0.29, dz2 - 0.78);
    for (let k = 0; k < 5; k++){
      const a = k * Math.PI * 2 / 5;
      box(0.05, 0.04, 0.26, new THREE.MeshStandardMaterial({ color: 0x2b3339, roughness: 0.7 }), dx2 + Math.sin(a) * 0.14, 0.11, dz2 - 0.78 + Math.cos(a) * 0.14, false);
      cyl(0.03, 0.03, 0.05, 8, darkMat, dx2 + Math.sin(a) * 0.25, 0.05, dz2 - 0.78 + Math.cos(a) * 0.25);
    }
    colliders.push({ x1: dx2 - 1.25, z1: dz2 - 0.45, x2: dx2 + 1.25, z2: dz2 + 0.45 });
    /* لوحة مخطط الشبكة على الحيطة الشرقية + رف ملفات + طفاية + ساعة */
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 0.95), plateMat(520, 290, (g, cw, ch) => {
      g.fillStyle = '#f4f7f8'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#9aa4a9'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 40);
      fitText(g, 'مخطط الشبكة', 30, 20, '#eef2f3', cw - 40, cw/2);
      g.strokeStyle = '#7f8c92'; g.lineWidth = 3;
      for (let r = 0; r < 3; r++){ g.beginPath(); g.moveTo(60, 90 + r * 62); g.lineTo(cw - 60, 90 + r * 62); g.stroke(); }
      g.fillStyle = '#c3cbcf';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(70 + c * 100, 72 + r * 62, 54, 36);
      g.fillStyle = '#4fd08a';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(74 + c * 100, 78 + r * 62, 8, 8);
    }));
    nm.position.set(X - 0.03, 1.80, 1.55); nm.rotation.y = -Math.PI/2; group.add(nm);
    /* رف ملفات */
    for (let k = 0; k < 2; k++) box(0.28, 0.04, 1.00, steelMat, X - 0.16, 1.55 + k * 0.34, 3.3, false);
    for (const bz of [2.95, 3.25, 3.60]) box(0.20, 0.26, 0.06, new THREE.MeshStandardMaterial({ color: 0x3a444a, roughness: 0.7 }), X - 0.17, 1.70, bz, false);
    cyl(0.09, 0.09, 0.46, 12, redMat, X - 0.14, 0.75, 2.15);
    cyl(0.06, 0.06, 0.12, 10, darkMat, X - 0.14, 1.02, 2.15);
    /* ساعة حائط */
    cyl(0.22, 0.22, 0.05, 20, whiteMat, X - 0.06, 2.45, 3.3, 'x');
    cyl(0.19, 0.19, 0.02, 20, new THREE.MeshStandardMaterial({ color: 0xe9edef, roughness: 0.6 }), X - 0.09, 2.45, 3.3, 'x');
    /* خزانة توثيق + كشاف دخان */
    box(0.90, 1.50, 0.45, cabMat, 7.40, 0.75, 2.0, true);
    for (let k = 0; k < 3; k++) box(0.84, 0.03, 0.02, aluMat, 7.40, 0.30 + k * 0.42, 2.24, false);
    cyl(0.10, 0.10, 0.05, 14, whiteMat, 6.0, H - 0.05, -1.0);
    cyl(0.04, 0.04, 0.03, 10, new THREE.MeshStandardMaterial({ color: 0xd94b4b, emissive: 0x7a1f1f, emissiveIntensity: 0.8 }), 6.0, H - 0.08, -1.0);
    /* قارئ كارت عند الباب */
    box(0.12, 0.20, 0.05, new THREE.MeshStandardMaterial({ color: 0x2c3439, roughness: 0.5 }), 6.2 + 0.75, 1.35, CZ - 0.10, false);
    box(0.06, 0.06, 0.02, greenL, 6.2 + 0.75, 1.40, CZ - 0.13, false);
  }

  /* ================= الكوريدور ================= */
  {
    /* مواسير و بريز و لوحات */
    cyl(0.06, 0.06, W - 0.6, 10, new THREE.MeshStandardMaterial({ color: 0xa9b2b7, metalness: 0.4, roughness: 0.5 }), 0, H - 0.22, CZ + 0.30, 'x');
    cyl(0.045, 0.045, W - 0.6, 10, new THREE.MeshStandardMaterial({ color: 0xb8c0c5, metalness: 0.4, roughness: 0.5 }), 0, H - 0.36, CZ + 0.30, 'x');
    box(0.30, 0.24, W - 1.0, new THREE.MeshStandardMaterial({ color: 0xc4ccd0, metalness: 0.3, roughness: 0.5 }), 0, H - 0.16, CZ + 0.55, false);
    for (const vz of [-5.0, 0.5, 5.5]) box(0.60, 0.22, 0.06, new THREE.MeshStandardMaterial({ color: 0xe4eaec, roughness: 0.7 }), vz, 2.55, Z - 0.04, false);
    /* لوحة تعليمات السلامة */
    const si = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.70), plateMat(420, 270, (g, cw, ch) => {
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#8d3b3b'; g.fillRect(0, 0, cw, 36);
      fitText(g, 'تعليمات السلامة', 26, 18, '#eef2f3', cw - 30, cw/2);
      for (let k = 0; k < 5; k++){ g.strokeStyle = '#c3cbcf'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 66 + k * 38); g.lineTo(cw - 24, 66 + k * 38); g.stroke(); }
    }));
    si.position.set(-1.0, 1.85, Z - 0.03); si.rotation.y = Math.PI; group.add(si);
    /* إضاءة خروج */
    for (const ex of [-6.5, 0.5, 6.5]){
      box(0.40, 0.16, 0.10, whiteMat, ex, 2.50, Z - 0.10, false);
      box(0.34, 0.10, 0.04, new THREE.MeshStandardMaterial({ color: 0xd8f0d0, emissive: 0x8ed07a, emissiveIntensity: 1.3 }), ex, 2.50, Z - 0.16, false);
    }
    /* لوحة القسم التقني على الحيطة الشمالية للكوريدور */
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), plate('القسم التقني', 'TECHNICAL DEPARTMENT', 1.5, 0.34));
    tp.position.set(-4.0, 2.35, CZ - 0.02); tp.rotation.y = Math.PI; group.add(tp);
  }

  bFlush();

  /* ---- إضاءة ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.8, roughness: 0.5 });
  for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 2; iz++)
    box(1.20, 0.04, 0.55, panelMat, -6.4 + ix * 3.2, H - 0.05, -3.0 + iz * 4.6, false);
  for (let ix = 0; ix < 4; ix++) box(1.20, 0.04, 0.55, panelMat, -6.0 + ix * 4.0, H - 0.05, Z - 1.2, false);
  const l1 = new THREE.PointLight(0xfff3e2, 0.50, 12, 1.9); l1.position.set(-5.0, H - 0.45, -1.0); scene.add(l1); lights.push(l1);
  const l2 = new THREE.PointLight(0xfff3e2, 0.45, 11, 1.9); l2.position.set(-6.6, H - 0.45, 1.4); scene.add(l2); lights.push(l2);
  const l3 = new THREE.PointLight(0xfff3e2, 0.45, 11, 1.9); l3.position.set(1.0, H - 0.45, -1.2); scene.add(l3); lights.push(l3);
  const l4 = new THREE.PointLight(0xeaf2ff, 0.50, 10, 1.9); l4.position.set(5.8, H - 0.45, -3.2); scene.add(l4); lights.push(l4);
  const l5 = new THREE.PointLight(0xeaf2ff, 0.40, 9, 1.9); l5.position.set(6.0, H - 0.45, 1.6); scene.add(l5); lights.push(l5);
  const l6 = new THREE.PointLight(0xfff3e2, 0.35, 10, 1.9); l6.position.set(-1.0, H - 0.45, Z - 1.2); scene.add(l6); lights.push(l6);
  const amb = new THREE.AmbientLight(0xdfe6ea, 0.42); scene.add(amb); lights.push(amb);

  return {
    def: { id: roomDef.id, room: 'technical', cleanScene: true, fog: { color: 0xa9aeb4, density: 0 }, spawn: { x: -4.0, z: 4.2, yaw: -1.249, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'technical', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #21 سكن الأطباء + دورات المياه العامة ============ */
async function buildOncall({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xbfc7cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18, D = 12, H = 3.1, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 9 , 6
  const CZ = 3.0;                             // حائط الكوريدور
  const PA = -3.5, PB = 2.5, PM = 5.6;        // حواجز: نوم | راحة | حمامات
  const rnd = (() => { let s = 4211; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  /* دمج المكعبات الصغيرة المتطابقة (أداء) */
  const _batch = new Map();
  const bAdd = (mat, w, h, d, x, y, z) => {
    if (!_batch.has(mat)) _batch.set(mat, []);
    _batch.get(mat).push([w, h, d, x, y, z]);
  };
  const bFlush = () => {
    for (const [mat, items] of _batch){
      const geos = items.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index.array;
        for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
        vo += g.attributes.position.count; io += gi.length;
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
    _batch.clear();
  };

  /* ---- تكستشرات ---- */
  const gridTex = (base, grout, n, rep) => {
    const PX = 128, S = n * PX, G = 5;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = grout; g.fillRect(0, 0, S, S);
    for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++){
      const v = (rnd() - 0.5) * 7;
      const rgb = base.map(c0 => Math.max(0, Math.min(255, Math.round(c0 + v))));
      g.fillStyle = 'rgb(' + rgb.join(',') + ')';
      g.fillRect(ix*PX + G, iy*PX + G, PX - G*2, PX - G*2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  const floorTex  = gridTex([216, 208, 192], '#b9b2a4', 3, [W / 1.7, D / 1.7]);
  const bathTex   = gridTex([208, 212, 214], '#9aa1a5', 4, [6, 6]);
  const wallTileTex = gridTex([236, 240, 242], '#cbd2d6', 4, [16, 6]);

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.94 });   // بيج دافي
  const wallWarm = new THREE.MeshStandardMaterial({ color: 0xe4d8c2, roughness: 0.94 });
  const tileMat  = new THREE.MeshStandardMaterial({ map: wallTileTex, roughness: 0.35, metalness: 0.02 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62 });
  const bathFloorMat = new THREE.MeshStandardMaterial({ map: bathTex, roughness: 0.42 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const ceramic  = new THREE.MeshStandardMaterial({ color: 0xf4f8f9, roughness: 0.22 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.65, roughness: 0.22 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.3, roughness: 0.45 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.62 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8b6a42, roughness: 0.65 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.85 });
  const beigeMat = new THREE.MeshStandardMaterial({ color: 0xd8c9ae, roughness: 0.85 });
  const greenL   = new THREE.MeshStandardMaterial({ color: 0x4fd08a, emissive: 0x2f9e63, emissiveIntensity: 1.0 });
  const redL     = new THREE.MeshStandardMaterial({ color: 0xd05a4f, emissive: 0x8a2a22, emissiveIntensity: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fa, metalness: 0.05, roughness: 0.10 });
  const partitionMat = new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.5 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, w, h, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#f2f4f4'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 58, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 36, 118, '#4d5c63', cw - 40, cw / 2);
  });

  /* ---- أرضيات و سقف ---- */
  const flStaff = new THREE.Mesh(new THREE.PlaneGeometry(W, D - (Z - CZ)), floorMat);
  flStaff.rotation.x = -Math.PI / 2; flStaff.position.set(0, 0.001, (-Z + CZ) / 2 - 0.0); flStaff.receiveShadow = true; group.add(flStaff);
  const flCorr = new THREE.Mesh(new THREE.PlaneGeometry(W, Z - CZ), new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.6 }));
  flCorr.rotation.x = -Math.PI / 2; flCorr.position.set(0, 0.001, (CZ + Z) / 2); group.add(flCorr);
  const flBath = new THREE.Mesh(new THREE.PlaneGeometry(X - PB, Z + CZ), bathFloorMat);
  flBath.rotation.x = -Math.PI / 2; flBath.position.set((PB + X) / 2, 0.004, (-Z + CZ) / 2); flBath.receiveShadow = true; group.add(flBath);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحياط ---- */
  const wallSeg = (x0, x1, z, mat) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, mat || wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallSegZ = (z0, z1, x, mat) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, mat || wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  const lintel  = (x, z, w, mat) => box(w, H - 2.15, T, mat || wallMat, x, 2.15 + (H - 2.15) / 2, z, false);
  const lintelZ = (x, z, d, mat) => box(T, H - 2.15, d, mat || wallMat, x, 2.15 + (H - 2.15) / 2, z, false);

  wallSeg(-X, PB, -Z, wallMat);            // شمال — سكن
  wallSeg(PB, X, -Z, tileMat);             // شمال — حمامات
  wallSegZ(-Z, CZ, X, tileMat);            // شرق — حمامات
  wallSegZ(CZ, Z, X, wallMat);             // شرق — كوريدور
  wallSegZ(-Z, Z, -X, wallMat);            // غرب

  /* جنوب + باب دخول مزدوج */
  const EX = -4.0, EDW = 1.9;
  wallSeg(-X, EX - EDW/2, Z, wallMat);
  wallSeg(EX + EDW/2, X, Z, wallMat);
  lintel(EX, Z, EDW, wallMat);

  /* حائط الكوريدور z = CZ — 3 أبواب */
  const SD = -1.0, MD = 4.90, FD = 7.30, DW = 1.05;
  wallSeg(-X, SD - DW/2, CZ, wallMat);
  wallSeg(SD + DW/2, PB, CZ, wallMat);
  lintel(SD, CZ, DW, wallMat);
  wallSeg(PB, MD - DW/2, CZ, tileMat);
  wallSeg(MD + DW/2, PM, CZ, tileMat);
  lintel(MD, CZ, DW, tileMat);
  wallSeg(PM, FD - DW/2, CZ, tileMat);
  wallSeg(FD + DW/2, X, CZ, tileMat);
  lintel(FD, CZ, DW, tileMat);

  /* حواجز */
  const PDZ = 0.6, PDW = 1.0;
  wallSegZ(-Z, PDZ - PDW/2, PA, wallMat);
  wallSegZ(PDZ + PDW/2, CZ, PA, wallMat);
  lintelZ(PA, PDZ, PDW, wallMat);
  wallSegZ(-Z, CZ, PB, tileMat);
  box(0.03, H, CZ + Z - 0.05, wallMat, PB - 0.115, H/2, (CZ - Z)/2, false);
  wallSegZ(-Z, CZ, PM, tileMat);

  /* ---- أبواب ---- */
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe0e4, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1 });
  const doorFrame = (x, z, w, mat) => {
    box(0.06, 2.15, 0.10, mat || steelMat, x - w/2, 1.075, z, false);
    box(0.06, 2.15, 0.10, mat || steelMat, x + w/2, 1.075, z, false);
    box(w, 0.06, 0.10, mat || steelMat, x, 2.15, z, false);
  };
  /* باب دخول زجاجي مزدوج */
  for (const s of [-1, 1]){
    box(EDW/2 - 0.03, 2.10, 0.05, glassMat, EX + s * EDW/4, 1.05, Z, false);
    box(EDW/2 - 0.03, 0.10, 0.07, aluMatDoor(), EX + s * EDW/4, 2.06, Z, false);
    box(EDW/2 - 0.03, 0.10, 0.07, aluMatDoor(), EX + s * EDW/4, 0.06, Z, false);
    box(0.05, 0.30, 0.05, chromeMat, EX + s * (EDW/4 - 0.18), 1.05, Z - 0.06, false);
  }
  function aluMatDoor(){ return steelMat; }
  doorFrame(EX, Z, EDW, steelMat);

  /* أبواب الأوض (مفتوحة للداخل) */
  const leaf = (x, z, w, rot, mat) => {
    const g2 = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.10, 0.045), mat);
    m.position.set(w/2, 1.05, 0); m.receiveShadow = true; g2.add(m);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.12), chromeMat);
    k.position.set(w - 0.10, 1.05, 0.06); g2.add(k);
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
    return g2;
  };
  doorFrame(SD, CZ, DW, steelMat);
  doorFrame(MD, CZ, DW, steelMat);
  doorFrame(FD, CZ, DW, steelMat);
  leaf(SD - DW/2, CZ - 0.06, DW - 0.06, -Math.PI * 0.42, woodMat);
  leaf(MD - DW/2, CZ - 0.06, DW - 0.06, -Math.PI * 0.40, whiteMat);
  leaf(FD - DW/2, CZ - 0.06, DW - 0.06, -Math.PI * 0.40, whiteMat);
  doorFrame(PA - 0.0, PDZ, PDW, steelMat);
  leaf(PA - 0.06, PDZ - PDW/2, PDW - 0.06, Math.PI * 0.46, woodMat);

  /* لوحات الأبواب */
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.31), plate(ar, en, w, w * 0.31, accent));
    p.position.set(x, y, z); p.rotation.y = ry === undefined ? Math.PI : ry; group.add(p);
  };
  sign('سكن الأطباء', 'ON-CALL SUITE', SD, 2.46, CZ - 0.03, 1.45, '#7a5c3a');
  sign('مدخل الزوار', 'VISITOR ENTRANCE', EX, 2.52, Z + 0.03, 1.60, '#2f6f6a', 0);

  /* ================= أوضة النوم ================= */
  const curtainTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const g = c.getContext('2d');
    for (let i = 0; i < 32; i++){
      const v = 226 + Math.round(Math.sin(i * 0.9) * 16);
      g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')';
      g.fillRect(i * 4, 0, 4, 32);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
    return t;
  })();
  const curtainMat = new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.92, side: THREE.DoubleSide });
  const bedZ = [-4.3, -1.6, 1.1];

  for (const bz of bedZ){
    /* سرير */
    box(2.00, 0.16, 0.95, woodDark, -7.90, 0.34, bz, true);
    for (const lx of [-8.85, -6.95]) for (const lz of [bz - 0.40, bz + 0.40]) bAdd(woodDark, 0.08, 0.26, 0.08, lx, 0.13, lz);
    box(1.94, 0.16, 0.90, linenMat, -7.90, 0.50, bz, false);
    box(1.50, 0.10, 0.92, beigeMat, -7.62, 0.60, bz, false);
    box(0.42, 0.06, 0.86, new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.9 }), -7.02, 0.66, bz, false);
    box(0.56, 0.14, 0.62, whiteMat, -8.56, 0.62, bz, false);
    box(0.52, 0.05, 0.58, new THREE.MeshStandardMaterial({ color: 0xeceeee, roughness: 0.9 }), -8.56, 0.70, bz, false);
    box(0.07, 0.58, 0.95, woodMat, -8.94, 0.62, bz, false);
    /* ترابيزة + لمبة قراية + بريز */
    const tz = bz + 0.78;
    box(0.42, 0.52, 0.42, woodMat, -8.62, 0.26, tz, true);
    bAdd(woodDark, 0.40, 0.02, 0.40, -8.62, 0.40, tz);
    bAdd(chromeMat, 0.05, 0.03, 0.05, -8.62, 0.53, tz);
    cyl(0.02, 0.02, 0.34, 8, chromeMat, -8.62, 0.70, tz);
    cyl(0.11, 0.15, 0.16, 12, beigeMat, -8.62, 0.90, tz);
    box(0.10, 0.14, 0.02, whiteMat, -8.97, 1.05, tz, false);
    bAdd(darkMat, 0.04, 0.04, 0.01, -8.97, 1.05, tz + 0.011);
  }
  /* ستارة خصوصية لكل سرير */
  box(0.05, 0.05, 7.60, steelMat, -7.90, 2.36, -1.60, false);
  for (const cz2 of [-5.20, -2.95, -0.25, 2.00]){
    const cu = new THREE.Mesh(new THREE.PlaneGeometry(2.10, 1.95), curtainMat);
    cu.position.set(-7.90, 1.38, cz2); group.add(cu);
    for (let k = 0; k < 10; k++) bAdd(steelMat, 0.02, 0.05, 0.03, -8.88 + k * 0.22, 2.33, cz2);
    for (let k = 0; k < 9; k++) cyl(0.012, 0.012, 0.03, 6, steelMat, -8.85 + k * 0.24, 2.33, cz2, 'x');
  }
  /* خزانتين دولاب */
  for (const wz of [-4.60, -3.10]){
    box(0.62, 2.10, 1.25, woodMat, PA - 0.34, 1.05, wz, true);
    box(0.03, 2.00, 0.58, woodDark, PA - 0.66, 1.05, wz - 0.30, false);
    box(0.03, 2.00, 0.58, woodDark, PA - 0.66, 1.05, wz + 0.30, false);
    bAdd(chromeMat, 0.04, 0.22, 0.04, PA - 0.70, 1.10, wz - 0.06);
    bAdd(chromeMat, 0.04, 0.22, 0.04, PA - 0.70, 1.10, wz + 0.06);
    box(0.66, 0.06, 1.29, woodDark, PA - 0.34, 2.12, wz, false);
  }
  /* علاقة معاطف + رف شنطة + مراية طولية + ساعة */
  cyl(0.03, 0.03, 1.75, 10, chromeMat, -3.95, 0.88, 2.30);
  cyl(0.22, 0.22, 0.03, 14, steelMat, -3.95, 0.02, 2.30);
  for (let k = 0; k < 3; k++) bAdd(chromeMat, 0.05, 0.05, 0.16, -3.95, 1.70 - k * 0.18, 2.24);
  box(0.30, 0.85, 0.10, new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.85 }), -3.90, 1.30, 2.34, false);
  box(0.80, 0.05, 0.42, woodMat, -4.30, 1.15, -0.30, false);
  box(0.34, 0.24, 0.62, new THREE.MeshStandardMaterial({ color: 0x3d4a56, roughness: 0.8 }), -4.30, 1.30, -0.30, false);
  box(0.05, 1.70, 0.70, steelMat, PA - 0.05, 1.10, 0.90, false);
  box(0.02, 1.58, 0.58, mirrorMat, PA - 0.08, 1.10, 0.90, false);
  cyl(0.22, 0.22, 0.05, 20, whiteMat, -5.00, 2.45, -Z + 0.12, 'z');
  cyl(0.19, 0.19, 0.02, 20, new THREE.MeshStandardMaterial({ color: 0xeceeed, roughness: 0.6 }), -5.00, 2.45, -Z + 0.15, 'z');
  bAdd(darkMat, 0.02, 0.13, 0.01, -5.00, 2.50, -Z + 0.17);
  bAdd(darkMat, 0.09, 0.02, 0.01, -4.96, 2.45, -Z + 0.17);
  /* لوحة صغيرة على الباب */
  sign('أوضة نوم الأطباء', 'ON-CALL BEDROOM', PA + 0.14, 2.46, PDZ, 1.20, '#7a5c3a', Math.PI / 2);

  /* ================= صالة الراحة ================= */
  const plant = (x, z, s) => {
    cyl(0.20 * s, 0.24 * s, 0.34 * s, 12, new THREE.MeshStandardMaterial({ color: 0xa8a29a, roughness: 0.8 }), x, 0.17 * s, z);
    cyl(0.19 * s, 0.19 * s, 0.02, 12, new THREE.MeshStandardMaterial({ color: 0x4a3f33, roughness: 1 }), x, 0.34 * s, z);
    for (let k = 0; k < 6; k++){
      const a = k * Math.PI / 3;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 7, 5), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x4f7d4a : 0x5d8c54, roughness: 0.9 }));
      lf.position.set(x + Math.cos(a) * 0.13 * s, (0.52 + (k % 3) * 0.13) * s, z + Math.sin(a) * 0.13 * s);
      lf.scale.set(1, 1.25, 1); group.add(lf);
    }
  };
  /* كوزينة صغيرة على الحيطة الشمالية */
  box(2.30, 0.88, 0.62, woodMat, -2.10, 0.44, -5.68, true);
  box(2.34, 0.05, 0.66, steelMat, -2.10, 0.90, -5.68, false);
  for (let k = 0; k < 3; k++) bAdd(woodDark, 0.72, 0.70, 0.02, -2.88 + k * 0.78, 0.44, -5.36);
  for (let k = 0; k < 3; k++) bAdd(chromeMat, 0.16, 0.03, 0.03, -2.88 + k * 0.78, 0.80, -5.35);
  box(0.42, 0.02, 0.36, steelMat, -2.60, 0.87, -5.70, false);
  cyl(0.02, 0.02, 0.30, 8, chromeMat, -2.60, 1.02, -5.86);
  box(0.30, 0.34, 0.28, darkMat, -1.75, 1.09, -5.70, false);
  bAdd(steelMat, 0.26, 0.10, 0.02, -1.75, 1.14, -5.55);
  cyl(0.07, 0.09, 0.20, 10, steelMat, -1.20, 1.00, -5.72);
  bAdd(chromeMat, 0.02, 0.06, 0.10, -1.10, 1.00, -5.72);
  for (let k = 0; k < 3; k++) cyl(0.045, 0.038, 0.09, 10, whiteMat, -0.90 + k * 0.11, 0.97, -5.66);
  box(2.30, 0.68, 0.34, woodMat, -2.10, 1.90, -5.82, false);
  for (let k = 0; k < 2; k++) bAdd(woodDark, 1.10, 0.64, 0.02, -2.66 + k * 1.14, 1.90, -5.64);
  box(0.52, 0.30, 0.34, darkMat, -1.20, 1.90, -5.80, false);
  bAdd(steelMat, 0.34, 0.20, 0.02, -1.20, 1.90, -5.62);
  /* تلاجة + مبرد مياه */
  box(0.62, 1.70, 0.62, new THREE.MeshStandardMaterial({ color: 0xe6eaec, roughness: 0.45 }), -0.55, 0.85, -5.66, true);
  bAdd(darkMat, 0.60, 0.02, 0.02, -0.55, 1.10, -5.35);
  bAdd(chromeMat, 0.03, 0.34, 0.03, -0.28, 1.40, -5.34);
  box(0.34, 1.00, 0.34, whiteMat, 0.25, 0.50, -5.68, true);
  cyl(0.09, 0.09, 0.24, 12, new THREE.MeshStandardMaterial({ color: 0x8fb6c9, transparent: true, opacity: 0.6, roughness: 0.2 }), 0.25, 1.14, -5.68);
  /* سفرة + 4 كراسي */
  box(1.50, 0.06, 0.90, woodMat, 1.30, 0.74, -4.60, false);
  for (const px of [-0.62, 0.62]) for (const pz of [-0.34, 0.34]) bAdd(woodDark, 0.07, 0.72, 0.07, 1.30 + px, 0.37, -4.60 + pz);
  const chair = (x, z, rot) => {
    const g2 = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), woodMat); seat.position.y = 0.45; g2.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.50, 0.05), woodMat); back.position.set(0, 0.72, -0.20); g2.add(back);
    for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]){
      const lg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.04), woodDark); lg.position.set(lx, 0.225, lz); g2.add(lg);
    }
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
    colliders.push({ x1: x - 0.25, z1: z - 0.25, x2: x + 0.25, z2: z + 0.25 });
  };
  chair(1.30, -5.35, Math.PI); chair(1.30, -3.85, 0);
  chair(0.35, -4.60, Math.PI/2); chair(2.25, -4.60, -Math.PI/2);
  /* كنبة + كرسيين + ترابيزة + تلفزيون */
  box(2.10, 0.42, 0.85, beigeMat, -2.45, 0.30, -2.20, true);
  box(2.10, 0.45, 0.18, beigeMat, -3.22, 0.62, -2.20, false);
  for (const az of [-3.18, -1.22]) box(0.16, 0.34, 0.85, beigeMat, -2.45 + az + 2.20, 0.62, -2.20, false);
  for (let k = 0; k < 3; k++) box(0.62, 0.14, 0.68, new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.9 }), -3.00 + k * 0.66, 0.58, -2.20, false);
  const arm = (x, z, rot) => {
    const g2 = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.40, 0.80), beigeMat); s1.position.y = 0.30; g2.add(s1);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.52, 0.16), beigeMat); b1.position.set(0, 0.60, -0.32); g2.add(b1);
    for (const ax of [-0.36, 0.36]){ const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.80), beigeMat); a1.position.set(ax, 0.56, 0); g2.add(a1); }
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
    colliders.push({ x1: x - 0.42, z1: z - 0.42, x2: x + 0.42, z2: z + 0.42 });
  };
  arm(0.30, -3.10, Math.PI/2); arm(0.30, -1.30, Math.PI/2);
  box(1.00, 0.06, 0.60, woodDark, -1.35, 0.40, -2.20, false);
  for (const px of [-0.42, 0.42]) for (const pz of [-0.22, 0.22]) bAdd(woodDark, 0.05, 0.38, 0.05, -1.35 + px, 0.19, -2.20 + pz);
  box(0.06, 0.92, 1.32, darkMat, PB - 0.145, 1.62, -2.20, false);
  const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.82), plateMat(360, 240, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#22415a'); gr.addColorStop(1, '#0e1b26');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, ch - 46, cw, 46);
    g.fillStyle = '#e6eef2'; g.fillRect(30, 40, 150, 12);
    g.fillStyle = '#9fb4c0'; g.fillRect(30, 66, 240, 9); g.fillRect(30, 86, 200, 9);
    g.fillStyle = '#d8b64a'; g.beginPath(); g.arc(cw - 70, 90, 26, 0, Math.PI * 2); g.fill();
  }));
  tvScr.position.set(PB - 0.178, 1.62, -2.20); tvScr.rotation.y = -Math.PI/2; group.add(tvScr);
  /* رفوف + لوحة إعلانات + نباتات */
  for (let k = 0; k < 2; k++) box(0.90, 0.04, 0.26, woodMat, 1.90, 1.30 + k * 0.34, -5.86, false);
  for (let k = 0; k < 4; k++) bAdd(k % 2 ? beigeMat : woodDark, 0.14, 0.24, 0.20, 1.62 + k * 0.18, 1.44, -5.86);
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.68), plateMat(420, 270, (g, cw, ch) => {
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b3a58c'; g.lineWidth = 8; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = '#7a5c3a'; g.fillRect(0, 0, cw, 30);
    fitText(g, 'لوحة الإعلانات', 24, 15, '#f4f1e8', cw - 30, cw/2);
    for (let k = 0; k < 4; k++){ g.fillStyle = k % 2 ? '#dcd3c2' : '#e8e2d4'; g.fillRect(28, 52 + k * 48, cw - 56, 34); }
  }));
  nb.position.set(1.90, 1.90, -5.94); group.add(nb);
  plant(-3.10, -0.10, 1.0); plant(2.10, 2.55, 0.85);

  /* ================= ركن تغيير الملابس ================= */
  for (let k = 0; k < 2; k++){
    const lx = -2.90 + k * 1.05;
    box(0.95, 1.85, 0.45, new THREE.MeshStandardMaterial({ color: 0x8d979b, metalness: 0.3, roughness: 0.5 }), lx, 0.93, 1.85, true);
    for (let d = 0; d < 2; d++) for (let r = 0; r < 2; r++){
      bAdd(new THREE.MeshStandardMaterial({ color: 0xa4adb1, metalness: 0.3, roughness: 0.5 }), 0.42, 0.40, 0.02, lx - 0.22 + d * 0.45, 0.45 + r * 0.45, 1.62);
      bAdd(darkMat, 0.14, 0.02, 0.02, lx - 0.22 + d * 0.45, 0.62 + r * 0.45, 1.60);
      bAdd(greenL, 0.02, 0.02, 0.01, lx + 0.10 + d * 0.02, 0.86 + r * 0.02, 1.60);
    }
    box(0.99, 0.05, 0.49, steelMat, lx, 1.87, 1.85, false);
  }
  for (const bz of [1.10, 2.05]) box(1.50, 0.42, 0.38, woodMat, -1.20, 0.21, bz, true);
  for (const bz of [1.10, 2.05]) bAdd(woodDark, 1.46, 0.04, 0.34, -1.20, 0.44, bz);
  for (let k = 0; k < 4; k++) bAdd(chromeMat, 0.05, 0.05, 0.14, 1.20 + k * 0.28, 1.68, PB - 0.16);
  box(0.05, 1.55, 0.55, steelMat, PB - 0.05, 1.05, 2.60, false);
  box(0.02, 1.45, 0.45, new THREE.MeshStandardMaterial({ color: 0xdfeaee, metalness: 0.6, roughness: 0.12 }), PB - 0.08, 1.05, 2.60, false);
  box(0.90, 0.30, 0.40, woodDark, 1.90, 0.15, 1.30, true);
  for (let k = 0; k < 3; k++) bAdd(woodMat, 0.86, 0.02, 0.36, 1.90, 0.18 + k * 0.09, 1.30);
  box(0.34, 0.50, 0.30, new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.8 }), 0.55, 0.25, 2.62, true);
  /* مكتب جدول المناوبات */
  box(1.20, 0.05, 0.60, woodMat, 0.90, 0.74, 2.55, false);
  for (const px of [-0.55, 0.55]) for (const pz of [-0.25, 0.25]) bAdd(steelMat, 0.05, 0.72, 0.05, 0.90 + px, 0.36, 2.55 + pz);
  box(0.50, 0.32, 0.04, darkMat, 0.90, 1.02, 2.72, false);
  box(0.44, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x14202a, emissive: 0x2a4a5e, emissiveIntensity: 0.85 }), 0.90, 1.02, 2.70, false);
  bAdd(darkMat, 0.30, 0.02, 0.12, 0.90, 0.78, 2.45);
  cyl(0.20, 0.22, 0.07, 14, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 0.90, 0.46, 2.05);
  cyl(0.035, 0.035, 0.38, 8, steelMat, 0.90, 0.25, 2.05);
  box(0.36, 0.40, 0.06, new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.8 }), 0.90, 0.72, 1.86, false);
  colliders.push({ x1: 0.25, z1: 2.20, x2: 1.55, z2: 2.90 });

  /* ================= دورات المياه ================= */
  const toilet = (x, z, rot) => {
    const g2 = new THREE.Group();
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.40, 0.50), ceramic); pan.position.set(0, 0.20, 0.10); g2.add(pan);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.10, 14), ceramic); bowl.position.set(0, 0.42, 0.12); bowl.scale.set(1, 1, 1.25); g2.add(bowl);
    const seat = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 14), whiteMat); seat.rotation.x = Math.PI/2; seat.position.set(0, 0.47, 0.12); seat.scale.set(1, 1.25, 1); g2.add(seat);
    const cis = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.36, 0.18), ceramic); cis.position.set(0, 0.62, -0.22); g2.add(cis);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), chromeMat); btn.position.set(0, 0.81, -0.22); g2.add(btn);
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
  };
  const basin = (x, z, rot) => {
    const g2 = new THREE.Group();
    const cnt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.46), ceramic); cnt.position.set(0, 0.82, 0); g2.add(cnt);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.16, 14), whiteMat); bowl.position.set(0, 0.74, 0.02); g2.add(bowl);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), chromeMat); tap.position.set(0, 0.94, -0.14); g2.add(tap);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), chromeMat); sp.position.set(0, 1.04, -0.07); g2.add(sp);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.03), mirrorMat); mir.position.set(0, 1.55, -0.23); g2.add(mir);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.03), darkMat); fr.position.set(0, 1.55, -0.26); g2.add(fr);
    const soap = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.09), whiteMat); soap.position.set(0.52, 1.15, -0.18); g2.add(soap);
    const pt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.12), steelMat); pt.position.set(-0.55, 1.25, -0.18); g2.add(pt);
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
  };
  const cubicleRow = (x0, n, pitch, zBack, depth, h, doorW) => {
    for (let i = 0; i < n; i++){
      const cx0 = x0 + i * pitch, cx1 = cx0 + pitch;
      box(0.04, h, depth, partitionMat, cx0, h/2, zBack + depth/2, false);
      box(0.04, h, depth, partitionMat, cx1, h/2, zBack + depth/2, false);
      box(0.04, h, 0.05, partitionMat, cx0, h/2, zBack + 0.02, false);
      const restW = pitch - doorW;
      box(restW, h - 0.16, 0.04, partitionMat, cx0 + doorW + restW/2, 0.16 + (h - 0.16)/2, zBack + depth, false);
      box(doorW - 0.03, h - 0.16, 0.035, partitionMat, cx0 + doorW/2, 0.16 + (h - 0.16)/2, zBack + depth - 0.04, false);
      bAdd(chromeMat, 0.03, 0.14, 0.03, cx0 + doorW - 0.08, 1.10, zBack + depth - 0.07);
      bAdd(chromeMat, 0.10, 0.03, 0.03, cx0 + 0.08, 1.76, zBack + depth - 0.10);
      toilet(cx0 + pitch/2, zBack + 0.42, 0);
    }
  };
  const ventFan = (x, z) => {
    cyl(0.16, 0.16, 0.10, 14, steelMat, x, H - 0.06, z);
    for (let k = 0; k < 5; k++) bAdd(darkMat, 0.30, 0.02, 0.03, x, H - 0.11, z - 0.10 + k * 0.05);
  };
  const drain = (x, z) => {
    box(0.20, 0.01, 0.20, steelMat, x, 0.012, z, false);
    for (let k = 0; k < 4; k++) bAdd(darkMat, 0.16, 0.012, 0.015, x, 0.02, z - 0.06 + k * 0.04);
  };

  /* حيطة داخلية تفصل مخزن خدمة خلفي */
  const SRB = -3.60;
  wallSeg(PB, 3.20 - 0.45, SRB, tileMat);
  wallSeg(3.65, 7.00 - 0.45, SRB, tileMat);
  wallSeg(7.45, X, SRB, tileMat);
  lintel(3.20, SRB, 0.90, tileMat);
  lintel(7.00, SRB, 0.90, tileMat);
  doorFrame(3.20, SRB, 0.90, steelMat);
  doorFrame(7.00, SRB, 0.90, steelMat);
  leaf(3.20 - 0.45, SRB - 0.05, 0.84, -Math.PI * 0.44, whiteMat);
  leaf(7.00 - 0.45, SRB - 0.05, 0.84, -Math.PI * 0.44, whiteMat);
  sign('مخزن نظافة', 'JANITOR', 3.20, 2.30, SRB + 0.11, 0.95, '#2f6f6a');
  sign('مخزن نظافة', 'JANITOR', 7.00, 2.30, SRB + 0.11, 0.95, '#2f6f6a');
  for (const sx of [3.0, 6.8]) for (let k = 0; k < 3; k++) box(1.30, 0.04, 0.45, steelMat, sx, 0.60 + k * 0.45, -5.70, false);
  for (let k = 0; k < 6; k++) bAdd(whiteMat, 0.26, 0.30, 0.34, 2.55 + k * 0.30, 0.78, -5.70);
  box(0.55, 0.85, 0.55, steelMat, 5.00, 0.42, -5.55, false);
  cyl(0.03, 0.03, 0.30, 8, chromeMat, 5.00, 0.95, -5.75);
  box(0.60, 0.90, 0.45, new THREE.MeshStandardMaterial({ color: 0x8fa0a8, roughness: 0.6 }), 8.40, 0.45, -5.50, false);
  for (let k = 0; k < 3; k++) bAdd(steelMat, 0.04, 0.70, 0.04, 8.40 + (k - 1) * 0.22, 0.35, -5.50);

  /* --- حمام الرجال --- */
  cubicleRow(2.68, 3, 0.95, -3.55, 1.50, 2.00, 0.60);
  /* كابينة مجهزة */
  box(0.04, 2.00, 1.90, partitionMat, 2.68, 1.00, 1.75, false);
  box(0.04, 2.00, 1.90, partitionMat, 4.28, 1.00, 1.75, false);
  box(1.78, 2.00, 0.04, partitionMat, 3.55, 1.00, 0.80, false);
  box(0.55, 1.84, 0.035, partitionMat, 4.02, 1.00, 2.70, false);
  box(0.60, 1.84, 0.035, partitionMat, 2.98, 1.00, 2.70, false);
  box(0.66, 0.16, 0.04, partitionMat, 3.55, 1.92, 2.70, false);
  toilet(3.30, 1.30, 0);
  bAdd(chromeMat, 0.04, 0.04, 0.80, 2.80, 0.78, 1.60);
  bAdd(chromeMat, 0.04, 0.04, 0.80, 4.30, 0.78, 1.60);
  bAdd(chromeMat, 0.04, 0.60, 0.04, 2.80, 0.50, 1.22);
  bAdd(chromeMat, 0.04, 0.60, 0.04, 4.30, 0.50, 1.22);
  cyl(0.012, 0.012, 1.30, 6, new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.8 }), 4.10, 1.35, 1.30);
  box(0.05, 0.12, 0.05, redL, 4.10, 0.66, 1.30, false);
  sign('دورة مياه مجهزة', 'ACCESSIBLE', 3.55, 2.14, 2.66, 1.05, '#2f6f6a');
  /* مباول + أحواض + مجفف */
  for (const uz of [-1.00, -1.75]){
    box(0.34, 0.50, 0.30, ceramic, PB + 0.18, 1.02, uz, false);
    box(0.36, 0.06, 0.32, whiteMat, PB + 0.18, 1.30, uz, false);
    cyl(0.05, 0.05, 0.10, 10, chromeMat, PB + 0.18, 1.36, uz);
    cyl(0.02, 0.02, 0.50, 8, chromeMat, PB + 0.10, 1.20, uz);
  }
  for (const bz of [-0.95, 0.25, 1.45]) basin(PM - 0.02, bz, -Math.PI/2);
  box(0.16, 0.30, 0.22, steelMat, PB + 0.10, 1.30, 1.15, false);
  box(0.06, 0.40, 0.06, redL, PB + 0.08, 0.30, 2.30, false);
  ventFan(4.05, -1.00); drain(4.60, 1.00); drain(3.00, -3.00);

  /* --- حمام النساء --- */
  cubicleRow(5.70, 4, 0.82, -3.55, 1.50, 2.00, 0.55);
  for (let i = 0; i < 4; i++) bAdd(new THREE.MeshStandardMaterial({ color: 0xc9b0b0, roughness: 0.7 }), 0.20, 0.36, 0.16, 5.70 + i * 0.82 + 0.41, 0.22, -3.15);
  for (const bz of [-1.40, -0.50, 0.40]) basin(X - 0.02, bz, -Math.PI/2);
  box(0.16, 0.30, 0.22, steelMat, X - 0.10, 1.30, 1.15, false);
  box(0.20, 0.36, 0.16, new THREE.MeshStandardMaterial({ color: 0xc9b0b0, roughness: 0.7 }), 8.40, 0.22, 2.30, false);
  box(0.06, 0.40, 0.06, redL, X - 0.08, 0.30, 2.30, false);
  ventFan(7.30, -1.00); drain(7.90, 1.00); drain(6.20, -3.00);
  sign('دورات المياه — سيدات', 'WOMEN', 7.30, 2.46, CZ - 0.03, 1.30, '#8d3b6a');
  sign('دورات المياه — رجال', 'MEN', 4.00, 2.46, CZ - 0.03, 1.20, '#2f5f8d');

  /* ================= الكوريدور ================= */
  for (const sx of [-7.6, 0.0, 7.6]) box(1.40, 0.06, 0.34, new THREE.MeshStandardMaterial({ color: 0xf2f5f6, roughness: 0.7 }), sx, 1.42, CZ + 0.28, false);
  for (const sx of [-7.6, 0.0, 7.6]) for (const px of [-0.62, 0.62]) box(0.06, 0.36, 0.30, steelMat, sx + px, 1.24, CZ + 0.28, false);
  plant(-8.30, 4.90, 1.05); plant(8.30, 4.90, 1.05);
  box(1.10, 0.16, 0.42, woodMat, 1.90, 0.42, 4.75, false);
  for (const px of [-0.45, 0.45]) box(0.10, 0.34, 0.36, steelMat, 1.90 + px, 0.21, 4.75, false);
  const dir = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.36), plateMat(512, 150, (g, cw, ch) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 12);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    fitText(g, 'دورات المياه ←', 52, 62, '#1d2a31', cw - 40, cw/2);
    fitText(g, 'RESTROOMS', 32, 112, '#4d5c63', cw - 40, cw/2);
  }));
  dir.position.set(5.6, 2.55, CZ + 0.02); group.add(dir);
  for (let k = 0; k < 2; k++) cyl(0.012, 0.012, 0.28, 6, steelMat, 5.0 + k * 1.2, 2.86, CZ + 0.02);
  /* وزنات الحيطان */
  for (let x = -X + 0.6; x < X - 0.4; x += 1.2) bAdd(woodDark, 1.18, 0.09, 0.02, x, 0.05, Z - 0.11);
  for (let x = -X + 0.6; x < X - 0.4; x += 1.2) bAdd(woodDark, 1.18, 0.09, 0.02, x, 0.05, CZ + 0.11);

  bFlush();
  mergeAll();

  /* ---- إضاءة ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf3, emissive: 0xfbf2e2, emissiveIntensity: 0.75, roughness: 0.5 });
  const panelBath = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xf2f8ff, emissiveIntensity: 0.85, roughness: 0.5 });
  for (const px of [-7.4, -5.2]) box(1.10, 0.04, 0.50, panelMat, px, H - 0.05, -2.0, false);
  for (const px of [-2.0, 0.6]) box(1.10, 0.04, 0.50, panelMat, px, H - 0.05, -2.6, false);
  box(1.00, 0.04, 0.46, panelMat, -1.2, H - 0.05, 1.9, false);
  for (const bx of [4.05, 7.30]) for (const bz of [-3.2, 0.6]) box(1.00, 0.04, 0.46, panelBath, bx, H - 0.05, bz, false);
  for (const cx of [-6.0, 0.0, 6.0]) box(1.20, 0.04, 0.50, panelBath, cx, H - 0.05, 4.5, false);

  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.9); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xffe9c8, 0.55, 9, -6.3, 2.45, -2.2);
  P(0xffe9c8, 0.50, 8, -8.0, 2.45, 1.0);
  P(0xfff0d8, 0.55, 9, -0.8, 2.45, -2.4);
  P(0xfff0d8, 0.40, 7, -1.2, 2.45, 1.9);
  P(0xf4fbff, 0.60, 8, 4.0, 2.45, -1.0);
  P(0xf4fbff, 0.60, 8, 7.3, 2.45, -1.0);
  P(0xf6f9ff, 0.40, 9, 0.0, 2.45, 4.5);
  const amb = new THREE.AmbientLight(0xe6e2da, 0.48); scene.add(amb); lights.push(amb);

  return {
    def: { id: roomDef.id, room: 'oncall', cleanScene: true, fog: { color: 0xa9aeb4, density: 0 }, spawn: { x: -4.6, z: 2.4, yaw: 0.76, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'oncall', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #23 غرفة الاجتماعات ============ */
async function buildBoardroom({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xbfc7cc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 12, D = 8, H = 3.1, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 6 , 4
  const rnd = (() => { let s = 9137; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  /* دمج المكعبات الصغيرة المتطابقة (أداء) */
  const _batch = new Map();
  const bAdd = (mat, w, h, d, x, y, z) => {
    if (!_batch.has(mat)) _batch.set(mat, []);
    _batch.get(mat).push([w, h, d, x, y, z]);
  };
  const bFlush = () => {
    for (const [mat, items] of _batch){
      const geos = items.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index.array;
        for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
        vo += g.attributes.position.count; io += gi.length;
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
    _batch.clear();
  };


  /* ---- تكستشرات و مواد ---- */
  const gridTex = (base, line, n, rep) => {
    const PX = 128, S = n * PX;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(0, 0, S, S);
    g.strokeStyle = line; g.lineWidth = 3;
    for (let i = 0; i <= n; i++){
      g.beginPath(); g.moveTo(i * PX, 0); g.lineTo(i * PX, S); g.stroke();
      g.beginPath(); g.moveTo(0, i * PX); g.lineTo(S, i * PX); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const carpetTex = gridTex([82, 92, 102], 'rgba(62,70,78,0.5)', 4, [W / 1.6, D / 1.6]);

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xf2f1ed, roughness: 0.94 });
  const wallAcc  = new THREE.MeshStandardMaterial({ color: 0x46535c, roughness: 0.9 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2f3437, emissiveIntensity: 1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfc, roughness: 0.4 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.6, roughness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe4e6, metalness: 0.3, roughness: 0.45 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.5 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.55 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x6a4f34, roughness: 0.6 });
  const leather  = new THREE.MeshStandardMaterial({ color: 0x4d5760, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe0e4, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1 });
  const greenL   = new THREE.MeshStandardMaterial({ color: 0x4fd08a, emissive: 0x2f9e63, emissiveIntensity: 1.0 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#f2f4f4'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#2f6f6a'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 58, 62, '#1d2a31', cw - 40, cw / 2);
    fitText(g, en, 36, 118, '#4d5c63', cw - 40, cw / 2);
  });

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- الحياط + باب زجاج مزدوج ---- */
  const wallSeg = (x0, x1, z, mat) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, mat || wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallSegZ = (z0, z1, x, mat) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, mat || wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSeg(-X, X, -Z, wallMat);
  wallSegZ(-Z, Z, -X, wallMat);
  wallSegZ(-Z, Z, X, wallMat);
  const EX = 0.0, EDW = 1.80;
  wallSeg(-X, EX - EDW/2, Z, wallMat);
  wallSeg(EX + EDW/2, X, Z, wallMat);
  box(EDW, H - 2.20, T, wallMat, EX, 2.20 + (H - 2.20)/2, Z, false);
  for (const s2 of [-1, 1]){
    box(EDW/2 - 0.04, 2.10, 0.05, glassMat, EX + s2 * EDW/4, 1.05, Z, false);
    box(EDW/2 - 0.04, 0.09, 0.07, steelMat, EX + s2 * EDW/4, 2.06, Z, false);
    box(EDW/2 - 0.04, 0.09, 0.07, steelMat, EX + s2 * EDW/4, 0.05, Z, false);
    box(0.05, 0.34, 0.05, chromeMat, EX + s2 * (EDW/4 - 0.16), 1.05, Z - 0.06, false);
  }
  /* الباب الزجاج مقفول: مصدّ عشان اللاعب ميعدّيش منه للفراغ */
  colliders.push({ x1: EX - EDW/2, z1: Z - 0.10, x2: EX + EDW/2, z2: Z + 0.10 });
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.31), plate(ar, en, accent));
    p.position.set(x, y, z); p.rotation.y = ry === undefined ? Math.PI : ry; group.add(p);
  };
  sign('غرفة الاجتماعات', 'BOARDROOM', EX, 2.52, Z + 0.03, 1.70, '#7a5c3a', 0);
  /* نفس اللوحة من جوّه الأوضة، فوق الباب */
  sign('غرفة الاجتماعات', 'BOARDROOM', EX, 2.50, Z - 0.12, 1.55, '#7a5c3a', Math.PI);
  /* حيطة مميزة خلف الشاشة */
  box(4.20, 2.30, 0.05, wallAcc, 0, 1.55, -Z + 0.115, false);

  /* ================= طرابيزة الاجتماعات + الكراسي ================= */
  const TB = { x: 0, z: -0.80, w: 4.20, d: 1.70 };
  box(TB.w, 0.07, TB.d, woodMat, TB.x, 0.74, TB.z, false);
  box(TB.w - 0.10, 0.03, TB.d - 0.10, new THREE.MeshStandardMaterial({ color: 0x7a5c3e, roughness: 0.5 }), TB.x, 0.705, TB.z, false);
  box(TB.w - 0.30, 0.02, 0.34, new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.6 }), TB.x, 0.782, TB.z, false);
  cyl(0.07, 0.07, 0.03, 12, darkMat, TB.x - 1.20, 0.786, TB.z);
  cyl(0.07, 0.07, 0.03, 12, darkMat, TB.x + 1.20, 0.786, TB.z);
  for (const px of [-1.45, 1.45]){
    box(0.42, 0.70, 1.20, woodDark, TB.x + px, 0.35, TB.z, true);
    box(0.52, 0.05, 1.30, darkMat, TB.x + px, 0.025, TB.z, false);
  }
  colliders.push({ x1: TB.x - TB.w/2, z1: TB.z - TB.d/2, x2: TB.x + TB.w/2, z2: TB.z + TB.d/2 });

  const execChair = (x, z, rot) => {
    const g2 = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.50), leather); seat.position.y = 0.46; g2.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.58, 0.10), leather); back.position.set(0, 0.78, -0.24); back.rotation.x = -0.10; g2.add(back);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), leather); hd.position.set(0, 1.10, -0.27); g2.add(hd);
    for (const ax of [-0.27, 0.27]){
      const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.40), darkMat); a1.position.set(ax, 0.66, -0.02); g2.add(a1);
      const a2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), darkMat); a2.position.set(ax, 0.56, 0.12); g2.add(a2);
    }
    const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.30, 8), steelMat); lift.position.y = 0.30; g2.add(lift);
    for (let k = 0; k < 5; k++){
      const a = k * Math.PI * 2 / 5;
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.30), darkMat);
      arm2.position.set(Math.sin(a) * 0.15, 0.13, Math.cos(a) * 0.15);
      arm2.rotation.y = a; g2.add(arm2);
      const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), darkMat);
      w2.position.set(Math.sin(a) * 0.28, 0.06, Math.cos(a) * 0.28); g2.add(w2);
    }
    g2.position.set(x, 0, z); g2.rotation.y = rot; group.add(g2);
    colliders.push({ x1: x - 0.32, z1: z - 0.32, x2: x + 0.32, z2: z + 0.32 });
  };
  for (const cx of [-1.50, -0.50, 0.50, 1.50]){
    execChair(TB.x + cx, TB.z + TB.d/2 + 0.55, Math.PI);
    execChair(TB.x + cx, TB.z - TB.d/2 - 0.55, 0);
  }
  execChair(TB.x - TB.w/2 - 0.55, TB.z, Math.PI/2);
  execChair(TB.x + TB.w/2 + 0.55, TB.z, -Math.PI/2);

  /* ================= شاشة العرض + بروجيكتور ================= */
  box(2.30, 1.32, 0.06, darkMat, 0, 1.72, -Z + 0.16, false);
  const scrTex = plateMat(640, 380, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, cw, ch);
    gr.addColorStop(0, '#16303f'); gr.addColorStop(1, '#0d1a22');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f6f6a'; g.fillRect(0, 0, cw, 34);
    fitText(g, 'اجتماع الإدارة', 22, 17, '#eaf2f4', cw - 40, cw/2);
    g.fillStyle = '#8fb6c9'; g.fillRect(40, 70, 210, 12);
    for (let k = 0; k < 4; k++){
      g.fillStyle = k % 2 ? '#d8b64a' : '#5aa87a';
      g.fillRect(40, 108 + k * 40, 120 + (k * 53) % 240, 14);
      g.fillStyle = '#9fb4c0'; g.fillRect(180, 108 + k * 40, 200, 14);
    }
    g.fillStyle = '#9fb4c0'; g.fillRect(cw - 190, 70, 150, 190);
    g.fillStyle = '#4fd08a'; g.fillRect(cw - 178, 84, 60, 60);
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 1.20), scrTex);
  scr.position.set(0, 1.72, -Z + 0.196); group.add(scr);
  /* بروجيكتور معلق */
  cyl(0.03, 0.03, 0.34, 8, steelMat, 0, H - 0.17, 0.55);
  box(0.46, 0.14, 0.34, whiteMat, 0, H - 0.40, 0.55, false);
  cyl(0.06, 0.06, 0.06, 12, darkMat, 0, H - 0.40, 0.36);
  cyl(0.035, 0.035, 0.02, 10, new THREE.MeshStandardMaterial({ color: 0x9fd0e6, emissive: 0x4a8aa8, emissiveIntensity: 1.1 }), 0, H - 0.40, 0.34);

  /* ================= لوح الكتابة ================= */
  box(0.06, 1.24, 2.40, steelMat, -X + 0.10, 1.55, -0.80, false);
  box(0.03, 1.14, 2.30, new THREE.MeshStandardMaterial({ color: 0xf4f7f6, roughness: 0.62 }), -X + 0.13, 1.55, -0.80, false);
  box(0.12, 0.04, 2.34, steelMat, -X + 0.16, 0.92, -0.80, false);
  for (let k = 0; k < 3; k++) cyl(0.015, 0.015, 0.14, 6, k === 0 ? darkMat : (k === 1 ? new THREE.MeshStandardMaterial({ color: 0x3a6ea8, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: 0xa83a3a, roughness: 0.6 })), -X + 0.18, 0.96, -1.50 + k * 0.22, 'z');

  /* ================= بوفيه + مبرد مياه + ديكور ================= */
  box(0.50, 0.86, 2.60, woodMat, X - 0.30, 0.43, 0.40, true);
  box(0.54, 0.05, 2.64, woodDark, X - 0.30, 0.88, 0.40, false);
  for (let k = 0; k < 3; k++) bAdd(woodDark, 0.02, 0.74, 0.82, X - 0.56, 0.44, -0.44 + k * 0.86);
  for (let k = 0; k < 3; k++) bAdd(chromeMat, 0.03, 0.16, 0.03, X - 0.58, 0.60, -0.44 + k * 0.86);
  box(0.30, 0.38, 0.26, darkMat, X - 0.32, 1.08, -0.40, false);
  bAdd(steelMat, 0.24, 0.10, 0.02, X - 0.48, 1.12, -0.40);
  for (let k = 0; k < 4; k++) cyl(0.042, 0.036, 0.09, 10, whiteMat, X - 0.34, 0.95, -0.02 + k * 0.11);
  for (let k = 0; k < 3; k++) cyl(0.035, 0.045, 0.26, 10, new THREE.MeshStandardMaterial({ color: 0x9fc4d2, transparent: true, opacity: 0.75, roughness: 0.2 }), X - 0.34, 1.03, 0.55 + k * 0.14);
  box(0.34, 0.10, 0.60, steelMat, X - 0.34, 0.93, 0.95, false);
  /* مبرد مياه */
  box(0.36, 1.05, 0.36, whiteMat, 5.10, 0.52, 3.20, true);
  cyl(0.10, 0.10, 0.26, 12, new THREE.MeshStandardMaterial({ color: 0x8fb6c9, transparent: true, opacity: 0.6, roughness: 0.2 }), 5.10, 1.20, 3.20);
  bAdd(darkMat, 0.06, 0.06, 0.04, 5.10, 0.80, 3.02);
  /* ساعة + لوحات */
  cyl(0.24, 0.24, 0.05, 20, whiteMat, X - 0.10, 2.45, -1.80, 'x');
  cyl(0.21, 0.21, 0.02, 20, new THREE.MeshStandardMaterial({ color: 0xeceeed, roughness: 0.6 }), X - 0.13, 2.45, -1.80, 'x');
  bAdd(darkMat, 0.02, 0.15, 0.01, X - 0.15, 2.50, -1.80);
  bAdd(darkMat, 0.10, 0.02, 0.01, X - 0.19, 2.45, -1.80);
  for (const ax of [-3.40, 3.40]){
    box(0.90, 0.66, 0.04, woodDark, ax, 1.75, Z - 0.10, false);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.56), plateMat(320, 220, (g, cw, ch) => {
      g.fillStyle = '#e9ecea'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#5d6b74'; g.fillRect(0, ch * 0.62, cw, ch * 0.38);
      g.fillStyle = '#8fa6b0'; g.beginPath(); g.arc(cw * 0.32, ch * 0.42, ch * 0.18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c8b28a'; g.fillRect(cw * 0.58, ch * 0.24, cw * 0.26, ch * 0.38);
    }));
    art.position.set(ax, 1.75, Z - 0.13); art.rotation.y = Math.PI; group.add(art);
  }
  /* نباتات + علاقة معاطف */
  const plant = (x, z, s) => {
    cyl(0.20 * s, 0.24 * s, 0.34 * s, 12, new THREE.MeshStandardMaterial({ color: 0xa8a29a, roughness: 0.8 }), x, 0.17 * s, z);
    cyl(0.19 * s, 0.19 * s, 0.02, 12, new THREE.MeshStandardMaterial({ color: 0x4a3f33, roughness: 1 }), x, 0.34 * s, z);
    for (let k = 0; k < 6; k++){
      const a = k * Math.PI / 3;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 7, 5), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x4f7d4a : 0x5d8c54, roughness: 0.9 }));
      lf.position.set(x + Math.cos(a) * 0.13 * s, (0.52 + (k % 3) * 0.13) * s, z + Math.sin(a) * 0.13 * s);
      lf.scale.set(1, 1.25, 1); group.add(lf);
    }
  };
  plant(-X + 0.55, Z - 0.60, 1.05); plant(X - 0.55, Z - 0.60, 1.0);
  cyl(0.03, 0.03, 1.75, 10, chromeMat, -X + 0.45, 0.88, 3.10);
  cyl(0.22, 0.22, 0.03, 14, steelMat, -X + 0.45, 0.02, 3.10);
  for (let k = 0; k < 3; k++) bAdd(chromeMat, 0.05, 0.05, 0.16, -X + 0.45, 1.70 - k * 0.18, 3.04);
  box(0.28, 0.80, 0.10, new THREE.MeshStandardMaterial({ color: 0x44525c, roughness: 0.85 }), -X + 0.50, 1.28, 3.14, false);

  /* ---- دمج الأثاث الثابت ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  bFlush();
  mergeAll();

  /* ---- إضاءة ---- */
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xfdfcf7, emissive: 0xfbf6ea, emissiveIntensity: 0.7, roughness: 0.5 });
  for (const px of [-3.2, 3.2]) for (const pz of [-2.4, 1.6]) box(1.20, 0.04, 0.50, panelMat, px, H - 0.05, pz, false);
  for (const px of [-1.30, 1.30]){
    box(1.60, 0.05, 0.14, new THREE.MeshStandardMaterial({ color: 0xf8f6f0, emissive: 0xf2ecdd, emissiveIntensity: 0.9, roughness: 0.4 }), px, H - 0.16, TB.z, false);
    for (const hx of [-0.7, 0.7]) cyl(0.008, 0.008, 0.14, 6, steelMat, px + hx, H - 0.09, TB.z);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.9); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xffeccd, 0.70, 10, 0, 2.50, TB.z);
  P(0xfff0d8, 0.50, 10, -3.6, 2.45, 1.8);
  P(0xfff0d8, 0.50, 10, 3.6, 2.45, 1.8);
  P(0xf2f8ff, 0.48, 9, 0, 2.45, -2.6);
  const amb = new THREE.AmbientLight(0xe8e4dc, 0.64); scene.add(amb); lights.push(amb);

  return {
    def: { id: roomDef.id, room: 'boardroom', cleanScene: true, fog: { color: 0xa9aeb4, density: 0 }, spawn: { x: 0.0, z: 3.0, yaw: 0, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'boardroom', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #24 الجراج ============ */
async function buildGarage({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xb9c2c8);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 16, D = 12, H = 3.4, T = 0.20;
  const X = W / 2, Z = D / 2;                 // 8 , 6
  const rnd = (() => { let s = 5501; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const _batch = new Map();
  const bAdd = (mat, w, h, d, x, y, z) => {
    if (!_batch.has(mat)) _batch.set(mat, []);
    _batch.get(mat).push([w, h, d, x, y, z]);
  };
  const bFlush = () => {
    for (const [mat, items] of _batch){
      const geos = items.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index.array;
        for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
        vo += g.attributes.position.count; io += gi.length;
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
    _batch.clear();
  };

  /* ---- تكستشرات و مواد ---- */
  const gridTex = (base, line, n, rep) => {
    const PX = 128, S = n * PX;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(0, 0, S, S);
    g.strokeStyle = line; g.lineWidth = 3;
    for (let i = 0; i <= n; i++){
      g.beginPath(); g.moveTo(i * PX, 0); g.lineTo(i * PX, S); g.stroke();
      g.beginPath(); g.moveTo(0, i * PX); g.lineTo(S, i * PX); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const concTex = gridTex([150, 148, 142], 'rgba(116,114,108,0.45)', 2, [W / 4.0, D / 4.0]);
  const ceilTex = gridTex([176, 177, 173], 'rgba(150,151,147,0.5)', 2, [W / 2.4, D / 2.4]);

  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xdedbd4, roughness: 0.95 });
  const dadoMat  = new THREE.MeshStandardMaterial({ color: 0x8e9598, roughness: 0.9 });
  const ceilMat  = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.96 });
  const floorMat = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.97 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f8f6, roughness: 0.45 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe8eef1, metalness: 0.6, roughness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb9c0c4, metalness: 0.35, roughness: 0.5 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2b3134, roughness: 0.6 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1c2022, roughness: 0.75 });
  const yellowMat= new THREE.MeshStandardMaterial({ color: 0xd9b23c, roughness: 0.7 });
  const redMat   = new THREE.MeshStandardMaterial({ color: 0xa8352f, roughness: 0.6 });
  const blueMat  = new THREE.MeshStandardMaterial({ color: 0x39566e, roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfd4dc, transparent: true, opacity: 0.30, roughness: 0.12, metalness: 0.1 });
  const rubberMat= new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.95 });
  const greenL   = new THREE.MeshStandardMaterial({ color: 0x4fd08a, emissive: 0x2f9e63, emissiveIntensity: 0.9 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  };
  const fitText = (g, txt, px, y, col, maxW, cx) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(10, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y);
  };
  const plate = (ar, en, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef0ef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#5c6b70'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 58, 62, '#1d2a31', cw - 40, cw / 2);
    if (en) fitText(g, en, 36, 118, '#4d5c63', cw - 40, cw / 2);
  });
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.31), plate(ar, en, accent));
    p.position.set(x, y, z); p.rotation.y = ry === undefined ? Math.PI : ry; group.add(p);
  };

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط + شبّاك حديد مرفوع + باب مشي ---- */
  const wallSeg = (x0, x1, z, mat) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, mat || wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallSegZ = (z0, z1, x, mat) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, mat || wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSeg(-X, X, -Z, wallMat);
  wallSegZ(-Z, Z, -X, wallMat);
  wallSegZ(-Z, Z, X, wallMat);
  /* الحيطة الجنوبية: شبّاك الجراج (مقفول) + باب مشي */
  const SH_X = -2.6, SH_W = 4.80, SH_H = 3.00;
  const PD_X = 4.60, PD_W = 1.10, PD_H = 2.20;
  wallSeg(-X, SH_X - SH_W/2, Z, wallMat);
  wallSeg(SH_X + SH_W/2, PD_X - PD_W/2, Z, wallMat);
  wallSeg(PD_X + PD_W/2, X, Z, wallMat);
  box(SH_W, H - SH_H, T, wallMat, SH_X, SH_H + (H - SH_H)/2, Z, false);
  box(PD_W, H - PD_H, T, wallMat, PD_X, PD_H + (H - PD_H)/2, Z, false);
  /* شبّاك حديد مضلّع (مقفول) */
  box(SH_W + 0.16, 0.16, 0.26, steelMat, SH_X, SH_H - 0.08, Z - 0.04, false);
  /* الشبّاك: تكستشر أضلاع (أخف و أنضف من ٢٢ مكعب) */
  const ribTex = plateMat(512, 512, (g, cw, ch) => {
    const n = 24, hh = ch / n;
    for (let k = 0; k < n; k++){
      const y = k * hh;
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      gr.addColorStop(0.00, '#8f9aa1');
      gr.addColorStop(0.18, '#c8d1d6');
      gr.addColorStop(0.55, '#aab4ba');
      gr.addColorStop(0.85, '#7d878d');
      gr.addColorStop(1.00, '#6b757b');
      g.fillStyle = gr; g.fillRect(0, y, cw, hh);
    }
    g.strokeStyle = 'rgba(70,78,84,0.55)'; g.lineWidth = 2;
    for (const sx of [cw * 0.34, cw * 0.68]){ g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, ch); g.stroke(); }
  });
  const shMesh = new THREE.Mesh(new THREE.PlaneGeometry(SH_W, SH_H), ribTex);
  shMesh.position.set(SH_X, SH_H / 2, Z - 0.075); shMesh.rotation.y = Math.PI; group.add(shMesh);
  box(SH_W, SH_H, 0.04, new THREE.MeshStandardMaterial({ color: 0x8d979d, roughness: 0.7 }), SH_X, SH_H / 2, Z - 0.035, false);
  for (const sx of [-1, 1]) box(0.10, SH_H, 0.12, steelMat, SH_X + sx * (SH_W/2 - 0.05), SH_H/2, Z - 0.06, false);
  box(SH_W, 0.06, 0.10, darkMat, SH_X, 0.03, Z - 0.06, false);
  colliders.push({ x1: SH_X - SH_W/2, z1: Z - 0.14, x2: SH_X + SH_W/2, z2: Z + 0.14 });
  /* باب المشي */
  box(PD_W - 0.06, PD_H, 0.05, glassMat, PD_X, PD_H/2, Z, false);
  for (const sx of [-1, 1]) box(0.06, PD_H, 0.12, steelMat, PD_X + sx * (PD_W/2 - 0.02), PD_H/2, Z, false);
  box(PD_W + 0.10, 0.08, 0.12, steelMat, PD_X, PD_H - 0.04, Z, false);
  box(PD_W + 0.10, 0.10, 0.12, steelMat, PD_X, 0.05, Z, false);
  box(0.05, 0.36, 0.05, chromeMat, PD_X - PD_W/2 + 0.16, 1.05, Z - 0.07, false);
  colliders.push({ x1: PD_X - PD_W/2, z1: Z - 0.12, x2: PD_X + PD_W/2, z2: Z + 0.12 });
  /* شريط دهان غامق تحت على الحياط */
  const dado = (x0, x1, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0), 1.15), dadoMat);
    m.position.set((x0 + x1) / 2, 0.575, z); if (ry) m.rotation.y = ry; group.add(m);
  };
  const DZ = T / 2 + 0.011;
  dado(-X, X, -Z + DZ, 0);
  dado(-X, SH_X - SH_W/2, Z - DZ, Math.PI);
  dado(SH_X + SH_W/2, PD_X - PD_W/2, Z - DZ, Math.PI);
  dado(PD_X + PD_W/2, X, Z - DZ, Math.PI);
  const dadoX = (z0, z1, x, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(z1 - z0), 1.15), dadoMat);
    m.position.set(x, 0.575, (z0 + z1) / 2); m.rotation.y = ry; group.add(m);
  };
  dadoX(-Z, Z, -X + DZ, Math.PI / 2);
  dadoX(-Z, Z, X - DZ, -Math.PI / 2);
  box(W, 0.05, 0.03, darkMat, 0, 1.16, -Z + T / 2 + 0.02, false);
  box(SH_X - SH_W/2 + X, 0.05, 0.03, darkMat, (-X + SH_X - SH_W/2) / 2, 1.16, Z - T / 2 - 0.02, false);
  box(PD_X - PD_W/2 - (SH_X + SH_W/2), 0.05, 0.03, darkMat, (SH_X + SH_W/2 + PD_X - PD_W/2) / 2, 1.16, Z - T / 2 - 0.02, false);
  box(X - (PD_X + PD_W/2), 0.05, 0.03, darkMat, (PD_X + PD_W/2 + X) / 2, 1.16, Z - T / 2 - 0.02, false);

  /* ---- أعمدة خرسانة بشرايط تحذير ---- */
  const pillar = (x, z) => {
    box(0.46, H, 0.46, new THREE.MeshStandardMaterial({ color: 0xd2cfc7, roughness: 0.95 }), x, H/2, z, true);
    for (let k = 0; k < 4; k++) bAdd(k % 2 ? blackMat : yellowMat, 0.48, 0.14, 0.48, x, 0.09 + k * 0.14, z);
    bAdd(steelMat, 0.56, 0.05, 0.56, x, 0.02, z);
  };
  pillar(4.40, -2.20); pillar(4.40, 2.80);

  /* ---- خطوط الأرصفة + مصدات عجل + لوحات أرقام ---- */
  const bayLine = (x, z, len) => box(0.07, 0.012, len, whiteMat, x, 0.008, z, false);
  const bays = [
    { cx: -5.60, n: '١', car: 'sedan' },
    { cx: -2.60, n: '٢', car: 'ambulance' },
    { cx:  0.40, n: '٣', car: null },
  ];
  for (const b of bays){
    bayLine(b.cx - 1.32, -3.1, 5.6);
    bayLine(b.cx + 1.32, -3.1, 5.6);
    box(1.25, 0.13, 0.20, yellowMat, b.cx, 0.065, -5.35, false);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), plateMat(160, 160, (g, cw, ch) => {
      g.fillStyle = '#eef0ef'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#5c6b70'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
      g.fillStyle = '#26343a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 92px "Tahoma","Segoe UI","DejaVu Sans",sans-serif';
      g.fillText(b.n, cw / 2, ch / 2 + 4);
    }));
    p.position.set(b.cx, 2.72, -Z + 0.03); group.add(p);
  }
  bayLine(-1.32 - 0.02, -3.1, 5.6);
  /* خط الممر العرضي */
  box(W - 0.6, 0.012, 0.08, whiteMat, 0, 0.008, -0.30, false);

  /* ---- عربيات ---- */
  const wheels = (x, z, w2, l2, r) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      cyl(r, r, 0.26, 12, rubberMat, x + sx * w2, r, z + sz * l2, 'x');
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      cyl(r * 0.52, r * 0.52, 0.28, 10, steelMat, x + sx * w2, r, z + sz * l2, 'x');
  };
  /* سيدان خدمة */
  const sedan = (x, z) => {
    const bodyM = new THREE.MeshStandardMaterial({ color: 0x8b949a, roughness: 0.40, metalness: 0.25 });
    const cabM  = new THREE.MeshStandardMaterial({ color: 0xaeb7bb, roughness: 0.35, metalness: 0.25 });
    const winM  = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.20, metalness: 0.35 });
    box(1.82, 0.62, 4.20, bodyM, x, 0.80, z, false);
    box(1.76, 0.52, 2.40, cabM, x, 1.36, z - 0.10, false);
    box(1.72, 0.06, 2.36, bodyM, x, 1.62, z - 0.10, false);
    for (const sx of [-1, 1]){
      box(0.03, 0.24, 0.92, winM, x + sx * 0.885, 1.42, z - 0.72, false);
      box(0.03, 0.24, 0.86, winM, x + sx * 0.885, 1.42, z + 0.42, false);
      box(0.05, 0.50, 0.10, cabM, x + sx * 0.885, 1.38, z - 0.16, false);
    }
    box(1.66, 0.24, 0.03, winM, x, 1.42, z - 1.30, false);
    box(1.66, 0.24, 0.03, winM, x, 1.42, z + 1.10, false);
    box(1.84, 0.16, 0.20, darkMat, x, 0.60, z - 2.12, false);
    box(1.84, 0.16, 0.20, darkMat, x, 0.60, z + 2.12, false);
    box(0.90, 0.16, 0.06, darkMat, x, 0.92, z - 2.13, false);
    for (const sx of [-1, 1]) box(0.26, 0.12, 0.08, new THREE.MeshStandardMaterial({ color: 0xd8d2c0, emissive: 0x3a382e, emissiveIntensity: 0.5 }), x + sx * 0.64, 0.90, z - 2.14, false);
    for (const sx of [-1, 1]) box(0.34, 0.16, 0.06, new THREE.MeshStandardMaterial({ color: 0x8e2f28, emissive: 0x5c1d18, emissiveIntensity: 0.5 }), x + sx * 0.68, 0.98, z + 2.14, false);
    box(0.44, 0.14, 0.04, whiteMat, x, 0.78, z + 2.15, false);
    box(0.14, 0.08, 0.06, steelMat, x - 0.55, 0.50, z + 2.16, false);
    wheels(x, z, 0.90, 1.42, 0.33);
    colliders.push({ x1: x - 0.94, z1: z - 2.15, x2: x + 0.94, z2: z + 2.15 });
  };
  /* عربية إسعاف */
  const ambulance = (x, z) => {
    box(2.02, 1.72, 5.20, whiteMat, x, 1.28, z, false);
    box(2.06, 0.18, 5.22, redMat, x, 1.02, z, false);
    box(1.96, 0.74, 1.34, whiteMat, x, 0.90, z - 2.10, false);
    box(1.84, 0.56, 0.08, new THREE.MeshStandardMaterial({ color: 0x2d3d46, roughness: 0.25, metalness: 0.3 }), x, 1.42, z - 2.72, false);
    for (const sx of [-1, 1]) box(0.06, 0.50, 1.05, new THREE.MeshStandardMaterial({ color: 0x2d3d46, roughness: 0.25, metalness: 0.3 }), x + sx * 0.99, 1.42, z - 1.92, false);
    box(2.04, 0.20, 0.12, darkMat, x, 0.62, z - 2.78, false);
    box(2.04, 0.20, 0.12, darkMat, x, 0.62, z + 2.62, false);
    /* بابين خلفيين */
    for (const sx of [-1, 1]){
      box(0.90, 1.50, 0.05, new THREE.MeshStandardMaterial({ color: 0xeef0ee, roughness: 0.5 }), x + sx * 0.48, 1.30, z + 2.62, false);
      box(0.05, 0.24, 0.05, chromeMat, x + sx * 0.10, 1.26, z + 2.66, false);
    }
    box(0.90, 0.16, 0.06, redMat, x, 0.55, z + 2.63, false);
    /* صفارة سقف */
    box(1.34, 0.16, 0.34, new THREE.MeshStandardMaterial({ color: 0x2e6fb0, emissive: 0x2a5f9c, emissiveIntensity: 0.8 }), x, 2.22, z - 1.10, false);
    for (const sx of [-1, 1]) box(0.12, 0.10, 0.30, new THREE.MeshStandardMaterial({ color: 0xc0392b, emissive: 0x8e2a1f, emissiveIntensity: 0.8 }), x + sx * 0.66, 2.22, z - 1.10, false);
    /* شبكة تهوية على السقف */
    box(1.10, 0.10, 1.10, steelMat, x, 2.18, z + 0.55, false);
    wheels(x, z, 1.00, 1.72, 0.40);
    colliders.push({ x1: x - 1.04, z1: z - 2.70, x2: x + 1.04, z2: z + 2.70 });
  };
  sedan(-5.60, -2.90);
  ambulance(-2.60, -2.85);

  /* ---- ركن الورشة (شرق) ---- */
  const WB_X = X - 0.62;
  const wbTop = new THREE.MeshStandardMaterial({ color: 0x9aa09c, roughness: 0.55 });
  box(0.64, 0.09, 3.00, wbTop, WB_X, 0.90, -1.20, false);
  box(0.60, 0.14, 3.00, darkMat, WB_X, 0.80, -1.20, false);
  for (const lz of [-2.66, -1.20, 0.26]){
    box(0.56, 0.80, 0.09, darkMat, WB_X, 0.40, lz, false);
    box(0.60, 0.04, 0.30, steelMat, WB_X, 0.02, lz, false);
  }
  box(0.58, 0.05, 2.80, new THREE.MeshStandardMaterial({ color: 0x6f7679, roughness: 0.8 }), WB_X, 0.26, -1.20, false);
  /* شنطة عُدد على الطرابيزة */
  box(0.36, 0.16, 0.50, darkMat, WB_X - 0.04, 1.02, -1.90, false);
  box(0.05, 0.05, 0.22, steelMat, WB_X - 0.22, 1.06, -1.90, false);
  cyl(0.07, 0.07, 0.22, 10, steelMat, WB_X - 0.02, 1.06, -0.60, 'z');
  colliders.push({ x1: WB_X - 0.34, z1: -2.74, x2: WB_X + 0.34, z2: 0.34 });
  /* لوح أدوات */
  box(0.05, 1.10, 2.60, new THREE.MeshStandardMaterial({ color: 0xc9cdcb, roughness: 0.7 }), X - 0.13, 1.72, -1.20, false);
  for (let k = 0; k < 7; k++) bAdd(darkMat, 0.04, 0.26 + (k % 3) * 0.10, 0.06, X - 0.16, 1.90, -2.32 + k * 0.33);
  for (let k = 0; k < 3; k++) cyl(0.045, 0.045, 0.20, 8, steelMat, X - 0.17, 1.32, -2.30 + k * 0.40, 'x');
  /* صندوق عُدد */
  box(0.52, 0.92, 0.92, redMat, X - 0.52, 0.46, 1.05, true);
  for (let k = 0; k < 4; k++) bAdd(chromeMat, 0.02, 0.02, 0.80, X - 0.78, 0.22 + k * 0.22, 1.05);
  /* براميل زيت */
  const drum = (x, z, mat) => {
    cyl(0.29, 0.29, 0.88, 14, mat, x, 0.44, z);
    cyl(0.30, 0.30, 0.05, 14, steelMat, x, 0.90, z);
    cyl(0.31, 0.31, 0.04, 14, steelMat, x, 0.30, z);
    colliders.push({ x1: x - 0.32, z1: z - 0.32, x2: x + 0.32, z2: z + 0.32 });
  };
  drum(X - 0.60, 2.30, blueMat); drum(X - 1.40, 2.55, redMat); drum(X - 0.65, 3.25, blueMat);
  /* كاوتش متراكم */
  for (let k = 0; k < 4; k++) cyl(0.34, 0.34, 0.21, 12, rubberMat, X - 1.55, 0.11 + k * 0.22, 3.55);
  /* خرطوم هواء على الحيطة */
  cyl(0.24, 0.24, 0.14, 14, redMat, X - 0.22, 1.55, 0.60, 'x');
  for (let k = 0; k < 3; k++) cyl(0.20 - k * 0.02, 0.20 - k * 0.02, 0.03, 14, darkMat, X - 0.24 - k * 0.04, 1.55, 0.60, 'x');
  /* طفاية + جرادل رمل */
  box(0.40, 0.70, 0.20, redMat, -X + 0.16, 1.55, 1.20, false);
  box(0.34, 0.60, 0.03, glassMat, -X + 0.28, 1.55, 1.20, false);
  cyl(0.20, 0.24, 0.40, 12, yellowMat, -X + 0.45, 0.20, 2.30);
  /* بكرة خرطوم حريق */
  cyl(0.32, 0.32, 0.30, 14, redMat, -X + 0.24, 1.45, 3.60, 'x');

  /* ---- مجرى تصريف + بقع زيت ---- */
  for (let k = 0; k < 46; k++) bAdd(darkMat, 0.16, 0.03, 0.26, -7.4 + k * 0.21, 0.012, -0.30);
  box(9.80, 0.05, 0.32, steelMat, -2.60, 0.006, -0.30, false);
  const stain = (x, z, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 14), new THREE.MeshStandardMaterial({ color: 0x3c4042, roughness: 1, transparent: true, opacity: 0.32 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.014, z); group.add(m);
  };
  stain(-2.10, -2.10, 0.85); stain(-5.90, -1.20, 0.55); stain(1.10, 1.40, 0.70); stain(-1.30, 3.60, 0.45);

  /* ---- سقف: كمرات + مواسير + لمبات ---- */
  for (const bz of [-3.4, 0.0, 3.4]) box(W, 0.34, 0.34, new THREE.MeshStandardMaterial({ color: 0xa9aaa6, roughness: 0.9 }), 0, H - 0.17, bz, false);
  for (const pz of [-4.6, -4.25, 4.30]) cyl(0.075, 0.075, W - 0.4, 10, steelMat, 0, H - 0.42, pz, 'x');
  cyl(0.11, 0.11, W - 0.4, 10, new THREE.MeshStandardMaterial({ color: 0x9aa1a4, roughness: 0.7 }), 0, H - 0.62, 5.20, 'x');
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xfdfefb, emissive: 0xf3f7ff, emissiveIntensity: 0.95, roughness: 0.4 });
  for (const fx of [-6.0, -2.4, 1.2, 5.4]) for (const fz of [-2.6, 1.6]){
    box(1.30, 0.07, 0.14, steelMat, fx, H - 0.30, fz, false);
    box(1.24, 0.04, 0.10, tubeMat, fx, H - 0.36, fz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.9); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xeef4ff, 0.55, 11, -4.0, 2.85, -1.0);
  P(0xeef4ff, 0.50, 11, 3.2, 2.85, 0.6);
  P(0xf6f2e6, 0.40, 10, -4.0, 2.85, 4.0);
  P(0xf6f2e6, 0.40, 10, 4.4, 2.85, 3.6);
  const amb = new THREE.AmbientLight(0xdfe4e8, 0.68); scene.add(amb); lights.push(amb);

  /* ---- لوحات ---- */
  sign('جراج', 'GARAGE', -6.30, 2.55, Z - 0.13, 1.42, '#5c6b70', Math.PI);
  sign('مخرج', 'EXIT', PD_X, 2.52, Z - 0.12, 0.80, '#3f7a55', Math.PI);
  sign('ورشة الصيانة', 'WORKSHOP', X - 0.14, 2.72, -1.20, 1.60, '#5c6b70', -Math.PI / 2);
  sign('ممنوع الوقوف', 'NO PARKING', -X + 0.14, 2.30, -2.00, 1.20, '#8a4a44', Math.PI / 2);
  const ext = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), plateMat(160, 160, (g, cw, ch) => {
    g.fillStyle = '#1f7a4d'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#eaf4ee'; g.fillRect(cw * 0.40, ch * 0.18, cw * 0.20, ch * 0.40);
    g.beginPath(); g.moveTo(cw * 0.30, ch * 0.58); g.lineTo(cw * 0.70, ch * 0.58); g.lineTo(cw * 0.50, ch * 0.84); g.closePath(); g.fill();
  }));
  ext.position.set(PD_X - 1.20, 2.45, Z - 0.12); ext.rotation.y = Math.PI; group.add(ext);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  bFlush();
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'garage', cleanScene: true, fog: { color: 0xb9c2c8, density: 0 }, spawn: { x: 1.2, z: 4.6, yaw: 0.485, pitch: -0.02 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'garage', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #25 غرفة كاميرات الأمن ============ */
async function buildCameraRoom({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0x161b1f);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 5.0, D = 4.0, H = 3.0, T = 0.16;
  const X = W / 2, Z = D / 2;                  // 2.5 , 2.0
  let seed = 7717;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد ---- */
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x555d63, roughness: 0.92 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0x4c5357, roughness: 0.98 });
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xc6cfd4, roughness: 0.95 });
  const dadoMat  = new THREE.MeshStandardMaterial({ color: 0x4d585f, roughness: 0.9 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x22282b, roughness: 0.6 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.75 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a7, metalness: 0.4, roughness: 0.45 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.6, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fc0cc, transparent: true, opacity: 0.28, roughness: 0.1 });
  const screenMat= new THREE.MeshStandardMaterial({ color: 0x101418, roughness: 0.35, metalness: 0.1 });
  const deskMat  = new THREE.MeshStandardMaterial({ color: 0x454d51, roughness: 0.6 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x2c3235, roughness: 0.85 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f2, roughness: 0.9 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  };
  const fitText = (g, txt, px, y, col, maxW, x, align) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const plate = (ar, en, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef0ef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#5c6b70'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 58, 62, '#1d2a31', cw - 40, cw / 2);
    if (en) fitText(g, en, 36, 118, '#4d5c63', cw - 40, cw / 2);
  });
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.31), plate(ar, en, accent));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);
  for (const gz of [-1.0, 0.0, 1.0]) box(W, 0.02, 0.03, new THREE.MeshStandardMaterial({ color: 0x353b3f, roughness: 0.95 }), 0, H - 0.01, gz, false);

  /* ---- حياط ---- */
  const wallZ = (x0, x1, z) => {
    box(x1 - x0, H, T, wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    box(T, H, z1 - z0, wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  const DOOR_X = 1.15, DOOR_W = 1.00, DOOR_H = 2.10;
  wallZ(-X, X, -Z);
  wallX(-Z, Z, -X);
  wallX(-Z, Z, X);
  wallZ(-X, DOOR_X - DOOR_W / 2, Z);
  wallZ(DOOR_X + DOOR_W / 2, X, Z);
  box(DOOR_W, H - DOOR_H, T, wallMat, DOOR_X, DOOR_H + (H - DOOR_H) / 2, Z, false);

  /* شريط دهان على وش الحيطة الداخلي */
  const DZ = T / 2 + 0.008;
  plane(W - 0.02, 1.05, dadoMat, 0, 0.525, -Z + DZ, 0);
  plane(W - 0.02, 1.05, dadoMat, 0, 0.525, Z - DZ, Math.PI);
  plane(D - 0.02, 1.05, dadoMat, -X + DZ, 0.525, 0, Math.PI / 2);
  plane(D - 0.02, 1.05, dadoMat, X - DZ, 0.525, 0, -Math.PI / 2);
  box(W - 0.02, 0.04, 0.02, new THREE.MeshStandardMaterial({ color: 0x2e3539, roughness: 0.8 }), 0, 1.06, -Z + DZ, false);

  /* ---- باب ---- */
  box(DOOR_W + 0.14, 0.07, 0.10, darkMat, DOOR_X, DOOR_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, DOOR_H, 0.10, darkMat, DOOR_X + sx * (DOOR_W / 2 + 0.035), DOOR_H / 2, Z - 0.05, false);
  box(DOOR_W, DOOR_H, 0.05, new THREE.MeshStandardMaterial({ color: 0x5a4a3e, roughness: 0.7 }), DOOR_X, DOOR_H / 2, Z - 0.045, false);
  box(0.46, 0.56, 0.02, darkMat, DOOR_X, 1.58, Z - 0.082, false);
  box(0.42, 0.52, 0.03, glassMat, DOOR_X, 1.58, Z - 0.094, false);
  box(0.10, 0.03, 0.05, chromeMat, DOOR_X - DOOR_W / 2 + 0.10, 1.02, Z - 0.09, false);
  box(0.05, 0.20, 0.04, chromeMat, DOOR_X - DOOR_W / 2 + 0.10, 0.92, Z - 0.075, false);
  sign('غرفة الكاميرات', 'CCTV ROOM', DOOR_X, 2.42, Z - 0.10, 1.15, '#3f6b7a', Math.PI);
  colliders.push({ x1: DOOR_X - DOOR_W / 2, z1: Z - 0.12, x2: DOOR_X + DOOR_W / 2, z2: Z + 0.12 });

  /* ---- حيطة الفيديو: ٩ شاشات ٣×٣ ---- */
  const SW = 0.62, SH = 0.42, GAP = 0.06;
  const VW = 3 * SW + 2 * GAP, VH = 3 * SH + 2 * GAP;   // 1.98 × 1.38
  const VY = 1.98;
  const names = ['كاميرا ١', 'كاميرا ٢', 'كاميرا ٣', 'كاميرا ٤', 'كاميرا ٥', 'كاميرا ٦', 'كاميرا ٧', 'كاميرا ٨', 'كاميرا ٩'];
  const tags  = ['CAM 01', 'CAM 02', 'CAM 03', 'CAM 04', 'CAM 05', 'CAM 06', 'CAM 07', 'CAM 08', 'CAM 09'];
  const feedMat = plateMat(1536, 1056, (g, cw, ch) => {
    g.fillStyle = '#0a0e11'; g.fillRect(0, 0, cw, ch);
    const CW = 512, CH = 352;
    for (let i = 0; i < 9; i++){
      const cx0 = (i % 3) * CW, cy0 = Math.floor(i / 3) * CH;
      const b = 40 + ((i * 11) % 18);
      g.fillStyle = 'rgb(' + b + ',' + (b + 5) + ',' + (b + 9) + ')';
      g.fillRect(cx0 + 6, cy0 + 6, CW - 12, CH - 12);
      const hz = cy0 + 150 + ((i * 29) % 46);
      g.fillStyle = 'rgba(186,198,208,0.16)';
      g.fillRect(cx0 + 6, cy0 + 6, CW - 12, hz - cy0 - 6);
      g.fillStyle = 'rgba(206,218,226,0.15)';
      g.fillRect(cx0 + 6, hz, CW - 12, CH - 12 - (hz - cy0));
      g.strokeStyle = 'rgba(206,218,226,0.16)'; g.lineWidth = 2;
      for (let k = 0; k < 5; k++){
        g.beginPath(); g.moveTo(cx0 + 6, hz + 14 + k * 26); g.lineTo(cx0 + CW - 6, hz + 14 + k * 26); g.stroke();
      }
      g.fillStyle = 'rgba(214,226,234,0.14)';
      g.fillRect(cx0 + 90 + ((i * 47) % 190), hz - 92, 74, 92);
      g.fillRect(cx0 + 300 + ((i * 31) % 90), hz - 60, 40, 60);
      for (let k = 0; k < 220; k++){
        const a = 0.02 + rnd() * 0.07;
        g.fillStyle = 'rgba(220,230,236,' + a.toFixed(3) + ')';
        g.fillRect(cx0 + 6 + rnd() * (CW - 12), cy0 + 6 + rnd() * (CH - 12), 2, 2);
      }
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let yy = cy0 + 6; yy < cy0 + CH - 6; yy += 4) g.fillRect(cx0 + 6, yy, CW - 12, 1);
      g.fillStyle = 'rgba(4,8,10,0.62)';
      g.fillRect(cx0 + 6, cy0 + CH - 52, CW - 12, 46);
      fitText(g, names[i], 21, cy0 + CH - 30, '#e8f0f4', 250, cx0 + 18, 'left');
      fitText(g, tags[i], 15, cy0 + CH - 12, '#8fa2ad', 150, cx0 + 18, 'left');
      fitText(g, '14:' + String(10 + i).padStart(2, '0') + ':' + String(20 + i * 7).padStart(2, '0'), 17, cy0 + CH - 30, '#cfe0e8', 150, cx0 + CW - 18, 'right');
      g.beginPath(); g.arc(cx0 + CW - 34, cy0 + 30, 7, 0, Math.PI * 2);
      g.fillStyle = '#c0392b'; g.fill();
      fitText(g, 'REC', 14, cy0 + 30, '#e6eef2', 60, cx0 + CW - 66, 'right');
      g.strokeStyle = 'rgba(140,158,168,0.35)'; g.lineWidth = 3;
      g.strokeRect(cx0 + 6, cy0 + 6, CW - 12, CH - 12);
    }
  });
  const feed = new THREE.Mesh(new THREE.PlaneGeometry(VW, VH), feedMat);
  feed.position.set(0, VY, -Z + T / 2 + 0.052); group.add(feed);
  box(VW + 0.12, VH + 0.12, 0.07, darkMat, 0, VY, -Z + T / 2 + 0.005, false);
  for (const mx of [-1, 1]) box(GAP * 0.7, VH, 0.045, blackMat, mx * (SW + GAP) / 2, VY, -Z + T / 2 + 0.065, false);
  for (const my of [-1, 1]) box(VW, GAP * 0.7, 0.045, blackMat, 0, VY + my * (SH + GAP) / 2, -Z + T / 2 + 0.065, false);
  /* ليد علوي للحيطة */
  box(VW, 0.05, 0.05, new THREE.MeshStandardMaterial({ color: 0x8fb6cc, emissive: 0x5b8aa8, emissiveIntensity: 0.7 }), 0, VY + VH / 2 + 0.16, -Z + T / 2 + 0.04, false);

  /* ---- ديسك المراقبة ---- */
  const DZ0 = -0.45;
  box(2.40, 0.05, 0.75, deskMat, 0, 0.74, DZ0, false);
  box(2.40, 0.02, 0.75, new THREE.MeshStandardMaterial({ color: 0x3c4548, roughness: 0.5 }), 0, 0.765, DZ0, false);
  box(2.30, 0.62, 0.04, darkMat, 0, 0.42, DZ0 - 0.36, false);
  for (const sx of [-1, 1]) box(0.42, 0.70, 0.66, darkMat, sx * 1.00, 0.36, DZ0, false);
  colliders.push({ x1: -1.22, z1: DZ0 - 0.40, x2: 1.22, z2: DZ0 + 0.40 });

  /* محطتين: شاشة + كيبورد + ماوس */
  const station = (sx) => {
    const mx = sx * 0.66;
    box(0.26, 0.02, 0.18, darkMat, mx, 0.785, DZ0 - 0.10, false);
    box(0.06, 0.22, 0.05, darkMat, mx, 0.89, DZ0 - 0.14, false);
    box(0.54, 0.33, 0.03, screenMat, mx, 1.13, DZ0 - 0.16, false);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.29), plateMat(320, 186, (g, cw, ch) => {
      g.fillStyle = '#0d1a22'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(96,160,196,0.22)'; g.fillRect(0, 0, cw, 22);
      g.fillStyle = 'rgba(120,180,214,0.10)';
      for (let k = 0; k < 7; k++) g.fillRect(10, 34 + k * 20, cw - 20 - (k % 3) * 40, 11);
      g.strokeStyle = 'rgba(140,200,232,0.35)'; g.lineWidth = 1;
      g.strokeRect(6, 6, cw - 12, ch - 12);
    }));
    sc.position.set(mx, 1.13, DZ0 - 0.144); group.add(sc);
    box(0.40, 0.02, 0.14, blackMat, mx, 0.775, DZ0 + 0.16, false);
    for (let k = 0; k < 12; k++) box(0.026, 0.006, 0.026, darkMat, mx - 0.165 + (k % 6) * 0.066, 0.788, DZ0 + 0.13 + Math.floor(k / 6) * 0.05, false);
    box(0.07, 0.03, 0.11, blackMat, mx + 0.30, 0.782, DZ0 + 0.16, false);
    box(0.03, 0.05, 0.08, paperMat, mx - 0.30, 0.778, DZ0 + 0.12, false);
  };
  station(-1); station(1);

  /* تليفون + هيدسِت */
  box(0.22, 0.05, 0.16, blackMat, 1.02, 0.778, DZ0 - 0.02, false);
  box(0.20, 0.04, 0.05, darkMat, 1.02, 0.818, DZ0 - 0.07, false);
  box(0.06, 0.02, 0.14, chromeMat, 1.02, 0.80, DZ0 - 0.02, false);
  cyl(0.055, 0.055, 0.02, 12, darkMat, -1.02, 0.775, DZ0 + 0.02, 'y');
  cyl(0.06, 0.06, 0.05, 14, blackMat, -1.02, 0.80, DZ0 + 0.02, 'y');
  box(0.02, 0.10, 0.10, blackMat, -1.07, 0.86, DZ0 + 0.02, false);

  /* كرسيين */
  const chair = (cx, cz) => {
    for (let k = 0; k < 5; k++){
      const a = (k / 5) * Math.PI * 2;
      const leg = box(0.30, 0.045, 0.06, blackMat, cx + Math.cos(a) * 0.15, 0.07, cz + Math.sin(a) * 0.15, false);
      leg.rotation.y = -a;
    }
    cyl(0.05, 0.06, 0.34, 10, steelMat, cx, 0.26, cz, 'y');
    box(0.50, 0.09, 0.48, chairMat, cx, 0.47, cz, false);
    box(0.48, 0.52, 0.08, chairMat, cx, 0.76, cz + 0.24, false);
    box(0.46, 0.10, 0.06, new THREE.MeshStandardMaterial({ color: 0x2b3235, roughness: 0.8 }), cx, 1.02, cz + 0.22, false);
    for (const sx of [-1, 1]) box(0.06, 0.22, 0.05, darkMat, cx + sx * 0.25, 0.62, cz + 0.02, false);
  };
  chair(-0.66, 0.46); chair(0.66, 0.46);

  /* ---- دولاب ملفات ---- */
  box(0.46, 1.35, 0.62, new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.65 }), X - T / 2 - 0.24, 0.675, -1.15, true);
  for (let k = 0; k < 3; k++){
    box(0.03, 0.34, 0.56, darkMat, X - T / 2 - 0.48, 0.32 + k * 0.40, -1.15, false);
    box(0.04, 0.03, 0.14, chromeMat, X - T / 2 - 0.50, 0.42 + k * 0.40, -1.15, false);
  }
  box(0.40, 0.02, 0.56, darkMat, X - T / 2 - 0.24, 1.36, -1.15, false);

  /* ---- ساعة على الحيطة الشرقية ---- */
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), plateMat(200, 200, (g, cw, ch) => {
    g.fillStyle = '#f4f6f5'; g.beginPath(); g.arc(cw / 2, ch / 2, cw / 2 - 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2b3235'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#2b3235';
    for (let k = 0; k < 12; k++){
      const a = (k / 12) * Math.PI * 2;
      g.fillRect(cw / 2 + Math.cos(a) * 74 - 2, ch / 2 + Math.sin(a) * 74 - 2, 4, 4);
    }
    g.strokeStyle = '#2b3235'; g.lineWidth = 7; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 + 40, ch / 2 - 22); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 - 14, ch / 2 - 62); g.stroke();
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(cw / 2, ch / 2, 6, 0, Math.PI * 2); g.fill();
  }));
  clk.position.set(X - T / 2 - 0.02, 2.30, 0.55); clk.rotation.y = -Math.PI / 2; group.add(clk);

  /* ---- إضاءة خفيفة + توهج أزرق ---- */
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xdfeaf0, emissive: 0x9fc3d6, emissiveIntensity: 0.55, roughness: 0.4 });
  box(1.10, 0.05, 0.28, darkMat, 0, H - 0.03, 0.55, false);
  box(1.02, 0.03, 0.22, tubeMat, 0, H - 0.06, 0.55, false);
  for (const dx of [-1.7, 1.7]){ box(0.20, 0.02, 0.20, darkMat, dx, H - 0.008, -1.2, false); box(0.15, 0.012, 0.15, tubeMat, dx, H - 0.02, -1.2, false); }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0x8fc4e0, 0.95, 7.0, 0, 1.50, -1.45);
  P(0x9fb6c4, 0.45, 6.5, 0, 2.55, 0.60);
  P(0xcfe0e8, 0.30, 5.0, 0, 1.10, 1.30);
  const amb = new THREE.AmbientLight(0xa8bcc8, 0.68); scene.add(amb); lights.push(amb);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'cameras', cleanScene: true, fog: { color: 0x161b1f, density: 0 }, spawn: { x: 0.0, z: 1.25, yaw: 0.0, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'cameras', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #26 أوضة جلسات جماعية (١) ============ */
async function buildGroupRoom1({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xdde5e6);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 7.0, D = 6.0, H = 3.0, T = 0.16;
  const X = W / 2, Z = D / 2;                  // 3.5 , 3.0
  let seed = 3301;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };
  const loc = (px, pz, a, lx, lz) => [px + lx * Math.cos(a) + lz * Math.sin(a), pz - lx * Math.sin(a) + lz * Math.cos(a)];

  /* ---- مواد ---- */
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: 0.9 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xe8eae8, roughness: 0.98 });
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xe2e6e4, roughness: 0.95 });
  const dadoMat  = new THREE.MeshStandardMaterial({ color: 0x7fa3a4, roughness: 0.9 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x33393c, roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xa8b0b4, metalness: 0.4, roughness: 0.45 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.6, roughness: 0.25 });
  const woodMat  = new THREE.MeshStandardMaterial({ color: 0xa9805a, roughness: 0.7 });
  const woodDk   = new THREE.MeshStandardMaterial({ color: 0x7d5c3f, roughness: 0.72 });
  const seatMat  = new THREE.MeshStandardMaterial({ color: 0x8fa2ad, roughness: 0.9 });
  const seatDk   = new THREE.MeshStandardMaterial({ color: 0x46586a, roughness: 0.88 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f8f7, roughness: 0.5 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbfcfb, roughness: 0.95 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbcd8e2, transparent: true, opacity: 0.32, roughness: 0.1 });
  const fabricMat= new THREE.MeshStandardMaterial({ color: 0xd9cfbe, roughness: 0.95 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x4b7a52, roughness: 0.85 });
  const greenDk  = new THREE.MeshStandardMaterial({ color: 0x35593b, roughness: 0.85 });
  const bookMats = [0x8d5a4a, 0x4a6b8a, 0x6b8a5a, 0x8a7a4a, 0x6a5a7a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  };
  const fitText = (g, txt, px, y, col, maxW, x, align) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const plate = (ar, en, accent) => plateMat(512, 160, (g, cw, ch) => {
    g.fillStyle = '#eef0ef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d979b'; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
    g.fillStyle = accent || '#5c6b70'; g.fillRect(0, 0, cw, 9);
    fitText(g, ar, 58, 62, '#1d2a31', cw - 40, cw / 2);
    if (en) fitText(g, en, 36, 118, '#4d5c63', cw - 40, cw / 2);
  });
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.31), plate(ar, en, accent));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  for (const gx of [-2.0, 0, 2.0]) box(0.02, 0.006, D - 0.2, new THREE.MeshStandardMaterial({ color: 0xa9a396, roughness: 0.95 }), gx, 0.004, 0, false);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط (شرق فيها شباك) ---- */
  const WIN_Z0 = -0.95, WIN_Z1 = 0.95, WIN_Y0 = 0.95, WIN_Y1 = 2.25;
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallXFull = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  const DOOR_X = 0.0, DOOR_W = 1.05, DOOR_H = 2.10;
  wallZ(-X, X, -Z);
  wallXFull(-Z, Z, -X);
  wallXFull(-Z, WIN_Z0, X);
  wallXFull(WIN_Z1, Z, X);
  box(T, WIN_Y0, WIN_Z1 - WIN_Z0, wallMat, X, WIN_Y0 / 2, 0, false);
  box(T, H - WIN_Y1, WIN_Z1 - WIN_Z0, wallMat, X, WIN_Y1 + (H - WIN_Y1) / 2, 0, false);
  wallZ(-X, DOOR_X - DOOR_W / 2, Z);
  wallZ(DOOR_X + DOOR_W / 2, X, Z);
  box(DOOR_W, H - DOOR_H, T, wallMat, DOOR_X, DOOR_H + (H - DOOR_H) / 2, Z, false);
  colliders.push({ x1: X - T / 2, z1: WIN_Z0, x2: X + T / 2, z2: WIN_Z1 });

  /* شريط دهان */
  const DZ = T / 2 + 0.008;
  const dadoZ = (x0, x1, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0), 1.05), dadoMat);
    m.position.set((x0 + x1) / 2, 0.525, z); m.rotation.y = ry; group.add(m);
  };
  const dadoX = (z0, z1, x, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(z1 - z0), 1.05), dadoMat);
    m.position.set(x, 0.525, (z0 + z1) / 2); m.rotation.y = ry; group.add(m);
  };
  dadoZ(-X, X, -Z + DZ, 0);
  dadoZ(-X, DOOR_X - DOOR_W / 2, Z - DZ, Math.PI);
  dadoZ(DOOR_X + DOOR_W / 2, X, Z - DZ, Math.PI);
  dadoX(-Z, Z, -X + DZ, Math.PI / 2);
  dadoX(-Z, WIN_Z0, X - DZ, -Math.PI / 2);
  dadoX(WIN_Z1, Z, X - DZ, -Math.PI / 2);
  box(W - 0.02, 0.04, 0.02, new THREE.MeshStandardMaterial({ color: 0x6d8f90, roughness: 0.8 }), 0, 1.06, -Z + DZ, false);

  /* ---- شباك + ستاير + سما ---- */
  const skyMat = plateMat(768, 512, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#a9cde4'); gr.addColorStop(0.55, '#d5e6ef'); gr.addColorStop(1, '#e8eef0');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath(); g.ellipse(cw * 0.28, ch * 0.26, cw * 0.16, ch * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.62, ch * 0.18, cw * 0.12, ch * 0.05, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(150,170,178,0.35)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 6, ch * 0.62, cw / 7 - 12, ch * 0.38);
    g.fillStyle = 'rgba(120,145,155,0.45)';
    g.fillRect(0, ch * 0.60, cw, ch * 0.04);
  });
  plane(1.9, 1.32, skyMat, X + 0.10, (WIN_Y0 + WIN_Y1) / 2, 0, -Math.PI / 2);
  box(0.06, 0.06, WIN_Z1 - WIN_Z0 + 0.10, whiteMat, X - 0.03, WIN_Y0 - 0.02, 0, false);
  box(0.06, 0.06, WIN_Z1 - WIN_Z0 + 0.10, whiteMat, X - 0.03, WIN_Y1 + 0.02, 0, false);
  for (const wz of [WIN_Z0 - 0.03, 0, WIN_Z1 + 0.03]) box(0.06, WIN_Y1 - WIN_Y0 + 0.08, 0.05, whiteMat, X - 0.03, (WIN_Y0 + WIN_Y1) / 2, wz, false);
  plane(WIN_Z1 - WIN_Z0, WIN_Y1 - WIN_Y0, glassMat, X - 0.055, (WIN_Y0 + WIN_Y1) / 2, 0, -Math.PI / 2);
  cyl(0.018, 0.018, 2.6, 8, chromeMat, X - 0.14, 2.52, 0, 'z');
  for (const cz of [-1.35, 1.35]){
    for (let k = 0; k < 5; k++) box(0.05, 2.10, 0.10, fabricMat, X - 0.14, 1.42, cz + (k - 2) * 0.075, false);
  }
  for (const cz of [-1.42, 1.42]) box(0.09, 0.10, 0.30, darkMat, X - 0.14, 2.56, cz, false);

  /* ---- باب ---- */
  box(DOOR_W + 0.14, 0.07, 0.10, darkMat, DOOR_X, DOOR_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, DOOR_H, 0.10, darkMat, DOOR_X + sx * (DOOR_W / 2 + 0.035), DOOR_H / 2, Z - 0.05, false);
  box(DOOR_W, DOOR_H, 0.05, woodMat, DOOR_X, DOOR_H / 2, Z - 0.045, false);
  box(0.44, 0.56, 0.02, darkMat, DOOR_X, 1.58, Z - 0.082, false);
  box(0.40, 0.52, 0.03, glassMat, DOOR_X, 1.58, Z - 0.094, false);
  box(0.10, 0.03, 0.05, chromeMat, DOOR_X + DOOR_W / 2 - 0.10, 1.02, Z - 0.09, false);
  box(0.05, 0.20, 0.04, chromeMat, DOOR_X + DOOR_W / 2 - 0.10, 0.92, Z - 0.075, false);
  sign('جلسات جماعية', 'GROUP THERAPY', DOOR_X, 2.42, Z - 0.10, 1.25, '#3f6b7a', Math.PI);
  colliders.push({ x1: DOOR_X - DOOR_W / 2, z1: Z - 0.12, x2: DOOR_X + DOOR_W / 2, z2: Z + 0.12 });

  /* ---- دايرة ١٠ كراسي + كرسي معالج ---- */
  const R = 1.40, CZ = -0.35;
  const chair = (a, therapist) => {
    const px = R * Math.sin(a), pz = CZ + R * Math.cos(a);
    const m = therapist ? seatDk : seatMat;
    rbox(0.46, 0.08, 0.44, m, px, 0.45, pz, a);
    const bx = px + 0.21 * Math.sin(a), bz = pz + 0.21 * Math.cos(a);
    rbox(0.44, therapist ? 0.66 : 0.50, 0.07, m, bx, therapist ? 0.82 : 0.74, bz, a);
    if (therapist) rbox(0.40, 0.10, 0.06, m, bx, 1.18, bz, a);
    for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]){
      const [wx, wz] = loc(px, pz, a, lx, lz);
      box(0.045, 0.44, 0.045, steelMat, wx, 0.22, wz, false);
    }
    if (therapist){
      for (const sx of [-1, 1]){
        const [wx, wz] = loc(px, pz, a, sx * 0.235, 0.02);
        box(0.05, 0.05, 0.40, woodDk, wx, 0.62, wz, false);
        const [ux, uz] = loc(px, pz, a, sx * 0.235, -0.17);
        box(0.05, 0.20, 0.05, woodDk, ux, 0.53, uz, false);
      }
    }
    colliders.push({ x1: px - 0.28, z1: pz - 0.28, x2: px + 0.28, z2: pz + 0.28 });
  };
  for (let k = 0; k < 11; k++) chair((k / 11) * Math.PI * 2, k === 0);

  /* ---- تربيزة دائرية في النص ---- */
  cyl(0.55, 0.55, 0.06, 28, woodMat, 0, 0.44, CZ, 'y');
  cyl(0.07, 0.07, 0.40, 12, steelMat, 0, 0.22, CZ, 'y');
  cyl(0.34, 0.36, 0.04, 24, darkMat, 0, 0.02, CZ, 'y');
  colliders.push({ x1: -0.56, z1: CZ - 0.56, x2: 0.56, z2: CZ + 0.56 });
  box(0.24, 0.09, 0.13, whiteMat, -0.12, 0.515, CZ - 0.10, false);
  box(0.10, 0.05, 0.08, paperMat, -0.12, 0.58, CZ - 0.10, false);
  for (const [bx, bz] of [[0.20, CZ + 0.06], [0.30, CZ - 0.16]]){
    cyl(0.035, 0.035, 0.20, 12, glassMat, bx, 0.57, bz, 'y');
    cyl(0.028, 0.028, 0.03, 12, new THREE.MeshStandardMaterial({ color: 0x3f6ea8, roughness: 0.5 }), bx, 0.68, bz, 'y');
  }
  box(0.30, 0.015, 0.22, whiteMat, 0.02, 0.478, CZ + 0.26, false);

  /* ---- مكتب + كرسي مكتب + شاشة ---- */
  const DSK_X = -X + T / 2 + 0.40, DSK_Z = 0.70;
  box(0.70, 0.05, 1.60, woodMat, DSK_X, 0.74, DSK_Z, false);
  for (const dz of [-0.72, 0.72]) box(0.66, 0.70, 0.05, woodDk, DSK_X, 0.37, DSK_Z + dz, false);
  box(0.62, 0.62, 0.04, woodDk, DSK_X - 0.30, 0.37, DSK_Z, false);
  colliders.push({ x1: DSK_X - 0.36, z1: DSK_Z - 0.82, x2: DSK_X + 0.36, z2: DSK_Z + 0.82 });
  box(0.20, 0.02, 0.16, darkMat, DSK_X - 0.06, 0.775, DSK_Z - 0.30, false);
  box(0.05, 0.20, 0.05, darkMat, DSK_X - 0.10, 0.87, DSK_Z - 0.30, false);
  box(0.03, 0.31, 0.50, darkMat, DSK_X - 0.12, 1.10, DSK_Z - 0.30, false);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.27), plateMat(320, 190, (g, cw, ch) => {
    g.fillStyle = '#eef3f5'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c9d8e0'; g.fillRect(0, 0, cw, 26);
    g.fillStyle = '#dfe8ec';
    for (let k = 0; k < 8; k++) g.fillRect(14, 40 + k * 18, cw - 28 - (k % 3) * 34, 9);
  }));
  scr.position.set(DSK_X - 0.103, 1.10, DSK_Z - 0.30); scr.rotation.y = Math.PI / 2; group.add(scr);
  box(0.13, 0.02, 0.36, darkMat, DSK_X + 0.05, 0.775, DSK_Z - 0.30, false);
  box(0.06, 0.03, 0.10, darkMat, DSK_X + 0.14, 0.782, DSK_Z - 0.14, false);
  box(0.22, 0.01, 0.30, paperMat, DSK_X + 0.02, 0.772, DSK_Z + 0.16, false);
  box(0.20, 0.03, 0.26, paperMat, DSK_X + 0.04, 0.786, DSK_Z + 0.16, false);
  const ochair = (cx, cz, a) => {
    box(0.46, 0.08, 0.44, darkMat, cx, 0.45, cz, false);
    rbox(0.44, 0.52, 0.07, darkMat, cx + 0.20 * Math.sin(a), 0.74, cz + 0.20 * Math.cos(a), a);
    cyl(0.05, 0.06, 0.32, 10, steelMat, cx, 0.24, cz, 'y');
    for (let k = 0; k < 5; k++){
      const aa = (k / 5) * Math.PI * 2;
      const lg = box(0.28, 0.04, 0.05, darkMat, cx + Math.cos(aa) * 0.14, 0.06, cz + Math.sin(aa) * 0.14, false);
      lg.rotation.y = -aa;
    }
  };
  ochair(DSK_X + 0.72, DSK_Z, Math.PI / 2);
  colliders.push({ x1: DSK_X + 0.42, z1: DSK_Z - 0.26, x2: DSK_X + 1.02, z2: DSK_Z + 0.26 });

  /* ---- مكتبة ---- */
  const SH_X = -1.70, SH_Z = -Z + T / 2 + 0.19;
  box(1.90, 1.90, 0.05, woodDk, SH_X, 0.95, SH_Z - 0.17, false);
  for (const sx of [-1, 1]) box(0.05, 1.90, 0.36, woodDk, SH_X + sx * 0.945, 0.95, SH_Z, false);
  for (let k = 0; k < 5; k++) box(1.84, 0.04, 0.34, woodMat, SH_X, 0.06 + k * 0.45, SH_Z, false);
  for (let k = 0; k < 4; k++){
    let bx = SH_X - 0.86;
    while (bx < SH_X + 0.80){
      const bw = 0.045 + rnd() * 0.035, bh = 0.26 + rnd() * 0.09;
      box(bw, bh, 0.22, bookMats[Math.floor(rnd() * 5)], bx + bw / 2, 0.08 + k * 0.45 + bh / 2, SH_Z - 0.02, false);
      bx += bw + 0.012;
    }
  }
  colliders.push({ x1: SH_X - 1.00, z1: SH_Z - 0.22, x2: SH_X + 1.00, z2: SH_Z + 0.22 });

  /* ---- وايت بورد ---- */
  box(1.62, 1.02, 0.04, whiteMat, 1.35, 1.62, -Z + T / 2 + 0.03, false);
  box(1.68, 1.08, 0.02, steelMat, 1.35, 1.62, -Z + T / 2 + 0.012, false);
  box(1.40, 0.03, 0.09, steelMat, 1.35, 1.10, -Z + T / 2 + 0.05, false);
  box(0.11, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0x2f5f9e, roughness: 0.6 }), 1.10, 1.13, -Z + T / 2 + 0.05, false);
  box(0.11, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xa8352f, roughness: 0.6 }), 1.24, 1.13, -Z + T / 2 + 0.05, false);

  /* ---- لوحة جدول على الحيطة الغربية ---- */
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f0ece2'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#b7a98c'; g.fillRect(30, 26, cw - 60, 26);
    fitText(g, 'جدول الجلسات', 22, 40, '#3b3428', cw - 80, cw / 2);
    const cols = ['#e7c96a', '#a8cfa0', '#e2a98c', '#a9c6de', '#d7b3d0'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
      g.fillStyle = cols[(r * 3 + c) % 5];
      g.fillRect(34 + c * 168, 78 + r * 100, 148, 78);
      g.fillStyle = 'rgba(255,255,255,0.65)';
      for (let k = 0; k < 3; k++) g.fillRect(44 + c * 168, 96 + r * 100 + k * 16, 128 - k * 24, 5);
    }
  });
  plane(1.20, 0.86, boardMat, -X + T / 2 + 0.03, 1.72, -1.30, Math.PI / 2);

  /* ---- لوحات مجردة ---- */
  const art1 = plateMat(400, 300, (g, cw, ch) => {
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#8fa9b8'; g.fillRect(0, 0, cw * 0.42, ch);
    g.fillStyle = '#c9a06a'; g.fillRect(cw * 0.42, ch * 0.30, cw * 0.34, ch * 0.70);
    g.fillStyle = '#4a5a66'; g.fillRect(cw * 0.76, 0, cw * 0.24, ch * 0.55);
  });
  const art2 = plateMat(400, 300, (g, cw, ch) => {
    g.fillStyle = '#eceae2'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#5d7a86'; g.lineWidth = 14;
    for (let k = 0; k < 4; k++){ g.beginPath(); g.arc(cw * 0.5, ch * 0.5, 40 + k * 28, k * 0.7, k * 0.7 + 2.4); g.stroke(); }
    g.fillStyle = '#c98f5a'; g.beginPath(); g.arc(cw * 0.5, ch * 0.5, 22, 0, Math.PI * 2); g.fill();
  });
  for (const [mat, zz] of [[art1, 0.10], [art2, 1.15]]){
    box(0.03, 0.68, 0.90, whiteMat, -X + T / 2 + 0.02, 1.85, zz, false);
    plane(0.84, 0.62, mat, -X + T / 2 + 0.045, 1.85, zz, Math.PI / 2);
  }

  /* ---- ساعة ---- */
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), plateMat(200, 200, (g, cw, ch) => {
    g.fillStyle = '#f6f7f6'; g.beginPath(); g.arc(cw / 2, ch / 2, cw / 2 - 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2b3235'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#2b3235';
    for (let k = 0; k < 12; k++){ const a = (k / 12) * Math.PI * 2; g.fillRect(cw / 2 + Math.cos(a) * 74 - 2, ch / 2 + Math.sin(a) * 74 - 2, 4, 4); }
    g.strokeStyle = '#2b3235'; g.lineWidth = 7; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 + 34, ch / 2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 - 10, ch / 2 - 64); g.stroke();
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(cw / 2, ch / 2, 6, 0, Math.PI * 2); g.fill();
  }));
  clk.position.set(2.30, 2.40, -Z + T / 2 + 0.02); group.add(clk);

  /* ---- دولاب + شماعة + سلة ---- */
  const CB_X = -2.55, CB_Z = Z - T / 2 - 0.26;
  box(1.00, 1.55, 0.46, new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.75 }), CB_X, 0.775, CB_Z, true);
  for (const sx of [-1, 1]) box(0.44, 1.42, 0.03, woodMat, CB_X + sx * 0.25, 0.79, CB_Z - 0.235, false);
  for (const sx of [-1, 1]) box(0.04, 0.16, 0.04, chromeMat, CB_X + sx * 0.06, 0.95, CB_Z - 0.26, false);
  box(0.86, 0.03, 0.20, whiteMat, CB_X, 1.58, CB_Z - 0.12, false);
  const rack = (rx, rz) => {
    cyl(0.14, 0.16, 0.03, 14, darkMat, rx, 0.015, rz, 'y');
    cyl(0.022, 0.022, 1.70, 8, steelMat, rx, 0.85, rz, 'y');
    for (let k = 0; k < 4; k++){
      const a = (k / 4) * Math.PI * 2 + 0.6;
      const hx = rx + Math.cos(a) * 0.13, hz = rz + Math.sin(a) * 0.13;
      box(0.14, 0.02, 0.02, steelMat, hx, 1.66, hz, false);
      box(0.02, 0.07, 0.02, steelMat, hx + Math.cos(a) * 0.06, 1.63, hz + Math.sin(a) * 0.06, false);
    }
    colliders.push({ x1: rx - 0.18, z1: rz - 0.18, x2: rx + 0.18, z2: rz + 0.18 });
  };
  rack(-1.35, Z - T / 2 - 0.30);
  cyl(0.16, 0.13, 0.34, 16, new THREE.MeshStandardMaterial({ color: 0x6f7a80, roughness: 0.8 }), 1.35, 0.17, Z - T / 2 - 0.24, 'y');
  cyl(0.17, 0.17, 0.02, 16, darkMat, 1.35, 0.345, Z - T / 2 - 0.24, 'y');
  colliders.push({ x1: 1.19, z1: Z - T / 2 - 0.40, x2: 1.51, z2: Z - T / 2 - 0.08 });

  /* ---- نبات ---- */
  const plant = (px, pz, s) => {
    cyl(0.20 * s, 0.15 * s, 0.34 * s, 14, new THREE.MeshStandardMaterial({ color: 0x9a7a62, roughness: 0.85 }), px, 0.17 * s, pz, 'y');
    cyl(0.18 * s, 0.18 * s, 0.03, 14, new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 }), px, 0.345 * s, pz, 'y');
    for (let k = 0; k < 7; k++){
      const a = (k / 7) * Math.PI * 2;
      const lx = px + Math.cos(a) * 0.16 * s, lz = pz + Math.sin(a) * 0.16 * s;
      const lf = box(0.05 * s, 0.46 * s + rnd() * 0.18 * s, 0.13 * s, k % 2 ? greenMat : greenDk, lx, 0.36 * s + 0.24 * s, lz, false);
      lf.rotation.z = Math.cos(a) * 0.22; lf.rotation.x = Math.sin(a) * 0.22;
    }
    colliders.push({ x1: px - 0.24 * s, z1: pz - 0.24 * s, x2: px + 0.24 * s, z2: pz + 0.24 * s });
  };
  plant(X - 0.55, -Z + 0.60, 1.0);
  plant(-X + 0.55, Z - 0.60, 0.85);

  /* ---- إضاءة ---- */
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xf4f8f6, emissive: 0xe8f2f4, emissiveIntensity: 0.75, roughness: 0.4 });
  for (const fx of [-1.8, 1.8]) for (const fz of [-1.6, 1.6]){
    box(1.20, 0.05, 0.16, steelMat, fx, H - 0.03, fz, false);
    box(1.14, 0.03, 0.11, tubeMat, fx, H - 0.06, fz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff3df, 0.55, 9, 2.20, 2.30, 0);
  P(0xeaf4ff, 0.42, 9, -1.80, 2.60, -1.40);
  P(0xf3f8fa, 0.40, 9, 0.40, 2.60, 1.60);
  const amb = new THREE.AmbientLight(0xe4eef0, 0.66); scene.add(amb); lights.push(amb);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'groups1', cleanScene: true, fog: { color: 0xdde5e6, density: 0 }, spawn: { x: 0.0, z: 2.10, yaw: 0.0, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'groups1', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #27 أوضة جلسات جماعية (٢) ============ */
async function buildGroupRoom2({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xeae4d9);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 8.0, D = 6.0, H = 3.0, T = 0.16;
  const X = W / 2, Z = D / 2;                  // 4 , 3
  let seed = 8123;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد ---- */
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.95 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.85 });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.98 });
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.7 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb3aca0, metalness: 0.3, roughness: 0.5 });
  const chromeMat= new THREE.MeshStandardMaterial({ color: 0xe2ddd4, metalness: 0.55, roughness: 0.3 });
  const oakMat   = new THREE.MeshStandardMaterial({ color: 0xc2a071, roughness: 0.72 });
  const oakDk    = new THREE.MeshStandardMaterial({ color: 0x9c7c53, roughness: 0.75 });
  const seatA    = new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: 0.95 });
  const seatB    = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.95 });
  const seatC    = new THREE.MeshStandardMaterial({ color: 0x8fa2b4, roughness: 0.95 });
  const fabricMat= new THREE.MeshStandardMaterial({ color: 0xd8cbb4, roughness: 0.98 });
  const rugMat   = new THREE.MeshStandardMaterial({ color: 0xb9ae9c, roughness: 1.0 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.95 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xc4dbe4, transparent: true, opacity: 0.3, roughness: 0.1 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x557a4e, roughness: 0.85 });
  const greenDk  = new THREE.MeshStandardMaterial({ color: 0x3c5c39, roughness: 0.85 });
  const potMat   = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  const bookMats = [0x9a7a5a, 0x5f7a8a, 0x7a8a62, 0x8a6a72, 0x6a6a8a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

  const plankTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c2a071'; g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++){
      const y = row * 64;
      for (let k = 0; k < 4; k++){
        const x = ((k * 128) + (row % 2) * 64) % 512;
        g.fillStyle = 'rgba(' + (170 + Math.floor(rnd() * 26)) + ',' + (140 + Math.floor(rnd() * 22)) + ',' + (96 + Math.floor(rnd() * 20)) + ',0.55)';
        g.fillRect(x + 2, y + 2, 124, 60);
        g.fillStyle = 'rgba(120,96,64,0.20)';
        g.fillRect(x, y, 512, 1);
      }
      g.fillStyle = 'rgba(120,96,64,0.25)';
      g.fillRect(0, y, 512, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.82 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
  };
  const fitText = (g, txt, px, y, col, maxW, x, align) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b7ae9e'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#7a6a52'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#33302a', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#6b6152', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية و سقف ---- */
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);
  for (const gz of [-1.5, 0, 1.5]) box(W, 0.02, 0.03, new THREE.MeshStandardMaterial({ color: 0xe4dfd4, roughness: 0.95 }), 0, H - 0.01, gz, false);

  /* ---- حياط: شرق فيها شباكين ---- */
  const W1Z0 = -2.30, W1Z1 = -0.90, W2Z0 = 0.90, W2Z1 = 2.30, WY0 = 0.90, WY1 = 2.30;
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallMat, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallMat, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  const DOOR_X = -2.20, DOOR_W = 1.05, DOOR_H = 2.10;
  wallZ(-X, X, -Z);
  wallX(-Z, Z, -X);
  wallX(-Z, W1Z0, X);
  wallX(W1Z1, W2Z0, X);
  wallX(W2Z1, Z, X);
  for (const [z0, z1] of [[W1Z0, W1Z1], [W2Z0, W2Z1]]){
    box(T, WY0, z1 - z0, wallMat, X, WY0 / 2, (z0 + z1) / 2, false);
    box(T, H - WY1, z1 - z0, wallMat, X, WY1 + (H - WY1) / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: X - T / 2, z1: z0, x2: X + T / 2, z2: z1 });
  }
  wallZ(-X, DOOR_X - DOOR_W / 2, Z);
  wallZ(DOOR_X + DOOR_W / 2, X, Z);
  box(DOOR_W, H - DOOR_H, T, wallMat, DOOR_X, DOOR_H + (H - DOOR_H) / 2, Z, false);

  /* شريط أبيض سفلي (بدون دهان قاسي) */
  const DZ = T / 2 + 0.008;
  const bandZ = (x0, x1, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0), 0.92), whiteMat);
    m.position.set((x0 + x1) / 2, 0.46, z); m.rotation.y = ry; group.add(m);
  };
  const bandX = (z0, z1, x, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(z1 - z0), 0.92), whiteMat);
    m.position.set(x, 0.46, (z0 + z1) / 2); m.rotation.y = ry; group.add(m);
  };
  bandZ(-X, X, -Z + DZ, 0);
  bandZ(-X, DOOR_X - DOOR_W / 2, Z - DZ, Math.PI);
  bandZ(DOOR_X + DOOR_W / 2, X, Z - DZ, Math.PI);
  bandX(-Z, Z, -X + DZ, Math.PI / 2);
  bandX(-Z, W1Z0, X - DZ, -Math.PI / 2);
  bandX(W1Z1, W2Z0, X - DZ, -Math.PI / 2);
  bandX(W2Z1, Z, X - DZ, -Math.PI / 2);
  box(W - 0.02, 0.03, 0.02, new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.9 }), 0, 0.93, -Z + DZ, false);

  /* ---- شباكين + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#b6d3e4'); gr.addColorStop(0.6, '#dfeaf0'); gr.addColorStop(1, '#eef2f0');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath(); g.ellipse(cw * 0.3, ch * 0.24, cw * 0.17, ch * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(158,176,182,0.35)';
    for (let k = 0; k < 6; k++) g.fillRect(k * cw / 6 + 5, ch * 0.66, cw / 6 - 10, ch * 0.34);
    g.fillStyle = 'rgba(132,152,160,0.45)'; g.fillRect(0, ch * 0.64, cw, ch * 0.03);
  });
  for (const [z0, z1] of [[W1Z0, W1Z1], [W2Z0, W2Z1]]){
    plane(z1 - z0 + 0.1, WY1 - WY0 + 0.1, skyMat, X + 0.10, (WY0 + WY1) / 2, (z0 + z1) / 2, -Math.PI / 2);
    plane(z1 - z0, WY1 - WY0, glassMat, X - 0.055, (WY0 + WY1) / 2, (z0 + z1) / 2, -Math.PI / 2);
    box(0.06, 0.06, z1 - z0 + 0.10, whiteMat, X - 0.03, WY0 - 0.02, (z0 + z1) / 2, false);
    box(0.06, 0.06, z1 - z0 + 0.10, whiteMat, X - 0.03, WY1 + 0.02, (z0 + z1) / 2, false);
    for (const zz of [z0 - 0.03, (z0 + z1) / 2, z1 + 0.03]) box(0.06, WY1 - WY0 + 0.08, 0.05, whiteMat, X - 0.03, (WY0 + WY1) / 2, zz, false);
  }
  cyl(0.018, 0.018, D - 0.6, 8, chromeMat, X - 0.14, 2.62, 0, 'z');
  for (const cz of [-2.85, -0.62, 0.62, 2.85]){
    for (let k = 0; k < 4; k++) box(0.05, 2.30, 0.09, fabricMat, X - 0.14, 1.52, cz + (k - 1.5) * 0.075, false);
    box(0.09, 0.10, 0.26, darkMat, X - 0.14, 2.66, cz, false);
  }

  /* ---- باب خشب ---- */
  box(DOOR_W + 0.14, 0.07, 0.10, oakDk, DOOR_X, DOOR_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, DOOR_H, 0.10, oakDk, DOOR_X + sx * (DOOR_W / 2 + 0.035), DOOR_H / 2, Z - 0.05, false);
  box(DOOR_W, DOOR_H, 0.05, oakMat, DOOR_X, DOOR_H / 2, Z - 0.045, false);
  box(0.05, DOOR_H - 0.30, 0.02, oakDk, DOOR_X - 0.30, DOOR_H / 2, Z - 0.075, false);
  box(0.05, DOOR_H - 0.30, 0.02, oakDk, DOOR_X + 0.30, DOOR_H / 2, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, DOOR_X + DOOR_W / 2 - 0.10, 1.02, Z - 0.09, false);
  box(0.05, 0.20, 0.04, chromeMat, DOOR_X + DOOR_W / 2 - 0.10, 0.92, Z - 0.075, false);
  sign('جلسات جماعية', 'GROUP THERAPY', DOOR_X, 2.42, Z - 0.10, 1.15, '#7a6a52', Math.PI);
  colliders.push({ x1: DOOR_X - DOOR_W / 2, z1: Z - 0.12, x2: DOOR_X + DOOR_W / 2, z2: Z + 0.12 });

  /* ---- سجادة ---- */
  box(3.60, 0.012, 2.90, rugMat, 0, 0.007, 0, false);

  /* ---- ١٢ كرسي في قوسين متقابلين ---- */
  const chairArc = (base) => {
    for (let i = 0; i < 6; i++){
      const t = (i / 5 - 0.5) * 1.50;                 // -0.75 .. 0.75 راديان
      const ang = base + t;
      const px = 2.00 * Math.sin(ang), pz = 2.00 * Math.cos(ang);
      const a = Math.atan2(-px, -pz);                  // يتجه للمركز
      const m = [seatA, seatB, seatC][i % 3];
      rbox(0.46, 0.09, 0.45, m, px, 0.45, pz, a);
      const bx = px - 0.20 * Math.sin(a), bz = pz - 0.20 * Math.cos(a);
      rbox(0.44, 0.52, 0.08, m, bx, 0.74, bz, a);
      for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]){
        const wx = px + lx * Math.cos(a) + lz * Math.sin(a);
        const wz = pz - lx * Math.sin(a) + lz * Math.cos(a);
        box(0.04, 0.44, 0.04, oakDk, wx, 0.22, wz, false);
      }
      colliders.push({ x1: px - 0.28, z1: pz - 0.28, x2: px + 0.28, z2: pz + 0.28 });
    }
  };
  chairArc(0); chairArc(Math.PI);

  /* ---- تربيزة دائرية ---- */
  cyl(0.58, 0.58, 0.06, 26, oakMat, 0, 0.43, 0, 'y');
  cyl(0.08, 0.08, 0.38, 12, oakDk, 0, 0.21, 0, 'y');
  cyl(0.32, 0.34, 0.04, 22, oakDk, 0, 0.02, 0, 'y');
  colliders.push({ x1: -0.60, z1: -0.60, x2: 0.60, z2: 0.60 });
  box(0.24, 0.09, 0.13, paperMat, -0.14, 0.505, -0.12, false);
  box(0.10, 0.05, 0.08, paperMat, -0.14, 0.57, -0.12, false);
  for (const [bx, bz] of [[0.22, 0.10], [0.30, -0.14]]) cyl(0.033, 0.033, 0.19, 12, glassMat, bx, 0.555, bz, 'y');
  cyl(0.075, 0.065, 0.11, 12, potMat, 0.02, 0.52, 0.28, 'y');
  for (let k = 0; k < 5; k++){
    const a = (k / 5) * Math.PI * 2;
    const lf = box(0.04, 0.16, 0.09, k % 2 ? greenMat : greenDk, 0.02 + Math.cos(a) * 0.05, 0.64, 0.28 + Math.sin(a) * 0.05, false);
    lf.rotation.z = Math.cos(a) * 0.3;
  }

  /* ---- مكتب + لابتوب + كرسي ---- */
  const DSK_X = -X + T / 2 + 0.42, DSK_Z = -1.30;
  box(0.76, 0.05, 1.50, oakMat, DSK_X, 0.74, DSK_Z, false);
  for (const dz of [-0.68, 0.68]) box(0.70, 0.70, 0.05, oakDk, DSK_X, 0.37, DSK_Z + dz, false);
  box(0.66, 0.58, 0.04, oakDk, DSK_X - 0.32, 0.37, DSK_Z, false);
  colliders.push({ x1: DSK_X - 0.40, z1: DSK_Z - 0.78, x2: DSK_X + 0.40, z2: DSK_Z + 0.78 });
  box(0.30, 0.02, 0.22, darkMat, DSK_X - 0.02, 0.775, DSK_Z - 0.30, false);
  box(0.30, 0.20, 0.02, darkMat, DSK_X - 0.13, 0.88, DSK_Z - 0.30, false);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), plateMat(300, 190, (g, cw, ch) => {
    g.fillStyle = '#f4f6f4'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c9d6d2'; g.fillRect(0, 0, cw, 22);
    g.fillStyle = '#dfe7e4';
    for (let k = 0; k < 7; k++) g.fillRect(14, 34 + k * 19, cw - 28 - (k % 3) * 30, 9);
  }));
  scr.position.set(DSK_X - 0.118, 0.88, DSK_Z - 0.30); scr.rotation.y = Math.PI / 2; group.add(scr);
  box(0.26, 0.012, 0.20, paperMat, DSK_X + 0.02, 0.766, DSK_Z + 0.10, false);
  box(0.12, 0.10, 0.12, oakDk, DSK_X - 0.02, 0.80, DSK_Z + 0.42, false);
  for (let k = 0; k < 3; k++) box(0.012, 0.14, 0.012, darkMat, DSK_X - 0.05 + k * 0.03, 0.88, DSK_Z + 0.42, false);
  const ochair = (cx, cz, a) => {
    box(0.46, 0.08, 0.44, seatC, cx, 0.45, cz, false);
    rbox(0.44, 0.52, 0.07, seatC, cx + 0.20 * Math.sin(a), 0.74, cz + 0.20 * Math.cos(a), a);
    cyl(0.05, 0.06, 0.32, 10, steelMat, cx, 0.24, cz, 'y');
    for (let k = 0; k < 5; k++){
      const aa = (k / 5) * Math.PI * 2;
      const lg = box(0.28, 0.04, 0.05, darkMat, cx + Math.cos(aa) * 0.14, 0.06, cz + Math.sin(aa) * 0.14, false);
      lg.rotation.y = -aa;
    }
    colliders.push({ x1: cx - 0.26, z1: cz - 0.26, x2: cx + 0.26, z2: cz + 0.26 });
  };
  ochair(DSK_X + 0.78, DSK_Z, Math.PI / 2);

  /* ---- وايت بورد كبير + شاشة ---- */
  box(2.10, 1.24, 0.04, whiteMat, 0.30, 1.66, -Z + T / 2 + 0.03, false);
  box(2.16, 1.30, 0.02, steelMat, 0.30, 1.66, -Z + T / 2 + 0.012, false);
  box(1.90, 0.03, 0.09, steelMat, 0.30, 1.03, -Z + T / 2 + 0.05, false);
  box(0.11, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0x3f6f9e, roughness: 0.6 }), 0.02, 1.06, -Z + T / 2 + 0.05, false);
  box(0.11, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0x8a5f4a, roughness: 0.6 }), 0.16, 1.06, -Z + T / 2 + 0.05, false);
  const tvMat = plateMat(384, 216, (g, cw, ch) => {
    g.fillStyle = '#1d262b'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(120,170,190,0.18)'; g.fillRect(0, 0, cw, 26);
    g.fillStyle = 'rgba(140,190,210,0.12)';
    for (let k = 0; k < 6; k++) g.fillRect(16, 40 + k * 26, cw - 32 - (k % 3) * 40, 14);
  });
  box(1.30, 0.76, 0.05, darkMat, 2.85, 1.72, -Z + T / 2 + 0.03, false);
  plane(1.22, 0.68, tvMat, 2.85, 1.72, -Z + T / 2 + 0.06, 0);

  /* ---- مكتبة + دولاب ---- */
  const SH_X = -2.60, SH_Z = -Z + T / 2 + 0.19;
  box(1.90, 1.90, 0.05, oakDk, SH_X, 0.95, SH_Z - 0.17, false);
  for (const sx of [-1, 1]) box(0.05, 1.90, 0.36, oakDk, SH_X + sx * 0.945, 0.95, SH_Z, false);
  for (let k = 0; k < 5; k++) box(1.84, 0.04, 0.34, oakMat, SH_X, 0.06 + k * 0.45, SH_Z, false);
  for (let k = 0; k < 4; k++){
    let bx = SH_X - 0.86;
    while (bx < SH_X + 0.80){
      const bw = 0.045 + rnd() * 0.035, bh = 0.26 + rnd() * 0.09;
      box(bw, bh, 0.22, bookMats[Math.floor(rnd() * 5)], bx + bw / 2, 0.08 + k * 0.45 + bh / 2, SH_Z - 0.02, false);
      bx += bw + 0.012;
    }
  }
  colliders.push({ x1: SH_X - 1.00, z1: SH_Z - 0.22, x2: SH_X + 1.00, z2: SH_Z + 0.22 });
  const CB_X = -X + T / 2 + 0.24, CB_Z = 2.10;
  box(0.46, 1.50, 1.10, new THREE.MeshStandardMaterial({ color: 0xe4dccc, roughness: 0.8 }), CB_X, 0.75, CB_Z, true);
  for (const sz of [-1, 1]) box(0.03, 1.36, 0.50, oakMat, CB_X + 0.235, 0.78, CB_Z + sz * 0.27, false);
  for (const sz of [-1, 1]) box(0.04, 0.14, 0.04, chromeMat, CB_X + 0.26, 0.95, CB_Z + sz * 0.05, false);

  /* ---- لوحات + ساعة + لوحة جدول ---- */
  const art1 = plateMat(400, 300, (g, cw, ch) => {
    g.fillStyle = '#f2ece0'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c9a97a'; g.fillRect(0, ch * 0.55, cw, ch * 0.45);
    g.fillStyle = '#9fb0a8'; g.fillRect(cw * 0.15, ch * 0.18, cw * 0.7, ch * 0.30);
    g.fillStyle = '#6f7f88'; g.fillRect(cw * 0.42, 0, cw * 0.16, ch * 0.55);
  });
  const art2 = plateMat(400, 300, (g, cw, ch) => {
    g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b08f62'; g.lineWidth = 12;
    g.beginPath(); g.arc(cw * 0.5, ch * 0.52, 70, 0, Math.PI * 1.5); g.stroke();
    g.fillStyle = '#8fa2ad'; g.beginPath(); g.arc(cw * 0.5, ch * 0.52, 26, 0, Math.PI * 2); g.fill();
  });
  for (const [mat, xx] of [[art1, -2.30], [art2, 3.30]]){
    box(0.90, 0.68, 0.03, whiteMat, xx, 1.85, Z - T / 2 - 0.02, false);
    plane(0.84, 0.62, mat, xx, 1.85, Z - T / 2 - 0.045, Math.PI);
  }
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), plateMat(200, 200, (g, cw, ch) => {
    g.fillStyle = '#f7f6f2'; g.beginPath(); g.arc(cw / 2, ch / 2, cw / 2 - 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a3a38'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#3a3a38';
    for (let k = 0; k < 12; k++){ const a = (k / 12) * Math.PI * 2; g.fillRect(cw / 2 + Math.cos(a) * 74 - 2, ch / 2 + Math.sin(a) * 74 - 2, 4, 4); }
    g.strokeStyle = '#3a3a38'; g.lineWidth = 7; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 + 30, ch / 2 - 34); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 - 12, ch / 2 - 60); g.stroke();
    g.fillStyle = '#b0764a'; g.beginPath(); g.arc(cw / 2, ch / 2, 6, 0, Math.PI * 2); g.fill();
  }));
  clk.position.set(-1.55, 2.42, -Z + T / 2 + 0.02); group.add(clk);
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f3eee2'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b3a184'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#cdbb9c'; g.fillRect(30, 26, cw - 60, 26);
    fitText(g, 'جدول الجلسات', 22, 40, '#3b3428', cw - 80, cw / 2);
    const cols = ['#e7d09a', '#bcd0ae', '#e5b99c', '#b3c8dc', '#dcc0d4'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
      g.fillStyle = cols[(r * 3 + c) % 5];
      g.fillRect(34 + c * 168, 78 + r * 100, 148, 78);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (let k = 0; k < 3; k++) g.fillRect(44 + c * 168, 96 + r * 100 + k * 16, 128 - k * 24, 5);
    }
  });
  plane(1.15, 0.82, boardMat, 1.55, 1.80, Z - T / 2 - 0.03, Math.PI);

  /* ---- نباتات + سلة ---- */
  const plant = (px, pz, s) => {
    cyl(0.20 * s, 0.16 * s, 0.36 * s, 14, potMat, px, 0.18 * s, pz, 'y');
    cyl(0.18 * s, 0.18 * s, 0.03, 14, new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 }), px, 0.365 * s, pz, 'y');
    for (let k = 0; k < 7; k++){
      const a = (k / 7) * Math.PI * 2;
      const lf = box(0.05 * s, 0.50 * s + rnd() * 0.16 * s, 0.14 * s, k % 2 ? greenMat : greenDk,
        px + Math.cos(a) * 0.17 * s, 0.38 * s + 0.26 * s, pz + Math.sin(a) * 0.17 * s, false);
      lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
    }
    colliders.push({ x1: px - 0.24 * s, z1: pz - 0.24 * s, x2: px + 0.24 * s, z2: pz + 0.24 * s });
  };
  plant(X - 0.60, -Z + 0.62, 1.0);
  plant(X - 0.70, Z - 0.62, 0.9);
  cyl(0.15, 0.12, 0.32, 14, new THREE.MeshStandardMaterial({ color: 0x8d8677, roughness: 0.9 }), 3.35, 0.16, 1.05, 'y');

  /* ---- إضاءة دافية غير مباشرة ---- */
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xfff4e2, emissive: 0xffe9c9, emissiveIntensity: 0.85, roughness: 0.4 });
  for (const [lx, lz] of [[-2.0, -1.5], [0, -1.5], [2.0, -1.5], [-2.0, 1.5], [0, 1.5], [2.0, 1.5]]){
    cyl(0.13, 0.13, 0.03, 16, darkMat, lx, H - 0.015, lz, 'y');
    cyl(0.10, 0.10, 0.02, 16, ledMat, lx, H - 0.032, lz, 'y');
  }
  for (const sx of [-1, 1]) box(0.05, 0.05, D - 0.4, ledMat, sx * (X - 0.09), H - 0.06, 0, false);
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff0d8, 0.50, 9, -2.0, 2.65, -0.6);
  P(0xfff0d8, 0.50, 9, 2.0, 2.65, 0.6);
  P(0xfff6e8, 0.34, 8, 0, 2.70, 1.9);
  const amb = new THREE.AmbientLight(0xf2e8d8, 0.62); scene.add(amb); lights.push(amb);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'groups2', cleanScene: true, fog: { color: 0xeae4d9, density: 0 }, spawn: { x: -1.30, z: 2.30, yaw: -0.28, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'groups2', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #28 كافيتريا المستشفى + مطبخ مفتوح ============ */
async function buildCafeteria({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xdfe2e0);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 12.0, D = 9.0, H = 3.2, T = 0.18;
  const X = W / 2, Z = D / 2;                 // 6 , 4.5
  const XI = X - T / 2, ZI = Z - T / 2;       // وش الحيط الداخلي 5.91 , 4.41
  let seed = 4421;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf3f0e9, roughness: 0.95 });
  const beigeMat  = new THREE.MeshStandardMaterial({ color: 0xd9c9ab, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xb6bcc1, metalness: 0.62, roughness: 0.34 });
  const steelDk   = new THREE.MeshStandardMaterial({ color: 0x8d949a, metalness: 0.55, roughness: 0.42 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xd2d7db, metalness: 0.7, roughness: 0.26 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe9edef, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x35383a, roughness: 0.72 });
  const blackMat  = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.8 });
  const topMat    = new THREE.MeshStandardMaterial({ color: 0xd7c7a6, roughness: 0.62 });
  const seatMat   = new THREE.MeshStandardMaterial({ color: 0x3f6b6e, roughness: 0.82 });
  const seatMat2  = new THREE.MeshStandardMaterial({ color: 0x4d7f80, roughness: 0.82 });
  const trayMat   = new THREE.MeshStandardMaterial({ color: 0x707d84, roughness: 0.7 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xc9dfe6, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.1 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x557a4e, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x3c5c39, roughness: 0.85 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  const ovenMat   = new THREE.MeshStandardMaterial({ color: 0x6b7076, metalness: 0.5, roughness: 0.4 });
  const foodMat   = new THREE.MeshStandardMaterial({ color: 0xb7a98c, roughness: 0.85 });
  const rackMat   = new THREE.MeshStandardMaterial({ color: 0x5b6367, roughness: 0.8 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: 1.0, roughness: 0.35 });
  const ledWarm   = new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xffe6b8, emissiveIntensity: 0.9, roughness: 0.4 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x, align) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b3b0a6'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#4f6b64'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#2f3330', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#69736c', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية رمادي غير زلق + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#8e9195'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++){
      const px = rnd() * 512, py = rnd() * 512, r = 0.6 + rnd() * 1.9;
      const v = 120 + Math.floor(rnd() * 70);
      g.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 4) + ',0.55)';
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 4; i++){
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(i * 128 + 2, 0, 122, 512);
    }
    g.strokeStyle = 'rgba(70,74,78,0.55)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++){
      g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.88, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات ---- */
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  /* فتحات: جنوب = باب + شباكين | شرق = شباكين | غرب = باب ستاف + شباك */
  const S_DOOR = -5.10, S_DW = 1.20, S_DH = 2.20;
  const SA0 = 0.10, SA1 = 2.10, SB0 = 3.10, SB1 = 5.10;
  const WY0 = 0.90, WY1 = 2.50;
  const E_A0 = -0.90, E_A1 = 1.10, E_B0 = 2.00, E_B1 = 4.00;
  const G_DOOR = -3.40, G_DW = 0.95, G_DH = 2.10;
  const G_W0 = 0.60, G_W1 = 2.40;

  wallZ(-X, X, -Z);                                        // شمال (مطبخ)
  wallZ(-X, S_DOOR - S_DW / 2, Z);
  wallZ(S_DOOR + S_DW / 2, SA0, Z);
  wallZ(SA1, SB0, Z);
  wallZ(SB1, X, Z);
  /* شرق: شباكين */
  wallX(-Z, E_A0, X); wallX(E_A1, E_B0, X); wallX(E_B1, Z, X);
  for (const [z0, z1] of [[E_A0, E_A1], [E_B0, E_B1]]){
    box(T, WY0, z1 - z0, wallWhite, X, WY0 / 2, (z0 + z1) / 2, false);
    box(T, H - WY1, z1 - z0, wallWhite, X, WY1 + (H - WY1) / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: X - T / 2, z1: z0, x2: X + T / 2, z2: z1 });
  }
  /* غرب: باب ستاف + شباك */
  wallX(-Z, G_DOOR - G_DW / 2, -X); wallX(G_DOOR + G_DW / 2, G_W0, -X); wallX(G_W1, Z, -X);
  box(T, H - G_DH, G_DW, wallWhite, -X, G_DH + (H - G_DH) / 2, G_DOOR, false);
  box(T, WY0, G_W1 - G_W0, wallWhite, -X, WY0 / 2, (G_W0 + G_W1) / 2, false);
  box(T, H - WY1, G_W1 - G_W0, wallWhite, -X, WY1 + (H - WY1) / 2, (G_W0 + G_W1) / 2, false);
  colliders.push({ x1: -X - T / 2, z1: G_W0, x2: -X + T / 2, z2: G_W1 });
  /* جنوب: عتبة الباب */
  box(S_DW, H - S_DH, T, wallWhite, S_DOOR, S_DH + (H - S_DH) / 2, Z, false);
  for (const [x0, x1] of [[SA0, SA1], [SB0, SB1]]){
    box(x1 - x0, WY0, T, wallWhite, (x0 + x1) / 2, WY0 / 2, Z, false);
    box(x1 - x0, H - WY1, T, wallWhite, (x0 + x1) / 2, WY1 + (H - WY1) / 2, Z, false);
    colliders.push({ x1: x0, z1: Z - T / 2, x2: x1, z2: Z + T / 2 });
  }

  /* ---- شريط بيج سفلي (١.٠٥ م) + خط تقفيلة ---- */
  const BH = 1.05, DZ = T / 2 + 0.009;
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, beigeMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.035, 0.02, steelBr, (x0 + x1) / 2, BH + 0.017, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, beigeMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.035, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.017, (z0 + z1) / 2, false);
  };
  dadoZ(-X, S_DOOR - S_DW / 2, Z - DZ, Math.PI);
  dadoZ(S_DOOR + S_DW / 2, SA0, Z - DZ, Math.PI);
  dadoZ(SA1, SB0, Z - DZ, Math.PI);
  dadoZ(SB1, X, Z - DZ, Math.PI);
  dadoX(-Z, E_A0, X - DZ, -Math.PI / 2);
  dadoX(E_A1, E_B0, X - DZ, -Math.PI / 2);
  dadoX(E_B1, Z, X - DZ, -Math.PI / 2);
  dadoX(-Z, G_DOOR - G_DW / 2, -X + DZ, Math.PI / 2);
  dadoX(G_DOOR + G_DW / 2, G_W0, -X + DZ, Math.PI / 2);
  dadoX(G_W1, Z, -X + DZ, Math.PI / 2);

  /* ---- سيراميك أبيض على حيطة المطبخ الشمالية (٠ → ٢.١٠) ---- */
  const tileMat = plateMat(512, 512, (g, cw, ch) => {
    g.fillStyle = '#f6f7f5'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#d3d8d6'; g.lineWidth = 4;
    for (let i = 0; i <= 8; i++){
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, ch); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(cw, i * 64); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 8; i++) g.fillRect(6, i * 64 + 6, 52, 10);
  });
  tileMat.map.wrapS = tileMat.map.wrapT = THREE.RepeatWrapping;
  tileMat.map.repeat.set(6, 1.1);
  plane(W - 0.02, 2.10, tileMat, 0, 1.05, -ZI + 0.008, 0);
  box(W - 0.02, 0.04, 0.03, steelBr, 0, 2.12, -ZI + 0.02, false);

  /* ---- شبابيك + سما + ستائر معدنية ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#aecfe2'); gr.addColorStop(0.55, '#dbe8ee'); gr.addColorStop(1, '#edf1ee');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.28, ch * 0.2, cw * 0.18, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.72, ch * 0.3, cw * 0.13, ch * 0.045, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(150,168,172,0.35)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.62, cw / 7 - 8, ch * 0.38);
    g.fillStyle = 'rgba(120,140,146,0.45)'; g.fillRect(0, ch * 0.6, cw, ch * 0.025);
  });
  const winZ = (z0, z1, x, side) => {
    const cz = (z0 + z1) / 2, len = z1 - z0, cy = (WY0 + WY1) / 2;
    plane(len + 0.12, WY1 - WY0 + 0.12, skyMat, x + side * 0.10, cy, cz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    plane(len, WY1 - WY0, glassMat, x - side * 0.05, cy, cz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    box(0.07, 0.07, len + 0.12, steelBr, x - side * 0.03, WY0 - 0.02, cz, false);
    box(0.07, 0.07, len + 0.12, steelBr, x - side * 0.03, WY1 + 0.02, cz, false);
    for (const zz of [z0 - 0.03, cz, z1 + 0.03]) box(0.07, WY1 - WY0 + 0.10, 0.06, steelBr, x - side * 0.03, cy, zz, false);
  };
  const winX = (x0, x1, z, side) => {
    const cx = (x0 + x1) / 2, len = x1 - x0, cy = (WY0 + WY1) / 2;
    plane(len + 0.12, WY1 - WY0 + 0.12, skyMat, cx, cy, z + side * 0.10, side > 0 ? Math.PI : 0);
    plane(len, WY1 - WY0, glassMat, cx, cy, z - side * 0.05, side > 0 ? Math.PI : 0);
    box(len + 0.12, 0.07, 0.07, steelBr, cx, WY0 - 0.02, z - side * 0.03, false);
    box(len + 0.12, 0.07, 0.07, steelBr, cx, WY1 + 0.02, z - side * 0.03, false);
    for (const xx of [x0 - 0.03, cx, x1 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, z - side * 0.03, false);
  };
  winZ(E_A0, E_A1, X, 1); winZ(E_B0, E_B1, X, 1);
  winZ(G_W0, G_W1, -X, -1);
  winX(SA0, SA1, Z, 1); winX(SB0, SB1, Z, 1);
  /* ---- باب الكافيتريا الجنوبي ---- */
  box(S_DW + 0.16, 0.08, 0.11, steelDk, S_DOOR, S_DH + 0.04, Z - 0.06, false);
  for (const sx of [-1, 1]) box(0.08, S_DH, 0.11, steelDk, S_DOOR + sx * (S_DW / 2 + 0.04), S_DH / 2, Z - 0.06, false);
  for (const fx of [-1, 1]) box(0.07, S_DH, 0.05, steelDk, S_DOOR + fx * (S_DW / 2 - 0.035), S_DH / 2, Z - 0.05, false);
  box(S_DW, 0.08, 0.05, steelDk, S_DOOR, S_DH - 0.04, Z - 0.05, false);
  box(S_DW, 0.30, 0.05, steelDk, S_DOOR, 0.15, Z - 0.05, false);
  box(S_DW - 0.14, 0.05, 0.05, steelDk, S_DOOR, 1.02, Z - 0.05, false);
  plane(S_DW - 0.14, 1.83, glassMat, S_DOOR, 1.215, Z - 0.026, Math.PI);
  box(0.60, 0.05, 0.05, chromeMat, S_DOOR, 1.02, Z - 0.10, false);
  for (const sx of [-1, 1]) box(0.05, 0.14, 0.06, chromeMat, S_DOOR + sx * 0.26, 1.02, Z - 0.085, false);
  sign('كافيتريا', 'CAFETERIA', S_DOOR, S_DH + 0.30, Z - 0.11, 1.30, '#3f6b6e', Math.PI);
  colliders.push({ x1: S_DOOR - S_DW / 2, z1: Z - 0.13, x2: S_DOOR + S_DW / 2, z2: Z + 0.13 });

  /* ---- باب مدخل الموظفين (غرب) ---- */
  box(0.11, 0.08, G_DW + 0.16, steelDk, -X + 0.06, G_DH + 0.04, G_DOOR, false);
  for (const sz of [-1, 1]) box(0.11, G_DH, 0.08, steelDk, -X + 0.06, G_DH / 2, G_DOOR + sz * (G_DW / 2 + 0.04), false);
  box(0.05, G_DH, G_DW, steelMat, -X + 0.05, G_DH / 2, G_DOOR, false);
  box(0.05, 0.04, 0.55, chromeMat, -X + 0.09, 1.00, G_DOOR, false);
  sign('مدخل الموظفين', 'STAFF ONLY', -X + 0.11, G_DH + 0.26, G_DOOR, 1.05, '#7a6a52', Math.PI / 2);
  colliders.push({ x1: -X - 0.13, z1: G_DOOR - G_DW / 2, x2: -X + 0.13, z2: G_DOOR + G_DW / 2 });

  /* ---- إضاءة سقف LED ---- */
  for (const lz of [-0.60, 1.35, 3.30])
    for (const lx of [-4.20, -1.40, 1.40, 4.20]){
      box(1.26, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
      box(1.16, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
    }
  for (const lx of [-4.00, 0.00, 4.00]){
    box(1.26, 0.035, 0.34, steelBr, lx, H - 0.018, -3.45, false);
    box(1.16, 0.02, 0.26, ledMat, lx, H - 0.036, -3.45, false);
  }

  /* ---- ٨ ترابيزات سفرة ١.٢ × ٠.٧٥ (مصدر: LaxRee LRFD-512) ---- */
  const chair = (cx, cz, ry, mat) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    const L = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    rbox(0.46, 0.06, 0.44, mat, cx, 0.45, cz, ry);
    const b = L(0, -0.20);
    rbox(0.46, 0.46, 0.05, mat, b[0], 0.71, b[1], ry);
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]){
      const w = L(lx, lz);
      box(0.04, 0.45, 0.04, steelDk, w[0], 0.225, w[1], false);
    }
    colliders.push({ x1: cx - 0.26, z1: cz - 0.26, x2: cx + 0.26, z2: cz + 0.26 });
  };
  const diningTable = (cx, cz, useB) => {
    box(1.20, 0.06, 0.75, topMat, cx, 0.72, cz, false);
    box(1.24, 0.025, 0.79, steelDk, cx, 0.687, cz, false);
    for (const [dx, dz] of [[-0.52, -0.29], [0.52, -0.29], [-0.52, 0.29], [0.52, 0.29]])
      box(0.05, 0.69, 0.05, steelDk, cx + dx, 0.345, cz + dz, false);
    box(1.10, 0.03, 0.10, steelDk, cx, 0.14, cz, false);
    colliders.push({ x1: cx - 0.62, z1: cz - 0.40, x2: cx + 0.62, z2: cz + 0.40 });
    const m = useB ? seatMat2 : seatMat;
    chair(cx - 0.32, cz - 0.63, 0, m);
    chair(cx + 0.32, cz - 0.63, 0, m);
    chair(cx - 0.32, cz + 0.63, Math.PI, m);
    chair(cx + 0.32, cz + 0.63, Math.PI, m);
    /* مناديل + كوباية + صينية */
    box(0.12, 0.11, 0.12, steelBr, cx - 0.40, 0.805, cz, false);
    for (let k = 0; k < 3; k++) box(0.09, 0.012, 0.09, paperMat, cx - 0.40, 0.76 + k * 0.014, cz, false);
    cyl(0.032, 0.032, 0.10, 10, glassMat, cx + 0.34, 0.80, cz - 0.16, 'y');
    cyl(0.032, 0.032, 0.10, 10, glassMat, cx + 0.34, 0.80, cz + 0.16, 'y');
    box(0.38, 0.02, 0.26, trayMat, cx + 0.10, 0.760, cz, false);
  };
  for (const [i, tx] of [-4.20, -1.40, 1.40, 4.20].entries()){
    diningTable(tx, -0.15, i % 2 === 0);
    diningTable(tx, 2.85, i % 2 === 1);
  }
  /* ---- محطة إرجاع الصواني عند الخروج ---- */
  const TR_X = -3.30, TR_Z = ZI - 0.34;
  box(1.70, 0.05, 0.62, steelBr, TR_X, 1.06, TR_Z, false);
  for (const [dx, dz] of [[-0.80, -0.26], [0.80, -0.26], [-0.80, 0.26], [0.80, 0.26]])
    box(0.05, 1.04, 0.05, steelDk, TR_X + dx, 0.52, TR_Z + dz, false);
  for (const yy of [0.30, 0.62]){
    box(1.62, 0.03, 0.56, steelMat, TR_X, yy, TR_Z, false);
    for (let k = 0; k < 5; k++) box(0.42, 0.022, 0.30, trayMat, TR_X - 0.56 + k * 0.28, yy + 0.03, TR_Z, false);
  }
  box(0.44, 0.34, 0.40, steelMat, TR_X + 1.02, 0.17, TR_Z, false);
  box(0.42, 0.03, 0.38, darkMat, TR_X + 1.02, 0.35, TR_Z, false);
  colliders.push({ x1: TR_X - 0.88, z1: TR_Z - 0.34, x2: TR_X + 1.26, z2: TR_Z + 0.34 });
  sign('إرجاع الصواني', 'TRAY RETURN', TR_X, 1.72, ZI - 0.03, 1.35, '#7a6a52', Math.PI);
  /* حاوية مناديل عند المحطة */
  box(0.16, 0.28, 0.12, steelBr, TR_X - 0.62, 1.22, TR_Z, false);

  /* ---- مياه + أكواب (غرب الدايننج) ---- */
  const WD_X = -XI + 0.30, WD_Z = -0.90;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xe9ecea, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.16, 0.34, darkMat, WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x7fb6cf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  box(0.03, 0.10, 0.03, chromeMat, WD_X + 0.17, 0.90, WD_Z, false);
  box(0.24, 0.05, 0.16, steelBr, WD_X + 0.10, 0.86, WD_Z, false);
  for (let k = 0; k < 4; k++) cyl(0.033, 0.028, 0.09, 10, paperMat, WD_X - 0.14, 1.10 - k * 0.05, WD_Z + 0.14, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.82, WD_Z, 0.85, '#3f6b6e', Math.PI / 2);

  /* ---- لوحة المنيو معلّقة فوق الكونتور ---- */
  const menuMat = plateMat(1024, 320, (g, cw, ch) => {
    g.fillStyle = '#26302f'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#3f6b6e'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'قائمة الكافيتريا', 40, 46, '#f4f1e6', cw - 80, cw / 2);
    const cats = ['ساخن', 'بارد', 'مشروبات', 'حلويات'];
    for (let c = 0; c < 4; c++){
      const x0 = 34 + c * 240;
      g.fillStyle = '#8fae9f'; g.fillRect(x0, 84, 208, 34);
      fitText(g, cats[c], 22, 101, '#1e2624', 190, x0 + 104);
      g.fillStyle = 'rgba(244,241,230,0.30)';
      for (let r = 0; r < 4; r++) g.fillRect(x0 + 6, 138 + r * 42, 196, 3);
    }
  });
  box(4.50, 1.20, 0.05, darkMat, -0.60, 2.46, -1.88, false);
  plane(4.36, 1.08, menuMat, -0.60, 2.46, -1.845, 0);
  for (const hx of [-2.55, 1.35]) cyl(0.012, 0.012, 0.62, 6, chromeMat, hx, 2.92, -1.90, 'y');

  /* ---- ساعة على حيطة المطبخ ---- */
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#f7f6f2'; g.beginPath(); g.arc(cw / 2, ch / 2, cw / 2 - 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#35383a'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#35383a';
    for (let k = 0; k < 12; k++){ const a = (k / 12) * Math.PI * 2; g.fillRect(cw / 2 + Math.cos(a) * 82 - 2, ch / 2 + Math.sin(a) * 82 - 2, 4, 4); }
    g.strokeStyle = '#35383a'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 + 32, ch / 2 - 36); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2, ch / 2); g.lineTo(cw / 2 - 14, ch / 2 - 64); g.stroke();
    g.fillStyle = '#b0764a'; g.beginPath(); g.arc(cw / 2, ch / 2, 6, 0, Math.PI * 2); g.fill();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.215, 26), clkMat);
  clk.position.set(4.30, 2.58, -ZI + 0.02); group.add(clk);
  cyl(0.235, 0.235, 0.02, 26, darkMat, 4.30, 2.58, -ZI + 0.005, 'y');

  /* ---- نباتات ---- */
  const plant = (px, pz, s) => {
    cyl(0.20 * s, 0.16 * s, 0.36 * s, 14, potMat, px, 0.18 * s, pz, 'y');
    cyl(0.18 * s, 0.18 * s, 0.03, 14, new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 }), px, 0.365 * s, pz, 'y');
    for (let k = 0; k < 7; k++){
      const a = (k / 7) * Math.PI * 2;
      const lf = box(0.05 * s, 0.50 * s + rnd() * 0.16 * s, 0.14 * s, k % 2 ? greenMat : greenDk,
        px + Math.cos(a) * 0.17 * s, 0.64 * s, pz + Math.sin(a) * 0.17 * s, false);
      lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
    }
    colliders.push({ x1: px - 0.24 * s, z1: pz - 0.24 * s, x2: px + 0.24 * s, z2: pz + 0.24 * s });
  };
  plant(XI - 0.55, 1.55, 1.0);
  plant(XI - 0.55, 4.05, 0.95);
  plant(-1.60, ZI - 0.40, 0.9);
  /* ---- نسيج ستيل مصنفر + خشب لامينيت للسفرة ---- */
  const brushedTex = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#b4bac0'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1100; i++){
      const y = rnd() * 256;
      const v = 150 + Math.floor(rnd() * 95);
      g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 7) + ',0.30)';
      g.fillRect(0, y, 256, 0.5 + rnd() * 1.5);
    }
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, 256, 26);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const lamTex = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#dccdae'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 170; i++){
      const y0 = rnd() * 256;
      g.strokeStyle = 'rgba(' + (176 + Math.floor(rnd() * 40)) + ',' + (156 + Math.floor(rnd() * 34)) + ',' + (120 + Math.floor(rnd() * 30)) + ',0.32)';
      g.lineWidth = 0.6 + rnd() * 1.7;
      g.beginPath(); g.moveTo(0, y0);
      g.bezierCurveTo(80, y0 + (rnd() - 0.5) * 16, 172, y0 + (rnd() - 0.5) * 16, 256, y0 + (rnd() - 0.5) * 9);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, 0, 256, 18);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const steelCounterMat = new THREE.MeshStandardMaterial({ map: brushedTex(), metalness: 0.52, roughness: 0.40 });
  topMat.map = lamTex(); topMat.needsUpdate = true;

  /* ---- كونتور تقديم طويل ٧.٢ م (ارتفاع ٠.٩٠ — مصدر Bartscher 307127: ٨٥٠–٩٠٠) ---- */
  const CZ = -2.05, CX0 = -3.60, CX1 = 3.60, CL = CX1 - CX0;
  box(CL, 0.84, 0.95, steelCounterMat, 0, 0.42, CZ, false);
  box(CL + 0.06, 0.06, 1.02, steelBr, 0, 0.870, CZ, false);
  box(CL - 0.02, 0.10, 0.06, blackMat, 0, 0.06, CZ + 0.46, false);
  for (let k = 0; k <= 6; k++){
    const px = CX0 + k * (CL / 6);
    box(0.035, 0.78, 0.02, steelDk, px, 0.45, CZ + 0.478, false);
  }
  for (const yy of [0.44, 0.72]) box(CL - 0.04, 0.02, 0.02, steelDk, 0, yy, CZ + 0.478, false);
  /* واجهة خلفية (ناحية المطبخ) */
  box(CL, 0.84, 0.02, steelDk, 0, 0.42, CZ - 0.48, false);
  colliders.push({ x1: CX0, z1: CZ - 0.51, x2: CX1, z2: CZ + 0.51 });

  /* حاجز زجاج واقي + رف عرض */
  box(CL - 0.20, 0.42, 0.012, glassMat, 0, 1.14, CZ + 0.40, false);
  box(CL - 0.20, 0.03, 0.05, steelBr, 0, 1.36, CZ + 0.40, false);
  box(CL - 0.20, 0.04, 0.50, steelBr, 0, 1.48, CZ - 0.06, false);
  box(CL - 0.20, 0.34, 0.012, glassMat, 0, 1.66, CZ + 0.19, false);
  box(CL - 0.20, 0.03, 0.05, steelBr, 0, 1.84, CZ + 0.19, false);
  box(CL - 0.20, 0.38, 0.02, steelMat, 0, 1.66, CZ - 0.30, false);
  for (let k = 0; k < 12; k++) cyl(0.055, 0.045, 0.045, 10, paperMat, CX0 + 0.40 + k * 0.55, 1.53, CZ - 0.06, 'y');
  for (let k = 0; k < 8; k++) cyl(0.012, 0.012, 0.50, 6, chromeMat, CX0 + 0.30 + k * 0.94, 1.16, CZ + 0.40, 'y');

  /* وحدات عرض دافية (٢) */
  const hotCase = (hx) => {
    box(0.90, 0.10, 0.56, steelBr, hx, 0.95, CZ - 0.10, false);
    box(0.90, 0.06, 0.56, steelDk, hx, 1.44, CZ - 0.10, false);
    box(0.86, 0.36, 0.012, ledWarm, hx, 1.24, CZ - 0.29, false);
    box(0.86, 0.44, 0.012, glassMat, hx, 1.20, CZ + 0.17, false);
    box(0.012, 0.44, 0.54, glassMat, hx - 0.44, 1.20, CZ - 0.10, false);
    box(0.012, 0.44, 0.54, glassMat, hx + 0.44, 1.20, CZ - 0.10, false);
    box(0.80, 0.02, 0.06, ledWarm, hx, 1.40, CZ + 0.14, false);
    for (const fx of [-0.24, 0, 0.24]){
      box(0.20, 0.06, 0.34, foodMat, hx + fx, 1.03, CZ - 0.10, false);
      box(0.22, 0.02, 0.36, steelBr, hx + fx, 0.995, CZ - 0.10, false);
    }
    colliders.push({ x1: hx - 0.46, z1: CZ - 0.40, x2: hx + 0.46, z2: CZ + 0.19 });
  };
  hotCase(-1.90); hotCase(-0.60);

  /* صواني مركومة + كاشير + مناديل و أدوات */
  for (const [sx, sy] of [[2.60, 0], [2.94, 0]]){
    for (let k = 0; k < 7; k++) box(0.34, 0.018, 0.26, trayMat, sx, 0.91 + k * 0.024, CZ - 0.02, false);
  }
  box(0.30, 0.16, 0.28, darkMat, -3.10, 0.98, CZ - 0.10, false);
  box(0.26, 0.02, 0.24, steelBr, -3.10, 1.06, CZ - 0.10, false);
  box(0.02, 0.16, 0.20, darkMat, -3.10, 1.18, CZ - 0.16, false);
  box(0.13, 0.10, 0.13, steelBr, 1.55, 0.95, CZ + 0.16, false);
  for (let k = 0; k < 4; k++) box(0.10, 0.012, 0.10, paperMat, 1.55, 0.90 + k * 0.014, CZ + 0.16, false);
  for (let k = 0; k < 6; k++) box(0.014, 0.012, 0.18, chromeMat, 1.85 + k * 0.03, 0.91, CZ + 0.14, false);
  /* محطة بهارات/أكياس */
  for (const [bx, bc] of [[3.30, 0xd8cfae], [3.42, 0xc9b58a], [3.54, 0xded6c4]]){
    box(0.09, 0.16, 0.09, new THREE.MeshStandardMaterial({ color: bc, roughness: 0.8 }), bx, 0.98, CZ + 0.10, false);
    box(0.05, 0.03, 0.05, steelDk, bx, 1.07, CZ + 0.10, false);
  }
  /* ---- مطبخ مفتوح: حوض صناعي ١.٥ × ٠.٧ (Bartscher 700) ---- */
  const KZ = -4.03;
  const legs4 = (cx, cz, w, d, h, mat) => {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      box(0.05, h, 0.05, mat, cx + dx * (w / 2 - 0.05), h / 2, cz + dz * (d / 2 - 0.05), false);
  };
  box(1.50, 0.05, 0.70, steelBr, -5.05, 0.895, KZ, false);
  box(1.50, 0.05, 0.04, steelDk, -5.05, 0.895, KZ + 0.35, false);
  for (const bx of [-5.38, -4.72]){
    box(0.56, 0.22, 0.52, steelDk, bx, 0.775, KZ, false);
    box(0.50, 0.19, 0.46, new THREE.MeshStandardMaterial({ color: 0x6f767a, metalness: 0.5, roughness: 0.3 }), bx, 0.79, KZ, false);
  }
  legs4(-5.05, KZ, 1.50, 0.70, 0.87, steelDk);
  box(1.50, 0.16, 0.03, steelBr, -5.05, 1.00, KZ - 0.34, false);
  cyl(0.022, 0.022, 0.42, 8, chromeMat, -5.05, 1.20, KZ - 0.28, 'y');
  cyl(0.018, 0.018, 0.26, 8, chromeMat, -5.05, 1.40, KZ - 0.18, 'z');
  colliders.push({ x1: -5.82, z1: KZ - 0.37, x2: -4.28, z2: KZ + 0.37 });

  /* ---- رفوف أطباق ---- */
  const DS_X = -3.45, DS_Z = -4.10;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    box(0.05, 1.78, 0.05, steelDk, DS_X + dx * 0.53, 0.89, DS_Z + dz * 0.25, false);
  for (let k = 0; k < 4; k++) box(1.10, 0.03, 0.55, steelBr, DS_X, 0.22 + k * 0.52, DS_Z, false);
  for (let k = 0; k < 3; k++){
    box(0.42, 0.13, 0.42, rackMat, DS_X - 0.28, 0.30 + k * 0.52, DS_Z, false);
    for (let p = 0; p < 3; p++) cyl(0.15, 0.15, 0.05, 14, paperMat, DS_X + 0.30, 0.255 + k * 0.52 + p * 0.05, DS_Z, 'y');
  }
  cyl(0.15, 0.15, 0.05, 14, paperMat, DS_X + 0.30, 1.79, DS_Z, 'y');
  colliders.push({ x1: DS_X - 0.58, z1: DS_Z - 0.30, x2: DS_X + 0.58, z2: DS_Z + 0.30 });

  /* ---- ترابيزتين تحضير ١.٢ × ٠.٧ (Bartscher 307127: ١٢٠٠ × ٧٠٠ × ٨٥٠) ---- */
  const prepTable = (px, veg) => {
    box(1.20, 0.05, 0.70, steelBr, px, 0.825, KZ, false);
    legs4(px, KZ, 1.20, 0.70, 0.80, steelDk);
    box(1.14, 0.03, 0.64, steelMat, px, 0.22, KZ, false);
    box(0.50, 0.03, 0.34, new THREE.MeshStandardMaterial({ color: 0xe6ddc8, roughness: 0.85 }), px - 0.24, 0.865, KZ + 0.02, false);
    if (veg){
      box(0.40, 0.05, 0.28, trayMat, px + 0.28, 0.875, KZ, false);
      for (let k = 0; k < 6; k++) box(0.07, 0.05, 0.07, new THREE.MeshStandardMaterial({ color: k % 2 ? 0x7d8f52 : 0xa8734a, roughness: 0.9 }), px + 0.14 + (k % 3) * 0.10, 0.905, KZ - 0.06 + Math.floor(k / 3) * 0.12, false);
    } else {
      cyl(0.16, 0.13, 0.12, 16, steelBr, px + 0.30, 0.90, KZ, 'y');
      box(0.02, 0.02, 0.22, chromeMat, px - 0.02, 0.855, KZ + 0.22, false);
    }
    colliders.push({ x1: px - 0.62, z1: KZ - 0.37, x2: px + 0.62, z2: KZ + 0.37 });
  };
  prepTable(-2.10, false); prepTable(-0.75, true);

  /* ---- أفران مركّبة ---- */
  const OV_X = 0.55, OV_Z = -3.98;
  box(0.90, 1.62, 0.78, ovenMat, OV_X, 0.83, OV_Z, false);
  for (const oy of [0.52, 1.26]){
    box(0.78, 0.60, 0.03, steelBr, OV_X, oy, OV_Z + 0.40, false);
    box(0.66, 0.36, 0.02, blackMat, OV_X, oy - 0.06, OV_Z + 0.415, false);
    cyl(0.014, 0.014, 0.62, 6, chromeMat, OV_X, oy + 0.26, OV_Z + 0.44, 'x');
    for (const hx of [-0.26, 0.26]) box(0.03, 0.09, 0.04, chromeMat, OV_X + hx, oy + 0.26, OV_Z + 0.42, false);
  }
  box(0.78, 0.14, 0.03, darkMat, OV_X, 1.60, OV_Z + 0.40, false);
  for (const kx of [-0.22, 0, 0.22]) cyl(0.035, 0.035, 0.03, 10, chromeMat, OV_X + kx, 1.60, OV_Z + 0.43, 'z');
  legs4(OV_X, OV_Z, 0.86, 0.74, 0.12, steelDk);
  colliders.push({ x1: OV_X - 0.47, z1: OV_Z - 0.42, x2: OV_X + 0.47, z2: OV_Z + 0.44 });

  /* ---- تلاجة تجارية ٧٤٠ × ٨٣٠ × ٢٠١٠ (Trufrost GN 740 TNM) ---- */
  const FR_X = 1.58, FR_Z = -3.97;
  box(0.74, 1.70, 0.83, steelMat, FR_X, 0.85, FR_Z, false);
  box(0.74, 0.31, 0.83, steelDk, FR_X, 1.855, FR_Z, false);
  for (const dx of [-0.185, 0.185]){
    box(0.35, 1.56, 0.03, steelBr, FR_X + dx, 0.80, FR_Z + 0.425, false);
    cyl(0.014, 0.014, 0.34, 6, chromeMat, FR_X + dx + (dx < 0 ? 0.14 : -0.14), 0.92, FR_Z + 0.45, 'y');
    for (const hy of [-0.12, 0.12]) box(0.02, 0.02, 0.05, chromeMat, FR_X + dx + (dx < 0 ? 0.14 : -0.14), 0.92 + hy, FR_Z + 0.435, false);
  }
  box(0.60, 0.20, 0.02, darkMat, FR_X, 1.90, FR_Z + 0.425, false);
  for (let k = 0; k < 5; k++) box(0.52, 0.015, 0.02, steelBr, FR_X, 1.83 + k * 0.035, FR_Z + 0.44, false);
  colliders.push({ x1: FR_X - 0.40, z1: FR_Z - 0.44, x2: FR_X + 0.40, z2: FR_Z + 0.44 });

  /* ---- دواليب ستيل ---- */
  const CB_X = 2.95, CB_Z = -4.06;
  box(1.60, 1.88, 0.65, steelMat, CB_X, 0.94, CB_Z, false);
  box(1.64, 0.04, 0.68, steelBr, CB_X, 1.90, CB_Z, false);
  for (const dx of [-0.60, -0.20, 0.20, 0.60]){
    box(0.37, 1.72, 0.025, steelBr, CB_X + dx, 0.94, CB_Z + 0.335, false);
    box(0.02, 0.16, 0.03, chromeMat, CB_X + dx + 0.14, 1.30, CB_Z + 0.36, false);
  }
  colliders.push({ x1: CB_X - 0.82, z1: CB_Z - 0.34, x2: CB_X + 0.82, z2: CB_Z + 0.34 });

  /* ---- رفوف مخزن ---- */
  const ST_X = 4.42, ST_Z = -4.10;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    box(0.05, 1.85, 0.05, steelDk, ST_X + dx * 0.58, 0.925, ST_Z + dz * 0.25, false);
  for (let k = 0; k < 5; k++) box(1.20, 0.03, 0.55, steelBr, ST_X, 0.20 + k * 0.42, ST_Z, false);
  for (let k = 0; k < 4; k++){
    for (let j = 0; j < 3; j++){
      const bw = 0.18 + rnd() * 0.08, bh = 0.16 + rnd() * 0.10;
      box(bw, bh, 0.24, new THREE.MeshStandardMaterial({ color: [0xc9bda2, 0xb9a888, 0xd6cdb8][(k + j) % 3], roughness: 0.9 }),
        ST_X - 0.40 + j * 0.36, 0.235 + k * 0.42 + bh / 2, ST_Z + 0.02, false);
    }
  }
  colliders.push({ x1: ST_X - 0.63, z1: ST_Z - 0.30, x2: ST_X + 0.63, z2: ST_Z + 0.30 });

  /* ---- عربة خدمة ---- */
  const TL_X = 5.50, TL_Z = -3.15;
  for (let k = 0; k < 3; k++) box(0.82, 0.03, 0.46, steelBr, TL_X, 0.28 + k * 0.36, TL_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    box(0.03, 1.00, 0.03, steelDk, TL_X + dx * 0.38, 0.50, TL_Z + dz * 0.20, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.05, 0.05, 0.05, 10, blackMat, TL_X + dx * 0.38, 0.06, TL_Z + dz * 0.20, 'z');
  box(0.82, 0.03, 0.03, steelDk, TL_X, 1.02, TL_Z - 0.21, false);
  for (let k = 0; k < 4; k++) box(0.30, 0.03, 0.24, trayMat, TL_X - 0.22 + (k % 2) * 0.44, 0.305 + Math.floor(k / 2) * 0.36, TL_Z, false);
  colliders.push({ x1: TL_X - 0.44, z1: TL_Z - 0.26, x2: TL_X + 0.44, z2: TL_Z + 0.26 });

  /* ---- شفاط فوق الأفران + حاجز حماية ---- */
  box(1.60, 0.09, 1.05, steelBr, OV_X, 2.42, -3.92, false);
  box(0.52, 0.74, 0.52, steelMat, OV_X, 2.83, -3.92, false);
  box(1.60, 0.26, 0.03, steelMat, OV_X, 2.28, -3.40, false);
  box(0.03, 0.26, 1.05, steelMat, OV_X - 0.79, 2.28, -3.92, false);
  box(0.03, 0.26, 1.05, steelMat, OV_X + 0.79, 2.28, -3.92, false);
  box(0.70, 0.03, 0.30, ledWarm, OV_X, 2.37, -3.92, false);
  /* حاجز ستيل يفصل المطبخ عن صالة الأكل فوق الكونتور */
  /* ---- تجهيزات على حيطة المطبخ ---- */
  box(0.24, 0.30, 0.14, paperMat, -4.55, 1.34, -ZI + 0.09, false);
  box(0.26, 0.02, 0.15, steelBr, -4.55, 1.50, -ZI + 0.09, false);
  box(0.12, 0.20, 0.10, new THREE.MeshStandardMaterial({ color: 0xdfe4e6, roughness: 0.5 }), -4.30, 1.20, -ZI + 0.07, false);
  box(0.40, 0.03, 0.05, steelDk, -0.05, 1.55, -ZI + 0.05, false);
  for (let k = 0; k < 4; k++) box(0.02, 0.30, 0.02, steelBr, -0.20 + k * 0.10, 1.42, -ZI + 0.055, false);
  box(1.10, 0.04, 0.28, steelBr, -2.60, 1.72, -ZI + 0.16, false);
  for (const [px2, r2] of [[-2.95, 0.13], [-2.62, 0.11], [-2.30, 0.14]]){
    cyl(r2, r2 * 0.85, 0.16, 14, steelMat, px2, 1.82, -ZI + 0.16, 'y');
    cyl(r2 * 0.9, r2 * 0.9, 0.02, 14, steelBr, px2, 1.90, -ZI + 0.16, 'y');
  }
  /* طفاية حريق + سلة مطبخ */
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xa8392f, roughness: 0.7 }), 5.90, 0.24, -3.60, 'y');
  box(0.34, 0.44, 0.34, steelDk, -5.90, 0.22, -2.75, true);

  /* ---- إضاءة ---- */
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff4e4, 0.60, 13, -3.2, 2.92, 1.40);
  P(0xfff4e4, 0.60, 13, 3.2, 2.92, 1.40);
  P(0xfff8ec, 0.36, 11, 0.0, 2.95, -1.35);
  P(0xfff8ec, 0.50, 11, 0.0, 2.88, -3.60);
  const amb = new THREE.AmbientLight(0xf3f0e8, 0.66); scene.add(amb); lights.push(amb);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'cafeteria', cleanScene: true, fog: { color: 0xdfe2e0, density: 0 }, spawn: { x: -4.60, z: 3.70, yaw: -0.78, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'cafeteria', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #29 غرفة تبديل الملابس (اللوكر) ============ */
async function buildLocker({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xe4e2dc);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 6.0, D = 5.0, H = 2.8, T = 0.16;
  const X = W / 2, Z = D / 2;                 // 3 , 2.5
  const XI = X - T / 2, ZI = Z - T / 2;       // 2.92 , 2.42
  let seed = 9173;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.95 });
  const beigeMat  = new THREE.MeshStandardMaterial({ color: 0xd6c7aa, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xefede7, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xb0b6bb, metalness: 0.55, roughness: 0.4 });
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x9fb0bd, metalness: 0.42, roughness: 0.45 });
  const lockerDk  = new THREE.MeshStandardMaterial({ color: 0x8a99a6, metalness: 0.42, roughness: 0.45 });
  const doorMat   = new THREE.MeshStandardMaterial({ color: 0x7f95a6, metalness: 0.40, roughness: 0.42 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xd2d7db, metalness: 0.7, roughness: 0.28 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe9edef, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x35383a, roughness: 0.72 });
  const oakMat    = new THREE.MeshStandardMaterial({ color: 0xc0a172, roughness: 0.7 });
  const oakDk     = new THREE.MeshStandardMaterial({ color: 0x9c7c53, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xc9dfe6, transparent: true, opacity: 0.28, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7ea, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x557a4e, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x3c5c39, roughness: 0.85 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b3b0a6'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#4f6b64'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#2f3330', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#69736c', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل رمادي فاتح + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#b9bab6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++){
      const v = 160 + Math.floor(rnd() * 60);
      g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',0.5)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.6 + rnd() * 1.6, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(140,142,138,0.55)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.0, D / 2.0);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.6, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات: باب جنوب + شباك علوي شرق ---- */
  const D_X = 1.90, D_W = 0.95, D_H = 2.10;
  const WIN0 = -1.90, WIN1 = -0.50, WY0 = 2.00, WY1 = 2.50;
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallZ(-X, X, -Z);
  wallX(-Z, Z, -X);
  wallX(-Z, WIN0, X); wallX(WIN1, Z, X);
  box(T, WY0, WIN1 - WIN0, wallWhite, X, WY0 / 2, (WIN0 + WIN1) / 2, false);
  box(T, H - WY1, WIN1 - WIN0, wallWhite, X, WY1 + (H - WY1) / 2, (WIN0 + WIN1) / 2, false);
  wallZ(-X, D_X - D_W / 2, Z);
  wallZ(D_X + D_W / 2, X, Z);
  box(D_W, H - D_H, T, wallWhite, D_X, D_H + (H - D_H) / 2, Z, false);

  /* ---- شريط بيج سفلي ---- */
  const BH = 1.05, DZ = T / 2 + 0.009;
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, beigeMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, beigeMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  dadoZ(-X, D_X - D_W / 2, Z - DZ, Math.PI);
  dadoZ(D_X + D_W / 2, X, Z - DZ, Math.PI);
  dadoX(-Z, Z, X - DZ, -Math.PI / 2);
  dadoX(-Z, Z, -X + DZ, Math.PI / 2);

  /* ---- باب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.6 }), D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.22, 0.52, 0.02, new THREE.MeshStandardMaterial({ color: 0x8b959a, roughness: 0.5 }), D_X, 1.45, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('غرفة تبديل الملابس', 'LOCKER ROOM', D_X, D_H + 0.30, Z - 0.11, 1.45, '#3f6b6e', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });

  /* ---- شباك علوي (زجاج مصنفر) ---- */
  const frostMat = new THREE.MeshStandardMaterial({ color: 0xdfeaf0, transparent: true, opacity: 0.62, roughness: 0.5 });
  plane(WIN1 - WIN0 + 0.10, WY1 - WY0 + 0.10, plateMat(256, 192, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#d6e6ee'); gr.addColorStop(1, '#eef4f4');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  }), X + 0.09, (WY0 + WY1) / 2, (WIN0 + WIN1) / 2, -Math.PI / 2);
  plane(WIN1 - WIN0, WY1 - WY0, frostMat, X - 0.05, (WY0 + WY1) / 2, (WIN0 + WIN1) / 2, -Math.PI / 2);
  for (const zz of [WIN0 - 0.03, (WIN0 + WIN1) / 2, WIN1 + 0.03]) box(0.06, WY1 - WY0 + 0.08, 0.05, steelBr, X - 0.03, (WY0 + WY1) / 2, zz, false);
  box(0.07, 0.06, WIN1 - WIN0 + 0.10, steelBr, X - 0.03, WY0 - 0.02, (WIN0 + WIN1) / 2, false);
  box(0.07, 0.06, WIN1 - WIN0 + 0.10, steelBr, X - 0.03, WY1 + 0.02, (WIN0 + WIN1) / 2, false);
  /* ---- بنك خزائن ستيل: ٨ أعمدة × ٤ أبواب (مصدر: 1800 × 300 × 450 مم) ---- */
  const COLS = 8, CW = 0.30, CH = 1.80, CD = 0.45;
  const numTex = (start) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 768);
    const pw = 1024 / COLS;
    for (let col = 0; col < COLS; col++){
      for (let r = 0; r < 4; r++){
        const px = col * pw + pw * 0.56, py = 768 - ((0.285 + r * 0.45) / 1.80) * 768 - 768 * 0.055;
        g.fillStyle = '#eef1f0';
        g.fillRect(px - 17, py - 11, 34, 22);
        g.strokeStyle = '#9aa6ad'; g.lineWidth = 2; g.strokeRect(px - 17, py - 11, 34, 22);
        g.fillStyle = '#2f3a40'; g.font = 'bold 17px "Tahoma",sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(start + col * 4 + (3 - r)), px, py + 1);
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const lockerBank = (cx, frontZ, dir, start) => {
    const w = COLS * CW, bodyZ = frontZ - dir * CD / 2;
    box(w, CH, CD, lockerMat, cx, 0.96, bodyZ, false);
    colliders.push({ x1: cx - w/2, z1: Math.min(bodyZ - CD/2, frontZ), x2: cx + w/2, z2: Math.max(bodyZ + CD/2, frontZ) });
    box(w + 0.03, 0.06, CD + 0.02, lockerDk, cx, 1.89, bodyZ, false);
    box(w + 0.03, 0.06, CD + 0.02, darkMat, cx, 0.03, bodyZ, false);
    for (let c = 0; c < COLS; c++){
      const dx = cx - w/2 + CW/2 + c * CW;
      for (let r = 0; r < 4; r++){
        const dy = 0.285 + r * 0.45;
        box(CW - 0.02, 0.43, 0.02, doorMat, dx, dy, frontZ + dir * 0.012, false);
        box(0.02, 0.09, 0.03, chromeMat, dx + 0.095, dy + 0.01, frontZ + dir * 0.030, false);
        box(0.13, 0.012, 0.012, darkMat, dx - 0.045, dy + 0.165, frontZ + dir * 0.024, false);
        box(0.13, 0.012, 0.012, darkMat, dx - 0.045, dy + 0.135, frontZ + dir * 0.024, false);
      }
    }
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(w, CH), new THREE.MeshStandardMaterial({ map: numTex(start), transparent: true, roughness: 0.8 }));
    nm.position.set(cx, 0.96, frontZ + dir * 0.026);
    if (dir < 0) nm.rotation.y = Math.PI;
    group.add(nm);
  };
  lockerBank(-1.20, -ZI + CD, 1, 1);        // حيطة الشمال
  lockerBank(-1.20, ZI - CD, -1, 33);       // حيطة الجنوب

  /* ---- دكة خشب مشرّحة (٤٥٠ مم ارتفاع × ٤٥٠ عمق — Sport England) ---- */
  const bench = (cx, cz) => {
    for (let k = 0; k < 5; k++) box(2.00, 0.05, 0.075, oakMat, cx, 0.45, cz - 0.16 + k * 0.08, false);
    box(2.00, 0.06, 0.05, oakDk, cx, 0.41, cz - 0.21, false);
    box(2.00, 0.06, 0.05, oakDk, cx, 0.41, cz + 0.21, false);
    for (const dx of [-0.88, 0.88]){
      box(0.06, 0.40, 0.42, steelMat, cx + dx, 0.20, cz, false);
      box(0.10, 0.03, 0.46, steelDk2(), cx + dx, 0.015, cz, false);
    }
    colliders.push({ x1: cx - 1.00, z1: cz - 0.24, x2: cx + 1.00, z2: cz + 0.24 });
  };
  const steelDk2 = () => steelMat;
  bench(-1.20, -1.05);
  bench(-1.20, 1.05);

  /* ---- مراية طولية ---- */
  const mirrorMat = plateMat(300, 620, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, cw * 0.6, ch);
    gr.addColorStop(0, '#e9eff1'); gr.addColorStop(0.45, '#cfd9dc'); gr.addColorStop(1, '#dde5e7');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.moveTo(0, ch * 0.2); g.lineTo(cw * 0.5, 0); g.lineTo(cw * 0.5, ch * 0.55); g.lineTo(0, ch * 0.8); g.fill();
    g.fillStyle = 'rgba(150,165,170,0.25)'; g.fillRect(0, ch * 0.72, cw, ch * 0.28);
  });
  box(0.06, 1.76, 0.80, steelBr, XI - 0.03, 1.18, 0.95, false);
  plane(0.70, 1.66, mirrorMat, XI - 0.065, 1.18, 0.95, -Math.PI / 2);

  /* ---- علاقة هدوم (حيطة الغرب) ---- */
  box(0.05, 0.06, 1.40, steelBr, -XI + 0.04, 1.68, 0.60, false);
  for (let k = 0; k < 6; k++){
    const hz = 0.60 - 0.60 + k * 0.24;
    cyl(0.014, 0.014, 0.16, 8, chromeMat, -XI + 0.12, 1.60, hz, 'x');
    box(0.03, 0.03, 0.03, chromeMat, -XI + 0.21, 1.66, hz, false);
  }

  /* ---- رف جزمة + سلة + نبات + كرسي ---- */
  const SR_X = 2.42, SR_Z = -1.60;
  for (let k = 0; k < 3; k++) box(0.82, 0.03, 0.34, steelBr, SR_X, 0.16 + k * 0.19, SR_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    box(0.03, 0.56, 0.03, steelMat, SR_X + dx * 0.38, 0.28, SR_Z + dz * 0.15, false);
  for (const [sx, sz] of [[-0.22, 0.02], [0.16, -0.03]]){
    box(0.20, 0.08, 0.11, new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.85 }), SR_X + sx, 0.215, SR_Z + sz, false);
    box(0.20, 0.07, 0.11, new THREE.MeshStandardMaterial({ color: 0x2f3336, roughness: 0.85 }), SR_X + sx, 0.30, SR_Z + sz, false);
  }
  colliders.push({ x1: SR_X - 0.44, z1: SR_Z - 0.20, x2: SR_X + 0.44, z2: SR_Z + 0.20 });
  cyl(0.15, 0.12, 0.52, 14, new THREE.MeshStandardMaterial({ color: 0x8d8677, roughness: 0.9 }), 2.55, 0.26, 0.10, 'y');
  cyl(0.18, 0.15, 0.38, 14, potMat, -2.60, 0.19, -0.60, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, -2.60 + Math.cos(a) * 0.17, 0.66, -0.60 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: -2.84, z1: -0.84, x2: -2.36, z2: -0.36 });

  /* ---- إضاءة ---- */
  for (const lx of [-1.0, 1.0]) for (const lz of [-1.0, 1.0]){
    box(1.20, 0.035, 0.32, steelBr, lx, H - 0.018, lz, false);
    box(1.10, 0.02, 0.24, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff6e8, 0.55, 8, -1.0, 2.50, 0.0);
  P(0xfff6e8, 0.55, 8, 1.0, 2.50, 0.0);
  const amb = new THREE.AmbientLight(0xf3efe6, 0.70); scene.add(amb); lights.push(amb);

  /* ---- دمج ---- */
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'locker', cleanScene: true, fog: { color: 0xe4e2dc, density: 0 }, spawn: { x: 1.90, z: 1.90, yaw: 0.72, pitch: -0.04 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'locker', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #30 عنبر ١ ============ */
async function buildWard1({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xe3e6e2);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;                 // 9 , 6
  const XI = X - T / 2, ZI = Z - T / 2;       // 8.91 , 5.91
  let seed = 6023;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf3f2ec, roughness: 0.95 });
  const sageMat   = new THREE.MeshStandardMaterial({ color: 0xc3cdbd, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xefeee8, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc6ccd0, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xdfe3e5, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe9edef, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x35383a, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xe6e8e4, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xf7f8f5, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xfbfcf9, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0xa9bcc6, roughness: 0.95 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0xb8a68a, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xc9dfe6, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8ee, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x557a4e, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x3c5c39, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b3b0a6'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#4f6b64'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#2f3330', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#69736c', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#b9c0bb'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 160 + Math.floor(rnd() * 55);
      g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + v + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(146,154,148,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات ---- */
  const D_X = -8.10, D_W = 0.95, D_H = 2.10;          // باب العنبر جنوب
  const WC_Z = 4.60, WC_W = 0.90, WC_H = 2.05;        // باب دورة المياه شمال
  const WIN = [-3.60, 0.00, 3.60], WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  /* شمال: ٣ شبابيك + باب دورة المياه */
  const nSegs = [[-X, WIN[0] - WINW/2], [WIN[0] + WINW/2, WIN[1] - WINW/2], [WIN[1] + WINW/2, WIN[2] - WINW/2], [WIN[2] + WINW/2, X]];
  for (const [a, b] of nSegs) wallZ(a, b, -Z);
  for (const wx of WIN){
    box(WINW, WY0, T, wallWhite, wx, WY0 / 2, -Z, false);
    box(WINW, H - WY1, T, wallWhite, wx, WY1 + (H - WY1) / 2, -Z, false);
    colliders.push({ x1: wx - WINW/2, z1: -Z - T/2, x2: wx + WINW/2, z2: -Z + T/2 });
  }
  /* جنوب: باب العنبر + ٣ شبابيك */
  wallZ(-X, D_X - D_W/2, Z); wallZ(D_X + D_W/2, WIN[0] - WINW/2, Z);
  for (const [a, b] of [[WIN[0] + WINW/2, WIN[1] - WINW/2], [WIN[1] + WINW/2, WIN[2] - WINW/2], [WIN[2] + WINW/2, X]]) wallZ(a, b, Z);
  box(D_W, H - D_H, T, wallWhite, D_X, D_H + (H - D_H) / 2, Z, false);
  for (const wx of WIN){
    box(WINW, WY0, T, wallWhite, wx, WY0 / 2, Z, false);
    box(WINW, H - WY1, T, wallWhite, wx, WY1 + (H - WY1) / 2, Z, false);
    colliders.push({ x1: wx - WINW/2, z1: Z - T/2, x2: wx + WINW/2, z2: Z + T/2 });
  }
  /* شرق: باب دورة المياه */
  wallX(-Z, WC_Z - WC_W/2, X); wallX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallX(-Z, Z, -X);

  /* ---- شريط سيج الأخضر السفلي ---- */
  const BH = 1.05, DZ = T / 2 + 0.009;
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, sageMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, sageMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  dadoZ(-X, WIN[0] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[0] + WINW/2, WIN[1] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[1] + WINW/2, WIN[2] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[2] + WINW/2, X, -ZI + 0.01, 0);
  dadoZ(-X, D_X - D_W/2, ZI - 0.01, Math.PI);
  dadoZ(D_X + D_W/2, WIN[0] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[0] + WINW/2, WIN[1] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[1] + WINW/2, WIN[2] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[2] + WINW/2, X, ZI - 0.01, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#aecfe2'); gr.addColorStop(0.55, '#dbe8ee'); gr.addColorStop(1, '#eef2ee');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(150,168,172,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(120,140,146,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    /* ستارة قماش مسحوبة على الجنب */
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of WIN){ winAt(wx, -Z, -1); winAt(wx, Z, 1); }

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ١', 'WARD 1', D_X, D_H + 0.30, Z - 0.11, 1.20, '#4f6b64', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  /* باب دورة المياه (شرق) */
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#4f6b64', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- سرير (٩٠ × ٢٠٠ سم قاعدته) + كابينة + ترابيزة + كرسي + ستارة (Rail 2100 مم) ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    /* كابينة */
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    /* ترابيزة فوق السرير */
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    /* كرسي زائر */
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    /* ستارة خصوصية: سكة ٢١٠٠ مم + قماش */
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    /* مضخة محاليل */
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xdfe9ef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  for (const bx of [-5.4, -1.8, 1.8, 5.4]){ bed(bx, -1); bed(bx, 1); }

  /* ---- ديسك التمريض (شرق) ---- */
  const NS_X = 7.30;
  box(0.78, 0.05, 3.20, woodMat, NS_X, 0.76, 0, false);
  box(0.72, 0.72, 3.10, woodDk, NS_X - 0.02, 0.38, 0, false);
  box(0.80, 0.04, 3.24, steelBr, NS_X, 0.80, 0, false);
  colliders.push({ x1: NS_X - 0.42, z1: -1.62, x2: NS_X + 0.42, z2: 1.62 });
  box(0.44, 0.02, 0.30, darkMat, NS_X - 0.10, 0.83, -0.70, false);
  box(0.03, 0.30, 0.34, darkMat, NS_X - 0.10, 0.98, -0.70, false);
  plane(0.30, 0.24, plateMat(300, 240, (g, cw, ch) => {
    g.fillStyle = '#eef3f2'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#bcd3cf'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#cfdcd8' : '#dbe6e2'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), NS_X - 0.117, 0.98, -0.70, -Math.PI / 2);
  box(0.36, 0.02, 0.14, darkMat, NS_X - 0.08, 0.815, -0.05, false);
  box(0.18, 0.06, 0.16, darkMat, NS_X - 0.06, 0.815, 0.75, false);
  cyl(0.030, 0.030, 0.042, 8, castorMat, NS_X - 0.06, 0.85, 0.75, 'y');
  box(0.26, 0.02, 0.34, paperMat, NS_X - 0.06, 0.815, 1.20, false);
  box(0.26, 0.10, 0.34, steelBr, NS_X - 0.06, 0.865, 1.20, false);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(8.30, -0.60, Math.PI / 2); nchair(8.30, 0.70, Math.PI / 2);
  /* خزانة أدوية + لوحة + ساعة على الحيطة الشرقية */
  box(0.34, 1.30, 1.60, frameMat, XI - 0.18, 1.60, -0.60, false);
  for (const dz of [-0.54, 0, 0.54]){ box(0.02, 1.20, 0.50, glassMat, XI - 0.36, 1.60, -0.60 + dz, false); box(0.03, 0.10, 0.02, chromeMat, XI - 0.38, 1.60, -0.60 + dz + 0.20, false); }
  sign('غرفة الأدوية', 'MEDICINES', XI - 0.36, 2.36, -0.60, 1.05, '#4f6b64', -Math.PI / 2);
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#f8f7f3'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#35383a'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#35383a';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#35383a'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 2.10); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 2.10, 'x');

  /* ---- ركن الجلوس + عربة بياضات + عربة أدوية + مياه + نبات ---- */
  const lowChair = (cx, cz, ry) => {
    box(0.46, 0.06, 0.44, blanketMat, cx, 0.45, cz, false);
    rbox(0.46, 0.46, 0.06, blanketMat, cx + 0.22 * Math.sin(ry), 0.70, cz + 0.22 * Math.cos(ry), ry);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, cx + dx * 0.18, 0.21, cz + dz * 0.17, false);
    colliders.push({ x1: cx - 0.25, z1: cz - 0.25, x2: cx + 0.25, z2: cz + 0.25 });
  };
  lowChair(-6.60, -2.30, Math.PI); lowChair(-5.60, -2.30, Math.PI * 0.85);
  cyl(0.42, 0.42, 0.05, 22, woodMat, -6.10, 0.52, -1.55, 'y');
  cyl(0.05, 0.06, 0.50, 10, steelMat, -6.10, 0.25, -1.55, 'y');
  cyl(0.24, 0.26, 0.03, 18, steelMat, -6.10, 0.02, -1.55, 'y');
  box(0.22, 0.10, 0.16, paperMat, -6.24, 0.60, -1.55, false);
  for (const bx of [-6.02, -6.16]) cyl(0.032, 0.032, 0.10, 10, glassMat, bx, 0.60, -1.48, 'y');
  colliders.push({ x1: -6.56, z1: -2.01, x2: -5.64, z2: -1.09 });
  /* عربة بياضات */
  const LN_X = -2.60, LN_Z = -1.85;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  /* عربة أدوية */
  const MD_X = 3.40, MD_Z = 1.80;
  box(0.56, 0.72, 0.44, frameMat, MD_X, 0.40, MD_Z, false);
  for (let k = 0; k < 4; k++){
    box(0.50, 0.14, 0.02, steelBr, MD_X, 0.20 + k * 0.17, MD_Z + 0.225, false);
    box(0.10, 0.02, 0.03, chromeMat, MD_X, 0.20 + k * 0.17, MD_Z + 0.245, false);
  }
  box(0.56, 0.04, 0.44, steelBr, MD_X, 0.78, MD_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, MD_X + dx * 0.22, 0.05, MD_Z + dz * 0.16, 'z');
  colliders.push({ x1: MD_X - 0.30, z1: MD_Z - 0.25, x2: MD_X + 0.30, z2: MD_Z + 0.25 });
  /* مياه (غرب) */
  const WD_X = -XI + 0.30, WD_Z = 2.40;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xe9ecea, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x7fb6cf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#4f6b64', Math.PI / 2);
  /* معقم + نبات + لوحة العنبر */
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe4e9ea, roughness: 0.5 }), -6.90, 1.25, ZI - 0.07, false);
  cyl(0.18, 0.15, 0.38, 14, potMat, -6.60, 0.19, ZI - 0.55, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, -6.60 + Math.cos(a) * 0.17, 0.66, ZI - 0.55 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: -6.84, z1: ZI - 0.79, x2: -6.36, z2: ZI - 0.31 });
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b3ab9a'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#cfc6b2'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#3b3428', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(120,130,124,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(120,130,124,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
    g.strokeStyle = 'rgba(120,130,124,0.3)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cw * 0.5, 60); g.lineTo(cw * 0.5, ch - 30); g.stroke();
  });
  box(1.40, 1.00, 0.04, steelBr, 4.60, 1.70, -ZI + 0.04, false);
  plane(1.32, 0.92, boardMat, 4.60, 1.70, -ZI + 0.07, 0);


  /* ---- نواة العنبر: محطة تمريض + غرفة علاج + غرفة خدمة ---- */
  const C_X0 = -3.20, C_X1 = 3.20, C_Z0 = -1.70, C_Z1 = 1.70, C_H = 2.70, CT = 0.12;
  const partZ = (x0, x1, z) => {
    box(x1 - x0, C_H, CT, wallWhite, (x0 + x1) / 2, C_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - CT/2, x2: x1, z2: z + CT/2 });
    plane(x1 - x0, BH, sageMat, (x0 + x1) / 2, BH / 2, z + CT/2 + 0.008, 0);
  };
  const partX = (z0, z1, x) => {
    box(CT, C_H, z1 - z0, wallWhite, x, C_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - CT/2, z1: z0, x2: x + CT/2, z2: z1 });
  };
  partZ(C_X0, -1.55, C_Z0); partZ(-0.55, C_X1, C_Z0);
  box(1.00, C_H - 2.05, CT, wallWhite, -1.05, 2.05 + (C_H - 2.05) / 2, C_Z0, false);
  box(1.10, 0.06, CT + 0.06, steelBr, -1.05, 2.05, C_Z0, false);
  partZ(C_X0, C_X1, C_Z1);
  partX(C_Z0, C_Z1, C_X0); partX(C_Z0, C_Z1, C_X1);
  partX(C_Z0, C_Z1, 0.00);
  /* ديسك المحطة على الوش الجنوبي */
  box(4.60, 0.05, 0.58, woodMat, 0, 0.76, C_Z1 + 0.34, false);
  box(4.50, 0.68, 0.50, woodDk, 0, 0.38, C_Z1 + 0.30, false);
  box(4.64, 0.04, 0.62, steelBr, 0, 0.80, C_Z1 + 0.34, false);
  colliders.push({ x1: -2.32, z1: C_Z1 + 0.04, x2: 2.32, z2: C_Z1 + 0.64 });
  box(0.46, 0.02, 0.30, darkMat, -1.20, 0.83, C_Z1 + 0.30, false);
  box(0.03, 0.32, 0.36, darkMat, -1.20, 0.99, C_Z1 + 0.14, false);
  plane(0.32, 0.24, plateMat(300, 240, (g, cw, ch) => {
    g.fillStyle = '#eef3f2'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#bcd3cf'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#cfdcd8' : '#dbe6e2'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), -1.20, 0.99, C_Z1 + 0.157, 0);
  box(0.38, 0.02, 0.14, darkMat, 0.20, 0.815, C_Z1 + 0.34, false);
  box(0.20, 0.06, 0.16, darkMat, 1.40, 0.815, C_Z1 + 0.34, false);
  box(0.26, 0.10, 0.34, paperMat, 1.90, 0.865, C_Z1 + 0.34, false);
  sign('محطة التمريض', 'NURSES STATION', 0, 2.34, C_Z1 + CT/2 + 0.02, 1.90, '#4f6b64', 0);
  nchair(-1.30, C_Z1 + 0.95, Math.PI); nchair(0.40, C_Z1 + 0.95, Math.PI);
  /* غرفة العلاج (غرب النواة) */
  box(0.80, 0.16, 1.90, frameMat, -2.30, 0.58, 0.20, false);
  box(0.74, 0.14, 1.80, sheetMat, -2.30, 0.73, 0.20, false);
  box(0.74, 0.10, 0.32, pillowMat, -2.30, 0.85, -0.52, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.50, 0.05, steelMat, -2.30 + dx * 0.34, 0.25, 0.20 + dz * 0.85, false);
  colliders.push({ x1: -2.72, z1: -0.78, x2: -1.88, z2: 1.18 });
  box(0.46, 1.10, 0.60, frameMat, -2.90, 0.55, 1.20, false);
  box(0.48, 0.04, 0.62, steelBr, -2.90, 1.12, 1.20, false);
  box(0.30, 0.24, 0.34, steelBr, -1.10, 1.10, -1.35, false);
  cyl(0.02, 0.02, 0.55, 6, chromeMat, -1.10, 1.45, -1.35, 'y');
  sign('غرفة العلاج', 'TREATMENT', -1.05, 2.36, C_Z0 - CT/2 - 0.02, 1.05, '#4f6b64', Math.PI);
  /* غرفة الخدمة (شرق النواة) */
  for (let k = 0; k < 4; k++) box(1.20, 0.03, 0.50, steelBr, 1.75, 0.30 + k * 0.42, -1.10, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 1.70, 0.04, steelMat, 1.75 + dx * 0.58, 0.85, -1.10 + dz * 0.22, false);
  for (let k = 0; k < 3; k++) box(0.34, 0.22, 0.36, paperMat, 1.45 + k * 0.38, 0.44, -1.10, false);
  cyl(0.15, 0.12, 0.50, 14, new THREE.MeshStandardMaterial({ color: 0x8d8677, roughness: 0.9 }), 2.60, 0.25, 1.10, 'y');
  box(0.34, 0.44, 0.34, steelMat, 0.60, 0.22, 1.20, false);
  sign('غرفة الخدمة', 'UTILITY', 1.75, 2.34, C_Z0 - CT/2 - 0.02, 1.05, '#4f6b64', Math.PI);

  /* شريط سيج على الوش الخارجي للنواة + تجهيزات */
  plane(C_Z1 - C_Z0, BH, sageMat, C_X0 - 0.008, BH / 2, 0, -Math.PI / 2);
  plane(C_Z1 - C_Z0, BH, sageMat, C_X1 + 0.008, BH / 2, 0, Math.PI / 2);
  plane(C_X1 - C_X0, BH, sageMat, 0, BH / 2, C_Z1 + 0.008, 0);
  box(0.02, 0.03, C_Z1 - C_Z0, steelBr, C_X0 - 0.012, BH + 0.015, 0, false);
  box(0.02, 0.03, C_Z1 - C_Z0, steelBr, C_X1 + 0.012, BH + 0.015, 0, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xa8392f, roughness: 0.7 }), C_X0 - 0.10, 0.30, -1.30, 'y');
  box(0.10, 0.24, 0.16, new THREE.MeshStandardMaterial({ color: 0xe4e9ea, roughness: 0.5 }), C_X0 - 0.06, 1.28, 1.30, false);
  box(0.60, 0.44, 0.03, steelBr, C_X1 + 0.03, 1.55, -0.70, false);
  box(0.54, 0.38, 0.02, paperMat, C_X1 + 0.05, 1.55, -0.70, false);

  /* ---- إضاءة سقف ---- */
  for (const lx of [-6.0, -3.0, 0.0, 3.0, 6.0]) for (const lz of [-2.50, 2.50]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff8ee, 0.60, 14, -4.5, 2.70, 0.0);
  P(0xfff8ee, 0.60, 14, 3.0, 2.70, 0.0);
  P(0xfff8ee, 0.50, 12, -8.0, 2.70, 2.50);
  P(0xfff8ee, 0.50, 12, 7.5, 2.70, 0.0);
  const amb = new THREE.AmbientLight(0xf4f1e9, 0.30); scene.add(amb); lights.push(amb);
  /* ضوء سماوي/أرضي — يرفع الأرضية و السقف من غير بقع مولّعة */
  { const hemi = new THREE.HemisphereLight(0xf3f7f9, 0xb8bfc4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward1', cleanScene: true, fog: { color: 0xe3e6e2, density: 0 }, spawn: { x: -8.10, z: 4.90, yaw: -0.86, pitch: -0.04 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward1', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #31 عنبر ٢ ============ */
async function buildWard2({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xe3e6e2);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;
  const XI = X - T / 2, ZI = Z - T / 2;
  let seed = 7719;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد (الوان العنبر ٢: dado أزرق فاتح) ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf3f2ec, roughness: 0.95 });
  const blueMat   = new THREE.MeshStandardMaterial({ color: 0xb6c8d0, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xefeee8, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc6ccd0, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xdfe3e5, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe9edef, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x35383a, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xe6e8e4, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xf7f8f5, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xfbfcf9, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0xb3c6b6, roughness: 0.95 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0xb8a68a, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xc9dfe6, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8ee, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x557a4e, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x3c5c39, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b3b0a6'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#3f5a66'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#2f3330', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#69736c', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#bcc2bf'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 160 + Math.floor(rnd() * 55);
      g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + v + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(146,154,148,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات ---- */
  const D_X = -7.20, D_W = 0.95, D_H = 2.10;          /* باب العنبر جنوب غرب */
  const WC_Z = 0.00, WC_W = 0.90, WC_H = 2.05;        /* باب دورة المياه شرق */
  const WIN = [-4.60, -1.50, 1.50], WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const wallZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const wallX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  /* شمال: ٣ شبابيك فوق رؤوس الأسرّة */
  const nSegs = [[-X, WIN[0] - WINW/2], [WIN[0] + WINW/2, WIN[1] - WINW/2], [WIN[1] + WINW/2, WIN[2] - WINW/2], [WIN[2] + WINW/2, X]];
  for (const [a, b] of nSegs) wallZ(a, b, -Z);
  for (const wx of WIN){
    box(WINW, WY0, T, wallWhite, wx, WY0 / 2, -Z, false);
    box(WINW, H - WY1, T, wallWhite, wx, WY1 + (H - WY1) / 2, -Z, false);
    colliders.push({ x1: wx - WINW/2, z1: -Z - T/2, x2: wx + WINW/2, z2: -Z + T/2 });
  }
  /* جنوب: باب العنبر + ٣ شبابيك */
  wallZ(-X, D_X - D_W/2, Z); wallZ(D_X + D_W/2, WIN[0] - WINW/2, Z);
  for (const [a, b] of [[WIN[0] + WINW/2, WIN[1] - WINW/2], [WIN[1] + WINW/2, WIN[2] - WINW/2], [WIN[2] + WINW/2, X]]) wallZ(a, b, Z);
  box(D_W, H - D_H, T, wallWhite, D_X, D_H + (H - D_H) / 2, Z, false);
  for (const wx of WIN){
    box(WINW, WY0, T, wallWhite, wx, WY0 / 2, Z, false);
    box(WINW, H - WY1, T, wallWhite, wx, WY1 + (H - WY1) / 2, Z, false);
    colliders.push({ x1: wx - WINW/2, z1: Z - T/2, x2: wx + WINW/2, z2: Z + T/2 });
  }
  /* شرق: باب دورة المياه */
  wallX(-Z, WC_Z - WC_W/2, X); wallX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallX(-Z, Z, -X);

  /* ---- شريط dado أزرق ---- */
  const BH = 1.05, DZ = T / 2 + 0.009;
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, blueMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, blueMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  dadoZ(-X, WIN[0] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[0] + WINW/2, WIN[1] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[1] + WINW/2, WIN[2] - WINW/2, -ZI + 0.01, 0);
  dadoZ(WIN[2] + WINW/2, X, -ZI + 0.01, 0);
  dadoZ(-X, D_X - D_W/2, ZI - 0.01, Math.PI);
  dadoZ(D_X + D_W/2, WIN[0] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[0] + WINW/2, WIN[1] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[1] + WINW/2, WIN[2] - WINW/2, ZI - 0.01, Math.PI);
  dadoZ(WIN[2] + WINW/2, X, ZI - 0.01, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#aecfe2'); gr.addColorStop(0.55, '#dbe8ee'); gr.addColorStop(1, '#eef2ee');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(150,168,172,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(120,140,146,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of WIN){ winAt(wx, -Z, -1); winAt(wx, Z, 1); }

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ٢', 'WARD 2', D_X, D_H + 0.30, Z - 0.11, 1.20, '#3f5a66', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#3f5a66', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- سرير ٩٠ × ٢٠٠ + كابينة + ترابيزة + كرسي + ستارة (سكة ٢١٠٠ مم) + مضخة ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    /* كابينة */
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    /* ترابيزة فوق السرير */
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    /* كرسي زائر */
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    /* ستارة خصوصية */
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    /* مضخة محاليل */
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xdfe9ef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  for (const bx of WIN){ bed(bx, -1); bed(bx, 1); }

  /* ---- محطة التمريض: خليج غرب العنبر بكاونتر U ---- */
  const BAY_X = -6.40, BAY_Z = 2.20, PT_H = 2.70, PT = 0.12;
  const partZ = (x0, x1, z) => {
    box(x1 - x0, PT_H, PT, wallWhite, (x0 + x1) / 2, PT_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - PT/2, x2: x1, z2: z + PT/2 });
    plane(x1 - x0, BH, blueMat, (x0 + x1) / 2, BH / 2, z + PT/2 + 0.008, 0);
    box(x1 - x0, 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + PT/2 + 0.02, false);
  };
  const partX = (z0, z1, x) => {
    box(PT, PT_H, z1 - z0, wallWhite, x, PT_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - PT/2, z1: z0, x2: x + PT/2, z2: z1 });
    plane(z1 - z0, BH, blueMat, x + PT/2 + 0.008, BH / 2, (z0 + z1) / 2, Math.PI / 2);
    box(0.02, 0.03, z1 - z0, steelBr, x + PT/2 + 0.02, BH + 0.015, (z0 + z1) / 2, false);
  };
  partZ(-X + 0.09, BAY_X, -BAY_Z);
  partZ(-X + 0.09, BAY_X, BAY_Z);
  /* كاونتر الخليج (بفتحة دخول من ناحية الجنوب) */
  box(0.62, 0.05, 2.40, woodMat, BAY_X + 0.42, 0.76, -0.85, false);
  box(0.56, 0.70, 2.32, woodDk, BAY_X + 0.42, 0.36, -0.85, false);
  box(0.66, 0.04, 2.44, steelBr, BAY_X + 0.42, 0.80, -0.85, false);
  colliders.push({ x1: BAY_X + 0.09, z1: -2.08, x2: BAY_X + 0.75, z2: 0.38 });
  /* تجهيزات على الكاونتر */
  box(0.42, 0.02, 0.28, darkMat, BAY_X + 0.30, 0.83, -1.55, false);
  box(0.03, 0.30, 0.34, darkMat, BAY_X + 0.12, 0.98, -1.55, false);
  plane(0.30, 0.22, plateMat(300, 240, (g, cw, ch) => {
    g.fillStyle = '#eef3f2'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#bcd3cf'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#cfdcd8' : '#dbe6e2'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), BAY_X + 0.137, 0.98, -1.55, Math.PI / 2);
  box(0.34, 0.02, 0.14, darkMat, BAY_X + 0.44, 0.815, -0.95, false);
  box(0.18, 0.06, 0.16, darkMat, BAY_X + 0.44, 0.815, -0.30, false);
  box(0.26, 0.10, 0.34, paperMat, BAY_X + 0.44, 0.865, 0.10, false);
  sign('محطة التمريض', 'NURSES STATION', BAY_X + 0.46, 2.30, -0.85, 1.85, '#3f5a66', Math.PI / 2);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(-7.20, -1.45, Math.PI / 2); nchair(-7.20, -0.35, Math.PI / 2);
  /* خزانة أدوية على الحيطة الغربية جوه الخليج + لوحة + رف ملفات */
  box(0.34, 1.30, 1.60, frameMat, -XI + 0.18, 1.60, -0.60, false);
  for (const dz of [-0.54, 0, 0.54]){ box(0.02, 1.20, 0.50, glassMat, -XI + 0.36, 1.60, -0.60 + dz, false); box(0.03, 0.10, 0.02, chromeMat, -XI + 0.38, 1.60, -0.60 + dz + 0.20, false); }
  sign('خزانة الأدوية', 'MEDICINES', -XI + 0.36, 2.36, -0.60, 1.05, '#3f5a66', Math.PI / 2);
  for (let k = 0; k < 3; k++) box(0.30, 0.03, 1.00, steelBr, -XI + 0.22, 1.05 + k * 0.34, 1.20, false);
  box(0.26, 0.34, 0.90, paperMat, -XI + 0.22, 1.24, 1.20, false);

  /* ---- غرفة العلاج: الركن الشمالي الشرقي ---- */
  const TR_Z = -2.40, TR_X = 3.00, TR_DX0 = 6.40, TR_DX1 = 7.35;
  box(TR_DX0 - TR_X, PT_H, PT, wallWhite, (TR_X + TR_DX0) / 2, PT_H / 2, TR_Z, false);
  colliders.push({ x1: TR_X, z1: TR_Z - PT/2, x2: TR_DX0, z2: TR_Z + PT/2 });
  box(XI - TR_DX1, PT_H, PT, wallWhite, (TR_DX1 + XI) / 2, PT_H / 2, TR_Z, false);
  colliders.push({ x1: TR_DX1, z1: TR_Z - PT/2, x2: XI, z2: TR_Z + PT/2 });
  box(TR_DX1 - TR_DX0, PT_H - 2.05, PT, wallWhite, (TR_DX0 + TR_DX1) / 2, 2.05 + (PT_H - 2.05) / 2, TR_Z, false);
  box(TR_DX1 - TR_DX0 + 0.10, 0.06, PT + 0.06, steelBr, (TR_DX0 + TR_DX1) / 2, 2.05, TR_Z, false);
  box(PT, PT_H, TR_Z + Z, wallWhite, TR_X, PT_H / 2, (TR_Z - Z) / 2, false);
  colliders.push({ x1: TR_X - PT/2, z1: -Z, x2: TR_X + PT/2, z2: TR_Z });
  plane(TR_Z + Z, BH, blueMat, TR_X - PT/2 - 0.008, BH / 2, (TR_Z - Z) / 2, -Math.PI / 2);
  plane(TR_DX0 - TR_X, BH, blueMat, (TR_X + TR_DX0) / 2, BH / 2, TR_Z + PT/2 + 0.008, 0);
  plane(XI - TR_DX1, BH, blueMat, (TR_DX1 + XI) / 2, BH / 2, TR_Z + PT/2 + 0.008, 0);
  sign('غرفة العلاج', 'TREATMENT ROOM', (TR_DX0 + TR_DX1) / 2, 2.32, TR_Z + PT/2 + 0.02, 1.05, '#3f5a66', 0);
  /* جوه غرفة العلاج: تخت + ترولي + حامل محاليل + خزانة + حوض */
  box(0.80, 0.16, 1.90, frameMat, 6.10, 0.58, -4.40, false);
  box(0.74, 0.14, 1.80, sheetMat, 6.10, 0.73, -4.40, false);
  box(0.74, 0.10, 0.32, pillowMat, 6.10, 0.85, -5.12, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.50, 0.05, steelMat, 6.10 + dx * 0.34, 0.25, -4.40 + dz * 0.85, false);
  colliders.push({ x1: 5.68, z1: -5.38, x2: 6.52, z2: -3.42 });
  box(0.46, 0.90, 0.56, frameMat, 4.10, 0.45, -4.90, false);
  box(0.48, 0.04, 0.58, steelBr, 4.10, 0.92, -4.90, false);
  box(0.30, 0.06, 0.30, steelBr, 4.10, 0.96, -4.90, false);
  colliders.push({ x1: 3.85, z1: -5.20, x2: 4.35, z2: -4.60 });
  cyl(0.018, 0.018, 1.70, 6, chromeMat, 7.90, 0.85, -4.60, 'y');
  box(0.18, 0.26, 0.05, new THREE.MeshStandardMaterial({ color: 0xdfe9ef, transparent: true, opacity: 0.75, roughness: 0.4 }), 7.90, 1.56, -4.60, false);
  box(0.50, 1.60, 0.90, frameMat, 8.55, 0.80, -5.00, false);
  for (let k = 0; k < 4; k++) box(0.02, 0.02, 0.86, steelBr, 8.28, 0.30 + k * 0.36, -5.00, false);
  box(0.44, 0.16, 0.40, new THREE.MeshStandardMaterial({ color: 0xe9ecea, roughness: 0.6 }), 4.30, 0.86, -3.05, false);
  cyl(0.02, 0.02, 0.22, 6, chromeMat, 4.30, 1.05, -3.05, 'y');

  /* ---- غرفة الخدمة: الركن الجنوبي الشرقي ---- */
  const UT_Z = 2.40, UT_X = 5.00, UT_DZ0 = 3.60, UT_DZ1 = 4.55;
  box(XI - UT_X, PT_H, PT, wallWhite, (UT_X + XI) / 2, PT_H / 2, UT_Z, false);
  colliders.push({ x1: UT_X, z1: UT_Z - PT/2, x2: XI, z2: UT_Z + PT/2 });
  box(PT, PT_H, UT_DZ0 - UT_Z, wallWhite, UT_X, PT_H / 2, (UT_Z + UT_DZ0) / 2, false);
  colliders.push({ x1: UT_X - PT/2, z1: UT_Z, x2: UT_X + PT/2, z2: UT_DZ0 });
  box(PT, PT_H, Z - UT_DZ1, wallWhite, UT_X, PT_H / 2, (UT_DZ1 + Z) / 2, false);
  colliders.push({ x1: UT_X - PT/2, z1: UT_DZ1, x2: UT_X + PT/2, z2: Z });
  box(PT, PT_H - 2.05, UT_DZ1 - UT_DZ0, wallWhite, UT_X, 2.05 + (PT_H - 2.05) / 2, (UT_DZ0 + UT_DZ1) / 2, false);
  box(PT + 0.06, 0.06, UT_DZ1 - UT_DZ0 + 0.10, steelBr, UT_X, 2.05, (UT_DZ0 + UT_DZ1) / 2, false);
  plane(Z - UT_Z, BH, blueMat, UT_X - PT/2 - 0.008, BH / 2, (UT_Z + Z) / 2, -Math.PI / 2);
  sign('غرفة الخدمة', 'UTILITY', UT_X - PT/2 - 0.02, 2.32, (UT_DZ0 + UT_DZ1) / 2, 1.05, '#3f5a66', -Math.PI / 2);
  for (let k = 0; k < 4; k++) box(1.20, 0.03, 0.50, steelBr, 7.20, 0.30 + k * 0.42, 5.30, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 1.70, 0.04, steelMat, 7.20 + dx * 0.58, 0.85, 5.30 + dz * 0.22, false);
  for (let k = 0; k < 3; k++) box(0.34, 0.22, 0.36, paperMat, 6.90 + k * 0.38, 0.44, 5.30, false);
  box(0.34, 0.44, 0.34, steelMat, 5.60, 0.22, 3.00, false);
  cyl(0.15, 0.12, 0.50, 14, new THREE.MeshStandardMaterial({ color: 0x8d8677, roughness: 0.9 }), 8.40, 0.25, 3.10, 'y');
  box(0.50, 0.16, 0.40, new THREE.MeshStandardMaterial({ color: 0xe9ecea, roughness: 0.6 }), 8.40, 0.86, 4.90, false);

  /* ---- تجهيزات العنبر ---- */
  /* عربة بياضات */
  const LN_X = -0.60, LN_Z = 0.00;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  /* كرسي متحرك عند الباب */
  const WH_X = -8.25, WH_Z = -4.35;
  box(0.48, 0.06, 0.46, darkMat, WH_X, 0.48, WH_Z, false);
  rbox(0.48, 0.50, 0.06, darkMat, WH_X, 0.74, WH_Z - 0.22, 0);
  for (const sx of [-1, 1]){
    cyl(0.30, 0.30, 0.05, 18, new THREE.MeshStandardMaterial({ color: 0xa8c9d6, roughness: 0.45, emissive: 0x1c2a30, emissiveIntensity: 0.35 }), WH_X + sx * 0.28, 0.30, WH_Z + 0.10, 'x');
    box(0.04, 0.04, 0.90, steelMat, WH_X + sx * 0.26, 0.62, WH_Z + 0.05, false);
  }
  colliders.push({ x1: WH_X - 0.34, z1: WH_Z - 0.28, x2: WH_X + 0.34, z2: WH_Z + 0.42 });
  /* مونيتور علامات حيوية على ستاند */
  cyl(0.05, 0.06, 1.30, 8, steelMat, 2.60, 0.65, 0.60, 'y');
  cyl(0.24, 0.26, 0.03, 16, steelMat, 2.60, 0.02, 0.60, 'y');
  box(0.36, 0.28, 0.05, darkMat, 2.60, 1.42, 0.60, false);
  plane(0.30, 0.20, plateMat(300, 200, (g, cw, ch) => {
    g.fillStyle = '#0f1a16'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#5fd08a'; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x < cw; x++){ const y = ch * 0.55 + Math.sin(x / 11) * 12 * (x % 40 < 12 ? 2.2 : 0.5); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = '#8ee0a8'; g.fillRect(12, 12, 52, 10); g.fillRect(12, ch - 26, 84, 8);
  }), 2.60, 1.42, 0.626, 0);
  colliders.push({ x1: 2.34, z1: 0.34, x2: 2.86, z2: 0.86 });
  /* مياه + معقم + طفاية + ساعة + لوحة جدول */
  const WD_X = -XI + 0.30, WD_Z = 3.60;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xe9ecea, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x7fb6cf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#3f5a66', Math.PI / 2);
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe4e9ea, roughness: 0.5 }), -6.60, 1.25, ZI - 0.07, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xa8392f, roughness: 0.7 }), BAY_X + 0.28, 0.30, BAY_Z - 0.30, 'y');
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#f8f7f3'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#35383a'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#35383a';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#35383a'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 1.70); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 1.70, 'x');
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b3ab9a'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#cfc6b2'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#3b3428', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(120,130,124,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(120,130,124,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
    g.strokeStyle = 'rgba(120,130,124,0.3)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cw * 0.5, 60); g.lineTo(cw * 0.5, ch - 30); g.stroke();
  });
  box(1.40, 1.00, 0.04, steelBr, 4.30, 1.70, TR_Z + PT/2 + 0.04, false);
  plane(1.32, 0.92, boardMat, 4.30, 1.70, TR_Z + PT/2 + 0.07, 0);

  /* عربة الطوارئ (شرق، جنوب باب دورة المياه) */
  const CR_X = 8.45, CR_Z = 1.60;
  box(0.62, 0.86, 0.46, frameMat, CR_X, 0.47, CR_Z, false);
  for (let k = 0; k < 4; k++) box(0.56, 0.03, 0.02, steelBr, CR_X - 0.30, 0.24 + k * 0.20, CR_Z + 0.24, false);
  box(0.64, 0.04, 0.48, steelBr, CR_X, 0.92, CR_Z, false);
  box(0.30, 0.22, 0.26, new THREE.MeshStandardMaterial({ color: 0x2f3a38, roughness: 0.5 }), CR_X, 1.06, CR_Z, false);
  plane(0.24, 0.15, plateMat(240, 150, (g, cw, ch) => {
    g.fillStyle = '#10201c'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#6fd3a0'; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x < cw; x++){ const y = ch * 0.6 + Math.sin(x / 9) * 10 * (x % 36 < 10 ? 2.4 : 0.5); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }), CR_X - 0.31, 1.06, CR_Z, -Math.PI / 2);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, CR_X + dx * 0.24, 0.05, CR_Z + dz * 0.16, 'z');
  colliders.push({ x1: CR_X - 0.34, z1: CR_Z - 0.26, x2: CR_X + 0.34, z2: CR_Z + 0.26 });
  /* عربة تنظيف + سلة */
  const CL_X = 4.30, CL_Z = 3.60;
  box(0.52, 0.50, 0.40, steelBr, CL_X, 0.28, CL_Z, false);
  cyl(0.20, 0.20, 0.44, 14, new THREE.MeshStandardMaterial({ color: 0x4d5a58, roughness: 0.85 }), CL_X + 0.06, 0.72, CL_Z, 'y');
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, CL_X + dx * 0.20, 0.05, CL_Z + dz * 0.14, 'z');
  colliders.push({ x1: CL_X - 0.28, z1: CL_Z - 0.24, x2: CL_X + 0.28, z2: CL_Z + 0.24 });
  box(0.30, 0.44, 0.30, steelMat, -6.60, 0.22, 3.40, false);
  box(0.34, 0.03, 0.34, darkMat, -6.60, 0.45, 3.40, false);
  colliders.push({ x1: -6.78, z1: 3.22, x2: -6.42, z2: 3.58 });

  /* تجهيزات في الممر */
  const ecg = (ex, ez) => {
    box(0.52, 0.72, 0.40, frameMat, ex, 0.42, ez, false);
    box(0.54, 0.04, 0.42, steelBr, ex, 0.80, ez, false);
    box(0.34, 0.26, 0.05, darkMat, ex, 1.02, ez - 0.12, false);
    plane(0.28, 0.18, plateMat(280, 180, (g, cw, ch) => {
      g.fillStyle = '#0f1a16'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#5fd08a'; g.lineWidth = 3; g.beginPath();
      for (let x = 0; x < cw; x++){ const y = ch * 0.55 + Math.sin(x / 10) * 11 * (x % 34 < 11 ? 2.3 : 0.5); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      g.fillStyle = '#8ee0a8'; g.fillRect(10, 10, 46, 9);
    }), ex, 1.02, ez - 0.086, Math.PI);
    for (let k = 0; k < 3; k++) box(0.48, 0.14, 0.02, steelBr, ex, 0.24 + k * 0.18, ez + 0.205, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      cyl(0.030, 0.030, 0.042, 8, castorMat, ex + dx * 0.21, 0.05, ez + dz * 0.15, 'z');
    colliders.push({ x1: ex - 0.29, z1: ez - 0.23, x2: ex + 0.29, z2: ez + 0.23 });
  };
  ecg(-2.40, 1.10);
  /* عربة بياضات تانية */
  const LN2_X = 2.80, LN2_Z = 2.60;
  for (let k = 0; k < 3; k++){
    box(0.86, 0.03, 0.50, steelBr, LN2_X, 0.30 + k * 0.34, LN2_Z, false);
    for (let j = 0; j < 3; j++) box(0.24, 0.14, 0.42, sheetMat, LN2_X - 0.26 + j * 0.26, 0.39 + k * 0.34, LN2_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN2_X + dx * 0.40, 0.05, LN2_Z + dz * 0.21, 'z');
  colliders.push({ x1: LN2_X - 0.46, z1: LN2_Z - 0.27, x2: LN2_X + 0.46, z2: LN2_Z + 0.27 });
  /* ميزان + حامل محاليل + معقم على الحيطة الشمالية */
  box(0.36, 0.05, 0.36, steelBr, 4.10, 0.09, 1.30, false);
  box(0.20, 0.60, 0.06, steelBr, 4.10, 0.42, 1.10, false);
  colliders.push({ x1: 3.90, z1: 1.10, x2: 4.30, z2: 1.50 });
  cyl(0.018, 0.018, 1.75, 6, chromeMat, -0.60, 0.88, 1.90, 'y');
  cyl(0.22, 0.24, 0.03, 14, steelMat, -0.60, 0.02, 1.90, 'y');
  box(0.18, 0.26, 0.05, new THREE.MeshStandardMaterial({ color: 0xdfe9ef, transparent: true, opacity: 0.75, roughness: 0.4 }), -0.60, 1.62, 1.90, false);
  colliders.push({ x1: -0.82, z1: 1.68, x2: -0.38, z2: 2.12 });
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe4e9ea, roughness: 0.5 }), -2.30, 1.25, -ZI + 0.07, false);

  /* ---- إضاءة سقف ---- */
  for (const lx of [-6.0, -2.0, 2.0, 6.0]) for (const lz of [-3.00, 3.00]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff8ee, 0.62, 15, -5.2, 2.70, -3.0);
  P(0xfff8ee, 0.62, 15, -5.2, 2.70, 3.0);
  P(0xfff8ee, 0.58, 15, 2.6, 2.70, -3.0);
  P(0xfff8ee, 0.58, 15, 2.6, 2.70, 3.0);
  P(0xfff8ee, 0.40, 10, -7.4, 2.60, 0.0);
  const amb = new THREE.AmbientLight(0xf4f1e9, 0.30); scene.add(amb); lights.push(amb);
  /* ضوء سماوي/أرضي — يرفع الأرضية و السقف من غير بقع مولّعة */
  { const hemi = new THREE.HemisphereLight(0xf3f7f9, 0xb8bfc4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward2', cleanScene: true, fog: { color: 0xe3e6e2, density: 0 }, spawn: { x: -7.00, z: 4.20, yaw: -1.02, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward2', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #32 عنبر ٥ (جناح نسائي) ============ */
async function buildWard5({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xefe8dd);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;
  const XI = X - T / 2, ZI = Z - T / 2;
  let seed = 3391;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد دافية (جناح نسائي) ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf5efe3, roughness: 0.95 });
  const sandMat   = new THREE.MeshStandardMaterial({ color: 0xd9c3ae, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xe2e6e8, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeceff0, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x3a3b3c, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0xd2b096, roughness: 0.95 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xe0cfb4, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0xbfa88a, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfdfbf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xd3e2e4, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xd4cbb9, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x5c7f54, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x42613e, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#c3b6a2'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#7a5a42'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#3a3028', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#7b6d5e', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل دافية + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 178 + Math.floor(rnd() * 50);
      g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 10) + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(160,152,140,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات (فتحات محسوبة) ---- */
  const D_X = -7.40, D_W = 0.95, D_H = 2.10;
  const WC_Z = -1.20, WC_W = 0.90, WC_H = 2.05;
  const WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const NW = [-7.50, -3.60, -0.20, 3.20];      /* شبابيك شمال */
  const SW = [-3.60, -0.20, 3.20];             /* شبابيك جنوب */
  const BH = 1.05;

  const wallSegZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const winFillZ = (a, b, z) => {
    box(b - a, WY0, T, wallWhite, (a + b) / 2, WY0 / 2, z, false);
    box(b - a, H - WY1, T, wallWhite, (a + b) / 2, WY1 + (H - WY1) / 2, z, false);
    colliders.push({ x1: a, z1: z - T / 2, x2: b, z2: z + T / 2 });
  };
  const runZ = (z, ops) => {
    let cur = -X;
    for (const [a, b, kind] of ops){
      if (a - cur > 0.02) wallSegZ(cur, a, z);
      if (kind === 'win') winFillZ(a, b, z);
      else box(b - a, H - D_H, T, wallWhite, (a + b) / 2, D_H + (H - D_H) / 2, z, false);
      cur = b;
    }
    if (X - cur > 0.02) wallSegZ(cur, X, z);
  };
  const opsN = NW.map(x => [x - WINW/2, x + WINW/2, 'win']);
  const opsS = [[D_X - D_W/2, D_X + D_W/2, 'door']].concat(SW.map(x => [x - WINW/2, x + WINW/2, 'win']))
    .sort((p, q) => p[0] - q[0]);
  runZ(-Z, opsN);
  runZ(Z, opsS);
  /* شرق: باب دورة المياه */
  const wallSegX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSegX(-Z, WC_Z - WC_W/2, X);
  wallSegX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallSegX(-Z, Z, -X);

  /* ---- dado رملي ---- */
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, sandMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, sandMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  const dadoRunZ = (z, ops, ry) => {
    let cur = -X;
    for (const [a, b] of ops){ dadoZ(cur, a, z, ry); cur = b; }
    dadoZ(cur, X, z, ry);
  };
  dadoRunZ(-ZI + 0.01, opsN, 0);
  dadoRunZ(ZI - 0.01, opsS, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#b7d3e0'); gr.addColorStop(0.55, '#e2ebec'); gr.addColorStop(1, '#f2f0e8');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(158,172,168,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(128,146,148,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of NW) winAt(wx, -Z, -1);
  for (const wx of SW) winAt(wx, Z, 1);

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ٥', 'WARD 5', D_X, D_H + 0.30, Z - 0.11, 1.20, '#7a5a42', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  /* لوحة الجناح النسائي جانب الباب */
  const wingMat = plateMat(620, 200, (g, cw, ch) => {
    g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#c3b6a2'; g.lineWidth = 6; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = '#a9785a'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'عنابر النساء', 60, 78, '#3a3028', cw - 50, cw / 2);
    fitText(g, 'FEMALE INPATIENT WARDS', 34, 150, '#7b6d5e', cw - 50, cw / 2);
  });
  const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.50), wingMat);
  wing.position.set(D_X + 1.55, 1.72, Z - 0.10); wing.rotation.y = Math.PI; group.add(wing);
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#7a5a42', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- أوضة فردية في الركن الشمالي الغربي ---- */
  const SR_X = -6.00, SR_Z = -2.60, PT_H = 2.70, PT = 0.12;
  const partZ = (x0, x1, z, dadoRy) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, PT_H, PT, wallWhite, (x0 + x1) / 2, PT_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - PT/2, x2: x1, z2: z + PT/2 });
    plane(x1 - x0, BH, sandMat, (x0 + x1) / 2, BH / 2, z + (dadoRy ? -1 : 1) * (PT/2 + 0.008), dadoRy ? Math.PI : 0);
  };
  const partX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(PT, PT_H, z1 - z0, wallWhite, x, PT_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - PT/2, z1: z0, x2: x + PT/2, z2: z1 });
    plane(z1 - z0, BH, sandMat, x + PT/2 + 0.008, BH / 2, (z0 + z1) / 2, Math.PI / 2);
  };
  const SR_D0 = -8.20, SR_D1 = -7.25;
  partZ(-X + 0.09, SR_D0, SR_Z, false);
  partZ(SR_D1, SR_X, SR_Z, false);
  box(SR_D1 - SR_D0, PT_H - 2.05, PT, wallWhite, (SR_D0 + SR_D1) / 2, 2.05 + (PT_H - 2.05) / 2, SR_Z, false);
  box(SR_D1 - SR_D0 + 0.10, 0.06, PT + 0.06, steelBr, (SR_D0 + SR_D1) / 2, 2.05, SR_Z, false);
  partX(-Z + 0.09, SR_Z, SR_X);
  sign('أوضة فردية', 'SINGLE ROOM', (SR_D0 + SR_D1) / 2, 2.32, SR_Z + PT/2 + 0.02, 0.95, '#7a5a42', 0);
  /* لوحة جدول على وش الأوضة الفردية */
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#bdb29d'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#d8cbb4'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#3f3529', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(126,118,104,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(126,118,104,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
  });
  box(0.04, 1.00, 1.40, steelBr, -5.90, 1.70, -4.40, false);
  plane(1.32, 0.92, boardMat, -5.875, 1.70, -4.40, Math.PI / 2);

  /* ---- سرير + كابينة + ترابيزة + كرسي + ستارة + مضخة ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xe3ecef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  bed(-7.50, -1);                                     /* السرير جوه الأوضة الفردية */
  for (const bx of [-3.60, -0.20, 3.20]){ bed(bx, -1); bed(bx, 1); }

  /* ---- محطة التمريض: كاونتر L في الركن الجنوبي الشرقي ---- */
  const NS_X = 4.60, NS_Z = 4.90;
  box(4.00, 0.05, 0.62, woodMat, 6.60, 0.76, NS_Z, false);
  box(3.92, 0.70, 0.56, woodDk, 6.60, 0.36, NS_Z, false);
  box(4.06, 0.04, 0.66, steelBr, 6.60, 0.80, NS_Z, false);
  colliders.push({ x1: 4.60, z1: NS_Z - 0.33, x2: 8.60, z2: NS_Z + 0.33 });
  box(0.62, 0.05, 1.60, woodMat, NS_X + 0.31, 0.76, 4.05, false);
  box(0.56, 0.70, 1.52, woodDk, NS_X + 0.31, 0.36, 4.05, false);
  box(0.66, 0.04, 1.64, steelBr, NS_X + 0.31, 0.80, 4.05, false);
  colliders.push({ x1: NS_X, z1: 3.25, x2: NS_X + 0.62, z2: 4.85 });
  /* تجهيزات الكاونتر */
  box(0.44, 0.02, 0.30, darkMat, 6.10, 0.83, NS_Z - 0.05, false);
  box(0.03, 0.32, 0.36, darkMat, 6.10, 0.99, NS_Z - 0.24, false);
  plane(0.32, 0.24, plateMat(320, 240, (g, cw, ch) => {
    g.fillStyle = '#f2f5f3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#cbd9d4'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#d6e2dd' : '#e3ebe7'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), 6.10, 0.99, NS_Z - 0.246, Math.PI);
  box(0.36, 0.02, 0.14, darkMat, 7.20, 0.815, NS_Z - 0.05, false);
  box(0.18, 0.06, 0.16, darkMat, 7.80, 0.815, NS_Z - 0.05, false);
  box(0.26, 0.10, 0.34, paperMat, 8.20, 0.865, NS_Z - 0.05, false);
  box(0.30, 0.02, 0.22, darkMat, NS_X + 0.31, 0.83, 3.70, false);
  sign('محطة التمريض', 'NURSES STATION', 6.60, 2.30, NS_Z + 0.34, 1.85, '#7a5a42', Math.PI);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(6.20, 4.20, 0); nchair(7.40, 4.20, 0);
  /* خزانة أدوية + رفوف على الحيطة الشرقية */
  box(0.34, 1.30, 1.60, frameMat, XI - 0.18, 1.60, 2.30, false);
  for (const dz of [-0.54, 0, 0.54]){ box(0.02, 1.20, 0.50, glassMat, XI - 0.36, 1.60, 2.30 + dz, false); box(0.03, 0.10, 0.02, chromeMat, XI - 0.38, 1.60, 2.30 + dz + 0.20, false); }
  sign('خزانة الأدوية', 'MEDICINES', XI - 0.36, 2.36, 2.30, 1.05, '#7a5a42', -Math.PI / 2);

  /* ---- ركن الجلوس النهاري (شمال شرق) ---- */
  const arm = (ax, az, ry) => {
    box(0.62, 0.16, 0.60, blanketMat, ax, 0.42, az, false);
    rbox(0.62, 0.52, 0.14, blanketMat, ax + 0.28 * Math.sin(ry), 0.72, az + 0.28 * Math.cos(ry), ry);
    for (const sx of [-1, 1]) rbox(0.10, 0.30, 0.56, blanketMat, ax + sx * 0.26 * Math.cos(ry), 0.56, az - sx * 0.26 * Math.sin(ry), ry);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.34, 0.05, steelMat, ax + dx * 0.24, 0.17, az + dz * 0.22, false);
    colliders.push({ x1: ax - 0.34, z1: az - 0.34, x2: ax + 0.34, z2: az + 0.34 });
  };
  arm(7.30, -4.90, Math.PI); arm(5.90, -4.90, Math.PI);
  cyl(0.40, 0.40, 0.05, 22, woodMat, 6.60, 0.52, -3.90, 'y');
  cyl(0.05, 0.06, 0.50, 10, steelMat, 6.60, 0.25, -3.90, 'y');
  cyl(0.24, 0.26, 0.03, 18, steelMat, 6.60, 0.02, -3.90, 'y');
  box(0.22, 0.10, 0.16, paperMat, 6.44, 0.60, -3.90, false);
  for (const bx of [6.68, 6.80]) cyl(0.032, 0.032, 0.10, 10, glassMat, bx, 0.60, -3.83, 'y');
  colliders.push({ x1: 6.16, z1: -4.34, x2: 7.04, z2: -3.46 });
  cyl(0.18, 0.15, 0.38, 14, potMat, 8.40, 0.19, -5.40, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, 8.40 + Math.cos(a) * 0.17, 0.66, -5.40 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: 8.16, z1: -5.64, x2: 8.64, z2: -5.16 });

  /* ---- تجهيزات الممر ---- */
  const LN_X = -5.30, LN_Z = 4.40;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  const MD_X = 2.60, MD_Z = 2.00;
  box(0.56, 0.72, 0.44, frameMat, MD_X, 0.40, MD_Z, false);
  for (let k = 0; k < 4; k++){
    box(0.50, 0.14, 0.02, steelBr, MD_X, 0.20 + k * 0.17, MD_Z + 0.225, false);
    box(0.10, 0.02, 0.03, chromeMat, MD_X, 0.20 + k * 0.17, MD_Z + 0.245, false);
  }
  box(0.56, 0.04, 0.44, steelBr, MD_X, 0.78, MD_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, MD_X + dx * 0.22, 0.05, MD_Z + dz * 0.16, 'z');
  colliders.push({ x1: MD_X - 0.30, z1: MD_Z - 0.25, x2: MD_X + 0.30, z2: MD_Z + 0.25 });
  const WH_X = -8.40, WH_Z = 1.60;
  box(0.48, 0.06, 0.46, steelMat, WH_X, 0.48, WH_Z, false);
  rbox(0.48, 0.50, 0.06, steelMat, WH_X, 0.74, WH_Z - 0.22, 0);
  for (const sx of [-1, 1]){
    cyl(0.30, 0.30, 0.05, 18, new THREE.MeshStandardMaterial({ color: 0xa8c9d6, roughness: 0.45, emissive: 0x1c2a30, emissiveIntensity: 0.35 }), WH_X + sx * 0.28, 0.30, WH_Z + 0.10, 'x');
    box(0.04, 0.04, 0.90, steelMat, WH_X + sx * 0.26, 0.62, WH_Z + 0.05, false);
  }
  colliders.push({ x1: WH_X - 0.34, z1: WH_Z - 0.28, x2: WH_X + 0.34, z2: WH_Z + 0.42 });
  /* مياه + معقم + طفاية + سلة + ساعة */
  const WD_X = -XI + 0.30, WD_Z = 3.60;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xecece6, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x86bccf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#7a5a42', Math.PI / 2);
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe8ece9, roughness: 0.5 }), -6.30, 1.25, ZI - 0.07, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xac3d31, roughness: 0.7 }), -5.90, 0.30, 2.90, 'y');
  box(0.30, 0.44, 0.30, steelMat, -6.70, 0.22, 3.40, false);
  box(0.34, 0.03, 0.34, darkMat, -6.70, 0.45, 3.40, false);
  colliders.push({ x1: -6.88, z1: 3.22, x2: -6.52, z2: 3.58 });
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#faf8f2'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a3b3c';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 0.20); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 0.20, 'x');

  /* ---- إضاءة سقف ---- */
  for (const lx of [-6.0, -2.0, 2.0, 6.0]) for (const lz of [-3.00, 3.00]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff2e2, 0.62, 15, -4.2, 2.70, -3.0);
  P(0xfff2e2, 0.62, 15, -4.2, 2.70, 3.0);
  P(0xfff2e2, 0.56, 15, 3.4, 2.70, -3.0);
  P(0xfff2e2, 0.56, 15, 3.4, 2.70, 3.0);
  P(0xfff2e2, 0.46, 11, -7.4, 2.65, -4.4);
  P(0xfff2e2, 0.40, 10, 6.60, 2.60, 4.40);
  const amb = new THREE.AmbientLight(0xf6efe3, 0.30); scene.add(amb); lights.push(amb);
  { const hemi = new THREE.HemisphereLight(0xf7f4ee, 0xbfbcb4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward5', cleanScene: true, fog: { color: 0xefe8dd, density: 0 }, spawn: { x: -7.00, z: 4.30, yaw: -0.95, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward5', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}

/* ============ #33 عنبر ٦ (جناح نسائي) ============ */
async function buildWard6({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xefe8dd);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;
  const XI = X - T / 2, ZI = Z - T / 2;
  let seed = 5713;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد دافية (جناح نسائي) ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xf5efe3, roughness: 0.95 });
  const sandMat   = new THREE.MeshStandardMaterial({ color: 0xd9c3ae, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xe2e6e8, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeceff0, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x3a3b3c, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0xd2b096, roughness: 0.95 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xe0cfb4, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0xbfa88a, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfdfbf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xd3e2e4, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xd4cbb9, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x5c7f54, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x42613e, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#c3b6a2'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#7a5a42'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#3a3028', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#7b6d5e', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل دافية + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 178 + Math.floor(rnd() * 50);
      g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 10) + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(160,152,140,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات (فتحات محسوبة) ---- */
  const D_X = -7.40, D_W = 0.95, D_H = 2.10;
  const WC_Z = 3.60, WC_W = 0.90, WC_H = 2.05;
  const WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const NW = [-7.50, -3.60, -0.20, 3.20];      /* شبابيك شمال */
  const SW = [-3.60, -0.20, 3.20];             /* شبابيك جنوب */
  const BH = 1.05;

  const wallSegZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const winFillZ = (a, b, z) => {
    box(b - a, WY0, T, wallWhite, (a + b) / 2, WY0 / 2, z, false);
    box(b - a, H - WY1, T, wallWhite, (a + b) / 2, WY1 + (H - WY1) / 2, z, false);
    colliders.push({ x1: a, z1: z - T / 2, x2: b, z2: z + T / 2 });
  };
  const runZ = (z, ops) => {
    let cur = -X;
    for (const [a, b, kind] of ops){
      if (a - cur > 0.02) wallSegZ(cur, a, z);
      if (kind === 'win') winFillZ(a, b, z);
      else box(b - a, H - D_H, T, wallWhite, (a + b) / 2, D_H + (H - D_H) / 2, z, false);
      cur = b;
    }
    if (X - cur > 0.02) wallSegZ(cur, X, z);
  };
  const opsN = NW.map(x => [x - WINW/2, x + WINW/2, 'win']);
  const opsS = [[D_X - D_W/2, D_X + D_W/2, 'door']].concat(SW.map(x => [x - WINW/2, x + WINW/2, 'win']))
    .sort((p, q) => p[0] - q[0]);
  runZ(-Z, opsN);
  runZ(Z, opsS);
  /* شرق: باب دورة المياه */
  const wallSegX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSegX(-Z, WC_Z - WC_W/2, X);
  wallSegX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallSegX(-Z, Z, -X);

  /* ---- dado رملي ---- */
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, sandMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, sandMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  const dadoRunZ = (z, ops, ry) => {
    let cur = -X;
    for (const [a, b] of ops){ dadoZ(cur, a, z, ry); cur = b; }
    dadoZ(cur, X, z, ry);
  };
  dadoRunZ(-ZI + 0.01, opsN, 0);
  dadoRunZ(ZI - 0.01, opsS, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#b7d3e0'); gr.addColorStop(0.55, '#e2ebec'); gr.addColorStop(1, '#f2f0e8');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(158,172,168,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(128,146,148,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of NW) winAt(wx, -Z, -1);
  for (const wx of SW) winAt(wx, Z, 1);

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ٥', 'WARD 5', D_X, D_H + 0.30, Z - 0.11, 1.20, '#7a5a42', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  /* لوحة الجناح النسائي جانب الباب */
  const wingMat = plateMat(620, 200, (g, cw, ch) => {
    g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#c3b6a2'; g.lineWidth = 6; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = '#a9785a'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'عنابر النساء', 60, 78, '#3a3028', cw - 50, cw / 2);
    fitText(g, 'FEMALE INPATIENT WARDS', 34, 150, '#7b6d5e', cw - 50, cw / 2);
  });
  const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.50), wingMat);
  wing.position.set(D_X + 1.55, 1.72, Z - 0.10); wing.rotation.y = Math.PI; group.add(wing);
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#7a5a42', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- أوضتان على الحيطة الغربية: أوضة فردية + غرفة علاج ---- */
  const PT_H = 2.70, PT = 0.12, SRW = -6.30;
  const partZ = (x0, x1, z, dadoRy) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, PT_H, PT, wallWhite, (x0 + x1) / 2, PT_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - PT/2, x2: x1, z2: z + PT/2 });
    plane(x1 - x0, BH, sandMat, (x0 + x1) / 2, BH / 2, z + (dadoRy ? -1 : 1) * (PT/2 + 0.008), dadoRy ? Math.PI : 0);
  };
  const partX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(PT, PT_H, z1 - z0, wallWhite, x, PT_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - PT/2, z1: z0, x2: x + PT/2, z2: z1 });
    plane(z1 - z0, BH, sandMat, x + PT/2 + 0.008, BH / 2, (z0 + z1) / 2, Math.PI / 2);
  };
  const DA0 = -3.70, DA1 = -2.75, DB0 = -0.60, DB1 = 0.35;
  partZ(-X + 0.09, SRW, -2.20, true);
  partZ(-X + 0.09, SRW, 1.80, false);
  partX(-Z + 0.09, DA0, SRW);
  partX(DA1, DB0, SRW);
  partX(DB1, 1.80, SRW);
  for (const [d0, d1] of [[DA0, DA1], [DB0, DB1]]){
    box(PT, PT_H - 2.05, d1 - d0, wallWhite, SRW, 2.05 + (PT_H - 2.05) / 2, (d0 + d1) / 2, false);
    box(PT + 0.06, 0.06, d1 - d0 + 0.10, steelBr, SRW, 2.05, (d0 + d1) / 2, false);
  }
  sign('أوضة فردية', 'SINGLE ROOM', SRW + 0.10, 2.34, (DA0 + DA1) / 2, 0.95, '#7a5a42', Math.PI / 2);
  sign('غرفة علاج', 'TREATMENT', SRW + 0.10, 2.34, (DB0 + DB1) / 2, 0.95, '#7a5a42', Math.PI / 2);
  /* لوحة جدول العنبر على وش الحيطة ناحية العنبر */
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#bdb29d'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#d8cbb4'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#3f3529', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(126,118,104,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(126,118,104,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
  });
  box(0.04, 1.00, 1.40, steelBr, SRW + 0.05, 1.70, 3.40, false);
  plane(1.32, 0.92, boardMat, SRW + 0.075, 1.70, 3.40, Math.PI / 2);
  /* كرسي فحص + خزانة في غرفة العلاج */
  box(0.70, 0.10, 1.80, frameMat, -8.10, 0.62, -0.90, false);
  box(0.66, 0.06, 1.74, sheetMat, -8.10, 0.69, -0.90, false);
  box(0.58, 0.08, 0.30, pillowMat, -8.10, 0.74, -1.66, false);
  for (const dz of [-0.72, 0.72]) cyl(0.045, 0.045, 0.58, 8, steelMat, -8.10, 0.30, -0.90 + dz, 'y');
  colliders.push({ x1: -8.48, z1: -1.84, x2: -7.72, z2: 0.04 });
  box(0.36, 1.10, 0.90, frameMat, -8.82, 1.30, -2.00, false);
  box(0.03, 0.90, 0.80, glassMat, -8.62, 1.30, -2.00, false);

  /* ---- سرير + كابينة + ترابيزة + كرسي + ستارة + مضخة ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xe3ecef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  bed(-7.50, -1);                                     /* السرير جوه الأوضة الفردية */
  for (const bx of [2.00, 4.20]) bed(bx, -1);
  for (const bx of [2.60, 4.80, 7.00]) bed(bx, 1);


  /* ---- محطة التمريض: جزيرة في نص العنبر ---- */
  const IS_X = 1.00, IS_Z = 0.20;
  box(3.40, 0.05, 0.62, woodMat, IS_X, 0.76, IS_Z + 0.78, false);
  box(3.32, 0.70, 0.56, woodDk, IS_X, 0.36, IS_Z + 0.78, false);
  box(3.46, 0.04, 0.66, steelBr, IS_X, 0.80, IS_Z + 0.78, false);
  colliders.push({ x1: IS_X - 1.70, z1: IS_Z + 0.47, x2: IS_X + 1.70, z2: IS_Z + 1.09 });
  for (const sx of [-1, 1]){
    box(0.62, 0.05, 1.76, woodMat, IS_X + sx * 1.45, 0.76, IS_Z + 0.06, false);
    box(0.56, 0.70, 1.68, woodDk, IS_X + sx * 1.45, 0.36, IS_Z + 0.06, false);
    box(0.66, 0.04, 1.80, steelBr, IS_X + sx * 1.45, 0.80, IS_Z + 0.06, false);
    colliders.push({ x1: IS_X + sx * 1.45 - 0.33, z1: IS_Z - 0.84, x2: IS_X + sx * 1.45 + 0.33, z2: IS_Z + 0.96 });
  }
  box(0.44, 0.02, 0.30, darkMat, IS_X - 0.90, 0.83, IS_Z + 0.74, false);
  box(0.03, 0.32, 0.36, darkMat, IS_X - 0.90, 0.99, IS_Z + 0.55, false);
  plane(0.32, 0.24, plateMat(320, 240, (g, cw, ch) => {
    g.fillStyle = '#f2f5f3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#cbd9d4'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#d6e2dd' : '#e3ebe7'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), IS_X - 0.90, 0.99, IS_Z + 0.556, Math.PI);
  box(0.36, 0.02, 0.14, darkMat, IS_X + 0.10, 0.815, IS_Z + 0.74, false);
  box(0.18, 0.06, 0.16, darkMat, IS_X + 0.70, 0.815, IS_Z + 0.74, false);
  box(0.26, 0.10, 0.34, paperMat, IS_X + 1.10, 0.865, IS_Z + 0.74, false);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(IS_X - 0.55, IS_Z - 0.30, Math.PI); nchair(IS_X + 0.60, IS_Z - 0.30, Math.PI);
  /* لوحة معلّقة فوق الجزيرة */
  for (const sx of [-0.62, 0.62]) box(0.03, 0.46, 0.03, steelBr, IS_X + sx, H - 0.23, IS_Z + 0.80, false);
  sign('محطة التمريض', 'NURSES STATION', IS_X, 2.42, IS_Z + 0.80, 1.85, '#7a5a42', 0);
  /* خزانة الأدوية على الحيطة الشمالية */
  box(1.60, 1.30, 0.34, frameMat, 7.30, 1.60, -ZI + 0.18, false);
  for (const dx of [-0.54, 0, 0.54]){
    box(0.50, 1.20, 0.02, glassMat, 7.30 + dx, 1.60, -ZI + 0.36, false);
    box(0.03, 0.10, 0.02, chromeMat, 7.30 + dx + 0.20, 1.60, -ZI + 0.38, false);
  }
  sign('خزانة الأدوية', 'MEDICINES', 7.30, 2.36, -ZI + 0.38, 1.05, '#7a5a42', 0);

  /* ---- ركن الجلوس في الغرب ---- */
  const arm = (ax, az, ry) => {
    box(0.62, 0.16, 0.60, blanketMat, ax, 0.42, az, false);
    rbox(0.62, 0.52, 0.14, blanketMat, ax + 0.28 * Math.sin(ry), 0.72, az + 0.28 * Math.cos(ry), ry);
    for (const sx of [-1, 1]) rbox(0.10, 0.30, 0.56, blanketMat, ax + sx * 0.26 * Math.cos(ry), 0.56, az - sx * 0.26 * Math.sin(ry), ry);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.34, 0.05, steelMat, ax + dx * 0.24, 0.17, az + dz * 0.22, false);
    colliders.push({ x1: ax - 0.34, z1: az - 0.34, x2: ax + 0.34, z2: az + 0.34 });
  };
  arm(-4.60, 0.40, Math.PI / 2); arm(-2.60, 0.40, -Math.PI / 2);
  cyl(0.40, 0.40, 0.05, 22, woodMat, -3.60, 0.52, 0.40, 'y');
  cyl(0.05, 0.06, 0.50, 10, steelMat, -3.60, 0.25, 0.40, 'y');
  cyl(0.24, 0.26, 0.03, 18, steelMat, -3.60, 0.02, 0.40, 'y');
  box(0.22, 0.10, 0.16, paperMat, -3.76, 0.60, 0.40, false);
  for (const bx of [-3.52, -3.40]) cyl(0.032, 0.032, 0.10, 10, glassMat, bx, 0.60, 0.47, 'y');
  colliders.push({ x1: -4.04, z1: 0.02, x2: -3.16, z2: 0.78 });
  cyl(0.18, 0.15, 0.38, 14, potMat, -5.90, 0.19, 1.30, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, -5.90 + Math.cos(a) * 0.17, 0.66, 1.30 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: -6.14, z1: 1.06, x2: -5.66, z2: 1.54 });

  /* ---- تجهيزات الممر ---- */
  const LN_X = -5.30, LN_Z = 4.40;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  const MD_X = 2.60, MD_Z = 2.00;
  box(0.56, 0.72, 0.44, frameMat, MD_X, 0.40, MD_Z, false);
  for (let k = 0; k < 4; k++){
    box(0.50, 0.14, 0.02, steelBr, MD_X, 0.20 + k * 0.17, MD_Z + 0.225, false);
    box(0.10, 0.02, 0.03, chromeMat, MD_X, 0.20 + k * 0.17, MD_Z + 0.245, false);
  }
  box(0.56, 0.04, 0.44, steelBr, MD_X, 0.78, MD_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, MD_X + dx * 0.22, 0.05, MD_Z + dz * 0.16, 'z');
  colliders.push({ x1: MD_X - 0.30, z1: MD_Z - 0.25, x2: MD_X + 0.30, z2: MD_Z + 0.25 });
  const WH_X = -5.40, WH_Z = 4.60;
  box(0.48, 0.06, 0.46, steelMat, WH_X, 0.48, WH_Z, false);
  rbox(0.48, 0.50, 0.06, steelMat, WH_X, 0.74, WH_Z - 0.22, 0);
  for (const sx of [-1, 1]){
    cyl(0.30, 0.30, 0.05, 18, new THREE.MeshStandardMaterial({ color: 0xa8c9d6, roughness: 0.45, emissive: 0x1c2a30, emissiveIntensity: 0.35 }), WH_X + sx * 0.28, 0.30, WH_Z + 0.10, 'x');
    box(0.04, 0.04, 0.90, steelMat, WH_X + sx * 0.26, 0.62, WH_Z + 0.05, false);
  }
  colliders.push({ x1: WH_X - 0.34, z1: WH_Z - 0.28, x2: WH_X + 0.34, z2: WH_Z + 0.42 });
  /* مياه + معقم + طفاية + سلة + ساعة */
  const WD_X = -XI + 0.30, WD_Z = 3.60;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xecece6, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x86bccf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#7a5a42', Math.PI / 2);
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe8ece9, roughness: 0.5 }), -6.30, 1.25, ZI - 0.07, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xac3d31, roughness: 0.7 }), -5.90, 0.30, 2.90, 'y');
  box(0.30, 0.44, 0.30, steelMat, -6.70, 0.22, 3.40, false);
  box(0.34, 0.03, 0.34, darkMat, -6.70, 0.45, 3.40, false);
  colliders.push({ x1: -6.88, z1: 3.22, x2: -6.52, z2: 3.58 });
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#faf8f2'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a3b3c';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 0.20); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 0.20, 'x');

  /* ---- إضاءة سقف ---- */
  for (const [px, pz] of [[-7.60, -4.10], [-8.00, -0.80]]){
    box(0.70, 0.03, 0.30, steelBr, px, H - 0.018, pz, false);
    box(0.64, 0.02, 0.24, ledMat, px, H - 0.036, pz, false);
  }
  for (const lx of [-6.0, -2.0, 2.0, 6.0]) for (const lz of [-3.00, 3.00]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xfff2e2, 0.62, 15, -4.2, 2.70, -3.0);
  P(0xfff2e2, 0.62, 15, -4.2, 2.70, 3.0);
  P(0xfff2e2, 0.56, 15, 3.4, 2.70, -3.0);
  P(0xfff2e2, 0.56, 15, 3.4, 2.70, 3.0);
  P(0xfff2e2, 0.50, 12, 2.60, 2.55, -4.20);
  P(0xfff2e2, 0.50, 12, 4.90, 2.55, 4.20);
  P(0xfff0dc, 0.42, 9, -7.60, 2.60, -4.10);
  P(0xfff0dc, 0.42, 9, -8.00, 2.60, -0.80);
  P(0xfff2e2, 0.46, 11, -7.4, 2.65, -4.4);
  P(0xfff2e2, 0.40, 10, 6.60, 2.60, 4.40);
  const amb = new THREE.AmbientLight(0xf6efe3, 0.30); scene.add(amb); lights.push(amb);
  { const hemi = new THREE.HemisphereLight(0xf7f4ee, 0xbfbcb4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward6', cleanScene: true, fog: { color: 0xefe8dd, density: 0 }, spawn: { x: -4.40, z: 4.90, yaw: -0.85, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward6', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}


/* ============ #34 عنبر ٣ (جناح رجالي) ============ */
async function buildWard3({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xdbe2e6);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;
  const XI = X - T / 2, ZI = Z - T / 2;
  let seed = 8123;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد دافية (جناح نسائي) ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xc3cfd6, roughness: 0.95 });
  const sandMat   = new THREE.MeshStandardMaterial({ color: 0x5d7181, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xd5dde1, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xe2e6e8, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeceff0, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x3a3b3c, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0x8fa3b3, roughness: 0.95 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xadb9bf, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0x8894a0, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfdfbf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xd3e2e4, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xd4cbb9, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x5c7f54, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x42613e, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f6f9fa'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#c3b6a2'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#7a5a42'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#3a3028', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#7b6d5e', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل دافية + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 178 + Math.floor(rnd() * 50);
      g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 10) + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(160,152,140,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), color: 0xe4eaee, roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات (فتحات محسوبة) ---- */
  const D_X = -7.40, D_W = 0.95, D_H = 2.10;
  const WC_Z = 4.90, WC_W = 0.90, WC_H = 2.05;
  const WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const NW = [-7.50, -3.60, -0.20, 3.20];      /* شبابيك شمال */
  const SW = [-3.60, -0.20, 3.20];             /* شبابيك جنوب */
  const BH = 1.05;

  const wallSegZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const winFillZ = (a, b, z) => {
    box(b - a, WY0, T, wallWhite, (a + b) / 2, WY0 / 2, z, false);
    box(b - a, H - WY1, T, wallWhite, (a + b) / 2, WY1 + (H - WY1) / 2, z, false);
    colliders.push({ x1: a, z1: z - T / 2, x2: b, z2: z + T / 2 });
  };
  const runZ = (z, ops) => {
    let cur = -X;
    for (const [a, b, kind] of ops){
      if (a - cur > 0.02) wallSegZ(cur, a, z);
      if (kind === 'win') winFillZ(a, b, z);
      else box(b - a, H - D_H, T, wallWhite, (a + b) / 2, D_H + (H - D_H) / 2, z, false);
      cur = b;
    }
    if (X - cur > 0.02) wallSegZ(cur, X, z);
  };
  const opsN = NW.map(x => [x - WINW/2, x + WINW/2, 'win']);
  const opsS = [[D_X - D_W/2, D_X + D_W/2, 'door']].concat(SW.map(x => [x - WINW/2, x + WINW/2, 'win']))
    .sort((p, q) => p[0] - q[0]);
  runZ(-Z, opsN);
  runZ(Z, opsS);
  /* شرق: باب دورة المياه */
  const wallSegX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSegX(-Z, WC_Z - WC_W/2, X);
  wallSegX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallSegX(-Z, Z, -X);

  /* ---- dado رملي ---- */
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, sandMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, sandMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  const dadoRunZ = (z, ops, ry) => {
    let cur = -X;
    for (const [a, b] of ops){ dadoZ(cur, a, z, ry); cur = b; }
    dadoZ(cur, X, z, ry);
  };
  dadoRunZ(-ZI + 0.01, opsN, 0);
  dadoRunZ(ZI - 0.01, opsS, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#b7d3e0'); gr.addColorStop(0.55, '#e2ebec'); gr.addColorStop(1, '#f2f0e8');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(158,172,168,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(128,146,148,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of NW) winAt(wx, -Z, -1);
  for (const wx of SW) winAt(wx, Z, 1);

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ٥', 'WARD 5', D_X, D_H + 0.30, Z - 0.11, 1.20, '#7a5a42', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  /* لوحة الجناح النسائي جانب الباب */
  const wingMat = plateMat(620, 200, (g, cw, ch) => {
    g.fillStyle = '#f6f9fa'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#aab7be'; g.lineWidth = 6; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = '#5d7f96'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'عنابر الرجال', 60, 78, '#26313a', cw - 50, cw / 2);
    fitText(g, 'MALE INPATIENT WARDS', 34, 150, '#5f7079', cw - 50, cw / 2);
  });
  const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.50), wingMat);
  wing.position.set(D_X + 1.55, 1.72, Z - 0.10); wing.rotation.y = Math.PI; group.add(wing);
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#7a5a42', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- أوضة فردية محفورة في الحيطة الشمالية + لوحة الجدول + خزانة الأدوية ---- */
  const PT_H = 2.70, PT = 0.12, SRX0 = -5.60, SRX1 = -2.80, SRZ = -3.00;
  const partZ = (x0, x1, z, dadoRy) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, PT_H, PT, wallWhite, (x0 + x1) / 2, PT_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - PT/2, x2: x1, z2: z + PT/2 });
    plane(x1 - x0, BH, sandMat, (x0 + x1) / 2, BH / 2, z + (dadoRy ? -1 : 1) * (PT/2 + 0.008), dadoRy ? Math.PI : 0);
  };
  const partX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(PT, PT_H, z1 - z0, wallWhite, x, PT_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - PT/2, z1: z0, x2: x + PT/2, z2: z1 });
    plane(z1 - z0, BH, sandMat, x + PT/2 + 0.008, BH / 2, (z0 + z1) / 2, Math.PI / 2);
  };
  const SD0 = -4.55, SD1 = -3.60;
  partX(-Z + 0.09, SRZ, SRX0);
  partX(-Z + 0.09, SRZ, SRX1);
  partZ(SRX0, SD0, SRZ, true);
  partZ(SD1, SRX1, SRZ, true);
  box(PT, PT_H - 2.05, SD1 - SD0, wallWhite, (SD0 + SD1) / 2, 2.05 + (PT_H - 2.05) / 2, SRZ, false);
  box(SD1 - SD0 + 0.10, 0.06, PT + 0.06, steelBr, (SD0 + SD1) / 2, 2.05, SRZ, false);
  sign('أوضة فردية', 'SINGLE ROOM', (SD0 + SD1) / 2, 2.36, SRZ + PT/2 + 0.02, 0.76, '#42566b', 0);
  /* لوحة جدول العنبر على الحيطة الغربية */
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f4f6f6'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#aeb8bd'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#c3ced3'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#2c3438', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(96,110,118,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(96,110,118,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
  });
  box(0.04, 1.00, 1.40, steelBr, -XI + 0.05, 1.70, 1.20, false);
  plane(1.32, 0.92, boardMat, -XI + 0.075, 1.70, 1.20, Math.PI / 2);
  /* خزانة الأدوية على الحيطة الشمالية غرب الأوضة */
  box(1.60, 1.30, 0.34, frameMat, -7.70, 1.60, -ZI + 0.18, false);
  for (const dx of [-0.54, 0, 0.54]){
    box(0.50, 1.20, 0.02, glassMat, -7.70 + dx, 1.60, -ZI + 0.36, false);
    box(0.03, 0.10, 0.02, chromeMat, -7.70 + dx + 0.20, 1.60, -ZI + 0.38, false);
  }
  sign('خزانة الأدوية', 'MEDICINES', -7.70, 2.36, -ZI + 0.38, 1.05, '#42566b', 0);

  /* ---- سرير + كابينة + ترابيزة + كرسي + ستارة + مضخة ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xe3ecef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  bed(-4.20, -1);                                     /* السرير جوه الأوضة الفردية */
  for (const bx of [1.00, 3.20]) bed(bx, -1);
  for (const bx of [-3.40, -1.20, 1.00, 3.20]) bed(bx, 1);
  /* سكة ستارة متصلة على صف الأسرّة الجنوبي */
  box(8.60, 0.06, 0.06, steelBr, -0.10, 2.14, ZI - 1.55, false);


  /* ---- محطة التمريض: كاونتر L على الحيطة الشرقية ---- */
  const NS_Z0 = -0.40, NS_Z1 = 3.40;
  box(0.62, 0.05, NS_Z1 - NS_Z0, woodMat, XI - 0.31, 0.76, (NS_Z0 + NS_Z1) / 2, false);
  box(0.56, 0.70, NS_Z1 - NS_Z0 - 0.08, woodDk, XI - 0.31, 0.36, (NS_Z0 + NS_Z1) / 2, false);
  box(0.66, 0.04, NS_Z1 - NS_Z0 + 0.04, steelBr, XI - 0.31, 0.80, (NS_Z0 + NS_Z1) / 2, false);
  colliders.push({ x1: XI - 0.64, z1: NS_Z0, x2: XI - 0.02, z2: NS_Z1 });
  box(2.20, 0.05, 0.62, woodMat, 7.80, 0.76, NS_Z0 - 0.31, false);
  box(2.12, 0.70, 0.56, woodDk, 7.80, 0.36, NS_Z0 - 0.31, false);
  box(2.24, 0.04, 0.66, steelBr, 7.80, 0.80, NS_Z0 - 0.31, false);
  colliders.push({ x1: 6.70, z1: NS_Z0 - 0.64, x2: 8.90, z2: NS_Z0 + 0.02 });
  /* تجهيزات الكاونتر */
  box(0.30, 0.02, 0.44, darkMat, XI - 0.36, 0.83, 1.10, false);
  box(0.36, 0.32, 0.03, darkMat, XI - 0.55, 0.99, 1.10, false);
  plane(0.32, 0.24, plateMat(320, 240, (g, cw, ch) => {
    g.fillStyle = '#f2f5f3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#cbd9d4'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#d6e2dd' : '#e3ebe7'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), XI - 0.566, 0.99, 1.10, -Math.PI / 2);
  box(0.14, 0.02, 0.36, darkMat, XI - 0.36, 0.815, 2.10, false);
  box(0.16, 0.06, 0.18, darkMat, XI - 0.36, 0.815, 2.70, false);
  box(0.34, 0.10, 0.26, paperMat, XI - 0.36, 0.865, 3.10, false);
  box(0.22, 0.02, 0.30, darkMat, 7.60, 0.83, NS_Z0 - 0.31, false);
  sign('محطة التمريض', 'NURSES STATION', XI - 0.64, 2.30, 1.50, 1.85, '#42566b', -Math.PI / 2);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(8.00, 0.60, -Math.PI / 2); nchair(8.00, 1.90, -Math.PI / 2);

  /* ---- ركن جلوس صغير في الركن الشمالي الشرقي ---- */
  const arm = (ax, az, ry) => {
    box(0.62, 0.16, 0.60, blanketMat, ax, 0.42, az, false);
    rbox(0.62, 0.52, 0.14, blanketMat, ax + 0.28 * Math.sin(ry), 0.72, az + 0.28 * Math.cos(ry), ry);
    for (const sx of [-1, 1]) rbox(0.10, 0.30, 0.56, blanketMat, ax + sx * 0.26 * Math.cos(ry), 0.56, az - sx * 0.26 * Math.sin(ry), ry);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.34, 0.05, steelMat, ax + dx * 0.24, 0.17, az + dz * 0.22, false);
    colliders.push({ x1: ax - 0.34, z1: az - 0.34, x2: ax + 0.34, z2: az + 0.34 });
  };
  arm(6.60, -5.10, 0); arm(8.20, -4.60, -Math.PI / 2);
  cyl(0.38, 0.38, 0.05, 22, woodMat, 7.30, 0.52, -3.90, 'y');
  cyl(0.05, 0.06, 0.50, 10, steelMat, 7.30, 0.25, -3.90, 'y');
  cyl(0.23, 0.25, 0.03, 18, steelMat, 7.30, 0.02, -3.90, 'y');
  box(0.22, 0.10, 0.16, paperMat, 7.16, 0.60, -3.90, false);
  colliders.push({ x1: 6.88, z1: -4.32, x2: 7.72, z2: -3.48 });
  cyl(0.18, 0.15, 0.38, 14, potMat, 5.60, 0.19, -5.40, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, 5.60 + Math.cos(a) * 0.17, 0.66, -5.40 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: 5.36, z1: -5.64, x2: 5.84, z2: -5.16 });

  /* ---- تجهيزات الممر ---- */
  const LN_X = -8.00, LN_Z = 2.60;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  const MD_X = 2.60, MD_Z = 2.00;
  box(0.56, 0.72, 0.44, frameMat, MD_X, 0.40, MD_Z, false);
  for (let k = 0; k < 4; k++){
    box(0.50, 0.14, 0.02, steelBr, MD_X, 0.20 + k * 0.17, MD_Z + 0.225, false);
    box(0.10, 0.02, 0.03, chromeMat, MD_X, 0.20 + k * 0.17, MD_Z + 0.245, false);
  }
  box(0.56, 0.04, 0.44, steelBr, MD_X, 0.78, MD_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, MD_X + dx * 0.22, 0.05, MD_Z + dz * 0.16, 'z');
  colliders.push({ x1: MD_X - 0.30, z1: MD_Z - 0.25, x2: MD_X + 0.30, z2: MD_Z + 0.25 });
  const WH_X = 5.40, WH_Z = 4.60;
  box(0.48, 0.06, 0.46, steelMat, WH_X, 0.48, WH_Z, false);
  rbox(0.48, 0.50, 0.06, steelMat, WH_X, 0.74, WH_Z - 0.22, 0);
  for (const sx of [-1, 1]){
    cyl(0.30, 0.30, 0.05, 18, new THREE.MeshStandardMaterial({ color: 0xa8c9d6, roughness: 0.45, emissive: 0x1c2a30, emissiveIntensity: 0.35 }), WH_X + sx * 0.28, 0.30, WH_Z + 0.10, 'x');
    box(0.04, 0.04, 0.90, steelMat, WH_X + sx * 0.26, 0.62, WH_Z + 0.05, false);
  }
  colliders.push({ x1: WH_X - 0.34, z1: WH_Z - 0.28, x2: WH_X + 0.34, z2: WH_Z + 0.42 });
  /* مياه + معقم + طفاية + سلة + ساعة */
  const WD_X = -XI + 0.30, WD_Z = 3.60;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xecece6, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x86bccf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#7a5a42', Math.PI / 2);
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe8ece9, roughness: 0.5 }), -6.30, 1.25, ZI - 0.07, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xac3d31, roughness: 0.7 }), -5.90, 0.30, 2.90, 'y');
  box(0.30, 0.44, 0.30, steelMat, -6.70, 0.22, 3.40, false);
  box(0.34, 0.03, 0.34, darkMat, -6.70, 0.45, 3.40, false);
  colliders.push({ x1: -6.88, z1: 3.22, x2: -6.52, z2: 3.58 });
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#faf8f2'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a3b3c';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 0.20); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 0.20, 'x');

  /* ---- إضاءة سقف ---- */
  for (const [px, pz] of [[-4.20, -4.30], [-8.00, 0.60]]){
    box(0.70, 0.03, 0.30, steelBr, px, H - 0.018, pz, false);
    box(0.64, 0.02, 0.24, ledMat, px, H - 0.036, pz, false);
  }
  for (const lx of [-6.0, -2.0, 2.0, 6.0]) for (const lz of [-3.00, 3.00]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xf2f7ff, 0.46, 15, -4.2, 2.70, -3.0);
  P(0xf2f7ff, 0.46, 15, -4.2, 2.70, 3.0);
  P(0xf2f7ff, 0.42, 15, 3.4, 2.70, -3.0);
  P(0xf2f7ff, 0.42, 15, 3.4, 2.70, 3.0);
  P(0xf2f7ff, 0.40, 12, 2.60, 2.55, -4.20);
  P(0xf2f7ff, 0.40, 12, 4.90, 2.55, 4.20);
  P(0xf2f7ff, 0.38, 9, -4.20, 2.60, -4.30);
  P(0xf2f7ff, 0.34, 9, -8.00, 2.60, 0.60);
  P(0xfff2e2, 0.46, 11, -7.4, 2.65, -4.4);
  P(0xfff2e2, 0.40, 10, 6.60, 2.60, 4.40);
  const amb = new THREE.AmbientLight(0xf6efe3, 0.30); scene.add(amb); lights.push(amb);
  { const hemi = new THREE.HemisphereLight(0xf7f4ee, 0xbfbcb4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward3', cleanScene: true, fog: { color: 0xefe8dd, density: 0 }, spawn: { x: -6.80, z: 3.00, yaw: -1.45, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward3', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}


/* ============ #35 عنبر ٤ (جناح رجالي) ============ */
async function buildWard4({ scene, quality, roomDef }){
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(0xdbe2e6);
  scene.fog = null;
  const colliders = [], lights = [];
  const W = 18.0, D = 12.0, H = 3.0, T = 0.18;
  const X = W / 2, Z = D / 2;
  const XI = X - T / 2, ZI = Z - T / 2;
  let seed = 4471;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const box = (w, h, d, mat, x, y, z, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
    if (solid) colliders.push({ x1: x - w/2, z1: z - d/2, x2: x + w/2, z2: z + d/2 });
    return m;
  };
  const rbox = (w, h, d, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; group.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, axis) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    m.receiveShadow = true; group.add(m);
    return m;
  };
  const plane = (w, h, mat, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (ry !== undefined) m.rotation.y = ry;
    group.add(m); return m;
  };

  /* ---- مواد دافية (جناح نسائي) ---- */
  const wallWhite = new THREE.MeshStandardMaterial({ color: 0xc3cfd6, roughness: 0.95 });
  const sandMat   = new THREE.MeshStandardMaterial({ color: 0x5d7181, roughness: 0.93 });
  const ceilMat   = new THREE.MeshStandardMaterial({ color: 0xd5dde1, roughness: 0.98 });
  const steelMat  = new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 0.12, roughness: 0.45 });
  const steelBr   = new THREE.MeshStandardMaterial({ color: 0xe2e6e8, metalness: 0.15, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeceff0, metalness: 0.2, roughness: 0.28 });
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x3a3b3c, roughness: 0.72 });
  const frameMat  = new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.55 });
  const castorMat = new THREE.MeshStandardMaterial({ color: 0xc4cbcf, roughness: 0.55, emissive: 0x2e3336, emissiveIntensity: 0.55 });
  const bedShadowMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,0.66)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  const sheetMat  = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.9 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.92 });
  const blanketMat= new THREE.MeshStandardMaterial({ color: 0x8fa3b3, roughness: 0.95 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x6a6255, roughness: 0.75, emissive: 0x000000, emissiveIntensity: 0 });
  const woodMat   = new THREE.MeshStandardMaterial({ color: 0xadb9bf, roughness: 0.72 });
  const woodDk    = new THREE.MeshStandardMaterial({ color: 0x8894a0, roughness: 0.75 });
  const paperMat  = new THREE.MeshStandardMaterial({ color: 0xfdfbf6, roughness: 0.95 });
  const glassMat  = new THREE.MeshStandardMaterial({ color: 0xd3e2e4, transparent: true, opacity: 0.26, roughness: 0.06 });
  const ledMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 1.0, roughness: 0.35 });
  const potMat    = new THREE.MeshStandardMaterial({ color: 0xd4cbb9, roughness: 0.9 });
  const greenMat  = new THREE.MeshStandardMaterial({ color: 0x5c7f54, roughness: 0.85 });
  const greenDk   = new THREE.MeshStandardMaterial({ color: 0x42613e, roughness: 0.85 });
  const curtMat   = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

  const plateMat = (cw, ch, draw) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); draw(g, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const fitText = (g, txt, px, y, col, maxW, x) => {
    let f = px; const fam = '"Tahoma","Segoe UI","DejaVu Sans",sans-serif';
    g.font = 'bold ' + f + 'px ' + fam;
    const w0 = g.measureText(txt).width;
    if (w0 > maxW){ f = Math.max(9, Math.floor(f * maxW / w0)); g.font = 'bold ' + f + 'px ' + fam; }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
  };
  const sign = (ar, en, x, y, z, w, accent, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.30), plateMat(512, 154, (g, cw, ch) => {
      g.fillStyle = '#f6f9fa'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#c3b6a2'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = accent || '#7a5a42'; g.fillRect(0, 0, cw, 8);
      fitText(g, ar, 56, 60, '#3a3028', cw - 40, cw / 2);
      if (en) fitText(g, en, 34, 114, '#7b6d5e', cw - 40, cw / 2);
    }));
    m.position.set(x, y, z); m.rotation.y = ry === undefined ? Math.PI : ry; group.add(m);
  };

  /* ---- أرضية فينيل دافية + سقف ---- */
  const floorTex = () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++){
      const v = 178 + Math.floor(rnd() * 50);
      g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 10) + ',0.45)';
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 0.7 + rnd() * 1.7, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(160,152,140,0.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++){
      g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 2.4, D / 2.4);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), color: 0xe4eaee, roughness: 0.62, metalness: 0.02 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; group.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ce.rotation.x = Math.PI / 2; ce.position.y = H; group.add(ce);

  /* ---- حياط بفتحات (فتحات محسوبة) ---- */
  const D_X = -7.40, D_W = 0.95, D_H = 2.10;
  const WC_Z = -3.40, WC_W = 0.90, WC_H = 2.05;
  const WINW = 1.90, WY0 = 0.90, WY1 = 2.40;
  const NW = [-7.50, -3.60, -0.20, 3.20];      /* شبابيك شمال */
  const SW = [-3.60, -0.20, 3.20];             /* شبابيك جنوب */
  const BH = 1.05;

  const wallSegZ = (x0, x1, z) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, H, T, wallWhite, (x0 + x1) / 2, H / 2, z, false);
    colliders.push({ x1: x0, z1: z - T / 2, x2: x1, z2: z + T / 2 });
  };
  const winFillZ = (a, b, z) => {
    box(b - a, WY0, T, wallWhite, (a + b) / 2, WY0 / 2, z, false);
    box(b - a, H - WY1, T, wallWhite, (a + b) / 2, WY1 + (H - WY1) / 2, z, false);
    colliders.push({ x1: a, z1: z - T / 2, x2: b, z2: z + T / 2 });
  };
  const runZ = (z, ops) => {
    let cur = -X;
    for (const [a, b, kind] of ops){
      if (a - cur > 0.02) wallSegZ(cur, a, z);
      if (kind === 'win') winFillZ(a, b, z);
      else box(b - a, H - D_H, T, wallWhite, (a + b) / 2, D_H + (H - D_H) / 2, z, false);
      cur = b;
    }
    if (X - cur > 0.02) wallSegZ(cur, X, z);
  };
  const opsN = NW.map(x => [x - WINW/2, x + WINW/2, 'win']);
  const opsS = [[D_X - D_W/2, D_X + D_W/2, 'door']].concat(SW.map(x => [x - WINW/2, x + WINW/2, 'win']))
    .sort((p, q) => p[0] - q[0]);
  runZ(-Z, opsN);
  runZ(Z, opsS);
  /* شرق: باب دورة المياه */
  const wallSegX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(T, H, z1 - z0, wallWhite, x, H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - T / 2, z1: z0, x2: x + T / 2, z2: z1 });
  };
  wallSegX(-Z, WC_Z - WC_W/2, X);
  wallSegX(WC_Z + WC_W/2, Z, X);
  box(T, H - WC_H, WC_W, wallWhite, X, WC_H + (H - WC_H) / 2, WC_Z, false);
  wallSegX(-Z, Z, -X);

  /* ---- dado رملي ---- */
  const dadoZ = (x0, x1, z, ry) => {
    if (Math.abs(x1 - x0) < 0.02) return;
    plane(Math.abs(x1 - x0), BH, sandMat, (x0 + x1) / 2, BH / 2, z, ry);
    box(Math.abs(x1 - x0), 0.03, 0.02, steelBr, (x0 + x1) / 2, BH + 0.015, z + (ry === 0 ? 0.012 : -0.012), false);
  };
  const dadoX = (z0, z1, x, ry) => {
    if (Math.abs(z1 - z0) < 0.02) return;
    plane(Math.abs(z1 - z0), BH, sandMat, x, BH / 2, (z0 + z1) / 2, ry);
    box(0.02, 0.03, Math.abs(z1 - z0), steelBr, x + (ry > 0 ? 0.012 : -0.012), BH + 0.015, (z0 + z1) / 2, false);
  };
  const dadoRunZ = (z, ops, ry) => {
    let cur = -X;
    for (const [a, b] of ops){ dadoZ(cur, a, z, ry); cur = b; }
    dadoZ(cur, X, z, ry);
  };
  dadoRunZ(-ZI + 0.01, opsN, 0);
  dadoRunZ(ZI - 0.01, opsS, Math.PI);
  dadoX(-Z, WC_Z - WC_W/2, XI - 0.01, -Math.PI / 2);
  dadoX(WC_Z + WC_W/2, Z, XI - 0.01, -Math.PI / 2);
  dadoX(-Z, Z, -XI + 0.01, Math.PI / 2);

  /* ---- شبابيك + سما + ستاير ---- */
  const skyMat = plateMat(512, 384, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#b7d3e0'); gr.addColorStop(0.55, '#e2ebec'); gr.addColorStop(1, '#f2f0e8');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cw * 0.30, ch * 0.22, cw * 0.17, ch * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cw * 0.74, ch * 0.30, cw * 0.12, ch * 0.04, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(158,172,168,0.34)';
    for (let k = 0; k < 7; k++) g.fillRect(k * cw / 7 + 4, ch * 0.60, cw / 7 - 8, ch * 0.40);
    g.fillStyle = 'rgba(128,146,148,0.45)'; g.fillRect(0, ch * 0.58, cw, ch * 0.025);
  });
  const winAt = (wx, wz, side) => {
    const cy = (WY0 + WY1) / 2, zf = wz - side * 0.05, zs = wz + side * 0.10;
    plane(WINW + 0.12, WY1 - WY0 + 0.12, skyMat, wx, cy, zs, side > 0 ? Math.PI : 0);
    plane(WINW, WY1 - WY0, glassMat, wx, cy, zf, side > 0 ? Math.PI : 0);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY0 - 0.02, wz - side * 0.03, false);
    box(WINW + 0.12, 0.07, 0.07, steelBr, wx, WY1 + 0.02, wz - side * 0.03, false);
    for (const xx of [wx - WINW/2 - 0.03, wx, wx + WINW/2 + 0.03]) box(0.06, WY1 - WY0 + 0.10, 0.07, steelBr, xx, cy, wz - side * 0.03, false);
    const cz = wz - side * 0.14;
    for (let k = 0; k < 5; k++) box(0.16, 1.62, 0.07, curtMat, wx - WINW/2 + 0.06 + k * 0.15, 1.62, cz, false);
    cyl(0.016, 0.016, WINW + 0.30, 8, chromeMat, wx, WY1 + 0.14, cz, 'x');
  };
  for (const wx of NW) winAt(wx, -Z, -1);
  for (const wx of SW) winAt(wx, Z, 1);

  /* ---- أبواب ---- */
  box(D_W + 0.14, 0.07, 0.10, steelBr, D_X, D_H + 0.035, Z - 0.05, false);
  for (const sx of [-1, 1]) box(0.07, D_H, 0.10, steelBr, D_X + sx * (D_W / 2 + 0.035), D_H / 2, Z - 0.05, false);
  box(D_W, D_H, 0.05, woodMat, D_X, D_H / 2, Z - 0.045, false);
  box(D_W - 0.20, 0.46, 0.02, woodDk, D_X, 1.42, Z - 0.075, false);
  box(0.10, 0.03, 0.05, chromeMat, D_X + D_W / 2 - 0.10, 1.02, Z - 0.085, false);
  sign('عنبر ٥', 'WARD 5', D_X, D_H + 0.30, Z - 0.11, 1.20, '#7a5a42', Math.PI);
  colliders.push({ x1: D_X - D_W / 2, z1: Z - 0.13, x2: D_X + D_W / 2, z2: Z + 0.13 });
  /* لوحة الجناح النسائي جانب الباب */
  const wingMat = plateMat(620, 200, (g, cw, ch) => {
    g.fillStyle = '#f6f9fa'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#aab7be'; g.lineWidth = 6; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = '#5d7f96'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'عنابر الرجال', 60, 78, '#26313a', cw - 50, cw / 2);
    fitText(g, 'MALE INPATIENT WARDS', 34, 150, '#5f7079', cw - 50, cw / 2);
  });
  const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.50), wingMat);
  wing.position.set(D_X + 1.55, 1.72, Z - 0.10); wing.rotation.y = Math.PI; group.add(wing);
  box(0.10, 0.07, WC_W + 0.14, steelBr, XI - 0.05, WC_H + 0.035, WC_Z, false);
  box(0.05, WC_H, WC_W, frameMat, XI - 0.045, WC_H / 2, WC_Z, false);
  box(0.06, 0.03, 0.10, chromeMat, XI - 0.08, 1.00, WC_Z - 0.30, false);
  sign('دورة مياه', 'WC', XI - 0.10, WC_H + 0.26, WC_Z, 0.80, '#7a5a42', -Math.PI / 2);
  colliders.push({ x1: XI - 0.13, z1: WC_Z - WC_W / 2, x2: XI + 0.13, z2: WC_Z + WC_W / 2 });

  /* ---- أوضتين فرديتين على الحيطة الجنوبية ---- */
  const PT_H = 2.70, PT = 0.12, SRZ0 = 2.80;
  const partZ = (x0, x1, z, dadoRy) => {
    if (x1 - x0 < 0.02) return;
    box(x1 - x0, PT_H, PT, wallWhite, (x0 + x1) / 2, PT_H / 2, z, false);
    colliders.push({ x1: x0, z1: z - PT/2, x2: x1, z2: z + PT/2 });
    plane(x1 - x0, BH, sandMat, (x0 + x1) / 2, BH / 2, z + (dadoRy ? -1 : 1) * (PT/2 + 0.008), dadoRy ? Math.PI : 0);
  };
  const partX = (z0, z1, x) => {
    if (z1 - z0 < 0.02) return;
    box(PT, PT_H, z1 - z0, wallWhite, x, PT_H / 2, (z0 + z1) / 2, false);
    colliders.push({ x1: x - PT/2, z1: z0, x2: x + PT/2, z2: z1 });
    plane(z1 - z0, BH, sandMat, x + PT/2 + 0.008, BH / 2, (z0 + z1) / 2, Math.PI / 2);
  };
  const RA0 = -1.20, RA1 = 1.60, RB0 = 2.20, RB1 = 5.00;
  const DA0 = -0.55, DA1 = 0.40, DB0 = 3.05, DB1 = 4.00;
  partX(SRZ0, Z - 0.09, RA0); partX(SRZ0, Z - 0.09, RA1);
  partX(SRZ0, Z - 0.09, RB0); partX(SRZ0, Z - 0.09, RB1);
  partZ(RA0, DA0, SRZ0, false); partZ(DA1, RA1, SRZ0, false);
  partZ(RB0, DB0, SRZ0, false); partZ(DB1, RB1, SRZ0, false);
  for (const [d0, d1] of [[DA0, DA1], [DB0, DB1]]){
    box(d1 - d0, PT_H - 2.05, PT, wallWhite, (d0 + d1) / 2, 2.05 + (PT_H - 2.05) / 2, SRZ0, false);
    box(d1 - d0 + 0.10, 0.06, PT + 0.06, steelBr, (d0 + d1) / 2, 2.05, SRZ0, false);
  }
  sign('أوضة فردية ١', 'SINGLE ROOM 1', (DA0 + DA1) / 2, 2.36, SRZ0 - PT/2 - 0.02, 0.80, '#42566b', Math.PI);
  sign('أوضة فردية ٢', 'SINGLE ROOM 2', (DB0 + DB1) / 2, 2.36, SRZ0 - PT/2 - 0.02, 0.80, '#42566b', Math.PI);
  /* لوحة جدول العنبر على الحيطة الشرقية */
  const boardMat = plateMat(560, 400, (g, cw, ch) => {
    g.fillStyle = '#f4f6f6'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#aeb8bd'; g.lineWidth = 10; g.strokeRect(5, 5, cw - 10, ch - 10);
    g.fillStyle = '#c3ced3'; g.fillRect(28, 24, cw - 56, 26);
    fitText(g, 'جدول العنبر', 20, 38, '#2c3438', cw - 80, cw / 2);
    for (let r = 0; r < 6; r++){
      g.fillStyle = 'rgba(96,110,118,0.25)'; g.fillRect(30, 74 + r * 50, cw - 60, 2);
      g.fillStyle = 'rgba(96,110,118,0.16)'; g.fillRect(30, 90 + r * 50, cw - 60 - (r % 3) * 60, 8);
    }
  });
  box(0.04, 1.00, 1.40, steelBr, XI - 0.05, 1.70, 1.60, false);
  plane(1.32, 0.92, boardMat, XI - 0.075, 1.70, 1.60, -Math.PI / 2);
  /* خزانة الأدوية على الحيطة الشرقية */
  box(0.34, 1.30, 1.60, frameMat, XI - 0.18, 1.60, -0.60, false);
  for (const dz of [-0.54, 0, 0.54]){
    box(0.02, 1.20, 0.50, glassMat, XI - 0.36, 1.60, -0.60 + dz, false);
    box(0.03, 0.10, 0.02, chromeMat, XI - 0.38, 1.60, -0.60 + dz + 0.20, false);
  }
  sign('خزانة الأدوية', 'MEDICINES', XI - 0.36, 2.36, -0.60, 1.05, '#42566b', -Math.PI / 2);

  /* ---- سرير + كابينة + ترابيزة + كرسي + ستارة + مضخة ---- */
  const bed = (bx, side) => {
    const dir = -side;
    const headZ = side * (ZI - 0.10);
    const BL = 1.95, BW = 0.95, cz = headZ + dir * (BL / 2);
    box(BW + 0.62, 0.002, BL + 0.62, bedShadowMat, bx, 0.008, cz, false);
    box(BW, 0.20, BL, bedFrameMat, bx, 0.50, cz, false);
    box(BW - 0.08, 0.16, BL - 0.10, sheetMat, bx, 0.68, cz, false);
    box(BW - 0.14, 0.09, BL - 0.30, sheetMat, bx, 0.79, cz + dir * 0.06, false);
    box(0.56, 0.11, 0.34, pillowMat, bx, 0.80, headZ + dir * 0.30, false);
    box(0.90, 0.07, 1.15, blanketMat, bx, 0.80, cz + dir * 0.34, false);
    box(BW, 0.58, 0.07, bedFrameMat, bx, 0.86, headZ + dir * 0.04, false);
    box(BW - 0.06, 0.42, 0.06, bedFrameMat, bx, 0.62, headZ + dir * (BL - 0.02), false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      box(0.055, 0.34, 0.055, castorMat, bx + dx * (BW / 2 - 0.09), 0.245, cz + dz * (BL / 2 - 0.12), false);
      cyl(0.030, 0.030, 0.06, 8, castorMat, bx + dx * (BW / 2 - 0.09), 0.045, cz + dz * (BL / 2 - 0.12), 'z');
    }
    for (const sx of [-1, 1]) box(0.035, 0.24, 1.05, steelBr, bx + sx * (BW / 2 + 0.02), 0.95, cz + dir * 0.10, false);
    colliders.push({ x1: bx - BW/2 - 0.05, z1: Math.min(headZ, cz + dir * BL/2), x2: bx + BW/2 + 0.05, z2: Math.max(headZ, cz + dir * BL/2) });
    const cx2 = bx + 0.78, cz2 = headZ + dir * 0.34;
    box(0.44, 0.60, 0.44, woodMat, cx2, 0.31, cz2, false);
    box(0.46, 0.04, 0.46, woodDk, cx2, 0.63, cz2, false);
    box(0.40, 0.02, 0.02, steelBr, cx2, 0.48, cz2 + 0.23, false);
    box(0.09, 0.02, 0.03, chromeMat, cx2, 0.48, cz2 + 0.245, false);
    cyl(0.035, 0.035, 0.18, 10, glassMat, cx2 - 0.12, 0.74, cz2, 'y');
    box(0.07, 0.10, 0.07, paperMat, cx2 + 0.12, 0.70, cz2, false);
    colliders.push({ x1: cx2 - 0.24, z1: cz2 - 0.24, x2: cx2 + 0.24, z2: cz2 + 0.24 });
    cyl(0.03, 0.03, 0.84, 8, steelMat, bx - 0.60, 0.42, cz + dir * 0.20, 'y');
    box(0.30, 0.03, 0.36, steelMat, bx - 0.60, 0.03, cz + dir * 0.20, false);
    box(0.66, 0.04, 0.40, woodMat, bx - 0.26, 0.85, cz + dir * 0.20, false);
    const vx = bx - 0.82, vz = headZ + dir * 0.62;
    box(0.42, 0.05, 0.40, blanketMat, vx, 0.44, vz, false);
    box(0.42, 0.44, 0.05, blanketMat, vx, 0.68, vz - dir * 0.19, false);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.04, 0.42, 0.04, steelMat, vx + dx * 0.17, 0.21, vz + dz * 0.16, false);
    colliders.push({ x1: vx - 0.23, z1: vz - 0.23, x2: vx + 0.23, z2: vz + 0.23 });
    box(0.05, 0.05, 2.20, steelBr, bx - 0.78, 2.10, headZ + dir * 1.10, false);
    box(1.65, 0.05, 0.05, steelBr, bx - 0.02, 2.10, headZ + dir * 0.03, false);
    for (let k = 0; k < 5; k++)
      box(0.035, 1.70, 0.19, curtMat, bx - 0.78, 1.25, headZ + dir * (0.22 + k * 0.19), false);
    cyl(0.018, 0.018, 1.62, 6, chromeMat, bx + 0.66, 0.81, headZ + dir * 0.20, 'y');
    box(0.16, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: 0xe3ecef, transparent: true, opacity: 0.75, roughness: 0.4 }), bx + 0.66, 1.50, headZ + dir * 0.20, false);
  };
  bed(-6.40, -1); bed(-4.00, -1); bed(-1.60, -1); bed(0.80, -1); bed(3.20, -1);
  bed(0.20, 1); bed(3.60, 1);                         /* جوه الأوض الفردية الجنوبية */


  /* ---- محطة التمريض: كاونتر مستقيم على الحيطة الغربية ---- */
  const NS_Z0 = -2.20, NS_Z1 = 2.20;
  box(0.62, 0.05, NS_Z1 - NS_Z0, woodMat, -XI + 0.31, 0.76, (NS_Z0 + NS_Z1) / 2, false);
  box(0.56, 0.70, NS_Z1 - NS_Z0 - 0.10, woodDk, -XI + 0.31, 0.36, (NS_Z0 + NS_Z1) / 2, false);
  box(0.66, 0.04, NS_Z1 - NS_Z0 + 0.06, steelBr, -XI + 0.31, 0.80, (NS_Z0 + NS_Z1) / 2, false);
  colliders.push({ x1: -XI + 0.02, z1: NS_Z0, x2: -XI + 0.64, z2: NS_Z1 });
  /* تجهيزات الكاونتر */
  box(0.30, 0.02, 0.44, darkMat, -XI + 0.36, 0.83, -1.10, false);
  box(0.36, 0.32, 0.03, darkMat, -XI + 0.55, 0.99, -1.10, false);
  plane(0.32, 0.24, plateMat(320, 240, (g, cw, ch) => {
    g.fillStyle = '#f2f5f3'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#cbd9d4'; g.fillRect(0, 0, cw, 18);
    for (let k = 0; k < 6; k++){ g.fillStyle = k % 2 ? '#d6e2dd' : '#e3ebe7'; g.fillRect(12, 32 + k * 32, cw - 24 - (k % 3) * 30, 18); }
  }), -XI + 0.566, 0.99, -1.10, Math.PI / 2);
  box(0.14, 0.02, 0.36, darkMat, -XI + 0.36, 0.815, 0.10, false);
  box(0.16, 0.06, 0.18, darkMat, -XI + 0.36, 0.815, 0.70, false);
  box(0.34, 0.10, 0.26, paperMat, -XI + 0.36, 0.865, 1.30, false);
  sign('محطة التمريض', 'NURSES STATION', -XI + 0.64, 2.30, 0.00, 1.85, '#42566b', Math.PI / 2);
  const nchair = (cx, cz, ry) => {
    box(0.44, 0.06, 0.42, blanketMat, cx, 0.45, cz, false);
    rbox(0.44, 0.46, 0.06, blanketMat, cx + 0.21 * Math.sin(ry), 0.70, cz + 0.21 * Math.cos(ry), ry);
    cyl(0.04, 0.05, 0.30, 8, steelMat, cx, 0.23, cz, 'y');
    colliders.push({ x1: cx - 0.24, z1: cz - 0.24, x2: cx + 0.24, z2: cz + 0.24 });
  };
  nchair(-7.90, -1.30, Math.PI / 2); nchair(-7.90, 0.60, Math.PI / 2);

  /* ---- ركن جلوس في الركن الجنوبي الشرقي ---- */
  const arm = (ax, az, ry) => {
    box(0.62, 0.16, 0.60, blanketMat, ax, 0.42, az, false);
    rbox(0.62, 0.52, 0.14, blanketMat, ax + 0.28 * Math.sin(ry), 0.72, az + 0.28 * Math.cos(ry), ry);
    for (const sx of [-1, 1]) rbox(0.10, 0.30, 0.56, blanketMat, ax + sx * 0.26 * Math.cos(ry), 0.56, az - sx * 0.26 * Math.sin(ry), ry);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.34, 0.05, steelMat, ax + dx * 0.24, 0.17, az + dz * 0.22, false);
    colliders.push({ x1: ax - 0.34, z1: az - 0.34, x2: ax + 0.34, z2: az + 0.34 });
  };
  arm(6.40, 5.20, Math.PI); arm(8.10, 5.20, Math.PI);
  cyl(0.38, 0.38, 0.05, 22, woodMat, 7.25, 0.52, 4.10, 'y');
  cyl(0.05, 0.06, 0.50, 10, steelMat, 7.25, 0.25, 4.10, 'y');
  cyl(0.23, 0.25, 0.03, 18, steelMat, 7.25, 0.02, 4.10, 'y');
  box(0.22, 0.10, 0.16, paperMat, 7.11, 0.60, 4.10, false);
  colliders.push({ x1: 6.83, z1: 3.68, x2: 7.67, z2: 4.52 });
  cyl(0.18, 0.15, 0.38, 14, potMat, 5.40, 0.19, 2.20, 'y');
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const lf = box(0.05, 0.52, 0.14, k % 2 ? greenMat : greenDk, 5.40 + Math.cos(a) * 0.17, 0.66, 2.20 + Math.sin(a) * 0.17, false);
    lf.rotation.z = Math.cos(a) * 0.24; lf.rotation.x = Math.sin(a) * 0.24;
  }
  colliders.push({ x1: 5.16, z1: 1.96, x2: 5.64, z2: 2.44 });

  /* ---- تجهيزات الممر ---- */
  const LN_X = -8.00, LN_Z = 4.40;
  for (let k = 0; k < 3; k++){
    box(0.90, 0.03, 0.52, steelBr, LN_X, 0.30 + k * 0.34, LN_Z, false);
    for (let j = 0; j < 3; j++) box(0.26, 0.14, 0.44, sheetMat, LN_X - 0.28 + j * 0.28, 0.39 + k * 0.34, LN_Z, false);
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, LN_X + dx * 0.42, 0.05, LN_Z + dz * 0.22, 'z');
  colliders.push({ x1: LN_X - 0.48, z1: LN_Z - 0.28, x2: LN_X + 0.48, z2: LN_Z + 0.28 });
  const MD_X = 0.20, MD_Z = 1.40;
  box(0.56, 0.72, 0.44, frameMat, MD_X, 0.40, MD_Z, false);
  for (let k = 0; k < 4; k++){
    box(0.50, 0.14, 0.02, steelBr, MD_X, 0.20 + k * 0.17, MD_Z + 0.225, false);
    box(0.10, 0.02, 0.03, chromeMat, MD_X, 0.20 + k * 0.17, MD_Z + 0.245, false);
  }
  box(0.56, 0.04, 0.44, steelBr, MD_X, 0.78, MD_Z, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    cyl(0.030, 0.030, 0.042, 8, castorMat, MD_X + dx * 0.22, 0.05, MD_Z + dz * 0.16, 'z');
  colliders.push({ x1: MD_X - 0.30, z1: MD_Z - 0.25, x2: MD_X + 0.30, z2: MD_Z + 0.25 });
  const WH_X = 7.40, WH_Z = 1.60;
  box(0.48, 0.06, 0.46, steelMat, WH_X, 0.48, WH_Z, false);
  rbox(0.48, 0.50, 0.06, steelMat, WH_X, 0.74, WH_Z - 0.22, 0);
  for (const sx of [-1, 1]){
    cyl(0.30, 0.30, 0.05, 18, new THREE.MeshStandardMaterial({ color: 0xa8c9d6, roughness: 0.45, emissive: 0x1c2a30, emissiveIntensity: 0.35 }), WH_X + sx * 0.28, 0.30, WH_Z + 0.10, 'x');
    box(0.04, 0.04, 0.90, steelMat, WH_X + sx * 0.26, 0.62, WH_Z + 0.05, false);
  }
  colliders.push({ x1: WH_X - 0.34, z1: WH_Z - 0.28, x2: WH_X + 0.34, z2: WH_Z + 0.42 });
  /* مياه + معقم + طفاية + سلة + ساعة */
  const WD_X = -XI + 0.30, WD_Z = 3.60;
  box(0.40, 1.05, 0.42, new THREE.MeshStandardMaterial({ color: 0xecece6, roughness: 0.6 }), WD_X, 0.525, WD_Z, true);
  box(0.34, 0.13, 0.34, new THREE.MeshStandardMaterial({ color: 0xb6bec2, roughness: 0.5, metalness: 0.2 }), WD_X + 0.04, 0.72, WD_Z, false);
  cyl(0.13, 0.13, 0.42, 14, new THREE.MeshStandardMaterial({ color: 0x86bccf, transparent: true, opacity: 0.72, roughness: 0.25 }), WD_X, 1.30, WD_Z, 'y');
  sign('مياه', 'WATER', -XI + 0.10, 1.78, WD_Z, 0.80, '#7a5a42', Math.PI / 2);
  box(0.14, 0.22, 0.10, new THREE.MeshStandardMaterial({ color: 0xe8ece9, roughness: 0.5 }), -6.30, 1.25, ZI - 0.07, false);
  cyl(0.07, 0.07, 0.44, 12, new THREE.MeshStandardMaterial({ color: 0xac3d31, roughness: 0.7 }), -8.50, 0.30, 3.40, 'y');
  box(0.30, 0.44, 0.30, steelMat, -6.70, 0.22, 3.40, false);
  box(0.34, 0.03, 0.34, darkMat, -6.70, 0.45, 3.40, false);
  colliders.push({ x1: -6.88, z1: 3.22, x2: -6.52, z2: 3.58 });
  const clkMat = plateMat(220, 220, (g, cw, ch) => {
    g.fillStyle = '#faf8f2'; g.beginPath(); g.arc(cw/2, ch/2, cw/2 - 4, 0, Math.PI*2); g.fill();
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a3b3c';
    for (let k = 0; k < 12; k++){ const a = (k/12)*Math.PI*2; g.fillRect(cw/2 + Math.cos(a)*80 - 2, ch/2 + Math.sin(a)*80 - 2, 4, 4); }
    g.strokeStyle = '#3a3b3c'; g.lineWidth = 8; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 + 34, ch/2 - 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cw/2, ch/2); g.lineTo(cw/2 - 16, ch/2 - 62); g.stroke();
  });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.20, 26), clkMat);
  clk.position.set(XI - 0.02, 2.55, 0.20); clk.rotation.y = -Math.PI / 2; group.add(clk);
  cyl(0.22, 0.22, 0.02, 26, darkMat, XI - 0.005, 2.55, 0.20, 'x');

  /* ---- إضاءة سقف ---- */
  for (const [px, pz] of [[-4.20, -4.30], [-8.00, 0.60]]){
    box(0.70, 0.03, 0.30, steelBr, px, H - 0.018, pz, false);
    box(0.64, 0.02, 0.24, ledMat, px, H - 0.036, pz, false);
  }
  for (const lx of [-6.0, -2.0, 2.0, 6.0]) for (const lz of [-3.00, 3.00]){
    box(1.30, 0.035, 0.34, steelBr, lx, H - 0.018, lz, false);
    box(1.20, 0.02, 0.26, ledMat, lx, H - 0.036, lz, false);
  }
  const P = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); scene.add(l); lights.push(l); };
  P(0xf2f7ff, 0.46, 15, -4.2, 2.70, -3.0);
  P(0xf2f7ff, 0.46, 15, -4.2, 2.70, 3.0);
  P(0xf2f7ff, 0.42, 15, 3.4, 2.70, -3.0);
  P(0xf2f7ff, 0.42, 15, 3.4, 2.70, 3.0);
  P(0xf2f7ff, 0.40, 12, 2.60, 2.55, -4.20);
  P(0xf2f7ff, 0.40, 12, 4.90, 2.55, 4.20);
  P(0xf2f7ff, 0.38, 9, -4.20, 2.60, -4.30);
  P(0xf2f7ff, 0.34, 9, -8.00, 2.60, 0.60);
  P(0xfff2e2, 0.46, 11, -7.4, 2.65, -4.4);
  P(0xfff2e2, 0.40, 10, 6.60, 2.60, 4.40);
  const amb = new THREE.AmbientLight(0xf6efe3, 0.30); scene.add(amb); lights.push(amb);
  { const hemi = new THREE.HemisphereLight(0xf7f4ee, 0xbfbcb4, 0.40); scene.add(hemi); lights.push(hemi); }

  /* ---- دمج ---- */
  /* البيئة العامة (IBL) كانت بترفع كل الأسطح لدرجة مسح الضل — نقللها في أوضة العرض */
  { const seen = new Set();
    group.traverse(o => { if (o.isMesh && o.material && !seen.has(o.material)){ seen.add(o.material);
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.30; } }); }
  const mergeAll = () => {
    const byMat = new Map(); const all = [];
    group.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry') all.push(o); });
    for (const o of all){
      o.updateWorldMatrix(true, false);
      const k = o.material.uuid;
      if (!byMat.has(k)) byMat.set(k, { mat: o.material, geos: [] });
      byMat.get(k).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    }
    for (const o of all){ o.parent && o.parent.remove(o); o.geometry.dispose(); }
    for (const { mat, geos } of byMat.values()){
      let vc = 0, ic = 0;
      for (const g of geos){ vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
      const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
      let vo = 0, io = 0;
      for (const g of geos){
        pos.set(g.attributes.position.array, vo * 3);
        nor.set(g.attributes.normal.array, vo * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
        const gi = g.index ? g.index.array : null;
        const n = g.attributes.position.count;
        if (gi){ for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; io += gi.length; }
        else { for (let i = 0; i < n; i++) idx[io + i] = i + vo; io += n; }
        vo += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(out, mat);
      m.receiveShadow = true; group.add(m);
    }
  };
  mergeAll();

  return {
    def: { id: roomDef.id, room: 'ward4', cleanScene: true, fog: { color: 0xefe8dd, density: 0 }, spawn: { x: -6.80, z: 4.30, yaw: -0.55, pitch: -0.03 } },
    colliders, mixers: [], swayers: [], dancers: [], items: [], interactables: [], doors: [], exits: [], lights,
    bedTops: [], showroomItems: [], room: 'ward4', roomDef, shadowLight: null, group, time: 0,
    update(dt){ this.time += dt; },
    dispose(){
      scene.remove(group); scene.remove(amb);
      for (const l of lights) scene.remove(l);
      scene.background = null;
      group.traverse(o => { if (o.isMesh){ o.geometry && o.geometry.dispose && o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms){ if (m.map && m.map.dispose) m.map.dispose(); } } });
    },
  };
}


export async function buildShowroom({ scene, quality, room = 'furniture', renderer }){
  const roomDef = ROOMS[room] || ROOMS.furniture;
  if (room === 'exterior') return await buildExterior({ scene, quality, roomDef, renderer });
  if (room === 'ruined') return await buildRuined({ scene, quality, roomDef, renderer });
  if (room === 'bath') return await buildBath({ scene, quality, roomDef, renderer });
  if (room === 'consult') return await buildConsult({ scene, quality, roomDef, renderer });
  if (room === 'ward7') return await buildWard7({ scene, quality, roomDef });
  if (room === 'bathmodern') return await buildBathModern({ scene, quality, roomDef });
  if (room === 'lobby') return await buildLobby({ scene, quality, roomDef });
  if (room === 'stafflounge') return await buildStaffLounge({ scene, quality, roomDef });
  if (room === 'rooftop') return await buildRooftop({ scene, quality, roomDef });
  if (room === 'courtyard') return await buildCourtyard({ scene, quality, roomDef });
  if (room === 'pharmacy') return await buildPharmacy({ scene, quality, roomDef });
  if (room === 'clinic') return await buildClinic({ scene, quality, roomDef });
  if (room === 'er') return await buildER({ scene, quality, roomDef });
  if (room === 'laundry') return await buildLaundry({ scene, quality, roomDef });
  if (room === 'technical') return await buildTechnical({ scene, quality, roomDef });
  if (room === 'oncall') return await buildOncall({ scene, quality, roomDef });
  if (room === 'boardroom') return await buildBoardroom({ scene, quality, roomDef });
  if (room === 'garage') return await buildGarage({ scene, quality, roomDef });
  if (room === 'cameras') return await buildCameraRoom({ scene, quality, roomDef });
  if (room === 'groups1') return await buildGroupRoom1({ scene, quality, roomDef });
  if (room === 'groups2') return await buildGroupRoom2({ scene, quality, roomDef });
  if (room === 'cafeteria') return await buildCafeteria({ scene, quality, roomDef });
  if (room === 'locker') return await buildLocker({ scene, quality, roomDef });
  if (room === 'ward1') return await buildWard1({ scene, quality, roomDef });
  if (room === 'ward2') return await buildWard2({ scene, quality, roomDef });
  if (room === 'ward5') return await buildWard5({ scene, quality, roomDef });
  if (room === 'ward6') return await buildWard6({ scene, quality, roomDef });
  if (room === 'ward3') return await buildWard3({ scene, quality, roomDef });
  if (room === 'ward4') return await buildWard4({ scene, quality, roomDef });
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
  for (const f of EXTRA) allItems.push({ kind: 'model', file: f.file, ar: f.ar, credit: f.credit });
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
  /* المقاس الحقيقي بالمتر لكل مجسم: [المحور اللي بنقيس عليه, المقاس بالمتر].
     المحور y = الارتفاع، x = العرض، max = أكبر ضلع. الباقي بيتناسب معاه. */
  const REAL = {
    'desk.glb':              ['y', 1.10],   // مكتب استقبال — Empfangstheke 160×80×110
    'mgr-desk.glb':          ['y', 0.75],   // مكتب مدير — IKEA TROTTEN 160×80×75
    'office-chair.glb':      ['y', 1.23],   // كرسي مكتب — IKEA MILLBERGET H123
    'chair.glb':             ['y', 0.77],   // كرسي — IKEA TERJE W44 D51 H77
    'computer.glb':          ['y', 0.465],  // كمبيوتر — mid tower 210×465×420
    'key.glb':               ['max', 0.07], // مفتاح — مفيش مصدر
    'doorway.glb':           ['y', 2.10],   // إطار باب — مقاس الباب القياسي 80×210
    'exit-door.glb':         ['y', 2.10],   // باب خروج — 80×210
    'ward-door.glb':         ['y', 2.10],   // باب عنبر — باب مستشفى 1500×2100
    'computerScreen.glb':    ['y', 0.32],   // شاشة — Dell P2422H
    'computerKeyboard.glb':  ['x', 0.45],   // كيبورد — Logitech K120 450 مم
    'chairDesk.glb':         ['y', 1.23],   // كرسي مكتب تاني — IKEA MILLBERGET H123
    'lampSquareCeiling.glb': ['max', 0.35], // لمبة سقف — IKEA ALÄNG قطر 35
    'lampRoundFloor.glb':    ['y', 1.81],   // لمبة أرضية — IKEA HEKTAR H181
    'lampWall.glb':          ['y', 0.11],   // لمبة حيطة — IKEA NYMÅNE H11 D15
    'coatRackStanding.glb':  ['y', 1.80],   // شماعة — مفيش مصدر
    'bathroomSink.glb':      ['y', 0.85],   // حوض — LILLÅNGEN 60×40 + ارتفاع قياسي
    'bookcaseClosed.glb':    ['y', 2.02],   // رف كتب — IKEA BILLY 80×28×202
    'kitchenFridgeSmall.glb':['y', 0.84],   // تلاجة صغيرة — HomCom H84 W47 D44
    'wheelchair.glb':        ['y', 0.90],   // كرسي متحرك — mint.gg: ٠٫٨٢×١٫١×١٫٠٩ م؛ بنكبّره/نصغّره بالتساوي على ارتفاع ٠٫٩ م
    'iv-stand.glb':          ['y', 1.75],   // ستاند محاليل — grab3d: ٠٫٦٣×٢٫٠١ م؛ اتظبط على ارتفاع ١٫٧٥ م فالقاعدة بقت ٠٫٥٥ م
  };
  const PED = 1.5, PED_H = 0.4;
  const pedGeo = new THREE.BoxGeometry(PED, PED_H, PED);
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
    colliders.push({ x1: px - PED/2, z1: pz - PED/2, x2: px + PED/2, z2: pz + PED/2 });

    // رقم على الأرض قدام القاعدة (بيبان من بعيد)
    const floorNumT = labelTexture([{ text: String(i + 1), font: 'bold 150px system-ui, sans-serif', color: '#2a2e33', y: 128 }], { w: 256, h: 256 });
    const floorNum = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: floorNumT, transparent: true, depthWrite: false }));
    floorNum.rotation.x = -Math.PI / 2;
    floorNum.position.set(px, 0.012, pz + PED/2 + 0.55);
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
      const real = REAL[it.file];
      let s;
      if (it.kind === 'char') s = (it.h || 1.75) / Math.max(0.001, size.y);
      else if (real){
        // معامل التكبير/التصغير = المقاس الحقيقي ÷ المقاس المقيس من الملف
        const axis = real[0], meters = real[1];
        const measured = axis === 'x' ? size.x : axis === 'y' ? size.y : biggest;
        s = meters / Math.max(0.001, measured);
      } else s = Math.min(1.45 / biggest, 1.9 / Math.max(0.001, size.y));
      const wrap = new THREE.Group();
      wrap.name = 'item:' + it.file;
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
      // اللافتات فوق المجسم نفسه (مش رقم ثابت)، عشان الأبواب و الدولاب الطويلة
      const bTop = new THREE.Box3().setFromObject(wrap);
      nameS.position.set(px, bTop.max.y + 0.40, pz);
      num.position.set(px, bTop.max.y + 0.85, pz);
      // لوحة «د. شريف» على الحيطة القدامية لمكتب المدير
      if (it.file === 'mgr-desk.glb'){
        const p = makeNamePlate(0.34);
        p.position.set(px - 0.52, bTop.max.y + 0.004, pz + 0.30);
        p.rotation.y = 0.22;
        group.add(p);
      }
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

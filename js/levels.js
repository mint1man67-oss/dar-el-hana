// levels.js — تخطيط المستشفى. نفس التخطيط بيتستخدم في النسخة النظيفة (م١) و المتهدّمة (م٣)
const FLOOR_A = {
  areas: [
    { x1:2,  z1:34, x2:14, z2:43 },   // استقبال
    { x1:14, z1:6,  x2:19, z2:36 },   // الممر الرئيسي
    { x1:4,  z1:2,  x2:30, z2:6  },   // الممر الشمالي
    { x1:19, z1:8,  x2:27, z2:15 },   // أوضة ١
    { x1:19, z1:18, x2:27, z2:25 },   // أوضة ٢
    { x1:19, z1:28, x2:27, z2:35 },   // أوضة ٣
    { x1:4,  z1:20, x2:14, z2:27 },   // غرفة الممرضات
    { x1:4,  z1:8,  x2:14, z2:15 },   // أوضة العلاج
    { x1:4,  z1:28, x2:14, z2:33 },   // مخزن / سلم
    // وصلات (بتفتح الأبواب في الحيطة)
    { x1:13, z1:34, x2:15, z2:36 },   // استقبال ↔ ممر
    { x1:18, z1:10, x2:20, z2:12 },   // ممر ↔ أوضة ١
    { x1:18, z1:20, x2:20, z2:22 },   // ممر ↔ أوضة ٢
    { x1:18, z1:30, x2:20, z2:32 },   // ممر ↔ أوضة ٣
    { x1:13, z1:22, x2:15, z2:24 },   // ممر ↔ ممرضات
    { x1:13, z1:10, x2:15, z2:12 },   // ممر ↔ علاج
    { x1:13, z1:30, x2:15, z2:32 },   // ممر ↔ مخزن
    { x1:16, z1:0.5, x2:19, z2:2 },   // العنبر ٧ (داخل الباب)
  ],
};

export const LEVELS = [
  // ================= ١ — الشيفت (نظيف) =================
  {
    id: 1, variant: 'clean', ...FLOOR_A,
    spawn: { x: 8, z: 41, yaw: 0 },
    exit: { x: 17.5, z: 1.2, w: 3.4, d: 2.0, label: 'باب العنبر ٧', need: 'k1' },
    fog: { color: 0x0a1016, density: 0.030 },
    ambient: { color: 0x9fb4c8, intensity: 0.34 },
    lights: [
      { x: 8, z: 38, y: 2.85, i: 1.5, c: 0xf2f6ff },
      { x: 16.5, z: 20, y: 2.85, i: 1.7, c: 0xeef3ff },
      { x: 9, z: 23.5, y: 2.85, i: 1.1, c: 0xf2f6ff },
      { x: 23, z: 11, y: 2.85, i: 1.0, c: 0xe8f0ff },
      { x: 23, z: 21, y: 2.85, i: 0.8, c: 0xe8f0ff },
      { x: 23, z: 31, y: 2.85, i: 0.8, c: 0xe8f0ff },
      { x: 17.5, z: 3.5, y: 2.8, i: 1.0, c: 0xffd9c0 },
      { x: 16.5, z: 30, y: 2.85, i: 1.2, c: 0xeef3ff },
      { x: 8, z: 42, y: 2.85, i: 1.0, c: 0xf2f6ff },
    ],
    doors: [
      { id:'D0', x:14.5, z:35, rot:Math.PI/2, w:2.0, label:'باب الاستقبال' },
      { id:'D1', x:19.5, z:11, rot:Math.PI/2, w:2.0, label:'أوضة ١' },
      { id:'D2', x:19.5, z:21, rot:Math.PI/2, w:2.0, label:'أوضة ٢', locked:true, key:'k2' },
      { id:'D3', x:19.5, z:31, rot:Math.PI/2, w:2.0, label:'أوضة ٣' },
      { id:'D4', x:14.5, z:11, rot:Math.PI/2, w:2.0, label:'أوضة العلاج', locked:true, key:'k3' },
      { id:'D5', x:14.5, z:31, rot:Math.PI/2, w:2.0, label:'المخزن', locked:true, key:'k4' },
      { id:'W7', x:17.5, z:1.9, rot:0, w:3.0, label:'باب العنبر ٧', double:true },
    ],
    signs: [
      { text:'الاستقبال', x:13.94, z:37.4, y:2.2, rot:-Math.PI/2, w:1.6, h:0.42 },
      { text:'العنبر ٧', x:17.5, z:2.05, y:2.35, rot:0, w:2.0, h:0.5 },
      { text:'أوضة ١', x:18.94, z:12.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
      { text:'أوضة ٢', x:18.94, z:22.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
      { text:'أوضة ٣', x:18.94, z:32.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
      { text:'الممرضات', x:14.06, z:24.6, y:2.2, rot:Math.PI/2, w:1.4, h:0.34 },
    ],
    medical: [
      { t:'chair', x:11.4, z:38.4, rot:0.7 },
      { t:'cart', x:5.0, z:34.9, rot:0 },
      { t:'iv', x:15.3, z:20.4 },
      { t:'cart', x:18.2, z:16.4, rot:1.4 },
      { t:'iv', x:23.4, z:11.3 },
      { t:'curtain', x:22.6, z:10.4, rot:Math.PI/2, len:2.0 },
      { t:'iv', x:22.6, z:21.4 },
      { t:'curtain', x:21.9, z:21.0, rot:Math.PI/2, len:2.0 },
      { t:'iv', x:23.4, z:31.3 },
      { t:'curtain', x:22.4, z:31.0, rot:Math.PI/2, len:2.0 },
      { t:'cart', x:10.6, z:21.3, rot:0.2 },
      { t:'iv', x:7.6, z:12.2 },
      { t:'cart', x:9.6, z:9.3, rot:0.1 },
      { t:'cart', x:6.6, z:30.3, rot:2.0 },
    ],
    posters: [
      { title:'قسم الأمراض', lines:['النفسية و العصبية','الدور الأرضي'], x:8, z:34.06, y:1.95, rot:0, w:0.7, h:0.9 },
      { title:'ممنوع التدخين', lines:['داخل المستشفى','نهائيًا'], x:13.94, z:40.0, y:1.85, rot:-Math.PI/2, w:0.55, h:0.75 },
      { title:'غسل الإيدين', lines:['قبل و بعد','كل مريض'], x:13.94, z:13.6, y:1.8, rot:-Math.PI/2, w:0.5, h:0.7 },
      { title:'العنبر ٧', lines:['ممنوع الدخول','بدون تصريح'], x:17.5, z:2.06, y:1.85, rot:0, w:0.6, h:0.8, tone:'dark' },
    ],
    signs: [{ text: 'مخرج طوارئ', sub: 'EXIT', x: 26.90, y: 2.42, z: 10.5, w: 1.05, h: 0.30, rot: -Math.PI / 2 }],
  props: [
      // استقبال
      { n:'desk', x:6.6, z:36.4, rot:0 },
      { n:'deskCorner', x:8.3, z:36.4, rot:0 },
      { n:'computerScreen', x:6.6, z:36.2, y:0.78, rot:0 },
      { n:'computerKeyboard', x:6.6, z:37.0, y:0.78, rot:0 },
      { n:'chairDesk', x:6.6, z:37.7, rot:Math.PI },
      { n:'computerScreen', x:8.3, z:36.2, y:0.78, rot:0 },
      { n:'bench', x:4.6, z:41.6, rot:0 },
      { n:'bench', x:9.4, z:41.6, rot:0 },
      { n:'rugRectangle', x:8.2, z:39.8, rot:0 },
      { n:'pottedPlant', x:3.0, z:35.2, rot:0 },
      { n:'pottedPlant', x:12.9, z:42.2, rot:0 },
      { n:'lampSquareCeiling', x:8, z:38, y:2.9, rot:0 },
      { n:'coatRackStanding', x:12.6, z:35.4, rot:0 },
      { n:'trashcan', x:9.6, z:35.2, rot:0 },
      // ممر
      { n:'lampSquareCeiling', x:16.5, z:10, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:16.5, z:16, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:16.5, z:22, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:16.5, z:28, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:16.5, z:34, y:2.9, rot:0 },
      { n:'bedSingle', x:17.7, z:25, rot:Math.PI/2 },
      { n:'chairRounded', x:14.9, z:18, rot:Math.PI/2 },
      { n:'kitchenCabinet', x:14.8, z:13.2, rot:Math.PI/2 },
      { n:'desk', x:3.35, z:6.55, rot:Math.PI/2 },
      { n:'chairRounded', x:3.35, z:5.75, rot:Math.PI },
      { n:'chairRounded', x:4.30, z:6.55, rot:-Math.PI/2 },
      { n:'chairRounded', x:3.35, z:7.35, rot:0 },
      { n:'chairRounded', x:2.45, z:6.55, rot:Math.PI/2 },
      { n:'trashcan', x:14.7, z:7.2, rot:0 },
      // أوضة ١
      { n:'bedSingle', x:25.2, z:10.4, rot:Math.PI/2 },
      { n:'cabinetBedDrawer', x:23.8, z:9.4, rot:0 },
      { n:'chair', x:21.4, z:13.2, rot:0.6 },
      { n:'bathroomSink', x:20.3, z:14.2, rot:Math.PI },
      { n:'bathroomMirror', x:20.15, z:14.2, y:1.5, rot:Math.PI/2 },
      { n:'televisionModern', x:26.7, z:13.4, y:1.6, rot:-Math.PI/2 },
      { n:'lampWall', x:24.4, z:8.2, y:2.0, rot:0 },
      // أوضة ٢
      { n:'bedDouble', x:24.6, z:21.4, rot:Math.PI/2 },
      { n:'cabinetBedDrawer', x:23.0, z:19.6, rot:0 },
      { n:'chair', x:21.0, z:23.4, rot:-0.8 },
      { n:'bathroomSink', x:20.3, z:18.8, rot:Math.PI },
      { n:'lampWall', x:26.6, z:18.4, y:2.0, rot:-Math.PI/2 },
      // أوضة ٣
      { n:'bedSingle', x:25.2, z:30.4, rot:Math.PI/2 },
      { n:'cabinetBedDrawer', x:23.8, z:29.4, rot:0 },
      { n:'chair', x:21.2, z:33.2, rot:0.4 },
      { n:'bear', x:24.0, z:30.9, y:0.62, rot:0.4 },
      { n:'lampWall', x:24.4, z:28.2, y:2.0, rot:0 },
      // ممرضات
      { n:'deskCorner', x:7.2, z:22.6, rot:0 },
      { n:'desk', x:9.0, z:22.6, rot:0 },
      { n:'computerScreen', x:7.2, z:22.4, y:0.78, rot:0 },
      { n:'computerScreen', x:9.0, z:22.4, y:0.78, rot:0 },
      { n:'chairDesk', x:8.0, z:23.9, rot:Math.PI },
      { n:'bookcaseClosed', x:4.4, z:21.0, rot:Math.PI/2 },
      { n:'kitchenCabinet', x:12.6, z:25.6, rot:-Math.PI/2 },
      { n:'pottedPlant', x:13.2, z:20.6, rot:0 },
      // علاج
      { n:'bedDouble', x:6.4, z:10.6, rot:0 },
      { n:'cabinetBed', x:4.6, z:9.0, rot:Math.PI/2 },
      { n:'bathroomSink', x:12.6, z:9.0, rot:0 },
      { n:'lampRoundFloor', x:12.4, z:13.6, rot:0 },
      { n:'stoolBar', x:8.4, z:11.6, rot:0 },
      { n:'tableCross', x:10.6, z:13.4, rot:0 },
      // مخزن
      { n:'bookcaseOpen', x:4.6, z:29.2, rot:Math.PI/2 },
      { n:'bookcaseOpen', x:4.6, z:30.6, rot:Math.PI/2 },
      { n:'cardboardBoxClosed', x:11.4, z:29.4, rot:0.3 },
      { n:'cardboardBoxOpen', x:12.2, z:30.6, rot:-0.2 },
      { n:'kitchenCabinet', x:12.8, z:32.2, rot:-Math.PI/2 },
      { n:'trashcan', x:8.4, z:32.4, rot:0 },
      // كثافة الأوض — استقبال
      { n:'bookcaseClosed', x:3.0, z:38.6, rot:Math.PI/2 },
      { n:'bookcaseClosed', x:3.0, z:40.2, rot:Math.PI/2 },
      { n:'tableRound', x:11.4, z:40.4, rot:0 },
      { n:'chair', x:11.4, z:41.4, rot:Math.PI },
      { n:'chair', x:10.4, z:39.8, rot:0.4 },
      { n:'plantSmall1', x:6.6, z:35.2, rot:0 },
      { n:'trashcan', x:12.4, z:36.4, rot:0 },
      // ممر
      { n:'bench', x:15.0, z:24.0, rot:Math.PI/2 },
      { n:'chair', x:18.2, z:28.4, rot:0.2 },
      { n:'trashcan', x:18.4, z:12.4, rot:0 },
      { n:'plantSmall1', x:14.6, z:16.4, rot:0 },
      // أوضة ١
      { n:'bookcaseClosed', x:26.6, z:9.2, rot:-Math.PI/2 },
      { n:'chair', x:24.0, z:13.8, rot:0.9 },
      { n:'tableRound', x:22.0, z:9.4, rot:0 },
      { n:'trashcan', x:19.6, z:14.4, rot:0 },
      // أوضة ٢
      { n:'bookcaseClosed', x:26.6, z:23.4, rot:-Math.PI/2 },
      { n:'chair', x:22.4, z:19.4, rot:2.2 },
      { n:'tableRound', x:20.6, z:24.2, rot:0 },
      // أوضة ٣
      { n:'bookcaseClosed', x:26.6, z:33.4, rot:-Math.PI/2 },
      { n:'chair', x:22.0, z:29.4, rot:1.4 },
      { n:'tableRound', x:20.6, z:34.2, rot:0 },
      { n:'trashcan', x:19.6, z:34.4, rot:0 },
      // ممرضات
      { n:'bookcaseClosed', x:4.4, z:25.6, rot:Math.PI/2 },
      { n:'chairDesk', x:11.4, z:22.4, rot:Math.PI },
      { n:'chair', x:5.6, z:24.4, rot:0.6 },
      { n:'tableRound', x:11.0, z:25.8, rot:0 },
      { n:'trashcan', x:13.2, z:23.2, rot:0 },
      // علاج
      { n:'bookcaseClosed', x:4.4, z:13.4, rot:Math.PI/2 },
      { n:'chair', x:10.0, z:14.2, rot:2.8 },
      { n:'trashcan', x:13.2, z:12.4, rot:0 },
      { n:'tableCross', x:9.4, z:12.0, rot:0.3 },
      // مخزن
      { n:'bookcaseClosed', x:6.2, z:32.4, rot:Math.PI },
      { n:'cardboardBoxClosed', x:9.6, z:31.8, rot:0.6 },
      { n:'cardboardBoxClosed', x:10.4, z:30.4, rot:-0.3 },
    ],
    items: [
      { t:'note', id:'n1', x:6.2, z:36.0, y:0.82, rot:0 },
      { t:'note', id:'n3', x:7.9, z:36.9, y:0.82, rot:0.4 },
      { t:'key',  id:'k1', x:7.9, z:36.5, y:0.84, label:'مفتاح العنبر ٧' },
      { t:'note', id:'n5', x:22.2, z:14.4, y:0.02, rot:1.1 },
      { t:'tape', id:'t2', x:8.1, z:22.2, y:0.8, rot:0 },
      { t:'key',  id:'k2', x:26.4, z:12.6, y:0.06, label:'مفتاح أوضة ٢' },
      { t:'key',  id:'k3', x:7.6, z:25.4, y:0.06, label:'مفتاح أوضة العلاج' },
      { t:'key',  id:'k4', x:11.9, z:29.3, y:0.06, label:'مفتاح المخزن' },
      { t:'tape', id:'t1', x:12.4, z:13.2, y:0.78, rot:0 },
      { t:'note', id:'n12', x:5.2, z:31.0, y:0.06, rot:0.2 },
    ],
    hides: [
      { x:12.9, z:32.2, rot:-Math.PI/2, type:'locker', label:'خزانة' },
      { x:6.6, z:23.4, rot:0, type:'desk', label:'تحت المكتب' },
      { x:20.3, z:12.0, rot:Math.PI/2, type:'locker', label:'خزانة' },
    ],
    monsters: [],
  },

  // ================= ٢ — العنبر ٧ =================
  {
    id: 2, variant: 'ward7',
    areas: [
      { x1:14, z1:2,  x2:22, z2:7  },
      { x1:8,  z1:8,  x2:26, z2:16 },
      { x1:26, z1:9,  x2:32, z2:14 },
      { x1:8,  z1:17, x2:14, z2:22 },
      { x1:14, z1:17, x2:26, z2:20 },
      { x1:22, z1:21, x2:26, z2:25 },
      { x1:16, z1:6,  x2:18, z2:9  },
      { x1:25, z1:10, x2:27, z2:12 },
      { x1:13, z1:18, x2:15, z2:20 },
      { x1:21, z1:19, x2:23, z2:22 },
    ],
    spawn: { x:17, z:3.5, yaw: Math.PI },
    mirrors: [ { x:11.6, z:17.15, rot:0, w:2.4, h:1.5, y:1.5 } ],
    exit: { x: 24, z: 23.5, w: 2.6, d: 2.0, label: 'باب السلم', need: 'files3' },
    fog: { color: 0x0b0d10, density: 0.045 },
    ambient: { color: 0x8a7f74, intensity: 0.16 },
    lights: [
      { x: 17, z: 4.5, y: 2.8, i: 0.8, c: 0xffd0a8 },
      { x: 14, z: 12, y: 2.8, i: 0.9, c: 0xffe0c0, flicker: 0.5 },
      { x: 22, z: 13, y: 2.8, i: 0.7, c: 0xffc9a0 },
      { x: 11, z: 19, y: 2.8, i: 0.9, c: 0xc8d8ff },
    ],
    doors: [
      { id:'W0', x:17, z:7.5, rot:0, w:2.0, label:'باب العنبر', double:true },
      { id:'W1', x:26, z:11, rot:Math.PI/2, w:2.0, label:'الأرشيف', locked:true, key:'k5' },
      { id:'W2', x:14, z:19, rot:Math.PI/2, w:2.0, label:'أوضة المراية' },
      { id:'W3', x:22, z:20.5, rot:0, w:2.0, label:'السلم' },
    ],
    signs: [
      { text:'العنبر ٧', x:17, z:8.05, y:2.4, rot:0, w:2.0, h:0.5 },
      { text:'الأرشيف', x:26.06, z:12.6, y:2.2, rot:Math.PI/2, w:1.2, h:0.34 },
      { text:'المراية', x:13.94, z:20.4, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
    ],
    medical: [
      { t:'iv', x:11.0, z:10.6 },
      { t:'iv', x:20.8, z:10.4 },
      { t:'iv', x:24.0, z:14.4 },
      { t:'cart', x:17.6, z:13.2, rot:0.4 },
      { t:'chair', x:15.4, z:14.6, rot:1.2 },
      { t:'curtain', x:14.0, z:11.2, rot:0, len:2.6 },
    ],
    posters: [
      { title:'العنبر ٧', lines:['قسم العزل','ممنوع الزيارة'], x:17, z:8.06, y:1.9, rot:Math.PI, w:0.6, h:0.8, tone:'dark' },
    ],
    props: [
      { n:'lampSquareCeiling', x:17, z:4.5, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:14, z:12, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:22, z:13, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:11, z:19, y:2.9, rot:0 },
      { n:'bench', x:15.2, z:5.6, rot:Math.PI/2 },
      { n:'bench', x:20.6, z:5.6, rot:-Math.PI/2 },
      { n:'desk', x:19.4, z:3.4, rot:0 },
      { n:'chairDesk', x:19.4, z:4.4, rot:Math.PI },
      // صالة العنبر — سراير
      { n:'bedSingle', x:9.6, z:9.6, rot:0 },
      { n:'bedSingle', x:9.6, z:12.6, rot:0 },
      { n:'bedSingle', x:12.4, z:9.6, rot:0 },
      { n:'bedSingle', x:12.4, z:12.6, rot:0 },
      { n:'bedSingle', x:22.4, z:9.6, rot:0 },
      { n:'bedSingle', x:22.4, z:12.6, rot:0 },
      { n:'bedSingle', x:25.2, z:9.6, rot:0 },
      { n:'cabinetBedDrawer', x:10.6, z:15.2, rot:Math.PI },
      { n:'cabinetBedDrawer', x:23.4, z:15.2, rot:Math.PI },
      { n:'pillow', x:9.6, z:8.9, y:0.6, rot:0 },
      { n:'chair', x:16.4, z:10.2, rot:0.5 },
      { n:'chair', x:18.6, z:14.2, rot:2.6 },
      { n:'bear', x:12.4, z:10.6, y:0.6, rot:0.9 },
      { n:'coatRackStanding', x:8.6, z:15.2, rot:0 },
      { n:'trashcan', x:20.4, z:15.4, rot:0 },
      // الأرشيف
      { n:'bookcaseClosed', x:27.0, z:9.8, rot:Math.PI/2 },
      { n:'bookcaseOpen', x:27.0, z:11.2, rot:Math.PI/2 },
      { n:'bookcaseClosed', x:31.4, z:9.8, rot:-Math.PI/2 },
      { n:'bookcaseOpen', x:31.4, z:11.2, rot:-Math.PI/2 },
      { n:'tableRound', x:29.4, z:11.6, rot:0 },
      { n:'chair', x:29.4, z:12.6, rot:Math.PI },
      // أوضة المراية
      { n:'bathroomMirror', x:11.0, z:17.1, y:1.5, rot:0 },
      { n:'bathroomMirror', x:12.2, z:17.1, y:1.5, rot:0 },
      { n:'bathroomSink', x:9.2, z:17.3, rot:0 },
      { n:'bathroomSink', x:13.6, z:17.3, rot:0 },
      { n:'cabinetBed', x:8.6, z:21.4, rot:Math.PI/2 },
      { n:'stoolBar', x:11.6, z:20.4, rot:0 },
      { n:'kitchenFridgeSmall', x:13.4, z:21.6, rot:-Math.PI/2 },
      // ممر خلفي + سلم
      { n:'bedSingle', x:17.4, z:18.6, rot:Math.PI/2 },
      { n:'cardboardBoxOpen', x:20.4, z:18.4, rot:0.4 },
      { n:'trashcan', x:15.4, z:18.4, rot:0 },
      { n:'stairsOpen', x:24, z:22.6, rot:0 },
      { n:'bookcaseClosed', x:8.6, z:9.2, rot:Math.PI/2 },
      { n:'chair', x:16.0, z:13.4, rot:1.2 },
      { n:'tableRound', x:19.4, z:12.0, rot:0 },
      { n:'trashcan', x:14.4, z:9.2, rot:0 },
      { n:'chair', x:21.0, z:14.6, rot:2.4 },
      { n:'cardboardBoxOpen', x:25.0, z:15.4, rot:0.5 },
    ],
    items: [
      { t:'note', id:'n2', x:19.6, z:3.2, y:0.8, rot:0.2 },
      { t:'tape', id:'t4', x:19.9, z:3.6, y:0.8, rot:0 },
      { t:'note', id:'n5', x:10.8, z:11.2, y:0.02, rot:0.6 },
      { t:'note', id:'n6', x:13.86, z:19.8, y:1.35, rot:-Math.PI/2 },
      { t:'note', id:'n9', x:29.4, z:11.4, y:0.8, rot:0 },
      { t:'tape', id:'t3', x:27.6, z:10.4, y:1.05, rot:0.3 },
      { t:'key',  id:'k5', x:29.6, z:12.4, y:0.06, label:'مفتاح الأرشيف' },
      { t:'tape', id:'t6', x:11.6, z:20.6, y:0.85, rot:0 },
      { t:'note', id:'n11', x:13.4, z:21.2, y:1.1, rot:0 },
    ],
    hides: [
      { x:8.6, z:21.4, rot:Math.PI/2, type:'locker', label:'دولاب' },
      { x:13.4, z:21.6, rot:-Math.PI/2, type:'locker', label:'دولاب' },
      { x:29.4, z:12.2, rot:Math.PI, type:'desk', label:'تحت المكتب' },
    ],
    monsters: [
      { type:'waswas', x:24, z:4.6, active:false },
    ],
  },

  // ================= ٣ — الممر و الأرواح (متهدّم، نفس التخطيط) =================
  {
    id: 3, variant: 'decay', ...FLOOR_A,
    spawn: { x: 17.5, z: 2.6, yaw: 0 },
    mirrors: [ { x:20.3, z:14.85, rot:Math.PI, w:1.2, h:1.0, y:1.5 } ],
    exit: { x: 8.0, z: 31.4, w: 2.4, d: 2.0, label: 'باب السلم', need: 'k7' },
    fog: { color: 0x05070a, density: 0.055 },
    ambient: { color: 0x4a5560, intensity: 0.10 },
    lights: [
      { x: 16.5, z: 12, y: 2.8, i: 0.7, c: 0xa8c4e0, flicker: 0.9 },
      { x: 16.5, z: 26, y: 2.8, i: 0.5, c: 0xff9a7a, flicker: 0.7 },
      { x: 9, z: 23, y: 2.8, i: 0.5, c: 0x9fb8d8, flicker: 0.5 },
      { x: 8, z: 30.5, y: 2.8, i: 0.6, c: 0xffc08a },
    ],
    doors: [
      { id:'D0', x:14.5, z:35, rot:Math.PI/2, w:2.0, label:'الاستقبال', locked:true, key:'k6' },
      { id:'D1', x:19.5, z:11, rot:Math.PI/2, w:2.0, label:'أوضة ١', lockBehind:true },
      { id:'D2', x:19.5, z:21, rot:Math.PI/2, w:2.0, label:'أوضة ٢', locked:true, key:'k8', lockBehind:true },
      { id:'D3', x:19.5, z:31, rot:Math.PI/2, w:2.0, label:'أوضة ٣', lockBehind:true },
      { id:'D4', x:14.5, z:11, rot:Math.PI/2, w:2.0, label:'أوضة العلاج', lockBehind:true },
      { id:'D5', x:14.5, z:31, rot:Math.PI/2, w:2.0, label:'المخزن', locked:true, key:'k9', lockBehind:true },
    ],
    signs: [
      { text:'العنبر ٧', x:17.5, z:2.05, y:2.35, rot:0, w:2.0, h:0.5 },
      { text:'أوضة ١', x:18.94, z:12.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
      { text:'أوضة ٢', x:18.94, z:22.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
      { text:'أوضة ٣', x:18.94, z:32.6, y:2.2, rot:-Math.PI/2, w:1.1, h:0.34 },
    ],
    medical: [
      { t:'chair', x:11.4, z:38.4, rot:2.1 },
      { t:'cart', x:5.2, z:35.2, rot:0.6 },
      { t:'iv', x:15.4, z:20.6 },
      { t:'cart', x:18.0, z:16.2, rot:2.4 },
      { t:'iv', x:23.6, z:11.0 },
      { t:'iv', x:22.4, z:21.6 },
      { t:'curtain', x:21.9, z:21.0, rot:Math.PI/2, len:1.6 },
      { t:'cart', x:10.4, z:21.6, rot:1.2 },
    ],
    posters: [
      { title:'ممنوع التدخين', lines:['داخل المستشفى'], x:13.94, z:40.0, y:1.85, rot:-Math.PI/2, w:0.55, h:0.75 },
      { title:'العنبر ٧', lines:['مقفول'], x:17.5, z:2.06, y:1.85, rot:0, w:0.6, h:0.8, tone:'dark' },
    ],
    props: [
      // استقبال متهدّم
      { n:'desk', x:6.6, z:36.4, rot:0.08 },
      { n:'deskCorner', x:8.3, z:36.4, rot:0 },
      { n:'chairDesk', x:6.6, z:37.7, rot:2.4, tipped:true },
      { n:'bench', x:4.6, z:41.6, rot:0.15 },
      { n:'bench', x:9.4, z:41.6, rot:-0.4, tipped:true },
      { n:'pottedPlant', x:3.0, z:35.2, rot:0, dead:true },
      { n:'cardboardBoxOpen', x:11.2, z:40.4, rot:0.5 },
      { n:'trashcan', x:9.6, z:35.2, rot:0, tipped:true },
      // ممر
      { n:'lampSquareCeiling', x:16.5, z:16, y:2.9, rot:0, dead:true },
      { n:'lampSquareCeiling', x:16.5, z:26, y:2.9, rot:0 },
      { n:'bedSingle', x:17.7, z:25, rot:1.9, tipped:true },
      { n:'chairRounded', x:14.9, z:18, rot:2.2, tipped:true },
      { n:'kitchenCabinet', x:14.8, z:13.2, rot:1.4, tipped:true },
      { n:'cardboardBoxClosed', x:15.4, z:8.6, rot:0.2 },
      { n:'cardboardBoxOpen', x:18.2, z:34.2, rot:-0.3 },
      { n:'trashcan', x:14.7, z:7.2, rot:1.5, tipped:true },
      // أوضة ١
      { n:'bedSingle', x:25.2, z:10.4, rot:1.7, tipped:true },
      { n:'cabinetBedDrawer', x:23.8, z:9.4, rot:0.2 },
      { n:'chair', x:21.4, z:13.2, rot:2.6, tipped:true },
      { n:'bathroomSink', x:20.3, z:14.2, rot:Math.PI },
      { n:'bathroomMirror', x:20.15, z:14.2, y:1.5, rot:Math.PI/2, broken:true },
      { n:'cardboardBoxOpen', x:22.4, z:9.2, rot:0.7 },
      // أوضة ٢
      { n:'bedDouble', x:24.6, z:21.4, rot:Math.PI/2 },
      { n:'chair', x:21.0, z:23.4, rot:2.9, tipped:true },
      { n:'bathroomSink', x:20.3, z:18.8, rot:Math.PI },
      { n:'bookcaseOpen', x:26.6, z:19.2, rot:-Math.PI/2, tipped:true },
      // أوضة ٣
      { n:'bedSingle', x:25.2, z:30.4, rot:Math.PI/2 },
      { n:'bear', x:24.0, z:31.4, y:0.02, rot:1.4 },
      { n:'chair', x:21.2, z:33.2, rot:0.4, tipped:true },
      // ممرضات
      { n:'deskCorner', x:7.2, z:22.6, rot:0 },
      { n:'chairDesk', x:8.0, z:23.9, rot:2.2, tipped:true },
      { n:'bookcaseClosed', x:4.4, z:21.0, rot:Math.PI/2 },
      { n:'kitchenCabinet', x:12.6, z:25.6, rot:-Math.PI/2, tipped:true },
      // علاج
      { n:'bedDouble', x:6.4, z:10.6, rot:0 },
      { n:'stoolBar', x:8.4, z:11.6, rot:2.4, tipped:true },
      { n:'bathroomSink', x:12.6, z:9.0, rot:0 },
      // مخزن
      { n:'bookcaseOpen', x:4.6, z:29.2, rot:Math.PI/2 },
      { n:'cardboardBoxClosed', x:11.4, z:29.4, rot:0.9 },
      { n:'cardboardBoxOpen', x:12.2, z:30.6, rot:-0.2 },
      { n:'stairsOpen', x:8.0, z:31.6, rot:0 },
      // نفس الأوض بس مهدومة
      { n:'bookcaseClosed', x:3.0, z:38.6, rot:Math.PI/2, tipped:true },
      { n:'bookcaseOpen', x:3.2, z:40.4, rot:Math.PI/2 },
      { n:'tableRound', x:11.4, z:40.4, rot:0.4, tipped:true },
      { n:'chair', x:11.4, z:41.4, rot:2.8, tipped:true },
      { n:'chair', x:10.4, z:39.8, rot:1.4, tipped:true },
      { n:'trashcan', x:12.4, z:36.4, rot:1.1, tipped:true },
      { n:'cardboardBoxOpen', x:5.4, z:39.4, rot:0.7 },
      { n:'bench', x:15.0, z:24.0, rot:2.4, tipped:true },
      { n:'chair', x:18.2, z:28.4, rot:2.6, tipped:true },
      { n:'trashcan', x:18.4, z:12.4, rot:1.4, tipped:true },
      { n:'cardboardBoxClosed', x:14.6, z:16.4, rot:0.2 },
      { n:'bookcaseClosed', x:26.6, z:9.2, rot:-Math.PI/2, tipped:true },
      { n:'chair', x:24.0, z:13.8, rot:2.9, tipped:true },
      { n:'tableRound', x:22.0, z:9.4, rot:0.6, tipped:true },
      { n:'trashcan', x:19.6, z:14.4, rot:2.2, tipped:true },
      { n:'bookcaseClosed', x:26.6, z:23.4, rot:-Math.PI/2 },
      { n:'chair', x:22.4, z:19.4, rot:1.9, tipped:true },
      { n:'tableRound', x:20.6, z:24.2, rot:0.3, tipped:true },
      { n:'chair', x:22.0, z:29.4, rot:2.4, tipped:true },
      { n:'cardboardBoxOpen', x:20.6, z:34.2, rot:0.4 },
      { n:'bookcaseClosed', x:4.4, z:25.6, rot:Math.PI/2, tipped:true },
      { n:'chairDesk', x:11.4, z:22.4, rot:2.6, tipped:true },
      { n:'tableRound', x:11.0, z:25.8, rot:0.5, tipped:true },
      { n:'trashcan', x:13.2, z:23.2, rot:1.8, tipped:true },
      { n:'bookcaseOpen', x:4.4, z:13.4, rot:Math.PI/2 },
      { n:'chair', x:10.0, z:14.2, rot:2.2, tipped:true },
      { n:'tableCross', x:9.4, z:12.0, rot:0.9, tipped:true },
      { n:'cardboardBoxClosed', x:9.6, z:31.8, rot:1.1 },
      { n:'cardboardBoxOpen', x:10.4, z:30.4, rot:-0.4 },
      { n:'bookcaseOpen', x:30.4, z:20.4, rot:-Math.PI/2 },
      { n:'trashcan', x:4.2, z:20.4, rot:0 },
      { n:'cardboardBoxClosed', x:16.4, z:24.4, rot:0.4 },
      { n:'chair', x:22.4, z:10.4, rot:1.6, tipped:true },
    ],
    items: [
      { t:'note', id:'n7', x:6.2, z:36.2, y:0.8, rot:0.1 },
      { t:'key',  id:'k6', x:23.4, z:13.4, y:0.06, label:'مفتاح الاستقبال' },
      { t:'key',  id:'k8', x:12.4, z:13.0, y:0.78, label:'مفتاح أوضة ٢' },
      { t:'key',  id:'k9', x:8.0, z:23.0, y:0.78, label:'مفتاح المخزن' },
      { t:'key',  id:'k7', x:11.9, z:29.2, y:0.06, label:'مفتاح السلم' },
      { t:'tape', id:'t5', x:6.6, z:22.4, y:0.8, rot:0 },
      { t:'note', id:'n8', x:8.2, z:31.0, y:1.3, rot:0 },
      { t:'note', id:'n10', x:15.2, z:33.6, y:1.2, rot:0 },
    ],
    hides: [
      { x:12.6, z:25.6, rot:-Math.PI/2, type:'locker', label:'خزانة' },
      { x:6.6, z:23.4, rot:0, type:'desk', label:'تحت المكتب' },
      { x:20.3, z:12.0, rot:Math.PI/2, type:'locker', label:'خزانة' },
    ],
    monsters: [
      { type:'fasam', x: 17, z: 8, active:true },
      { type:'araq', x: 16.5, z: 30, active:true },
    ],
  },

  // ================= ٤ — الجراج =================
  {
    id: 4, variant: 'garage',
    areas: [
      { x1:6,  z1:2,  x2:10, z2:9  },   // مدخل
      { x1:2,  z1:9,  x2:32, z2:27 },   // الجراج
      { x1:26, z1:27, x2:30, z2:30 },   // البوابة
      { x1:6,  z1:8,  x2:10, z2:10 },   // وصلة
      { x1:26, z1:26, x2:30, z2:28 },   // وصلة
    ],
    holes: [
      { x1:8,  z1:13, x2:10, z2:15 },
      { x1:14, z1:13, x2:16, z2:15 },
      { x1:20, z1:13, x2:22, z2:15 },
      { x1:8,  z1:20, x2:10, z2:22 },
      { x1:14, z1:20, x2:16, z2:22 },
      { x1:20, z1:20, x2:22, z2:22 },
      { x1:26, z1:13, x2:28, z2:15 },
      { x1:26, z1:20, x2:28, z2:22 },
    ],
    spawn: { x: 8, z: 3.4, yaw: Math.PI },
    exit: { x: 28, z: 29.2, w: 3.0, d: 1.6, label: 'البوابة', need: 'run' },
    fog: { color: 0x04060a, density: 0.050 },
    ambient: { color: 0x3f4a55, intensity: 0.08 },
    lights: [
      { x: 8, z: 6, y: 2.7, i: 0.8, c: 0xbfd0e0 },
      { x: 12, z: 18, y: 2.7, i: 0.6, c: 0xbfd0e0, flicker: 0.8 },
      { x: 24, z: 18, y: 2.7, i: 0.7, c: 0xffb488, flicker: 0.4 },
      { x: 28, z: 28, y: 2.7, i: 0.9, c: 0xffd0a0 },
    ],
    doors: [
      { id:'G1', x:8, z:9.5, rot:0, w:2.4, label:'باب الجراج' },
    ],
    signs: [
      { text:'الجراج — ب١', x:8, z:9.06, y:2.4, rot:0, w:1.8, h:0.44 },
      { text:'الخروج', x:28, z:26.94, y:2.4, rot:0, w:1.4, h:0.4 },
    ],
    medical: [
      { t:'cart', x:14.4, z:24.6, rot:0.8 },
      { t:'iv', x:22.6, z:10.6 },
      { t:'chair', x:6.4, z:22.4, rot:1.1 },
    ],
    posters: [
      { title:'الجراج', lines:['ب١','ممنوع الوقوف'], x:8, z:9.24, y:1.9, rot:0, w:0.6, h:0.8 },
    ],
    props: [
      { n:'lampSquareCeiling', x:8, z:6, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:12, z:18, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:24, z:18, y:2.9, rot:0 },
      { n:'lampSquareCeiling', x:28, z:28, y:2.9, rot:0 },
      { n:'cardboardBoxClosed', x:5.2, z:10.6, rot:0.3 },
      { n:'cardboardBoxOpen', x:6.2, z:11.4, rot:-0.4 },
      { n:'cardboardBoxClosed', x:4.4, z:12.2, rot:0.9 },
      { n:'trashcan', x:11.4, z:10.2, rot:0, tipped:true },
      { n:'bedSingle', x:18, z:10.6, rot:Math.PI/2 },
      { n:'bedSingle', x:18, z:11.9, rot:Math.PI/2 },
      { n:'bedSingle', x:30.4, z:10.4, rot:Math.PI/2 },
      { n:'bookcaseOpen', x:3.4, z:24.6, rot:Math.PI/2, tipped:true },
      { n:'cardboardBoxOpen', x:23.4, z:24.2, rot:0.5 },
      { n:'cardboardBoxClosed', x:24.4, z:25.0, rot:-0.2 },
      { n:'kitchenCabinet', x:30.6, z:24.4, rot:-Math.PI/2, tipped:true },
      { n:'chair', x:12.4, z:24.4, rot:2.2, tipped:true },
      { n:'trashcan', x:29.4, z:16.4, rot:0 },
      { n:'stairsOpen', x:28, z:28.4, rot:Math.PI },
    ],
    items: [
      { t:'note', id:'n8', x:6.06, z:9.6, y:1.45, rot:-Math.PI/2 },
      { t:'tape', id:'t5', x:5.6, z:10.4, y:0.44, rot:0.4 },
      { t:'note', id:'n10', x:20.06, z:20.8, y:1.35, rot:Math.PI/2 },
      { t:'note', id:'n4', x:30.55, z:24.6, y:0.9, rot:-Math.PI/2 },
    ],
    hides: [
      { x:23.4, z:24.2, rot:0.5, type:'desk', label:'ورا الكراتين' },
    ],
    monsters: [
      { type:'sherif', x: 8, z: 8, active:false },
    ],
  },
];

// وضع تجربة الحركة: غرفة واحدة فاضية — أرضية + ٤ حيطة + سقف + نور واحد.
// كل الخرايط و الديكور و الأرواح لسه موجودة في الملف و في git؛ بس مش مستخدمة.
export const CLEAN_SCENE = false;

const TEST_ROOM = {
  id: 1, variant: 'clean', cleanScene: true,
  // مخطط المستشفى الثابت (متر): استقبال 5×5 — ممر 2×10 — عنبر أ 4×5 — عنبر ب 4×4 — أوضة مريض 4×4 — عنبر ٧ 3×3
  areas: [
    { x1: 2, z1: 2, x2: 7, z2: 7 },       // الاستقبال
    { x1: 7, z1: 4, x2: 8, z2: 5 },       // باب الاستقبال
    { x1: 8, z1: 2, x2: 10, z2: 12 },     // الممر
    { x1: 10, z1: 4, x2: 11, z2: 5 },     // باب عنبر أ
    { x1: 11, z1: 2, x2: 15, z2: 7 },     // عنبر أ
    { x1: 10, z1: 8, x2: 11, z2: 9 },     // باب عنبر ب
    { x1: 11, z1: 9, x2: 15, z2: 13 },    // عنبر ب
    { x1: 7, z1: 8, x2: 8, z2: 9 },       // باب أوضة المريض
    { x1: 2, z1: 8, x2: 6, z2: 12 },      // أوضة المريض
    { x1: 8, z1: 12, x2: 9, z2: 13 },     // باب عنبر ٧
    { x1: 7, z1: 13, x2: 10, z2: 16 },    // عنبر ٧
    { x1: 9, z1: 1, x2: 10, z2: 2 },      // ممر مخرج الطوارئ
  ],
  spawn: { x: 4.5, z: 5.6, yaw: 0 },
  zones: {
    patient: { x1: 2, z1: 8, x2: 6, z2: 12 },
    coffee:  { x1: 2, z1: 5.4, x2: 3.8, z2: 7 },
    ward7:   { x1: 7, z1: 13, x2: 10, z2: 16 },
  },
  exit: { x: -90, z: -90, w: 1, d: 1, label: '', need: '' },
  fog: { color: 0x0a1016, density: 0.012 },
  ambient: { color: 0xc6d4de, intensity: 0.5 },
  lights: [
    { x: 4.5, z: 4.5, y: 2.62, i: 1.2, c: 0xf2f6ff },
    { x: 9.0, z: 3.2, y: 2.62, i: 0.95, c: 0xf2f6ff },
    { x: 9.0, z: 7.0, y: 2.62, i: 0.95, c: 0xf2f6ff },
    { x: 9.0, z: 10.6, y: 2.62, i: 0.95, c: 0xf2f6ff },
    { x: 13.0, z: 4.5, y: 2.62, i: 1.0, c: 0xf2f6ff },
    { x: 13.0, z: 11.0, y: 2.62, i: 1.0, c: 0xf2f6ff },
    { x: 4.0, z: 10.0, y: 2.62, i: 0.9, c: 0xf2f6ff },
    { x: 8.5, z: 14.5, y: 2.62, i: 0.85, c: 0xf2f6ff },
  ],
  doors: [
    { id: 'd1', x: 7.5, z: 4.5, rot: Math.PI / 2, w: 1.0, label: 'باب الاستقبال', opened: true },
    { id: 'd2', x: 10.5, z: 4.5, rot: Math.PI / 2, w: 1.0, label: 'باب عنبر أ', opened: true },
    { id: 'd3', x: 7.5, z: 8.5, rot: Math.PI / 2, w: 1.0, label: 'باب أوضة المريض', opened: true },
    { id: 'd4', x: 10.5, z: 8.5, rot: Math.PI / 2, w: 1.0, label: 'باب عنبر ب', opened: true },
    { id: 'd5', x: 8.5, z: 12.5, rot: 0, w: 1.0, label: 'باب العنبر ٧', locked: true },
    { id: 'd6', x: 9.5, z: 1.5, rot: Math.PI / 2, w: 1.0, label: 'باب مخرج الطوارئ', opened: true },
  ],
  doorLeaves: [
    { doorId: 'd6', file: 'exit-door.glb', h: 2.1, swing: true },
    { doorId: 'd5', file: 'ward-door.glb', h: 2.1, swing: false },
  ],
  tableLamp: { x: 4.02, z: 2.28, y: 0.75, i: 1.5 },
  doorwayModel: { x: 7.5, z: 4.5, rot: Math.PI / 2, h: 2.1 },
  hides: [], monsters: [],
  signs: [
    { text: 'الاستقبال', sub: 'RECEPTION', x: 8.10, y: 2.38, z: 4.5, w: 0.88, h: 0.25, rot: Math.PI / 2 },
    { text: 'عنبر أ', sub: 'WARD A', x: 9.94, y: 2.38, z: 4.5, w: 0.8, h: 0.24, rot: -Math.PI / 2 },
    { text: 'عنبر ب', sub: 'WARD B', x: 9.94, y: 2.38, z: 8.5, w: 0.8, h: 0.24, rot: -Math.PI / 2 },
    { text: 'أوضة المريض', sub: 'PATIENT ROOM', x: 8.10, y: 2.38, z: 8.5, w: 0.88, h: 0.25, rot: Math.PI / 2 },
    { text: 'عنبر ٧', sub: 'WARD 7', x: 8.5, y: 2.38, z: 12.06, w: 0.8, h: 0.24, rot: 0 },
    { text: 'مخرج طوارئ', sub: 'EXIT', x: 9.44, y: 2.38, z: 1.5, w: 0.92, h: 0.26, rot: Math.PI / 2 },
  ],
  posters: [], medical: [],
  props: [
    // الاستقبال
    { n: 'rugRectangle', x: 4.6, z: 4.9, rot: 0, s: 0.8, tint: 0x8d908c },
    { n: 'pottedPlant', x: 2.6, z: 2.7, rot: 0, s: 1.0 },
    { n: 'trashcan', x: 6.4, z: 2.6, rot: 0, s: 0.8 },
    { n: 'dining-table', x: 3.15, z: 6.35, rot: 0, s: 0.75 },   // ترابيزة سفرة خشب: 1.21 × 0.75 × 0.68 م
    { n: 'dining-chair', x: 3.15, z: 5.76, rot: Math.PI, s: 1.0 },   // كرسي خشب، المقعد 0.46 م
    { n: 'dining-chair', x: 3.15, z: 6.94, rot: 0, s: 1.0 },
    { n: 'dining-chair', x: 2.30, z: 6.35, rot: Math.PI / 2, s: 1.0 },
    { n: 'dining-chair', x: 4.00, z: 6.35, rot: -Math.PI / 2, s: 1.0 },
    // الممر
    { n: 'bench', x: 8.45, z: 6.0, rot: Math.PI / 2, s: 0.9 },
    { n: 'trashcan', x: 9.7, z: 9.8, rot: 0, s: 0.8 },
    // عنبر أ — ٣ أسرّة
    { n: 'cabinetBedDrawer', x: 11.5, z: 2.6, rot: 0, s: 2.0 },
    // عنبر ب — ٣ أسرّة
    { n: 'cabinetBedDrawer', x: 11.5, z: 12.4, rot: 0, s: 2.0 },
    // أوضة المريض
    { n: 'rugRectangle', x: 4.0, z: 10.6, rot: 0, s: 0.7, tint: 0x8d908c },
    { n: 'cabinetBedDrawer', x: 2.6, z: 9.2, rot: 0, s: 2.0 },
  ],
  // شخصيات: مجسمات GLB حقيقية (CC0) — د. شريف، مريض، أم السيد، مريض بيرقص، نايمين في الأسرّة
  characters: [
    { file: 'ch_r_doctor.glb', x: 5.75, z: 3.05, rot: -0.79, h: 1.78 },                       // د. شريف — راجل ببالطو أبيض
    { file: 'ch_r_oldwoman.glb', x: 4.20, z: 6.95, rot: 1.07, h: 1.60 },                      // أم السيد — ست كبيرة بشعر أبيض
    { file: 'ch_r_patient.glb', x: 12.20, z: 3.00, rot: 0, h: 1.70, lying: true, bed: false, y: 0.50, still: true, noCol: true },
    { file: 'ch_r_patient2.glb', x: 12.20, z: 5.20, rot: 0, h: 1.72, lying: true, bed: false, y: 0.50, still: true, noCol: true },
    { file: 'ch_r_patient.glb', x: 12.20, z: 10.20, rot: 0, h: 1.70, lying: true, bed: false, y: 0.50, still: true, noCol: true },
    { file: 'ch_q_dancer.glb', x: 13.00, z: 6.55, rot: 0.35, h: 1.74, dance: true, anim: 'idle', still: true },   // مريض بيرقص (رقص برمجي)
  ],
  sheets: [
    { x: 12.20, z: 2.62, y: 0.70, w: 0.98, h: 0.10, d: 1.34 },
    { x: 12.20, z: 4.82, y: 0.70, w: 0.98, h: 0.10, d: 1.34 },
    { x: 12.20, z: 9.82, y: 0.70, w: 0.98, h: 0.10, d: 1.34 },
  ],
  wardBeds: [
    { x: 12.2, z: 3.0,  rot: 0, len: 2.0, sx: 0.62 },
    { x: 12.2, z: 5.2,  rot: 0, len: 2.0, sx: 0.62 },
    { x: 14.2, z: 3.0,  rot: 0, len: 2.0, sx: 0.62 },
    { x: 12.2, z: 10.2, rot: 0, len: 2.0, sx: 0.62 },
    { x: 12.2, z: 12.0, rot: 0, len: 2.0, sx: 0.62 },
    { x: 14.2, z: 10.2, rot: 0, len: 2.0, sx: 0.62 },
  ],
  cracks: [
    { x: 7.06, z: 14.5, rot: Math.PI / 2, w: 1.8, h: 2.2, y: 1.45 },
    { x: 9.94, z: 15.0, rot: -Math.PI / 2, w: 1.6, h: 2.0, y: 1.40 },
    { x: 8.50, z: 15.94, rot: Math.PI, w: 2.0, h: 2.4, y: 1.40 },
    { x: 8.06, z: 10.0, rot: Math.PI / 2, w: 1.4, h: 1.8, y: 1.35 },
  ],
  wallBlood: [
    { x: 7.06, z: 14.0, rot: Math.PI / 2, w: 1.6, h: 1.4, y: 1.00 },
    { x: 9.94, z: 14.4, rot: -Math.PI / 2, w: 1.4, h: 1.2, y: 1.20 },
    { x: 8.50, z: 15.94, rot: Math.PI, w: 1.8, h: 1.5, y: 0.90 },
  ],
  desk: { x: 4.5, z: 2.44, rot: 0, w: 1.30, d: 0.65, h: 0.75 },
  chairs: [
    { id: 'chair1', file: 'office-chair.glb', x: 4.5, z: 3.50, rot: Math.PI, h: 1.10, seatRaw: 0.494, eye: 1.15, seatZ: 0.08 },
  ],
  bed: { x: 4.0, z: 10.4, rot: Math.PI / 2, len: 2.0, eye: 1.02 },
  computer: { monitorH: 0.30, dx: 0, dz: -0.25, caseX: 3.92, caseZ: 2.18 },
  items: [
    { t:'note', id:'n1', x:3.96, z:2.42, y:0.75, flat:true, rot:0.18 },
    { t:'key',  id:'k1', x:5.10, z:2.50, y:0.75, len:0.065, rot2:0.7, label:'مفتاح' },
  ],
  blood: [[4.0,4.6],[5.4,5.6],[9.0,5.0],[9.2,9.6],[12.6,4.4],[13.4,10.8],[4.4,10.0],[8.6,13.8],[8.2,14.9],[9.1,15.3],[7.6,15.6]],
};

/* أوضة العرض: كل المجسمات المستعملة، كل واحد على قاعدة مرقّمة (js/showroom.js) */
export const SHOWROOM = {
  id: 'showroom', variant: 'clean', cleanScene: true,
  spawn: { x: 0, z: 11.7, yaw: 0 },
  fog: { color: 0xa9aeb4, density: 0.0 },
  ambient: { color: 0xffffff, intensity: 0.6 },
  lights: [], props: [], characters: [], items: [], blood: [],
  exit: null,
};

export const LEVEL_BY_ID = (id) => String(id).startsWith('showroom') ? SHOWROOM : (CLEAN_SCENE ? TEST_ROOM : (LEVELS.find(l => l.id === id) || LEVELS[0]));

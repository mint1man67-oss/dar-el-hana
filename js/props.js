// props.js — تحميل كيت Kenney (CC0) و بناء البروبس
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/jsm/GLTFLoader.js';

export const KIT = [
  'bedSingle','bedDouble','cabinetBedDrawer','cabinetBed','desk','deskCorner','chair','chairDesk',
  'chairRounded','bench','loungeChair','doorwayFront','doorway','doorwayOpen','lampSquareCeiling',
  'lampWall','lampRoundFloor','bathroomSink','bathroomMirror','bathroomCabinet','bookcaseOpen',
  'bookcaseClosed','cardboardBoxClosed','cardboardBoxOpen','trashcan','plantSmall1','pottedPlant',
  'computerScreen','computerKeyboard','kitchenCabinet','kitchenFridgeSmall','rugRectangle','toilet',
  'televisionModern','sideTable','tableRound','coffee-table','stoolBar','pillow','coatRackStanding','ceilingFan',
  'paneling','radio','bear','books','tableCross','loungeSofa','speaker','wallWindow','wallWindowSlide',
  'dining-table','dining-chair'
];

// حجم تقريبي (متر) — بنستخدمه للتثبيت و التصادم
export const PROP_INFO = {
  bedSingle:{ w:1.0, d:2.0, h:0.6, col:true },
  bedDouble:{ w:1.6, d:1.95, h:0.6, col:true },
  cabinetBedDrawer:{ w:0.5, d:0.5, h:0.7, col:true },
  cabinetBed:{ w:0.5, d:0.5, h:0.7, col:true },
  desk:{ w:1.5, d:0.8, h:0.78, col:true },
  deskCorner:{ w:1.2, d:1.2, h:0.78, col:true },
  chair:{ w:0.5, d:0.5, h:0.95, col:false },
  chairDesk:{ w:0.6, d:0.6, h:1.0, col:false },
  chairRounded:{ w:0.55, d:0.55, h:0.9, col:false },
  bench:{ w:1.6, d:0.5, h:0.45, col:true },
  loungeChair:{ w:0.8, d:0.8, h:0.9, col:true },
  doorwayFront:{ w:1.0, d:0.16, h:2.1, col:false },
  doorway:{ w:1.0, d:0.16, h:2.1, col:false },
  doorwayOpen:{ w:1.0, d:0.16, h:2.1, col:false },
  lampSquareCeiling:{ w:0.6, d:0.6, h:0.12, col:false },
  lampWall:{ w:0.4, d:0.2, h:0.2, col:false },
  lampRoundFloor:{ w:0.4, d:0.4, h:1.5, col:false },
  bathroomSink:{ w:0.6, d:0.5, h:0.9, col:true },
  bathroomMirror:{ w:0.7, d:0.1, h:1.0, col:false },
  bathroomCabinet:{ w:0.5, d:0.35, h:0.7, col:true },
  bookcaseOpen:{ w:0.8, d:0.35, h:1.8, col:true },
  bookcaseClosed:{ w:0.8, d:0.35, h:1.8, col:true },
  cardboardBoxClosed:{ w:0.5, d:0.4, h:0.4, col:false },
  cardboardBoxOpen:{ w:0.5, d:0.4, h:0.4, col:false },
  trashcan:{ w:0.5, d:0.45, h:0.9, col:true },
  plantSmall1:{ w:0.3, d:0.3, h:0.4, col:false },
  pottedPlant:{ w:0.5, d:0.5, h:0.9, col:true },
  computerScreen:{ w:0.5, d:0.2, h:0.4, col:false },
  computerKeyboard:{ w:0.4, d:0.15, h:0.05, col:false },
  kitchenCabinet:{ w:0.9, d:0.5, h:0.9, col:true },
  kitchenFridgeSmall:{ w:0.6, d:0.6, h:1.4, col:true },
  rugRectangle:{ w:2.2, d:1.3, h:0.02, col:false },
  toilet:{ w:0.6, d:0.7, h:0.8, col:true },
  televisionModern:{ w:1.1, d:0.2, h:0.7, col:false },
  sideTable:{ w:0.5, d:0.4, h:0.5, col:true },
  tableRound:{ w:0.9, d:0.9, h:0.75, col:true },
  'coffee-table':{ w:1.0, d:0.6, h:0.42, col:true },
  stoolBar:{ w:0.4, d:0.4, h:0.75, col:false },
  pillow:{ w:0.4, d:0.3, h:0.15, col:false },
  coatRackStanding:{ w:0.5, d:0.5, h:1.8, col:true },
  ceilingFan:{ w:1.4, d:1.4, h:0.4, col:false },
  paneling:{ w:1.0, d:0.1, h:1.2, col:false },
  radio:{ w:0.35, d:0.2, h:0.2, col:false },
  bear:{ w:0.3, d:0.3, h:0.4, col:false },
  books:{ w:0.3, d:0.25, h:0.2, col:false },
  tableCross:{ w:1.4, d:1.0, h:0.75, col:true },
  'dining-table':{ w:1.21, d:0.68, h:0.75, col:true },
  'dining-chair':{ w:0.47, d:0.48, h:0.91, col:false },
  loungeSofa:{ w:2.0, d:0.9, h:0.8, col:true },
  speaker:{ w:0.4, d:0.3, h:0.6, col:true },
  wallWindow:{ w:2.2, d:0.2, h:2.9, col:false },
  wallWindowSlide:{ w:2.2, d:0.2, h:2.9, col:false }
};

export class Kit {
  constructor(){ this.scenes = {}; this.loaded = 0; }
  async load(onProgress){
    const loader = new GLTFLoader();
    let done = 0;
    await Promise.all(KIT.map(async (name) => {
      try {
        const gltf = await loader.loadAsync('assets/models/' + name + '.glb');
        const root = gltf.scene;
        root.traverse(o => {
          if (o.isMesh){
            o.castShadow = false; o.receiveShadow = false;
            o.frustumCulled = true;
            const RECOLOR = {
              carpet: 0xe6ece7, wood: 0xb0a893, metal: 0xa7b0b4, metalDark: 0x3b4448,
              carpetWhite: 0xeef2ef, glass: 0x93aaa6,
            };
            const conv = (m) => {
              if (!m || m.isMeshLambertMaterial) return m;
              const base = m.color ? m.color.clone() : new THREE.Color(0xffffff);
              if (m.name && RECOLOR[m.name] != null) base.setHex(RECOLOR[m.name]);
              const n = new THREE.MeshLambertMaterial({
                color: base,
                map: m.map || null,
                transparent: !!m.transparent, opacity: m.opacity == null ? 1 : m.opacity,
                side: m.side, emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
              });
              return n;
            };
            o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
          }
        });
        this.scenes[name] = root;
      } catch (e) { console.warn('model missing', name, e.message); }
      done++; if (onProgress) onProgress(done / KIT.length);
    }));
    return this;
  }
  make(name, { x = 0, z = 0, y = 0, rot = 0, scale = 1, tint = null, yScale = null } = {}){
    const src = this.scenes[name];
    if (!src) return null;
    const obj = src.clone(true);
    obj.position.set(x, y, z);
    obj.rotation.y = rot;
    obj.scale.set(scale, yScale == null ? scale : yScale, scale);
    if (tint != null){
      obj.traverse(o => {
        if (o.isMesh && o.material){
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const cloned = mats.map(m => {
            const c = m.clone();
            if (c.color) c.color.multiply(new THREE.Color(tint));
            return c;
          });
          o.material = Array.isArray(o.material) ? cloned : cloned[0];
        }
      });
    }
    return obj;
  }
}

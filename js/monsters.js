// monsters.js — الأرواح التلاتة + المطاردة الأخيرة
import * as THREE from './vendor/three.module.js';

const LAYER_MIRROR = 1;

function makeBody(type){
  const g = new THREE.Group();
  const parts = {};
  const isSherif = type === 'sherif';

  if (isSherif){
    // راجل ببدلة و بالطو أبيض
    const suit = new THREE.MeshLambertMaterial({ color: 0x1b1e24 });
    const coat = new THREE.MeshLambertMaterial({ color: 0xd9dcd6 });
    const skin = new THREE.MeshLambertMaterial({ color: 0x8a6a52 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x0c0d10 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), suit);
    torso.position.y = 1.32; g.add(torso);
    const coatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.3), coat);
    coatMesh.position.set(0, 1.26, 0.01); g.add(coatMesh);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.03), new THREE.MeshLambertMaterial({ color: 0x7a1f1c }));
    tie.position.set(0, 1.3, 0.16); g.add(tie);
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.24), suit);
    hips.position.y = 0.95; g.add(hips);
    for (const dx of [-0.12, 0.12]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.18), suit);
      leg.position.set(dx, 0.46, 0); g.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.3), dark);
      shoe.position.set(dx, 0.05, 0.05); g.add(shoe);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), skin);
    neck.position.y = 1.68; g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skin);
    head.scale.set(0.92, 1.1, 0.95); head.position.y = 1.83; g.add(head);
    for (const dx of [-0.06, 0.06]){
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.02), new THREE.MeshLambertMaterial({ color: 0x9fb4c8, emissive: 0x223040 }));
      lens.position.set(dx, 1.85, 0.14); g.add(lens);
    }
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 10, 8, 0, 6.3, 0, 1.3), new THREE.MeshLambertMaterial({ color: 0x2a2622 }));
    hair.position.y = 1.85; g.add(hair);
    for (const dx of [-0.31, 0.31]){
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.6, 3, 6), coat);
      arm.position.set(dx, 1.24, 0); arm.rotation.z = dx > 0 ? 0.08 : -0.08; g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), skin);
      hand.position.set(dx, 0.9, 0); g.add(hand);
    }
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.02), new THREE.MeshLambertMaterial({ color: 0xc9c2b2 }));
    clip.position.set(0.2, 1.18, 0.19); clip.rotation.x = -0.3; g.add(clip);
    parts.head = head;
    g.userData.parts = parts;
    return g;
  }

  // الأرواح: جسم أطول و أرفع، دراعات طويلة للأرض، وش غلط
  const bodyMat = new THREE.MeshLambertMaterial({ color: type === 'fasam' ? 0x08090b : 0x14161a });
  const H = 2.6;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.95, 4, 8), bodyMat);
  torso.position.y = 1.62; torso.scale.set(1, 1, 0.72);
  g.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 4, 8), bodyMat);
  chest.position.y = 1.95; chest.scale.set(1, 1, 0.65);
  g.add(chest);
  // رقبة مايلة
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 6), bodyMat);
  neck.position.set(0.05, 2.24, 0); neck.rotation.z = -0.34;
  g.add(neck);
  // راس مطوّل مايل
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), bodyMat);
  head.scale.set(0.82, 1.55, 0.8);
  head.position.set(0.12, 2.46, 0.02); head.rotation.z = -0.3;
  g.add(head);
  // عين واحدة في نص الوش
  const eyeMat = new THREE.MeshBasicMaterial({ color: type === 'fasam' ? 0xa8d8ff : type === 'araq' ? 0xf0d98a : 0xe04a32 });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eye.position.set(0.12, 2.47, 0.14); g.add(eye);
  // فم مش في مكانه
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.012), new THREE.MeshBasicMaterial({ color: 0x2a0c08 }));
  mouth.position.set(0.05, 2.34, 0.13); mouth.rotation.z = 0.5; g.add(mouth);
  // دراعات طويلة توصل للأرض
  for (const dx of [-1, 1]){
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 1.55, 3, 6), bodyMat);
    arm.position.set(dx * 0.24, 1.35, 0.02);
    arm.rotation.z = dx * 0.06;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.24, 3, 5), bodyMat);
    hand.position.set(dx * 0.28, 0.42, 0.02);
    g.add(hand);
    // صوابع طويلة
    for (let f = 0; f < 3; f++){
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.22, 2, 4), bodyMat);
      finger.position.set(dx * (0.24 + (f - 1) * 0.035), 0.16, 0.02 + (f - 1) * 0.03);
      g.add(finger);
    }
  }
  // رجلين رفيعين
  for (const dx of [-0.09, 0.09]){
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 1.05, 3, 6), bodyMat);
    leg.position.set(dx, 0.62, 0); g.add(leg);
  }
  parts.head = head; parts.eye = eye;
  g.userData.parts = parts;
  return g;
}

export class Monster {
  constructor(type, x, z, world, audio){
    this.type = type;
    this.world = world;
    this.audio = audio;
    this.pos = new THREE.Vector3(x, 0, z);
    this.active = false;
    this.speed = 0;
    this.stuck = 0;
    this.lastPos = new THREE.Vector3(x, 0, z);
    this.still = 0;
    this.growlCd = 3 + Math.random() * 4;
    this.stepCd = 0;
    this.dead = false;
    this.baseSpeed = 1.0;
    this.alert = 0;
    this.hearR = 10;
    this.phase = Math.random();
    this.twitch = 0;

    const conf = {
      waswas: { color: 0x1b1f24, eye: 0xd8402a, speed: 2.05, chase: 3.1, tall: 2.2 },
      fasam:  { color: 0x0e1114, eye: 0x8fd0ff, speed: 6.5, chase: 6.5, tall: 2.35 },
      araq:   { color: 0x191a1d, eye: 0xe8d27a, speed: 1.75, chase: 1.75, tall: 2.0 },
      sherif: { color: 0x241a1a, eye: 0xff3b2f, speed: 3.55, chase: 3.75, tall: 2.15 },
    }[type] || { color: 0x222222, eye: 0xff0000, speed: 2, chase: 2, tall: 2.1 };
    this.conf = conf;

    this.mesh = makeBody(type);
    this.mesh.position.copy(this.pos);
    if (type === 'fasam'){
      this.mesh.traverse(o => { if (o.isMesh) o.layers.set(LAYER_MIRROR); });
      this.mesh.layers.set(LAYER_MIRROR);
    }
    world.group.add(this.mesh);

    // صوت التنفس/الهمس لكل وحش
    this.breath = audio ? audio.loop('breath', { vol: 0, id: 'breath-' + type }) : null;
  }

  setActive(v){
    this.active = v;
    this.mesh.visible = v && this.type !== 'fasam';
  }

  canSee(player, maxDist = 18){
    const d = this.pos.distanceTo(player.pos);
    if (d > maxDist) return false;
    const toP = new THREE.Vector3().subVectors(player.pos, this.pos).normalize();
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    // بيشوف اللاعب لو اللاعب بيبص في اتجاهه (تقريب)
    return true;
  }

  collides(x, z){
    const r = 0.4;
    for (const c of this.world.colliders){
      if (c.doorRef && !c.doorRef.blocked) continue;
      if (x + r > c.x1 && x - r < c.x2 && z + r > c.z1 && z - r < c.z2) return true;
    }
    return false;
  }

  moveTo(target, dt, speed){
    const dir = new THREE.Vector3().subVectors(target, this.pos);
    dir.y = 0;
    const dist = dir.length();
    if (dist < 0.05) return;
    dir.normalize();
    const nx = this.pos.x + dir.x * speed * dt;
    const nz = this.pos.z + dir.z * speed * dt;
    let moved = false;
    if (!this.collides(nx, this.pos.z)) { this.pos.x = nx; moved = true; }
    if (!this.collides(this.pos.x, nz)) { this.pos.z = nz; moved = true; }
    if (!moved){
      // محاولة الالتفاف حوالين الحيطة
      const side = new THREE.Vector3(-dir.z, 0, dir.x);
      const sx = this.pos.x + side.x * speed * dt, sz = this.pos.z + side.z * speed * dt;
      if (!this.collides(sx, this.pos.z)) this.pos.x = sx;
      else if (!this.collides(this.pos.x, sz)) this.pos.z = sz;
    }
    this.mesh.rotation.y = Math.atan2(dir.x, dir.z);
  }

  update(dt, player, game){
    if (!this.active || this.dead) return;
    const t = this.type;
    // حركة متقطعة مش طبيعية
    this.phase += dt;
    if (t !== 'sherif'){
      const cyc = this.phase % 0.34;
      if (cyc > 0.2) { this.mesh.position.set(this.pos.x, 0, this.pos.z); return; }
    }
    // رعشة الراس
    this.twitch -= dt;
    if (this.twitch <= 0 && this.mesh.userData.parts && this.mesh.userData.parts.head){
      this.twitch = 0.7 + Math.random() * 1.6;
      this.mesh.userData.parts.head.rotation.y = (Math.random() - 0.5) * 1.2;
    }
    const dist = this.pos.distanceTo(player.pos);

    // مدى السماع بيعتمد على نفس اللاعب
    this.hearR = 5 + player.noise * 19;
    if (dist < this.hearR) this.alert = 3.2;
    else this.alert = Math.max(0, this.alert - dt);

    if (t === 'waswas'){
      const chasing = dist < this.hearR || this.alert > 0;
      const speed = chasing ? this.conf.chase : 0.55;
      this.moveTo(player.pos, dt, speed);
      if (dist < 1.15 && !player.hidden) game.caught('waswas');
    }

    if (t === 'fasam'){
      // بيقف وراك دايمًا. لو مشيت لورا، بتقرب منه.
      const back = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
      const target = new THREE.Vector3().copy(player.pos).addScaledVector(back, 3.4);
      this.moveTo(target, dt, this.conf.speed);
      // لو اللاعب واقف كتير، بيقرب
      if (player.speed < 0.15){
        this.still += dt;
        if (this.still > 3.5) this.moveTo(player.pos, dt, 1.2);
      } else this.still = 0;
      if (dist < 1.25 && !player.hidden) game.caught('fasam');
      this.mesh.visible = false; // مش بيتشاف غير في المراية
    }

    if (t === 'araq'){
      const moving = player.speed > 0.25;
      if (!moving && !player.hidden){
        this.moveTo(player.pos, dt, this.conf.speed);
        if (this.mesh.userData.parts.head) this.mesh.userData.parts.head.rotation.z = -0.3 + Math.sin(performance.now() * 0.004) * 0.12;
      } else {

      }
      if (dist < 1.15 && !player.hidden) game.caught('araq');
    }

    if (t === 'sherif'){
      this.moveTo(player.pos, dt, this.conf.chase * (dist > 16 ? 1.0 : 1.0));
      if (dist < 1.2 && !player.hidden) game.caught('sherif');
    }

    this.mesh.position.set(this.pos.x, 0, this.pos.z);

    // صوت
    if (this.audio){
      if (this.breath) {
        const v = this.active ? Math.max(0, 1 - dist / 14) * (t === 'fasam' ? 0.55 : 0.4) : 0;
        this.breath.gain.gain.value = v * (0.7 + Math.sin(performance.now() * 0.002) * 0.25);
      }
      this.growlCd -= dt;
      if (this.growlCd <= 0 && dist < 20){
        this.growlCd = (t === 'sherif' ? 3.5 : 7) + Math.random() * 6;
        this.audio.playAt('growl', this.pos, player.pos, { vol: t === 'sherif' ? 0.75 : 0.55, rate: 0.85 + Math.random() * 0.25 });
      }
      this.stepCd -= dt;
      if (this.stepCd <= 0 && dist < 12 && this.mesh.visible){
        this.stepCd = 0.55;
        this.audio.playAt('step_tile', this.pos, player.pos, { vol: 0.3, rate: 0.75 });
      }
    }
  }

  dispose(){
    if (this.audio) this.audio.stopLoop('breath-' + this.type, 0.1);
    this.world.group.remove(this.mesh);
  }
}

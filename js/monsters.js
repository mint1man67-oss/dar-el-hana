// monsters.js — الأرواح التلاتة + المطاردة الأخيرة
import * as THREE from './vendor/three.module.js';

const LAYER_MIRROR = 1;

function makeBody(color, eyeColor, tall = 2.1){
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, tall * 0.42, 4, 8), mat);
  torso.position.y = tall * 0.62;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mat);
  head.position.y = tall * 0.92;
  head.scale.set(1, 1.15, 0.95);
  g.add(head);
  const legGeo = new THREE.CapsuleGeometry(0.09, tall * 0.36, 3, 6);
  const l1 = new THREE.Mesh(legGeo, mat); l1.position.set(-0.12, tall * 0.22, 0);
  const l2 = new THREE.Mesh(legGeo, mat); l2.position.set(0.12, tall * 0.22, 0);
  g.add(l1, l2);
  const armGeo = new THREE.CapsuleGeometry(0.075, tall * 0.42, 3, 6);
  const a1 = new THREE.Mesh(armGeo, mat); a1.position.set(-0.32, tall * 0.6, 0); a1.rotation.z = 0.08;
  const a2 = new THREE.Mesh(armGeo, mat); a2.position.set(0.32, tall * 0.6, 0); a2.rotation.z = -0.08;
  g.add(a1, a2);
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
  const e2 = e1.clone();
  e1.position.set(-0.07, tall * 0.94, -0.17);
  e2.position.set(0.07, tall * 0.94, -0.17);
  g.add(e1, e2);
  g.userData.parts = { torso, head, l1, l2, a1, a2 };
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

    const conf = {
      waswas: { color: 0x1b1f24, eye: 0xd8402a, speed: 2.05, chase: 3.1, tall: 2.2 },
      fasam:  { color: 0x0e1114, eye: 0x8fd0ff, speed: 6.5, chase: 6.5, tall: 2.35 },
      araq:   { color: 0x191a1d, eye: 0xe8d27a, speed: 1.75, chase: 1.75, tall: 2.0 },
      sherif: { color: 0x241a1a, eye: 0xff3b2f, speed: 3.55, chase: 3.75, tall: 2.15 },
    }[type] || { color: 0x222222, eye: 0xff0000, speed: 2, chase: 2, tall: 2.1 };
    this.conf = conf;

    this.mesh = makeBody(conf.color, conf.eye, conf.tall);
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
        this.mesh.userData.parts.l1.rotation.x = Math.sin(performance.now() * 0.006) * 0.5;
        this.mesh.userData.parts.l2.rotation.x = -Math.sin(performance.now() * 0.006) * 0.5;
      } else {
        this.mesh.userData.parts.l1.rotation.x = 0;
        this.mesh.userData.parts.l2.rotation.x = 0;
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
        const v = Math.max(0, 1 - dist / 14) * (t === 'fasam' ? 0.55 : 0.4);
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

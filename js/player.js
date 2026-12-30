// player.js — تحكم أول شخص + تصادم + فلاش لايت
import * as THREE from './vendor/three.module.js';

export const PLAYER_R = 0.34;
const FOOTSTEP_SOUND = false;   // نعنع: صوت المشي يتشال
export const EYE = 1.63;

export class Player {
  constructor(camera, audio){
    this.camera = camera;
    this.audio = audio;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.yaw = 0; this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.speed = 0;
    this.speedMul = 1;
    this.stamina = 1;
    this.hidden = false;
    this.lightOn = true;
    this.bob = 0;
    this.stepAcc = 0;
    this.eye = EYE;
    this.shake = 0;
    this.mirrorLock = 0;
    this.noise = 0.1;
    this.pant = 0;
    this.breath = 'calm';
    this.surface = 'tile';
    this.bobAmt = 0;
    this.vy = 0; this.jumpY = 0; this.grounded = true; this.jumpHold = 0; this.landDip = 0;
    this.stepSide = 0;
    this.lastFootVol = 0;
    this.sitting = false;

    const fl = new THREE.SpotLight(0xfff4e2, 7.5, 30, Math.PI / 5.6, 0.62, 1.6);
    fl.position.set(0, 0, 0);
    fl.target.position.set(0, 0, -1);
    this.light = fl;
    this.lightTarget = fl.target;
    camera.add(fl);
    camera.add(fl.target);
    this.handLight = new THREE.PointLight(0xffe6c0, 0.9, 5, 2.0);
    this.handLight.position.set(0.25, -0.2, -0.2);
    camera.add(this.handLight);
  }

  reset(spawn){
    this.pos.set(spawn.x, spawn.y || 0, spawn.z);
    this.yaw = spawn.yaw || 0;
    this.pitch = spawn.pitch || 0;
    this.vel.set(0, 0, 0);
    this.stamina = 1;
    this.hidden = false;
    this.sitting = false;
    this.lightOn = true;
    this.noise = 0.1;
    this.pant = 0;
    this.bobAmt = 0;
    this.vy = 0; this.jumpY = 0; this.grounded = true; this.jumpHold = 0; this.landDip = 0;
    this.camX = this.camY = this.camZ = null; this.lean = 0; this.fovCur = 70;
    this.updateCamera(0);
  }

  toggleLight(){
    this.lightOn = !this.lightOn;
    this.light.intensity = this.lightOn ? 7.5 : 0;
    this.handLight.intensity = this.lightOn ? 0.9 : 0;
    return this.lightOn;
  }

  look(dx, dy, sens){
    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));
  }

  forward(){
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }
  right(){
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  collides(x, z, colliders){
    const r = PLAYER_R;
    for (const c of colliders){
      if (c.off) continue;
      // كولايدر بيخص دور تاني؟ اتجاهله (الأدوار فوق بعض)
      if (c.y2 !== undefined && (c.y2 < this.pos.y + 0.12 || c.y1 > this.pos.y + 1.75)) continue;
      if (c.doorRef && !c.doorRef.blocked) continue;
      if (x + r > c.x1 && x - r < c.x2 && z + r > c.z1 && z - r < c.z2) return true;
    }
    return false;
  }

  update(dt, input, colliders, world){
    if (this.sitting){
      // قاعد: مفيش حركة و لا نطة، بس بص حوالين
      this.vel.set(0, 0, 0);
      this.speed = 0;
      this.bobAmt = 0;
      this.stamina = Math.min(1, this.stamina + dt * 0.16);
      this.noise = 0.08;
      this.updateCamera(dt);
      return;
    }
    const run = input.run && this.stamina > 0.02 && (Math.abs(input.fwd) > 0.1 || Math.abs(input.strafe) > 0.1);
    const targetSpeed = this.hidden ? 0 : (run ? 4.6 : 2.9) * (this.speedMul || 1);
    if (run) this.stamina = Math.max(0, this.stamina - dt * 0.22);
    else this.stamina = Math.min(1, this.stamina + dt * 0.16);

    const f = this.forward(), r = this.right();
    const wish = new THREE.Vector3()
      .addScaledVector(f, input.fwd)
      .addScaledVector(r, input.strafe);
    if (wish.lengthSq() > 0) wish.normalize();
    const desired = wish.multiplyScalar(targetSpeed);
    const accel = desired.lengthSq() > this.vel.lengthSq() ? 9 : 6.5;
    this.vel.lerp(desired, Math.min(1, dt * accel));
    this.speed = this.vel.length();

    // تصادم محور بمحور
    const nx = this.pos.x + this.vel.x * dt;
    if (!this.collides(nx, this.pos.z, colliders)) this.pos.x = nx; else this.vel.x *= 0.2;
    const nz = this.pos.z + this.vel.z * dt;
    if (!this.collides(this.pos.x, nz, colliders)) this.pos.z = nz; else this.vel.z *= 0.2;

    // منسوب الأرض تحت اللاعب: أدوار و سلالم و مصعد
    if (world && world.groundAt){
      const gy = world.groundAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.grounded){
        if (gy > this.pos.y - 0.02) this.pos.y = gy;          // طلوع درجة سلم أو رصيف
        else { this.grounded = false; this.vy = 0; }          // نزل من على حافة
      }
      if (!this.grounded && this.jumpY <= 0.001){
        this.vy -= 22 * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= gy){
          const impact = -this.vy;
          this.pos.y = gy; this.vy = 0; this.grounded = true;
          if (impact > 3.0){ this.landDip = Math.min(0.11, impact * 0.018); }
        }
      }
    }

    // نطة: طلوع ~٠.٣٥ ثانية، قمة ~٠.٩٢ م، و هبوط بجاذبية أعلى ١.٥ مرة
    const G_UP = 15, G_DOWN = 27, V_TAP = 4.9, V_MAX = 5.4;
    if (this.grounded && input.jump && !this.hidden){
      this.vy = V_TAP;
      this.grounded = false;
      this.jumpHold = 0.12;
      this.maxJumpY = 0;
      this.audio.playFirst(['jump', 'step_tile'], { vol: 0.45, rate: 1.15 });
      if (run) this.vel.multiplyScalar(1.14);
    }
    if (!this.grounded){
      if (input.jump && this.vy > 0 && this.jumpHold > 0){
        this.vy = Math.min(this.vy + 6.0 * dt, V_MAX);
        this.jumpHold -= dt;
      } else if (!input.jump && this.vy > 3.4){
        this.vy = 3.4; this.jumpHold = 0;
      }
      this.vy = Math.min(this.vy, V_MAX);
      this.vy -= (this.vy > 0 ? G_UP : G_DOWN) * dt;
      this.jumpY += this.vy * dt;
      if (this.jumpY > (this.maxJumpY || 0)) this.maxJumpY = this.jumpY;
      if (this.jumpY <= 0){
        const impact = -this.vy;
        this.jumpY = 0; this.vy = 0; this.grounded = true;
        if (impact > 3.2){
          this.landDip = Math.min(0.11, impact * 0.020);
          const names = this.surface === 'tile' ? ['land_tile', 'steps_tile', 'step_tile'] : ['land_concrete', 'steps_concrete', 'step_tile'];
          this.audio.playFirst(names, { vol: Math.min(0.7, impact * 0.09), rate: 0.95 });
        }
      }
    }
    this.landDip *= Math.max(0, 1 - dt * 6);

    // خطوات متزامنة مع الهزة (مربوطة بالحركة الفعلية)
    if (this.speed > 0.6) this.stepAcc += this.speed * dt; else this.stepAcc = 0;
    const stepLen = run ? 1.45 : 1.85;
    if (this.stepAcc > stepLen){
      this.stepAcc = 0;
      this.stepSide ^= 1;
      if (FOOTSTEP_SOUND && !this.hidden && this.speed > 0.6){
        const tile = this.surface === 'tile';
        const names = tile ? ['steps_tile', 'step_tile'] : ['steps_concrete', 'step_run', 'step_tile'];
        this.audio.playFirst(names, {
          vol: run ? 0.62 : 0.4, rate: (this.stepSide ? 1.0 : 0.94) + Math.random() * 0.06,
        });
      }
    }
    this.bob += this.speed * dt * (run ? 6.4 : 4.6);
    this.bobAmt += ((this.speed > 0.4 ? (run ? 1 : 0.62) : 0) - this.bobAmt) * Math.min(1, dt * 8);
    // النفس و الضجة
    if (run) this.pant = Math.max(this.pant, 0.9);
    this.pant = Math.max(0, this.pant - dt * 0.24);
    if (this.hidden) this.noise = 0.05;
    else if (run) this.noise = 1.0;
    else if (this.speed > 0.4) this.noise = 0.45;
    else this.noise = this.pant > 0.3 ? 0.55 : 0.12;
    this.updateCamera(dt);
  }

  updateCamera(dt = 0){
    dt = Math.min(dt, 0.05);
    const amp = this.bobAmt * (this.hidden ? 0 : 1);
    // مشي: بوب مربوط بالسرعة
    const bobY = Math.sin(this.bob) * 0.042 * amp;
    const bobX = Math.cos(this.bob * 0.5) * 0.024 * amp;
    // و انت واقف: تنفّس خفيف جداً
    this.swayT = (this.swayT || 0) + dt;
    const idle = (1 - amp) * (this.hidden ? 0 : 1);
    const swayY = Math.sin(this.swayT * 1.15) * 0.010 * idle;
    const swayX = Math.sin(this.swayT * 0.63) * 0.005 * idle;
    // ميل جانبي مع الحركة الجانبية (بحد أقصى ~1.5 درجة)
    const side = this.vel.x * Math.cos(this.yaw) + this.vel.z * (-Math.sin(this.yaw));
    const leanTarget = Math.max(-0.026, Math.min(0.026, -side * 0.007));
    this.lean = (this.lean || 0) + (leanTarget - (this.lean || 0)) * Math.min(1, dt * 6);
    const roll = Math.cos(this.bob * 0.5) * 0.009 * amp + this.lean;
    let shx = 0, shy = 0;
    if (this.shake > 0){
      shx = (Math.random() - 0.5) * this.shake * 0.06;
      shy = (Math.random() - 0.5) * this.shake * 0.06;
    }
    // الكاميرا بتلحق الجسم بنعومة بدل ما تبقى مربوطة بمسامير
    const targetY = this.pos.y + this.eye + bobY + swayY + this.jumpY - this.landDip + shy;
    const targetX = this.pos.x + bobX + swayX + shx;
    if (this.camY == null){ this.camY = targetY; this.camX = targetX; this.camZ = this.pos.z; }
    const k = Math.min(1, dt * 16);
    const cap = 0.05; // نعومة أفقية بس — المحور الرأسي في الهوا فوري
    const air = !this.grounded || this.jumpY > 0.001;
    const kY = air ? 1 : k;
    const ny = this.camY + (targetY - this.camY) * kY;
    this.camY = air ? targetY : Math.max(this.camY - cap, Math.min(this.camY + cap, ny));
    this.camX += (targetX - this.camX) * k;
    this.camZ += (this.pos.z - this.camZ) * k;
    this.camera.position.set(this.camX, this.camY, this.camZ);
    this.camera.rotation.set(this.pitch, this.yaw, roll, 'YXZ');
    // FOV: 70 و انت واقف → 74 و انت بتجري
    const spd = Math.min(1, this.speed / 4.6);
    const fovTarget = 70 + 4 * spd * (this.bobAmt > 0.8 ? 1 : 0);
    if (this.fovCur == null) this.fovCur = 70;
    this.fovCur += (fovTarget - this.fovCur) * Math.min(1, dt * 6.5);
    if (Math.abs(this.camera.fov - this.fovCur) > 0.02){
      this.camera.fov = this.fovCur;
      this.camera.updateProjectionMatrix();
    }
  }
}

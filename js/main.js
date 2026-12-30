// main.js — اللعبة: الحالة، الحلقة، التفاعل، الواجهة
import * as THREE from './vendor/three.module.js';
import { AudioSys, SFX } from './audio.js';
import { Kit } from './props.js';
import { buildWorld, WALL_H } from './world.js';
import { buildShowroom, ROOMS } from './showroom.js';
import { buildBuilding, BUILDING_DEF } from './building.js';
import { Player } from './player.js';
import { Monster } from './monsters.js';
import { LEVELS, LEVEL_BY_ID } from './levels.js';
import { PAPER, TAPES, LEVELS_STORY, MONSTER_CARDS, ENDING, VERSION, HINTS } from './story.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Game {
  constructor(){
    this.canvas = $('gl');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x04060a, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.06, 90);
    this.camera.layers.enable(0);
    this.scene.add(this.camera);

    this.audio = new AudioSys();
    this.kit = null;
    this.world = null;
    this.cachedBuilding = null;    // المبنى بيفضل مبني في المشهد (رجوع فوري من الأوض)
    this.cachedRoom = null;        // آخر أوضة معتمدة اتفتحت من المبنى
    this.inBuildingRoom = false;   // إحنا جوّه أوضة معتمدة داخلة من أبواب المبنى
    this.player = null;
    this.monsters = [];
    this.mirrors = [];
    this.clock = new THREE.Clock();
    this.state = 'loading';
    this.levelId = 1;
    this.keys = [];
    this.readNotes = [];
    this.readTapes = [];
    this.flags = {};
    this.storyStep = 0;
    this.storyTimer = 0;
    this.seenCards = {};
    this.input = { fwd: 0, strafe: 0, run: false, lookDX: 0, lookDY: 0 };
    this.keyDown = {};
    this.quality = 'mid';
    this.sens = 1;
    this.shakeOn = true;
    this.prompt = null;
    this.subTimer = 0;
    this.tapeTimer = null;
    this.fadeBusy = false;
    this.touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    this.pointerLocked = false;
    this.mouseDX = 0; this.mouseDY = 0;
    this.touchLook = { active: false, id: null, x: 0, y: 0 };
    this.stick = { active: false, id: null, x: 0, y: 0, dx: 0, dy: 0 };
    this.lastTime = performance.now();
    this.triggersDone = {};
    this.ambId = null;
  }

  /* ---------------- الإعداد ---------------- */
  async boot(){
    const saved = this.loadPrefs();
    this.buildEnvironment();
    this.applyQuality(saved.quality || this.detectQuality(), false);
    this.sens = (saved.sens || 100) / 100;
    this.shakeOn = saved.shake !== false;
    this.audio.setVolume((saved.vol == null ? 80 : saved.vol) / 100);
    this.seenCards = saved.seen || {};
    this.syncSettingsUI(saved);

    const setBar = (p) => {
      const pc = Math.round(p * 100);
      $('load-bar').style.width = pc + '%';
      const n = $('load-note'); if (n) n.textContent = 'بنجهّز المستشفى… ' + pc + '٪';
    };
    // تقدّم تحميل الموديلات جوه المرحلة: بيتنادى من world.js
    window.__loadProgress = (done, total, pct, cur) => {
      const pc = Math.round(pct * 100);
      const lc = $('levelcard');
      if (lc && !lc.classList.contains('hidden')){
        this._lcMsg = this._plainCard ? '' : ('بيحمّل الموديلات… ' + pc + '٪' + '\n' + 'ملف ' + done + ' من ' + total + (cur ? ' · ' + cur : ''));
        const t = $('lc-prog');
        if (t && !this._lcTimer) t.textContent = this._lcMsg;
        const b = $('lc-bar'); if (b) b.style.width = pc + '%';
      }
      const ld = $('loading');
      if (ld && !ld.classList.contains('hidden')){
        const n = $('load-note');
        if (n) n.textContent = 'بنجهّز المستشفى… ' + pc + '٪';
        $('load-bar').style.width = pc + '%';
      }
    };
    await this.audio.load(SFX, 'assets/sfx/', p => setBar(p * 0.35));
    await this.audio.loadOptional(['mona_1','mona_2','mona_3','shrif_1','shrif_2','shrif_3','omsayed_1','omsayed_2'], 'assets/audio/');
    this.kit = new Kit();
    await this.kit.load(p => setBar(0.45 + p * 0.5));
    this.buildCredits();
    this.showVersion();
    setBar(1);
    this.bindUI();
    this.bindInput();
    this.resize();
    window.addEventListener('resize', () => this.resize());

    setTimeout(() => {
      $('loading').classList.add('hidden');
      $('menu').classList.remove('hidden');
      this.state = 'menu';
      this.loop();
    }, 250);
  }

  resize(){
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    const cap = this.quality === 'low' ? 1 : this.quality === 'mid' ? 1.5 : 2;
    const scale = this.quality === 'low' ? 0.8 : this.quality === 'mid' ? 0.92 : 1;
    this.renderer.setPixelRatio(Math.min(dpr, cap) * scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  applyQuality(q, doResize = true){
    this.quality = q;
    this.renderer.shadowMap.enabled = q !== 'low';
    if (this.world && this.world.shadowLight) this.world.shadowLight.castShadow = q !== 'low';
    if (doResize) this.resize();
  }

  detectQuality(){
    const cores = navigator.hardwareConcurrency || 4;
    const dpr = window.devicePixelRatio || 1;
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (mobile || cores <= 4 || dpr > 2.2) return 'mid';
    return cores >= 8 ? 'high' : 'mid';
  }

  buildEnvironment(){
    // خريطة بيئة بسيطة (تدرّج رمادي) — بتخلي خامات Standard ناعمة من غير ما تلمع
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, '#5a6470');
    grd.addColorStop(0.5, '#2b3239');
    grd.addColorStop(1, '#0d1116');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.scene.environment = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    pmrem.dispose();
  }

  loadPrefs(){
    try { return JSON.parse(localStorage.getItem('dar-el-hana-prefs') || '{}'); } catch(e){ return {}; }
  }
  savePrefs(){
    try {
      localStorage.setItem('dar-el-hana-prefs', JSON.stringify({
        quality: this.quality, sens: Math.round(this.sens * 100),
        vol: Math.round(this.audio.volume * 100), shake: this.shakeOn, seen: this.seenCards,
      }));
    } catch(e){}
  }
  saveProgress(){
    try { localStorage.setItem('dar-el-hana-progress', JSON.stringify({ level: this.levelId })); } catch(e){}
  }
  getProgress(){
    try { return JSON.parse(localStorage.getItem('dar-el-hana-progress') || 'null'); } catch(e){ return null; }
  }

  syncSettingsUI(p){
    $('s-quality').value = this.quality;
    $('s-sens').value = Math.round(this.sens * 100);
    $('s-vol').value = Math.round(this.audio.volume * 100);
    $('s-shake').checked = this.shakeOn;
  }

  showVersion(){
    const el = $('hud-ver');
    if (el) el.textContent = VERSION;
  }

  buildCredits(){
    const texList = [
      ['paintedplaster017', 'Painted Plaster 017 — ambientCG (CC0)'],
      ['tiles074', 'Tiles 074 — ambientCG (CC0)'],
      ['concrete034', 'Concrete 034 — ambientCG (CC0)'],
      ['metal032', 'Metal 032 — ambientCG (CC0)'],
    ];
    const ul = $('cr-tex');
    texList.forEach(([k, label]) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${label}</span>`;
      ul.appendChild(li);
    });
    fetch('assets/sfx/credits.json').then(r => r.json()).then(cr => {
      const ul2 = $('cr-sfx');
      Object.entries(cr).forEach(([k, v]) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${v.title}</span> — ${v.author} (Freesound, CC0)`;
        ul2.appendChild(li);
      });
    }).catch(() => {});
    fetch('assets/models/credits.json').then(r => r.json()).then(cr => {
      const ul3 = $('cr-models');
      if (!ul3) return;
      Object.entries(cr).forEach(([k, v]) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = v.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = v.title;
        li.appendChild(a);
        li.appendChild(document.createTextNode(' — ' + v.author + ' (' + v.license + ')'));
        ul3.appendChild(li);
      });
    }).catch(() => {});
  }

  /* ---------------- الواجهة ---------------- */
  bindUI(){
    const show = (id) => $(id).classList.remove('hidden');
    const hide = (id) => $(id).classList.add('hidden');

    const startGame = () => {
      this.audio.resume();
      // التنقل بين الأوض دلوقتي باللينك: ?room=chars / ruined / chars2 (الافتراضي أثاث)
      const r = (new URLSearchParams(location.search).get('room') || '').trim();
      const id = (r && ROOMS[r]) ? ROOMS[r].id : 'showroom';
      this.startLevel(id, true);
    };
    this.bindMenu(startGame);
    if ($('m-continue')) $('m-continue').onclick = () => {
      const p = this.getProgress();
      this.audio.resume();
      this.startLevel(p && p.level ? p.level : 1, true);
    };
    if ($('m-settings')) $('m-settings').onclick = () => { hide('menu'); show('settings'); };
    if ($('m-help')) $('m-help').onclick = () => { hide('menu'); show('help'); };
    if ($('m-credits')) $('m-credits').onclick = () => { hide('menu'); show('credits'); };
    $('h-close').onclick = () => { hide('help'); show('menu'); };
    $('c-close').onclick = () => { hide('credits'); show('menu'); };
    $('s-close').onclick = () => {
      hide('settings');
      if (this.state === 'paused') show('pause'); else show('menu');
    };
    $('s-quality').onchange = (e) => { this.applyQuality(e.target.value); this.savePrefs(); };
    $('s-sens').oninput = (e) => { this.sens = (+e.target.value) / 100; this.savePrefs(); };
    $('s-vol').oninput = (e) => { this.audio.setVolume((+e.target.value) / 100); this.savePrefs(); };
    $('s-shake').onchange = (e) => { this.shakeOn = e.target.checked; this.savePrefs(); };

    $('p-resume').onclick = () => this.resume();
    $('p-settings').onclick = () => { hide('pause'); show('settings'); };
    $('p-restart').onclick = () => { hide('pause'); this.startLevel(this.levelId, true); };
    $('p-menu').onclick = () => { hide('pause'); this.toMenu(); };
    $('d-retry').onclick = () => { hide('dead'); this.startLevel(this.levelId, true); };
    $('d-menu').onclick = () => { hide('dead'); this.toMenu(); };
    $('e-again').onclick = () => { hide('ending'); this.startLevel(1, true); };
    $('e-menu').onclick = () => { hide('ending'); this.toMenu(); };
    $('btn-pause').onclick = () => this.pause();
    $('btn-journal').onclick = () => this.openJournal();
    $('j-close').onclick = () => { $('journal').classList.add('hidden'); if (this.state === 'journal') this.resume(); };
    const pc = $('paper-close');
    if (pc) pc.onclick = (e) => { e.stopPropagation(); this.closePaper(); };
    $('paper').addEventListener('pointerdown', (e) => {
      if (this.state === 'paper' && e.target.id === 'paper') this.closePaper();
    });

    // لمس
    if (this.touch){
      $('touch').classList.remove('hidden');
      const zone = $('stick-zone'), stick = $('stick');
      const knob = stick.querySelector('i');
      const rect = () => zone.getBoundingClientRect();
      const start = (e) => {
        const t = e.changedTouches[0];
        this.stick.active = true; this.stick.id = t.identifier;
        const r = rect();
        this.stick.cx = r.left + 26 + 56; this.stick.cy = r.bottom - 34 - 56;
        this.moveStick(t.clientX, t.clientY, knob);
      };
      const move = (e) => {
        for (const t of e.changedTouches){
          if (t.identifier === this.stick.id) this.moveStick(t.clientX, t.clientY, knob);
        }
      };
      const end = (e) => {
        for (const t of e.changedTouches){
          if (t.identifier === this.stick.id){
            this.stick.active = false; this.stick.id = null; this.stick.dx = 0; this.stick.dy = 0;
            knob.style.transform = 'translate(0,0)';
          }
        }
      };
      this.moveStick = (x, y, k) => {
        const dx = clamp((x - this.stick.cx) / 56, -1, 1);
        const dy = clamp((y - this.stick.cy) / 56, -1, 1);
        this.stick.dx = dx; this.stick.dy = dy;
        k.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
      };
      zone.addEventListener('touchstart', start, { passive: true });
      zone.addEventListener('touchmove', move, { passive: true });
      zone.addEventListener('touchend', end, { passive: true });
      zone.addEventListener('touchcancel', end, { passive: true });

      const lookZone = $('hud');
      const lstart = (e) => {
        for (const t of e.changedTouches){
          if (t.clientX > window.innerWidth * 0.42){
            this.touchLook.active = true; this.touchLook.id = t.identifier;
            this.touchLook.x = t.clientX; this.touchLook.y = t.clientY;
          }
        }
      };
      const lmove = (e) => {
        for (const t of e.changedTouches){
          if (t.identifier === this.touchLook.id){
            this.mouseDX += (t.clientX - this.touchLook.x) * 1.6;
            this.mouseDY += (t.clientY - this.touchLook.y) * 1.6;
            this.touchLook.x = t.clientX; this.touchLook.y = t.clientY;
          }
        }
      };
      const lend = (e) => {
        for (const t of e.changedTouches) if (t.identifier === this.touchLook.id) this.touchLook.active = false;
      };
      document.addEventListener('touchstart', lstart, { passive: true });
      document.addEventListener('touchmove', lmove, { passive: true });
      document.addEventListener('touchend', lend, { passive: true });

      $('t-use').ontouchstart = (e) => { e.preventDefault(); this.interact(); };
      const jb = $('t-jump');
      jb.ontouchstart = (e) => { e.preventDefault(); this.input.jump = true; };
      jb.ontouchend = (e) => { e.preventDefault(); this.input.jump = false; };
      $('t-light').ontouchstart = (e) => { e.preventDefault(); this.toggleLight(); };
      const runBtn = $('t-run');
      runBtn.ontouchstart = (e) => { e.preventDefault(); this.input.run = true; };
      runBtn.ontouchend = (e) => { e.preventDefault(); this.input.run = false; };
    } else {
      $('touch').classList.add('hidden');
    }
  }

  bindMenu(startGame){
    const items = [...document.querySelectorAll('#menu-nav .mi')];
    this.menuItems = items;
    this.menuIdx = 0;
    const apply = (i) => {
      this.menuIdx = (i + items.length) % items.length;
      items.forEach((el, k) => el.classList.toggle('sel', k === this.menuIdx));
    };
    this.menuApply = apply;
    items.forEach((el, i) => {
      el.addEventListener('click', () => { apply(i); this.menuAct(el.dataset.act, startGame, el); });
      el.addEventListener('mouseenter', () => apply(i));
    });
    this.menuAct = (act, sg, el) => {
      if (act === 'play'){
        this.audio.resume();
        this.buildingReturn = null;
        this.inBuildingRoom = false;
        this.startLevel(1, true);
      }
      else if (act === 'start') sg();
      else if (act === 'room'){
        const key = (el && el.dataset.room) || 'furniture';
        this.audio.resume();
        this.startLevel((ROOMS[key] || ROOMS.furniture).id, true);
      }
      else if (act === 'building'){ this.audio.resume(); this.buildingReturn = null; this.startLevel('building', true); }
      else if (act === 'settings'){ $('menu').classList.add('hidden'); $('settings').classList.remove('hidden'); }
      else if (act === 'help'){ $('menu').classList.add('hidden'); $('help').classList.remove('hidden'); }
    };
    apply(0);
  }

  bindInput(){
    document.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (this.state === 'menu' && this.menuItems && this.menuItems.length){
        if (e.code === 'ArrowDown' || e.code === 'ArrowLeft'){ this.menuApply(this.menuIdx + 1); e.preventDefault(); return; }
        if (e.code === 'ArrowUp' || e.code === 'ArrowRight'){ this.menuApply(this.menuIdx - 1); e.preventDefault(); return; }
        if (e.code === 'Enter' || e.code === 'NumpadEnter'){
          const el = this.menuItems[this.menuIdx];
          if (el){ el.click(); e.preventDefault(); }
          return;
        }
      }
      this.keyDown[e.code] = true;
      if (this.state === 'playing' || this.state === 'paused'){
        if (e.code === 'KeyE') { this.interact(); }
        if (e.code === 'KeyB' && this.buildingReturn && (this.levelId !== 'building' || this.inBuildingRoom)) { this.backToBuilding(); }
        if (e.code === 'KeyF') { this.toggleLight(); }
        if (e.code === 'KeyJ') { this.state === 'playing' ? this.openJournal() : null; }
        if (e.code === 'Escape') { this.state === 'playing' ? this.pause() : this.resume(); }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.input.run = true;
      } else if (this.state === 'paper' && e.code === 'KeyE'){
        this.closePaper();
      }
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    });
    document.addEventListener('keyup', (e) => {
      this.keyDown[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.input.run = false;
    });
    this.canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.touch && !this.pointerLocked) this.canvas.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });
    document.addEventListener('mousemove', (e) => {
      if (this.state === 'playing' && (this.pointerLocked || this.touch === false && e.buttons === 1)){
        this.mouseDX += e.movementX || 0;
        this.mouseDY += e.movementY || 0;
      }
    });
  }

  /* ---------------- مراحل ---------------- */
  async startLevel(id, reset = true){
    this.levelId = id;
    this.state = 'loading';
    ['menu','dead','ending','pause','paper','journal','settings','help','credits'].forEach(k => $(k).classList.add('hidden'));
    this.keys = []; this.flags = {}; this.triggersDone = {};
    if (reset){ this.readNotes = []; this.readTapes = []; }
    const isBuilding = (id === 'building');
    const def = isBuilding ? BUILDING_DEF : LEVEL_BY_ID(id);
    // نظّف العالم القديم — بس المبنى و أوضته بيفضلوا مبنيين في المشهد
    const isB0 = (id === 'building');
    const isS0 = String(id).startsWith('showroom');
    const rk0 = (id === 'showroom') ? 'furniture' : String(id).replace('showroom-', '');
    const keepB = !!this.cachedBuilding && (isB0 || this.inBuildingRoom);
    const keepR = !!this.cachedRoom && isS0 && this.cachedRoom.key === rk0;
    const keepers = [];
    if (keepB) keepers.push(this.cachedBuilding);
    else if (this.cachedBuilding){ this.disposeWorld(this.cachedBuilding); this.cachedBuilding = null; }
    if (keepR) keepers.push(this.cachedRoom.world);
    else if (this.cachedRoom){ this.disposeWorld(this.cachedRoom.world); this.cachedRoom = null; }
    if (this.world && !keepers.includes(this.world)) this.disposeWorld(this.world);
    if (this.world && this.world.container) this.world.container.visible = false;
    this.world = null;
    this.monsters.forEach(m => m.dispose()); this.monsters = [];
    this.mirrors.forEach(m => this.scene.remove(m.plane)); this.mirrors = [];
    this.scene.fog = new THREE.FogExp2(def.fog.color, def.fog.density);
    this.audio.stopAllLoops();

    // كارت المرحلة
    const st = isBuilding
      ? { num: '—', title: 'دار الهنا — المبنى', sub: 'تجميع المبنى: ٦ أدوار + السطح، سلالم و مصاعد' }
      : (LEVELS_STORY[id] || LEVELS_STORY.showroom);
    // لو بنتنقل بين المبنى و أوضته و العالم مبني خلاص: مفيش كارت تحميل، انتقال فوري
    const quick = !!this.buildingReturn && (isB0 ? !!this.cachedBuilding : (isS0 && !!this.cachedRoom && this.cachedRoom.key === rk0));
    this._quick = quick;
    const plainCard = (id === 'building' || String(id).startsWith('showroom'));
    this._plainCard = plainCard;
    $('lc-num').textContent = plainCard ? '' : st.num;
    $('lc-name').textContent = plainCard ? '' : st.title;
    $('lc-sub').textContent = plainCard ? '' : st.sub;
    if (!quick) $('levelcard').classList.remove('hidden');
    // الستارة السودا كانت بتغطي كارت التحميل و تطلع شاشة سودا فاضية
    $('fade').style.opacity = 0;
    const lcp = $('lc-prog'); if (lcp) lcp.textContent = plainCard ? '' : 'بيحمّل الموديلات… ٠٪';
    const lcb = $('lc-bar'); if (lcb) lcb.style.width = '0%';
    // عدّاد ثواني: بيثبت للاعب إن التحميل شغّال مش واقف
    this._lcMsg = plainCard ? '' : 'بيحمّل الموديلات… ٠٪';
    this._lcT0 = performance.now();
    clearInterval(this._lcTimer);
    this._lcTimer = setInterval(() => {
      const t2 = $('lc-prog');
      if (!t2 || $('levelcard').classList.contains('hidden')) return;
      const secs = Math.round((performance.now() - this._lcT0) / 1000);
      t2.textContent = this._plainCard ? '' : ((this._lcMsg || 'بيحمّل الموديلات…') + '\n' + secs + ' ثانية');
    }, 500);

    await new Promise(r => setTimeout(r, 60));
    const isShowroom = String(id).startsWith('showroom');
    const roomKey = (id === 'showroom') ? 'furniture' : String(id).replace('showroom-', '');
    // المبنى و أوضته بيتبنوا مرة واحدة و يفضلوا في المشهد، بنخفي و نظهر بس
    let world = null;
    if (isBuilding && this.cachedBuilding) world = this.cachedBuilding;
    else if (isShowroom && this.cachedRoom && this.cachedRoom.key === roomKey) world = this.cachedRoom.world;
    if (!world){
      const tmp = new THREE.Scene();
      world = isBuilding
        ? await buildBuilding({ scene: tmp, quality: this.quality, renderer: this.renderer })
        : (isShowroom
          ? await buildShowroom({ scene: tmp, quality: this.quality, room: roomKey, renderer: this.renderer })
          : await buildWorld({ scene: tmp, kit: this.kit, def, quality: this.quality, audio: this.audio }));
      // كل اللي اتحط في المشهد المؤقت (مجموعة + إضاءات) بيتلم في كونتينر واحد
      const container = new THREE.Group();
      while (tmp.children.length) container.add(tmp.children[0]);
      this.scene.add(container);
      world.container = container;
      world.bg = tmp.background || world.bg || null;
      if (isBuilding) this.cachedBuilding = world;
      else if (isShowroom) this.cachedRoom = { key: roomKey, world };
    }
    world.container.visible = true;
    this.scene.background = world.bg || null;
    this.world = world;

    if (!this.player){
      this.player = new Player(this.camera, this.audio);
    }
    let spawnDef = (isBuilding && this.buildingSpawn)
      ? this.buildingSpawn
      : ((isShowroom && this.world && this.world.def && this.world.def.spawn) ? this.world.def.spawn : def.spawn);
    this.buildingSpawn = null;
    // داخل من باب المبنى: نقف جوّه الأوضة و نبص عليها، مش في وش الباب المقفول
    if (isShowroom && this.inBuildingRoom && this.world && this.world.colliders){
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
      for (const c of this.world.colliders){
        if (c.x1 != null){ mnx = Math.min(mnx, c.x1); mxx = Math.max(mxx, c.x2); mnz = Math.min(mnz, c.z1); mxz = Math.max(mxz, c.z2); }
        else if (c.x != null){ mnx = Math.min(mnx, c.x - c.r); mxx = Math.max(mxx, c.x + c.r); mnz = Math.min(mnz, c.z - c.r); mxz = Math.max(mxz, c.z + c.r); }
      }
      if (mxx - mnx > 1.5 && mxz - mnz > 1.5){
        // نقف مكان الأوضة المعتمد نفسه، بس نبص على الأوضة مش على الباب
        const cx0 = (mnx + mxx) / 2, cz0 = (mnz + mxz) / 2;
        const px0 = spawnDef.x != null ? spawnDef.x : cx0;
        const pz0 = spawnDef.z != null ? spawnDef.z : cz0;
        const dx = cx0 - px0, dz = cz0 - pz0;
        const yaw0 = (Math.hypot(dx, dz) > 0.8) ? Math.atan2(-dx, -dz) : (spawnDef.yaw || 0);
        spawnDef = { x: px0, y: 0, z: pz0, yaw: yaw0 };
      }
    }
    this.player.reset(spawnDef);
    this.player.speedMul = (isShowroom && !this.inBuildingRoom) ? 2.6 : 1;
    // المبنى مضاء: الكشاف بيولّع حيطة بيضا و يبوّظ المنظر
    if (isBuilding && this.player.lightOn) this.player.toggleLight();
    this.player.surface = (def.variant === 'clean' || def.variant === 'ward7') ? 'tile' : 'concrete';
    this.camera.layers.enable(0);

    // مرايات
    for (const mdef of (def.mirrors || [])) this.addMirror(mdef);

    // وحوش
    for (const m of (def.monsters || [])){
      const mon = new Monster(m.type, m.x, m.z, this.world, this.audio);
      mon.setActive(!!m.active);
      this.monsters.push(mon);
    }

    // أمبيانس: مقفول لحد ما نختار واحد مناسب (amb_ward فيه خطوات و كلام ناس)
    const AMBIENCE = false;
    if (AMBIENCE){
      const amb = (def.variant === 'garage') ? 'amb_garage' : 'amb_ward';
      this.audio.loop(amb, { vol: 0.55, id: 'amb' });
    }

    { clearInterval(this._lcTimer); this._lcTimer = null;
      const lcp2 = $('lc-prog'); if (lcp2) lcp2.textContent = this._plainCard ? '' : 'جاهز';
      const lcb2 = $('lc-bar'); if (lcb2) lcb2.style.width = '100%'; }
    this.setObjective(this.objectiveText());
    this.updateKeysUI();
    $('hud').classList.remove('hidden');
    $('fade').style.opacity = 1;
    setTimeout(() => { $('levelcard').classList.add('hidden'); $('fade').style.opacity = 0; }, quick ? 160 : 1400);
    this.state = 'playing';
    this.clock.getDelta();
    this.saveProgress();
    if (!this.touch) this.canvas.requestPointerLock && this.canvas.requestPointerLock();

    // أحداث سكربت أول المرحلة
    if (id === 1) setTimeout(() => this.say('النداء الداخلي', 'الدكتور محمود… الشيفت بدأ. العنبر ٧ مقفول الليلة.', 4200), 2600);
    if (id === 2) setTimeout(() => { this.say('منى', 'محمود… أنت جوه؟ خلاص… أنا مستنياك.', 3800); this.audio.playVoice('mona_2', { vol: 0.9, echo: 0.5, lowpass: 1600 }); }, 2200);
    if (id === 3) setTimeout(() => this.say('—', 'الممر مش هو الممر. الأبواب مقفولة من جوه.', 3400), 1800);
    if (id === 4) setTimeout(() => this.say('—', 'الجراج كله بيهز. متوقفش.', 3000), 1800);
  }

  /* من المبنى لأوضة معتمدة و رجوع لنفس المكان */
  enterRoomFromBuilding(key){
    this.buildingReturn = { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z, yaw: this.player.yaw };
    this.inBuildingRoom = true;
    this.startLevel((ROOMS[key] || ROOMS.furniture).id, true);
    setTimeout(() => { this.say('دار الهنا', 'اضغط B ترجع للمبنى في نفس المكان', 4200); }, 2600);
  }

  backToBuilding(){
    if (!this.buildingReturn) return;
    this.buildingSpawn = { ...this.buildingReturn };
    this.inBuildingRoom = false;
    this.startLevel('building', true);
  }

  /* من باب عنبر ٧ في المبنى لأول مرحلة القصة، و الرجوع بالمفتاح B لنفس المكان */
  enterStoryFromBuilding(level){
    const lv = Number(level) || 1;
    this.buildingReturn = { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z, yaw: this.player.yaw };
    this.inBuildingRoom = true;
    this.startLevel(lv, true);
    setTimeout(() => { this.say('دار الهنا', 'القصة بدأت. اضغط B ترجع للمبنى في نفس المكان', 4600); }, 2400);
  }

  disposeWorld(w){
    if (!w) return;
    try { if (w.dispose) w.dispose(); } catch (e){}
    if (w.container) this.scene.remove(w.container);
  }

  toMenu(){
    this.state = 'menu';
    this.inBuildingRoom = false;
    if (this.world){ this.disposeWorld(this.world); this.world = null; }
    if (this.cachedBuilding){ this.disposeWorld(this.cachedBuilding); this.cachedBuilding = null; }
    if (this.cachedRoom){ this.disposeWorld(this.cachedRoom.world); this.cachedRoom = null; }
    $('hud').classList.add('hidden');
    $('menu').classList.remove('hidden');
    this.audio.stopAllLoops();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  objectiveText(){
    if (this.world && this.world.def && this.world.def.cleanScene) return 'تجربة حركة: مشي (W) · جري (Shift) · نطة (Space) · نفس';
    const id = this.levelId;
    if (id === 1){
      if (!this.readNotes.includes('n1')) return LEVELS_STORY[1].objectives.start;
      if (!this.keys.includes('k1')) return LEVELS_STORY[1].objectives.gotNote;
      return LEVELS_STORY[1].objectives.gotKey;
    }
    if (id === 2){
      const files = this.readNotes.filter(n => ['n2','n5','n6','n9','n11'].includes(n)).length;
      if (files < 3) return `اقرا ٣ ملفات (${files} / ٣)`;
      return 'روح لأوضة المراية في آخر العنبر، بعدين اطلع من باب السلم';
    }
    if (id === 3){
      if (!this.keys.includes('k7')) {
        const got = this.keys.length;
        return `لاقي مفتاح السلم. المفاتيح اللي معاك: ${got}`;
      }
      return 'روح لباب السلم في المخزن الغربي و انزل';
    }
    if (id === 4) return LEVELS_STORY[4].objectives.start;
    return '';
  }

  setObjective(t){
    $('obj-text').textContent = t;
  }
  updateKeysUI(){
    const el = $('keys');
    el.innerHTML = '';
    const cnt = document.createElement('div');
    cnt.className = 'k';
    cnt.innerHTML = `<b>⚿</b> مفاتيح: ${this.keys.length}`;
    el.appendChild(cnt);
    const labels = { k1:'العنبر ٧', k2:'أوضة ٢', k3:'العلاج', k4:'المخزن', k5:'الأرشيف', k6:'الاستقبال', k7:'السلم', k8:'أوضة ٢', k9:'المخزن' };
    this.keyLabels = this.keyLabels || {};
    for (const k of this.keys){
      const d = document.createElement('div');
      d.className = 'k';
      d.innerHTML = `<b>⚿</b> ${this.keyLabels[k] || labels[k] || ''}`;
      el.appendChild(d);
    }
  }

  /* ---------------- المرايا ---------------- */
  addMirror(mdef){
    const rt = new THREE.WebGLRenderTarget(256, 192, { depthBuffer: true });
    const mat = new THREE.MeshBasicMaterial({ map: rt.texture });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(mdef.w, mdef.h), mat);
    plane.position.set(mdef.x, mdef.y || 1.5, mdef.z);
    plane.rotation.y = mdef.rot || 0;
    this.scene.add(plane);
    const cam = new THREE.PerspectiveCamera(70, mdef.w / mdef.h, 0.1, 40);
    cam.layers.enable(1);
    this.mirrors.push({ plane, rt, cam, def: mdef, tick: 0 });
  }

  updateMirrors(dt){
    for (const m of this.mirrors){
      const d = Math.hypot(this.player.pos.x - m.def.x, this.player.pos.z - m.def.z);
      m.tick += dt;
      if (d > 12 || m.tick < 0.1) continue;
      m.tick = 0;
      const n = new THREE.Vector3(Math.sin(m.def.rot || 0), 0, Math.cos(m.def.rot || 0));
      const p = new THREE.Vector3(m.def.x, m.def.y || 1.5, m.def.z);
      const cp = this.camera.position.clone();
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const rp = cp.clone().sub(n.clone().multiplyScalar(2 * cp.clone().sub(p).dot(n)));
      const rd = dir.clone().sub(n.clone().multiplyScalar(2 * dir.dot(n)));
      m.cam.position.copy(rp);
      m.cam.up.set(0, 1, 0);
      m.cam.lookAt(rp.clone().add(rd));
      const old = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(m.rt);
      this.renderer.clear();
      this.renderer.render(this.scene, m.cam);
      this.renderer.setRenderTarget(old);
    }
  }

  /* ---------------- التفاعل ---------------- */
  nearestInteractable(){
    if (!this.world || this.player.hidden) return null;
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    let best = null, bestScore = -1;
    for (const it of this.world.interactables){
      if (!it.enabled) continue;
      // عناصر الدور: الباب في الدور التاني مش هو الباب اللي تحت رجلك في الأرضي
      if (it.pos.y != null && Math.abs(it.pos.y - this.player.pos.y) > 1.7) continue;
      const d = Math.hypot(it.pos.x - this.player.pos.x, it.pos.z - this.player.pos.z);
      if (d > (it.radius || 2.2)) continue;
      const to = new THREE.Vector3(it.pos.x - this.player.pos.x, 0, it.pos.z - this.player.pos.z).normalize();
      const dot = to.dot(new THREE.Vector3(camDir.x, 0, camDir.z).normalize());
      if (dot < 0.25) continue;
      const score = dot - d * 0.08;
      if (score > bestScore){ bestScore = score; best = it; }
    }
    return best;
  }

  updatePrompt(){
    const el = $('prompt');
    if (this.player && this.player.sitting){
      this.prompt = null;
      $('prompt-text').textContent = 'قوم';
      $('prompt-key').textContent = this.touch ? 'استخدم' : 'E';
      el.classList.remove('hidden');
      return;
    }
    const it = this.nearestInteractable();
    this.prompt = it;
    if (!it){ el.classList.add('hidden'); return; }
    let label = it.label;
    if (it.kind === 'door'){
      const d = it.door;
      if (d.locked) label = d.label + ' — مقفول';
      else label = (d.opened ? 'اقفل ' : 'افتح ') + d.label;
    } else if (it.kind === 'note') label = 'اقرا ' + (PAPER[it.id] ? PAPER[it.id].title : 'ورقة');
    else if (it.kind === 'tape') label = 'شغّل ' + (TAPES[it.id] ? TAPES[it.id].label : 'تسجيل');
    else if (it.kind === 'key') label = 'خد ' + it.label;
    else if (it.kind === 'hide') label = 'استخبى — ' + it.label;
    else if (it.kind === 'chair') label = 'اقعد';
    else if (it.kind === 'bed') label = 'ارقد';
    $('prompt-text').textContent = label;
    $('prompt-key').textContent = this.touch ? 'استخدم' : 'E';
    el.classList.remove('hidden');
  }

  interact(){
    if (this.state === 'paper'){ this.closePaper(); return; }
    if (this.state !== 'playing') return;
    if (this.player.sitting){ this.standUp(); return; }
    if (this.player.hidden){ this.unhide(); return; }
    const it = this.nearestInteractable();
    if (!it) return;
    if (it.kind === 'chair'){ this.sitDown(it); return; }
    if (it.kind === 'bed'){ this.lieDown(it); return; }
    if (it.kind === 'door') this.useDoor(it.door);
    else if (it.kind === 'note') this.readNote(it);
    else if (it.kind === 'tape') this.playTape(it);
    else if (it.kind === 'key') this.takeKey(it);
    else if (it.kind === 'hide') this.hide(it);
    else if (it.kind === 'custom' && this.world && this.world.onInteract) this.world.onInteract(it, this);
  }

  sitDown(it){
    // نفس الدالة لأي كرسي: بناخد بيانات الكرسي من العنصر نفسه
    const C = (it && it.chair) || this.world.chair;
    if (!C) return;
    this.seatedOn = 'chair';
    this.seatedRef = C;
    this.player.sitting = true;
    this.player.vel.set(0, 0, 0);
    this.player.standingPos = { x: this.player.pos.x, z: this.player.pos.z };
    this.player.pos.set(C.x, 0, C.z + (C.seatZ || 0));
    this.player.yaw = C.rot + Math.PI;
    this.player.pitch = -0.14;
    this.player.eye = C.eye;
    this.player.jumpY = 0; this.player.vy = 0; this.player.grounded = true; this.player.landDip = 0;
    this.player.camY = null;
    this.player.updateCamera(1 / 60);
    this.updatePrompt();
    if (this.touch) $('t-use').textContent = 'قوم';
  }

  lieDown(it){
    const B = (it && it.bed) || this.world.bed;
    if (!B) return;
    this.seatedOn = 'bed';
    this.seatedRef = B;
    this.player.sitting = true;
    this.player.vel.set(0, 0, 0);
    this.player.pos.set(B.x, 0, B.z + 0.15);
    this.player.yaw = B.rot + Math.PI;
    this.player.pitch = -0.06;
    this.player.eye = B.eye;
    this.player.jumpY = 0; this.player.vy = 0; this.player.grounded = true; this.player.landDip = 0;
    this.player.camY = null;
    this.player.updateCamera(1 / 60);
    this.updatePrompt();
    if (this.touch) $('t-use').textContent = 'قوم';
  }

  standUp(){
    const C = this.seatedRef || (this.seatedOn === 'bed' ? this.world.bed : this.world.chair);
    this.player.sitting = false;
    this.player.eye = 1.63;
    // مكان واقف جنب الكرسي، مش جوه
    const tries = C ? [
      { x: C.x, z: C.z + (C.d ? C.d / 2 + 0.45 : 0.75) },
      { x: C.x + (C.w ? C.w / 2 + 0.45 : 0.8), z: C.z },
      { x: C.x - (C.w ? C.w / 2 + 0.45 : 0.8), z: C.z },
      { x: C.x, z: C.z - (C.d ? C.d / 2 + 0.45 : 0.85) },
    ] : [];
    let placed = false;
    for (const t of tries){
      if (!this.player.collides(t.x, t.z, this.world.colliders)){ this.player.pos.set(t.x, 0, t.z); placed = true; break; }
    }
    if (!placed && C) this.player.pos.set(C.x, 0, C.z + 0.9);
    this.player.camY = null;
    this.player.updateCamera(1 / 60);
    this.updatePrompt();
    if (this.touch) $('t-use').textContent = 'استخدم';
  }

  useDoor(d){
    if (d.locked){
      if (d.key && this.keys.includes(d.key)){
        d.locked = false;
        this.say('—', 'المفتاح دخل. الباب اتفتح.', 2200);
      } else {
        this.audio.playAt('door_locked', d.pos, this.player.pos, { vol: 0.8 });
        this.hint(HINTS.doorLocked);
        return;
      }
    }
    d.opened = !d.opened;
    this.audio.playAt(d.opened ? 'door_open' : 'door_close', d.pos, this.player.pos, { vol: 0.85, rate: 0.9 + Math.random() * 0.15 });
    if (d.opened && d.lockBehind && !d.lockPending){
      d.lockPending = true;
      setTimeout(() => {
        if (!this.world || !this.world.doors.includes(d)) return;
        if (Math.hypot(this.player.pos.x - d.x, this.player.pos.z - d.z) > 2.2){
          d.opened = false; d.locked = true; d.lockPending = false;
          this.audio.playAt('door_slam', d.pos, this.player.pos, { vol: 0.9 });
          this.hint(HINTS.doorLockBehind);
        } else d.lockPending = false;
      }, 900);
    }
  }

  readNote(it){
    const p = PAPER[it.id];
    if (!p) return;
    this.audio.play('paper', { vol: 0.6 });
    $('paper-kind').textContent = p.kind;
    $('paper-date').textContent = p.date;
    $('paper-title').textContent = p.title;
    $('paper-body').textContent = p.body;
    $('paper').classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    this.state = 'paper';
    if (!this.readNotes.includes(it.id)) this.readNotes.push(it.id);
    it.enabled = false;
    if (it.item) it.item.taken = true;
    if (it.item && it.item.mesh) it.item.mesh.visible = false;
    this.afterStoryPickup(it.id);
    this.setObjective(this.objectiveText());
  }

  closePaper(){
    $('paper').classList.add('hidden');
    this.state = 'playing';
    if (!this.touch) this.canvas.requestPointerLock && this.canvas.requestPointerLock();
  }

  playTape(it){
    const t = TAPES[it.id];
    if (!t) return;
    this.audio.play('tape', { vol: 0.8 });
    const VOICE = { t2:['omsayed_1', 0.9, 0.0], t3:['shrif_1', 0.95, 0.0], t5:['omsayed_2', 0.85, 0.12] };
    const v = VOICE[it.id];
    if (v) setTimeout(() => this.audio.playVoice(v[0], { vol: v[1], echo: v[2], lowpass: 5000 }), 900);
    this.audio.loop('radio', { vol: 0.18, id: 'tapehiss' });
    $('tape').classList.remove('hidden');
    $('tape-label').textContent = t.label;
    $('tape-text').textContent = '';
    let i = 0;
    const step = () => {
      if (i >= t.lines.length){
        this.audio.stopLoop('tapehiss', 0.3);
        $('tape').classList.add('hidden');
        this.tapeTimer = null;
        return;
      }
      const [who, line] = t.lines[i++];
      $('tape-text').innerHTML = `<b style="color:#d9695e">${who}:</b> ${line}`;
      this.tapeTimer = setTimeout(step, 2600);
    };
    step();
    if (!this.readTapes.includes(it.id)) this.readTapes.push(it.id);
    it.enabled = false;
    if (it.item) it.item.taken = true;
    this.afterStoryPickup(it.id);
  }

  takeKey(it){
    if (this.keys.includes(it.id)) return;
    this.keys.push(it.id);
    this.keyLabels = this.keyLabels || {};
    this.keyLabels[it.id] = it.label || 'مفتاح';
    this.audio.play('key_pickup', { vol: 0.9 });
    this.updateKeysUI();
    it.enabled = false;
    if (it.item){ it.item.taken = true; if (it.item.mesh) it.item.mesh.visible = false; if (it.item.mesh && it.item.mesh.userData.halo) it.item.mesh.userData.halo.intensity = 0; }
    this.hint('خدت ' + it.label);
    this.setObjective(this.objectiveText());
    this.checkExitReady();
  }

  hide(it){
    // لو فيه وحش قريب، الاستخباء مش هينفع
    const near = this.monsters.find(m => m.active && m.pos.distanceTo(this.player.pos) < 2.2 && m.type !== 'fasam');
    if (near){ this.hint('مش دلوقتي. هو قريب.'); return; }
    this.player.hidden = true;
    this.player.eye = it.hide.type === 'desk' ? 0.75 : 1.45;
    this.player.pos.set(it.hide.x, 0, it.hide.z);
    this.player.yaw = it.hide.rot + Math.PI;
    this.player.camY = null;
    this.player.updateCamera(0);
    this.audio.play('locker', { vol: 0.8 });
    this.say('—', 'أنت جوه. اطلع بـ E لما تكون آمن.', 2600);
    if (!this.flags['hintHide']){ this.flags['hintHide'] = true; this.hint(HINTS.locker); }
  }

  unhide(){
    this.player.hidden = false;
    this.player.eye = 1.63;
    this.player.camY = null;
    this.player.updateCamera(0);
    this.audio.play('locker', { vol: 0.7, rate: 1.1 });
  }

  toggleLight(){
    const on = this.player.toggleLight();
    this.audio.play('buzz', { vol: 0.2 });
    this.hint(on ? 'الفلاش لايت شغال' : 'الفلاش لايت مقفول');
  }

  /* ---------------- حكاية / أحداث ---------------- */
  afterStoryPickup(id){
    if (this.levelId === 1 && id === 'n1'){
      this.say('النداء الداخلي', 'الدكتور محمود… في صوت جاي من العنبر ٧. متجاوبش.', 3800);
    }
    if (this.levelId === 2 && !this.flags['wardChange'] && ['n2','n5','n6','n9','n11'].includes(id)){
      this.flags['wardChange'] = true;
      this.worldChange();
    }
    if (this.levelId === 3 && id === 'n7'){
      this.say('—', 'نفس الاستقبال. نفس الورقة. بس الحبر بايت.', 3200);
    }
  }

  worldChange(){
    // العنبر بيتغيّر: إضاءة حمرا، الوحش بيصحى
    this.audio.play('stinger', { vol: 0.9 });
    this.scene.fog.density = 0.06;
    for (const L of this.world.lights){ L.base *= 0.7; L.flicker = 0.9; L.light.color.setHex(0xff9a7a); }
    const m = this.monsters.find(x => x.type === 'waswas');
    if (m){ m.setActive(true); m.pos.set(24, 0, 4.6); }
    this.card('waswas');
    this.say('منى', 'محمود… أنت مش دكتور هنا. أنت عارف كده، صح؟', 4200);
    this.player.shake = 1;
  }

  card(type){
    if (this.seenCards[type]) return;
    this.seenCards[type] = true; this.savePrefs();
    const c = MONSTER_CARDS[type];
    if (!c) return;
    this.say(c.name, c.rule, 5200);
  }

  startChase(){
    const m = this.monsters.find(x => x.type === 'sherif');
    if (!m) return;
    m.setActive(true);
    m.pos.set(8, 0, 8);
    this.audio.play('stinger', { vol: 1 });
    setTimeout(() => this.audio.playVoice('shrif_2', { vol: 1, echo: 0, lowpass: 6000 }), 1400);
    this.card('sherif');
    this.player.shake = 1;
  }

  say(who, text, ms = 3200){
    $('subs-who').textContent = who ? who + ':' : '';
    $('subs-text').textContent = text;
    $('subs').classList.remove('hidden');
    clearTimeout(this.subTimer);
    this.subTimer = setTimeout(() => $('subs').classList.add('hidden'), ms);
  }

  hint(text){
    $('hint').textContent = text;
    $('hint').classList.remove('hidden');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => $('hint').classList.add('hidden'), 3200);
  }

  caught(type){
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.audio.play('stinger', { vol: 1 });
    this.audio.play('scream', { vol: 0.8 });
    this.audio.stopAllLoops();
    const titles = {
      waswas: ['الوسواس لحقك', 'الباب اللي قفلته وراك كان آخر باب.'],
      fasam: ['الفصام كان وراك', 'مكنش محتاج يتحرك. أنت اللي رحت له.'],
      araq: ['الأرق وصلك', 'قفت. ده كل اللي كان محتاجه.'],
      sherif: ['شريف لحقك', 'مفيش حد بيخرج من الدورة بالطريقة دي.'],
    };
    const [t, s] = titles[type] || ['لقيتك', ''];
    $('dead-title').textContent = t;
    $('dead-sub').textContent = s;
    $('dead').classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /* ---------------- الخروج من المرحلة ---------------- */
  checkExitReady(){
    const ex = this.world.exits && this.world.exits[0];
    if (!ex) return true;
    const need = this.world.def.exit.need;
    let ready = true;
    if (need && need !== 'run') ready = this.keys.includes(need);
    if (need === 'files3') ready = this.readNotes.filter(n => ['n2','n5','n6','n9','n11'].includes(n)).length >= 3;
    if (need === 'run') ready = true;
    ex.ready = ready;
    return ready;
  }

  updateExit(){
    if (!this.world) return;
    const ex = this.world.exits && this.world.exits[0];
    if (!ex) return;
    const p = this.player.pos;
    const inside = p.x > ex.x1 && p.x < ex.x2 && p.z > ex.z1 && p.z < ex.z2;
    if (!inside) { ex.warned = false; return; }
    if (!this.checkExitReady()){
      if (!ex.warned){
        ex.warned = true;
        this.hint(this.world.def.exit.need === 'files3' ? 'لسه. محتاج تفهم الحكاية الأول.' : HINTS.doorLocked);
      }
      return;
    }
    this.finishLevel();
  }

  finishLevel(){
    if (this.fadeBusy) return;
    this.fadeBusy = true;
    this.state = 'cutscene';
    this.audio.play('door_slam', { vol: 0.9 });
    $('fade').style.opacity = 1;
    setTimeout(() => {
      this.fadeBusy = false;
      if (this.levelId >= 4){ this.showEnding(); }
      else { this.startLevel(this.levelId + 1, false); }
    }, 1100);
  }

  showEnding(){
    this.state = 'ending';
    this.audio.stopAllLoops();
    $('hud').classList.add('hidden');
    $('end-title').textContent = ENDING.title;
    $('end-text').textContent = ENDING.text;
    $('ending').classList.remove('hidden');
    setTimeout(() => this.audio.playVoice('mona_3', { vol: 1, echo: 0, lowpass: 9000 }), 1200);
    setTimeout(() => this.audio.playVoice('shrif_3', { vol: 0.9, echo: 0, lowpass: 5000 }), 4200);
    $('fade').style.opacity = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    try { localStorage.removeItem('dar-el-hana-progress'); } catch(e){}
  }

  /* ---------------- الوقفة و اليوميات ---------------- */
  pause(){
    if (this.state !== 'playing') return;
    this.state = 'paused';
    $('pause').classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }
  resume(){
    if (this.state !== 'paused') return;
    $('pause').classList.add('hidden');
    $('settings').classList.add('hidden');
    $('journal').classList.add('hidden');
    this.state = 'playing';
    this.clock.getDelta();
    if (!this.touch) this.canvas.requestPointerLock && this.canvas.requestPointerLock();
  }

  openJournal(){
    if (this.state !== 'playing') return;
    this.state = 'journal';
    if (document.pointerLockElement) document.exitPointerLock();
    const list = $('jr-list');
    list.innerHTML = '';
    const items = [
      ...this.readNotes.map(id => ({ id, kind:'note', t: PAPER[id] })),
      ...this.readTapes.map(id => ({ id, kind:'tape', t: TAPES[id] })),
    ];
    if (!items.length){ list.innerHTML = '<div class="jr-empty">لسه مفيش حاجة. دور على أوراق و أشرطة.</div>'; }
    for (const it of items){
      const d = document.createElement('div');
      d.className = 'jr-item';
      d.innerHTML = `<b>${it.t.title || it.t.label}</b><span>${it.kind === 'note' ? 'ورقة' : 'تسجيل'} — ${it.t.date || it.t.dur || ''}</span>`;
      d.onclick = () => {
        if (it.kind === 'note'){
          $('journal').classList.add('hidden');
          $('paper-kind').textContent = it.t.kind; $('paper-date').textContent = it.t.date;
          $('paper-title').textContent = it.t.title; $('paper-body').textContent = it.t.body;
          $('paper').classList.remove('hidden');
          this.state = 'paper';
        } else {
          const fake = { id: it.id, item: null, enabled: true };
          this.playTape(fake);
          $('journal').classList.add('hidden');
          this.state = 'playing';
        }
      };
      list.appendChild(d);
    }
    $('journal').classList.remove('hidden');
  }

  /* ---------------- الحلقة ---------------- */
  loop(){
    requestAnimationFrame(() => this.loop());
    // الزمن الحقيقي (بسقف ٠.٢٥ ث عشان الرجوع من تاب متوقف)
    const dt = Math.min(0.25, this.clock.getDelta());
    this.frame(dt);
  }

  frame(dt){
    if (this.state === 'playing' && this.world && this.player){
      // حركة
      let fwd = 0, strafe = 0;
      if (this.keyDown['KeyW'] || this.keyDown['ArrowUp']) fwd += 1;
      if (this.keyDown['KeyS'] || this.keyDown['ArrowDown']) fwd -= 1;
      if (this.keyDown['KeyD'] || this.keyDown['ArrowRight']) strafe += 1;
      if (this.keyDown['KeyA'] || this.keyDown['ArrowLeft']) strafe -= 1;
      if (this.touch && this.stick.active){ fwd += -this.stick.dy; strafe += this.stick.dx; }
      fwd = clamp(fwd, -1, 1); strafe = clamp(strafe, -1, 1);
      this.input.fwd = fwd; this.input.strafe = strafe;
      this.input.jump = !!this.keyDown['Space'];

      if (this.mouseDX || this.mouseDY){
        this.player.look(this.mouseDX * 0.0022 * this.sens, this.mouseDY * 0.0022 * this.sens, 1);
        this.mouseDX = 0; this.mouseDY = 0;
      }
      // خطوة ثابتة: الحركة و الفيزياء ١/٦٠ ث مهما كان الفريم (بحد ٥ خطوات)
      const STEP = 1 / 60;
      this.acc = Math.min((this.acc || 0) + dt, STEP * 5);
      let steps = 0;
      if (!this.player.hidden){
        while (this.acc >= STEP && steps < 5){
          this.player.update(STEP, this.input, this.world.colliders, this.world);
          this.world.update(STEP, this.player);
          for (const m of this.monsters) m.update(STEP, this.player, this);
          this.acc -= STEP; steps++;
        }
      } else {
        this.player.updateCamera(0);
      }
      // الكاميرا تفضل على الزمن الحقيقي (نعومة مش مربوطة بالخطوة)
      if (!this.player.hidden) this.player.updateCamera(dt);
      // ستامينا
      const st = $('stamina');
      if (this.player.stamina < 0.99 && !this.player.hidden){ st.classList.add('on'); st.querySelector('i').style.width = (this.player.stamina * 100) + '%'; }
      else st.classList.remove('on');

      this.updateBreath(dt);
      if (this.world.mixers) for (const mx of this.world.mixers) mx.update(dt);
      if (this.world.swayers) for (const sw of this.world.swayers){
        sw.t += dt;
        sw.w.rotation.y = sw.base + Math.sin(sw.t * 0.75) * 0.55;
        sw.w.rotation.z = Math.sin(sw.t * 1.15) * 0.07;
      }
      // رقص برمجي: ميل الوزن كل 0.6 ث، دوران حوض، إيدين بالتناوب، راس
      if (this.world.dancers) for (const d of this.world.dancers){
        d.t += dt;
        const w = Math.sin(d.t * (Math.PI * 2 / 1.2));        // 0.6 ث لكل ناحية
        const w2 = Math.sin(d.t * (Math.PI * 2 / 0.6));
        d.wrap.position.x = d.baseX + 0.075 * w;
        d.wrap.position.y = d.baseY + 0.022 * Math.abs(w2);
        d.wrap.rotation.z = 0.075 * w;
        if (d.hips) d.hips.rotation.y = d.hipsY + 0.30 * w;
        if (d.chest) d.chest.rotation.y = d.chestY - 0.22 * w;
        if (d.head) d.head.rotation.y = d.headY + 0.35 * Math.sin(d.t * 1.7) + 0.18 * w;
        if (d.armL){
          d.armL.rotation.x = d.armLX + 1.05 * Math.max(0, w) - 0.45 * Math.min(0, w);
          d.armL.rotation.z = d.armLZ + 0.30 * w;
        }
        if (d.armR){
          d.armR.rotation.x = d.armRX + 1.05 * Math.max(0, -w) - 0.45 * Math.max(0, w);
          d.armR.rotation.z = d.armRZ - 0.30 * w;
        }
      }
      this.updateStory(dt);
      this.updatePrompt();
      this.updateExit();
      this.updateMirrors(dt);
      this.dangerMeter();
      this.checkTriggers();

      if (this.player.shake > 0 && this.shakeOn) this.player.shake = Math.max(0, this.player.shake - dt * 0.8);
      this.player.shake = 0;
    }
    this.renderer.render(this.scene, this.camera);
  }

  /* ---------------- تسلسل الشيفت: نفس الفراغ، بيتبدل حاله بس ---------------- */
  updateStory(dt){
    const p = this.player, w = this.world, def = w && w.def;
    if (!def || !def.zones) return;
    const Z = def.zones;
    const inZ = (z) => z && p.pos.x >= z.x1 && p.pos.x <= z.x2 && p.pos.z >= z.z1 && p.pos.z <= z.z2;
    if (this.storyStep === 0){
      if (!this.flags.storyIntro){
        this.flags.storyIntro = true;
        this.say('د. شريف', 'أهلاً بيك في دار الهنا. ده الاستقبال.', 3600);
        setTimeout(() => this.hint('اقعد على مكتب الاستقبال'), 1200);
      }
      if (this.player.sitting){
        this.storyStep = 1;
        this.hint('روح أوضة المريض');
      }
    } else if (this.storyStep === 1){
      if (inZ(Z.patient)){
        this.storyStep = 2;
        this.say('مريض', 'أنا مريض هنا.', 3000);
        this.hint('روح لقهوة أم السيد');
      }
    } else if (this.storyStep === 2){
      if (inZ(Z.coffee)){
        this.storyStep = 3;
        this.say('أم السيد', 'القهوة جاهزة.', 3000);
        this.hint('كمّل الشيفت — الممر');
      }
    } else if (this.storyStep === 3){
      if (p.pos.z > 11 && p.pos.x > 7.5 && p.pos.x < 10.5){
        this.storyStep = 4;
        const d5 = w.doors.find(d => d.id === 'd5');
        if (d5) d5.locked = false;
        this.hint('افتح باب العنبر ٧');
      }
    } else if (this.storyStep === 4){
      if (inZ(Z.ward7)){
        this.storyStep = 5;
        this.storyTimer = 0;
        this.audio.playVoice('mona_1', { vol: 0.95, echo: 0.45, lowpass: 1500 });
        this.hint('أوضة فاضية');
      }
    } else if (this.storyStep === 5){
      this.storyTimer += dt;
      if (this.storyTimer > 1.8){
        this.storyStep = 6;
        w.decay();
        this.audio.play('stinger', { vol: 0.8 });
        this.audio.play('whisper', { vol: 0.6 });
        this.hint('اخرج من العنبر');
      }
    }
  }

  updateBreath(dt){
    const p = this.player;
    if (!p) return;
    let state = 'calm';
    if (p.pant > 0.55) state = 'pant';
    else if (p.speed > 3.4) state = 'heavy';
    if (state !== p.breath){
      p.breath = state;
      this.audio.stopLoop('breathstate', 0.25);
      if (state === 'pant') this.audio.loopFirst(['breath'], { vol: 0.42, id: 'breathstate', rate: 1.15 });
      else if (state === 'heavy') this.audio.loopFirst(['breath'], { vol: 0.34, id: 'breathstate', rate: 1.02 });
      // في الوقوف: مفيش صوت نفس خالص
    }
    if (state !== 'calm'){
      const base = state === 'pant' ? 0.42 : 0.34;
      this.audio.setLoopVol('breathstate', base * (p.hidden ? 0.4 : 1));
      this.breathTimer = 0;
    } else if (!p.hidden){
      // و انت واقف: نفس خفيف كل ~٤.٥ ثانية، مش لوب
      this.breathTimer = (this.breathTimer || 0) + dt;
      if (this.breathTimer > 4.5){
        this.breathTimer = 0;
        this.audio.playFirst(['breath'], { vol: 0.16, rate: 0.95, dur: 1.5 });
      }
    }
  }

  dangerMeter(){
    let d = 99;
    for (const m of this.monsters){
      if (!m.active) continue;
      d = Math.min(d, m.pos.distanceTo(this.player.pos));
    }
    const el = $('danger');
    const v = d < 14 ? clamp(1 - d / 14, 0, 1) : 0;
    el.style.opacity = (v * 0.85).toFixed(2);
    if (d < 9){
      if (!this.audio.loops.has('heart')) this.audio.loop('heart', { vol: 0.1, id: 'heart' });
      this.audio.setLoopVol('heart', clamp(0.55 * (1 - d / 12), 0, 0.6));
    } else if (this.audio.loops.has('heart')) {
      this.audio.stopLoop('heart', 0.6);
    }
  }

  checkTriggers(){
    const id = this.levelId;
    const p = this.player.pos;
    const near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    if (id === 1){
      if (!this.triggersDone.scream && near(17.5, 6, 6)){
        this.triggersDone.scream = true;
        this.audio.playAt('scream', { x: 17.5, z: 1.5 }, p, { vol: 0.8 });
        setTimeout(() => this.audio.playVoice('mona_1', { vol: 0.95, echo: 0.45, lowpass: 1500 }), 1200);
      }
      if (!this.triggersDone.w7 && near(17.5, 3.2, 3.5)){
        this.triggersDone.w7 = true;
        this.audio.play('whisper', { vol: 0.5 });
      }
    }
    if (id === 2){
      if (!this.triggersDone.mirror && near(11.6, 18.5, 4.5)){
        this.triggersDone.mirror = true;
        this.card('fasam');
        this.audio.play('whisper', { vol: 0.7 });
        this.say('—', 'في المراية… فيه حد واقف وراك.', 3600);
      }
    }
    if (id === 4){
      if (!this.triggersDone.chase && p.z > 13){
        this.triggersDone.chase = true;
        this.say('—', 'اجري.', 2200);
        this.startChase();
      }
    }
    if (id === 3){
      if (!this.triggersDone.araq && near(16.5, 28, 6)){
        this.triggersDone.araq = true;
        this.card('araq');
        this.audio.play('growl', { vol: 0.7 });
      }
      if (!this.triggersDone.fasam && near(17, 10, 5)){
        this.triggersDone.fasam = true;
        this.card('fasam');
      }
    }
  }
}

/* ---------------- التشغيل ---------------- */
const game = new Game();
window.__game = game;
game.boot().catch(e => {
  console.error(e);
  document.getElementById('load-note').textContent = 'حصل خطأ في التحميل: ' + e.message;
});

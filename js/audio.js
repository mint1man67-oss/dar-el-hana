// audio.js — WebAudio بسيط: مؤثرات، لوبات، أمبيانس
export class AudioSys {
  constructor(){
    this.ctx = null;
    this.buf = {};
    this.master = null;
    this.volume = 0.8;
    this.loops = new Map();
  }
  async init(){
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
  }
  async load(names, base = 'assets/sfx/', onProgress){
    await this.init();
    let done = 0;
    await Promise.all(names.map(async (n) => {
      try {
        const res = await fetch(base + n + '.ogg');
        if (!res.ok) throw new Error(res.status);
        const ab = await res.arrayBuffer();
        this.buf[n] = await this.ctx.decodeAudioData(ab);
      } catch (e) { console.warn('sound missing', n, e.message); }
      done++; if (onProgress) onProgress(done / names.length);
    }));
  }
  async loadOptional(names, base = 'assets/audio/'){
    await this.init();
    await Promise.all(names.map(async (n) => {
      for (const ext of ['mp3', 'ogg', 'wav']){
        try {
          const res = await fetch(base + n + '.' + ext);
          if (!res.ok) continue;
          const ab = await res.arrayBuffer();
          this.buf[n] = await this.ctx.decodeAudioData(ab);
          return;
        } catch(e){}
      }
    }));
  }
  has(name){ return !!this.buf[name]; }
  playFirst(names, opts = {}){
    for (const n of names) if (this.buf[n]) return this.play(n, opts);
    return null;
  }
  loopFirst(names, { vol = 0.5, id = 'x', rate = 1 } = {}){
    for (const n of names) if (this.buf[n]) return this.loop(n, { vol, id, rate });
    return null;
  }
  playVoice(name, { vol = 1, echo = 0, lowpass = 2400, delay = 0.3 } = {}){
    const b = this.buf[name];
    if (!b || !this.ctx) return null;
    const src = this.ctx.createBufferSource(); src.buffer = b;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lowpass;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(lp); lp.connect(g); g.connect(this.master);
    if (echo > 0){
      const d = this.ctx.createDelay(1.0); d.delayTime.value = delay;
      const fb = this.ctx.createGain(); fb.gain.value = Math.min(0.55, echo);
      const wet = this.ctx.createGain(); wet.gain.value = echo * 0.85;
      g.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.master);
    }
    src.start(0);
    return { src, gain: g };
  }

  resume(){ if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolume(v){
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }
  _src(name, { vol = 1, rate = 1, loop = false, pan = 0 } = {}){
    const b = this.buf[name];
    if (!b || !this.ctx) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.loop = !!loop;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    let node = g;
    if (this.ctx.createStereoPanner && pan){
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p); node = p;
    }
    src.connect(g);
    node.connect(this.master);
    src.start(0);
    return { src, gain: g, name };
  }
  play(name, opts = {}){
    this.calls = (this.calls || 0) + 1; this.lastPlayed = name;
    const h = this._src(name, opts);
    if (!h) return null;
    // dur: قص الصوت بعد مدة معينة بفيد أوت (عشان النفس يبقى قصير مش ٧ ثواني)
    if (!opts.loop && opts.dur){
      try {
        const t = this.ctx.currentTime, d = opts.dur;
        h.gain.gain.setValueAtTime(h.gain.gain.value, t + Math.max(0, d - 0.25));
        h.gain.gain.linearRampToValueAtTime(0.0001, t + d);
        h.src.stop(t + d + 0.02);
      } catch(e){}
    }
    if (!opts.loop) h.src.onended = () => { try { h.src.disconnect(); h.gain.disconnect(); } catch(e){} };
    return h;
  }
  loop(name, { vol = 0.5, id = name, rate = 1 } = {}){
    this.stopLoop(id);
    const h = this._src(name, { vol, loop: true, rate });
    if (h) this.loops.set(id, h);
    return h;
  }
  stopLoop(id, fade = 0.4){
    const h = this.loops.get(id);
    if (!h) return;
    this.loops.delete(id);
    try {
      const t = this.ctx.currentTime;
      h.gain.gain.cancelScheduledValues(t);
      h.gain.gain.setValueAtTime(h.gain.gain.value, t);
      h.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
      h.src.stop(t + fade + 0.02);
    } catch(e){}
  }
  setLoopVol(id, v){
    const h = this.loops.get(id);
    if (h) try { h.gain.gain.value = v; } catch(e){}
  }
  stopAllLoops(){
    for (const id of [...this.loops.keys()]) this.stopLoop(id, 0.2);
  }
  // مؤثر بعيد: مستوى الصوت و البان حسب موقع اللاعب
  playAt(name, pos, listener, { vol = 1, rate = 1, maxDist = 26 } = {}){
    if (!pos || !listener) return this.play(name, { vol, rate });
    const dx = pos.x - listener.x, dz = pos.z - listener.z;
    const d = Math.hypot(dx, dz);
    if (d > maxDist) return null;
    const f = Math.pow(1 - d / maxDist, 1.6);
    const pan = Math.max(-0.85, Math.min(0.85, dx / 8));
    return this.play(name, { vol: vol * f, rate, pan });
  }
}

export const SFX = [
  'amb_ward','amb_garage','step_tile','step_run','door_open','door_close','door_slam','door_locked',
  'key_pickup','locker','paper','tape','radio','heart','breath','growl','scream','whisper','buzz',
  'stinger','drip','gate','chain'
];

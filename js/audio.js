// Keep Defense: audio.js
// Audio engine (Web Audio, no sound files): music scheduler, instruments, jingles, ambience and sound effects.
// The instruments sound real because their notes are modelled, not just beeped: plucked strings
// (Karplus-Strong), struck drum skins and shaken jingles are rendered once into sample buffers in memory,
// wind and brass have breath, attack and vibrato, and everything plays in a stone-hall reverb.

// MIDI note number -> frequency in Hz
const noteHz = n => 440 * Math.pow(2, (n - 69) / 12);

const AU = {
  a: null,
  nb: null,
  last: {},
  // loudness of each instrument, matched by ear and by measuring against the old synth
  LV: { lute: 2.5, harp: 3.1, bass: 1.8, flute: 1.6, strings: 2.2, brass: 1, drum: 1, kick: 0.9, tamb: 1 },
  init() {
    if (this.a) {
      if (this.a.state === 'suspended') this.a.resume();
      return;
    }
    try {
      this.a = new (window.AudioContext || window.webkitAudioContext)();
      this.build();
      this.vol();
    } catch (e) {
      this.a = null;
    }
  },
  vol() {
    if (!this.a) return;
    const t = this.a.currentTime;
    this.m.gain.setTargetAtTime(SET.master, t, 0.05);
    this.fx.gain.setTargetAtTime(SET.sfx, t, 0.05);
    this.mu.gain.setTargetAtTime(SET.music * 0.7, t, 0.05);
    this.am.gain.setTargetAtTime(SET.amb, t, 0.05);
  },
  // Builds the mixer: master -> gentle compressor -> speakers; music and effects buses, the hall reverb,
  // one bus per instrument (stereo place, tone shaping, how much hall) and the drone.
  build() {
    const a = this.a;
    this.cache = {};
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    comp.connect(a.destination);
    this.m = a.createGain();
    this.m.connect(comp);
    this.fx = a.createGain();
    this.fx.connect(this.m);
    this.mu = a.createGain();
    this.mu.connect(this.m);
    this.am = a.createGain(); // ambience: weather beds, thunder, crickets, torch crackle
    this.am.connect(this.m);
    const n = a.sampleRate * 2;
    this.nb = a.createBuffer(1, n, a.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    // the hall: music gets a full send, effects a light one (both follow their own volume)
    const ir = this.hallIR(2.6);
    this.mb = a.createGain();
    this.mb.connect(this.mu);
    this.mw = a.createGain();
    const hall = a.createConvolver();
    hall.buffer = ir;
    this.mw.connect(hall);
    hall.connect(this.mu);
    const fxw = a.createGain(),
      hall2 = a.createConvolver();
    fxw.gain.value = 0.12;
    hall2.buffer = ir;
    this.fx.connect(fxw);
    fxw.connect(hall2);
    hall2.connect(this.m);

    const filt = (type, f, gain = 0, q = 1) => {
      const b = a.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.gain.value = gain;
      b.Q.value = q;
      return b;
    };
    // an instrument's bus: tone filters -> stereo place -> dry mix, plus a send into the hall
    const bus = (pan, wet, ...filters) => {
      const inp = a.createGain();
      let node = inp;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }
      const p = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
      if (p.pan) p.pan.value = pan;
      node.connect(p);
      p.connect(this.mb);
      const w = a.createGain();
      w.gain.value = wet;
      p.connect(w);
      w.connect(this.mw);
      return inp;
    };
    this.B = {
      // a lute's wooden body: warm low resonance, a little bite, soft top
      lute: bus(
        -0.22,
        0.3,
        filt('peaking', 220, 4, 1.2),
        filt('peaking', 2300, 2, 1.4),
        filt('highshelf', 5200, -7),
      ),
      harp: bus(0.2, 0.5, filt('highshelf', 6000, -5)),
      bass: bus(-0.05, 0.14, filt('lowpass', 1300, 0, 0.7), filt('peaking', 110, 3, 1)),
      flute: bus(0.24, 0.45, filt('highshelf', 7000, -4)),
      strings: bus(0, 0.75),
      drone: bus(0, 0.3),
      brass: bus(-0.12, 0.5),
      drum: bus(0.06, 0.24, filt('peaking', 90, 2, 0.9)),
      tamb: bus(0.38, 0.28, filt('highpass', 2500)),
    };

    // hurdy-gurdy style drone on D and A, slowly breathing
    const lp = (this.lp = a.createBiquadFilter());
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    lp.connect(this.B.drone);
    const dg = (this.dg = a.createGain());
    dg.gain.value = 0.02;
    dg.connect(lp);
    const lfo = a.createOscillator(),
      lg = a.createGain();
    lfo.frequency.value = 0.11;
    lg.gain.value = 0.004;
    lfo.connect(lg);
    lg.connect(dg.gain);
    lfo.start();
    [
      [73.42, 'sawtooth', -4],
      [110, 'sawtooth', 3],
      [146.83, 'triangle', 0],
    ].forEach(([f, ty, dt]) => {
      const o = a.createOscillator();
      o.type = ty;
      o.frequency.value = f;
      o.detune.value = dt;
      o.connect(dg);
      o.start();
    });
    this.bt = a.currentTime + 0.6;
    this.bi = 0;
    this.mood = 'calm';
    this.warm();
  },
  // Renders the drums, jingles and every string note the soundtrack uses ahead of time, a few per
  // idle moment, so the first time a sound plays it doesn't cause a stutter.
  warm() {
    const jobs = [() => this.drumBuf(50, 1.2, false), () => this.drumBuf(190, 0.3, true)];
    for (const f of [115, 118, 140, 142, 150, 160]) jobs.push(() => this.drumBuf(f, 0.5, true));
    for (let k = 0; k < 3; k++) jobs.push(() => this.jingleBuf(k));
    const notes = new Set();
    for (const ch of Object.values(MCH))
      ch.forEach((n, j) => {
        notes.add('lute' + (n + 12));
        notes.add('lute' + n); // the jingles' chords
        notes.add('harp' + (n + 12));
        notes.add('bass' + (n - 12));
        if (!j) notes.add('lute' + (n - 12));
      });
    for (const k of notes) jobs.push(() => this.string(+k.slice(4), k.slice(0, 4)));
    jobs.push(() => this.rainBuf());
    const step = () => {
      const t0 = performance.now(); // about 6 ms of work per idle moment, at least one job
      do jobs.shift()();
      while (jobs.length && performance.now() - t0 < 6);
      if (jobs.length) setTimeout(step, 25);
    };
    setTimeout(step, 50);
  },
  // Impulse response of a stone hall: a few early echoes, then a tail that fades and darkens.
  hallIR(sec) {
    const a = this.a,
      sr = a.sampleRate,
      n = Math.floor(sr * sec),
      b = a.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        lp += (Math.random() * 2 - 1 - lp) * (0.6 - 0.5 * (t / sec));
        d[i] = lp * Math.exp((-6.9 * t) / sec) * Math.min(1, t / 0.015);
      }
      for (const [ms, g] of [
        [9, 0.45],
        [17, 0.32],
        [26, 0.28],
        [38, 0.2],
        [53, 0.15],
        [71, 0.1],
      ])
        d[Math.floor((sr * (ms + c * 3.3)) / 1000)] += g * (Math.random() < 0.5 ? -1 : 1);
    }
    return b;
  },
  setMood(m) {
    if (!this.a || m === this.mood) return;
    this.mood = m;
    const t = this.a.currentTime;
    this.dg.gain.setTargetAtTime(m === 'boss' ? 0.036 : m === 'battle' ? 0.028 : 0.02, t, 0.8);
    this.lp.frequency.setTargetAtTime(m === 'boss' ? 650 : m === 'battle' ? 760 : 520, t, 0.8);
    this.bt = Math.max(this.bt, t + 0.08);
    this.bi = 0;
  },
  tick() {
    if (!this.a || this.a.state !== 'running') return;
    const a = this.a,
      m = this.mood,
      sp = m === 'boss' ? 60 / 330 : m === 'battle' ? 0.2 : 60 / 84;
    if (this.hold > a.currentTime) {
      if (this.bt < this.hold) {
        this.bt = this.hold;
        this.bi = 0;
      }
      return;
    }
    if (this.bt < a.currentTime) this.bt = a.currentTime + 0.05;
    while (this.bt < a.currentTime + 0.4) {
      this.beat(this.bt, this.bi, m, sp);
      this.bt += sp;
      this.bi++;
    }
  },
  beat(t, i, m, sp) {
    if (m === 'calm') {
      // 3/4: a lute bass, harp arpeggios, soft strings, a recorder tune every second pass
      const C = MUS.calm[Math.floor(i / 48) % 2],
        bar = Math.floor(i / 3) % 8,
        b = i % 3,
        ch = MCH[C.prog[bar]];
      if (b === 0) {
        this.lute(ch[0] - 12, t, 0.05);
        this.lute(ch[1] + 12, t + 0.02, 0.026, 'harp');
        if (bar % 2 === 0) this.pad(t, ch.map(noteHz), sp * 6);
      }
      if (b === 1) this.lute(ch[2] + 12, t, 0.026, 'harp');
      if (b === 2) {
        this.lute(ch[1] + 12, t, 0.024, 'harp');
        this.lute(ch[0] + 12, t + sp / 2, 0.02, 'harp');
      }
      if (Math.floor(i / 24) % 2 === 1)
        for (const n of C.mel) if (n.at === i % 24) this.flute(n.m, t, n.len * sp * 0.94, 0.03, 'sine');
      return;
    }
    // 6/8 jig: tabor, tambourine, plucked bass, lute, fife tune (battle) or war drums and horns (boss)
    const boss = m === 'boss',
      M = (boss ? MUS.boss : MUS.battle)[Math.floor(i / 96) % 2],
      bar = Math.floor(i / 6) % 8,
      s = i % 6,
      ch = MCH[M.prog[bar]];
    if (s === 0) boss ? this.kick(t, 0.3) : this.tom(t, 118, 0.17);
    if (s === 3) boss ? this.kick(t, 0.2) : this.tom(t, 142, 0.1);
    if (boss && s === 4) this.tom(t, 150, 0.09);
    if (s === 2 || s === 5) this.tamb(t, s === 5 ? 0.05 : 0.035);
    if (!boss && bar === 7 && s === 4) this.tom(t, 160, 0.08);
    if (s === 0) this.bass(t, noteHz(ch[0] - 12), sp * 2.7, boss ? 0.085 : 0.07);
    if (s === 3) this.bass(t, noteHz(ch[2] - 12), sp * 2.7, boss ? 0.07 : 0.06);
    if (s === 1 || s === 2 || s === 4 || s === 5) this.lute(ch[s % 3] + 12, t, 0.02);
    if (boss && s === 0 && bar % 2 === 0) this.brass(t, noteHz(ch[0] - 12), sp * 11.6);
    if (boss && s === 0 && bar % 2 === 0) this.brass(t, noteHz(ch[2] - 12), sp * 11.6);
    if (Math.floor(i / 48) % 2 === (boss ? 1 : 0))
      for (const n of M.mel)
        if (n.at === i % 48) this.flute(n.m, t, n.len * sp * 0.9, boss ? 0.026 : 0.028, 'triangle');
  },

  /* ---------- instruments ---------- */
  // A plucked string (Karplus-Strong): a burst of noise runs round a delay line one period long and
  // loses a little of its brightness each pass, just like a real string. Rendered once per note and kept.
  // kind: lute (short, woody), harp (long, bright) or bass (deep, short).
  string(n, kind) {
    const key = kind + n;
    if (this.cache[key]) return this.cache[key];
    const [sec, bright, pos] = { lute: [1.7, 0.5, 0.14], harp: [3, 0.68, 0.09], bass: [1.5, 0.32, 0.2] }[
      kind
    ];
    const a = this.a,
      sr = a.sampleRate,
      f = noteHz(n),
      N = Math.max(3, Math.floor(sr / f + 0.5)),
      len = Math.floor(sr * sec),
      loss = Math.pow(0.001, 1 / (f * sec)); // per pass, so the note dies away over `sec`
    // the pluck: lowpassed noise, with the notch a pluck makes at its spot along the string
    const ex = new Float32Array(N),
      ring = new Float32Array(N);
    let lp = 0,
      mean = 0;
    for (let i = 0; i < N; i++) {
      lp += (Math.random() * 2 - 1 - lp) * bright;
      ex[i] = lp;
    }
    const p = Math.max(1, Math.round(N * pos));
    for (let i = 0; i < N; i++) mean += ring[i] = ex[i] - ex[(i + p) % N];
    mean /= N;
    for (let i = 0; i < N; i++) ring[i] -= mean; // no DC offset
    const buf = a.createBuffer(1, len, sr),
      d = buf.getChannelData(0);
    let idx = 0,
      peak = 1e-6;
    for (let i = 0; i < len; i++) {
      const nx = idx + 1 === N ? 0 : idx + 1,
        out = ring[idx];
      ring[idx] = loss * 0.5 * (ring[idx] + ring[nx]);
      d[i] = out;
      if (out > peak) peak = out;
      else if (-out > peak) peak = -out;
      idx = nx;
    }
    const fade = Math.floor(sr * 0.03);
    for (let i = 0; i < len; i++) d[i] *= (1 / peak) * (i > len - fade ? (len - i) / fade : 1);
    // each pass averages a sample with the next one, so the loop is N - 0.5 samples long, so nudge the playback speed to land exactly in tune
    return (this.cache[key] = { buf, rate: (f * (N - 0.5)) / sr });
  },
  lute(n, t, v, kind = 'lute') {
    const a = this.a,
      s = this.string(n, kind),
      src = a.createBufferSource(),
      g = a.createGain();
    t += Math.random() * 0.008; // a human hand is never exactly on the beat
    src.buffer = s.buf;
    src.playbackRate.value = s.rate;
    g.gain.value = v * this.LV[kind] * (0.85 + Math.random() * 0.3);
    src.connect(g);
    g.connect(this.B[kind]);
    src.start(t);
  },
  // A tone colour made of chosen overtones (cached)
  wave(k) {
    const key = 'w' + k;
    if (this.cache[key]) return this.cache[key];
    const h = {
      recorder: [0, 1, 0.3, 0.12, 0.05, 0.025, 0.01],
      fife: [0, 1, 0.42, 0.3, 0.16, 0.11, 0.06, 0.04],
      brass: [0, 1, 0.85, 0.7, 0.55, 0.45, 0.36, 0.28, 0.22, 0.17, 0.13, 0.1, 0.07],
    }[k];
    return (this.cache[key] = this.a.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)));
  },
  // Recorder (type 'sine') or fife ('triangle'): a breathy attack, a small scoop up into the note,
  // vibrato that arrives late, and air noise around the pitch.
  flute(n, t, dur, v, type) {
    const a = this.a,
      f = noteHz(n),
      fife = type !== 'sine',
      o = a.createOscillator(),
      g = a.createGain(),
      vib = a.createOscillator(),
      vg = a.createGain(),
      nz = a.createBufferSource(),
      bp = a.createBiquadFilter(),
      ng = a.createGain(),
      end = t + dur;
    v *= this.LV.flute;
    o.setPeriodicWave(this.wave(fife ? 'fife' : 'recorder'));
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    vib.frequency.value = 5.2 + Math.random() * 0.4;
    vg.gain.setValueAtTime(0, t);
    vg.gain.setValueAtTime(0, t + Math.min(0.18, dur * 0.4));
    vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.55, dur * 0.8));
    vib.connect(vg);
    vg.connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + (fife ? 0.025 : 0.045));
    g.gain.linearRampToValueAtTime(v * 0.82, Math.max(t + 0.05, end - 0.07));
    g.gain.linearRampToValueAtTime(0, end);
    // breath: noise in a band around the note, with a puff ("chiff") as the note speaks
    nz.buffer = this.nb;
    bp.type = 'bandpass';
    bp.frequency.value = f * 2;
    bp.Q.value = 1.6;
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(v * 0.9, t + 0.018);
    ng.gain.linearRampToValueAtTime(v * 0.16, t + 0.09);
    ng.gain.setValueAtTime(v * 0.16, Math.max(t + 0.1, end - 0.07));
    ng.gain.linearRampToValueAtTime(0, end);
    o.connect(g);
    nz.connect(bp);
    bp.connect(ng);
    g.connect(this.B.flute);
    ng.connect(this.B.flute);
    o.start(t);
    vib.start(t);
    nz.start(t, Math.random());
    o.stop(end + 0.05);
    vib.stop(end + 0.05);
    nz.stop(end + 0.05);
  },
  jingle(k, force) {
    if (!this.a || this.a.state !== 'running') return;
    const t0 = this.a.currentTime;
    if (!force && this.hold > t0) return;
    const J = JING[k],
      t = t0 + 0.08,
      mf = n => 440 * Math.pow(2, (n - 69) / 12);
    let at = t;
    for (const [n, len] of J.mel) {
      this.flute(n, at, len * J.sp * 0.92, J.v, J.voice);
      at += len * J.sp;
    }
    for (const [c, s] of J.ch)
      MCH[c].forEach((n, j) => this.lute(n + (j ? 0 : -12), t + s * J.sp + j * 0.025, 0.04));
    for (const s of J.drum || []) this.tom(t + s * J.sp, s ? 140 : 115, 0.15);
    if (J.horn) this.brass(t + J.horn[0] * J.sp, mf(J.horn[1]), J.horn[2] * J.sp);
    this.hold = at + J.rest;
  },
  amb(dt, calm, torches, fires) {
    if (!this.a || this.a.state !== 'running' || SET.master <= 0 || SET.amb <= 0) return;
    const t = this.a.currentTime;
    if (t >= (this.ct || 0)) {
      const hushed = (WX.k === 'rain' || WX.k === 'snow') && WX.a > 0.3; // crickets keep quiet in rain and snow
      if (!hushed && (calm || Math.random() < 0.25)) this.chirp(t + 0.02, Math.random() < 0.5 ? 4150 : 4650);
      this.ct = t + rand(0.8, 2.6);
    }
    const rate = Math.min(torches, 5) * 0.4 + fires * 5; // capped so a big castle doesn't crackle non-stop
    if (rate > 0 && t >= (this.kt || 0)) {
      if (this.kt) this.crack(t + 0.01, fires ? 1 : 0.55);
      this.kt = t + 0.02 - Math.log(Math.random() + 1e-6) / rate;
    }
  },
  chirp(t, f) {
    const n = 2 + Math.floor(rand(3));
    for (let i = 0; i < n; i++) {
      const s = t + i * 0.06,
        o = this.a.createOscillator(),
        g = this.a.createGain();
      o.type = 'sine';
      o.frequency.value = f + rand(-40, 40);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.006, s + 0.01);
      g.gain.linearRampToValueAtTime(0, s + 0.034);
      o.connect(g);
      g.connect(this.am);
      o.start(s);
      o.stop(s + 0.05);
    }
  },
  crack(t, v) {
    const a = this.a,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = this.nb;
    f.type = 'bandpass';
    f.frequency.value = rand(1300, 3600);
    f.Q.value = 1.4;
    g.gain.setValueAtTime(rand(0.012, 0.035) * v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + rand(0.012, 0.035));
    s.connect(f);
    f.connect(g);
    g.connect(this.am);
    s.start(t, rand(1.5));
    s.stop(t + 0.05);
  },
  // A struck drum skin, rendered once per pitch: inharmonic membrane modes that bend down in pitch
  // as the hit settles, the slap of the stick, and (snare = true, a tabor) the buzz of its snare string.
  drumBuf(f, sec, snare) {
    const key = 'd' + Math.round(f) + sec + snare;
    if (this.cache[key]) return this.cache[key];
    const a = this.a,
      sr = a.sampleRate,
      len = Math.floor(sr * sec),
      buf = a.createBuffer(1, len, sr),
      d = buf.getChannelData(0),
      modes = [
        [1, 1, 1],
        [1.59, 0.5, 1.7],
        [2.14, 0.32, 2.3],
        [2.3, 0.24, 2.6],
        [2.65, 0.18, 3.1],
        [2.92, 0.12, 3.5],
      ],
      ph = modes.map(() => Math.random() * 6.28),
      k = 6.9 / sec;
    let lp = 0,
      hp = 0,
      peak = 1e-6;
    for (let i = 0; i < len; i++) {
      const t = i / sr,
        bend = 1 + 0.14 * Math.exp(-t * 28);
      let s = 0;
      modes.forEach(([r, amp, dk], j) => {
        ph[j] += (6.2832 * f * r * bend) / sr;
        s += amp * Math.sin(ph[j]) * Math.exp(-t * k * dk);
      });
      const w = Math.random() * 2 - 1;
      lp += (w - lp) * 0.25;
      s += lp * 1.4 * Math.exp(-t * 70); // stick slap
      if (snare) {
        hp = w - lp;
        s += hp * 0.3 * Math.exp(-t * 16) * (1 + Math.sin(t * 6.2832 * f * 0.5)); // snare string buzz
      }
      d[i] = s * Math.min(1, t / 0.0015);
      if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
    }
    for (let i = 0; i < len; i++) d[i] /= peak;
    return (this.cache[key] = buf);
  },
  // Tambourine jingles: many metal partials that ring briefly, struck twice as the hand shakes it.
  jingleBuf(k = Math.floor(Math.random() * 3)) {
    const key = 'jg' + k;
    if (this.cache[key]) return this.cache[key];
    const a = this.a,
      sr = a.sampleRate,
      len = Math.floor(sr * 0.28),
      buf = a.createBuffer(1, len, sr),
      d = buf.getChannelData(0),
      P = [...Array(16)].map(() => [rand(4800, 11500), rand(0.3, 1), rand(16, 34), rand(6.28)]);
    let peak = 1e-6;
    for (let i = 0; i < len; i++) {
      const t = i / sr,
        hit = Math.exp(-t * 14) + (t > 0.016 ? 0.6 * Math.exp(-(t - 0.016) * 18) : 0);
      let s = 0;
      for (const [f, amp, dk, p] of P) s += amp * Math.sin(p + 6.2832 * f * t) * Math.exp(-t * dk);
      s = s * hit + (Math.random() * 2 - 1) * 0.6 * Math.exp(-t * 45);
      d[i] = s;
      if (Math.abs(s) > peak) peak = Math.abs(s);
    }
    for (let i = 0; i < len; i++) d[i] /= peak;
    return (this.cache[key] = buf);
  },
  // Plays a rendered sample into an instrument bus
  hit(buf, t, v, bus, rate = 1) {
    const s = this.a.createBufferSource(),
      g = this.a.createGain();
    s.buffer = buf;
    s.playbackRate.value = rate;
    g.gain.value = v;
    s.connect(g);
    g.connect(bus);
    s.start(t);
    return g;
  },
  tamb(t, v) {
    this.hit(
      this.jingleBuf(),
      t + Math.random() * 0.006,
      v * this.LV.tamb * (0.8 + Math.random() * 0.4),
      this.B.tamb,
    );
  },
  env(t, at, peak, dur) {
    const g = this.a.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + at);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    return g;
  },
  osc(type, f, t, dur, dest) {
    const o = this.a.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  },
  // big war drum (boss nights)
  kick(t, v) {
    this.hit(this.drumBuf(50, 1.2, false), t, v * this.LV.kick, this.B.drum);
  },
  // tabor: a small drum with a snare string, the heartbeat of a medieval jig
  tom(t, f, v) {
    this.hit(
      this.drumBuf(f, 0.5, true),
      t + Math.random() * 0.004,
      v * this.LV.drum * (0.9 + Math.random() * 0.2),
      this.B.drum,
    );
  },
  snare(t, v) {
    this.hit(this.drumBuf(190, 0.3, true), t, v, this.B.drum);
  },
  // plucked bass string, damped when its note is over
  bass(t, f, dur, v) {
    const s = this.string(Math.round(69 + 12 * Math.log2(f / 440)), 'bass'),
      g = this.hit(s.buf, t, v * this.LV.bass, this.B.bass, s.rate);
    g.gain.setTargetAtTime(0, t + dur, 0.07);
  },
  // war horn: brassy overtones, a lip "blat" as the filter opens, a scoop up to pitch
  brass(t, f, dur) {
    const a = this.a,
      lp = a.createBiquadFilter(),
      g = a.createGain(),
      pk = 0.05 * this.LV.brass;
    lp.type = 'lowpass';
    lp.Q.value = 1.3;
    lp.frequency.setValueAtTime(200, t);
    lp.frequency.linearRampToValueAtTime(1150, t + 0.16);
    lp.frequency.setTargetAtTime(620, t + 0.18, 0.4);
    lp.frequency.setTargetAtTime(260, t + dur - 0.5, 0.2);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pk, t + 0.12);
    g.gain.setValueAtTime(pk, t + dur - 0.6);
    g.gain.linearRampToValueAtTime(0, t + dur);
    for (const [x, c] of [
      [f, -6],
      [f, 6],
    ]) {
      const o = a.createOscillator();
      o.setPeriodicWave(this.wave('brass'));
      o.detune.value = c;
      o.frequency.setValueAtTime(x * 0.97, t);
      o.frequency.exponentialRampToValueAtTime(x, t + 0.09);
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    lp.connect(g);
    g.connect(this.B.brass);
  },
  // soft bowed strings: two detuned voices per note and one an octave down, slow swell, gentle vibrato
  pad(t, fr, dur) {
    const a = this.a,
      g = a.createGain(),
      lp = a.createBiquadFilter(),
      vib = a.createOscillator(),
      vg = a.createGain(),
      pk = 0.0055 * this.LV.strings;
    lp.type = 'lowpass';
    lp.frequency.value = 1500;
    lp.Q.value = 0.4;
    vib.frequency.value = 4.7;
    vg.gain.value = 7; // cents
    vib.connect(vg);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pk, t + 1.4);
    g.gain.setValueAtTime(pk, t + dur - 1.2);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
    fr.forEach((f, j) => {
      for (const [x, c] of [[f, -7], [f, 6], ...(j ? [] : [[f / 2, 0]])]) {
        const o = this.osc('sawtooth', x, t, dur + 0.7, lp);
        o.detune.value = c + rand(-2, 2);
        vg.connect(o.detune);
      }
    });
    vib.start(t);
    vib.stop(t + dur + 0.75);
    lp.connect(g);
    g.connect(this.B.strings);
  },
  ok(k, gap) {
    if (!this.a || SET.master <= 0 || SET.sfx <= 0) return false;
    const t = this.a.currentTime;
    if (this.last[k] && t - this.last[k] < gap) return false;
    this.last[k] = t;
    return true;
  },
  noise(dur, f, v, type = 'lowpass', q = 1, off = 0) {
    const a = this.a,
      t = a.currentTime + off,
      s = a.createBufferSource(),
      fl = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = this.nb;
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(this.fx);
    s.start(t, rand(1));
    s.stop(t + dur);
  },
  tone(f1, f2, dur, v, w = 'sine') {
    const a = this.a,
      t = a.currentTime,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = w;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.fx);
    o.start(t);
    o.stop(t + dur);
  },
  // A tone that starts after `off` seconds with a short attack: for bells, calls and voices
  toneAt(off, f1, f2, dur, v, w = 'sine', atk = 0.005) {
    const a = this.a,
      t = a.currentTime + off,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = w;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + atk);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.fx);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  // A rooster far off in the village at dawn: four calls, rising and falling, nasal through a band-pass
  crow(v) {
    const a = this.a,
      t0 = a.currentTime + 0.05,
      bp = a.createBiquadFilter(),
      out = a.createGain();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 1.5;
    out.gain.value = 0.045 * v;
    bp.connect(out);
    out.connect(this.fx);
    for (const [at, dur, f1, f2, f3] of [
      [0, 0.13, 540, 720, 690],
      [0.16, 0.1, 640, 700, 660],
      [0.29, 0.12, 660, 770, 740],
      [0.45, 0.6, 770, 830, 520],
    ]) {
      const t = t0 + at,
        o = a.createOscillator(),
        g = a.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f1, t);
      o.frequency.linearRampToValueAtTime(f2, t + dur * 0.3);
      o.frequency.linearRampToValueAtTime(f3, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(1, t + 0.02);
      g.gain.setValueAtTime(1, t + dur * 0.7);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(bp);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  },
  play(k, v = 1) {
    if (
      !this.ok(
        k,
        {
          ach: 0.2,
          meteor: 0.1,
          whoosh: 0.1,
          frost: 0.5,
          mend: 0.5,
          raise: 0.5,
          nope: 0.2,
          thud: 0.04,
          tw: 0.05,
          hit: 0.03,
          coin: 0.05,
          cs: 0.08,
          grab: 0.05,
          zap: 0.1,
          build: 0.3,
          horn: 1,
          buy: 0.05,
          heavy: 0.4,
          clank: 0.06,
          oil: 0.5,
          cata: 0.3,
          splash: 0.08,
          breach: 0.3,
          boom: 0.12,
          hiss: 0.08,
          fuse: 0.3,
          ignite: 0.25,
          thunder: 2,
          door: 0.12,
          rooster: 3,
          bell: 0.8,
          chatter: 0.5,
          hurrah: 1,
        }[k] || 0.05,
      )
    )
      return;
    v = clamp(v, 0, 1.5);
    switch (k) {
      case 'thud':
        this.noise(0.18, 240, 0.4 * v);
        this.tone(130, 45, 0.16, 0.3 * v);
        break;
      case 'tw':
        this.tone(560, 250, 0.09, 0.05, 'triangle');
        break;
      case 'hit':
        this.noise(0.06, 1400, 0.14, 'bandpass', 2);
        break;
      case 'coin':
        this.tone(1050, 1300, 0.09, 0.035);
        break;
      case 'cs':
        this.noise(0.16, 380, 0.32);
        this.tone(90, 50, 0.14, 0.15);
        break;
      case 'grab':
        this.tone(260, 380, 0.07, 0.05, 'triangle');
        break;
      case 'zap':
        this.noise(0.35, 2600, 0.12, 'highpass');
        this.tone(880, 110, 0.3, 0.06, 'sawtooth');
        break;
      case 'build':
        this.noise(0.6, 420, 0.35);
        this.tone(80, 55, 0.6, 0.25);
        break;
      case 'horn':
        this.tone(110, 104, 1.3, 0.13, 'triangle');
        this.tone(165, 158, 1.3, 0.07, 'triangle');
        break;
      case 'buy':
        this.tone(620, 820, 0.1, 0.05, 'triangle');
        break;
      case 'heavy':
        this.tone(120, 90, 0.2, 0.12, 'square');
        break;
      case 'ach':
        this.tone(660, 660, 0.3, 0.05, 'triangle');
        setTimeout(() => this.a && this.tone(990, 990, 0.5, 0.05, 'triangle'), 130);
        break;
      case 'meteor':
        this.noise(0.9, 170, 0.55);
        this.tone(85, 28, 0.8, 0.3);
        break;
      case 'whoosh':
        this.noise(0.7, 900, 0.12, 'bandpass', 0.5);
        break;
      case 'frost':
        this.noise(1.3, 5000, 0.09, 'highpass');
        this.tone(1300, 700, 0.9, 0.03);
        break;
      case 'mend':
        this.tone(440, 660, 0.35, 0.05, 'triangle');
        setTimeout(() => this.a && this.tone(660, 880, 0.5, 0.05, 'triangle'), 150);
        break;
      case 'raise':
        this.tone(110, 65, 1.1, 0.1, 'sawtooth');
        this.noise(0.7, 300, 0.15);
        break;
      case 'nope':
        this.tone(200, 160, 0.12, 0.05, 'square');
        break;
      case 'clank':
        this.tone(1900, 1500, 0.07, 0.035, 'square');
        this.noise(0.05, 3000, 0.08, 'highpass');
        break;
      case 'oil':
        this.noise(0.9, 900, 0.2, 'bandpass', 0.6);
        break;
      case 'cata':
        this.tone(160, 70, 0.25, 0.18, 'triangle');
        this.noise(0.2, 300, 0.2);
        break;
      case 'splash':
        this.noise(0.3, 1200, 0.22, 'bandpass', 0.8);
        break;
      case 'breach':
        this.tone(200, 80, 0.5, 0.12, 'sawtooth');
        this.noise(0.3, 500, 0.25);
        break;
      case 'boom':
        this.noise(1, 220, 0.6);
        this.tone(95, 28, 0.9, 0.32);
        this.noise(0.25, 1800, 0.12, 'bandpass', 0.7);
        break;
      case 'hiss':
        this.noise(0.45, 3800, 0.09, 'highpass');
        break;
      case 'fuse':
        this.noise(1.2, 5200, 0.05, 'bandpass', 3);
        break;
      case 'ignite':
        this.noise(0.4, 700, 0.14, 'bandpass', 0.6);
        this.tone(300, 140, 0.3, 0.03, 'triangle');
        break;
      case 'thunder':
        this.thunder(v);
        break;
      // camp life: a door slamming as a villager hides, the rooster at dawn, the pedlar's hand bell,
      // villagers murmuring round the yard and cheering when the horde falls back
      case 'door':
        this.noise(0.14, 260, 0.2 * v);
        this.tone(110, 70, 0.12, 0.1 * v, 'triangle');
        this.toneAt(0.07, 1500, 1200, 0.03, 0.012 * v, 'square');
        break;
      case 'rooster':
        this.crow(v);
        break;
      case 'bell':
        for (const s of [0, 0.19, 0.38])
          for (const [m, a] of [
            [1, 0.026],
            [2.76, 0.011],
            [5.4, 0.005],
          ])
            this.toneAt(s, 1020 * m, 1012 * m, 0.9, a * v, 'sine', 0.002);
        break;
      case 'chatter':
        for (let i = 0, n = 3 + Math.floor(rand(4)), at = 0; i < n; i++, at += rand(0.1, 0.19)) {
          this.noise(0.09, rand(500, 1200), 0.035 * v, 'bandpass', 5, at);
          this.toneAt(at, rand(150, 240), rand(130, 220), 0.09, 0.006 * v, 'triangle', 0.02);
        }
        break;
      case 'hurrah':
        this.noise(0.8, 950, 0.07 * v, 'bandpass', 0.8, 0.05);
        for (let i = 0; i < 6; i++)
          this.toneAt(
            rand(0, 0.2),
            rand(240, 420),
            rand(380, 600),
            rand(0.4, 0.7),
            0.007 * v,
            'sawtooth',
            0.06,
          );
        break;
    }
  },
  // Distant thunder: a crack, then a low roll that swells and rumbles away over a few seconds.
  thunder(v) {
    const a = this.a,
      t = a.currentTime,
      s = a.createBufferSource(),
      lp = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = this.bedNoise();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(130, t + 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.3 * v, t + 0.05);
    g.gain.linearRampToValueAtTime(0.16 * v, t + 0.3);
    for (let k = 1; k < 8; k++)
      g.gain.linearRampToValueAtTime((0.2 + 0.25 * Math.random()) * v * (1 - k / 9), t + 0.3 + k * 0.4);
    g.gain.linearRampToValueAtTime(0, t + 3.8);
    s.connect(lp);
    lp.connect(g);
    g.connect(this.am);
    s.start(t, Math.random() * 2);
    s.stop(t + 4);
  },
  // A long noise buffer for the weather beds (long enough that its loop can't be heard)
  bedNoise() {
    if (this.cache.bed) return this.cache.bed;
    const a = this.a,
      n = a.sampleRate * 6,
      b = a.createBuffer(1, n, a.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (this.cache.bed = b);
  },
  // Rain: a soft low wash plus thousands of single drops (short pitched ticks on stone, wood and puddles,
  // a few heavier plops). Made once, 4 s long, with its ends crossfaded so the loop has no seam.
  rainBuf() {
    if (this.cache.rain) return this.cache.rain;
    const a = this.a,
      sr = a.sampleRate,
      n = sr * 4,
      fade = Math.floor(sr * 0.25),
      b = a.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch),
        x = new Float32Array(n + fade);
      // the wash: noise through two gentle lowpass steps, so it murmurs instead of hissing
      let l1 = 0,
        l2 = 0;
      for (let i = 0; i < n + fade; i++) {
        l1 += (Math.random() * 2 - 1 - l1) * 0.09;
        l2 += (l1 - l2) * 0.09;
        x[i] = l2 * 0.18;
      }
      // the drops
      const drops = (n / sr) * 1400;
      for (let k = 0; k < drops; k++) {
        const at = Math.floor(Math.random() * n),
          heavy = Math.random() < 0.06,
          f = heavy ? 380 + Math.random() * 520 : 1300 + Math.random() * 3600,
          len = Math.floor(sr * (heavy ? 0.03 + Math.random() * 0.03 : 0.004 + Math.random() * 0.012)),
          amp = (heavy ? 0.16 : 0.07) * Math.pow(Math.random(), 1.8),
          w = (2 * Math.PI * f) / sr,
          r = Math.exp(-6 / len),
          c = 2 * r * Math.cos(w),
          r2 = r * r,
          end = Math.min(len, n + fade - at);
        // a decaying sine, amp * r^i * sin(w i), by its two-term recurrence (no sin/exp per sample)
        let y2 = 0,
          y1 = amp * r * Math.sin(w);
        for (let i = 1; i < end; i++) {
          x[at + i] += y1;
          const y = c * y1 - r2 * y2;
          y2 = y1;
          y1 = y;
        }
      }
      for (let i = 0; i < n; i++) d[i] = x[i];
      for (let i = 0; i < fade; i++) d[i] = x[i] * (i / fade) + x[n + i] * (1 - i / fade);
    }
    return (this.cache.rain = b);
  },
  // Steady weather sound: rain, or wind that rises and falls. k: weather kind, amt: 0-1
  weatherBed(k, amt) {
    if (!this.a || this.a.state !== 'running') return;
    const a = this.a,
      t = a.currentTime;
    if (!this.wb) {
      const loop = (filters, lfo, buf) => {
        const s = a.createBufferSource(),
          g = a.createGain();
        s.buffer = buf || this.bedNoise();
        s.loop = true;
        let node = s;
        for (const [type, f, q] of filters) {
          const b = a.createBiquadFilter();
          b.type = type;
          b.frequency.value = f;
          b.Q.value = q;
          node.connect(b);
          node = b;
          if (lfo && type === 'lowpass') {
            const o = a.createOscillator(),
              og = a.createGain();
            o.frequency.value = lfo;
            og.gain.value = f * 0.55;
            o.connect(og);
            og.connect(b.frequency);
            o.start();
          }
        }
        g.gain.value = 0;
        node.connect(g);
        g.connect(this.am);
        s.start(0, Math.random() * 5);
        return g;
      };
      this.wb = {
        rain: loop(
          [
            ['highpass', 90, 0.7],
            ['lowpass', 6500, 0.5],
          ],
          0,
          this.rainBuf(),
        ),
        wind: loop([['lowpass', 420, 2.5]], 0.07),
      };
    }
    const r = k === 'rain' ? 0.3 * amt : 0, // about 7 dB under the old hiss
      w = (k === 'snow' ? 0.11 : k === 'fog' ? 0.07 : k === 'rain' ? 0.02 : 0) * amt;
    this.wb.rain.gain.setTargetAtTime(r, t, 0.5);
    this.wb.wind.gain.setTargetAtTime(w, t, 0.6);
  },
};

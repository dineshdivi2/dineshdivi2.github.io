// Source positions and room boundaries use the local site frame in metres.
// The modern recordings are comparative sound design. See assets/audio/CREDITS.txt.
const asset = name => new URL(`../../assets/audio/${name}.mp3`, import.meta.url);
const preferenceKey = 'bharat-full-glory-sound';
const emitter = (name, point, range, level, interval, extra = {}) =>
  ({ name, point, range, level, interval, ...extra });

const hampi = [
  emitter('crowd', [-83, -6, -7], 68, .44, [8, 12], { day: true, early: true, startWindow: 1.5 }),
  emitter('crowd', [-39, -6, 12], 69, .40, [8, 13], { early: true, startWindow: 1.8 }),
  emitter('pottery', [-61, -6, 8], 31, .44, [10, 19], { day: true }),
  emitter('horse', [-30.65, -7.4, -5], 48, .57, [9, 17], { animal: 'horse', day: true }),
  emitter('elephant', [-35, -4.8, 7], 42, .35, [27, 49], { animal: 'elephant', day: true }),
  emitter('drum', [-23, -.6, 12], 74, .34, [15, 27], { day: true, rate: .74 }),
  emitter('leaves', [-10, 2, -15], 61, .32, [5, 10], { early: true, startWindow: .9 }),
  emitter('bulbul', [-54, -2, -22], 55, .27, [13, 24], { day: true }),
  emitter('bulbul', [-79, -4, 72], 57, .26, [9, 18], { day: true, early: true }),
  emitter('water', [-76, -10, 82], 32, .41, [4.5, 8], { early: true, startWindow: .8 }),
  emitter('fire', [-31, -5, 10], 39, .46, [4.5, 8.5], { night: true, early: true, startWindow: .7 }),
  emitter('drum', [-38, -5, 11], 75, .40, [5, 11], { night: true, still: true, rate: .71 }),
  emitter('fire', [-11.5, 1, -4], 30, .38, [5, 10], { night: true, early: true }),
  emitter('bells', [-33, -5, 13], 43, .24, [24, 43], { night: true }),
];

const belur = [
  emitter('crowd', [105, 1, -7], 38, .26, [11, 19], { early: true, startWindow: 1.8 }),
  emitter('shutter', [98, 1.4, 7], 32, .44, [17, 29]),
  emitter('shutter', [125, 1.5, -10], 27, .36, [22, 38]),
  emitter('cow', [119, .6, 11], 40, .36, [17, 34]),
  emitter('bulbul', [86, 4, -13], 49, .40, [8, 15], { early: true }),
  emitter('bulbul', [49, 5, -12], 43, .31, [11, 21]),
  emitter('leaves', [48, 4, -12], 42, .33, [6, 12], { early: true, startWindow: .7 }),
  emitter('leaves', [9, 4.5, 17], 41, .30, [7, 14], { early: true, startWindow: 1 }),
  emitter('bells', [36.8, 2.2, 12], 46, .39, [19, 35]),
  emitter('water', [65, -.9, -27], 17, .25, [9, 17]),
];

const xyz = point => Array.isArray(point) ? point : [point.x, point.y, point.z];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const between = (min, max) => min + (max - min) * Math.random();
const unit = n => Math.max(0, Math.min(1, n));
const edge = (range, metres) => {
  const fade = unit((range - metres) / (range * .35));
  return fade * fade * (3 - 2 * fade);
};

function audibleLevel(def, metres) {
  // Mirror the panner's inverse falloff for scheduler ranking; the panner
  // applies it only once. The additional edge taper fades geographic limits.
  const reference = def.range * .21;
  return def.level * edge(def.range, metres) * reference / (reference + Math.max(0, metres - reference));
}

function getPreference() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    return { volume: Number.isFinite(saved?.volume) ? unit(saved.volume) : .72, muted: saved?.muted ?? true };
  } catch {
    return { volume: .72, muted: true };
  }
}

function roomAt([x, y, z]) {
  // Naganayaka's mantapa and the temple mandapa. The two overlapping mantapa
  // arms approximate the actual cross plan. Blend across the sheltered edge.
  const frontHall = Math.max(
    Math.min(x - 28.9, 51.3 - x, z + .6, 8.4 - z, 4.5 - y),
    Math.min(x - 33.85, 46.35 - x, z + 5.05, 12.85 - z, 4.5 - y),
  );
  const templeHall = Math.min(x + 4.8, 18.8 - x, z + 10.5, 12.65 - z, y - 1, 7 - y);
  const gate = .78 * unit(Math.min(x - 67.1, 76.1 - x, 2.15 - Math.abs(z - 1.2), 4.55 - y) + .5);
  return Math.max(unit(Math.max(frontHall, templeHall) * .7 + .15), gate);
}

function setCoords(node, prefix, point, t) {
  [node[`${prefix}X`], node[`${prefix}Y`], node[`${prefix}Z`]]
    .forEach((parameter, axis) => parameter.setTargetAtTime(point[axis], t, .055));
}

export function ambience({ siteId, readFrame } = {}) {
  const button = document.querySelector('#sound');
  const volume = document.querySelector('#sound-volume');
  const label = button?.querySelector('span');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !button || !readFrame) {
    if (button) button.hidden = true;
    if (volume) volume.hidden = true;
    return { update() {}, dispose() {} };
  }

  const isBelur = siteId === 'belur-chennakeshava';
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const voiceLimit = mobile ? 5 : 8;
  const positions = (isBelur ? belur : hampi).map(source => ({ ...source, due: 0, nearby: false }));
  const sounds = new Map();
  const voices = new Set();
  const preference = getPreference();
  let ctx, master, outside, outsideGain, wet, reverb;
  let active = false, disposed = false;
  let listener = [0, 0, 0], lastWalk, stride = 0, lastStep = 0, stepSide = 1;
  let lastUpdate = -1, lastScene, lastBeat, nightStart = 0, room = 0, ceremonyPoint;
  let revision = 0;

  function syncControls() {
    button.setAttribute('aria-pressed', String(active));
    if (label) label.textContent = active ? 'Sound on' : 'Sound off';
    if (volume) volume.value = Math.round(preference.volume * 100);
  }

  function save() {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preference)); } catch {}
  }

  function start() {
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -17;
    limiter.ratio.value = 3;
    master.connect(limiter).connect(ctx.destination);
    outside = ctx.createBiquadFilter();
    outside.type = 'lowpass';
    outside.frequency.value = 14500;
    outsideGain = ctx.createGain();
    outside.connect(outsideGain).connect(master);

    if (isBelur) {
      // Short, damped stone reflections. This is an approximation rather than
      // a measured impulse response. Only the visitor's steps feed the send.
      reverb = ctx.createConvolver();
      wet = ctx.createGain();
      wet.gain.value = 0;
      const impulse = ctx.createBuffer(2, Math.round(.9 * ctx.sampleRate), ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const samples = impulse.getChannelData(c);
        for (let i = 0; i < samples.length; i++) {
          const n = i / samples.length;
          samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, 6) * Math.min(1, n * 70);
        }
      }
      reverb.buffer = impulse;
      reverb.connect(wet).connect(master);
    }
  }

  function decoded(name) {
    if (!sounds.has(name)) {
      const pending = fetch(asset(name)).then(response => {
        if (!response.ok) throw new Error(`Audio ${response.status}: ${name}`);
        return response.arrayBuffer();
      }).then(bytes => ctx.decodeAudioData(bytes)).catch(() => null);
      sounds.set(name, pending);
    }
    return sounds.get(name);
  }

  function place(pan, point, now) {
    if (pan.positionX) setCoords(pan, 'position', point, now);
    else pan.setPosition(...point);
  }

  function stopVoices(keep = () => false) {
    for (const voice of voices) {
      if (voice.ending || keep(voice)) continue;
      const now = ctx.currentTime;
      voice.ending = true;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0, now, .065);
      voice.source.stop(now + .2);
    }
  }

  async function play(def, point, { kind = 'ambient', rate = between(.93, 1.07), delay = 0, right } = {}) {
    if (distance(listener, point) > def.range) return;
    const requestedScene = revision;
    const began = ctx.currentTime;
    const audio = await decoded(def.name);
    if (!audio || !active || ctx.state !== 'running' || requestedScene !== revision) return;
    const now = ctx.currentTime;
    const fixed = typeof def.point === 'function' ? def.point() : point;
    if (!fixed || distance(listener, fixed) >= def.range || (kind === 'step' && now - began > .16)) return;
    if (def.interval && [...voices].some(voice => voice.def === def && !voice.ending)) return;
    if (voices.size >= voiceLimit) {
      // Keep nearby Foley and ceremony events ahead of distant landscape sounds.
      const priority = voice => audibleLevel(voice.def, distance(listener, voice.point));
      const quiet = [...voices].filter(voice => !voice.ending && voice.kind === 'ambient')
        .sort((a, b) => priority(a) - priority(b))[0];
      if (voices.size > voiceLimit || !quiet || (kind === 'ambient' && priority(quiet) * 1.3 >= audibleLevel(def, distance(listener, fixed)))) return;
      quiet.ending = true;
      quiet.source.stop(now + .08);
      quiet.gain.gain.setTargetAtTime(0, now, .018);
    }

    const source = ctx.createBufferSource();
    source.buffer = audio;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    const offset = def.offset ?? between(0, def.startWindow || 0);
    const duration = Math.min(def.length || audio.duration, audio.duration - offset);
    const level = def.level * (kind === 'ambient' ? between(.86, 1.12) : 1);
    let pan, envelope;
    const at = now + delay;
    if (kind === 'step') {
      source.connect(gain);
      if (ctx.createStereoPanner) {
        pan = ctx.createStereoPanner();
        pan.pan.value = right * .19;
        gain.connect(pan).connect(master);
      } else gain.connect(master);
      if (reverb) gain.connect(reverb);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(def.level, at + .008);
      gain.gain.setTargetAtTime(0, at + .16, .05);
    } else {
      pan = ctx.createPanner();
      // Equal-power panning uses much less CPU on handheld head tracking.
      pan.panningModel = mobile ? 'equalpower' : 'HRTF';
      pan.distanceModel = 'inverse';
      pan.refDistance = def.range * .21;
      pan.maxDistance = def.range;
      pan.rolloffFactor = 1;
      if (pan.positionX) {
        [pan.positionX, pan.positionY, pan.positionZ].forEach((param, i) => { param.value = fixed[i]; });
      } else pan.setPosition(...fixed);
      envelope = ctx.createGain();
      const end = at + duration / rate;
      const fade = def.early ? .24 : .035;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(1, at + fade);
      envelope.gain.setValueAtTime(1, Math.max(at + fade, end - fade));
      envelope.gain.linearRampToValueAtTime(0, end);
      source.connect(envelope).connect(gain).connect(pan).connect(kind === 'ambient' ? outside : master);
      gain.gain.value = level * edge(def.range, distance(listener, fixed));
    }

    const voice = { source, gain, pan, kind, def, level, point: fixed };
    voices.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      envelope?.disconnect();
      pan?.disconnect();
      voices.delete(voice);
    };
    source.start(at, offset, duration);
  }

  function footsteps(eye, moving, floor, now) {
    if (!moving) { lastWalk = undefined; stride = 0; return; }
    const d = lastWalk ? distance(eye, lastWalk) : 0;
    lastWalk = eye;
    if (d > 2.3) { stride = 0; return; }
    stride += d;
    if (stride < .68 || now - lastStep < .28) return;
    stride %= .68;
    lastStep = now;
    stepSide *= -1;
    const stone = floor ? floor === 'stone' : isBelur ? eye[0] < 78 : eye[0] >= -26;
    const variants = stone ? [0, .98, 2.13, 3.38, 4.73, 6.06] : [.62, 1.38, 2.02, 2.74, 3.42, 4.10, 4.86, 5.50];
    const offset = variants[Math.floor(Math.random() * variants.length)];
    play({ name: stone ? 'stone' : 'gravel', range: 4, level: .32, offset, length: .29 },
      eye, { kind: 'step', right: stepSide, rate: between(.94, 1.1) });
  }

  function ceremony(timeline, now) {
    const t = timeline?.time ?? now - nightStart;
    const activeTime = timeline?.playing || !timeline;
    ceremonyPoint = timeline?.soundPoint ? xyz(timeline.soundPoint) : [-36, -5.7, -.5];
    if (!activeTime || t >= 209) { lastBeat = undefined; return; }
    const horse = (t >= 16 && t < 60) || (t >= 191 && t < 199);
    const beatLength = horse ? 2.75 : t < 16 ? 1.65 : t < 76 ? 5.5 : t < 191 ? 2.8 : 1.5;
    const beat = Math.floor(t / beatLength);
    const token = `${beatLength}:${beat}`;
    if (lastBeat === token) return;
    lastBeat = token;
    if (t >= 60 && t < 76) return;
    const cue = (name, range, level, rate, delay = 0) =>
      play({ name, point: () => ceremonyPoint, range, level }, ceremonyPoint, { kind: 'ceremony', rate, delay });
    if (horse) {
      cue('horse', 53, .58, t >= 191 ? 1.28 : 1.02);
    } else if (t < 16 || (t >= 76 && t < 191) || t >= 199) {
      cue('drum', 64, .47, t >= 199 ? .6 : .76);
      if (t >= 76 && t < 191 && beat % 3 === 0) cue('drum', 59, .25, 1, .15);
      if (t < 16 && beat % 4 === 0) cue('elephant', 47, .28, .92);
      if (t >= 199 && beat % 3 === 0) cue('bells', 53, .34, .88);
    }
  }

  function update(force = false) {
    if (!active || document.hidden || ctx?.state !== 'running') return;
    const now = ctx.currentTime;
    if (!force && now - lastUpdate < .065) return;
    lastUpdate = now;

    const frame = readFrame();
    const mode = frame?.mode;
    const scene = !frame?.eye || mode === 'today' ? 'silent' : mode;
    const changed = scene !== lastScene;
    if (changed) {
      revision++;
      // Keep sources shared by both historical periods through the transition.
      const returnsToPast = lastScene === 'festival' || lastScene === 'glory';
      const staysInPast = scene === 'festival' || scene === 'glory';
      stopVoices(voice => returnsToPast && staysInPast && voice.kind === 'ambient'
        && !voice.def.day && !voice.def.night);
      positions.forEach(source => { source.due = now; source.nearby = false; });
      lastWalk = lastBeat = undefined;
      lastScene = scene;
      nightStart = now;
    }
    if (scene === 'silent') return;

    const { eye, forward, up, moving, floor, timeline, animals } = frame;
    listener = xyz(eye);
    if (ctx.listener.positionX) {
      setCoords(ctx.listener, 'position', listener, now);
      if (forward) setCoords(ctx.listener, 'forward', xyz(forward), now);
      if (up) setCoords(ctx.listener, 'up', xyz(up), now);
    } else {
      ctx.listener.setPosition(...listener);
      if (forward && up) ctx.listener.setOrientation(...xyz(forward), ...xyz(up));
    }

    const interior = isBelur ? roomAt(listener) : 0;
    if (Math.abs(interior - room) > .012) {
      room = interior;
      outside.frequency.setTargetAtTime(14500 * Math.pow(.087, room), now, .17);
      outsideGain.gain.setTargetAtTime(1 - .80 * room, now, .18);
      wet?.gain.setTargetAtTime(.46 * room, now, .2);
    }

    const night = scene === 'festival';
    if (night) ceremony(timeline, now);
    for (const voice of voices) {
      if (voice.kind === 'step' || voice.ending) continue;
      if (voice.kind === 'ceremony' && timeline && !timeline.playing) {
        voice.ending = true;
        voice.source.stop(now + .15);
        voice.gain.gain.setTargetAtTime(0, now, .04);
        continue;
      }
      const point = voice.kind === 'ceremony' ? ceremonyPoint : xyz(animals?.[voice.def.animal] || voice.def.point);
      voice.point = point;
      place(voice.pan, point, now);
      voice.gain.gain.setTargetAtTime(voice.level * (night && voice.def.name === 'crowd' ? .63 : 1) * edge(voice.def.range, distance(listener, point)), now, .18);
    }

    const near = [];
    for (const def of positions) {
      const point = xyz(animals?.[def.animal] || def.point);
      const metres = distance(listener, point);
      const enabled = !(night && def.day) && !(!night && def.night) && !(def.still && timeline?.playing);
      // A little hysteresis avoids rescheduling on every frame along the edge.
      const nearby = enabled && metres < def.range * (def.nearby ? 1 : .92);
      if (nearby && !def.nearby) {
        def.due = Math.max(def.due, now + (def.early ? (changed && night ? 0 : between(.12, 1.05)) : between(.8, 4.2)));
      }
      def.nearby = nearby;
      if (nearby && now >= def.due) near.push({ def, point, level: audibleLevel(def, metres) });
    }
    near.sort((a, b) => b.level - a.level);
    for (const { def, point } of near.slice(0, 2)) {
      def.due = now + between(...def.interval);
      play(def, point, { rate: def.rate || between(.91, 1.09) });
    }

    footsteps(listener, moving, floor, now);
  }

  async function sync() {
    if (!ctx || disposed) return;
    if (!active || document.hidden) {
      revision++;
      stopVoices();
      lastWalk = undefined;
      await ctx.suspend();
      return;
    }
    await ctx.resume();
    if (!active || disposed || document.hidden) return;
    master.gain.setTargetAtTime(preference.volume, ctx.currentTime, .08);
    update();
  }

  async function toggle() {
    try {
      if (!ctx) {
        start();
        // After opt-in, have the first festival cues ready before the scene changes.
        if (!isBelur) for (const name of ['fire', 'drum', 'horse']) decoded(name);
      }
      active = !active;
      preference.muted = !active;
      save();
      syncControls();
      await sync();
    } catch {
      active = false;
      syncControls();
      if (label) label.textContent = 'Try sound again';
    }
  }
  function setVolume() {
    preference.volume = unit(Number(volume.value) / 100);
    save();
    master?.gain.setTargetAtTime(preference.volume, ctx.currentTime, .08);
  }
  function visibility() { sync().catch(() => {}); }

  syncControls();
  // The first page visit always requires a gesture. A prior explicit opt-in can
  // resume after a gesture elsewhere in the viewer on subsequent page loads.
  function resumePreference(event) {
    if (!preference.muted && !active && !button.contains(event.target)) toggle();
  }
  button.addEventListener('click', toggle);
  volume?.addEventListener('input', setVolume);
  document.addEventListener('click', resumePreference, { once: true, capture: true });
  document.addEventListener('visibilitychange', visibility);
  return {
    update,
    dispose() {
      disposed = true;
      revision++;
      button.removeEventListener('click', toggle);
      volume?.removeEventListener('input', setVolume);
      document.removeEventListener('click', resumePreference, true);
      document.removeEventListener('visibilitychange', visibility);
      ctx?.close().catch(() => {});
    },
  };
}

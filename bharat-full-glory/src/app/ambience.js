// Source positions and room boundaries use the local site frame in metres.
// The modern recordings are comparative sound design. See assets/audio/CREDITS.txt.
const asset = name => new URL(`../../assets/audio/${name}.mp3`, import.meta.url);
const preferenceKey = 'bharat-full-glory-sound';
const emitter = (name, point, range, level, interval, extra = {}) =>
  ({ name, point, range, level, interval, ...extra });

const hampi = [
  emitter('crowd', [-83, -6, -7], 63, .48, [8, 15]),
  emitter('crowd', [-38, -6, 13], 56, .40, [9, 17]),
  emitter('horse', [-30.65, -7.4, -5], 42, .53, [11, 22], { animal: 'horse', day: true }),
  emitter('elephant', [-35, -4.8, 7], 39, .34, [22, 42], { animal: 'elephant', day: true }),
  emitter('drum', [-38, -5, 11], 69, .28, [33, 58], { day: true, rate: .74 }),
  emitter('leaves', [-10, 2, -15], 42, .30, [9, 19]),
  emitter('bulbul', [-54, -2, -22], 51, .31, [10, 22], { day: true }),
  emitter('bulbul', [-79, -4, 84], 43, .24, [13, 22], { day: true }),
  emitter('water', [-76, -10, 82], 22, .39, [6, 14]),
  emitter('fire', [-31, -5, 10], 20, .30, [5, 12], { night: true }),
  emitter('drum', [-38, -5, 11], 69, .38, [7, 14], { night: true, still: true, rate: .71 }),
  emitter('fire', [-11.5, 1, -4], 18, .25, [6, 14], { night: true }),
  emitter('bells', [-33, -5, 13], 43, .24, [24, 43], { night: true }),
];

const belur = [
  emitter('crowd', [105, 1, -7], 52, .40, [8, 16]),
  emitter('crowd', [84, .8, 7], 37, .29, [13, 23]),
  emitter('cow', [119, .6, 11], 40, .36, [17, 34]),
  emitter('bulbul', [86, 4, -13], 51, .40, [9, 17]),
  emitter('bulbul', [49, 5, -12], 48, .31, [9, 19]),
  emitter('leaves', [48, 4, -12], 37, .30, [9, 18]),
  emitter('leaves', [9, 4.5, 17], 39, .27, [10, 20]),
  emitter('bells', [36.8, 2.2, 12], 45, .47, [18, 36]),
  emitter('water', [65, -.9, -27], 17, .25, [9, 17]),
];

const xyz = point => Array.isArray(point) ? point : [point.x, point.y, point.z];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const between = (min, max) => min + (max - min) * Math.random();
const unit = n => Math.max(0, Math.min(1, n));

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
  const positions = (isBelur ? belur : hampi).map((source, i) => ({ ...source, due: .2 + i * .18 }));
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

  function stopVoices(kind) {
    for (const voice of voices) {
      if (kind && voice.kind !== kind) continue;
      const now = ctx.currentTime;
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
    if ([...voices].some(voice => voice.def === def && def.interval)) return;
    if (voices.size >= voiceLimit) {
      // Keep nearby Foley and ceremony events ahead of a distant ambience bed.
      const priority = voice => (voice.kind === 'step' ? 0 : distance(listener, voice.point) / voice.def.level);
      const quiet = [...voices].filter(voice => !voice.ending).sort((a, b) => priority(b) - priority(a))[0];
      if (!quiet || (kind === 'ambient' && priority(quiet) <= distance(listener, fixed) / def.level)) return;
      quiet.ending = true;
      quiet.source.stop(now + .08);
      quiet.gain.gain.setTargetAtTime(0, now, .018);
      // Keep the overlap bounded while a voice is fading out.
      if (voices.size > voiceLimit) return;
    }

    const source = ctx.createBufferSource();
    source.buffer = audio;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    let pan;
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
      pan.refDistance = Math.max(1, def.range * .16);
      pan.maxDistance = def.range;
      pan.rolloffFactor = 1.35;
      if (pan.positionX) {
        [pan.positionX, pan.positionY, pan.positionZ].forEach((param, i) => { param.value = fixed[i]; });
      } else pan.setPosition(...fixed);
      source.connect(gain).connect(pan).connect(kind === 'ambient' ? outside : master);
      gain.gain.value = def.level * unit((def.range - distance(listener, fixed)) / (def.range * .3));
    }

    const voice = { source, gain, pan, kind, def, point: fixed };
    voices.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan?.disconnect();
      voices.delete(voice);
    };
    const offset = def.offset || 0;
    source.start(at, offset, Math.min(def.length || audio.duration, audio.duration - offset));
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

  function update() {
    if (!active || document.hidden || ctx?.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastUpdate < .065) return;
    lastUpdate = now;

    const frame = readFrame();
    const mode = frame?.mode;
    const scene = !frame?.eye || mode === 'today' ? 'silent' : mode;
    if (scene !== lastScene) {
      revision++;
      stopVoices();
      positions.forEach((emitter, i) => { emitter.due = now + .08 + i * .16; });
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
      outsideGain.gain.setTargetAtTime(1 - .67 * room, now, .18);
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
      voice.gain.gain.setTargetAtTime(voice.def.level * unit((voice.def.range - distance(listener, point)) / (voice.def.range * .3)), now, .18);
    }

    const near = positions
      .filter(def => !(night && def.day) && !(!night && def.night) && !(def.still && timeline?.playing))
      .map(def => ({ def, point: xyz(animals?.[def.animal] || def.point) }))
      .filter(({ def, point }) => now >= def.due && distance(listener, point) < def.range)
      .sort((a, b) => distance(listener, a.point) / a.def.level - distance(listener, b.point) / b.def.level);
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
      if (!ctx) start();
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

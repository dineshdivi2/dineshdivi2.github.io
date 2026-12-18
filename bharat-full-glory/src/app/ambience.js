// Original, non-documentary sound design. All voices are synthesized locally.
// The static court and the procession have separate positions. The breeze
// stays diffuse, even as the listener turns towards an individual sound.
export function ambience(locate, timeline) {
  const button = document.querySelector('#sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { button.hidden = true; return; }
  const belur = document.title.includes('Belur');
  let ctx, mix, court, procession, airBuffer, breeze, timer, active = false;
  let nextWind = 0, nextBird = 3, nextBell = 0, nextFire = 0;
  let lastStep, lastTime, lastMode;

  function spatialBus() {
    const input = ctx.createGain(), filter = ctx.createBiquadFilter();
    input.connect(filter);
    const pan = ctx.createStereoPanner?.();
    if (pan) filter.connect(pan).connect(mix);
    else filter.connect(mix);
    let previousDistance, previousPan, wasAudible;
    return {
      input,
      place(pos, audible = true) {
        const t = ctx.currentTime, distance = pos?.distance ?? 0;
        const bearing = pos?.pan || 0;
        if (wasAudible === audible && Math.abs(distance - previousDistance) < .05 &&
          Math.abs(bearing - previousPan) < .002) return;
        previousDistance = distance;
        previousPan = bearing;
        wasAudible = audible;
        pan?.pan.setTargetAtTime(bearing * .9, t, .065);
        filter.frequency.setTargetAtTime(1100 + 11800 / (1 + distance / 19), t, .1);
        input.gain.setTargetAtTime(audible ? 1 / (1 + distance / 32) : 0, t, .07);
      },
    };
  }

  function start() {
    ctx = new Audio();
    mix = ctx.createGain();
    mix.gain.value = 0;
    mix.connect(ctx.destination);
    court = spatialBus();
    procession = spatialBus();
    airBuffer = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate);
    const data = airBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (.72 + .25 * Math.sin(i * Math.PI * 2 / data.length));
    const air = ctx.createBufferSource();
    air.buffer = airBuffer;
    air.loop = true;
    breeze = ctx.createBiquadFilter();
    breeze.frequency.value = 650;
    air.connect(breeze).connect(mix);
    air.start();
  }

  function envelope(bus, t, length, level, attack) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    gain.connect(bus.input);
    return gain;
  }

  function voice(hz, end, length, level, delay = 0, bus = court) {
    const t = ctx.currentTime + delay, tone = ctx.createOscillator();
    tone.frequency.setValueAtTime(hz, t);
    tone.frequency.exponentialRampToValueAtTime(end, t + length * .65);
    tone.connect(envelope(bus, t, length, level, .007));
    tone.start(t);
    tone.stop(t + length);
  }

  function rustle(bus, hz, length, level, delay = 0) {
    const noise = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    const t = ctx.currentTime + delay;
    noise.buffer = airBuffer;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    noise.connect(filter).connect(envelope(bus, t, length, level, .003));
    noise.start(t, Math.random() * 6, length);
  }

  // Drive impacts from scene time. Never replay the intervening beats on
  // seek, frame stalls or loop restart. A paused scene retains its background sounds.
  function ceremony(t) {
    const horse = (t >= 16 && t < 60) || (t >= 191 && t < 199);
    const step = Math.floor(t * (horse ? (t < 60 ? 3 : 5.8) : t < 16 ? 2.5 : t < 199 ? 2.6 : 1.3));
    if (step === lastStep && t >= lastTime) return;
    lastStep = step;
    lastTime = t;
    if (t < 16) {
      if (step % 4 === 0) voice(151, 70, .58, .51, 0, procession);
      if (step % 8 === 3 || step % 8 === 6) voice(205, 145, .26, .24, 0, procession);
      if (t >= 6) rustle(procession, 520, .32, .33);
    } else if (horse) {
      const pitch = 325 + 47 * Math.random();
      for (const delay of [0, .035 + .025 * Math.random()]) {
        voice(pitch, pitch * .5, .124, delay ? .12 : .23, delay, procession);
        rustle(procession, 1800, .086, .42, delay);
      }
    } else if (t >= 64 && t < 191) {
      rustle(procession, 630 + 210 * Math.random(), .23, .31);
      if (t >= 76) rustle(procession, 1900, .19, .13, .105);
      if (t >= 76 && step % 9 === 0) voice(1680, 1677, .56, .039, 0, procession);
    } else if (t >= 199 && t < 205) {
      voice(98, 48, .48, .36, 0, procession);
      rustle(procession, 295, .35, .55);
    }
  }

  function tick() {
    const mode = document.querySelector('[aria-checked="true"][data-mode]')?.dataset.mode;
    const night = mode === 'festival', moving = night && timeline?.playing;
    const now = ctx.currentTime;
    if (mode !== lastMode) {
      nextBell = now;
      lastStep = undefined;
      lastMode = mode;
    }
    court.place(locate?.());
    procession.place(moving ? locate?.(timeline.soundPoint) : null, !!moving);
    if (moving) ceremony(timeline.time);
    if (now >= nextWind) {
      breeze.frequency.setTargetAtTime((night ? 370 : 670) + Math.random() * 230, now, .75);
      nextWind = now + .85;
    }
    if (!night && now >= nextBird) {
      const f = 1650 + Math.random() * 550;
      voice(f, f * 1.35, .19, .047);
      voice(f * 1.2, f * .85, .27, .04, .21);
      nextBird = now + 5 + Math.random() * 8;
    }
    if (mode !== 'today' && now >= nextBell) {
      const base = belur ? 526 : 392;
      [1, 2.02, 2.73, 4.11].forEach((r, i) => voice(base * r, base * r, 5 / (1 + i * .55), .19 / (1 + i)));
      nextBell = now + (belur ? 13 : 19) + Math.random() * 7;
    }
    if (night && now >= nextFire) {
      // Quiet rush under occasional sharp flambeau crackles.
      rustle(court, 630 + Math.random() * 320, .32, .09);
      if (Math.random() < .64) rustle(court, 1900 + Math.random() * 1300, .07, .14, .065);
      nextFire = now + .45 + Math.random() * 1.7;
    }
  }

  async function sync() {
    clearInterval(timer);
    if (!ctx) return;
    if (!active || document.hidden) { await ctx.suspend(); return; }
    await ctx.resume();
    if (!active || document.hidden) return;
    clearInterval(timer);
    mix.gain.setTargetAtTime(.16, ctx.currentTime, .08);
    tick();
    timer = setInterval(tick, 65);
  }
  button.onclick = async () => {
    try {
      if (!ctx) start();
      active = !active;
      await sync();
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('span').textContent = active ? 'Sound on' : 'Sound off';
    } catch { active = false; button.disabled = true; button.querySelector('span').textContent = 'Unavailable'; }
  };
  document.addEventListener('visibilitychange', sync);
}

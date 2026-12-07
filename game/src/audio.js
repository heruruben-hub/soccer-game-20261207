// All sound is synthesised live with WebAudio: boot on ball, fence
// rattles, the referee's whistle and a little rooftop crowd that swells
// when a goal goes in. No audio files, nothing loaded.

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    startCrowd();
    return true;
  }

  function noiseBuffer(seconds) {
    const buf = ctx.createBuffer(1, Math.max(1, (ctx.sampleRate * seconds) | 0), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startCrowd() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2.5);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    filter.Q.value = 0.45;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.028;
    src.connect(filter).connect(crowdGain).connect(master);
    src.start();
  }

  function thump(freq, dur, gain, type = 'sine') {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function hiss(dur, gain, freq) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(master);
    src.start();
  }

  function whistle(blasts) {
    if (!ctx) return;
    for (let i = 0; i < blasts; i++) {
      const t0 = ctx.currentTime + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const warble = ctx.createOscillator();
      const warbleGain = ctx.createGain();
      warble.frequency.value = 42;
      warbleGain.gain.value = 260;
      warble.connect(warbleGain).connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.02);
      g.gain.setValueAtTime(0.055, t0 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      osc.connect(g).connect(master);
      osc.start(t0); osc.stop(t0 + 0.2);
      warble.start(t0); warble.stop(t0 + 0.2);
    }
  }

  function crowdSwell(big) {
    if (!ctx || !crowdGain) return;
    const t = ctx.currentTime;
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
    crowdGain.gain.linearRampToValueAtTime(big ? 0.24 : 0.1, t + 0.14);
    crowdGain.gain.exponentialRampToValueAtTime(0.028, t + (big ? 3.2 : 1.4));
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    get muted() { return muted; },
    play(event) {
      if (!ctx) return;
      switch (event.type) {
        case 'pass': thump(150, 0.1, 0.16); break;
        case 'shot': thump(95, 0.2, 0.34); hiss(0.12, 0.05, 1800); break;
        case 'pickup': thump(210, 0.06, 0.07); break;
        case 'catch': thump(180, 0.09, 0.12); crowdSwell(false); break;
        case 'block': thump(120, 0.12, 0.2); break;
        case 'tackle': hiss(0.18, 0.09, 900); thump(110, 0.12, 0.18); break;
        case 'slide': hiss(0.16, 0.05, 700); break;
        case 'fence': thump(320, 0.07, 0.05, 'triangle'); break;
        case 'bounce': thump(140, 0.07, 0.08); break;
        case 'goal': whistle(1); crowdSwell(true); thump(392, 0.5, 0.12, 'triangle'); break;
        case 'kickoff': whistle(1); break;
        case 'fulltime': whistle(3); crowdSwell(true); break;
      }
    },
  };
}

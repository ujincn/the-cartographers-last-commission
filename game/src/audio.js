// audio.js — every sound the room makes, synthesised as it is played with WebAudio: the click of a
// thing being touched, the thunk of a lock that refuses, the ratchet of a dial, the grind of a
// ring, the notes of a lock coming undone, the groan of the door. Oscillators and one fixed noise
// buffer; nothing is loaded and nothing is random. The AudioContext is created on the first click
// or key (browsers insist on a gesture), and every call before that is quietly ignored.

const MASTER = 0.55;

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;

  /** Call from a user gesture: creates the context the first time and wakes it when suspended. */
  function unlock() {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function running() {
    return ctx !== null && ctx.state === 'running';
  }

  /** One second of white noise of fixed content, from an LCG: the only "randomness", and it never is. */
  function noiseBuffer() {
    if (noise) return noise;
    const length = 44100;
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 0x9e3779b9 | 0;
    for (let i = 0; i < length; i += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      data[i] = ((seed >>> 9) & 0xffff) / 32768 - 1;
    }
    return noise;
  }

  function envelope(gainNode, at, attack, hold, release, peak) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, at);
    g.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    g.setValueAtTime(Math.max(0.0002, peak), at + attack + hold);
    g.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  }

  /** A single oscillator with a plucked envelope; `to` slides the pitch, `filter` dulls it. */
  function tone({ freq, to = null, type = 'sine', at = 0, attack = 0.004, hold = 0.02, release = 0.12, gain = 0.15, filter = null }) {
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + attack + hold + release);
    const g = ctx.createGain();
    envelope(g, t0, attack, hold, release, gain);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass';
      f.frequency.value = filter.freq;
      f.Q.value = filter.q ?? 1;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + attack + hold + release + 0.05);
  }

  /** A burst of the noise buffer through a filter: hiss, ratchet, grit. */
  function hiss({ at = 0, attack = 0.002, hold = 0.01, release = 0.08, gain = 0.1, freq = 1800, q = 0.8, type = 'bandpass' }) {
    const t0 = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    envelope(g, t0, attack, hold, release, gain);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + attack + hold + release + 0.05);
  }

  const SOUNDS = {
    /** A thing touched that has no lock: a dry tick. */
    click() {
      tone({ freq: 1400, to: 900, type: 'triangle', release: 0.05, gain: 0.08 });
      hiss({ freq: 2600, release: 0.04, gain: 0.05 });
    },
    /** A panel coming up, and going away. */
    open() {
      tone({ freq: 392, to: 523, type: 'sine', release: 0.14, gain: 0.07 });
    },
    close() {
      tone({ freq: 523, to: 392, type: 'sine', release: 0.12, gain: 0.06 });
    },
    /** Something picked up: two small bright notes. */
    pick() {
      tone({ freq: 659, type: 'triangle', release: 0.1, gain: 0.1 });
      tone({ freq: 988, type: 'triangle', at: 0.07, release: 0.16, gain: 0.1 });
    },
    /** One step of a brass dial: a ratchet. */
    dial() {
      hiss({ freq: 3200, release: 0.035, gain: 0.12 });
      tone({ freq: 210, to: 160, type: 'square', release: 0.05, gain: 0.05 });
    },
    /** One step of a stone-heavy ring: a grind and a low knock. */
    ring() {
      hiss({ freq: 420, q: 1.4, type: 'lowpass', attack: 0.01, hold: 0.06, release: 0.16, gain: 0.2 });
      tone({ freq: 96, to: 72, type: 'sawtooth', hold: 0.05, release: 0.18, gain: 0.07, filter: { freq: 320 } });
    },
    /** One key of the keypad. */
    key() {
      tone({ freq: 880, type: 'sine', release: 0.06, gain: 0.09 });
      tone({ freq: 1760, type: 'sine', release: 0.04, gain: 0.03 });
    },
    /** A lock that refuses: a low knock with grit in it. */
    thunk() {
      tone({ freq: 120, to: 60, type: 'sine', hold: 0.03, release: 0.22, gain: 0.3 });
      hiss({ freq: 240, type: 'lowpass', release: 0.12, gain: 0.18 });
    },
    /** A lock coming undone: a bright triad, one note after another, over a tiny click. */
    unlock() {
      [659, 880, 1319].forEach((f, i) => {
        tone({ freq: f, type: 'sine', at: i * 0.075, hold: 0.04, release: 0.35, gain: 0.12 });
        tone({ freq: f * 2, type: 'triangle', at: i * 0.075, release: 0.2, gain: 0.03 });
      });
      hiss({ freq: 2800, release: 0.05, gain: 0.06 });
    },
    /** The crank turning: six ratchet clicks, then a spring letting go. */
    crank() {
      for (let i = 0; i < 6; i += 1) {
        hiss({ at: i * 0.11, freq: 2200, release: 0.04, gain: 0.1 });
        tone({ at: i * 0.11, freq: 180, to: 140, type: 'square', release: 0.06, gain: 0.05 });
      }
      tone({ at: 0.72, freq: 330, to: 440, type: 'triangle', release: 0.2, gain: 0.1 });
    },
    /** The door: a long low groan on its hinges, then the thud of it coming to rest. */
    door() {
      tone({ freq: 58, to: 74, type: 'sawtooth', attack: 0.08, hold: 0.5, release: 0.6, gain: 0.16, filter: { freq: 260, q: 2 } });
      hiss({ attack: 0.1, hold: 0.4, release: 0.5, freq: 600, type: 'lowpass', gain: 0.08 });
      tone({ at: 1.0, freq: 70, to: 40, type: 'sine', release: 0.4, gain: 0.25 });
    },
    /** The end: five notes up the scale, ringing out, with a breath of air above them. */
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => {
        tone({ freq: f, type: 'sine', at: i * 0.14, hold: 0.1, release: 0.9, gain: 0.12 });
        tone({ freq: f / 2, type: 'triangle', at: i * 0.14, hold: 0.1, release: 0.7, gain: 0.05 });
      });
      hiss({ at: 0.7, freq: 5000, attack: 0.3, hold: 0.2, release: 1.2, gain: 0.03 });
    },
  };

  /** Plays a named sound; a name that does not exist, or a context that is not running, is ignored. */
  function play(name) {
    if (!running()) return;
    const sound = SOUNDS[name];
    if (sound) sound();
  }

  return { unlock, play, running };
}

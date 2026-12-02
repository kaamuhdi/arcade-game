// All sound is synthesised with WebAudio — oscillators and filtered noise, no audio
// files. The context is created on the first user gesture (browsers block sound
// before that) and every call is guarded, so a headless run or a muted tab never
// breaks the game.

export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;

  /** A tiny menu arpeggio: C – E – G – B, slow, dreamy, looping. */
  const MENU_NOTES = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25];

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** Resume the context after a gesture; call from any key or pointer handler. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ensure() || context.state !== 'running') return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure() || context.state !== 'running') return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock,

    /** A catch blip that climbs in pitch with the combo — the streak you can hear. */
    catch(combo) {
      const base = 660 + Math.min(combo, 20) * 18;
      tone(base, 0.09, 'sine', 0.5);
      tone(base * 1.5, 0.12, 'sine', 0.3, 0.03);
    },

    /** Gold shard: a quick bright arpeggio. */
    gold() {
      tone(880, 0.1, 'triangle', 0.5);
      tone(1108.7, 0.1, 'triangle', 0.45, 0.06);
      tone(1318.5, 0.16, 'triangle', 0.45, 0.12);
    },

    /** Asteroid hit: a low thud of noise plus a falling tone. */
    hit() {
      noise(0.25, 0.6, 900);
      tone(160, 0.3, 'sawtooth', 0.4, 0, 55);
    },

    /** Wave up: a rising two-note fanfare. */
    waveUp() {
      tone(523.25, 0.12, 'square', 0.25);
      tone(783.99, 0.22, 'square', 0.25, 0.1);
    },

    /** Bonus comet: a shimmering chime. */
    comet() {
      tone(1046.5, 0.14, 'sine', 0.5);
      tone(1568, 0.2, 'sine', 0.4, 0.07);
      tone(2093, 0.28, 'sine', 0.3, 0.14);
    },

    /** Game over: four notes falling away. */
    gameOver() {
      tone(392, 0.22, 'triangle', 0.45);
      tone(311.13, 0.22, 'triangle', 0.45, 0.18);
      tone(233.08, 0.22, 'triangle', 0.45, 0.36);
      tone(155.56, 0.5, 'triangle', 0.45, 0.54);
    },

    /** Start the quiet menu arpeggio; safe to call twice. */
    startMusic() {
      if (!ensure() || musicTimer !== null) return;
      musicStep = 0;
      musicTimer = window.setInterval(() => {
        if (context.state !== 'running') return;
        const note = MENU_NOTES[musicStep % MENU_NOTES.length];
        musicStep += 1;
        tone(note, 0.5, 'sine', 0.12);
      }, 340);
    },

    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}

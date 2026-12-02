// Starfall Salvage — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const DRONE = {
  width: 84,
  height: 30,
  speed: 640,
  /** Seconds of flashing protection after an asteroid hit. */
  invulnerable: 1.6,
  /** How far above the ground the drone hovers. */
  hover: 8,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Catches needed to finish a wave and climb to the next one. */
export const CATCHES_PER_WAVE = 25;
/** The last wave: speeds and spawn rates stop growing there. */
export const MAX_WAVE = 12;

/** A plain star shard: the bread and butter of the score. */
export const SHARD = {
  size: 26,
  speed: 205,
  speedPerWave: 16,
  speedJitter: 55,
  interval: 0.7,
  intervalScale: 0.9,
  minInterval: 0.3,
  points: 10,
};

/** A gold shard: rare, fast, zigzags — worth five plain shards. */
export const GOLD = {
  size: 26,
  speed: 315,
  speedPerWave: 18,
  speedJitter: 40,
  /** Chance each new shard spawn is gold instead of plain. */
  chance: 0.12,
  points: 50,
  /** Sideways swing of the zigzag, in pixels. */
  sway: 90,
};

/** An asteroid: touch one and a life is gone. */
export const ASTEROID = {
  minSize: 34,
  maxSize: 58,
  speed: 235,
  speedPerWave: 18,
  speedJitter: 70,
  interval: 1.4,
  intervalScale: 0.88,
  minInterval: 0.34,
};

/** A bonus comet: sweeps across low over the drone. Catch it for a big payout. */
export const COMET = {
  size: 30,
  speed: 430,
  points: 250,
  /** How low it flies: a band just above the drone. */
  minY: 520,
  maxY: 600,
};

/** Combo multiplier tiers: [catches in a row, multiplier]. */
export const COMBO_TIERS = [
  [0, 1],
  [5, 2],
  [10, 3],
  [20, 5],
];

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 80;

export const PALETTE = {
  backdrop: '#070a1c',
  skyTop: '#0b1030',
  skyBottom: '#1a0f38',
  nebulaA: '#3b1d5e',
  nebulaB: '#0e3a5c',
  ground: '#241a3d',
  groundEdge: '#4a2f6e',
  droneBody: '#ffb020',
  droneTrim: '#2b2f3a',
  droneLight: '#57e6ff',
  droneGlass: '#bfefff',
  shard: '#57e6ff',
  shardCore: '#eafcff',
  gold: '#ffd34d',
  goldCore: '#fff6d8',
  asteroid: '#8a8f9e',
  asteroidDark: '#5c6170',
  asteroidCrack: '#ff7a3c',
  comet: '#ffe9a8',
  particle: '#9be8ff',
  panel: '#141a30',
  text: '#f2f4fa',
  muted: '#9aa3bd',
  danger: '#ff5d5d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-salvage.best';

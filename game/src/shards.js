// The things that fall (and one that sweeps across): star shards, gold shards,
// asteroids and the bonus comet. This module owns the faller pool: spawning with the
// wave's pattern, moving each one, and telling the world what it is. It knows nothing
// about score or lives — the world decides what a catch or a hit means.

import { ASTEROID, COMET, FIELD, GOLD, MAX_WAVE, POOL_SIZE, SHARD } from './config.js';

export const KIND_SHARD = 0;
export const KIND_GOLD = 1;
export const KIND_ASTEROID = 2;
export const KIND_COMET = 3;

/** A faller's shape, set once when it spawns. */
function makeFaller() {
  return {
    active: false,
    kind: KIND_SHARD,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    speed: 0,
    /** Horizontal drift for zigzag gold shards (pixels per second at the sway's peak). */
    drift: 0,
    /** Phase of the zigzag, in radians. */
    phase: 0,
    /** For comets: -1 enters from the right, 1 from the left. */
    sweep: 1,
    /** Base y for a comet's bob; for asteroids, the seed of its jagged outline. */
    seed: 0,
  };
}

export function createFallers(random) {
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) items.push(makeFaller());

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  /** How fast things fall at this wave; gold zigzags from wave 3, bursts from wave 5. */
  function waveSpeed(base, perWave, wave) {
    return base + perWave * (Math.min(wave, MAX_WAVE) - 1);
  }

  function spawnShard(wave) {
    const item = freeItem();
    if (item === null) return;
    const gold = random() < GOLD.chance;
    item.active = true;
    item.kind = gold ? KIND_GOLD : KIND_SHARD;
    item.width = SHARD.size;
    item.height = SHARD.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    if (gold) {
      item.speed = waveSpeed(GOLD.speed, GOLD.speedPerWave, wave) + random() * GOLD.speedJitter;
      // Zigzag only once the waves get going; early gold falls straight.
      item.drift = wave >= 3 ? GOLD.sway * (0.7 + random() * 0.6) : 0;
      item.phase = random() * Math.PI * 2;
    } else {
      item.speed = waveSpeed(SHARD.speed, SHARD.speedPerWave, wave) + random() * SHARD.speedJitter;
      item.drift = 0;
      item.phase = 0;
    }
  }

  function spawnAsteroid(wave) {
    const item = freeItem();
    if (item === null) return;
    const size = ASTEROID.minSize + random() * (ASTEROID.maxSize - ASTEROID.minSize);
    item.active = true;
    item.kind = KIND_ASTEROID;
    item.width = size;
    item.height = size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = waveSpeed(ASTEROID.speed, ASTEROID.speedPerWave, wave) + random() * ASTEROID.speedJitter;
    item.drift = 0;
    item.phase = 0;
    // A jagged outline: 8 radii around the rock, fixed per asteroid.
    item.seed = random() * 1000;
  }

  /** A bonus comet sweeps in low from one side whenever a wave begins. */
  function spawnComet() {
    const item = freeItem();
    if (item === null) return;
    const fromLeft = random() < 0.5;
    item.active = true;
    item.kind = KIND_COMET;
    item.width = COMET.size;
    item.height = COMET.size;
    item.sweep = fromLeft ? 1 : -1;
    item.x = fromLeft ? -item.width : FIELD.width;
    item.y = COMET.minY + random() * (COMET.maxY - COMET.minY);
    item.seed = item.y;
    item.speed = COMET.speed;
    item.drift = 0;
    item.phase = 0;
  }

  /**
   * Move every active faller one step. Returns the fallers whose motion the caller
   * must resolve (they all move the same way; the world handles the consequences).
   */
  function update(dt, elapsed) {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_COMET) {
        item.x += item.sweep * item.speed * dt;
        // A gentle bob as it crosses, so it reads as flying, not sliding.
        item.y = item.seed + Math.sin(elapsed * 5 + item.phase) * 14;
        if (item.x < -item.width - 40 || item.x > FIELD.width + 40) item.active = false;
      } else {
        item.y += item.speed * dt;
        if (item.kind === KIND_GOLD && item.drift !== 0) {
          item.x += Math.cos(item.phase + (item.y / 90) * Math.PI) * item.drift * dt;
          if (item.x < 0) item.x = 0;
          if (item.x > FIELD.width - item.width) item.x = FIELD.width - item.width;
        }
      }
    }
  }

  return { items, spawnShard, spawnAsteroid, spawnComet, update };
}

/** Seconds between shard spawns at this wave. */
export function shardInterval(wave) {
  return Math.max(SHARD.minInterval, SHARD.interval * SHARD.intervalScale ** (Math.min(wave, MAX_WAVE) - 1));
}

/** Seconds between asteroid spawns at this wave. */
export function asteroidInterval(wave) {
  return Math.max(ASTEROID.minInterval, ASTEROID.interval * ASTEROID.intervalScale ** (Math.min(wave, MAX_WAVE) - 1));
}

/**
 * Wave 5 and up: shards sometimes arrive in a burst of three close together instead
 * of one at a time — the readable escalation the later waves are built on.
 */
export function burstCount(wave, random) {
  if (wave < 5) return 1;
  return random() < 0.3 ? 3 : 1;
}

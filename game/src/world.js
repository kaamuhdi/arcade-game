// The game's rules and state, with no drawing and no browser in it: the salvage
// drone, the pool of falling shards and asteroids, spawning, collisions, score,
// combo, lives and waves. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react (sound, shake, announcements) without the
// world knowing about screens or sound. Nothing here allocates after createWorld
// returns, except the short-lived particle and floater lists it reuses.

import { DRONE, FIELD, LIVES, PALETTE, SHARD } from './config.js';
import { asteroidInterval, burstCount, createFallers, KIND_ASTEROID, KIND_COMET, KIND_GOLD, KIND_SHARD, shardInterval } from './shards.js';
import { catchBox, moveDrone, overlaps } from './physics.js';
import { checkWave, createScoring, onCatch, onComet, onHit, onMiss } from './scoring.js';

export const EVENT_CATCH = 1;
export const EVENT_GOLD = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_COMET = 32;

const MAX_PARTICLES = 160;
const MAX_FLOATERS = 24;

function makeParticle() {
  return { x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, color: PALETTE.particle, size: 2 };
}

function makeFloater() {
  return { x: 0, y: 0, text: '', life: 0, maxLife: 0, color: PALETTE.text, big: false };
}

export function createWorld(random) {
  const drone = {
    x: (FIELD.width - DRONE.width) / 2,
    y: FIELD.groundY - DRONE.height - DRONE.hover,
    width: DRONE.width,
    height: DRONE.height,
    invulnerable: 0,
  };
  const fallers = createFallers(random);
  const scoring = createScoring();
  const particles = [];
  for (let index = 0; index < MAX_PARTICLES; index += 1) particles.push(makeParticle());
  const floaters = [];
  for (let index = 0; index < MAX_FLOATERS; index += 1) floaters.push(makeFloater());

  const state = {
    drone,
    fallers,
    scoring,
    particles,
    floaters,
    elapsed: 0,
    shake: 0,
    shardTimer: 0,
    asteroidTimer: 0,
    /** How many of the current burst are still to spawn. */
    burstLeft: 0,
  };

  function reset() {
    drone.x = (FIELD.width - drone.width) / 2;
    drone.invulnerable = 0;
    for (const item of fallers.items) item.active = false;
    scoring.score = 0;
    scoring.lives = LIVES;
    scoring.wave = 1;
    scoring.combo = 0;
    scoring.waveCatches = 0;
    scoring.caught = 0;
    scoring.bestCombo = 0;
    for (const p of particles) p.life = 0;
    for (const f of floaters) f.life = 0;
    state.elapsed = 0;
    state.shake = 0;
    state.shardTimer = SHARD.interval;
    state.asteroidTimer = 1.6;
    state.burstLeft = 0;
  }

  function burst(x, y, color, count, speed) {
    let placed = 0;
    for (const p of particles) {
      if (placed >= count) break;
      if (p.life > 0) continue;
      const angle = random() * Math.PI * 2;
      const power = speed * (0.4 + random() * 0.8);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * power;
      p.vy = Math.sin(angle) * power - 40;
      p.maxLife = 0.5 + random() * 0.4;
      p.life = p.maxLife;
      p.color = color;
      p.size = 2 + random() * 3;
      placed += 1;
    }
  }

  function floatText(x, y, text, color, big) {
    for (const f of floaters) {
      if (f.life > 0) continue;
      f.x = x;
      f.y = y;
      f.text = text;
      f.color = color;
      f.big = big;
      f.maxLife = 1.1;
      f.life = f.maxLife;
      return;
    }
  }

  function stepParticles(dt) {
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    for (const f of floaters) {
      if (f.life <= 0) continue;
      f.life -= dt;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right); `pointerX` and
   * `pointerHeld` steer by mouse or touch when set. With `harmless` set (the title
   * screen's backdrop) things fall but nothing touches the drone and nothing scores.
   */
  function step(dt, direction, pointerX, pointerHeld, harmless) {
    let events = 0;
    state.elapsed += dt;

    moveDrone(drone, dt, direction, pointerX, pointerHeld);
    stepParticles(dt);

    // Spawning: shards on their timer (sometimes a burst from wave 5), asteroids on theirs.
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      if (state.burstLeft <= 0) state.burstLeft = burstCount(scoring.wave, random);
      fallers.spawnShard(scoring.wave);
      state.burstLeft -= 1;
      state.shardTimer += state.burstLeft > 0 ? 0.09 : shardInterval(scoring.wave);
    }
    state.asteroidTimer -= dt;
    if (state.asteroidTimer <= 0) {
      fallers.spawnAsteroid(scoring.wave);
      state.asteroidTimer += asteroidInterval(scoring.wave);
    }

    fallers.update(dt, state.elapsed);

    const box = catchBox(drone);
    for (const item of fallers.items) {
      if (!item.active) continue;
      if (item.kind === KIND_COMET) {
        if (!harmless && overlaps(item, box)) {
          item.active = false;
          const result = onComet(scoring);
          burst(item.x + item.width / 2, item.y + item.height / 2, PALETTE.gold, 22, 260);
          floatText(
            item.x + item.width / 2,
            item.y - 10,
            result.restored ? `COMET +${result.points}  ·  +1 LIFE` : `COMET +${result.points}`,
            PALETTE.gold,
            true,
          );
          events |= EVENT_COMET;
        }
        continue;
      }
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (!harmless && item.kind !== KIND_ASTEROID) onMiss(scoring);
        continue;
      }
      if (harmless || !overlaps(item, box)) continue;
      if (item.kind === KIND_SHARD || item.kind === KIND_GOLD) {
        const gold = item.kind === KIND_GOLD;
        item.active = false;
        const points = onCatch(scoring, gold);
        burst(item.x + item.width / 2, item.y + item.height / 2, gold ? PALETTE.gold : PALETTE.shard, gold ? 18 : 10, 200);
        floatText(
          item.x + item.width / 2,
          item.y - 8,
          `+${points}`,
          gold ? PALETTE.gold : PALETTE.shard,
          gold,
        );
        events |= gold ? EVENT_GOLD : EVENT_CATCH;
        if (checkWave(scoring)) {
          fallers.spawnComet();
          events |= EVENT_WAVE;
        }
      } else if (item.kind === KIND_ASTEROID && drone.invulnerable === 0 && overlaps(item, drone)) {
        item.active = false;
        burst(drone.x + drone.width / 2, drone.y + drone.height / 2, PALETTE.danger, 26, 320);
        state.shake = 9;
        drone.invulnerable = DRONE.invulnerable;
        if (onHit(scoring)) {
          events |= EVENT_OVER;
          break;
        }
        events |= EVENT_HIT;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}

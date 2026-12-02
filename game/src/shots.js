// The screenshot scenes behind ?shot=start|play|bonus|gameover. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (look ahead each way the drone could move, keep clear of
// asteroids, chase the lowest shard — and the comet when one sweeps in), so the
// frame is what a short game really looks like and the same seed always gives the
// same frame.

import { DRONE, FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { KIND_ASTEROID, KIND_COMET, KIND_GOLD, KIND_SHARD } from './shards.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const BONUS_SECONDS = 90;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play
 * scene's pilot looks well ahead and keeps all its lives; the game-over scene's
 * looks only a moment ahead, so it is caught out once the rocks speed up, as a
 * hurried player is.
 */
const HORIZON_PLAY = 1.1;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the drone and an asteroid. */
const MARGIN = 22;

/** Seconds until moving in `direction` (-1, 0, 1) runs the drone into an asteroid; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const drone = state.drone;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - drone.width, Math.max(0, drone.x + direction * DRONE.speed * t));
    for (const item of state.fallers.items) {
      if (!item.active || item.kind !== KIND_ASTEROID) continue;
      const y = item.y + item.speed * t;
      if (y + item.height > drone.y && y < drone.y + drone.height && item.x < x + drone.width + MARGIN && item.x + item.width > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/**
 * Of the safe ways to move, the one toward the lowest shard (or the comet when one
 * is sweeping in low and `chaseComet` is set); else the one that is hit last.
 * With `reckless` set the pilot chases the lowest shard and never dodges — a
 * hurried player, used for the game-over scene so it actually ends.
 */
function autopilot(state, horizon, chaseComet = true, reckless = false) {
  const drone = state.drone;
  let target = null;
  for (const item of state.fallers.items) {
    if (!item.active) continue;
    if (item.kind === KIND_COMET && chaseComet) {
      target = item.x + item.width / 2;
      break;
    }
    if ((item.kind === KIND_SHARD || item.kind === KIND_GOLD) && (target === null || item.y > target.y)) {
      target = item;
    }
  }
  const aim = target === null ? FIELD.width / 2 : typeof target === 'number' ? target : target.x + target.width / 2;
  const centre = drone.x + drone.width / 2;
  const wanted = aim > centre + 8 ? 1 : aim < centre - 8 ? -1 : 0;
  if (reckless) return wanted;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, bonus or gameover; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'bonus' && name !== 'gameover') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'gameover') {
    // A real game first: the good pilot plays 45 seconds and builds a score,
    // then a reckless pilot takes over and the game ends as a hurried player's
    // would. The second loop only runs while lives remain.
    for (let index = 0; index < 45 / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state, HORIZON_PLAY), null, false, false) & EVENT_OVER) break;
    }
    for (let index = 0; index < END_LIMIT_SECONDS / STEP && world.state.scoring.lives > 0; index += 1) {
      if (world.step(STEP, autopilot(world.state, HORIZON_END, true, true), null, false, false) & EVENT_OVER) break;
    }
    const over = world.state.scoring.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.scoring.score };
  }
  // Play and bonus: steer well ahead. Bonus keeps going until a comet is sweeping
  // across the middle of the sky and the combo is hot, so the frame shows gold, a
  // comet and a big multiplier — the moment, not the aftermath. The bonus pilot
  // does not chase the comet, so it stays on screen for the shot; a new comet
  // sweeps in on every wave-up, so the wait is at most one wave.
  const limit = name === 'bonus' ? BONUS_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, HORIZON_PLAY, name !== 'bonus'), null, false, false);
    if (events & EVENT_OVER) break;
    if (name === 'bonus') {
      const comet = world.state.fallers.items.find((item) => item.active && item.kind === KIND_COMET);
      const midScreen = comet !== undefined && comet.x + comet.width / 2 > 320 && comet.x + comet.width / 2 < 960;
      if (midScreen && world.state.scoring.combo >= 5) break;
    }
  }
  return { screen: SCREEN_PLAY, best: world.state.scoring.score };
}

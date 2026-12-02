// Movement and touch: the drone's steering, and the overlap tests that decide
// whether a faller was caught, dodged or smashed into. No score lives here — the
// world calls these helpers and decides what each touch means.

import { DRONE, FIELD } from './config.js';

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** A forgiving catch box: the drone's claw reaches a little past its drawn body. */
export function catchBox(drone) {
  return {
    x: drone.x - 10,
    y: drone.y - 16,
    width: drone.width + 20,
    height: drone.height + 22,
  };
}

/**
 * Steer the drone one step. `direction` is -1, 0 or 1 from the keys; when the
 * pointer is held, `pointerX` (logical field pixels, centre of the drone) wins
 * and the drone glides toward it instead.
 */
export function moveDrone(drone, dt, direction, pointerX, pointerHeld) {
  if (pointerHeld && pointerX !== null) {
    const target = Math.min(FIELD.width - drone.width, Math.max(0, pointerX - drone.width / 2));
    const diff = target - drone.x;
    const step = DRONE.speed * 1.15 * dt;
    drone.x += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  } else {
    drone.x = Math.min(
      FIELD.width - drone.width,
      Math.max(0, drone.x + direction * DRONE.speed * dt),
    );
  }
  if (drone.invulnerable > 0) drone.invulnerable = Math.max(0, drone.invulnerable - dt);
}

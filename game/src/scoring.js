// Score, combo, lives and waves: the numbers the HUD shows and the rules that move
// them. Catching in a row builds the multiplier; letting a shard hit the ground
// breaks it; an asteroid costs a life; a comet pays big or gives a life back.

import { CATCHES_PER_WAVE, COMBO_TIERS, COMET, GOLD, LIVES, MAX_LIVES, MAX_WAVE, SHARD } from './config.js';

export function createScoring() {
  return {
    score: 0,
    lives: LIVES,
    wave: 1,
    /** Catches in a row without a shard hitting the ground. */
    combo: 0,
    /** Catches since the wave began. */
    waveCatches: 0,
    /** Total shards and comets caught, for the game-over screen. */
    caught: 0,
    /** Best combo this run reached. */
    bestCombo: 0,
  };
}

/** The multiplier for a combo streak: x1, then x2 at 5, x3 at 10, x5 at 20. */
export function multiplierFor(combo) {
  let multiplier = 1;
  for (const [at, value] of COMBO_TIERS) {
    if (combo >= at) multiplier = value;
  }
  return multiplier;
}

/** A shard or gold shard caught: points times the live multiplier, combo climbs. */
export function onCatch(scoring, gold) {
  scoring.combo += 1;
  if (scoring.combo > scoring.bestCombo) scoring.bestCombo = scoring.combo;
  const points = (gold ? GOLD.points : SHARD.points) * multiplierFor(scoring.combo);
  scoring.score += points;
  scoring.caught += 1;
  scoring.waveCatches += 1;
  return points;
}

/** A shard hit the ground: the streak breaks, the multiplier falls back to x1. */
export function onMiss(scoring) {
  scoring.combo = 0;
}

/**
 * An asteroid hit the drone: one life gone. Returns true when that was the last life.
 */
export function onHit(scoring) {
  scoring.lives -= 1;
  scoring.combo = 0;
  return scoring.lives <= 0;
}

/**
 * A bonus comet caught: +250 points, and a life back when one is missing (max 5).
 * Returns the points and whether a life was restored, for the floating text.
 */
export function onComet(scoring) {
  const restored = scoring.lives < MAX_LIVES;
  if (restored) scoring.lives += 1;
  scoring.score += COMET.points;
  scoring.caught += 1;
  return { points: COMET.points, restored };
}

/**
 * Check the wave: every 25 catches the wave climbs (speed and density with it) and
 * a bonus comet is due. Returns true on the step the wave climbs.
 */
export function checkWave(scoring) {
  if (scoring.waveCatches < CATCHES_PER_WAVE) return false;
  scoring.waveCatches = 0;
  scoring.wave = Math.min(MAX_WAVE, scoring.wave + 1);
  return true;
}

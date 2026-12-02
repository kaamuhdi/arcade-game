// Everything the eye sees: the starfield and nebula backdrop, the salvage drone,
// the falling shards and asteroids, the bonus comet, particles and floating score
// text, the HUD (score on top, lives in a corner, wave number) and the title,
// paused and game-over screens. Drawing only — no rules, no input, no sound.
//
// The starfield is built from a fixed seed, and every flicker runs off the world's
// elapsed clock, so a staged screenshot scene paints the same frame every time.

import { DRONE, FIELD, FONT, LIVES, PALETTE } from './config.js';
import { CATCHES_PER_WAVE } from './config.js';
import { KIND_ASTEROID, KIND_COMET, KIND_GOLD, KIND_SHARD } from './shards.js';
import { multiplierFor } from './scoring.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

/** A four-point star path centred on (x, y) with outer radius r. */
function starPath(ctx, x, y, r) {
  const inner = r * 0.32;
  ctx.beginPath();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index * Math.PI) / 4 - Math.PI / 2;
    const radius = index % 2 === 0 ? r : inner;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** A deterministic wobble in [-1, 1] from a seed and a vertex index. */
function wobble(seed, index) {
  return Math.sin(seed * 12.9898 + index * 78.233) * 0.5;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  // The night sky: 120 stars placed once from a fixed seed, each with its own twinkle.
  const skyRandom = createRandom(20261201);
  const stars = [];
  for (let index = 0; index < 120; index += 1) {
    stars.push({
      x: skyRandom() * FIELD.width,
      y: skyRandom() * FIELD.groundY,
      r: 0.6 + skyRandom() * 1.7,
      phase: skyRandom() * Math.PI * 2,
      speed: 0.6 + skyRandom() * 2.2,
    });
  }
  // Fixed nebula blobs, painted soft over the sky gradient.
  const nebulae = [
    { x: 220, y: 150, r: 260, color: PALETTE.nebulaA },
    { x: 1050, y: 90, r: 220, color: PALETTE.nebulaB },
    { x: 700, y: 420, r: 300, color: '#2a1445' },
  ];
  // Fixed ground craters, so the floor reads as terrain, not a flat bar.
  const groundRandom = createRandom(777);
  const craters = [];
  for (let index = 0; index < 14; index += 1) {
    craters.push({ x: groundRandom() * FIELD.width, y: FIELD.groundY + 12 + groundRandom() * 34, r: 6 + groundRandom() * 16 });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawBackground(elapsed) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const blob of nebulae) {
      const glow = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
      glow.addColorStop(0, blob.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = glow;
      ctx.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const star of stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(elapsed * star.speed + star.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The ground the drone hovers over.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundEdge;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (const crater of craters) {
      ctx.beginPath();
      ctx.ellipse(crater.x, crater.y, crater.r, crater.r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** A small drone icon, used for the lives counter and the big drone alike. */
  function drawDroneIcon(x, y, scale, flame, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (flame) {
      const flicker = 8 + Math.sin(elapsed * 31) * 3 + Math.sin(elapsed * 57) * 2;
      const flameGrad = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 10);
      flameGrad.addColorStop(0, '#ffe9a8');
      flameGrad.addColorStop(0.5, '#ff9a3c');
      flameGrad.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(-9, 12);
      ctx.lineTo(9, 12);
      ctx.lineTo(0, 12 + flicker + 10);
      ctx.closePath();
      ctx.fill();
    }
    // Side pods.
    ctx.fillStyle = PALETTE.droneTrim;
    ctx.fillRect(-34, -2, 12, 10);
    ctx.fillRect(22, -2, 12, 10);
    // Hull.
    ctx.fillStyle = PALETTE.droneBody;
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.lineTo(-30, -4);
    ctx.quadraticCurveTo(0, -18, 30, -4);
    ctx.lineTo(26, 10);
    ctx.quadraticCurveTo(0, 16, -26, 10);
    ctx.closePath();
    ctx.fill();
    // Glass dome.
    ctx.fillStyle = PALETTE.droneGlass;
    ctx.beginPath();
    ctx.arc(0, -6, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Running lights.
    ctx.fillStyle = PALETTE.droneLight;
    ctx.beginPath();
    ctx.arc(-18, 4, 2.5, 0, Math.PI * 2);
    ctx.arc(18, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDrone(drone, elapsed) {
    // After a hit the drone flashes: skip the body on alternate tenths of a second.
    if (drone.invulnerable > 0 && Math.floor(elapsed * 10) % 2 === 0) return;
    const bob = Math.sin(elapsed * 3.2) * 2;
    drawDroneIcon(drone.x + drone.width / 2, drone.y + drone.height / 2 + bob, 1, true, elapsed);
  }

  function drawShard(item, elapsed) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const spin = Math.sin(elapsed * 2 + item.phase) * 0.25;
    const gold = item.kind === KIND_GOLD;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.shadowColor = gold ? PALETTE.gold : PALETTE.shard;
    ctx.shadowBlur = 16;
    ctx.fillStyle = gold ? PALETTE.gold : PALETTE.shard;
    starPath(ctx, 0, 0, item.width / 2 + 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = gold ? PALETTE.goldCore : PALETTE.shardCore;
    starPath(ctx, 0, 0, item.width / 4);
    ctx.fill();
    ctx.restore();
  }

  function drawAsteroid(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const radius = item.width / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const r = radius * (0.78 + wobble(item.seed, index) * 0.22);
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.asteroid;
    ctx.fill();
    ctx.strokeStyle = PALETTE.asteroidDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // A glowing crack, so the danger reads at a glance.
    ctx.strokeStyle = PALETTE.asteroidCrack;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.4, -radius * 0.3);
    ctx.lineTo(0, 0);
    ctx.lineTo(radius * 0.35, radius * 0.35);
    ctx.stroke();
    ctx.restore();
  }

  function drawComet(item, elapsed) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    // A tail of fading sparks behind it.
    for (let index = 1; index <= 6; index += 1) {
      const tx = cx - item.sweep * index * 16;
      const ty = cy + Math.sin(elapsed * 5 + index) * 3;
      ctx.globalAlpha = 0.5 - index * 0.07;
      ctx.fillStyle = PALETTE.comet;
      ctx.beginPath();
      ctx.arc(tx, ty, 7 - index * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 22;
    ctx.fillStyle = PALETTE.comet;
    starPath(ctx, cx, cy, item.width / 2 + 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    starPath(ctx, cx, cy, item.width / 4);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(floaters) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of floaters) {
      const age = 1 - f.life / f.maxLife;
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `bold ${f.big ? 30 : 22}px ${FONT}`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - age * 46);
    }
    ctx.globalAlpha = 1;
  }

  /** The HUD: score big on top, lives as drone icons top-left, wave top-right. */
  function drawHud(scoring, best) {
    const mult = multiplierFor(scoring.combo);
    // Lives, top-left.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LIVES', 28, 34);
    for (let index = 0; index < scoring.lives; index += 1) {
      drawDroneIcon(52 + index * 42, 58, 0.42, false, 0);
    }
    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', FIELD.width / 2, 34);
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(scoring.score), FIELD.width / 2, 82);
    // Combo badge under the score, once the streak is worth showing.
    if (scoring.combo >= 5) {
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillStyle = mult >= 5 ? PALETTE.gold : PALETTE.shard;
      ctx.fillText(`COMBO x${mult}  ·  ${scoring.combo} IN A ROW`, FIELD.width / 2, 116);
    }
    // Wave progress: a thin bar under the score.
    const progress = scoring.waveCatches / CATCHES_PER_WAVE;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(FIELD.width / 2 - 90, 128, 180, 5);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(FIELD.width / 2 - 90, 128, 180 * progress, 5);
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('WAVE', FIELD.width - 28, 34);
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(scoring.wave), FIELD.width - 28, 82);
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, FIELD.width - 28, 112);
  }

  function dim(alpha) {
    ctx.fillStyle = `rgba(4,6,18,${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(scoring, best) {
    dim(0.45);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('★  A SALVAGE ARCADE  ★', FIELD.width / 2, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('STARFALL', FIELD.width / 2, 258);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('SALVAGE', FIELD.width / 2, 344);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `26px ${FONT}`;
    ctx.fillText('Catch the falling star shards. Dodge the asteroids. Ride the combo.', FIELD.width / 2, 402);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('← →  or  A / D  to fly   ·   mouse drag steers too', FIELD.width / 2, 452);
    ctx.fillText('Gold shards are worth 5×  ·  catch the comet for +250 and a life back', FIELD.width / 2, 486);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 556);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `22px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 606);
    }
  }

  function drawPaused() {
    dim(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Press P or Space to keep salvaging', FIELD.width / 2, 392);
  }

  function drawOver(scoring, best) {
    dim(0.62);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 218);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 292);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 96px ${FONT}`;
    ctx.fillText(String(scoring.score), FIELD.width / 2, 388);
    ctx.fillStyle = scoring.score >= best && scoring.score > 0 ? PALETTE.gold : PALETTE.muted;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(
      scoring.score >= best && scoring.score > 0 ? `NEW BEST!  ${scoring.score}` : `BEST  ${best}`,
      FIELD.width / 2,
      446,
    );
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText(
      `WAVE ${scoring.wave}   ·   ${scoring.caught} SHARDS CAUGHT   ·   BEST COMBO x${multiplierFor(scoring.bestCombo)}`,
      FIELD.width / 2,
      508,
    );
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', FIELD.width / 2, 580);
  }

  function draw(state, screen, best) {
    resize();
    ctx.save();
    // Screen shake after a hit: a small offset that decays with the shake value.
    if (state.shake > 0.2) {
      const mag = state.shake;
      ctx.translate(Math.sin(state.elapsed * 91) * mag, Math.cos(state.elapsed * 113) * mag);
    }
    drawBackground(state.elapsed);
    for (const item of state.fallers.items) {
      if (!item.active) continue;
      if (item.kind === KIND_SHARD || item.kind === KIND_GOLD) drawShard(item, state.elapsed);
      else if (item.kind === KIND_ASTEROID) drawAsteroid(item);
      else if (item.kind === KIND_COMET) drawComet(item, state.elapsed);
    }
    drawParticles(state.particles);
    drawDrone(state.drone, state.elapsed);
    drawFloaters(state.floaters);
    drawHud(state.scoring, best);
    if (screen === SCREEN_TITLE) drawTitle(state.scoring, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state.scoring, best);
    ctx.restore();
  }

  return { draw };
}

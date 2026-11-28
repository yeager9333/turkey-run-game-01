// The turkey: a plump runaway with a fan tail, a red wattle and legs that never
// stop. It runs in place while the world scrolls past; it jumps, ducks and stumbles.
import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    ducking: false,
    stumbleTimer: 0,
    invincibleTimer: 0,
    runCycle: 0,
  };
}

/** Advance the turkey one step; `jump` and `duck` come from input. */
export function stepTurkey(turkey, step, jump, duck, speed) {
  turkey.runCycle += step * (speed / 28);
  if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= step;
  if (turkey.invincibleTimer > 0) turkey.invincibleTimer -= step;
  turkey.ducking = duck && turkey.onGround;
  turkey.height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  if (jump && turkey.onGround && !turkey.ducking) {
    turkey.vy = TURKEY.jumpVelocity;
    turkey.onGround = false;
  }
  if (!turkey.onGround) {
    turkey.vy += TURKEY.gravity * step;
    turkey.y += turkey.vy * step;
    if (turkey.y >= GROUND_Y - turkey.height) {
      turkey.y = GROUND_Y - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
  } else {
    turkey.y = GROUND_Y - turkey.height;
  }
}

/** The turkey's hit box, a little forgiving at the edges so near misses feel fair. */
export function turkeyHitBox(turkey) {
  return {
    x: turkey.x + 7,
    y: turkey.y + 6,
    width: turkey.width - 14,
    height: turkey.height - 8,
  };
}

/** Draw the turkey at its current pose: running, ducking low, or mid-jump. */
export function drawTurkey(context, turkey, time) {
  const blink = turkey.invincibleTimer > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) context.globalAlpha = 0.35;
  const x = turkey.x;
  const y = turkey.y;
  const w = turkey.width;
  const h = turkey.height;
  const legSwing = turkey.onGround ? Math.sin(turkey.runCycle * 6) * 7 : 4;
  const squashed = turkey.ducking ? 0.72 : 1;

  context.save();
  context.translate(x + w / 2, y + h);
  context.scale(1, squashed);

  // Tail feathers, fanned behind.
  context.fillStyle = '#8a5a2b';
  for (let index = -2; index <= 2; index += 1) {
    context.save();
    context.translate(-w * 0.32, -h * 0.62);
    context.rotate(index * 0.32);
    context.beginPath();
    context.ellipse(0, -h * 0.34, 7, h * 0.36, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = index === 0 ? '#c98a3d' : '#8a5a2b';
    context.restore();
  }
  // Body.
  context.fillStyle = '#a06830';
  context.beginPath();
  context.ellipse(0, -h * 0.42, w * 0.42, h * 0.4, 0, 0, Math.PI * 2);
  context.fill();
  // Wing.
  context.fillStyle = '#7d4f22';
  context.beginPath();
  context.ellipse(-2, -h * 0.42, w * 0.26, h * 0.24, -0.4, 0, Math.PI * 2);
  context.fill();
  // Legs, scissoring while running.
  context.strokeStyle = '#e8a33d';
  context.lineWidth = 4;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(-6, -h * 0.08);
  context.lineTo(-6 + legSwing, 0);
  context.moveTo(8, -h * 0.08);
  context.lineTo(8 - legSwing, 0);
  context.stroke();
  // Neck and head.
  context.fillStyle = '#a06830';
  context.fillRect(w * 0.2, -h * 0.92, 12, h * 0.5);
  context.fillStyle = '#c98a3d';
  context.beginPath();
  context.arc(w * 0.3, -h * 0.95, 11, 0, Math.PI * 2);
  context.fill();
  // Beak, wattle and eye.
  context.fillStyle = '#e8a33d';
  context.beginPath();
  context.moveTo(w * 0.3 + 8, -h * 0.97);
  context.lineTo(w * 0.3 + 20, -h * 0.93);
  context.lineTo(w * 0.3 + 8, -h * 0.89);
  context.closePath();
  context.fill();
  context.fillStyle = '#d23b2e';
  context.beginPath();
  context.ellipse(w * 0.3 + 9, -h * 0.86, 3.5, 6, 0.2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#1d1d1d';
  context.beginPath();
  context.arc(w * 0.3 + 4, -h * 0.98, 2.4, 0, Math.PI * 2);
  context.fill();
  context.restore();
  context.globalAlpha = 1;
}

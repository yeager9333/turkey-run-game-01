// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The caught scene's pilot never jumps, so the
// farmer catches it; the escaped scene's pilot plays well all the way to the forest.
import { GROUND_Y, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, resetWorld, runSpeed, stepWorld } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 16;
const CAUGHT_LIMIT_SECONDS = 300;
const ESCAPED_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** A stand-in input the autopilot drives instead of a keyboard. */
function pilotInput(world, skill) {
  let jump = false;
  let duck = false;
  const turkey = world.turkey;
  const ahead = world.obstacles
    .filter((o) => o.x + o.width > turkey.x - 10 && o.x < turkey.x + 420)
    .sort((a, b) => a.x - b.x)[0];
  if (ahead && skill > 0) {
    const gap = ahead.x - (turkey.x + turkey.width);
    const low = ahead.kind === 'branch';
    // Jump so the turkey is high while it crosses the obstacle: it leaves the
    // ground early enough that the far edge still passes under the jump's arc.
    const speed = runSpeed(world, true);
    const jumpGap = Math.max(60, speed * 0.6 - ahead.width);
    if (low) {
      duck = gap < 150 && turkey.onGround;
    } else if (gap < jumpGap && turkey.onGround) {
      jump = true;
    }
    // Corn hanging low is worth a duck even with nothing to dodge.
    if (!ahead && world.pickups.some((p) => p.kind === 'corn' && p.y > GROUND_Y - 80 && p.x - turkey.x < 120)) {
      duck = turkey.onGround;
    }
  }
  return {
    takeJump() {
      const taken = jump;
      jump = false;
      return taken;
    },
    ducking() {
      return duck;
    },
    sprinting() {
      return skill > 0;
    },
  };
}

function simulate(world, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = stepWorld(world, STEP, pilotInput(world, skill), false);
    if (events & EVENT_OVER) return 'over';
    if (events & EVENT_ESCAPED) return 'escaped';
  }
  return 'playing';
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepWorld(world, STEP, pilotInput(world, 0), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'caught') {
    const outcome = simulate(world, CAUGHT_LIMIT_SECONDS, 0);
    return { screen: outcome === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'escaped') {
    const outcome = simulate(world, ESCAPED_LIMIT_SECONDS, 1);
    return { screen: outcome === 'escaped' ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.score };
  }
  simulate(world, PLAY_SECONDS, 1);
  return { screen: SCREEN_PLAY, best: world.score };
}

export { SAMPLE };

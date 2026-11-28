// The world Turkey Run scrolls through: the farmyard, the barn, the kitchen and the
// forest dash, with the farmer closing in from behind. Obstacles, corn and the farmer
// all live here; the renderer only paints what this file reports.
import { FARMER, GROUND_Y, POINTS, RUN, STAGES, TURKEY } from './config.js';
import { createTurkey, stepTurkey, turkeyHitBox } from './turkey.js';
import { randomInt, randomPick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_STAGE = 16;

/** Obstacle kinds: jump clears the tall ones, duck clears the low ones. */
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BRANCH = 'branch';
export const KIND_PUDDLE = 'puddle';

const JUMP_KINDS = [KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PUDDLE, KIND_KNIFE];
const DUCK_KINDS = [KIND_BRANCH];

export function createWorld(random) {
  const world = {
    random,
    turkey: createTurkey(),
    obstacles: [],
    pickups: [],
    particles: [],
    scrollX: 0,
    distance: 0,
    score: 0,
    lives: RUN.lives,
    stageIndex: 0,
    farmerGap: FARMER.startGap,
    lungeTimer: FARMER.lungeEverySeconds,
    lungeFlash: 0,
    nextSpawnAt: 120,
    time: 0,
    over: false,
    escaped: false,
    hitFlash: 0,
  };
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.random);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function currentStage(world) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (world.distance >= STAGES[i].from) index = i;
  }
  return index;
}

export function stageOf(world) {
  return STAGES[world.stageIndex];
}

export function runSpeed(world, sprinting) {
  const speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + world.distance * RUN.speedPerMetre);
  return speed + (sprinting ? TURKEY.sprintBonus : 0);
}

function spawnPattern(world) {
  const random = world.random;
  const stage = world.stageIndex;
  const x = 980 + randomInt(random, 0, 60);
  const roll = random();
  let kind;
  if (stage === 0) kind = randomPick(random, [KIND_FENCE, KIND_HAY, KIND_BRANCH, KIND_FENCE]);
  else if (stage === 1) kind = randomPick(random, [KIND_HAY, KIND_BRANCH, KIND_FENCE, KIND_KNIFE]);
  else if (stage === 2) kind = randomPick(random, [KIND_OVEN, KIND_KNIFE, KIND_HAY, KIND_BRANCH]);
  else kind = randomPick(random, [KIND_FENCE, KIND_BRANCH, KIND_KNIFE, KIND_HAY]);
  const obstacle = { kind, x, passed: false };
  if (kind === KIND_FENCE) Object.assign(obstacle, { width: 26, height: 62, y: GROUND_Y - 62 });
  if (kind === KIND_HAY) Object.assign(obstacle, { width: 64, height: 52, y: GROUND_Y - 52 });
  if (kind === KIND_OVEN) Object.assign(obstacle, { width: 84, height: 74, y: GROUND_Y - 74 });
  if (kind === KIND_BRANCH) Object.assign(obstacle, { width: 70, height: 26, y: GROUND_Y - 70 });
  if (kind === KIND_KNIFE) Object.assign(obstacle, { width: 20, height: 46, y: GROUND_Y - 46 });
  if (kind === KIND_PUDDLE) Object.assign(obstacle, { width: 90, height: 12, y: GROUND_Y - 12 });
  world.obstacles.push(obstacle);
  // Corn often trails an obstacle, tempting the turkey to risk the jump.
  if (roll < 0.62) {
    const cornCount = randomInt(random, 2, 4);
    for (let i = 0; i < cornCount; i += 1) {
      world.pickups.push({
        kind: 'corn',
        x: x + 30 + i * 34,
        y: kind === KIND_BRANCH || kind === KIND_KNIFE ? GROUND_Y - 46 : GROUND_Y - 120,
        taken: false,
      });
    }
  }
  if (roll > 0.93) {
    world.pickups.push({ kind: 'feather', x: x + 140, y: GROUND_Y - 170, taken: false });
  }
  if (roll > 0.86 && roll <= 0.93 && stage >= 1) {
    world.pickups.push({ kind: 'pie', x: x + 90, y: GROUND_Y - 60, taken: false });
  }
  world.nextSpawnAt = world.scrollX + randomInt(random, 380, 620) - Math.min(100, world.distance / 16);
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function burst(world, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y,
      vx: (world.random() - 0.5) * 260,
      vy: -world.random() * 220 - 40,
      life: 0.5 + world.random() * 0.4,
      age: 0,
      colour,
      size: 3 + world.random() * 4,
    });
  }
}

/**
 * Advance the world one fixed step. Returns a bitmask of events. When `attract`
 * is set the world scrolls gently behind the title screen and nothing can hurt.
 */
export function stepWorld(world, step, input, attract) {
  const events = 0;
  world.time += step;
  const sprinting = !attract && input.sprinting();
  const speed = attract ? 90 : runSpeed(world, sprinting);
  const move = speed * step;
  world.scrollX += move;
  if (!attract) {
    world.distance = world.scrollX / RUN.pixelsPerMetre;
    world.score += Math.round(move / RUN.pixelsPerMetre) * POINTS.metre;
  }

  const stage = currentStage(world);
  let newEvents = events;
  if (stage !== world.stageIndex) {
    world.stageIndex = stage;
    newEvents |= EVENT_STAGE;
  }

  if (!attract) {
    // The farmer never gives up: he closes in on every stumble and lunges on a timer.
    world.lungeTimer -= step;
    if (world.lungeTimer <= 0) {
      world.lungeTimer = FARMER.lungeEverySeconds;
      world.farmerGap = Math.max(FARMER.catchGap + 6, world.farmerGap - FARMER.lungeCloser);
      world.lungeFlash = 0.9;
    }
    if (world.lungeFlash > 0) world.lungeFlash -= step;
    if (world.turkey.stumbleTimer <= 0) {
      world.farmerGap = Math.min(FARMER.startGap, world.farmerGap + FARMER.recoverPerSecond * step);
    }
    if (world.hitFlash > 0) world.hitFlash -= step;
  }

  const jump = !attract && input.takeJump();
  const duck = !attract && input.ducking();
  stepTurkey(world.turkey, step, jump, duck, speed);

  // Obstacles scroll past behind the title screen too, so it already looks alive.
  while (world.scrollX >= world.nextSpawnAt) spawnPattern(world);

  // Move everything left with the scroll.
  for (const obstacle of world.obstacles) {
    obstacle.x -= move;
  }
  for (const pickup of world.pickups) pickup.x -= move;
  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -40);
  world.pickups = world.pickups.filter((p) => p.x > -40 && !p.taken);
  for (const particle of world.particles) {
    particle.age += step;
    particle.x += particle.vx * step;
    particle.y += particle.vy * step;
    particle.vy += 700 * step;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);

  if (!attract && !world.over && !world.escaped) {
    const box = turkeyHitBox(world.turkey);
    for (const obstacle of world.obstacles) {
      if (obstacle.passed) continue;
      const obstacleBox = {
        x: obstacle.x + 4,
        y: obstacle.y + 4,
        width: obstacle.width - 8,
        height: obstacle.height - 8,
      };
      if (overlaps(box, obstacleBox) && world.turkey.invincibleTimer <= 0) {
        obstacle.passed = true;
        world.lives -= 1;
        world.turkey.stumbleTimer = 0.7;
        world.turkey.invincibleTimer = 1.4;
        world.farmerGap = Math.max(FARMER.catchGap, world.farmerGap - FARMER.stumbleCloser);
        world.hitFlash = 0.5;
        burst(world, box.x + box.width / 2, box.y + box.height / 2, '#d23b2e', 14);
        newEvents |= EVENT_HIT;
        if (world.lives <= 0) {
          world.over = true;
          newEvents |= EVENT_OVER;
        }
        break;
      }
      if (obstacle.x + obstacle.width < world.turkey.x && !obstacle.passed) {
        obstacle.passed = true;
        world.score += 10;
      }
    }
    for (const pickup of world.pickups) {
      if (pickup.taken) continue;
      const pickupBox = { x: pickup.x - 14, y: pickup.y - 14, width: 28, height: 28 };
      if (overlaps(box, pickupBox)) {
        pickup.taken = true;
        if (pickup.kind === 'corn') world.score += POINTS.corn;
        if (pickup.kind === 'pie') {
          world.score += POINTS.pie;
          world.lives = Math.min(RUN.lives, world.lives + 1);
        }
        if (pickup.kind === 'feather') world.score += POINTS.feather;
        burst(world, pickup.x, pickup.y, pickup.kind === 'corn' ? '#ffd94d' : '#ff9ecf', 10);
        newEvents |= EVENT_PICKUP;
      }
    }
    if (world.farmerGap <= FARMER.catchGap) {
      world.over = true;
      newEvents |= EVENT_OVER;
    }
    if (world.distance >= RUN.escapeMetres) {
      world.escaped = true;
      newEvents |= EVENT_ESCAPED;
    }
  }
  return newEvents;
}

/** The farmer's screen position, trailing the turkey by the current gap. */
export function farmerX(world) {
  return world.turkey.x - world.farmerGap - 54;
}

export { JUMP_KINDS, DUCK_KINDS };

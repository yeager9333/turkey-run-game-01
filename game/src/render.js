// Everything Turkey Run shows: the autumn farm scrolling past, the turkey, the
// farmer hot on its heels, the oven and the carving knife, and the HUD and menus.
// The canvas is a fixed 960x540 stage, letterboxed to fill any window.
import { GROUND_Y, RUN, STAGES, VIEW } from './config.js';
import { drawTurkey } from './turkey.js';
import { farmerX, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function fit() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  return { draw(state, screen, best) { drawGame(context, state, screen, best); } };
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawBackground(context, world) {
  const stage = stageOf(world);
  const sky = context.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky);
  sky.addColorStop(1, '#fde9b8');
  context.fillStyle = sky;
  context.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun.
  context.fillStyle = '#fff3c4';
  context.beginPath();
  context.arc(820, 74, 34, 0, Math.PI * 2);
  context.fill();
  // Rolling hills, two parallax layers.
  for (const layer of [{ factor: 0.2, colour: stage.hills, base: 400 }, { factor: 0.45, colour: '#a86a33', base: 430 }]) {
    context.fillStyle = layer.colour;
    context.beginPath();
    context.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 16) {
      const hill = Math.sin((x + world.scrollX * layer.factor) * 0.012) * 22;
      context.lineTo(x, layer.base + hill);
    }
    context.lineTo(VIEW.width, GROUND_Y);
    context.closePath();
    context.fill();
  }
  // Stage dressing: barn in the barn leg, kitchen windows, pine trees in the forest.
  if (world.stageIndex === 1) {
    context.fillStyle = '#8c2f26';
    context.fillRect(660 - (world.scrollX * 0.45 % 1400), 330, 150, 132);
    context.fillStyle = '#6e231c';
    context.beginPath();
    context.moveTo(650 - (world.scrollX * 0.45 % 1400), 332);
    context.lineTo(735 - (world.scrollX * 0.45 % 1400), 282);
    context.lineTo(820 - (world.scrollX * 0.45 % 1400), 332);
    context.closePath();
    context.fill();
  }
  if (world.stageIndex === 3) {
    context.fillStyle = '#3f6b2f';
    for (let index = 0; index < 5; index += 1) {
      const treeX = ((index * 260 - world.scrollX * 0.6) % 1200 + 1200) % 1200 - 120;
      context.beginPath();
      context.moveTo(treeX, 300);
      context.lineTo(treeX + 34, 380);
      context.lineTo(treeX - 34, 380);
      context.closePath();
      context.fill();
      context.fillRect(treeX - 5, 380, 10, 82);
    }
  }
  // Ground.
  context.fillStyle = stage.ground;
  context.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  context.fillStyle = 'rgba(0,0,0,0.12)';
  context.fillRect(0, GROUND_Y, VIEW.width, 6);
  // Scuff marks rushing past.
  context.strokeStyle = 'rgba(0,0,0,0.18)';
  context.lineWidth = 3;
  for (let index = 0; index < 8; index += 1) {
    const markX = ((index * 173 - world.scrollX) % 1100 + 1100) % 1100 - 70;
    context.beginPath();
    context.moveTo(markX, GROUND_Y + 22 + (index % 3) * 18);
    context.lineTo(markX + 26, GROUND_Y + 22 + (index % 3) * 18);
    context.stroke();
  }
}

function drawObstacle(context, obstacle, time) {
  const { x, y, width, height, kind } = obstacle;
  if (kind === 'fence') {
    context.fillStyle = '#7a4a21';
    context.fillRect(x, y, 6, height);
    context.fillRect(x + width - 6, y, 6, height);
    context.fillRect(x - 4, y + 10, width + 8, 8);
    context.fillRect(x - 4, y + 32, width + 8, 8);
  } else if (kind === 'hay') {
    context.fillStyle = '#e0aa3e';
    roundRect(context, x, y, width, height, 12);
    context.fill();
    context.strokeStyle = '#b57f1f';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + 8, y + 14);
    context.lineTo(x + width - 8, y + 14);
    context.moveTo(x + 8, y + height / 2);
    context.lineTo(x + width - 8, y + height / 2);
    context.moveTo(x + 8, y + height - 14);
    context.lineTo(x + width - 8, y + height - 14);
    context.stroke();
  } else if (kind === 'oven') {
    context.fillStyle = '#4a4a52';
    roundRect(context, x, y, width, height, 8);
    context.fill();
    context.fillStyle = '#2c2c33';
    roundRect(context, x + 10, y + 12, width - 20, height - 26, 6);
    context.fill();
    // Fire glowing inside the oven door.
    const flicker = 0.7 + Math.sin(time * 9 + x) * 0.3;
    context.fillStyle = `rgba(255, ${Math.floor(120 + flicker * 80)}, 30, ${0.55 + flicker * 0.3})`;
    roundRect(context, x + 16, y + 20, width - 32, height - 42, 4);
    context.fill();
    context.fillStyle = '#c9c9d1';
    context.fillRect(x + 8, y + 4, width - 16, 5);
  } else if (kind === 'knife') {
    // A carving knife dropped blade-up in the turkey's path: jump it.
    context.save();
    context.translate(x + width / 2, y + height);
    context.rotate(-0.5);
    context.fillStyle = '#5b3a1a';
    context.fillRect(-5, -6, 10, 12);
    context.fillStyle = '#dfe6ee';
    context.beginPath();
    context.moveTo(-8, -4);
    context.lineTo(8, -4);
    context.lineTo(0, -height + 2);
    context.closePath();
    context.fill();
    context.strokeStyle = '#9aa5b1';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -6);
    context.lineTo(0, -height + 8);
    context.stroke();
    context.restore();
  } else if (kind === 'branch') {
    context.strokeStyle = '#6b4423';
    context.lineWidth = 10;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 6, y + height);
    context.lineTo(x + width + 6, y + height);
    context.stroke();
    context.fillStyle = '#c96a1e';
    for (let index = 0; index < 4; index += 1) {
      context.beginPath();
      context.arc(x + 10 + index * 18, y + height - 8, 8, 0, Math.PI * 2);
      context.fill();
    }
  } else if (kind === 'puddle') {
    context.fillStyle = '#7fb3d9';
    roundRect(context, x, y, width, height, 6);
    context.fill();
  }
}

function drawPickup(context, pickup, time) {
  const bob = Math.sin(time * 4 + pickup.x * 0.05) * 3;
  if (pickup.kind === 'corn') {
    context.fillStyle = '#ffd94d';
    context.beginPath();
    context.ellipse(pickup.x, pickup.y + bob, 11, 16, 0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d9a400';
    context.lineWidth = 2;
    for (let index = -1; index <= 1; index += 1) {
      context.beginPath();
      context.moveTo(pickup.x + index * 5 - 4, pickup.y + bob - 12);
      context.lineTo(pickup.x + index * 5 - 4, pickup.y + bob + 12);
      context.stroke();
    }
    context.fillStyle = '#5da244';
    context.beginPath();
    context.ellipse(pickup.x - 8, pickup.y + bob + 10, 8, 4, -0.6, 0, Math.PI * 2);
    context.fill();
  } else if (pickup.kind === 'pie') {
    context.fillStyle = '#e8862e';
    context.beginPath();
    context.moveTo(pickup.x - 14, pickup.y + bob + 8);
    context.lineTo(pickup.x + 14, pickup.y + bob + 8);
    context.lineTo(pickup.x, pickup.y + bob - 12);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff3d6';
    context.beginPath();
    context.arc(pickup.x, pickup.y + bob + 2, 5, 0, Math.PI * 2);
    context.fill();
  } else if (pickup.kind === 'feather') {
    context.fillStyle = '#ff9ecf';
    context.beginPath();
    context.ellipse(pickup.x, pickup.y + bob, 8, 18, 0.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.ellipse(pickup.x + 2, pickup.y + bob - 4, 3, 8, 0.4, 0, Math.PI * 2);
    context.fill();
  }
}

/** The farmer: overalls, straw hat, pitchfork, and a very determined frown. */
function drawFarmer(context, world, time) {
  const x = farmerX(world);
  const y = GROUND_Y - 96;
  const legSwing = Math.sin(world.time * 11) * 9;
  const lunging = world.lungeFlash > 0;
  context.save();
  if (lunging) context.translate(6, 0);
  // Pitchfork.
  context.strokeStyle = '#8a6a3f';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x + 52, y + 90);
  context.lineTo(x + 66, y + 6);
  context.stroke();
  context.strokeStyle = '#c9c9d1';
  context.lineWidth = 3;
  for (const prong of [-4, 0, 4]) {
    context.beginPath();
    context.moveTo(x + 66 + prong, y + 6);
    context.lineTo(x + 66 + prong, y - 8);
    context.stroke();
  }
  // Legs.
  context.strokeStyle = '#3b4a6b';
  context.lineWidth = 7;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x + 20, y + 58);
  context.lineTo(x + 20 + legSwing, y + 92);
  context.moveTo(x + 34, y + 58);
  context.lineTo(x + 34 - legSwing, y + 92);
  context.stroke();
  // Overalls and shirt.
  context.fillStyle = '#3b4a6b';
  roundRect(context, x + 8, y + 44, 40, 50, 6);
  context.fill();
  context.fillStyle = '#c94f43';
  roundRect(context, x + 8, y + 22, 40, 28, 6);
  context.fill();
  // Head and straw hat.
  context.fillStyle = '#f2c79b';
  context.beginPath();
  context.arc(x + 28, y + 12, 13, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#e8c96a';
  context.beginPath();
  context.ellipse(x + 28, y + 2, 22, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.fillRect(x + 16, y - 12, 24, 12);
  // Angry eyes and moustache.
  context.strokeStyle = '#1d1d1d';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + 22, y + 8);
  context.lineTo(x + 27, y + 10);
  context.moveTo(x + 34, y + 8);
  context.lineTo(x + 29, y + 10);
  context.stroke();
  context.fillStyle = '#6b4423';
  context.fillRect(x + 22, y + 17, 12, 3);
  context.restore();
  if (lunging) {
    context.fillStyle = '#d23b2e';
    context.font = 'bold 20px sans-serif';
    context.textAlign = 'left';
    context.fillText('COME BACK HERE!', x + 10, y - 22);
  }
}

function drawHud(context, world, best) {
  context.fillStyle = 'rgba(20, 14, 8, 0.55)';
  roundRect(context, 12, 10, 936, 52, 10);
  context.fill();
  context.fillStyle = '#fff';
  context.font = 'bold 22px sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(`SCORE ${world.score}`, 28, 37);
  context.fillText(`DIST ${Math.floor(world.distance)} m`, 250, 37);
  context.fillText(`BEST ${Math.max(best, world.score)}`, 470, 37);
  context.fillStyle = '#ffd94d';
  context.fillText(STAGES[world.stageIndex].name.toUpperCase(), 660, 37);
  // Lives as hearts.
  for (let index = 0; index < RUN.lives; index += 1) {
    const heartX = 872 + index * 26;
    context.fillStyle = index < world.lives ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
    context.beginPath();
    context.moveTo(heartX, 44);
    context.bezierCurveTo(heartX - 9, 34, heartX - 16, 42, heartX, 50);
    context.bezierCurveTo(heartX + 16, 42, heartX + 9, 34, heartX, 44);
    context.fill();
  }
  // Escape progress: how far to the forest gate.
  const progress = Math.min(1, world.distance / RUN.escapeMetres);
  context.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(context, 12, 70, 300, 10, 5);
  context.fill();
  context.fillStyle = '#7ed957';
  roundRect(context, 12, 70, 300 * progress, 10, 5);
  context.fill();
  context.fillStyle = '#fff';
  context.font = 'bold 13px sans-serif';
  context.fillText('ESCAPE', 320, 76);
}

function panel(context, title, lines, accent) {
  context.fillStyle = 'rgba(20, 14, 8, 0.72)';
  roundRect(context, 180, 96, 600, 348, 18);
  context.fill();
  context.strokeStyle = accent;
  context.lineWidth = 4;
  roundRect(context, 180, 96, 600, 348, 18);
  context.stroke();
  context.textAlign = 'center';
  context.fillStyle = accent;
  context.font = 'bold 44px sans-serif';
  context.fillText(title, 480, 168);
  context.fillStyle = '#fff';
  context.font = '22px sans-serif';
  lines.forEach((line, index) => {
    context.fillText(line, 480, 222 + index * 34);
  });
  context.fillStyle = '#ffd94d';
  context.font = 'bold 20px sans-serif';
  context.fillText('Press SPACE or click to continue', 480, 222 + lines.length * 34 + 26);
}

function drawGame(context, world, screen, best) {
  const time = world.time;
  drawBackground(context, world);
  for (const obstacle of world.obstacles) drawObstacle(context, obstacle, time);
  for (const pickup of world.pickups) drawPickup(context, pickup, time);
  for (const particle of world.particles) {
    context.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    context.fillStyle = particle.colour;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  drawTurkey(context, world.turkey, time);
  if (screen !== SCREEN_TITLE) drawFarmer(context, world, time);
  if (world.hitFlash > 0) {
    context.fillStyle = `rgba(210, 59, 46, ${world.hitFlash * 0.4})`;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(context, world, best);

  if (screen === SCREEN_TITLE) {
    context.fillStyle = 'rgba(20, 14, 8, 0.45)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(context, 'TURKEY RUN', [
      'Thanksgiving is coming — and you are the main course.',
      'Outrun the farmer, dodge the oven and the carving knife,',
      'grab the corn, and reach the forest 2000 m away.',
      '',
      'SPACE / ↑ jump      ↓ duck      SHIFT sprint      P pause',
    ], '#ffd94d');
  } else if (screen === SCREEN_PAUSED) {
    panel(context, 'PAUSED', [`Score ${world.score} · ${Math.floor(world.distance)} m · ${STAGES[world.stageIndex].name}`, 'P or SPACE to keep running'], '#ffd94d');
  } else if (screen === SCREEN_OVER) {
    panel(context, 'CAUGHT!', [
      `The farmer got you at ${Math.floor(world.distance)} m.`,
      `Score ${world.score} · Best ${Math.max(best, world.score)}`,
      'The oven was already warm. So close — run again!',
    ], '#d23b2e');
  } else if (screen === SCREEN_ESCAPED) {
    panel(context, 'ESCAPED!', [
      'You made it to the forest — no Thanksgiving dinner today!',
      `Score ${world.score} · Best ${Math.max(best, world.score)}`,
      'The farmer is still looking. Gobble gobble!',
    ], '#7ed957');
  }
}

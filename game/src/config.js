// Tuning for Turkey Run: a side-scrolling turkey escape game. One place holds every
// number a designer would tweak: the field, the turkey's run, the farmer's chase,
// the stages from farmyard to forest, and the points each pickup is worth.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 462;
export const STEP = 1 / 60;

export const TURKEY = {
  x: 190,
  width: 52,
  height: 58,
  duckHeight: 34,
  jumpVelocity: -720,
  gravity: 1700,
  sprintBonus: 90,
};

export const FARMER = {
  startGap: 150,
  catchGap: 26,
  stumbleCloser: 36,
  recoverPerSecond: 9,
  lungeEverySeconds: 9,
  lungeCloser: 24,
};

export const RUN = {
  baseSpeed: 250,
  maxSpeed: 430,
  speedPerMetre: 0.055,
  pixelsPerMetre: 48,
  escapeMetres: 2000,
  lives: 3,
};

export const POINTS = { metre: 1, corn: 50, pie: 150, feather: 200 };

/** The four legs of the escape, in order: name, the metre it starts at, its sky. */
export const STAGES = [
  { name: 'Farmyard', from: 0, sky: '#f7c873', ground: '#b5772e', hills: '#d99a4e' },
  { name: 'Barn', from: 500, sky: '#f2a35e', ground: '#9c5a24', hills: '#c07f3a' },
  { name: 'Kitchen', from: 1100, sky: '#e88a4f', ground: '#7e4a20', hills: '#a86a33' },
  { name: 'Forest Dash', from: 1600, sky: '#8fb573', ground: '#5d7a3a', hills: '#6f9150' },
];

export const BEST_KEY = 'turkey-run-best-score';

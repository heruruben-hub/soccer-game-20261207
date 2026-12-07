// Lantern League — Rooftop Rumble: pitch geometry, kits and match tuning.
// A 5v5 night game on a caged city rooftop: the wire walls keep the ball
// live, so play never stops for throw-ins — only goals break the flow.

export const VIEW = { w: 1280, h: 720 };

// The playing rectangle. Goals sit in the margins beyond each goal line.
export const PITCH = { x: 76, y: 108, w: 1128, h: 540 };
export const GOAL = { depth: 34, halfMouth: 58 };

export const MATCH_SECONDS = 180; // a three-minute rooftop match
export const BALL_R = 9;
export const PLAYER_R = 15;

export const TEAMS = [
  {
    id: 'fox',
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#ff7a29',
    kitDark: '#c24e0e',
    stripe: '#fff3e2',
    shorts: '#3a1c07',
    keeper: '#ffd23f',
    attackDir: 1, // Foxes attack the right-hand goal
  },
  {
    id: 'owl',
    name: 'Jade Owls',
    short: 'OWL',
    kit: '#12b5a5',
    kitDark: '#0a7d71',
    stripe: '#e6fff9',
    shorts: '#06302c',
    keeper: '#c084fc',
    attackDir: -1, // Owls attack the left-hand goal
  },
];

// 5-a-side shape, as fractions of the pitch from the team's own goal.
// Roles drive the AI: the keeper guards, the anchor holds, wings stretch
// the cage, the striker hunts the far post.
export const FORMATION = [
  { role: 'keeper',  label: 'GK', fx: 0.035, fy: 0.50, pace: 0.92 },
  { role: 'anchor',  label: 'DF', fx: 0.24,  fy: 0.50, pace: 0.97 },
  { role: 'wing',    label: 'LW', fx: 0.40,  fy: 0.16, pace: 1.05 },
  { role: 'wing',    label: 'RW', fx: 0.40,  fy: 0.84, pace: 1.05 },
  { role: 'striker', label: 'ST', fx: 0.56,  fy: 0.50, pace: 1.08 },
];

export const TUNING = {
  playerSpeed: 248,       // px/s, jogging
  sprintBoost: 1.42,
  dribbleSpeed: 0.86,     // carrying the ball slows you a touch
  aiSpeed: 232,
  ballFriction: 0.62,     // velocity kept per second while rolling
  passSpeed: 520,
  shotSpeedMin: 560,
  shotSpeedMax: 980,
  tackleRange: 46,
  tackleCooldown: 0.85,
  staminaDrain: 0.34,     // per second of sprinting
  staminaRegen: 0.22,
  keeperReach: 35,
  celebrationSeconds: 2.4,
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const lerp = (a, b, t) => a + (b - a) * t;

// Deterministic little RNG so ?shot= scenes render identically every time.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

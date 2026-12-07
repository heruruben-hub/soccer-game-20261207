// Deterministic screenshot scenes (?shot=start|play|goal|end). Each one
// poses a real match state — same players, ball, scoreboard and clock the
// game itself draws — so captures show the game exactly as it plays.

import { PITCH, seededRandom } from './config.js';
import { pitchCy, burst } from './world.js';

const at = (fx, fy) => ({ x: PITCH.x + fx * PITCH.w, y: PITCH.y + fy * PITCH.h });

function place(m, team, slot, fx, fy, facing) {
  const p = m.players.find((q) => q.team === team && q.slot === slot);
  const pos = at(fx, fy);
  p.x = pos.x; p.y = pos.y; p.vx = 0; p.vy = 0;
  p.facing = facing;
  p.runPhase = slot * 1.7 + team;
  return p;
}

// A lively mid-attack shape: Foxes pouring forward, Owls scrambling back.
function attackingShape(m) {
  place(m, 0, 0, 0.045, 0.50, 0);            // Fox keeper
  place(m, 0, 1, 0.30, 0.62, -0.3);          // anchor stepping up
  place(m, 0, 2, 0.58, 0.14, 0.25);          // left wing hugging the line
  place(m, 0, 3, 0.66, 0.80, -0.35);         // right wing arriving late
  const striker = place(m, 0, 4, 0.72, 0.46, 0.1); // on the ball
  place(m, 1, 0, 0.955, 0.44, Math.PI);      // Owl keeper shading near post
  place(m, 1, 1, 0.80, 0.58, Math.PI - 0.4); // anchor closing down
  place(m, 1, 2, 0.62, 0.30, Math.PI + 0.3);
  place(m, 1, 3, 0.55, 0.68, Math.PI - 0.2);
  place(m, 1, 4, 0.44, 0.44, Math.PI + 0.15);
  m.ball.owner = striker;
  m.ball.lastTouch = striker;
  m.ball.x = striker.x + 22; m.ball.y = striker.y + 2;
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0;
  m.controlled = striker;
  return striker;
}

export function applyShot(m, name) {
  const rnd = seededRandom(4242);
  m.particles = [];
  m.banner = null;
  m.message = ''; m.messageT = 0;
  if (name === 'start') {
    attackingShape(m);
    // Kickoff line-up behind the title panel.
    for (const p of m.players) {
      p.x = p.homeX; p.y = p.homeY;
      p.facing = p.team === 0 ? 0 : Math.PI;
    }
    m.ball.owner = m.players.find((p) => p.team === 0 && p.role === 'striker');
    m.ball.x = PITCH.x + PITCH.w / 2; m.ball.y = pitchCy();
    m.score = [0, 0]; m.clock = 180;
    m.phase = 'title';
  } else if (name === 'play') {
    attackingShape(m);
    m.score = [2, 1];
    m.clock = 84; // 01:24 left, everything still to play for
    m.shots = [7, 5];
    m.phase = 'play';
    m.message = 'Foxes break — one more seals it!';
    m.messageT = 99;
  } else if (name === 'goal') {
    attackingShape(m);
    const striker = m.controlled;
    striker.x = at(0.86, 0.40).x; striker.y = at(0.86, 0.40).y;
    striker.facing = -0.5;
    m.ball.owner = null;
    m.ball.x = PITCH.x + PITCH.w + 20; // nestling in the Owl net
    m.ball.y = pitchCy() - 26;
    m.ball.z = 14;
    m.score = [3, 1];
    m.clock = 61;
    m.phase = 'goal';
    m.phaseT = 2.0;
    m.banner = { text: 'GOAL!', sub: 'Ember Foxes score — 3 : 1', team: 0, t: 2.0 };
    burst(m, PITCH.x + PITCH.w, pitchCy(), ['#ff7a29', '#ffffff', '#ffd23f', '#fff3e2'], 110, 340);
    for (const pt of m.particles) { pt.t = rnd() * 0.45; pt.x += pt.vx * pt.t; pt.y += pt.vy * pt.t; }
  } else if (name === 'end') {
    attackingShape(m);
    m.score = [3, 2];
    m.clock = 0;
    m.shots = [11, 9];
    m.possession = [96, 84];
    m.phase = 'fulltime';
  }
  return ['start', 'play', 'goal', 'end'].includes(name);
}

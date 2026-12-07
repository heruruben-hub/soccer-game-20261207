// Team AI: shape-shifting formations, pressing, support runs, keeper play,
// and decisions on the ball — dribble into space, pass under pressure,
// shoot when the goal opens up. Both teams run the same brain; the Foxes
// simply hand one shirt to the human.

import { PITCH, TEAMS, TUNING, clamp, dist } from './config.js';
import { pitchCy, goalX, movePlayer, keepOnPitch, burst } from './world.js';

export function kickBall(m, from, angle, speed, lift, events, kind) {
  const b = m.ball;
  b.owner = null;
  b.looseT = 0;
  b.x = from.x + Math.cos(angle) * 22;
  b.y = from.y + Math.sin(angle) * 22;
  b.vx = Math.cos(angle) * speed;
  b.vy = Math.sin(angle) * speed;
  b.vz = lift;
  b.z = lift > 0 ? 2 : 0;
  b.lastTouch = from;
  events.push({ type: kind, team: from.team });
}

function nearestOpponent(m, p) {
  let best = null, bd = Infinity;
  for (const q of m.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bd) { bd = d; best = q; }
  }
  return { player: best, d: bd };
}

function bestPassTarget(m, p) {
  const dir = TEAMS[p.team].attackDir;
  let best = null, score = -Infinity;
  for (const q of m.players) {
    if (q.team !== p.team || q === p || q.role === 'keeper') continue;
    const forward = (q.x - p.x) * dir;
    const space = nearestOpponent(m, q).d;
    const s = forward * 1.15 + Math.min(space, 220) - dist(p.x, p.y, q.x, q.y) * 0.35;
    if (s > score) { score = s; best = q; }
  }
  return best;
}

function passTo(m, p, target, events) {
  // Lead the runner a little so the pass travels into their stride.
  const lead = 0.32;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const angle = Math.atan2(ty - p.y, tx - p.x);
  const d = dist(p.x, p.y, tx, ty);
  kickBall(m, p, angle, clamp(d * 2.5, 330, TUNING.passSpeed + 140), 0, events, 'pass');
}

function shootAt(m, p, power, events) {
  const gx = goalX(1 - p.team);
  const aimY = pitchCy() + (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 30);
  const angle = Math.atan2(aimY - p.y, gx - p.x) + (Math.random() - 0.5) * 0.1;
  m.shots[p.team]++;
  kickBall(m, p, angle, TUNING.shotSpeedMin + power * (TUNING.shotSpeedMax - TUNING.shotSpeedMin),
    130 + power * 230, events, 'shot');
}

function decideOnBall(m, p, events) {
  const dir = TEAMS[p.team].attackDir;
  const gx = goalX(1 - p.team);
  const goalDist = Math.abs(gx - p.x);
  const pressure = nearestOpponent(m, p).d;
  const central = Math.abs(p.y - pitchCy()) < 195;
  if (goalDist < 285 && central && Math.random() < 0.62) {
    shootAt(m, p, clamp(1 - goalDist / 420, 0.35, 1), events);
    return;
  }
  if (pressure < 92 && Math.random() < 0.72) {
    const t = bestPassTarget(m, p);
    if (t) { passTo(m, p, t, events); return; }
  }
  // Dribble: toward goal, veering away from the nearest challenger.
  const foe = nearestOpponent(m, p).player;
  let tx = gx, ty = pitchCy() + (p.y - pitchCy()) * 0.45;
  if (foe && pressure < 150) ty += (p.y < foe.y ? -120 : 120);
  p.tx = clamp(tx, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  p.ty = clamp(ty, PITCH.y + 34, PITCH.y + PITCH.h - 34);
  void dir;
}

function keeperTarget(m, p) {
  const b = m.ball;
  const gx = goalX(p.team);
  const dir = TEAMS[p.team].attackDir;
  // Hug the line, shade toward the ball, step out when it comes close.
  const ballDist = Math.abs(b.x - gx);
  const out = ballDist < 240 ? 52 : 30;
  return {
    x: gx + dir * out,
    y: clamp(pitchCy() + (b.y - pitchCy()) * 0.74, pitchCy() - 94, pitchCy() + 94),
  };
}

function shapeTarget(m, p) {
  const b = m.ball;
  const dir = TEAMS[p.team].attackDir;
  const weHaveIt = b.owner && b.owner.team === p.team;
  const theyHaveIt = b.owner && b.owner.team !== p.team;
  // The whole shape slides with the ball; attackers push up, defenders drop.
  const slide = (b.x - (PITCH.x + PITCH.w / 2)) * 0.34;
  let tx = p.homeX + slide;
  let ty = p.homeY + (b.y - pitchCy()) * 0.16;
  if (weHaveIt && p.role !== 'anchor') tx += dir * 90;       // support run
  if (theyHaveIt && p.role === 'anchor') tx -= dir * 46;     // protect the box
  if (p.role === 'wing') ty = p.homeY + (b.y - pitchCy()) * 0.08; // stay wide
  return {
    x: clamp(tx, PITCH.x + 26, PITCH.x + PITCH.w - 26),
    y: clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30),
  };
}

export function stepAI(m, dt, events) {
  const b = m.ball;
  // Who presses? The nearest outfielder of the team without the ball.
  const presser = [null, null];
  for (let t = 0; t < 2; t++) {
    let bd = Infinity;
    for (const p of m.players) {
      if (p.team !== t || p.role === 'keeper') continue;
      if (p === m.controlled) continue;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bd) { bd = d; presser[t] = p; }
    }
  }

  for (const p of m.players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.stamina = clamp(p.stamina + TUNING.staminaRegen * dt * 0.6, 0, 1);
    if (p === m.controlled) continue;

    if (p.lunge > 0) {
      p.lunge -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      keepOnPitch(p);
      continue;
    }

    const speed = TUNING.aiSpeed * p.pace * (b.owner === p ? 0.9 : 1);
    if (p.role === 'keeper') {
      if (b.owner === p) {
        // Roll it out to the widest teammate.
        p.think -= dt;
        if (p.think <= 0) {
          const t = bestPassTarget(m, p);
          if (t) passTo(m, p, t, events);
          p.think = 0.6;
        }
      } else {
        const t = keeperTarget(m, p);
        movePlayer(p, t.x, t.y, speed * 1.12, dt);
        p.facing = Math.atan2(b.y - p.y, b.x - p.x);
      }
      continue;
    }

    if (b.owner === p) {
      p.think -= dt;
      if (p.think <= 0) { decideOnBall(m, p, events); p.think = 0.22 + Math.random() * 0.2; }
      if (b.owner === p) movePlayer(p, p.tx, p.ty, speed, dt);
      continue;
    }

    const defending = !b.owner || b.owner.team !== p.team;
    if (defending && presser[p.team] === p) {
      // Press the carrier (or chase the loose ball) and tackle in range.
      const tx = b.owner ? b.owner.x : b.x + b.vx * 0.18;
      const ty = b.owner ? b.owner.y : b.y + b.vy * 0.18;
      movePlayer(p, tx, ty, speed * 1.04, dt);
      if (b.owner && b.owner.team !== p.team && dist(p.x, p.y, b.owner.x, b.owner.y) < 40
          && p.tackleCd <= 0 && Math.random() < dt * 2.6) {
        tryTackle(m, p, events);
      }
    } else if (!b.owner && presser[p.team] !== p && dist(p.x, p.y, b.x, b.y) < 130) {
      movePlayer(p, b.x, b.y, speed, dt); // second man to a loose ball
    } else {
      const t = shapeTarget(m, p);
      movePlayer(p, t.x, t.y, speed * 0.88, dt);
    }
    keepOnPitch(p);
  }
}

// A lunging tackle: win the ball cleanly in range, or slide past and
// need a moment to recover. Shared by AI pressers and the human.
export function tryTackle(m, p, events) {
  const b = m.ball;
  p.tackleCd = TUNING.tackleCooldown;
  p.lunge = 0.28;
  const angle = Math.atan2(b.y - p.y, b.x - p.x);
  p.facing = angle;
  p.vx = Math.cos(angle) * 430;
  p.vy = Math.sin(angle) * 430;
  if (b.owner && b.owner.team !== p.team && dist(p.x, p.y, b.owner.x, b.owner.y) < TUNING.tackleRange + 14) {
    const victim = b.owner;
    b.owner = p;
    b.lastTouch = p;
    victim.vx *= 0.3; victim.vy *= 0.3;
    burst(m, b.x, b.y, ['#ffffff', TEAMS[p.team].kit], 12, 150);
    events.push({ type: 'tackle', team: p.team });
    if (p.team === 0) m.controlled = p;
    return true;
  }
  events.push({ type: 'slide', team: p.team });
  return false;
}

// Match state: players, ball physics, goals, kickoffs and the clock.
// The rooftop cage bounces the ball back into play everywhere except
// through a goal mouth, where it settles in the net.

import { PITCH, GOAL, TEAMS, FORMATION, MATCH_SECONDS, BALL_R, PLAYER_R, TUNING, clamp, dist } from './config.js';

export const pitchCx = () => PITCH.x + PITCH.w / 2;
export const pitchCy = () => PITCH.y + PITCH.h / 2;
export const goalX = (teamIdx) => (teamIdx === 0 ? PITCH.x : PITCH.x + PITCH.w);

function homeSpot(teamIdx, slot) {
  const f = FORMATION[slot];
  const dir = TEAMS[teamIdx].attackDir;
  const ownGoalX = goalX(teamIdx);
  return {
    x: ownGoalX + dir * f.fx * PITCH.w,
    y: PITCH.y + f.fy * PITCH.h,
  };
}

export function makePlayer(teamIdx, slot) {
  const home = homeSpot(teamIdx, slot);
  return {
    team: teamIdx,
    slot,
    role: FORMATION[slot].role,
    label: FORMATION[slot].label,
    pace: FORMATION[slot].pace,
    x: home.x, y: home.y, homeX: home.x, homeY: home.y,
    vx: 0, vy: 0,
    facing: TEAMS[teamIdx].attackDir > 0 ? 0 : Math.PI,
    runPhase: Math.random() * 6.28,
    stamina: 1,
    tackleCd: 0,
    lunge: 0,          // seconds of slide-tackle lunge left
    think: Math.random() * 0.3,
    tx: home.x, ty: home.y, // AI movement target
  };
}

export function createMatch() {
  const players = [];
  for (let t = 0; t < 2; t++) for (let s = 0; s < FORMATION.length; s++) players.push(makePlayer(t, s));
  return {
    phase: 'title', // title | kickoff | play | goal | paused | fulltime
    phaseT: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    shots: [0, 0],
    possession: [0, 0],
    players,
    ball: { x: pitchCx(), y: pitchCy(), vx: 0, vy: 0, z: 0, vz: 0, owner: null, looseT: 0, spin: 0, lastTouch: null },
    controlled: players[4], // the Foxes striker starts under your thumb
    charge: 0,              // shot power being wound up, 0..1
    charging: false,
    banner: null,           // { text, sub, team, t }
    particles: [],
    shake: 0,
    kickoffTeam: 0,
    scorer: null,
    message: '',
    messageT: 0,
  };
}

export function resetKickoff(m, concedingTeam) {
  for (const p of m.players) {
    const home = homeSpot(p.team, p.slot);
    p.x = home.x; p.y = home.y; p.vx = 0; p.vy = 0; p.lunge = 0;
    p.facing = TEAMS[p.team].attackDir > 0 ? 0 : Math.PI;
  }
  m.ball.x = pitchCx(); m.ball.y = pitchCy();
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0;
  // The team that conceded restarts with the ball at the centre spot.
  const taker = m.players.find((p) => p.team === concedingTeam && p.role === 'striker');
  taker.x = pitchCx() - TEAMS[concedingTeam].attackDir * 26;
  taker.y = pitchCy();
  m.ball.owner = taker;
  m.ball.lastTouch = taker;
  m.controlled = m.players.find((p) => p.team === 0 && p.role === 'striker');
  m.charge = 0; m.charging = false;
}

export function startMatch(m) {
  m.score = [0, 0]; m.shots = [0, 0]; m.possession = [0, 0];
  m.clock = MATCH_SECONDS;
  m.particles = [];
  resetKickoff(m, 0);
  m.phase = 'kickoff'; m.phaseT = 1.1;
  m.banner = { text: 'KICK OFF', sub: 'Ember Foxes vs Jade Owls — three minutes under the lanterns', team: null, t: 1.1 };
}

export function burst(m, x, y, colors, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    m.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35,
      life: 0.7 + Math.random() * 0.9, t: 0,
      size: 2.5 + Math.random() * 4,
      color: colors[(Math.random() * colors.length) | 0],
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12,
    });
  }
}

function onGoal(m, scoringTeam, events) {
  m.score[scoringTeam]++;
  m.scorer = scoringTeam;
  m.phase = 'goal';
  m.phaseT = TUNING.celebrationSeconds;
  m.shake = 7;
  const gx = goalX(1 - scoringTeam);
  burst(m, gx, pitchCy(), [TEAMS[scoringTeam].kit, '#ffffff', '#ffd23f', TEAMS[scoringTeam].stripe], 90, 320);
  m.banner = {
    text: 'GOAL!',
    sub: `${TEAMS[scoringTeam].name} score — ${m.score[0]} : ${m.score[1]}`,
    team: scoringTeam, t: TUNING.celebrationSeconds,
  };
  events.push({ type: 'goal', team: scoringTeam });
}

// Ball step: rolling friction, rising shots (z), cage bounces, goal check,
// and loose-ball pickups. Returns nothing; pushes sound-worthy events.
export function stepBall(m, dt, events) {
  const b = m.ball;
  if (b.owner) {
    const o = b.owner;
    const lead = PLAYER_R + BALL_R - 3;
    b.x = o.x + Math.cos(o.facing) * lead;
    b.y = o.y + Math.sin(o.facing) * lead;
    b.vx = o.vx; b.vy = o.vy; b.z = 0; b.vz = 0;
    m.possession[o.team] += dt;
    return;
  }
  b.looseT += dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const keep = Math.pow(TUNING.ballFriction, dt);
  b.vx *= keep; b.vy *= keep;
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.045;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 1500 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; events.push({ type: 'bounce' }); }
  }

  const cy = pitchCy();
  const inMouth = Math.abs(b.y - cy) < GOAL.halfMouth - 4;
  // Goals: crossing a goal line inside the mouth, under the bar. Only in
  // live play — during the celebration the ball just settles in the net.
  if (m.phase === 'play' && b.z < 46) {
    if (b.x < PITCH.x - 6 && inMouth) return onGoal(m, 1, events);
    if (b.x > PITCH.x + PITCH.w + 6 && inMouth) return onGoal(m, 0, events);
  }
  // Cage walls: top, bottom, and the end fences beside each goal.
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.72; events.push({ type: 'fence' }); }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.72; events.push({ type: 'fence' }); }
  const leftLimit = inMouth && b.z < 46 ? PITCH.x - GOAL.depth + BALL_R : PITCH.x + BALL_R;
  const rightLimit = inMouth && b.z < 46 ? PITCH.x + PITCH.w + GOAL.depth - BALL_R : PITCH.x + PITCH.w - BALL_R;
  if (b.x < leftLimit) { b.x = leftLimit; b.vx = Math.abs(b.vx) * 0.72; events.push({ type: 'fence' }); }
  if (b.x > rightLimit) { b.x = rightLimit; b.vx = -Math.abs(b.vx) * 0.72; events.push({ type: 'fence' }); }

  // Pickups: a slow ball is gathered; a fast one deflects off bodies.
  if (b.looseT > 0.12) {
    for (const p of m.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d > PLAYER_R + BALL_R + 2) continue;
      const speed = Math.hypot(b.vx, b.vy);
      const reach = p.role === 'keeper' ? TUNING.keeperReach : PLAYER_R + BALL_R;
      if (d > reach) continue;
      if (speed < 545 || (p.role === 'keeper' && speed < 810 && b.z < 34)) {
        b.owner = p; b.lastTouch = p; b.vx = 0; b.vy = 0; b.z = 0;
        p.facing = Math.atan2(b.y - p.y, b.x - p.x);
        events.push({ type: p.role === 'keeper' ? 'catch' : 'pickup', team: p.team });
        if (p.team === 0 && p.role !== 'keeper') m.controlled = p;
        return;
      }
      // Blocked: the ball ricochets away and loses most of its pace.
      const nx = (b.x - p.x) / (d || 1), ny = (b.y - p.y) / (d || 1);
      const dot = b.vx * nx + b.vy * ny;
      b.vx = (b.vx - 2 * dot * nx) * 0.42;
      b.vy = (b.vy - 2 * dot * ny) * 0.42;
      b.x = p.x + nx * (PLAYER_R + BALL_R + 3);
      b.y = p.y + ny * (PLAYER_R + BALL_R + 3);
      b.lastTouch = p;
      events.push({ type: 'block', team: p.team });
      burst(m, b.x, b.y, ['#ffffff', TEAMS[p.team].kit], 10, 130);
      return;
    }
  }
}

export function stepClock(m, dt, events) {
  if (m.phase !== 'play' && m.phase !== 'goal') return;
  m.clock -= dt;
  if (m.clock <= 0) {
    m.clock = 0;
    m.phase = 'fulltime';
    m.phaseT = 0;
    m.banner = null;
    events.push({ type: 'fulltime' });
  }
}

export function stepParticles(m, dt) {
  for (const pt of m.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 520 * dt;
    pt.vx *= Math.pow(0.4, dt);
    pt.rot += pt.vr * dt;
  }
  m.particles = m.particles.filter((pt) => pt.t < pt.life);
  m.shake = Math.max(0, m.shake - dt * 16);
  if (m.banner) { m.banner.t -= dt; if (m.banner.t <= 0) m.banner = null; }
  if (m.messageT > 0) m.messageT -= dt;
}

export function movePlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const step = Math.min(d, speed * dt);
  p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.facing = Math.atan2(dy, dx);
  p.runPhase += dt * speed * 0.055;
}

export function keepOnPitch(p) {
  p.x = clamp(p.x, PITCH.x + 10, PITCH.x + PITCH.w - 10);
  p.y = clamp(p.y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
}

export function clockText(m) {
  const s = Math.max(0, Math.ceil(m.clock));
  return `${String((s / 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

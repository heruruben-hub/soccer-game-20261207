// Lantern League — Rooftop Rumble: the game loop and the human's boots.
// You are the Ember Foxes: move, sprint, pass into space, charge rising
// shots, slide-tackle and switch shirts while your teammates shape runs
// and the Jade Owls press. Three minutes, most goals wins the rooftop.

import { VIEW, TEAMS, TUNING, clamp, dist } from './config.js';
import { createMatch, startMatch, resetKickoff, stepBall, stepClock, stepParticles, keepOnPitch } from './world.js';
import { stepAI, tryTackle, kickBall } from './ai.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const match = createMatch();

function fitStage() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h, 1.35);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitStage);
fitStage();

// Screenshot scenes freeze a posed match; normal play starts at the title.
const shotName = new URLSearchParams(location.search).get('shot');
const shotMode = shotName ? applyShot(match, shotName) : false;
if (shotMode) input.mouse.x = match.controlled.x + 260, input.mouse.y = match.controlled.y - 30;

function say(text) {
  match.message = text;
  match.messageT = 2.6;
}

function humanPass(events) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0) return;
  // Pass to the teammate best aligned with the mouse aim.
  const aim = Math.atan2(input.mouse.y - owner.y, input.mouse.x - owner.x);
  let best = null, bestScore = -Infinity;
  for (const q of match.players) {
    if (q.team !== 0 || q === owner || q.role === 'keeper') continue;
    const a = Math.atan2(q.y - owner.y, q.x - owner.x);
    let diff = Math.abs(a - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const score = -diff * 260 - dist(owner.x, owner.y, q.x, q.y) * 0.22 + (q.x - owner.x) * 0.3;
    if (score > bestScore) { bestScore = score; best = q; }
  }
  if (!best) return;
  const lead = 0.3;
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  const angle = Math.atan2(ty - owner.y, tx - owner.x);
  const d = dist(owner.x, owner.y, tx, ty);
  kickBall(match, owner, angle, clamp(d * 2.6, 340, TUNING.passSpeed + 160), 0, events, 'pass');
  match.controlled = best; // you become the runner receiving it
}

function humanShoot(events) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0) return;
  const power = clamp(match.charge, 0.12, 1);
  const aim = Math.atan2(input.mouse.y - owner.y, input.mouse.x - owner.x);
  // A fully wound shot sprays a little; a placed one stays true.
  const spray = (Math.random() - 0.5) * 0.09 * power * power;
  match.shots[0]++;
  kickBall(match, owner, aim + spray,
    TUNING.shotSpeedMin + power * (TUNING.shotSpeedMax - TUNING.shotSpeedMin),
    110 + power * 260, events, 'shot');
  match.charge = 0;
  match.charging = false;
}

function switchPlayer() {
  // Nearest Fox outfielder to the ball who is not already yours.
  let best = null, bd = Infinity;
  for (const p of match.players) {
    if (p.team !== 0 || p.role === 'keeper' || p === match.controlled) continue;
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) match.controlled = best;
}

function stepHuman(dt, events) {
  const p = match.controlled;
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  if (p.lunge > 0) {
    p.lunge -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    keepOnPitch(p);
    return;
  }
  const mv = input.moveVector();
  const carrying = match.ball.owner === p;
  const wantsSprint = input.sprinting() && p.stamina > 0.02 && (mv.x || mv.y);
  if (wantsSprint) p.stamina = clamp(p.stamina - TUNING.staminaDrain * dt, 0, 1);
  else p.stamina = clamp(p.stamina + TUNING.staminaRegen * dt, 0, 1);
  let speed = TUNING.playerSpeed * p.pace;
  if (wantsSprint) speed *= TUNING.sprintBoost;
  if (carrying) speed *= TUNING.dribbleSpeed;
  if (match.charging) speed *= 0.45; // planting your feet to strike
  p.vx = mv.x * speed;
  p.vy = mv.y * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (mv.x || mv.y) {
    p.facing = Math.atan2(mv.y, mv.x);
    p.runPhase += dt * speed * 0.055;
  } else if (carrying) {
    p.facing = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  }
  keepOnPitch(p);

  if (input.take('pass') || input.take('clickPass')) humanPass(events);
  if (input.take('shoot') && carrying) { match.charging = true; match.charge = 0; }
  if (match.charging) {
    if (!carrying) { match.charging = false; match.charge = 0; }
    else if (input.shootHeld()) match.charge = clamp(match.charge + dt * 1.5, 0, 1);
    else humanShoot(events);
  }
  if (input.take('tackle') && p.tackleCd <= 0 && !carrying) tryTackle(match, p, events);
  if (input.take('switch')) switchPlayer();
}

function step(dt) {
  const events = [];
  if (input.take('mute')) say(audio.toggleMute() ? 'Sound off' : 'Sound on');

  if (match.phase === 'title' || match.phase === 'fulltime') {
    if (input.take('confirm') || input.take('clickPass') || input.take('rematch')) {
      audio.unlock();
      startMatch(match);
      events.push({ type: 'kickoff' });
    }
    stepParticles(match, dt);
    input.clearPressed();
    return events;
  }
  if (match.phase === 'paused') {
    if (input.take('pause')) match.phase = 'play';
    if (input.take('rematch')) { startMatch(match); events.push({ type: 'kickoff' }); }
    input.clearPressed();
    return events;
  }
  if (input.take('pause')) { match.phase = 'paused'; input.clearPressed(); return events; }

  if (match.phase === 'kickoff') {
    match.phaseT -= dt;
    stepParticles(match, dt);
    if (match.phaseT <= 0) { match.phase = 'play'; match.banner = null; }
    input.clearPressed();
    return events;
  }
  if (match.phase === 'goal') {
    match.phaseT -= dt;
    stepBall(match, dt, events); // the ball settles in the net
    stepParticles(match, dt);
    stepClock(match, dt, events);
    if (match.phaseT <= 0 && match.phase === 'goal') {
      resetKickoff(match, 1 - match.scorer);
      match.phase = 'kickoff';
      match.phaseT = 0.9;
      match.banner = { text: 'KICK OFF', sub: `${TEAMS[1 - match.scorer].name} restart`, team: null, t: 0.9 };
      events.push({ type: 'kickoff' });
    }
    input.clearPressed();
    return events;
  }

  // Live play.
  stepHuman(dt, events);
  stepAI(match, dt, events);
  stepBall(match, dt, events);
  stepClock(match, dt, events);
  stepParticles(match, dt);
  if (match.clock <= 10.05 && match.clock > 9.95) say('Ten seconds — shoot!');
  input.clearPressed();
  return events;
}

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 1 / 30);
  last = now;
  elapsed += dt;
  if (!shotMode) {
    const events = step(dt);
    for (const e of events) audio.play(e);
  } else {
    stepParticles(match, 0); // keep the posed scene perfectly still
  }
  drawScene(ctx, match, input, audio.muted, shotMode ? 1.25 : elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

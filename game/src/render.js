// Drawing the rooftop: night skyline, string lanterns, a striped pitch
// with full markings, netted goals, readable kits, the scoreboard clock,
// and the title / goal / full-time screens layered over live play.

import { VIEW, PITCH, GOAL, TEAMS, PLAYER_R, BALL_R, clamp, seededRandom } from './config.js';
import { pitchCx, pitchCy, clockText } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

// A fixed skyline so the city never reshuffles between frames.
const skyline = (() => {
  const rnd = seededRandom(20261207);
  const towers = [];
  let x = -10;
  while (x < VIEW.w + 10) {
    const w = 34 + rnd() * 64;
    const h = 26 + rnd() * 58;
    const windows = [];
    for (let i = 0; i < 26; i++) {
      if (rnd() < 0.55) windows.push([4 + rnd() * (w - 10), 6 + rnd() * (h - 12), rnd()]);
    }
    towers.push({ x, w, h, windows });
    x += w + 3 + rnd() * 10;
  }
  return towers;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndCity(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#0d1433');
  grad.addColorStop(0.55, '#18204a');
  grad.addColorStop(1, '#241b3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Stars and a low moon.
  const rnd = seededRandom(77);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i++) {
    const sx = rnd() * VIEW.w, sy = rnd() * 96;
    ctx.globalAlpha = 0.25 + rnd() * 0.7;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f7e8b8';
  ctx.beginPath(); ctx.arc(1196, 44, 21, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#111a3e';
  ctx.beginPath(); ctx.arc(1186, 38, 18, 0, 6.29); ctx.fill();
  // Skyline silhouettes with lit windows, behind the scoreboard.
  for (const tw of skyline) {
    ctx.fillStyle = '#0a0f28';
    ctx.fillRect(tw.x, 104 - tw.h, tw.w, tw.h);
    for (const [wx, wy, lit] of tw.windows) {
      ctx.fillStyle = lit > 0.8 ? 'rgba(255,209,102,0.95)' : 'rgba(255,209,102,0.45)';
      ctx.fillRect(tw.x + wx, 104 - tw.h + wy, 3.4, 4.6);
    }
  }
  void t;
}

function drawLanternString(ctx, x0, x1, y, sag, t, phase) {
  const bulbs = 17;
  ctx.strokeStyle = 'rgba(20,16,40,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const x = x0 + (x1 - x0) * u;
    const yy = y + Math.sin(u * Math.PI) * sag;
    if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  const colors = ['#ffb347', '#ff7a29', '#ffd23f', '#12b5a5', '#ff5d8f'];
  for (let i = 0; i < bulbs; i++) {
    const u = (i + 0.5) / bulbs;
    const x = x0 + (x1 - x0) * u;
    const yy = y + Math.sin(u * Math.PI) * sag + 9;
    const sway = Math.sin(t * 1.6 + phase + i * 0.7) * 1.6;
    const glow = ctx.createRadialGradient(x + sway, yy, 1, x + sway, yy, 17);
    glow.addColorStop(0, colors[i % colors.length]);
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + sway, yy, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.ellipse(x + sway, yy, 5.4, 7, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x + sway - 1.6, yy - 2.4, 1.7, 2.4, 0, 0, 6.29); ctx.fill();
  }
}

function drawPitch(ctx) {
  // Rooftop slab under the pitch.
  ctx.fillStyle = '#2c2f45';
  roundRect(ctx, 26, 92, VIEW.w - 52, PITCH.h + 44, 14); ctx.fill();
  ctx.fillStyle = '#343856';
  roundRect(ctx, 32, 98, VIEW.w - 64, PITCH.h + 32, 12); ctx.fill();

  // Mowing stripes.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1e8a4c' : '#23a257';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Floodlight sheen.
  const sheen = ctx.createRadialGradient(pitchCx(), pitchCy() - 130, 80, pitchCx(), pitchCy(), 820);
  sheen.addColorStop(0, 'rgba(255,255,220,0.16)');
  sheen.addColorStop(1, 'rgba(0,0,30,0.20)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(pitchCx(), PITCH.y); ctx.lineTo(pitchCx(), PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(pitchCx(), pitchCy(), 86, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(pitchCx(), pitchCy(), 5, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 148), pitchCy() - 158, 148, 316);   // box
    ctx.strokeRect(Math.min(gx, gx + dir * 58), pitchCy() - 84, 58, 168);      // six-yard
    ctx.beginPath();
    ctx.arc(gx + dir * 104, pitchCy(), 4.5, 0, 6.29); ctx.fill();              // spot
    ctx.beginPath();
    ctx.arc(gx + dir * 148, pitchCy(), 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93, dir < 0);
    ctx.stroke();                                                                // arc
  }
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath(); ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  // Cage fence hint along the touchlines.
  ctx.strokeStyle = 'rgba(200,215,255,0.28)';
  ctx.lineWidth = 1.4;
  for (let x = PITCH.x; x <= PITCH.x + PITCH.w; x += 26) {
    ctx.beginPath(); ctx.moveTo(x, PITCH.y - 7); ctx.lineTo(x + 9, PITCH.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, PITCH.y + PITCH.h + 7); ctx.lineTo(x + 9, PITCH.y + PITCH.h); ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 0 ? -1 : 1; // net sits outside the pitch
  const x0 = Math.min(gx, gx + dir * GOAL.depth);
  const y0 = pitchCy() - GOAL.halfMouth;
  ctx.fillStyle = 'rgba(240,248,255,0.16)';
  ctx.fillRect(x0, y0, GOAL.depth, GOAL.halfMouth * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (GOAL.depth / 4) * i, y0);
    ctx.lineTo(x0 + (GOAL.depth / 4) * i, y0 + GOAL.halfMouth * 2);
    ctx.stroke();
  }
  for (let i = 1; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + (GOAL.halfMouth * 2 / 7) * i);
    ctx.lineTo(x0 + GOAL.depth, y0 + (GOAL.halfMouth * 2 / 7) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(x0, y0, GOAL.depth, GOAL.halfMouth * 2);
  ctx.fillStyle = TEAMS[side].kit;
  ctx.fillRect(side === 0 ? gx - 3 : gx - 1.5, y0 - 3, 4.5, GOAL.halfMouth * 2 + 6);
}

function drawCrest(ctx, team, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = team.kit;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  if (team.id === 'fox') {
    // Pointed ears and a muzzle: a fox face in three strokes.
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, -r * 0.25); ctx.lineTo(-r * 0.5, -r * 0.85); ctx.lineTo(-r * 0.1, -r * 0.45);
    ctx.lineTo(r * 0.1, -r * 0.45); ctx.lineTo(r * 0.5, -r * 0.85); ctx.lineTo(r * 0.62, -r * 0.25);
    ctx.lineTo(0, r * 0.78);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = team.kitDark;
    ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.08, r * 0.11, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.28, -r * 0.08, r * 0.11, 0, 6.29); ctx.fill();
  } else {
    // Two big owl eyes over a small beak.
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.14, r * 0.3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.14, r * 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = team.kitDark;
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.14, r * 0.14, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.14, r * 0.14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * 0.28); ctx.lineTo(r * 0.16, r * 0.28); ctx.lineTo(0, r * 0.58);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, m, p, t) {
  const team = TEAMS[p.team];
  const isKeeper = p.role === 'keeper';
  const kit = isKeeper ? team.keeper : team.kit;
  const speed = Math.hypot(p.vx, p.vy);
  const bob = speed > 24 ? Math.sin(p.runPhase) * 1.7 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + PLAYER_R - 2, PLAYER_R * 0.95, 6, 0, 0, 6.29); ctx.fill();
  // Controlled marker: a pulsing ring and a chevron overhead.
  if (p === m.controlled && (m.phase === 'play' || m.phase === 'kickoff')) {
    const pulse = 1 + Math.sin(t * 6) * 0.07;
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, (PLAYER_R + 6) * pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffe45e';
    const cy = p.y - PLAYER_R - 17 + Math.sin(t * 6) * 2.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 8, cy); ctx.lineTo(p.x + 8, cy); ctx.lineTo(p.x, cy + 9);
    ctx.closePath(); ctx.fill();
  }
  // Boots, swinging with the run cycle.
  const fx = Math.cos(p.facing), fy = Math.sin(p.facing);
  const px = -fy, py = fx;
  ctx.fillStyle = '#1c1c28';
  for (const sideSign of [-1, 1]) {
    const swing = speed > 24 ? Math.sin(p.runPhase + (sideSign > 0 ? 0 : Math.PI)) * 7 : 0;
    const bx = p.x + px * sideSign * 8 + fx * (9 + swing);
    const by = p.y + py * sideSign * 8 + fy * (9 + swing);
    ctx.beginPath(); ctx.arc(bx, by, 4.6, 0, 6.29); ctx.fill();
  }
  // Body: kit disc with a sash stripe and darker shorts arc behind.
  ctx.fillStyle = team.shorts;
  ctx.beginPath(); ctx.arc(p.x - fx * 5, p.y - fy * 5 + bob * 0.4, PLAYER_R - 2.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = kit;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R, 0, 6.29); ctx.clip();
  ctx.strokeStyle = isKeeper ? 'rgba(30,20,60,0.55)' : team.stripe;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(p.x - px * PLAYER_R - fx * 4, p.y - py * PLAYER_R - fy * 4 + bob * 0.4);
  ctx.lineTo(p.x + px * PLAYER_R - fx * 4, p.y + py * PLAYER_R - fy * 4 + bob * 0.4);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R, 0, 6.29); ctx.stroke();
  // Head, leaning into the run.
  const hx = p.x + fx * 5, hy = p.y + fy * 5 + bob * 0.4;
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(hx, hy, 7.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.team === 0 ? '#4a2a12' : '#14202b';
  ctx.beginPath(); ctx.arc(hx - fx * 2.2, hy - fy * 2.2, 6.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(hx + fx * 2.6, hy + fy * 2.6, 5.2, 0, 6.29); ctx.fill();
  // Role tag under the boots, readable at a glance.
  ctx.font = `bold 10.5px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeText(p.label, p.x, p.y + PLAYER_R + 9);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fillText(p.label, p.x, p.y + PLAYER_R + 9);
}

function drawBall(ctx, m) {
  const b = m.ball;
  const lift = b.z;
  const scale = 1 + lift * 0.006;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + lift * 0.22, b.y + 7, BALL_R * (1 - clamp(lift / 320, 0, 0.45)), 4.6, 0, 0, 6.29);
  ctx.fill();
  const by = b.y - lift * 0.62;
  const r = BALL_R * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,48,0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#20264a';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.21, 0, 6.29);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.24, 0, 6.29); ctx.fill();
}

function drawScoreboard(ctx, m, t) {
  const w = 560, x = (VIEW.w - w) / 2, y = 14, h = 66;
  ctx.fillStyle = 'rgba(8,12,34,0.88)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  drawCrest(ctx, TEAMS[0], x + 44, y + h / 2, 23);
  drawCrest(ctx, TEAMS[1], x + w - 44, y + h / 2, 23);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb37a';
  ctx.font = `bold 21px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('EMBER FOXES', x + 78, y + h / 2 + 1);
  ctx.fillStyle = '#7fe8da';
  ctx.textAlign = 'right';
  ctx.fillText('JADE OWLS', x + w - 78, y + h / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${m.score[0]} – ${m.score[1]}`, VIEW.w / 2, y + 27);
  // Clock pill, pulsing red inside the last ten seconds.
  const urgent = m.clock <= 10 && m.phase === 'play';
  ctx.fillStyle = urgent && Math.sin(t * 9) > 0 ? '#e63946' : '#ffd23f';
  roundRect(ctx, VIEW.w / 2 - 38, y + h - 24, 76, 21, 10); ctx.fill();
  ctx.fillStyle = '#23180a';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(clockText(m), VIEW.w / 2, y + h - 13);
}

function drawBottomBar(ctx, m, muted) {
  ctx.fillStyle = 'rgba(8,12,34,0.82)';
  roundRect(ctx, 26, VIEW.h - 52, VIEW.w - 52, 40, 12); ctx.fill();
  ctx.fillStyle = '#cfd8ff';
  ctx.font = `600 15.5px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Shift sprint · J / click pass (mouse aims) · hold Space shoot · L tackle · Q switch · P pause · M mute', 44, VIEW.h - 31);
  // Sprint stamina of the controlled player.
  const p = m.controlled;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, VIEW.w - 236, VIEW.h - 40, 150, 12, 6); ctx.fill();
  ctx.fillStyle = p.stamina > 0.3 ? '#7CFC9A' : '#ff5964';
  roundRect(ctx, VIEW.w - 236, VIEW.h - 40, 150 * clamp(p.stamina, 0, 1), 12, 6); ctx.fill();
  ctx.fillStyle = '#cfd8ff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'MUTED' : 'STAMINA', VIEW.w - 246, VIEW.h - 31);
  ctx.textAlign = 'left';
}

function drawAimGuide(ctx, m, input) {
  if (m.phase !== 'play' || !m.ball.owner || m.ball.owner.team !== 0) return;
  const o = m.ball.owner;
  const a = Math.atan2(input.mouse.y - o.y, input.mouse.x - o.x);
  const len = m.charging ? 60 + m.charge * 190 : 54;
  ctx.save();
  ctx.strokeStyle = m.charging ? '#ff5964' : 'rgba(255,228,94,0.75)';
  ctx.lineWidth = m.charging ? 5 : 3;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(o.x + Math.cos(a) * 24, o.y + Math.sin(a) * 24);
  ctx.lineTo(o.x + Math.cos(a) * (24 + len), o.y + Math.sin(a) * (24 + len));
  ctx.stroke();
  ctx.setLineDash([]);
  if (m.charging) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, o.x - 34, o.y - 52, 68, 11, 5); ctx.fill();
    ctx.fillStyle = m.charge > 0.85 ? '#ff5964' : '#ffd23f';
    roundRect(ctx, o.x - 32, o.y - 50, 64 * m.charge, 7, 3.5); ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, m) {
  if (!m.banner) return;
  const b = m.banner;
  const pop = clamp(1.6 - b.t, 0, 1);
  const scale = 0.7 + 0.3 * Math.min(1, pop * 3);
  ctx.save();
  ctx.translate(VIEW.w / 2, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(b.t / 0.35, 0, 1);
  ctx.fillStyle = 'rgba(8,12,34,0.82)';
  roundRect(ctx, -330, -74, 660, 148, 22); ctx.fill();
  ctx.strokeStyle = b.team === null ? '#ffd23f' : TEAMS[b.team].kit;
  ctx.lineWidth = 4;
  roundRect(ctx, -330, -74, 660, 148, 22); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 72px ${FONT}`;
  ctx.fillText(b.text, 0, -18);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `600 21px ${FONT}`;
  ctx.fillText(b.sub, 0, 40);
  ctx.restore();
}

function panel(ctx, w, h) {
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2;
  ctx.fillStyle = 'rgba(6,9,28,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(13,18,48,0.96)';
  roundRect(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.7)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 24); ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, m, t) {
  const { x, y } = panel(ctx, 760, 470);
  const cx = VIEW.w / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  drawCrest(ctx, TEAMS[0], cx - 302, y + 92, 36);
  drawCrest(ctx, TEAMS[1], cx + 302, y + 92, 36);
  ctx.fillStyle = '#ffd23f';
  ctx.font = `900 50px ${FONT}`;
  ctx.fillText('LANTERN LEAGUE', cx, y + 76);
  ctx.fillStyle = '#ff9d5c';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('R O O F T O P   R U M B L E', cx, y + 122);
  ctx.fillStyle = '#e8ecff';
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('5v5 soccer on a caged city rooftop. The wire walls keep the', cx, y + 168);
  ctx.fillText('ball live — shape a move, beat the keeper, beat the clock.', cx, y + 196);
  ctx.fillStyle = '#ffb37a';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('EMBER FOXES  (you)', cx - 170, y + 240);
  ctx.fillStyle = '#7fe8da';
  ctx.fillText('JADE OWLS', cx + 170, y + 240);
  ctx.fillStyle = '#aebaff';
  ctx.font = `600 18px ${FONT}`;
  const lines = [
    'WASD / arrows — move        Shift — sprint (watch stamina)',
    'J or click — pass to a runner, aimed with the mouse',
    'Hold Space — charge a rising shot, release to strike',
    'L — slide tackle        Q — switch player        P — pause',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, y + 282 + i * 30));
  const pulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', cx, y + 428);
  void x; void m;
}

function drawFullTime(ctx, m) {
  const { y } = panel(ctx, 680, 440);
  const cx = VIEW.w / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText('FULL TIME', cx, y + 66);
  drawCrest(ctx, TEAMS[0], cx - 215, y + 150, 38);
  drawCrest(ctx, TEAMS[1], cx + 215, y + 150, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 76px ${FONT}`;
  ctx.fillText(`${m.score[0]} – ${m.score[1]}`, cx, y + 152);
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#ffb37a';
  ctx.fillText('EMBER FOXES', cx - 215, y + 208);
  ctx.fillStyle = '#7fe8da';
  ctx.fillText('JADE OWLS', cx + 215, y + 208);
  const verdict = m.score[0] > m.score[1]
    ? 'The Foxes rule the rooftop tonight!'
    : m.score[0] < m.score[1]
      ? 'The Owls take the lanterns home.'
      : 'Honours even under the lanterns.';
  ctx.fillStyle = '#e8ecff';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(verdict, cx, y + 252);
  const totalPoss = Math.max(1, m.possession[0] + m.possession[1]);
  ctx.fillStyle = '#aebaff';
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText(
    `Shots ${m.shots[0]} – ${m.shots[1]}   ·   Possession ${Math.round((m.possession[0] / totalPoss) * 100)}% – ${Math.round((m.possession[1] / totalPoss) * 100)}%`,
    cx, y + 298,
  );
  ctx.fillStyle = '#ffd23f';
  ctx.font = `900 25px ${FONT}`;
  ctx.fillText('PRESS ENTER FOR A REMATCH', cx, y + 382);
}

function drawPaused(ctx) {
  const { y } = panel(ctx, 460, 220);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.w / 2, y + 78);
  ctx.fillStyle = '#aebaff';
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText('Press P to play on · R to restart the match', VIEW.w / 2, y + 140);
}

export function drawScene(ctx, m, input, muted, t) {
  ctx.save();
  if (m.shake > 0) {
    ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
  }
  drawSkyAndCity(ctx, t);
  drawPitch(ctx);
  drawLanternString(ctx, 40, VIEW.w - 40, 96, 15, t, 0);
  drawLanternString(ctx, 40, VIEW.w - 40, PITCH.y + PITCH.h + 12, 12, t, 2.4);
  drawAimGuide(ctx, m, input);
  const sorted = [...m.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, m, p, t);
  drawBall(ctx, m);
  for (const pt of m.particles) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.66);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  drawScoreboard(ctx, m, t);
  drawBottomBar(ctx, m, muted);
  if (m.messageT > 0 && m.message) {
    ctx.fillStyle = 'rgba(8,12,34,0.85)';
    roundRect(ctx, VIEW.w / 2 - 190, 92, 380, 34, 17); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.message, VIEW.w / 2, 110);
  }
  drawBanner(ctx, m);
  if (m.phase === 'title') drawTitle(ctx, m, t);
  if (m.phase === 'fulltime') drawFullTime(ctx, m);
  if (m.phase === 'paused') drawPaused(ctx);
  ctx.restore();
}

// STARFALL HARVEST — particles, floating score text and the starfield.
// One clear job: everything that sparkles, bursts or drifts behind the game.
'use strict';

const Particles = {
  list: [],
  texts: [],
  stars: [],

  initStars(rng) {
    Particles.stars = [];
    for (let layer = 0; layer < 3; layer++) {
      const count = layer === 0 ? 70 : layer === 1 ? 45 : 26;
      for (let i = 0; i < count; i++) {
        Particles.stars.push({
          x: rng() * CFG.W,
          y: rng() * CFG.H,
          speed: 12 + layer * 22,
          size: 1 + layer * 0.9,
          tw: rng() * Math.PI * 2
        });
      }
    }
  },

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (speed || 220) * (0.35 + Math.random() * 0.85);
      Particles.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2 + Math.random() * 3.5,
        color
      });
    }
  },

  ring(x, y, color) {
    Particles.list.push({ x, y, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, size: 6, color, ring: true });
  },

  scoreText(x, y, text, color) {
    Particles.texts.push({ x, y, text, color: color || '#ffffff', life: 0.9, maxLife: 0.9 });
  },

  update(dt) {
    for (const s of Particles.stars) {
      s.y += s.speed * dt;
      s.tw += dt * 2;
      if (s.y > CFG.H) { s.y = -4; s.x = Math.random() * CFG.W; }
    }
    for (let i = Particles.list.length - 1; i >= 0; i--) {
      const p = Particles.list[i];
      p.life -= dt;
      if (p.life <= 0) { Particles.list.splice(i, 1); continue; }
      if (p.ring) { p.size += 620 * dt; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    for (let i = Particles.texts.length - 1; i >= 0; i--) {
      const t = Particles.texts[i];
      t.life -= dt;
      t.y -= 55 * dt;
      if (t.life <= 0) Particles.texts.splice(i, 1);
    }
  },

  drawBackground(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
    g.addColorStop(0, CFG.COLORS.bgTop);
    g.addColorStop(0.55, CFG.COLORS.bgMid);
    g.addColorStop(1, CFG.COLORS.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    // Two soft nebula blobs, drawn once per frame from fixed spots.
    drawNebula(ctx, 240, 150, 260, 'rgba(88, 40, 180, 0.35)', time);
    drawNebula(ctx, 1020, 420, 300, 'rgba(20, 120, 160, 0.28)', time);
    drawNebula(ctx, 640, 620, 220, 'rgba(200, 60, 140, 0.16)', time);
    for (const s of Particles.stars) {
      const a = 0.35 + 0.55 * Math.abs(Math.sin(s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe8ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // Ground strip.
    ctx.fillStyle = CFG.COLORS.ground;
    ctx.fillRect(0, CFG.GROUND_Y, CFG.W, CFG.H - CFG.GROUND_Y);
    ctx.fillStyle = 'rgba(255, 201, 60, 0.35)';
    ctx.fillRect(0, CFG.GROUND_Y, CFG.W, 2);
  },

  draw(ctx) {
    for (const p of Particles.list) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.ring) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    for (const t of Particles.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
};

function drawNebula(ctx, x, y, r, color, time) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

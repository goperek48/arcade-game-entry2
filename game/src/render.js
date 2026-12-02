// STARFALL HARVEST — everything the eye sees.
// One clear job: draw the world, the HUD, the title screen and the
// game-over screen on the canvas. No game logic lives here.
'use strict';

const Renderer = {
  draw(ctx, game) {
    Particles.drawBackground(ctx, game.time);
    Renderer.drawPowerups(ctx, game);
    Renderer.drawShards(ctx, game);
    Renderer.drawMeteors(ctx, game);
    Renderer.drawBombs(ctx, game);
    if (game.comet) Renderer.drawComet(ctx, game.comet, game.time);
    Renderer.drawBullets(ctx, game);
    if (game.state === 'playing' || game.state === 'paused') {
      Renderer.drawPlayer(ctx, game);
    }
    Particles.draw(ctx);
    if (game.state === 'playing' || game.state === 'paused') Renderer.drawHud(ctx, game);
    if (game.state === 'title') Renderer.drawTitle(ctx, game);
    if (game.state === 'paused') Renderer.drawPaused(ctx, game);
    if (game.state === 'over') Renderer.drawGameOver(ctx, game);
  },

  drawPlayer(ctx, game) {
    const p = game.player;
    if (p.invuln > 0 && Math.floor(game.time * 14) % 2 === 0 && game.state === 'playing') return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt);
    // Thruster flame.
    const fl = 14 + Math.sin(p.thruster) * 6;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-8, 16);
    ctx.lineTo(0, 16 + fl);
    ctx.lineTo(8, 16);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept harvester dart.
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(20, 12);
    ctx.lineTo(10, 18);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 18);
    ctx.lineTo(-20, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#39d5ff';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(9, 6);
    ctx.lineTo(-9, 6);
    ctx.closePath();
    ctx.fill();
    // Cockpit.
    ctx.fillStyle = '#0a0620';
    ctx.beginPath();
    ctx.arc(0, -8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Shield ring.
    if (p.shield) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(game.time * 6);
      ctx.strokeStyle = '#5cf2a6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawShards(ctx, game) {
    for (const s of game.shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.shadowColor = s.glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = s.fill;
      ctx.beginPath();
      ctx.moveTo(0, -s.radius);
      ctx.lineTo(s.radius * 0.8, 0);
      ctx.lineTo(0, s.radius);
      ctx.lineTo(-s.radius * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -s.radius * 0.55);
      ctx.lineTo(s.radius * 0.4, 0);
      ctx.lineTo(0, s.radius * 0.55);
      ctx.lineTo(-s.radius * 0.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  },

  drawMeteors(ctx, game) {
    for (const m of game.meteors) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.fillStyle = '#7a5a3c';
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const r = m.radius * (0.82 + 0.18 * Math.sin(i * 2.7 + m.rot));
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath();
      ctx.arc(-m.radius * 0.3, -m.radius * 0.25, m.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.radius * 0.35, m.radius * 0.3, m.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (m.maxHp > 1) {
        const w = m.radius * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(m.x - w / 2, m.y - m.radius - 12, w, 5);
        ctx.fillStyle = '#ff5d7a';
        ctx.fillRect(m.x - w / 2, m.y - m.radius - 12, w * (m.hp / m.maxHp), 5);
      }
    }
  },

  drawBombs(ctx, game) {
    for (const b of game.bombs) {
      const pulse = 1 + 0.16 * Math.sin(b.pulse);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(pulse, pulse);
      ctx.shadowColor = '#ff2d55';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#1c0f38';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ff5d7a';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + b.pulse * 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (b.radius - 2), Math.sin(a) * (b.radius - 2));
        ctx.lineTo(Math.cos(a) * (b.radius + 7), Math.sin(a) * (b.radius + 7));
        ctx.stroke();
      }
      ctx.fillStyle = '#ff5d7a';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  },

  drawComet(ctx, comet, time) {
    ctx.save();
    ctx.translate(comet.x, comet.y);
    ctx.shadowColor = '#ff9a3c';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#4a2c1c';
    ctx.beginPath();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const r = comet.radius * (0.85 + 0.15 * Math.sin(i * 3.1));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb03c';
    ctx.beginPath();
    ctx.arc(-18, -14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(6, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // HP bar.
    const w = 150;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(comet.x - w / 2, comet.y - comet.radius - 26, w, 8);
    ctx.fillStyle = '#ff5d7a';
    ctx.fillRect(comet.x - w / 2, comet.y - comet.radius - 26, w * (comet.hp / comet.maxHp), 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMET KING', comet.x, comet.y - comet.radius - 34);
  },

  drawPowerups(ctx, game) {
    for (const u of game.powerups) {
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.shadowColor = u.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#0a0620';
      ctx.strokeStyle = u.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = u.color;
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const letter = u.kind === 'shield' ? 'S' : u.kind === 'magnet' ? 'M' : u.kind === 'rapid' ? 'R' : '+';
      ctx.fillText(letter, 0, 1);
      ctx.restore();
    }
  },

  drawBullets(ctx, game) {
    ctx.fillStyle = '#ffe9a8';
    for (const b of game.bullets) {
      ctx.shadowColor = '#ffc93c';
      ctx.shadowBlur = 10;
      ctx.fillRect(b.x - 2.5, b.y - 9, 5, 18);
    }
    ctx.shadowBlur = 0;
  },

  drawHud(ctx, game) {
    const p = game.player;
    ctx.textBaseline = 'alphabetic';
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COLORS.hud;
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), CFG.W / 2, 42);
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.fillText('BEST  ' + String(game.best).padStart(6, '0'), CFG.W / 2, 62);
    // Lives, top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.fillText('LIVES', 22, 30);
    for (let i = 0; i < CFG.MAX_LIVES; i++) {
      const x = 30 + i * 30;
      const y = 52;
      ctx.fillStyle = i < game.lives ? '#ff5d7a' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.bezierCurveTo(x - 9, y - 4, x - 4, y - 11, x, y - 4);
      ctx.bezierCurveTo(x + 4, y - 11, x + 9, y - 4, x, y + 5);
      ctx.fill();
    }
    // Wave, top-right corner.
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.fillText('WAVE', CFG.W - 22, 30);
    ctx.fillStyle = CFG.COLORS.hud;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.wave), CFG.W - 22, 60);
    // Combo meter under the score.
    if (game.combo >= 3) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffc93c';
      ctx.fillText('COMBO x' + game.multiplier + '  (' + game.combo + ')', CFG.W / 2, 92);
    }
    // Active power-ups, bottom-left.
    let py = CFG.H - 18;
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    if (p.shield) { ctx.fillStyle = '#5cf2a6'; ctx.fillText('SHIELD', 22, py); py -= 20; }
    if (p.magnet > 0) { ctx.fillStyle = '#39d5ff'; ctx.fillText('MAGNET ' + Math.ceil(p.magnet) + 's', 22, py); py -= 20; }
    if (p.rapid > 0) { ctx.fillStyle = '#ffc93c'; ctx.fillText('RAPID ' + Math.ceil(p.rapid) + 's', 22, py); py -= 20; }
    // Wave banner.
    if (game.director.banner > 0) {
      ctx.globalAlpha = Math.min(1, game.director.banner);
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffc93c';
      ctx.fillText(game.director.bannerText, CFG.W / 2, 300);
      ctx.globalAlpha = 1;
    }
    if (game.waveClearTimer > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#5cf2a6';
      ctx.fillText('WAVE CLEAR!', CFG.W / 2, 300);
    }
    // Mute hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(185,168,232,0.7)';
    ctx.fillText('P pause · M mute · R restart', CFG.W - 16, CFG.H - 14);
  },

  drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.55)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc93c';
    ctx.font = 'bold 76px "Trebuchet MS", Verdana, sans-serif';
    ctx.shadowColor = '#c86bff';
    ctx.shadowBlur = 26;
    ctx.fillText('STARFALL', CFG.W / 2, 210);
    ctx.fillStyle = '#39d5ff';
    ctx.fillText('HARVEST', CFG.W / 2, 292);
    ctx.shadowBlur = 0;
    ctx.fillStyle = CFG.COLORS.hud;
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Catch the falling star-shards. Blast the meteors. Dodge the bombs.', CFG.W / 2, 340);
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Move:  ← →  or mouse  ·  Shoot:  SPACE or click  ·  Chain catches to raise the combo', CFG.W / 2, 392);
    ctx.fillText('Bombs hurt. Meteors hurt. A missed shard breaks your combo.', CFG.W / 2, 420);
    ctx.fillText('Every 5th wave the COMET KING falls. Power-ups: S shield · M magnet · R rapid fire', CFG.W / 2, 448);
    const blink = Math.sin(game.time * 4) > -0.2;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO START', CFG.W / 2, 520);
    }
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('BEST  ' + String(game.best).padStart(6, '0'), CFG.W / 2, 566);
  },

  drawPaused(ctx, game) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.6)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', CFG.W / 2, 340);
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.fillText('Press P to resume', CFG.W / 2, 380);
  },

  drawGameOver(ctx, game) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.72)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d7a';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', CFG.W / 2, 250);
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', CFG.W / 2, 310);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), CFG.W / 2, 372);
    ctx.fillStyle = CFG.COLORS.hudDim;
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Wave reached: ' + game.wave + '   ·   Best combo: x' + game.bestCombo, CFG.W / 2, 420);
    ctx.fillText('Best score: ' + String(game.best).padStart(6, '0'), CFG.W / 2, 452);
    if (game.score >= game.best && game.score > 0) {
      ctx.fillStyle = '#ffc93c';
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('NEW BEST!', CFG.W / 2, 492);
    }
    const blink = Math.sin(game.time * 4) > -0.2;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', CFG.W / 2, 552);
    }
  }
};

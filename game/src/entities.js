// STARFALL HARVEST — the things that fall, fly and get caught.
// One clear job: factories and per-frame updates for the player, bullets,
// shards, meteors, bombs, power-ups and the storm comet.
'use strict';

function makePlayer() {
  return {
    x: CFG.W / 2,
    y: CFG.PLAYER_Y,
    radius: CFG.PLAYER_RADIUS,
    vx: 0,
    tilt: 0,
    fireCooldown: 0,
    invuln: 0,
    shield: false,
    magnet: 0,
    rapid: 0,
    thruster: 0
  };
}

function spawnBullet(game, x, y) {
  game.bullets.push({ x, y, vy: -CFG.BULLET_SPEED, radius: 5 });
}

function spawnShard(game, x, kind) {
  const def = CFG.SHARDS.find((s) => s.kind === kind) || CFG.SHARDS[0];
  const fall = waveTuning(game.wave).fallSpeed;
  game.shards.push({
    kind: def.kind,
    value: def.value,
    radius: def.radius,
    x, y: -24,
    vy: def.speed * fall * (0.9 + game.rng() * 0.25),
    sway: game.rng() * Math.PI * 2,
    swaySpeed: 1.4 + game.rng() * 1.6,
    swayAmp: 18 + game.rng() * 26,
    rot: game.rng() * Math.PI * 2,
    rotSpeed: (game.rng() - 0.5) * 4,
    fill: def.fill,
    glow: def.glow
  });
}

function spawnMeteor(game, x, big) {
  const def = big ? CFG.METEOR_BIG : CFG.METEOR_SMALL;
  const fall = waveTuning(game.wave).fallSpeed;
  game.meteors.push({
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    value: def.value,
    x, y: -def.radius - 8,
    vy: def.speed * fall * (0.9 + game.rng() * 0.3),
    vx: (game.rng() - 0.5) * 40,
    rot: game.rng() * Math.PI * 2,
    rotSpeed: (game.rng() - 0.5) * 3
  });
}

function spawnBomb(game, x) {
  game.bombs.push({
    radius: CFG.BOMB.radius,
    value: CFG.BOMB.value,
    x, y: -24,
    vy: CFG.BOMB.speed * waveTuning(game.wave).fallSpeed,
    pulse: game.rng() * Math.PI * 2
  });
}

function spawnPowerup(game, x, y, forceKind) {
  const kind = forceKind || rngPick(game.rng, CFG.POWERUPS).kind;
  const def = CFG.POWERUPS.find((p) => p.kind === kind);
  game.powerups.push({
    kind: def.kind,
    label: def.label,
    color: def.color,
    x, y,
    vy: 90,
    sway: game.rng() * Math.PI * 2
  });
}

function spawnComet(game) {
  game.comet = {
    radius: CFG.COMET.radius,
    hp: CFG.COMET.hp,
    maxHp: CFG.COMET.hp,
    value: CFG.COMET.value,
    x: CFG.W / 2,
    y: 130,
    vx: 130,
    dropTimer: 1.2
  };
}

function updatePlayer(game, dt) {
  const p = game.player;
  const dir = (Input.right ? 1 : 0) - (Input.left ? 1 : 0);
  if (game.demoBot) {
    p.x += game.demoBot.move * CFG.PLAYER_SPEED * dt;
  } else if (Input.mouseX !== null) {
    // Mouse steers: glide toward the pointer, keyboard overrides while held.
    const dx = Input.mouseX - p.x;
    if (dir === 0 && Math.abs(dx) > 4) p.x += Math.sign(dx) * Math.min(Math.abs(dx), CFG.PLAYER_SPEED * dt);
    if (dir !== 0) p.x += dir * CFG.PLAYER_SPEED * dt;
  } else {
    p.x += dir * CFG.PLAYER_SPEED * dt;
  }
  p.x = Math.max(34, Math.min(CFG.W - 34, p.x));
  const targetTilt = dir !== 0 ? dir * 0.28 : (game.demoBot ? game.demoBot.move * 0.28 : 0);
  p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 12);
  p.thruster += dt * 30;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.magnet > 0) p.magnet -= dt;
  if (p.rapid > 0) p.rapid -= dt;
  p.fireCooldown -= dt;
  const wantFire = game.demoBot ? game.demoBot.fire : (Input.fire || Input.mouseDown);
  if (wantFire && p.fireCooldown <= 0 && game.bullets.length < CFG.MAX_BULLETS) {
    spawnBullet(game, p.x - 14, p.y - 18);
    spawnBullet(game, p.x + 14, p.y - 18);
    p.fireCooldown = p.rapid > 0 ? CFG.RAPID_FIRE_INTERVAL : CFG.FIRE_INTERVAL;
    Sfx.shoot();
  }
}

function updateFalling(game, dt) {
  const p = game.player;
  for (let i = game.shards.length - 1; i >= 0; i--) {
    const s = game.shards[i];
    s.sway += s.swaySpeed * dt;
    s.rot += s.rotSpeed * dt;
    s.y += s.vy * dt;
    s.x += Math.sin(s.sway) * s.swayAmp * dt;
    if (p.magnet > 0) {
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 260 && d > 1) {
        s.x += (dx / d) * 320 * dt;
        s.y += (dy / d) * 320 * dt;
      }
    }
    if (s.y > CFG.GROUND_Y) {
      game.shards.splice(i, 1);
      if (game.combo >= 3) {
        Particles.scoreText(s.x, CFG.GROUND_Y - 12, 'COMBO LOST', '#ff5d7a');
        Sfx.comboLost();
      }
      game.combo = 0;
      game.multiplier = 1;
    }
  }
  for (let i = game.meteors.length - 1; i >= 0; i--) {
    const m = game.meteors[i];
    m.rot += m.rotSpeed * dt;
    m.y += m.vy * dt;
    m.x += m.vx * dt;
    if (m.x < m.radius || m.x > CFG.W - m.radius) m.vx *= -1;
    if (m.y > CFG.GROUND_Y + 20) {
      game.meteors.splice(i, 1);
      Particles.burst(m.x, CFG.GROUND_Y, '#8a6d4b', 8, 140);
    }
  }
  for (let i = game.bombs.length - 1; i >= 0; i--) {
    const b = game.bombs[i];
    b.pulse += dt * 6;
    b.y += b.vy * dt;
    if (b.y > CFG.GROUND_Y + 20) {
      game.bombs.splice(i, 1);
      Particles.burst(b.x, CFG.GROUND_Y, '#ff5d7a', 10, 160);
    }
  }
  for (let i = game.powerups.length - 1; i >= 0; i--) {
    const u = game.powerups[i];
    u.sway += dt * 3;
    u.y += u.vy * dt;
    u.x += Math.sin(u.sway) * 20 * dt;
    if (u.y > CFG.GROUND_Y + 20) game.powerups.splice(i, 1);
  }
  for (let i = game.bullets.length - 1; i >= 0; i--) {
    const b = game.bullets[i];
    b.y += b.vy * dt;
    if (b.y < -12) game.bullets.splice(i, 1);
  }
  if (game.comet) {
    const c = game.comet;
    c.x += c.vx * dt;
    if (c.x < c.radius + 20 || c.x > CFG.W - c.radius - 20) c.vx *= -1;
    c.y = 130 + Math.sin(game.time * 0.8) * 14;
    c.dropTimer -= dt;
    if (c.dropTimer <= 0) {
      c.dropTimer = 0.9 + game.rng() * 0.7;
      if (game.rng() < 0.55) spawnShard(game, c.x + (game.rng() - 0.5) * 120, 'gold');
      else spawnMeteor(game, c.x + (game.rng() - 0.5) * 160, false);
    }
  }
}

function circleHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

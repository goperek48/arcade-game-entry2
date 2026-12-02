// STARFALL HARVEST — game state, main loop, collisions and scoring.
// One clear job: own the state machine (title / playing / paused / over),
// step the world at a fixed 60 Hz, and resolve every collision.
'use strict';

const Game = {
  state: 'title',
  canvas: null,
  ctx: null,
  rng: null,
  time: 0,
  score: 0,
  best: 0,
  lives: CFG.START_LIVES,
  wave: 1,
  combo: 0,
  bestCombo: 0,
  multiplier: 1,
  player: null,
  bullets: [],
  shards: [],
  meteors: [],
  bombs: [],
  powerups: [],
  comet: null,
  director: null,
  waveClearTimer: 0,
  shake: 0,
  demoBot: null,
  shotMode: null,
  shotSeconds: 0
};

function loadBest() {
  try {
    const v = window.localStorage.getItem('starfall-harvest-best');
    return v ? parseInt(v, 10) || 0 : 0;
  } catch (err) {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('starfall-harvest-best', String(Game.best));
  } catch (err) {
    // Hosted pages may block storage; the best score is a nicety, not a need.
  }
}

function resetGame() {
  Game.score = 0;
  Game.lives = CFG.START_LIVES;
  Game.wave = 1;
  Game.combo = 0;
  Game.bestCombo = 0;
  Game.multiplier = 1;
  Game.player = makePlayer();
  Game.bullets = [];
  Game.shards = [];
  Game.meteors = [];
  Game.bombs = [];
  Game.powerups = [];
  Game.comet = null;
  Game.director = createWaveDirector();
  Game.waveClearTimer = 0;
  Game.shake = 0;
  Particles.list = [];
  Particles.texts = [];
  startWave(Game, 1);
}

function startPlaying() {
  resetGame();
  Game.state = 'playing';
  Sfx.ensure();
  Sfx.startMusic();
}

function endGame() {
  Game.state = 'over';
  Sfx.gameOver();
  Sfx.stopMusic();
  if (Game.score > Game.best) {
    Game.best = Game.score;
    saveBest();
  }
}

function damagePlayer(sourceX, sourceY) {
  const p = Game.player;
  if (p.invuln > 0 || Game.state !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    Particles.ring(p.x, p.y, '#5cf2a6');
    Particles.scoreText(p.x, p.y - 44, 'SHIELD DOWN', '#5cf2a6');
    Sfx.meteorHit();
    return;
  }
  Game.lives--;
  Game.combo = 0;
  Game.multiplier = 1;
  Game.shake = 14;
  p.invuln = CFG.INVULN_SECONDS;
  Particles.burst(p.x, p.y, '#ff5d7a', 26, 320);
  Particles.burst(p.x, p.y, '#ffc93c', 14, 220);
  Sfx.playerHit();
  if (Game.lives <= 0) endGame();
}

function addScore(base, x, y) {
  const gained = base * Game.multiplier;
  Game.score += gained;
  Particles.scoreText(x, y, '+' + gained, '#ffffff');
}

function catchShard(s) {
  Game.combo++;
  Game.bestCombo = Math.max(Game.bestCombo, Game.combo);
  Game.multiplier = Math.min(CFG.MAX_MULTIPLIER, 1 + Math.floor(Game.combo / CFG.COMBO_STEP));
  addScore(s.value, s.x, s.y);
  Particles.burst(s.x, s.y, s.fill, 10, 180);
  Sfx.catchShard(Game.combo);
}

function applyPowerup(u) {
  const p = Game.player;
  if (u.kind === 'shield') {
    p.shield = true;
    Particles.scoreText(u.x, u.y, 'SHIELD UP!', '#5cf2a6');
  } else if (u.kind === 'magnet') {
    p.magnet = CFG.MAGNET_SECONDS;
    Particles.scoreText(u.x, u.y, 'MAGNET!', '#39d5ff');
  } else if (u.kind === 'rapid') {
    p.rapid = CFG.RAPID_SECONDS;
    Particles.scoreText(u.x, u.y, 'RAPID FIRE!', '#ffc93c');
  } else if (u.kind === 'heart') {
    if (Game.lives < CFG.MAX_LIVES) {
      Game.lives++;
      Particles.scoreText(u.x, u.y, '+1 LIFE', '#ff5d7a');
    } else {
      Game.score += 250;
      Particles.scoreText(u.x, u.y, '+250', '#ff5d7a');
    }
  }
  Particles.ring(u.x, u.y, u.color);
  Sfx.powerup();
}

function resolveCollisions() {
  const p = Game.player;
  // Bullets vs meteors, bombs and the comet.
  for (let bi = Game.bullets.length - 1; bi >= 0; bi--) {
    const b = Game.bullets[bi];
    let spent = false;
    for (let mi = Game.meteors.length - 1; mi >= 0; mi--) {
      const m = Game.meteors[mi];
      if (circleHit(b, m)) {
        m.hp--;
        Game.bullets.splice(bi, 1);
        spent = true;
        Particles.burst(b.x, b.y, '#ffb03c', 6, 160);
        if (m.hp <= 0) {
          Game.meteors.splice(mi, 1);
          addScore(m.value, m.x, m.y);
          Particles.burst(m.x, m.y, '#8a6d4b', 18, 240);
          Sfx.meteorHit();
          if (Game.rng() < 0.08) spawnPowerup(Game, m.x, m.y);
        } else {
          Sfx.blip(300, 180, 0.06, 'square', 0.06);
        }
        break;
      }
    }
    if (spent) continue;
    for (let oi = Game.bombs.length - 1; oi >= 0; oi--) {
      const bomb = Game.bombs[oi];
      if (circleHit(b, bomb)) {
        Game.bombs.splice(oi, 1);
        Game.bullets.splice(bi, 1);
        spent = true;
        addScore(bomb.value, bomb.x, bomb.y);
        Particles.burst(bomb.x, bomb.y, '#ff5d7a', 16, 260);
        Sfx.meteorHit();
        break;
      }
    }
    if (spent) continue;
    if (Game.comet && circleHit(b, Game.comet)) {
      Game.comet.hp--;
      Game.bullets.splice(bi, 1);
      Particles.burst(b.x, b.y, '#ffb03c', 8, 200);
      Sfx.blip(200, 120, 0.07, 'square', 0.08);
      if (Game.comet.hp <= 0) {
        const c = Game.comet;
        Game.comet = null;
        addScore(CFG.COMET.value, c.x, c.y);
        Particles.burst(c.x, c.y, '#ffb03c', 40, 380);
        Particles.burst(c.x, c.y, '#ff5d7a', 24, 300);
        Particles.ring(c.x, c.y, '#ffc93c');
        Game.shake = 18;
        Sfx.meteorHit();
        spawnPowerup(Game, c.x - 60, c.y, 'shield');
        spawnPowerup(Game, c.x + 60, c.y, 'heart');
      }
    }
  }
  // Player vs falling things.
  for (let i = Game.shards.length - 1; i >= 0; i--) {
    if (circleHit(p, Game.shards[i])) {
      const s = Game.shards[i];
      Game.shards.splice(i, 1);
      catchShard(s);
    }
  }
  for (let i = Game.meteors.length - 1; i >= 0; i--) {
    if (circleHit(p, Game.meteors[i])) {
      Game.meteors.splice(i, 1);
      damagePlayer();
    }
  }
  for (let i = Game.bombs.length - 1; i >= 0; i--) {
    if (circleHit(p, Game.bombs[i])) {
      Game.bombs.splice(i, 1);
      damagePlayer(p.x, p.y);
    }
  }
  for (let i = Game.powerups.length - 1; i >= 0; i--) {
    if (circleHit(p, Game.powerups[i])) {
      const u = Game.powerups[i];
      Game.powerups.splice(i, 1);
      applyPowerup(u);
    }
  }
}

function update(dt) {
  Game.time += dt;
  Particles.update(dt);
  if (Game.shake > 0) Game.shake = Math.max(0, Game.shake - dt * 40);
  if (Game.state === 'title' || Game.state === 'over') return;
  if (Game.state === 'paused') return;
  updatePlayer(Game, dt);
  updateFalling(Game, dt);
  updateWaves(Game, dt);
  resolveCollisions();
  if (Game.waveClearTimer > 0) {
    Game.waveClearTimer -= dt;
    if (Game.waveClearTimer <= 0 && Game.state === 'playing' && !Game.director.waveActive) {
      Game.wave++;
      startWave(Game, Game.wave);
    }
  }
}

// The demo bot: steers toward the nearest falling shard, dodges what is
// about to hit, and always fires. Used only for ?shot= screenshots.
function demoBotStep() {
  const p = Game.player;
  let target = null;
  let bestD = Infinity;
  for (const s of Game.shards) {
    const d = Math.abs(s.x - p.x) + Math.max(0, (p.y - s.y)) * 0.4;
    if (d < bestD) { bestD = d; target = s; }
  }
  let move = 0;
  if (target) move = Math.sign(target.x - p.x);
  for (const m of Game.meteors.concat(Game.bombs)) {
    if (m.y > p.y - 190 && m.y < p.y && Math.abs(m.x - p.x) < 52) {
      move = m.x > p.x ? -1 : 1;
      break;
    }
  }
  Game.demoBot = { move, fire: true };
}

function step(dt) {
  if (Game.demoBot) demoBotStep();
  update(dt);
}

function frame() {
  const ctx = Game.ctx;
  ctx.save();
  if (Game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * Game.shake, (Math.random() - 0.5) * Game.shake);
  }
  Renderer.draw(ctx, Game);
  ctx.restore();
  if (Game.state === 'playing') {
    if (Input.consumePause()) { Game.state = 'paused'; Sfx.stopMusic(); }
  } else if (Game.state === 'paused') {
    if (Input.consumePause() || Input.consumeEnter()) { Game.state = 'playing'; Sfx.startMusic(); }
  }
  if (Input.consumeMute()) Sfx.toggleMute();
  if (Input.consumeRestart() && Game.state !== 'title') startPlaying();
  if (Game.state === 'title' && (Input.consumeEnter() || Input.mouseDown)) startPlaying();
  else if (Game.state === 'over' && Input.consumeEnter()) startPlaying();
  else if (Game.state === 'title') Input.consumeEnter();
  if (Game.state === 'over') Input.consumeEnter();
}

function loop() {
  let last = performance.now();
  const tick = (now) => {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    step(dt);
    frame();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Deterministic screenshot driver: ?shot=title|play|storm|over&t=SECONDS&seed=N
// fast-forwards the simulation in fixed steps, then renders one frame.
function runShotMode() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return false;
  Game.shotMode = shot;
  const seed = parseInt(q.get('seed') || '', 10);
  Game.rng = makeRng(Number.isFinite(seed) ? seed : CFG.SEED);
  Particles.initStars(Game.rng);
  const seconds = parseFloat(q.get('t') || '0') || 0;
  const sim = (secs) => {
    const steps = Math.floor(secs * 60);
    for (let i = 0; i < steps; i++) step(1 / 60);
  };
  if (shot === 'title') {
    Game.state = 'title';
    Game.time = 6;
    sim(6);
    Game.time = 0.4; // blink phase on: the start prompt is visible
  } else if (shot === 'play') {
    Game.demoBot = { move: 0, fire: true };
    startPlaying();
    sim(seconds || 16);
  } else if (shot === 'storm') {
    Game.demoBot = { move: 0, fire: true };
    startPlaying();
    Game.wave = 5;
    Game.director = createWaveDirector();
    startWave(Game, 5);
    sim(seconds || 7);
  } else if (shot === 'over') {
    // Play properly for a while so the score is real, then stand still
    // under a meteor rain until the ship is gone.
    Game.demoBot = { move: 0, fire: true };
    startPlaying();
    sim(18);
    Game.demoBot = { move: 0, fire: false };
    Game.player.invuln = 0;
    Game.director.spawnTimer = 0.01;
    let guard = 0;
    while (Game.state !== 'over' && guard < 60 * 90) {
      for (let k = 0; k < 2; k++) spawnMeteor(Game, 40 + Game.rng() * (CFG.W - 80), false);
      step(1 / 60);
      guard++;
    }
  }
  Game.demoBot = null;
  frame();
  document.title = 'STARFALL HARVEST — shot ' + shot;
  return true;
}

function boot() {
  Game.canvas = document.getElementById('game');
  Game.ctx = Game.canvas.getContext('2d');
  Game.rng = makeRng(CFG.SEED);
  Game.best = loadBest();
  Game.player = makePlayer();
  Game.director = createWaveDirector();
  Particles.initStars(Game.rng);
  Input.attach(Game.canvas);
  if (!runShotMode()) loop();
}

window.addEventListener('DOMContentLoaded', boot);

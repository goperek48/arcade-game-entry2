// STARFALL HARVEST — the wave director.
// One clear job: decide what falls, when, and how hard, and hand out the
// wave-clear bonus. Every 5th wave is a comet storm.
'use strict';

function createWaveDirector() {
  return {
    spawnTimer: 0.6,
    spawned: 0,
    waveActive: true,
    banner: 0,
    bannerText: ''
  };
}

function startWave(game, wave) {
  const d = game.director;
  const t = waveTuning(wave);
  d.spawnTimer = 0.5;
  d.spawned = 0;
  d.waveActive = true;
  d.banner = 2.2;
  d.bannerText = t.storm ? 'WAVE ' + wave + ' — COMET STORM!' : 'WAVE ' + wave;
  if (t.storm) spawnComet(game);
}

function updateWaves(game, dt) {
  const d = game.director;
  const t = waveTuning(game.wave);
  if (d.banner > 0) d.banner -= dt;
  if (!d.waveActive) return;
  // The wave is done once its quota spawned and the sky is nearly empty.
  if (d.spawned >= t.quota && !game.comet) {
    const busy = game.shards.length + game.meteors.length + game.bombs.length;
    if (busy <= 2) {
      d.waveActive = false;
      game.waveClearTimer = 2.6;
      const bonus = 100 + game.wave * 50;
      game.score += bonus;
      Particles.scoreText(CFG.W / 2, 200, 'WAVE CLEAR  +' + bonus, '#ffc93c');
      Sfx.waveClear();
      return;
    }
  }
  if (d.spawned >= t.quota) return;
  d.spawnTimer -= dt;
  if (d.spawnTimer > 0) return;
  d.spawnTimer = t.spawnInterval * (0.75 + game.rng() * 0.5);
  d.spawned++;
  const roll = game.rng();
  const x = 40 + game.rng() * (CFG.W - 80);
  if (roll < t.meteorChance) {
    spawnMeteor(game, x, game.rng() < t.bigMeteorChance);
  } else if (roll < t.meteorChance + t.bombChance) {
    spawnBomb(game, x);
  } else {
    spawnShard(game, x, rngWeighted(game.rng, CFG.SHARDS).kind);
  }
  // A power-up drops on its own slow clock, roughly once a wave.
  if (d.spawned === Math.floor(t.quota * 0.55)) {
    spawnPowerup(game, 60 + game.rng() * (CFG.W - 120), -20);
  }
}

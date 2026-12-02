// STARFALL HARVEST — tuning, palette and wave table.
// One clear job: every number the game balances on lives here.
'use strict';

const CFG = {
  W: 1280,
  H: 720,
  GROUND_Y: 672,
  PLAYER_Y: 622,
  PLAYER_SPEED: 560,
  PLAYER_RADIUS: 26,
  BULLET_SPEED: 940,
  FIRE_INTERVAL: 0.15,
  RAPID_FIRE_INTERVAL: 0.06,
  MAX_BULLETS: 26,
  START_LIVES: 3,
  MAX_LIVES: 5,
  INVULN_SECONDS: 2.0,
  COMBO_STEP: 5,
  MAX_MULTIPLIER: 8,
  MAGNET_SECONDS: 8,
  RAPID_SECONDS: 8,
  SEED: 20261203,
  // Shard kinds: value, radius, fall speed, weight, colour.
  SHARDS: [
    { kind: 'cyan', value: 10, radius: 13, speed: 170, weight: 55, fill: '#39d5ff', glow: '#9beeff' },
    { kind: 'gold', value: 25, radius: 15, speed: 205, weight: 30, fill: '#ffc93c', glow: '#ffe9a8' },
    { kind: 'violet', value: 50, radius: 14, speed: 255, weight: 15, fill: '#c86bff', glow: '#e9b8ff' }
  ],
  METEOR_SMALL: { radius: 18, hp: 1, value: 15, speed: 230 },
  METEOR_BIG: { radius: 30, hp: 3, value: 40, speed: 170 },
  BOMB: { radius: 17, value: 5, speed: 130 },
  COMET: { radius: 64, hp: 12, value: 500 },
  POWERUPS: [
    { kind: 'shield', label: 'SHIELD', color: '#5cf2a6' },
    { kind: 'magnet', label: 'MAGNET', color: '#39d5ff' },
    { kind: 'rapid', label: 'RAPID', color: '#ffc93c' },
    { kind: 'heart', label: '+1 LIFE', color: '#ff5d7a' }
  ],
  COLORS: {
    bgTop: '#0a0620',
    bgMid: '#160b3d',
    bgBottom: '#2a1052',
    ground: '#1c0f38',
    hud: '#ffffff',
    hudDim: '#b9a8e8',
    accent: '#ffc93c',
    danger: '#ff5d7a',
    panel: 'rgba(10, 6, 32, 0.82)'
  }
};

// Difficulty for a wave number: spawn pacing, fall-speed multiplier,
// meteor share, bomb share, and how many objects the wave must spawn.
function waveTuning(wave) {
  const w = Math.max(1, wave);
  return {
    spawnInterval: Math.max(0.30, 0.72 - w * 0.05),
    fallSpeed: 1 + (w - 1) * 0.07,
    meteorChance: Math.min(0.42, 0.14 + w * 0.02),
    bombChance: Math.min(0.20, 0.05 + w * 0.012),
    bigMeteorChance: Math.min(0.30, 0.05 + w * 0.02),
    quota: 14 + w * 6,
    storm: w % 5 === 0
  };
}

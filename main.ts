// STARFALL HARVEST — the hand-in program.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes the dossier buildDossier produces from them.
// Runs on Node 22, standard library only, no network.
import { copyFileSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in; the grader runs
// it from there, and MAKEFUN_OUTPUT_DIR stands in for /output outside it.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function copyTree(srcDir, dstDir) {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0
  );
  for (const entry of entries) {
    const src = join(srcDir, entry.name);
    const dst = join(dstDir, entry.name);
    const stat = lstatSync(src);
    if (stat.isSymbolicLink()) throw new Error(`refusing to copy symlink: ${src}`);
    if (stat.isDirectory()) copyTree(src, dst);
    else if (stat.isFile()) copyFileSync(src, dst);
  }
}

copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${outDir} (dossier.json: ${dossier.length} bytes)`);

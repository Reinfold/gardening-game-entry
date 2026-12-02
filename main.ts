// Dewfall Terraces — hand-in program.
//
// Stages the finished game for the scorer: it copies game/ and (when it
// exists) screenshots/ from this repository into the output folder, then
// asks the vendored make.fun library to build the dossier and writes it
// out as dossier.json.
//
// Run as `node main.ts`. The output folder comes from MAKEFUN_OUTPUT_DIR
// and falls back to /output when that variable is not set.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the folder this file lives in.
const repoRoot = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the bounty states them.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });

const shotsDir = join(repoRoot, 'screenshots');
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossierBytes = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
} catch (failure) {
  console.error(failure instanceof Error ? failure.message : String(failure));
  process.exit(1);
}

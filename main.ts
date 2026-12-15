// Twin Harbours hand-in program: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier library.
// Node standard library only; MAKEFUN_OUTPUT_DIR stands in for /output locally.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyEntryTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error('missing entry directory: ' + name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function handInTwinHarbours(): void {
  mkdirSync(outputDir, { recursive: true });
  copyEntryTree('game');
  copyEntryTree('screenshots');
  const dossier = buildDossier(repoRoot, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log('Twin Harbours handed in: game/, ' + shots.length + ' screenshots, dossier.json (' + dossier.length + ' bytes)');
}

handInTwinHarbours();

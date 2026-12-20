// Fjordpost hand-in: copies game/ and screenshots/ to /output and
// writes dossier.json with the kit's buildDossier, byte for byte.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// Fail loudly rather than hand in a game with no cover screenshot.
if (!existsSync(join(here, 'game', 'index.html'))) throw new Error('game/index.html is missing');
if (!existsSync(join(here, 'screenshots', '1-cover.jpg'))) throw new Error('screenshots/1-cover.jpg is missing');
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Fjordpost dossier written to', out);

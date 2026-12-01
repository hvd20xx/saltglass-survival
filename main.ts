// Saltglass submission entrypoint (Node 22, standard library only): copies static game/ and screenshots/
// to /output and writes deterministic /output/dossier.json via unchanged vendor/makefun-game.ts.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function setTreePermissions(dirPath: string): void {
  try {
    chmodSync(dirPath, 0o755);
  } catch {
    // Ignore permission changes on platforms without POSIX modes
  }
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name);
    const st = lstatSync(full);
    if (st.isDirectory()) {
      setTreePermissions(full);
    } else if (st.isFile()) {
      try {
        chmodSync(full, 0o644);
      } catch {
        // Ignore permission changes on platforms without POSIX modes
      }
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const shotFiles = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'))
    : [];
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new DossierError(`expected 3 or 4 screenshots in /output/screenshots, found ${shotFiles.length}`, 'screenshots.max');
  }
  const dossierBytes = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossierBytes);
  setTreePermissions(join(out, 'game'));
  setTreePermissions(join(out, 'screenshots'));
  try {
    chmodSync(join(out, 'dossier.json'), 0o644);
  } catch {
    // Ignore on Windows
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier failed: ${err.message}`);
  process.exitCode = 1;
}

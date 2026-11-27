export interface ArchiveSourceFile {
  relPath: string;
  content: Buffer;
}

export interface ArchiveEntry {
  name: string;
  data: Buffer;
}

export function buildUnifiedModdingGuide(): string {
  return [
    '# REIXARO STUDIO — Aetheria: Project Omega (All-in-One Coding & Modding Guide)',
    '',
    '## Package Layout (2 Folders Only)',
    '- `src/`    -> All source code, 3D engine, survival/physics/weather logic, UI, AI backend, and modding files in one place.',
    '- `assets/` -> Ready-to-play offline HTML5 full game for Mobile & Windows, 1-click Windows launcher, Mobile guide, and app icons.',
    '',
    '## Quick Modding Map (Everything Inside `src/`)',
    '- `src/game/catalog.ts`      -> Playable Hero Roster (`HERO_PRESET_ROSTER`), NPC cast (`NPCS`), weapons, armor, items, recipes, mounts, pets, shops.',
    '- `src/game/rules.ts`        -> Weather buffs & debuffs (`getWeatherVitalModifiers`), survival vitals, combat math, cultivation, physics, biology, chemistry.',
    '- `src/game/worldMath.ts`    -> 5-biome terrain heightfield, river, bridge, Celestial Islands, landmarks, calculus helpers.',
    '- `src/game/models.ts`       -> Character/NPC 3D rigs, village houses, vehicles (SUV, Coupe, Moto, Jet, Speedboat), companions.',
    '- `src/game/engine.ts`       -> Three.js 3D renderer, dynamic weather, day/night sky, animations, combat, mounting, 360° camera.',
    '- `src/game/npcSimulation.ts`-> Autonomous NPC farming, crafting, market trading, and villager building AI.',
    '- `src/game/audio.ts`        -> Procedural WebAudio synthesizer (footsteps, driving, gliding, critical battle music).',
    '- `src/components/*`         -> HUD, Title & REIXARO STUDIO splash, Character Roster + Photo AI Studio, Minecraft Inventory, Settings.',
    '- `src/server.ts`            -> Express server, Gemini AI Oracle, Photo-to-Character AI Vision, and ZIP/HTML5 exporters.',
    '- `src/ALL_CODING_AND_MODDING_ONE_FILE.txt` -> Every source file concatenated into a single easy-to-browse mobile/desktop file.',
    '',
    '## Running Full Modding Workspace (Windows / Mac / Linux)',
    '1. Copy `src/config/*` (package.json, vite.config.ts, tsconfig.json, index.html, metadata.json, .env.example) alongside `src/`.',
    '2. Run `npm install` then `npm run dev` (opens on http://localhost:3000).',
    '3. Build portable HTML5 bundle anytime via `npm run build`.',
    '',
    'Published by REIXARO STUDIO · AdMob App ID: ca-app-pub-2644668055426386~4219224170',
    '',
  ].join('\n');
}

export function buildWindowsPlayBat(): string {
  return [
    '@echo off',
    'title Aetheria: Project Omega - REIXARO STUDIO',
    'echo Launching Aetheria: Project Omega (Offline HTML5 Edition)...',
    'if exist "%~dp0Aetheria-Project-Omega-Full-Game.html" (',
    '  start "" "%~dp0Aetheria-Project-Omega-Full-Game.html"',
    ') else (',
    '  echo Could not find Aetheria-Project-Omega-Full-Game.html in this folder.',
    '  pause',
    ')',
    '',
  ].join('\r\n');
}

export function buildWindowsDevBat(): string {
  return [
    '@echo off',
    'title Aetheria Modding Workspace - REIXARO STUDIO',
    'echo Preparing local Node/Vite modding workspace...',
    'cd /d "%~dp0.."',
    'if not exist "package.json" if exist "src\\config\\package.json" (',
    '  copy /Y "src\\config\\*" "." >nul',
    ')',
    'if not exist "scripts" if exist "src\\scripts" (',
    '  xcopy /E /I /Y "src\\scripts" "scripts" >nul',
    ')',
    'if not exist "server.ts" if exist "src\\server.ts" (',
    '  copy /Y "src\\server.ts" "server.ts" >nul',
    ')',
    'call npm install',
    'call npm run dev',
    'pause',
    '',
  ].join('\r\n');
}

export function buildMobilePlayGuide(): string {
  return [
    'REIXARO STUDIO — AETHERIA: PROJECT OMEGA (MOBILE & WINDOWS QUICK PLAY)',
    '======================================================================',
    '',
    'ANDROID / iPHONE / iPAD (NO INSTALL NEEDED):',
    '1. Extract this ZIP using your phone Files app (Android Files or iOS Files).',
    '2. Open the `assets` folder.',
    '3. Tap `Aetheria-Project-Omega-Full-Game.html` and open it with Chrome, Safari, or Edge.',
    '   -> Works completely offline with full 3D world, touch controls, character studio, and local save!',
    '',
    'WINDOWS PC (1-CLICK LAUNCH):',
    '1. Extract this ZIP (Right-click -> Extract All...).',
    '2. Open the `assets` folder and double-click `PLAY_ON_WINDOWS.bat`',
    '   (or double-click `Aetheria-Project-Omega-Full-Game.html` directly in Edge / Chrome).',
    '',
    'CODING & MODDING (`src` FOLDER):',
    'All source code, 3D models, weapons, weather rules, NPCs, and `ALL_CODING_AND_MODDING_ONE_FILE.txt`',
    'are inside the `src` folder. See `src/MODDING_ALL_IN_ONE.md` for details.',
    '',
  ].join('\n');
}

export function buildAllInOneSourceText(
  files: { relPath: string; content: string }[],
): string {
  const header = [
    '// ============================================================================',
    '// REIXARO STUDIO — AETHERIA: PROJECT OMEGA (ALL-IN-ONE SOURCE & MODDING FILE)',
    `// Included Files: ${files.length}`,
    '// Everything needed to read, inspect, or mod the game in one unified file.',
    '// ============================================================================',
    '',
  ].join('\n');

  const body = files
    .slice()
    .sort((a, b) => a.relPath.localeCompare(b.relPath))
    .map(
      (f) =>
        `\n// ----------------------------------------------------------------------------\n// FILE: ${f.relPath}\n// ----------------------------------------------------------------------------\n${f.content}\n`,
    )
    .join('\n');

  return header + body;
}

/**
 * Packages the entire project + playable Mobile & Windows bundle into strictly TWO top-level folders:
 *   1) `src/`    - All coding, modding guides, server/scripts, and configs
 *   2) `assets/` - Standalone HTML5 game, Windows .bat launcher, Mobile guide, and app icons
 */
export function assembleTwoFolderPackageEntries(params: {
  srcFiles: ArchiveSourceFile[];
  configFiles: ArchiveSourceFile[];
  scriptFiles: ArchiveSourceFile[];
  serverFile: ArchiveSourceFile | null;
  iconFiles: ArchiveSourceFile[];
  standaloneHtml5: Buffer | null;
}): ArchiveEntry[] {
  const entries: ArchiveEntry[] = [];
  const textCandidates: { relPath: string; content: string }[] = [];

  for (const f of params.srcFiles) {
    const cleanRel = f.relPath.replace(/^src\//, '').replace(/\\/g, '/');
    const zipPath = `src/${cleanRel}`;
    entries.push({ name: zipPath, data: f.content });
    if (/\.(ts|tsx|css|json|md)$/i.test(cleanRel)) {
      textCandidates.push({ relPath: zipPath, content: f.content.toString('utf8') });
    }
  }

  for (const f of params.scriptFiles) {
    const cleanRel = f.relPath.replace(/^scripts\//, '').replace(/\\/g, '/');
    const zipPath = `src/scripts/${cleanRel}`;
    entries.push({ name: zipPath, data: f.content });
    textCandidates.push({ relPath: zipPath, content: f.content.toString('utf8') });
  }

  if (params.serverFile) {
    entries.push({ name: 'src/server.ts', data: params.serverFile.content });
    textCandidates.push({
      relPath: 'src/server.ts',
      content: params.serverFile.content.toString('utf8'),
    });
  }

  for (const f of params.configFiles) {
    const base = f.relPath.replace(/\\/g, '/').split('/').pop() || f.relPath;
    const zipPath = `src/config/${base}`;
    entries.push({ name: zipPath, data: f.content });
    textCandidates.push({ relPath: zipPath, content: f.content.toString('utf8') });
  }

  entries.push({
    name: 'src/MODDING_ALL_IN_ONE.md',
    data: Buffer.from(buildUnifiedModdingGuide(), 'utf8'),
  });
  entries.push({
    name: 'src/START_DEV_WINDOWS.bat',
    data: Buffer.from(buildWindowsDevBat(), 'utf8'),
  });
  entries.push({
    name: 'src/ALL_CODING_AND_MODDING_ONE_FILE.txt',
    data: Buffer.from(buildAllInOneSourceText(textCandidates), 'utf8'),
  });

  // Folder 2: assets/ — Full Game + Mobile & Windows Launchers + Icons
  if (params.standaloneHtml5) {
    entries.push({
      name: 'assets/Aetheria-Project-Omega-Full-Game.html',
      data: params.standaloneHtml5,
    });
  }
  entries.push({
    name: 'assets/PLAY_ON_WINDOWS.bat',
    data: Buffer.from(buildWindowsPlayBat(), 'utf8'),
  });
  entries.push({
    name: 'assets/PLAY_ON_MOBILE_GUIDE.txt',
    data: Buffer.from(buildMobilePlayGuide(), 'utf8'),
  });

  for (const icon of params.iconFiles) {
    const base = icon.relPath.replace(/\\/g, '/').split('/').pop() || icon.relPath;
    entries.push({
      name: `assets/icons/${base}`,
      data: icon.content,
    });
  }

  return entries;
}

export function buildItchIoGuide(): string {
  return [
    'REIXARO STUDIO — AETHERIA: PROJECT OMEGA (itch.io HTML5 PUBLISH GUIDE)',
    '====================================================================',
    '',
    'HOW TO PUBLISH ON itch.io (DESKTOP & MOBILE WEB):',
    '1. Create a new project on https://itch.io/game/new',
    '2. Set "Kind of project" to: HTML',
    '3. Upload this exact ZIP file (Aetheria-Project-Omega-itch-io.zip).',
    '   - `index.html` is already placed at the root of the archive!',
    '4. Check "This file will be played in the browser".',
    '5. Recommended Viewport: 1280 x 720 + check "Fullscreen button" and "Mobile friendly".',
    '6. Enable "SharedArrayBuffer support" only if needed (not required — runs 100% standalone!).',
    '7. Click Save & View Page — works on PC, Android, iOS, and Smart TV browsers!',
    '',
  ].join('\n');
}

/**
 * Packages the standalone single-file HTML5 game as root `index.html`
 * inside a ready-to-upload itch.io browser game ZIP archive.
 */
export function assembleItchIoBundleEntries(params: {
  standaloneHtml5: Buffer | null;
  iconFiles: ArchiveSourceFile[];
}): ArchiveEntry[] {
  const entries: ArchiveEntry[] = [];
  if (params.standaloneHtml5) {
    entries.push({
      name: 'index.html',
      data: params.standaloneHtml5,
    });
  }
  entries.push({
    name: 'ITCH_IO_PUBLISHING_STEPS.txt',
    data: Buffer.from(buildItchIoGuide(), 'utf8'),
  });
  for (const icon of params.iconFiles) {
    const base = icon.relPath.replace(/\\/g, '/').split('/').pop() || icon.relPath;
    entries.push({
      name: `assets/icons/${base}`,
      data: icon.content,
    });
  }
  return entries;
}


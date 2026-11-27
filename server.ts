import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build as viteBuild, createServer as createViteServer } from 'vite';
import { buildStandaloneHtml5 } from './scripts/bundle-html5';
import {
  type ArchiveSourceFile,
  assembleItchIoBundleEntries,
  assembleTwoFolderPackageEntries,
  buildAllInOneSourceText,
} from './src/game/packageBuilder';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  realm: string;
  level: number;
  bossesDefeated: number;
  updatedAt: number;
}

const leaderboardStore: LeaderboardEntry[] = [
  { id: 'npc_orin', name: 'Scholar Orin', realm: 'Core Formation', level: 18, bossesDefeated: 2, updatedAt: Date.now() - 86400000 },
  { id: 'npc_thorne', name: 'Captain Thorne', realm: 'Soul Transformation', level: 24, bossesDefeated: 3, updatedAt: Date.now() - 43200000 },
  { id: 'npc_seris', name: 'Elder Seris', realm: 'Heavenly Ascension', level: 32, bossesDefeated: 4, updatedAt: Date.now() - 12000000 },
];

const PERSONA_PROMPTS: Record<string, string> = {
  scholar_orin:
    'You are Scholar Orin of the Verdant Sanctum in Aetheria: Project Omega. You are an ancient historian studying the Omega Fracture that shattered the boundaries between five realms (Verdant Kingdom, Frostfall Dominion, Ember Wastes, Celestial Islands, Abyssal Frontier). Speak with warm scholarly depth, concise prose (2-4 sentences unless asked for deep analysis), and give actionable gameplay lore and tactics.',
  weaver_clara:
    'You are Weaver Clara of the Verdant Sanctum in Aetheria: Project Omega. You weave astral silk, elemental vestments, and memory threads. Speak poetically yet practically about crafting, materials (Aether Crystals, Frostfire Mithril, Astral Fragments), and survival.',
  omega_oracle:
    'You are the Omega Astral Oracle, a crystalline intelligence resonating inside the Sanctum Obelisk of Aetheria: Project Omega. You analyze cultivation realms (Mortal Foundation through Eternal Transcendence), elemental resonance combinations (Fire, Water, Wind, Earth, Lightning, Chakra, Light, Darkness), boss phases (Wezaemon, Abyssal Dragon, Celestial Devourer, Void Emperor), and survival strategy with crystalline precision.',
  farmer_rowan:
    'You are Farmer Rowan of the Verdant Farmstead in Aetheria: Project Omega. You tend Golden Wheat, Sunberry Vines, Aether Herbs, and Spirit Rice to keep the entire sanctuary fed and supply the Market Stall. Speak warmly and practically in 2-3 sentences.',
  mason_cedric:
    'You are Master Mason Cedric in Aetheria: Project Omega. You design and raise timber halls, watchtowers, beacons, and granaries for Verdant Sanctuary. Speak enthusiastically about architecture, stone tiers, and building in 2-3 sentences.',
  smith_kael:
    'You are Blacksmith Kael of Verdant Forge in Aetheria: Project Omega. You temper Sovereign Katanas, Starsteel blades, and twin crescents for the village market. Speak with proud craftsman energy in 2-3 sentences.',
  armorer_garrick:
    'You are Armorer Garrick in Aetheria: Project Omega. You forge Frostfire Mithril cuirasses, Starsteel helmets, and Aegis shields for travelers. Speak concisely in 2-3 sentences.',
  chemist_vesper:
    'You are Alchemist Vesper in Aetheria: Project Omega. You distill Crimson Vitality Elixirs, Mana Draughts, and Frostfire Tonics from Farmer Rowan’s herbs. Speak concisely in 2-3 sentences.',
  fletcher_sylvan:
    'You are Fletcher Sylvan in Aetheria: Project Omega. You craft Starfall Longbows and wind-fletched quivers. Speak concisely in 2-3 sentences.',
  gunsmith_vance:
    'You are Artificer Gunsmith Vance in Aetheria: Project Omega. You engineer Aether Pulse Rifles and Omega Arc Revolvers. Speak concisely in 2-3 sentences.',
  toolsmith_orson:
    'You are Toolsmith Orson in Aetheria: Project Omega. You supply high-yield pickaxes, axes, and Astral Lanterns. Speak concisely in 2-3 sentences.',
  merchant_lyra:
    'You are Merchant Lyra of the Verdant Market District in Aetheria: Project Omega. You coordinate Gold, Diamonds, Emeralds, Ancient Coins, and Aether Shards across village craftsmen. Speak concisely in 2-3 sentences.',
};

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createCompressedZipBuffer(files: { name: string; data: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBuf = Buffer.from(f.name.replace(/\\/g, '/'), 'utf8');
    const crc = crc32(f.data);
    const uncompressedSize = f.data.length;
    const deflated = uncompressedSize > 64 ? zlib.deflateRawSync(f.data, { level: 6 }) : f.data;
    const useDeflate = deflated.length < uncompressedSize;
    const payload = useDeflate ? deflated : f.data;
    const method = useDeflate ? 8 : 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(uncompressedSize, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(uncompressedSize, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += 30 + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDir.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, endRecord]);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'aetheria-project-omega' });
  });

  // Multi-turn Gemini NPC & Oracle Chat with optional High Thinking mode
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { personaId = 'omega_oracle', history = [], message = '', highThinking = false, playerContext = {} } =
        req.body as {
          personaId?: string;
          history?: ChatTurn[];
          message?: string;
          highThinking?: boolean;
          playerContext?: Record<string, unknown>;
        };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in server secrets.',
        });
        return;
      }

      const systemBase =
        PERSONA_PROMPTS[personaId] ??
        `You are ${personaId.replace(/_/g, ' ')} in the living fantasy sanctuary of Aetheria: Project Omega. Stay in character, be helpful, and respond concisely in 2-3 sentences.`;
      const contextLine = `\nCurrent traveler context: ${JSON.stringify(playerContext)}. Keep answers grounded in Aetheria: Project Omega's real mechanics and concise.`;

      const contents = [
        ...history.slice(-12).map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        { role: 'user' as const, parts: [{ text: message.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: systemBase + contextLine,
          thinkingConfig: {
            thinkingLevel: highThinking ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
          },
        },
      });

      const reply = response.text?.trim() || 'The Astral resonance flickered without forming words.';
      res.json({ reply, model: 'gemini-4-hydrogen', highThinking });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini request failed';
      console.error('[/api/ai/chat] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Autonomous NPC-to-NPC conversational dialogue generator (graceful fallback when no key)
  app.post('/api/npc/converse', async (req, res) => {
    try {
      const {
        speakerName = 'Farmer Rowan',
        speakerRole = 'Farmer',
        partnerName = 'Blacksmith Kael',
        partnerRole = 'Blacksmith',
        villageFood = 30,
        villageOre = 25,
      } = req.body as {
        speakerName?: string;
        speakerRole?: string;
        partnerName?: string;
        partnerRole?: string;
        villageFood?: number;
        villageOre?: number;
      };

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ fallback: true });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Write ONE short natural in-character line (max 20 words) spoken by ${speakerName} (${speakerRole}) to ${partnerName} (${partnerRole}) in Verdant Sanctuary. Mention farming/food (${villageFood} rations), forging weapons/armor (${villageOre} ingots), building structures, or trading at the market.`,
      });
      res.json({ line: response.text?.trim() || '' });
    } catch {
      res.status(503).json({ fallback: true });
    }
  });

  // Fast discovery/lore inscription generator using gemini-3.1-flash-lite
  app.post('/api/ai/lore', async (req, res) => {
    try {
      const { biomeName = 'Verdant Kingdom', realmName = 'Mortal Foundation' } = req.body as {
        biomeName?: string;
        realmName?: string;
      };
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
        return;
      }
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Write a single atmospheric 2-sentence ancient monument inscription discovered by a ${realmName} cultivator entering ${biomeName} in Aetheria: Project Omega.`,
      });
      res.json({ inscription: response.text?.trim() || '' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lore generation failed';
      res.status(500).json({ error: msg });
    }
  });

  // Multimodal Photo-to-Character AI Vision Analyzer (Gemini 4 Hydrogen)
  app.post('/api/ai/character-from-photo', async (req, res) => {
    try {
      const { imageBase64 = '', mimeType = 'image/jpeg' } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };

      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
      if (!cleanBase64 || cleanBase64.length < 32) {
        res.status(400).json({ error: 'Valid portrait image data is required.' });
        return;
      }
      const safeMime = /^image\/(jpeg|jpg|png|webp)$/i.test(mimeType) ? mimeType : 'image/jpeg';

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in server secrets. You can still use the local Palette Matcher or customize manually.',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: cleanBase64,
                  mimeType: safeMime,
                },
              },
              {
                text: 'Analyze the person or character in this photo and design a matching realistic fantasy RPG hero in Aetheria: Project Omega. Match skinTone, hairColor, hairStyle, eyeColor, outfitColor, outfitStyle, bodyPreset, gender (male or female silhouette), weaponType, primaryElement, secondaryElement, a fitting hero name & title, and a 1-sentence detectedSummary describing what you noticed.',
              },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              title: { type: Type.STRING },
              gender: { type: Type.STRING, enum: ['male', 'female'] },
              bodyPreset: { type: Type.STRING, enum: ['athletic', 'slender', 'vanguard'] },
              hairStyle: { type: Type.STRING, enum: ['spiky', 'flowing', 'ponytail', 'twin_tails', 'cropped'] },
              hairColor: { type: Type.STRING, description: 'Hex color #rrggbb matching hair' },
              skinTone: { type: Type.STRING, description: 'Hex color #rrggbb matching skin tone' },
              eyeColor: { type: Type.STRING, description: 'Hex color #rrggbb matching eyes' },
              outfitStyle: { type: Type.STRING, enum: ['shinobi_cloak', 'celestial_robe', 'vanguard_plate', 'abyssal_coat'] },
              outfitColor: { type: Type.STRING, description: 'Hex color #rrggbb matching clothing/vibe' },
              capeEnabled: { type: Type.BOOLEAN },
              capeColor: { type: Type.STRING, description: 'Hex color #rrggbb' },
              weaponType: { type: Type.STRING, enum: ['katana', 'dual_blades', 'greatsword', 'spear', 'bow', 'dagger', 'staff', 'aether_rifle'] },
              primaryElement: { type: Type.STRING, enum: ['fire', 'water', 'wind', 'earth', 'lightning', 'chakra', 'light', 'darkness'] },
              secondaryElement: { type: Type.STRING, enum: ['fire', 'water', 'wind', 'earth', 'lightning', 'chakra', 'light', 'darkness'] },
              detectedSummary: { type: Type.STRING },
            },
            required: [
              'name',
              'title',
              'gender',
              'bodyPreset',
              'hairStyle',
              'hairColor',
              'skinTone',
              'eyeColor',
              'outfitStyle',
              'outfitColor',
              'capeEnabled',
              'capeColor',
              'weaponType',
              'primaryElement',
              'secondaryElement',
              'detectedSummary',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty character design response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const hexOr = (val: unknown, fb: string) =>
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fb;

      const character = {
        heroId: `ai_photo_${Date.now().toString(36)}`,
        name: String(parsed.name || 'Aether Traveler').slice(0, 24),
        title: String(parsed.title || 'Awakened Soul').slice(0, 24),
        gender: parsed.gender === 'female' ? 'female' : 'male',
        bodyPreset: ['athletic', 'slender', 'vanguard'].includes(String(parsed.bodyPreset))
          ? String(parsed.bodyPreset)
          : 'athletic',
        hairStyle: ['spiky', 'flowing', 'ponytail', 'twin_tails', 'cropped'].includes(String(parsed.hairStyle))
          ? String(parsed.hairStyle)
          : 'flowing',
        hairColor: hexOr(parsed.hairColor, '#1e293b'),
        skinTone: hexOr(parsed.skinTone, '#f1c7a5'),
        eyeColor: hexOr(parsed.eyeColor, '#38bdf8'),
        outfitStyle: ['shinobi_cloak', 'celestial_robe', 'vanguard_plate', 'abyssal_coat'].includes(String(parsed.outfitStyle))
          ? String(parsed.outfitStyle)
          : 'shinobi_cloak',
        outfitColor: hexOr(parsed.outfitColor, '#1e293b'),
        capeEnabled: Boolean(parsed.capeEnabled),
        capeColor: hexOr(parsed.capeColor, '#991b1b'),
        weaponType: ['katana', 'dual_blades', 'greatsword', 'spear', 'bow', 'dagger', 'staff', 'aether_rifle'].includes(String(parsed.weaponType))
          ? String(parsed.weaponType)
          : 'katana',
        primaryElement: ['fire', 'water', 'wind', 'earth', 'lightning', 'chakra', 'light', 'darkness'].includes(String(parsed.primaryElement))
          ? String(parsed.primaryElement)
          : 'chakra',
        secondaryElement: ['fire', 'water', 'wind', 'earth', 'lightning', 'chakra', 'light', 'darkness'].includes(String(parsed.secondaryElement))
          ? String(parsed.secondaryElement)
          : 'lightning',
        aiSummary: String(parsed.detectedSummary || 'Created from portrait photo via Gemini AI Vision.').slice(0, 160),
      };

      res.json({ character, model: 'gemini-4-hydrogen' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Photo character analysis failed';
      console.error('[/api/ai/character-from-photo] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Local World Server Prototype Social & Leaderboard Endpoints
  app.get('/api/social/state', (_req, res) => {
    const sorted = [...leaderboardStore].sort(
      (a, b) => b.bossesDefeated - a.bossesDefeated || b.level - a.level,
    );
    res.json({
      mode: 'offline-prototype-server',
      leaderboard: sorted.slice(0, 12),
    });
  });

  app.post('/api/social/leaderboard', (req, res) => {
    const { id, name, realm, level, bossesDefeated } = req.body as Partial<LeaderboardEntry>;
    if (!id || !name) {
      res.status(400).json({ error: 'Missing player id or name.' });
      return;
    }
    const existing = leaderboardStore.find((e) => e.id === id);
    const entry: LeaderboardEntry = {
      id,
      name: String(name).slice(0, 32),
      realm: String(realm || 'Mortal Foundation'),
      level: Number(level) || 1,
      bossesDefeated: Number(bossesDefeated) || 0,
      updatedAt: Date.now(),
    };
    if (existing) {
      Object.assign(existing, entry);
    } else {
      leaderboardStore.push(entry);
    }
    res.json({ ok: true, entry });
  });

  // Shared standalone HTML5 builder used by both HTML5 download & 2-folder Mobile/Windows archive
  let html5BuildPromise: Promise<string> | null = null;
  const ensureHtml5Bundle = async (): Promise<string> => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const html5Path = path.join(distDir, 'Aetheria-Project-Omega-HTML5.html');
    if (!fs.existsSync(html5Path)) {
      if (!html5BuildPromise) {
        html5BuildPromise = (async () => {
          await viteBuild();
          return buildStandaloneHtml5(distDir);
        })().finally(() => {
          html5BuildPromise = null;
        });
      }
      await html5BuildPromise;
    }
    return html5Path;
  };

  const gatherProjectFiles = () => {
    const rootDir = process.cwd();
    const readRelDir = (relDir: string): ArchiveSourceFile[] => {
      const out: ArchiveSourceFile[] = [];
      const walk = (dir: string) => {
        const absDir = path.join(rootDir, dir);
        if (!fs.existsSync(absDir)) return;
        for (const item of fs.readdirSync(absDir, { withFileTypes: true })) {
          if (item.name === 'node_modules' || item.name === 'dist' || item.name.startsWith('.')) continue;
          const relPath = dir ? `${dir}/${item.name}` : item.name;
          if (item.isDirectory()) {
            walk(relPath);
          } else if (item.isFile()) {
            out.push({ relPath, content: fs.readFileSync(path.join(rootDir, relPath)) });
          }
        }
      };
      walk(relDir);
      return out;
    };

    const configFiles: ArchiveSourceFile[] = [];
    for (const topFile of [
      'index.html',
      'package.json',
      'metadata.json',
      'tsconfig.json',
      'vite.config.ts',
      '.env.example',
    ]) {
      const abs = path.join(rootDir, topFile);
      if (fs.existsSync(abs)) {
        configFiles.push({ relPath: topFile, content: fs.readFileSync(abs) });
      }
    }

    const serverPath = path.join(rootDir, 'server.ts');
    const serverFile: ArchiveSourceFile | null = fs.existsSync(serverPath)
      ? { relPath: 'server.ts', content: fs.readFileSync(serverPath) }
      : null;

    const iconFiles: ArchiveSourceFile[] = [];
    for (const iconName of [
      'favicon.ico',
      'public/icon.svg',
      'public/apple-touch-icon.png',
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/pwa-maskable-512x512.png',
    ]) {
      const abs = path.join(rootDir, iconName);
      if (fs.existsSync(abs)) {
        iconFiles.push({ relPath: iconName, content: fs.readFileSync(abs) });
      }
    }

    return {
      srcFiles: readRelDir('src'),
      scriptFiles: readRelDir('scripts'),
      configFiles,
      serverFile,
      iconFiles,
    };
  };

  app.get('/api/download/html5', async (_req, res) => {
    try {
      const html5Path = await ensureHtml5Bundle();
      if (!fs.existsSync(html5Path)) {
        res.status(500).json({ error: 'HTML5 bundle could not be created.' });
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Aetheria-Project-Omega-HTML5.html"',
      );
      res.sendFile(html5Path);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'HTML5 bundle failed';
      console.error('[/api/download/html5] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Download ready-to-publish itch.io HTML5 ZIP (index.html at archive root)
  app.get('/api/download/itch', async (_req, res) => {
    try {
      const html5Path = await ensureHtml5Bundle();
      if (!fs.existsSync(html5Path)) {
        res.status(500).json({ error: 'HTML5 bundle could not be created.' });
        return;
      }
      const standaloneHtml5 = fs.readFileSync(html5Path);
      const gathered = gatherProjectFiles();
      const entries = assembleItchIoBundleEntries({
        standaloneHtml5,
        iconFiles: gathered.iconFiles,
      });
      const zipBuf = createCompressedZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Aetheria-Project-Omega-itch-io.zip"',
      );
      res.send(zipBuf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'itch.io ZIP export failed';
      console.error('[/api/download/itch] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Download 2-Folder Full Game + Coding/Modding Pack (.zip): ONLY `src/` and `assets/`
  app.get('/api/download/source', async (_req, res) => {
    try {
      const html5Path = await ensureHtml5Bundle();
      const standaloneHtml5 = fs.existsSync(html5Path) ? fs.readFileSync(html5Path) : null;
      const gathered = gatherProjectFiles();
      const entries = assembleTwoFolderPackageEntries({
        ...gathered,
        standaloneHtml5,
      });

      const zipBuf = createCompressedZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Aetheria-Project-Omega-Mobile-Windows-2Folder.zip"',
      );
      res.send(zipBuf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Source archive failed';
      console.error('[/api/download/source] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Download unified single-file Source & Modding code (.txt) for easy mobile browsing/editing
  app.get('/api/download/src-single', (_req, res) => {
    try {
      const gathered = gatherProjectFiles();
      const textFiles: { relPath: string; content: string }[] = [];
      for (const f of gathered.srcFiles) {
        if (/\.(ts|tsx|css|json|md)$/i.test(f.relPath)) {
          textFiles.push({ relPath: f.relPath, content: f.content.toString('utf8') });
        }
      }
      if (gathered.serverFile) {
        textFiles.push({
          relPath: 'src/server.ts',
          content: gathered.serverFile.content.toString('utf8'),
        });
      }
      for (const f of gathered.scriptFiles) {
        textFiles.push({ relPath: `src/${f.relPath}`, content: f.content.toString('utf8') });
      }
      for (const f of gathered.configFiles) {
        textFiles.push({ relPath: `src/config/${f.relPath}`, content: f.content.toString('utf8') });
      }

      const unified = buildAllInOneSourceText(textFiles);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Aetheria-Project-Omega-All-Coding-OneFile.txt"',
      );
      res.send(unified);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unified source generation failed';
      console.error('[/api/download/src-single] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aetheria: Project Omega server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

import React, { useRef, useState } from 'react';
import { Camera, Minimize2, Maximize2, Sparkles, UserCheck, Wand2 } from 'lucide-react';
import { ELEMENTS, HERO_PRESET_ROSTER, WEAPONS } from '../game/catalog';
import type {
  BodyPreset,
  CharacterCustomization,
  ElementId,
  HairStyle,
  OutfitStyle,
  WeaponType,
} from '../game/types';

interface CharacterStudioModalProps {
  character: CharacterCustomization;
  onChange: (next: CharacterCustomization) => void;
  onStudioCameraControl?: (opts: {
    rotateDeltaYaw?: number;
    zoomDelta?: number;
    reset?: boolean;
    toggleAutoRotate?: boolean;
  }) => boolean;
  onClose: () => void;
  onEnterWorld: () => void;
}

const HAIR_COLORS = ['#1e293b', '#f8fafc', '#991b1b', '#ca8a04', '#0284c7', '#7c3aed'];
const SKIN_TONES = ['#fde0c8', '#f1c7a5', '#d9a077', '#a66b47', '#6b422a'];
const EYE_COLORS = ['#38bdf8', '#e8c468', '#ef4444', '#a855f7', '#34d399'];
const OUTFIT_COLORS = ['#1e293b', '#312e81', '#7f1d1d', '#064e3b', '#475569'];

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

async function prepareImageForUpload(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image format.'));
      img.onload = () => {
        const maxDim = 768;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(64, Math.round(img.width * scale));
        const h = Math.max(64, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function samplePhotoPaletteLocally(dataUrl: string): Promise<{
  hairColor: string;
  skinTone: string;
  outfitColor: string;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not sample photo.'));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable.'));
        return;
      }
      ctx.drawImage(img, 0, 0, 96, 96);
      const avgRegion = (x0: number, y0: number, rw: number, rh: number) => {
        const data = ctx.getImageData(x0, y0, rw, rh).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        return rgbToHex(r / count, g / count, b / count);
      };
      resolve({
        hairColor: avgRegion(28, 6, 40, 18),
        skinTone: avgRegion(34, 30, 28, 22),
        outfitColor: avgRegion(24, 66, 48, 24),
      });
    };
    img.src = dataUrl;
  });
}

export const CharacterStudioModal: React.FC<CharacterStudioModalProps> = ({
  character,
  onChange,
  onStudioCameraControl,
  onClose,
  onEnterWorld,
}) => {
  const [draft, setDraft] = useState<CharacterCustomization>({ ...character });
  const [autoSpin, setAutoSpin] = useState(true);
  const [minimized, setMinimized] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(character.aiSummary ?? null);

  const update = (patch: Partial<CharacterCustomization>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onChange(next);
  };

  const handleEquipRosterHero = (hero: CharacterCustomization) => {
    const next = { ...hero };
    setDraft(next);
    setAiNote(hero.aiSummary ?? null);
    setAiError(null);
    onChange(next);
  };

  const handlePhotoSelected = async (file: File) => {
    setAiError(null);
    try {
      const prepared = await prepareImageForUpload(file);
      setPhotoPreview(prepared.dataUrl);
      setPhotoBase64(prepared.base64);
      setPhotoMime(prepared.mimeType);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to load photo.');
    }
  };

  const handleDetectWithGemini = async () => {
    if (!photoBase64 || analyzingAi) return;
    setAnalyzingAi(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/character-from-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: photoBase64, mimeType: photoMime }),
      });
      const data = (await res.json()) as {
        character?: CharacterCustomization;
        error?: string;
      };
      if (!res.ok || !data.character) {
        setAiError(data.error || `AI analysis failed (${res.status}).`);
        return;
      }
      setDraft(data.character);
      setAiNote(data.character.aiSummary || 'Personalized automatically from your portrait photo.');
      onChange(data.character);
    } catch {
      setAiError('Network error contacting Character Vision AI.');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleSampleOfflinePalette = async () => {
    if (!photoPreview) return;
    setAiError(null);
    try {
      const palette = await samplePhotoPaletteLocally(photoPreview);
      const next: CharacterCustomization = {
        ...draft,
        heroId: `palette_${Date.now().toString(36)}`,
        hairColor: palette.hairColor,
        skinTone: palette.skinTone,
        outfitColor: palette.outfitColor,
        aiSummary: 'Matched hair, skin, and outfit palette directly from photo pixels.',
      };
      setDraft(next);
      setAiNote(next.aiSummary ?? null);
      onChange(next);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Palette sampling failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex justify-end p-3 sm:p-4 md:p-6">
      {/* Live 360° Turntable Control Dock over Left/Center 3D Viewport */}
      {onStudioCameraControl && (
        <div className="fixed bottom-4 left-3 sm:left-4 md:left-8 pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-[#080c16]/90 border border-[#e8c468]/35 shadow-xl max-w-[92vw]">
          <button
            type="button"
            onClick={() => {
              const nextAuto = onStudioCameraControl({ rotateDeltaYaw: -0.65 });
              setAutoSpin(nextAuto);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            ↺ Rotate
          </button>
          <button
            type="button"
            onClick={() => {
              const nextAuto = onStudioCameraControl({ toggleAutoRotate: true });
              setAutoSpin(nextAuto);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
              autoSpin
                ? 'bg-[#e8c468] text-[#07090f] border-[#e8c468]'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            360° Spin: {autoSpin ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              const nextAuto = onStudioCameraControl({ rotateDeltaYaw: 0.65 });
              setAutoSpin(nextAuto);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            ↻ Rotate
          </button>
          <button
            type="button"
            onClick={() => onStudioCameraControl({ zoomDelta: -0.45 })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-sky-300 cursor-pointer"
          >
            Zoom +
          </button>
          <button
            type="button"
            onClick={() => onStudioCameraControl({ zoomDelta: 0.45 })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-sky-300 cursor-pointer"
          >
            Zoom -
          </button>
          <button
            type="button"
            onClick={() => onStudioCameraControl({ reset: true })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
          >
            Reset View
          </button>
        </div>
      )}

      {/* Minimized Pill */}
      {minimized ? (
        <div className="pointer-events-auto h-fit flex items-center gap-2 bg-[#080c16]/92 border border-[#e8c468]/40 rounded-xl px-3.5 py-2.5 shadow-2xl">
          <div className="text-xs font-semibold text-[#e8c468]">{draft.name}</div>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-100 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expand Studio</span>
          </button>
          <button
            type="button"
            onClick={onEnterWorld}
            className="px-3 py-1 rounded bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] text-xs font-bold cursor-pointer"
          >
            Enter World
          </button>
        </div>
      ) : (
        <div className="pointer-events-auto celestial-panel rounded-xl w-full max-w-md h-full flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-700/60">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#e8c468]">
                Character Roster & AI Studio
              </h2>
              <p className="text-[11px] text-slate-400">
                Equip one hero, upload a photo for AI creation, or customize live in 360°
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Minimize Character Studio"
                onClick={() => setMinimized(true)}
                className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Minimize panel to inspect full 3D hero"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-sm">
            {/* 1. Photo-to-Character AI Vision */}
            <div className="rounded-xl bg-[#090f1d] border border-sky-500/35 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Photo → Realistic Character AI</span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  <span>{photoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Upload portrait photo for AI character creation"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoSelected(f);
                    e.target.value = '';
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Give any portrait photo and AI detects hair, skin, eyes, outfit vibe, weapon & elements to build your personalized 3D character automatically.
              </p>

              {photoPreview && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={photoPreview}
                    alt="Uploaded character reference"
                    className="w-14 h-14 rounded-lg object-cover border border-slate-600 shrink-0"
                  />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={analyzingAi}
                      onClick={handleDetectWithGemini}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>{analyzingAi ? 'Detecting Features...' : 'Detect & Build with Gemini AI'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSampleOfflinePalette}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer"
                    >
                      Sample Photo Palette (Offline)
                    </button>
                  </div>
                </div>
              )}

              {aiNote && (
                <div className="rounded bg-emerald-950/50 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] text-emerald-200">
                  {aiNote}
                </div>
              )}
              {aiError && (
                <div className="rounded bg-rose-950/60 border border-rose-500/50 px-2.5 py-1.5 text-[11px] text-rose-200">
                  {aiError}
                </div>
              )}
            </div>

            {/* 2. Choose One Playable Hero from Roster (Male & Female Characters) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#e8c468]">
                  Choose Active Character (Equip 1 Hero)
                </span>
                <span className="text-[10px] text-slate-400">
                  {HERO_PRESET_ROSTER.length} Champions
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {HERO_PRESET_ROSTER.map((hero) => {
                  const isEquipped =
                    draft.heroId === hero.heroId ||
                    (!draft.heroId && draft.name === hero.name);
                  return (
                    <button
                      key={hero.heroId}
                      type="button"
                      onClick={() => handleEquipRosterHero(hero)}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        isEquipped
                          ? 'bg-[#1b160d] border-[#e8c468] text-slate-100'
                          : 'bg-[#090d16] border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-xs font-bold truncate">{hero.name}</span>
                        {isEquipped && <UserCheck className="w-3.5 h-3.5 text-[#e8c468] shrink-0" />}
                      </div>
                      <div className="text-[10px] text-sky-300 truncate">{hero.title}</div>
                      <div className="text-[10px] text-slate-400 capitalize mt-0.5">
                        {WEAPONS[hero.weaponType]?.name.split(' ')[0]} · {ELEMENTS[hero.primaryElement]?.name.split(' ')[0]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Name & Title */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1">Character Name</span>
                <input
                  type="text"
                  value={draft.name}
                  maxLength={24}
                  onChange={(e) => update({ name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1">Lineage Title</span>
                <input
                  type="text"
                  value={draft.title}
                  maxLength={24}
                  onChange={(e) => update({ title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-sm"
                />
              </label>
            </div>

            {/* 4. Physique & Character Variant (framed around character build, not a gender menu) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-slate-400 block mb-1">Character Frame</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => update({ gender: 'male' })}
                    className={`py-2 rounded-lg text-xs font-medium cursor-pointer border ${
                      draft.gender === 'male'
                        ? 'bg-[#e8c468] text-[#07090f] border-[#e8c468]'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Heroic
                  </button>
                  <button
                    type="button"
                    onClick={() => update({ gender: 'female' })}
                    className={`py-2 rounded-lg text-xs font-medium cursor-pointer border ${
                      draft.gender === 'female'
                        ? 'bg-[#e8c468] text-[#07090f] border-[#e8c468]'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Agile
                  </button>
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-400 block mb-1">Physique</span>
                <select
                  value={draft.bodyPreset}
                  onChange={(e) => update({ bodyPreset: e.target.value as BodyPreset })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-xs"
                >
                  <option value="athletic">Athletic</option>
                  <option value="slender">Slender</option>
                  <option value="vanguard">Vanguard</option>
                </select>
              </div>
            </div>

            {/* Hair Style & Color */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Hairstyle</span>
                <select
                  value={draft.hairStyle}
                  onChange={(e) => update({ hairStyle: e.target.value as HairStyle })}
                  className="px-2.5 py-1 rounded bg-[#0b101d] border border-slate-700 text-xs text-slate-100"
                >
                  <option value="spiky">Spiky Shinobi</option>
                  <option value="flowing">Flowing Mane</option>
                  <option value="ponytail">High Ponytail</option>
                  <option value="twin_tails">Twin Tails</option>
                  <option value="cropped">Cropped Tactical</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                {HAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Hair color ${hex}`}
                    onClick={() => update({ hairColor: hex })}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      draft.hairColor === hex ? 'border-[#e8c468] scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Skin & Eyes */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-slate-400 block mb-1.5">Skin Tone</span>
                <div className="flex items-center gap-1.5">
                  {SKIN_TONES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Skin tone ${hex}`}
                      onClick={() => update({ skinTone: hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        draft.skinTone === hex ? 'border-[#e8c468]' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-400 block mb-1.5">Eye Resonance</span>
                <div className="flex items-center gap-1.5">
                  {EYE_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Eye color ${hex}`}
                      onClick={() => update({ eyeColor: hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        draft.eyeColor === hex ? 'border-[#e8c468]' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Outfit & Cape */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Armor & Vestment</span>
                <select
                  value={draft.outfitStyle}
                  onChange={(e) => update({ outfitStyle: e.target.value as OutfitStyle })}
                  className="px-2.5 py-1 rounded bg-[#0b101d] border border-slate-700 text-xs text-slate-100"
                >
                  <option value="shinobi_cloak">Shinobi Cloak</option>
                  <option value="celestial_robe">Celestial Robe</option>
                  <option value="vanguard_plate">Vanguard Plate</option>
                  <option value="abyssal_coat">Abyssal Coat</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {OUTFIT_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Outfit color ${hex}`}
                      onClick={() => update({ outfitColor: hex })}
                      className={`w-6 h-6 rounded border-2 cursor-pointer ${
                        draft.outfitColor === hex ? 'border-[#e8c468]' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.capeEnabled}
                    onChange={(e) => update({ capeEnabled: e.target.checked })}
                  />
                  Cape
                </label>
              </div>
            </div>

            {/* Weapon Class */}
            <div>
              <span className="text-xs text-slate-400 block mb-1.5">Primary Weapon Mastery</span>
              <select
                value={draft.weaponType}
                onChange={(e) => update({ weaponType: e.target.value as WeaponType })}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-xs"
              >
                {Object.values(WEAPONS).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} — {w.style}
                  </option>
                ))}
              </select>
            </div>

            {/* Dual Initial Elements */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1">Primary Element</span>
                <select
                  value={draft.primaryElement}
                  onChange={(e) => update({ primaryElement: e.target.value as ElementId })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-xs"
                >
                  {Object.values(ELEMENTS).map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1">Secondary Element</span>
                <select
                  value={draft.secondaryElement}
                  onChange={(e) => update({ secondaryElement: e.target.value as ElementId })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101d] border border-slate-700 text-slate-100 text-xs"
                >
                  {Object.values(ELEMENTS).map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="p-4 border-t border-slate-700/60 flex gap-3">
            <button
              type="button"
              onClick={onEnterWorld}
              className="flex-1 py-3 rounded-lg bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] font-bold text-sm cursor-pointer"
            >
              Equip & Enter Aetheria
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

import type { TvRemoteAction, TvRemotePreset } from './types';

export interface TvRemotePresetMeta {
  id: TvRemotePreset;
  label: string;
  desc: string;
  bindings: Record<TvRemoteAction, string>;
}

export const TV_REMOTE_ACTION_LABELS: Record<TvRemoteAction, string> = {
  attack: 'Primary Attack (Main Hand)',
  jump: 'Jump / Elytra Glide',
  interact: 'Interact / Enter Vehicle / Sit',
  offhand: 'Off-Hand Guard / Shield',
  dodge: 'Dodge / Roll',
  skill1: 'Elemental Skill 1',
  skill2: 'Elemental Skill 2',
  ultimate: 'Omega Ultimate',
  mount: 'Summon / Exit Vehicle',
  camera: 'Cycle 360° / 1st / 3rd Camera',
  hud_focus: 'Toggle HUD Remote Cursor',
  pause: 'Pause / Back Menu',
};

export const TV_REMOTE_KEY_CHOICES: { code: string; label: string }[] = [
  { code: 'Enter', label: 'OK / Select (Enter)' },
  { code: 'Space', label: 'Center / Space' },
  { code: 'Backspace', label: 'Back / Return' },
  { code: 'Escape', label: 'Exit / Escape' },
  { code: 'MediaPlayPause', label: 'Play / Pause' },
  { code: 'MediaFastForward', label: 'Fast Forward (>>)' },
  { code: 'MediaRewind', label: 'Rewind (<<)' },
  { code: 'MediaStop', label: 'Stop' },
  { code: 'ChannelUp', label: 'Channel + / PageUp' },
  { code: 'ChannelDown', label: 'Channel - / PageDown' },
  { code: 'ColorF0Red', label: 'Red Button' },
  { code: 'ColorF1Green', label: 'Green Button' },
  { code: 'ColorF2Yellow', label: 'Yellow Button' },
  { code: 'ColorF3Blue', label: 'Blue Button' },
  { code: 'Info', label: 'Info / Guide' },
  { code: 'ContextMenu', label: 'TV Menu / Options' },
  { code: 'Tab', label: 'Tab' },
  { code: 'Digit0', label: 'Number 0' },
  { code: 'Digit1', label: 'Number 1' },
  { code: 'Digit2', label: 'Number 2' },
  { code: 'Digit3', label: 'Number 3' },
  { code: 'Digit4', label: 'Number 4' },
  { code: 'Digit5', label: 'Number 5' },
  { code: 'Digit6', label: 'Number 6' },
  { code: 'Digit7', label: 'Number 7' },
  { code: 'Digit8', label: 'Number 8' },
  { code: 'Digit9', label: 'Number 9' },
];

export const TV_REMOTE_PRESETS: Record<TvRemotePreset, TvRemotePresetMeta> = {
  standard_5key: {
    id: 'standard_5key',
    label: '5-Key / Universal TV',
    desc: 'Samsung, Roku, Apple TV & Xiaomi remotes (D-Pad + OK + Back + Ch/Color fallback)',
    bindings: {
      attack: 'Enter',
      jump: 'ChannelUp',
      interact: 'ColorF2Yellow',
      offhand: 'ColorF0Red',
      dodge: 'ChannelDown',
      skill1: 'Digit1',
      skill2: 'Digit2',
      ultimate: 'Digit3',
      mount: 'ColorF3Blue',
      camera: 'Info',
      hud_focus: 'ColorF1Green',
      pause: 'Backspace',
    },
  },
  android_tv: {
    id: 'android_tv',
    label: 'Android / Google / Fire TV',
    desc: 'Uses D-Pad, OK, Media Play/Pause, Rewind/FF & Back keys',
    bindings: {
      attack: 'Enter',
      jump: 'MediaFastForward',
      interact: 'MediaPlayPause',
      offhand: 'Info',
      dodge: 'MediaRewind',
      skill1: 'ChannelUp',
      skill2: 'ChannelDown',
      ultimate: 'MediaStop',
      mount: 'Digit0',
      camera: 'ColorF3Blue',
      hud_focus: 'ContextMenu',
      pause: 'Backspace',
    },
  },
  smart_tv_color: {
    id: 'smart_tv_color',
    label: 'LG / Sony / Smart Color Keys',
    desc: 'Mapped to Red, Green, Yellow, Blue teletext buttons + Ch+/Ch-',
    bindings: {
      attack: 'Enter',
      jump: 'ColorF3Blue',
      interact: 'ColorF2Yellow',
      offhand: 'ChannelUp',
      dodge: 'ChannelDown',
      skill1: 'ColorF0Red',
      skill2: 'ColorF1Green',
      ultimate: 'MediaPlayPause',
      mount: 'Digit0',
      camera: 'Info',
      hud_focus: 'ContextMenu',
      pause: 'Backspace',
    },
  },
  numpad_tv: {
    id: 'numpad_tv',
    label: 'Set-Top / Number Pad (0–9)',
    desc: 'Full 0–9 numeric remote support alongside D-Pad navigation',
    bindings: {
      attack: 'Digit5',
      jump: 'Digit3',
      interact: 'Digit0',
      offhand: 'Digit8',
      dodge: 'Digit1',
      skill1: 'Digit7',
      skill2: 'Digit9',
      ultimate: 'Digit6',
      mount: 'Digit4',
      camera: 'ChannelUp',
      hud_focus: 'Digit2',
      pause: 'Backspace',
    },
  },
};

export function createDefaultTvBindings(
  preset: TvRemotePreset = 'standard_5key',
): Record<TvRemoteAction, string> {
  return { ...TV_REMOTE_PRESETS[preset].bindings };
}

/**
 * Normalizes vendor-specific Smart TV remote key events (Samsung Tizen, LG webOS,
 * Android TV DPAD_CENTER/BACK, Roku, Fire TV, and PC keyboards) into canonical tokens.
 */
export function normalizeTvRemoteKey(e: {
  code?: string;
  key?: string;
  keyCode?: number;
}): string {
  const key = e.key || '';
  const code = e.code || '';
  const kc = e.keyCode ?? 0;

  if (key === 'ArrowUp' || code === 'ArrowUp' || kc === 38) return 'ArrowUp';
  if (key === 'ArrowDown' || code === 'ArrowDown' || kc === 40) return 'ArrowDown';
  if (key === 'ArrowLeft' || code === 'ArrowLeft' || kc === 37) return 'ArrowLeft';
  if (key === 'ArrowRight' || code === 'ArrowRight' || kc === 39) return 'ArrowRight';

  if (
    key === 'Enter' ||
    key === 'Select' ||
    key === 'OK' ||
    code === 'Enter' ||
    code === 'NumpadEnter' ||
    kc === 13 ||
    kc === 23
  ) {
    return 'Enter';
  }
  if (
    key === 'Backspace' ||
    key === 'GoBack' ||
    key === 'BrowserBack' ||
    key === 'XF86Back' ||
    key === 'Return' ||
    code === 'Backspace' ||
    kc === 4 ||
    kc === 8 ||
    kc === 461 ||
    kc === 10009
  ) {
    return 'Backspace';
  }
  if (key === 'Escape' || code === 'Escape' || kc === 27) return 'Escape';
  if (key === ' ' || code === 'Space' || kc === 32) return 'Space';

  if (key === 'ColorF0Red' || key === 'Red' || code === 'ColorF0Red' || kc === 403) return 'ColorF0Red';
  if (key === 'ColorF1Green' || key === 'Green' || code === 'ColorF1Green' || kc === 404) return 'ColorF1Green';
  if (key === 'ColorF2Yellow' || key === 'Yellow' || code === 'ColorF2Yellow' || kc === 405) return 'ColorF2Yellow';
  if (key === 'ColorF3Blue' || key === 'Blue' || code === 'ColorF3Blue' || kc === 406) return 'ColorF3Blue';

  if (
    key === 'MediaPlayPause' ||
    key === 'MediaPlay' ||
    key === 'MediaPause' ||
    code === 'MediaPlayPause' ||
    kc === 179 ||
    kc === 415 ||
    kc === 19
  ) {
    return 'MediaPlayPause';
  }
  if (key === 'MediaFastForward' || code === 'MediaFastForward' || kc === 417 || kc === 228) {
    return 'MediaFastForward';
  }
  if (key === 'MediaRewind' || code === 'MediaRewind' || kc === 412 || kc === 227) {
    return 'MediaRewind';
  }
  if (key === 'MediaStop' || code === 'MediaStop' || kc === 413 || kc === 178) {
    return 'MediaStop';
  }
  if (key === 'ChannelUp' || key === 'PageUp' || code === 'ChannelUp' || code === 'PageUp' || kc === 427 || kc === 33) {
    return 'ChannelUp';
  }
  if (
    key === 'ChannelDown' ||
    key === 'PageDown' ||
    code === 'ChannelDown' ||
    code === 'PageDown' ||
    kc === 428 ||
    kc === 34
  ) {
    return 'ChannelDown';
  }
  if (key === 'Info' || key === 'Guide' || code === 'Info' || kc === 457) return 'Info';
  if (key === 'ContextMenu' || key === 'Menu' || code === 'ContextMenu' || kc === 18 || kc === 93) {
    return 'ContextMenu';
  }
  if (key === 'Tab' || code === 'Tab' || kc === 9) return 'Tab';

  const digitMatch = /^Digit([0-9])$/.exec(code) || /^Numpad([0-9])$/.exec(code);
  if (digitMatch) return `Digit${digitMatch[1]}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;

  return code || key;
}

export function formatTvKeyLabel(normalizedKey: string): string {
  const found = TV_REMOTE_KEY_CHOICES.find((c) => c.code === normalizedKey);
  if (found) return found.label;
  return normalizedKey.replace(/^Key/, '');
}

export function formatShortTvKeyLabel(normalizedKey: string): string {
  if (normalizedKey === 'Enter') return 'OK';
  if (normalizedKey === 'Backspace' || normalizedKey === 'Escape') return 'Back';
  if (normalizedKey === 'Space') return 'Space';
  if (normalizedKey === 'ChannelUp') return 'Ch+';
  if (normalizedKey === 'ChannelDown') return 'Ch-';
  if (normalizedKey === 'ColorF0Red') return 'Red';
  if (normalizedKey === 'ColorF1Green') return 'Green';
  if (normalizedKey === 'ColorF2Yellow') return 'Yellow';
  if (normalizedKey === 'ColorF3Blue') return 'Blue';
  if (normalizedKey === 'MediaPlayPause') return 'Play';
  if (normalizedKey === 'MediaFastForward') return 'FF>>';
  if (normalizedKey === 'MediaRewind') return '<<Rew';
  if (normalizedKey === 'MediaStop') return 'Stop';
  if (normalizedKey === 'ContextMenu') return 'Menu';
  if (normalizedKey === 'Info') return 'Info';
  const digit = /^Digit([0-9])$/.exec(normalizedKey);
  if (digit) return `Num ${digit[1]}`;
  return normalizedKey.replace(/^Key/, '');
}

export function resolveTvActionForKey(
  normalizedKey: string,
  bindings: Record<TvRemoteAction, string>,
): TvRemoteAction | null {
  for (const [action, boundKey] of Object.entries(bindings) as [TvRemoteAction, string][]) {
    if (boundKey === normalizedKey) return action;
  }
  if (normalizedKey === 'Escape' || normalizedKey === 'Backspace') return 'pause';
  return null;
}

export function isTvDirectionKey(
  normalizedKey: string,
): 'up' | 'down' | 'left' | 'right' | null {
  if (normalizedKey === 'ArrowUp') return 'up';
  if (normalizedKey === 'ArrowDown') return 'down';
  if (normalizedKey === 'ArrowLeft') return 'left';
  if (normalizedKey === 'ArrowRight') return 'right';
  return null;
}

export interface RectCandidate {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Pure 2D spatial focus navigation for TV D-Pad remotes across arbitrary UI grids/modals.
 */
export function findNextSpatialFocusable(
  current: RectCandidate | null,
  candidates: RectCandidate[],
  direction: 'up' | 'down' | 'left' | 'right',
): RectCandidate | null {
  if (candidates.length === 0) return null;
  if (!current) return candidates[0];

  const cx = current.left + current.width * 0.5;
  const cy = current.top + current.height * 0.5;

  let best: RectCandidate | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    if (cand.id === current.id) continue;
    const tx = cand.left + cand.width * 0.5;
    const ty = cand.top + cand.height * 0.5;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let ortho = 0;
    if (direction === 'right') {
      if (dx <= 4) continue;
      primary = dx;
      ortho = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      primary = -dx;
      ortho = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      ortho = Math.abs(dx);
    } else {
      if (dy >= -4) continue;
      primary = -dy;
      ortho = Math.abs(dx);
    }

    const score = primary + ortho * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}

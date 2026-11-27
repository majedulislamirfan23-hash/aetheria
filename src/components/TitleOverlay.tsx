import React from 'react';
import type { GameState } from '../game/types';
import {
  DownloadHtml5Button,
  DownloadItchBundleButton,
  DownloadSourceZipButton,
  PWAInstallButton,
  ShareGameButton,
} from './PWAInstallControls';

interface TitleOverlayProps {
  gameState: GameState;
  showStudioIntro?: boolean;
  hasExistingSave: boolean;
  playerName: string;
  realmName: string;
  level: number;
  killCount: number;
  bossesDefeated: number;
  isVictory: boolean;
  tvMode?: boolean;
  onToggleTvMode?: () => void;
  onOpenTvSettings?: () => void;
  onSkipIntro?: () => void;
  onStartGame: () => void;
  onOpenStudio: () => void;
  onOpenSettings: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onRestartRun: () => void;
  onNotify?: (msg: string) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  gameState,
  showStudioIntro = false,
  hasExistingSave,
  playerName,
  realmName,
  level,
  killCount,
  bossesDefeated,
  isVictory,
  tvMode = false,
  onToggleTvMode,
  onOpenTvSettings,
  onSkipIntro,
  onStartGame,
  onOpenStudio,
  onOpenSettings,
  onResume,
  onReturnTitle,
  onRestartRun,
  onNotify,
}) => {
  if (gameState === 'title' && showStudioIntro) {
    return (
      <div
        data-testid="reixaro-studio-intro"
        onClick={onSkipIntro}
        className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#05070d]/82 p-6 text-center select-none cursor-pointer"
      >
        <div className="flex flex-col items-center gap-4 max-w-md animate-[fadeIn_0.6s_ease-out]">
          <svg viewBox="0 0 80 80" className="w-20 h-20 drop-shadow-[0_0_24px_rgba(232,196,104,0.45)]" aria-hidden="true">
            <polygon
              points="40,6 70,23 70,57 40,74 10,57 10,23"
              fill="#0b101d"
              stroke="#e8c468"
              strokeWidth="2.5"
            />
            <path d="M26 52 L40 20 L54 52" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="40" cy="40" r="6" fill="#e8c468" />
          </svg>
          <p className="text-[11px] tracking-[0.42em] uppercase text-[#38bdf8] font-semibold">
            Original Interactive Production
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[0.22em] text-[#f8fafc]">
            REIXARO STUDIO
          </h1>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-[#e8c468] to-transparent" />
          <p className="text-xs tracking-[0.28em] uppercase text-[#e8c468]">
            Presents · Aetheria: Project Omega
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSkipIntro?.();
          }}
          className="mt-10 px-4 py-1.5 rounded-lg bg-[#0d1424]/90 border border-slate-700 hover:border-[#e8c468] text-xs text-slate-300 hover:text-[#e8c468] cursor-pointer"
        >
          Skip Intro
        </button>
      </div>
    );
  }

  if (gameState === 'title') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 md:p-10">
        {/* Left-third asymmetric composition over calm dark gradient scrim */}
        <div className="max-w-lg my-auto pointer-events-auto bg-[#07090f]/86 border border-[#e8c468]/25 p-5 sm:p-6 md:p-8 rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center gap-3 mb-3.5">
            <svg viewBox="0 0 64 64" className="w-11 h-11 shrink-0" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="#0b101d" stroke="#e8c468" strokeWidth="2.5" />
              <path
                d="M32 10 L46 32 L32 54 L18 32 Z"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
              />
              <circle cx="32" cy="32" r="7" fill="#e8c468" />
              <path d="M16 42 Q32 22 48 42" fill="none" stroke="#e8c468" strokeWidth="2" />
            </svg>
            <div>
              <div className="text-[10px] tracking-[0.32em] uppercase text-[#38bdf8] font-semibold">
                REIXARO STUDIO
              </div>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-wider text-[#f8fafc] leading-tight">
                AETHERIA
              </h1>
              <p className="text-xs tracking-[0.28em] uppercase text-[#e8c468] font-semibold">
                Project Omega
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
            Five fractured realms await. Play on Desktop, Mobile, or Smart TV with full remote navigation, Aether Elytra flight, dual-handed gear, and autonomous village AI.
          </p>

          {hasExistingSave && (
            <div className="mb-3.5 pb-3 border-b border-slate-700/60 flex items-center gap-3 text-xs text-slate-300">
              <span className="font-semibold text-[#38bdf8]">{playerName}</span>
              <span aria-hidden="true">·</span>
              <span>{realmName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">Lv {level}</span>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStartGame}
              className="w-full py-3.5 px-6 rounded-lg bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] font-bold text-sm tracking-wide transition-colors cursor-pointer"
            >
              {hasExistingSave ? 'Enter World' : 'Begin Journey'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenStudio}
                className="py-2.5 px-3 rounded-lg bg-[#111827] hover:bg-[#1e293b] border border-slate-700 text-slate-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                Character Studio
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="py-2.5 px-3 rounded-lg bg-[#111827] hover:bg-[#1e293b] border border-slate-700 text-slate-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                Graphics & Settings
              </button>
            </div>

            {/* TV Mode & Universal Remote Adjuster Strip */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="title-tv-mode-toggle"
                onClick={onToggleTvMode}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  tvMode
                    ? 'bg-amber-500/20 border-[#e8c468] text-[#e8c468]'
                    : 'bg-[#0d1424] hover:bg-[#182238] border-slate-700 text-slate-200'
                }`}
              >
                {tvMode ? 'TV Mode: ON' : 'TV Mode: OFF'}
              </button>
              <button
                type="button"
                onClick={onOpenTvSettings ?? onOpenSettings}
                className="py-2 px-3 rounded-lg bg-[#0d1424] hover:bg-[#182238] border border-sky-500/40 text-sky-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                TV Remote Buttons
              </button>
            </div>

            {/* Download Main Game (Mobile), itch.io Publish ZIP, Full Source Pack & Install */}
            <div className="pt-1 border-t border-slate-800/80 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Download Main Game File (Mobile) &amp; itch.io Publish
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <DownloadHtml5Button compact onFeedback={onNotify} />
                <DownloadItchBundleButton compact onFeedback={onNotify} />
                <DownloadSourceZipButton compact onFeedback={onNotify} />
                <PWAInstallButton compact onFeedback={onNotify} />
              </div>
              <ShareGameButton compact onFeedback={onNotify} />
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-300/90 tracking-wide hud-text-stroke hidden sm:block">
          {tvMode
            ? 'TV Remote: D-Pad Move / Navigate · OK Select / Attack · Ch+ Jump · Yellow Interact · Green HUD Cursor · Back Pause'
            : 'WASD Move · Space Jump/Elytra Glide · Click Attack · G Off-Hand · F Swap Hands · 1-4 Skills · I Bag · H Build · Esc Pause'}
        </div>
      </div>
    );
  }

  if (gameState === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
        <div className="celestial-panel rounded-xl w-full max-w-md p-6 text-center max-h-[90vh] overflow-y-auto">
          <h2 className="font-display text-2xl font-bold text-[#e8c468] mb-1.5">Game Menu</h2>
          <p className="text-xs text-slate-400 mb-5">
            {playerName} · {realmName} · Level {level}
          </p>
          <div className="grid grid-cols-3 gap-2.5 mb-5 text-left">
            <div className="celestial-surface rounded-lg p-2.5">
              <div className="text-[11px] text-slate-400">Level</div>
              <div className="font-mono-num text-base font-bold text-slate-100">{level}</div>
            </div>
            <div className="celestial-surface rounded-lg p-2.5">
              <div className="text-[11px] text-slate-400">Foes Felled</div>
              <div className="font-mono-num text-base font-bold text-[#38bdf8]">{killCount}</div>
            </div>
            <div className="celestial-surface rounded-lg p-2.5">
              <div className="text-[11px] text-slate-400">Colossi</div>
              <div className="font-mono-num text-base font-bold text-[#e8c468]">{bossesDefeated}/5</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onResume}
              className="w-full py-3 rounded-lg bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] font-bold text-sm cursor-pointer"
            >
              Resume World
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full py-2.5 rounded-lg bg-[#111827] hover:bg-[#1e293b] border border-slate-700 text-slate-100 text-sm cursor-pointer"
            >
              Graphics, Settings &amp; Controls
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleTvMode}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  tvMode
                    ? 'bg-amber-500/20 border-[#e8c468] text-[#e8c468]'
                    : 'bg-[#0d1424] hover:bg-[#182238] border-slate-700 text-slate-200'
                }`}
              >
                {tvMode ? 'TV Mode: ON' : 'TV Mode: OFF'}
              </button>
              <button
                type="button"
                onClick={onOpenTvSettings ?? onOpenSettings}
                className="py-2 px-3 rounded-lg bg-[#0d1424] hover:bg-[#182238] border border-sky-500/40 text-sky-200 text-xs font-semibold cursor-pointer"
              >
                TV Remote Buttons
              </button>
            </div>
            <div className="pt-1 border-t border-slate-800/80 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Download Main Game (Mobile) &amp; itch.io Bundle
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <DownloadHtml5Button compact onFeedback={onNotify} />
                <DownloadItchBundleButton compact onFeedback={onNotify} />
                <DownloadSourceZipButton compact onFeedback={onNotify} />
                <PWAInstallButton compact onFeedback={onNotify} />
              </div>
              <ShareGameButton compact onFeedback={onNotify} />
            </div>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 rounded-lg bg-[#111827] hover:bg-[#1e293b] border border-slate-700 text-slate-300 text-sm cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'gameover') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
        <div className="celestial-panel rounded-xl w-full max-w-md p-7 text-center">
          <h2 className={`font-display text-3xl font-bold mb-2 ${isVictory ? 'text-[#e8c468]' : 'text-rose-400'}`}>
            {isVictory ? 'Colossus Vanquished' : 'Vessel Shattered'}
          </h2>
          <p className="text-sm text-slate-300 mb-6">
            {isVictory
              ? 'Your cultivation resonance shattered the Abyssal guardian. Your legend grows across Aetheria.'
              : 'Your spirit retreats to the Verdant Sanctum Shrine to recover.'}
          </p>
          <div className="grid grid-cols-3 gap-3 mb-6 text-left">
            <div className="celestial-surface rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Realm</div>
              <div className="text-xs font-semibold text-slate-100 truncate">{realmName}</div>
            </div>
            <div className="celestial-surface rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Enemies</div>
              <div className="font-mono-num text-lg font-bold text-[#38bdf8]">{killCount}</div>
            </div>
            <div className="celestial-surface rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Bosses</div>
              <div className="font-mono-num text-lg font-bold text-[#e8c468]">{bossesDefeated}/5</div>
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestartRun}
              className="w-full py-3 rounded-lg bg-[#e8c468] hover:bg-[#f3d482] text-[#07090f] font-bold text-sm cursor-pointer"
            >
              {isVictory ? 'Continue Exploring' : 'Revive at Sanctum'}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 rounded-lg bg-[#111827] hover:bg-[#1e293b] border border-slate-700 text-slate-300 text-sm cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

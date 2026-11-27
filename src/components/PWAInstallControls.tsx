import React, { useState } from 'react';
import { Download, FileArchive, FileCode2, Globe2, MonitorSmartphone, Share2, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (canInstall) {
      const ok = await promptInstall();
      onFeedback?.(ok ? 'Aetheria installed as an app!' : 'App install cancelled.');
    } else if (isInstalled) {
      onFeedback?.('Aetheria is already running as an installed app.');
    } else {
      setShowGuide((v) => !v);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        className={`flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/70 hover:bg-sky-900/80 text-sky-200 font-medium transition-colors cursor-pointer ${
          compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
        }`}
      >
        <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
        <span>{isInstalled ? 'App Installed' : canInstall ? 'Install App (PWA)' : 'Install App'}</span>
      </button>

      {showGuide && !isInstalled && (
        <div className="mt-2 rounded-lg bg-[#0b101d] border border-sky-500/40 p-2.5 text-[11px] text-slate-300 text-left">
          {isIOS ? (
            <span>
              In Safari, tap <strong>Share</strong> then <strong>Add to Home Screen</strong> to install Aetheria.
            </span>
          ) : (
            <span>
              Use your browser&apos;s address bar <strong>Install App</strong> icon (or menu → Install Aetheria) to install for offline launch.
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const DownloadHtml5Button: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    onFeedback?.('Preparing standalone HTML5 main game file...');
    try {
      const res = await fetch('/api/download/html5');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Aetheria-Project-Omega-HTML5.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback?.('Downloaded main game file (Aetheria-Project-Omega-HTML5.html) — open in Mobile/PC browser!');
    } catch {
      onFeedback?.('HTML5 export unavailable offline — connect to server to generate the bundle.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={handleDownload}
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-[#e8c468]/45 bg-[#1b160d] hover:bg-[#2a2112] text-[#e8c468] font-medium transition-colors cursor-pointer disabled:opacity-60 ${
        compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
      }`}
    >
      <Download className="w-3.5 h-3.5 shrink-0" />
      <span>{downloading ? 'Bundling Game...' : 'Main Game (.html · Mobile)'}</span>
    </button>
  );
};

export const DownloadItchBundleButton: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadItch = async () => {
    if (downloading) return;
    setDownloading(true);
    onFeedback?.('Packaging itch.io HTML5 ZIP (index.html at root)...');
    try {
      const res = await fetch('/api/download/itch');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Aetheria-Project-Omega-itch-io.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback?.('Downloaded Aetheria-Project-Omega-itch-io.zip — upload directly on itch.io as HTML game!');
    } catch {
      onFeedback?.('itch.io ZIP export requires active server connection.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={handleDownloadItch}
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/45 bg-rose-950/60 hover:bg-rose-900/75 text-rose-200 font-medium transition-colors cursor-pointer disabled:opacity-60 ${
        compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
      }`}
    >
      <Globe2 className="w-3.5 h-3.5 shrink-0" />
      <span>{downloading ? 'Packing itch.io...' : 'itch.io Publish (.zip)'}</span>
    </button>
  );
};

export const DownloadSourceZipButton: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadSource = async () => {
    if (downloading) return;
    setDownloading(true);
    onFeedback?.('Packing 2-Folder Kit (src/ + assets/) for Mobile & Windows...');
    try {
      const res = await fetch('/api/download/source');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Aetheria-Project-Omega-Mobile-Windows-2Folder.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback?.('Downloaded 2-Folder Pack (src/ coding + assets/ game for Mobile & Windows)!');
    } catch {
      onFeedback?.('2-Folder Pack download requires active server connection.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={handleDownloadSource}
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 font-medium transition-colors cursor-pointer disabled:opacity-60 ${
        compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
      }`}
    >
      <FileArchive className="w-3.5 h-3.5 shrink-0" />
      <span>{downloading ? 'Packing 2 Folders...' : 'Full Pack (.zip · src + assets)'}</span>
    </button>
  );
};

export const DownloadSingleSrcButton: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadSingle = async () => {
    if (downloading) return;
    setDownloading(true);
    onFeedback?.('Preparing single-file coding & modding bundle...');
    try {
      const res = await fetch('/api/download/src-single');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Aetheria-Project-Omega-All-Coding-OneFile.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback?.('Downloaded All-in-One Coding & Modding file!');
    } catch {
      onFeedback?.('Single-file source download requires active server connection.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={handleDownloadSingle}
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-950/55 hover:bg-cyan-900/70 text-cyan-200 font-medium transition-colors cursor-pointer disabled:opacity-60 ${
        compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
      }`}
    >
      <FileCode2 className="w-3.5 h-3.5 shrink-0" />
      <span>{downloading ? 'Exporting Code...' : 'One-File Code & Mod (.txt)'}</span>
    </button>
  );
};

export const ShareGameButton: React.FC<{
  compact?: boolean;
  onFeedback?: (msg: string) => void;
}> = ({ compact = false, onFeedback }) => {
  const handleShare = async () => {
    const shareUrl = window.location.origin + window.location.pathname;
    const shareData = {
      title: 'Aetheria: Project Omega — REIXARO STUDIO',
      text: 'Play Aetheria: Project Omega — 3D Open-World Survival & Anime Cultivation RPG by REIXARO STUDIO!',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        onFeedback?.('Shared Aetheria: Project Omega!');
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      onFeedback?.('Game link copied to clipboard — share it with players & publishers!');
    } catch {
      onFeedback?.(`Share link: ${shareUrl}`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-violet-500/45 bg-violet-950/60 hover:bg-violet-900/70 text-violet-200 font-medium transition-colors cursor-pointer ${
        compact ? 'px-3 py-2 text-xs w-full' : 'px-3.5 py-2.5 text-xs w-full'
      }`}
    >
      <Share2 className="w-3.5 h-3.5 shrink-0" />
      <span>Share Game</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-lg bg-amber-950/95 border border-amber-500/60 px-3.5 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Local Save & 3D World Active</span>
    </div>
  );
};

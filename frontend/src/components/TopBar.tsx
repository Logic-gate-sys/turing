import React from 'react';
import { useEffect, useState } from 'react';
import { Events, Window } from '@wailsio/runtime';
import type { MediaInfo, ThemeMode, UiFontFamily } from '../types';
import { Icon } from './Icon';

interface TopBarProps {
  theme: ThemeMode;
  onThemeChange: (t: ThemeMode) => void;
  inputPath: string;
  mediaInfo: MediaInfo;
  renderedPath: string;
  busy: boolean;
  onOpen: () => void;
  onRender: () => void;
  onDownload: () => void;
  onSaveAs: () => void;
  fontSize: number;
  fontFamily: UiFontFamily;
  onFontSizeChange: (size: number) => void;
  onFontFamilyChange: (family: UiFontFamily) => void;
}

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'dark', label: 'Black' },
  { id: 'white', label: 'White' },
];

const SYSTEM_FONTS: { id: UiFontFamily; label: string }[] = [
  { id: 'system', label: 'System UI' },
  { id: 'arial', label: 'Arial' },
  { id: 'verdana', label: 'Verdana' },
  { id: 'tahoma', label: 'Tahoma' },
  { id: 'georgia', label: 'Georgia' },
  { id: 'times', label: 'Times New Roman' },
  { id: 'monospace', label: 'Monospace' },
];

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onThemeChange,
  inputPath,
  mediaInfo,
  renderedPath,
  busy,
  onOpen,
  onRender,
  onDownload,
  onSaveAs,
  fontSize,
  fontFamily,
  onFontSizeChange,
  onFontFamilyChange,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const fileName = inputPath ? inputPath.split(/[\\/]/).pop() : 'No reel loaded';
  const dims =
    mediaInfo.width && mediaInfo.height
      ? `${mediaInfo.width}×${mediaInfo.height}`
      : '—';

  useEffect(() => {
    void Window.IsMaximised().then(setIsMaximized).catch(() => undefined);

    const unsubscribeMaximise = Events.On(
      Events.Types.Common.WindowMaximise,
      () => setIsMaximized(true)
    );
    const unsubscribeRestore = Events.On(
      Events.Types.Common.WindowUnMaximise,
      () => setIsMaximized(false)
    );
    const unsubscribeWindowRestore = Events.On(
      Events.Types.Common.WindowRestore,
      () => setIsMaximized(false)
    );

    return () => {
      unsubscribeMaximise();
      unsubscribeRestore();
      unsubscribeWindowRestore();
    };
  }, []);

  const handleToggleMaximize = async () => {
    try {
      await Window.ToggleMaximise();
      setIsMaximized(await Window.IsMaximised());
    } catch {
      // Window controls are unavailable when the frontend is opened outside Wails.
    }
  };

  return (
    <header
      style={{ '--wails-draggable': 'drag' } as React.CSSProperties}
      className="editor-topbar h-12 px-3 border-b bench-border bench-panel flex items-center justify-between gap-3 select-none shrink-0"
    >
      {/* Left: Brand & File Context */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="brand-lockup shrink-0">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" focusable="false">
              <rect x="3.5" y="4.5" width="25" height="23" rx="5" />
              <rect className="brand-perforation" x="6.5" y="8" width="2" height="3" rx="1" />
              <rect className="brand-perforation" x="6.5" y="14.5" width="2" height="3" rx="1" />
              <rect className="brand-perforation" x="6.5" y="21" width="2" height="3" rx="1" />
              <rect className="brand-perforation" x="23.5" y="8" width="2" height="3" rx="1" />
              <rect className="brand-perforation" x="23.5" y="14.5" width="2" height="3" rx="1" />
              <rect className="brand-perforation" x="23.5" y="21" width="2" height="3" rx="1" />
              <path className="brand-play" d="M13 10.5v11l8-5.5z" />
            </svg>
          </span>
          <span className="brand-copy">
            <span className="brand-wordmark">Turing</span>
            <span className="brand-tagline">VIDEO EDITOR</span>
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded border bench-border bench-elevated text-[11px] font-mono-num bench-muted truncate max-w-[260px]">
          <span className="truncate bench-text">{fileName}</span>
          <span>·</span>
          <span>{dims}</span>
        </div>
      </div>

      {/* Right: Actions, preferences, and window controls */}
      <div
        style={{ '--wails-draggable': 'no-drag' } as React.CSSProperties}
        className="topbar-controls flex items-center shrink-0"
      >
        <div className="topbar-actions flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="px-2.5 py-1.5 rounded border bench-border-strong bench-elevated hover:opacity-90 text-xs font-medium transition cursor-pointer"
          >
            Open
          </button>

          <button
            type="button"
            disabled={busy || !inputPath}
            onClick={onRender}
            className="px-3 py-1.5 rounded bench-accent hover:opacity-95 disabled:opacity-35 disabled:pointer-events-none text-xs font-semibold transition cursor-pointer"
          >
            {busy ? 'Rendering…' : 'Export'}
          </button>

          <button
            type="button"
            disabled={!renderedPath || busy}
            onClick={onDownload}
            className="px-3 py-1.5 rounded bench-ok hover:opacity-95 disabled:opacity-35 disabled:pointer-events-none text-xs font-semibold transition cursor-pointer"
          >
            Download
          </button>

          <button
            type="button"
            disabled={!renderedPath || busy}
            onClick={onSaveAs}
            title="Save copy to a custom folder"
            className="px-2.5 py-1.5 rounded border bench-border bench-elevated hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none text-xs transition cursor-pointer hidden lg:inline-block"
          >
            Save As
          </button>
        </div>

        <details className="display-preferences">
          <summary aria-label="Settings" title="Theme, font, and text size settings">
            <Icon name="settings" />
            <span>Settings</span>
          </summary>
          <div className="display-preferences-popover">
            <label>
              Theme
              <select value={theme} onChange={(event) => onThemeChange(event.target.value as ThemeMode)}>
                {THEMES.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <label>
              Text size
              <select value={fontSize} onChange={(event) => onFontSizeChange(Number(event.target.value))}>
                {[14, 16, 18, 20, 22].map((size) => (
                  <option key={size} value={size}>{size}px</option>
                ))}
              </select>
            </label>
            <label>
              System font
              <select value={fontFamily} onChange={(event) => onFontFamilyChange(event.target.value as UiFontFamily)}>
                {SYSTEM_FONTS.map((font) => (
                  <option key={font.id} value={font.id}>{font.label}</option>
                ))}
              </select>
            </label>
            <p>Font choices use fonts available on your device, with a system fallback.</p>
          </div>
        </details>

        <div className="window-controls" role="group" aria-label="Window controls">
          <button
            type="button"
            aria-label="Minimize window"
            title="Minimize"
            onClick={() => void Window.Minimise().catch(() => undefined)}
            className="window-control"
          >
            <Icon name="minimize" />
          </button>
          <button
            type="button"
            aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
            title={isMaximized ? 'Restore' : 'Maximize'}
            onClick={handleToggleMaximize}
            className="window-control"
          >
            <Icon name={isMaximized ? 'restore' : 'maximize'} />
          </button>
          <button
            type="button"
            aria-label="Close window"
            title="Close"
            onClick={() => void Window.Close().catch(() => undefined)}
            className="window-control window-control-close"
          >
            <Icon name="close" />
          </button>
        </div>
      </div>
    </header>
  );
};
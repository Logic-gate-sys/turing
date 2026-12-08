import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  OpenVideo,
  PickOutputVideo,
  RenderVideo,
  DownloadEditedVideo,
  ListSkills,
  ApplyAgentSteps,
} from '../bindings/turing/videoservice';

import type {
  AgentSkill,
  MediaInfo,
  PipelineJob,
  PlanResult,
  StatusTone,
  ThemeMode,
  ToolSection,
  UiFontFamily,
} from './types';
import { TopBar } from './components/TopBar';
import { ToolRail } from './components/ToolRail';
import { StageMonitor } from './components/StageMonitor';
import { InspectorDock } from './components/InspectorDock';
import { MediaBin } from './components/MediaBin';
import { Timeline } from './components/Timeline';
import type { StageMonitorHandle } from './components/StageMonitor';
import { ResizeHandle } from './components/ResizeHandle';

const DEFAULT_MEDIA_WIDTH = 228;
const DEFAULT_INSPECTOR_WIDTH = 300;
const DEFAULT_TIMELINE_HEIGHT = 224;
const MIN_MEDIA_WIDTH = 160;
const MIN_INSPECTOR_WIDTH = 220;
const MIN_TIMELINE_HEIGHT = 180;

function storedNumber(key: string, fallback: number, min: number, max: number): number {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

function storedFontSize(): number {
  const value = Number(localStorage.getItem('turing-font-size'));
  return [14, 16, 18, 20, 22].includes(value) ? value : 18;
}

function storedFontFamily(): UiFontFamily {
  const value = localStorage.getItem('turing-font-family');
  const families: UiFontFamily[] = ['system', 'arial', 'verdana', 'tahoma', 'georgia', 'times', 'monospace'];
  return families.includes(value as UiFontFamily) ? value as UiFontFamily : 'system';
}

function storedBoolean(key: string, fallback: boolean): boolean {
  const value = localStorage.getItem(key);
  return value === null ? fallback : value === 'true';
}

const initialJob = (): PipelineJob => ({
  inputPath: '',
  outputPath: '',
  trimCut: { startSec: 0, endSec: 0, cutStartSec: 0, cutEndSec: 0 },
  region: { watermarkMode: 'none', cropEnabled: false, x: 0, y: 0, w: 160, h: 64 },
  denoise: { videoLevel: 'none', audioClean: false },
  toneAudio: { brightness: 0, contrast: 1, saturation: 1, volume: 1, mute: false },
  metadata: { stripAll: true },
});

export function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeTool, setActiveTool] = useState<ToolSection>('trim');
  const [inputPath, setInputPath] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [mediaInfo, setMediaInfo] = useState<MediaInfo>({
    width: 0,
    height: 0,
    durationSec: 0,
    hasAudio: true,
  });
  const [job, setJob] = useState<PipelineJob>(initialJob);
  const [renderedPath, setRenderedPath] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; tone: StatusTone }>({
    text: '',
    tone: 'neutral',
  });
  const [skills, setSkills] = useState<AgentSkill[]>([]);
  const [pendingPlan, setPendingPlan] = useState<PlanResult | null>(null);
  const [planning, setPlanning] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fontSize, setFontSize] = useState(storedFontSize);
  const [fontFamily, setFontFamily] = useState<UiFontFamily>(storedFontFamily);
  const [mediaPanelCollapsed, setMediaPanelCollapsed] = useState(() =>
    storedBoolean('turing-media-panel-collapsed', false)
  );
  const [mediaWidth, setMediaWidth] = useState(() =>
    storedNumber('turing-media-panel-width', DEFAULT_MEDIA_WIDTH, MIN_MEDIA_WIDTH, 520)
  );
  const [inspectorWidth, setInspectorWidth] = useState(() =>
    storedNumber('turing-inspector-panel-width', DEFAULT_INSPECTOR_WIDTH, MIN_INSPECTOR_WIDTH, 520)
  );
  const [timelineHeight, setTimelineHeight] = useState(() =>
    storedNumber('turing-timeline-panel-height', DEFAULT_TIMELINE_HEIGHT, MIN_TIMELINE_HEIGHT, 900)
  );
  const stageRef = useRef<StageMonitorHandle>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--ui-font-scale', String(fontSize / 16));
    root.setAttribute('data-font-family', fontFamily);
    localStorage.setItem('turing-font-size', String(fontSize));
    localStorage.setItem('turing-font-family', fontFamily);
  }, [fontSize, fontFamily]);

  useEffect(() => {
    localStorage.setItem('turing-media-panel-width', String(mediaWidth));
  }, [mediaWidth]);

  useEffect(() => {
    localStorage.setItem('turing-inspector-panel-width', String(inspectorWidth));
  }, [inspectorWidth]);

  useEffect(() => {
    localStorage.setItem('turing-timeline-panel-height', String(timelineHeight));
  }, [timelineHeight]);

  useEffect(() => {
    localStorage.setItem('turing-media-panel-collapsed', String(mediaPanelCollapsed));
  }, [mediaPanelCollapsed]);

  useEffect(() => {
    ListSkills()
      .then((list) => setSkills((list ?? []) as AgentSkill[]))
      .catch(() => setSkills([]));
  }, []);

  const handleOpen = async () => {
    try {
      const res = await OpenVideo();
      if (!res || !res.path) return;
      setInputPath(res.path);
      setPreviewUrl(`${res.previewUrl}&r=${Date.now()}`);
      setMediaInfo(res.info ?? { width: 0, height: 0, durationSec: 0, hasAudio: true });
      setPlayhead(0);
      setPlaying(false);
      setRenderedPath('');
      setJob((prev) => ({ ...prev, inputPath: res.path, outputPath: '' }));
      setStatus({ text: `Loaded ${res.path.split(/[\\/]/).pop()}`, tone: 'neutral' });
    } catch (err) {
      setStatus({ text: `Open error: ${String(err)}`, tone: 'err' });
    }
  };

  const handleRender = async () => {
    if (!inputPath) return;
    setBusy(true);
    setStatus({ text: 'Rendering video with FFmpeg…', tone: 'neutral' });
    try {
      const out = await RenderVideo({ ...job, inputPath, outputPath: '' } as any);
      setRenderedPath(out);
      setStatus({ text: 'Export ready — click Download to save to ~/Downloads.', tone: 'ok' });
    } catch (err) {
      setStatus({ text: String(err), tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    if (!renderedPath) return;
    try {
      const saved = await DownloadEditedVideo(renderedPath, '');
      setStatus({ text: `Downloaded to ${saved}`, tone: 'ok' });
    } catch (err) {
      setStatus({ text: `Download error: ${String(err)}`, tone: 'err' });
    }
  };

  const handleSaveAs = async () => {
    if (!renderedPath) return;
    const dest = await PickOutputVideo('turing-export.mp4');
    if (!dest) return;
    try {
      const saved = await DownloadEditedVideo(renderedPath, dest);
      setStatus({ text: `Saved to ${saved}`, tone: 'ok' });
    } catch (err) {
      setStatus({ text: `Save error: ${String(err)}`, tone: 'err' });
    }
  };

  const handleRegionChange = useCallback((patch: Partial<PipelineJob['region']>) => {
    setJob((prev) => ({ ...prev, region: { ...prev.region, ...patch } }));
  }, []);

  const handlePresetRatio = (ratio: '9:16' | '1:1' | '16:9' | 'clear') => {
    if (ratio === 'clear') {
      handleRegionChange({ cropEnabled: false });
      return;
    }
    const { width: vw, height: vh } = mediaInfo;
    if (!vw || !vh) return;
    const [rw, rh] = ratio.split(':').map(Number);
    const target = rw / rh;
    let w = vw;
    let h = Math.round(vw / target);
    if (h > vh) {
      h = vh;
      w = Math.round(vh * target);
    }
    handleRegionChange({
      cropEnabled: true,
      x: Math.floor((vw - w) / 2),
      y: Math.floor((vh - h) / 2),
      w,
      h,
    });
  };

  const handlePlanPrompt = async (prompt: string) => {
    setPlanning(true);
    try {
      const res = (await ApplyAgentSteps(
        { ...job, inputPath } as any,
        [{ skill: 'natural_language', args: { prompt } }] as any
      )) as unknown as PlanResult;
      setPendingPlan(res);
      setStatus({ text: 'Review the proposed edit plan before applying it.', tone: 'neutral' });
    } catch (err) {
      setPendingPlan(null);
      setStatus({ text: `Could not build plan: ${String(err)}`, tone: 'err' });
    } finally {
      setPlanning(false);
    }
  };

  const handleApplyPlan = () => {
    if (!pendingPlan) return;
    setJob(pendingPlan.previewJob);
    const warn = pendingPlan.warnings?.length ? ` (${pendingPlan.warnings.join(' ')})` : '';
    setStatus({ text: `${pendingPlan.summary}${warn}`, tone: 'ok' });
    setPendingPlan(null);
  };

  const railWidth = 58 * (fontSize / 16);
  const maxMediaWidth = Math.max(
    MIN_MEDIA_WIDTH,
    Math.min(520, window.innerWidth - railWidth - inspectorWidth - 280 - 16)
  );
  const maxInspectorWidth = Math.max(
    MIN_INSPECTOR_WIDTH,
    Math.min(520, window.innerWidth - railWidth - mediaWidth - 280 - 16)
  );
  const maxTimelineHeight = Math.max(
    MIN_TIMELINE_HEIGHT,
    Math.min(900, window.innerHeight - 48 - (status.text ? 31 : 0) - 8 - 220)
  );
  const boundedTimelineHeight = Math.min(timelineHeight, maxTimelineHeight);
  const shellStyle = {
    '--tool-rail-width': `${railWidth}px`,
    '--media-panel-width': `${mediaWidth}px`,
    '--inspector-panel-width': `${inspectorWidth}px`,
    '--timeline-panel-height': `${boundedTimelineHeight}px`,
  } as CSSProperties;

  return (
    <div className="editor-shell bench-canvas bench-text" style={shellStyle}>
      <TopBar
        theme={theme}
        onThemeChange={setTheme}
        inputPath={inputPath}
        mediaInfo={mediaInfo}
        renderedPath={renderedPath}
        busy={busy}
        onOpen={handleOpen}
        onRender={handleRender}
        onDownload={handleDownload}
        onSaveAs={handleSaveAs}
        fontSize={fontSize}
        fontFamily={fontFamily}
        onFontSizeChange={setFontSize}
        onFontFamilyChange={setFontFamily}
      />

      {status.text && (
        <div
          className={`status-strip px-4 py-1.5 border-b bench-border text-xs font-mono-num shrink-0 ${
            status.tone === 'ok'
              ? 'bench-ok'
              : status.tone === 'err'
                ? 'bench-cut'
                : 'bench-elevated'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className={`editor-workspace ${mediaPanelCollapsed ? 'media-panel-collapsed' : ''}`}>
        <ToolRail
          active={activeTool}
          onSelect={setActiveTool}
          onOpenFile={handleOpen}
          mediaPanelCollapsed={mediaPanelCollapsed}
          onToggleMediaPanel={() => setMediaPanelCollapsed((collapsed) => !collapsed)}
        />

        <MediaBin
          inputPath={inputPath}
          previewUrl={previewUrl}
          mediaInfo={mediaInfo}
          onOpen={handleOpen}
        />
        <ResizeHandle
          className="media-resize-handle"
          label="Media panel width"
          orientation="vertical"
          value={mediaWidth}
          min={MIN_MEDIA_WIDTH}
          max={maxMediaWidth}
          onChange={setMediaWidth}
          onReset={() => setMediaWidth(DEFAULT_MEDIA_WIDTH)}
        />

        <StageMonitor
          ref={stageRef}
          previewUrl={previewUrl}
          mediaInfo={mediaInfo}
          trimCut={job.trimCut}
          region={job.region}
          onTimeChange={setPlayhead}
          onPlaybackChange={setPlaying}
          onRegionChange={handleRegionChange}
          onMarkTrimIn={(sec) =>
            setJob((prev) => ({ ...prev, trimCut: { ...prev.trimCut, startSec: sec } }))
          }
          onMarkTrimOut={(sec) =>
            setJob((prev) => ({ ...prev, trimCut: { ...prev.trimCut, endSec: sec } }))
          }
          onPresetRatio={handlePresetRatio}
        />

        <ResizeHandle
          className="inspector-resize-handle"
          label="Inspector panel width"
          orientation="vertical"
          value={inspectorWidth}
          min={MIN_INSPECTOR_WIDTH}
          max={maxInspectorWidth}
          reverse
          onChange={setInspectorWidth}
          onReset={() => setInspectorWidth(DEFAULT_INSPECTOR_WIDTH)}
        />

        <InspectorDock
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          inputPath={inputPath}
          busy={busy}
          onRender={handleRender}
          mediaInfo={mediaInfo}
          trimCut={job.trimCut}
          region={job.region}
          denoise={job.denoise}
          toneAudio={job.toneAudio}
          metadata={job.metadata}
          skills={skills}
          pendingPlan={pendingPlan}
          planning={planning}
          onTrimChange={(p) =>
            setJob((prev) => ({ ...prev, trimCut: { ...prev.trimCut, ...p } }))
          }
          onRegionChange={handleRegionChange}
          onDenoiseChange={(p) =>
            setJob((prev) => ({ ...prev, denoise: { ...prev.denoise, ...p } }))
          }
          onToneAudioChange={(p) =>
            setJob((prev) => ({ ...prev, toneAudio: { ...prev.toneAudio, ...p } }))
          }
          onMetadataChange={(p) =>
            setJob((prev) => ({ ...prev, metadata: { ...prev.metadata, ...p } }))
          }
          onPlanPrompt={handlePlanPrompt}
          onApplyPlan={handleApplyPlan}
          onDiscardPlan={() => setPendingPlan(null)}
        />
      </div>

      <ResizeHandle
        label="Timeline panel height"
        orientation="horizontal"
        value={boundedTimelineHeight}
        min={MIN_TIMELINE_HEIGHT}
        max={maxTimelineHeight}
        reverse
        onChange={setTimelineHeight}
        onReset={() => setTimelineHeight(DEFAULT_TIMELINE_HEIGHT)}
      />

      <Timeline
        inputPath={inputPath}
        previewUrl={previewUrl}
        mediaInfo={mediaInfo}
        currentTime={playhead}
        playing={playing}
        muted={job.toneAudio.mute}
        trimCut={job.trimCut}
        onSeek={(sec) => stageRef.current?.seekTo(sec)}
        onTogglePlayback={() => stageRef.current?.togglePlayback()}
        onTrimChange={(p) =>
          setJob((prev) => ({ ...prev, trimCut: { ...prev.trimCut, ...p } }))
        }
        onToggleMute={() =>
          setJob((prev) => ({
            ...prev,
            toneAudio: { ...prev.toneAudio, mute: !prev.toneAudio.mute },
          }))
        }
      />
    </div>
  );
}

export default App;
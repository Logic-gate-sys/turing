import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { MediaInfo, RegionConfig, TrimCutConfig } from '../types';
import { Icon } from './Icon';

interface StageMonitorProps {
  previewUrl: string;
  mediaInfo: MediaInfo;
  trimCut: TrimCutConfig;
  region: RegionConfig;
  onTimeChange: (sec: number) => void;
  onPlaybackChange: (playing: boolean) => void;
  onRegionChange: (patch: Partial<RegionConfig>) => void;
  onMarkTrimIn: (sec: number) => void;
  onMarkTrimOut: (sec: number) => void;
  onPresetRatio: (ratio: '9:16' | '1:1' | '16:9' | 'clear') => void;
}

export interface StageMonitorHandle {
  seekTo: (sec: number) => void;
  togglePlayback: () => void;
}

interface ReticleBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${rem}`;
}

export const StageMonitor = forwardRef<StageMonitorHandle, StageMonitorProps>(({
  previewUrl,
  mediaInfo,
  trimCut,
  region,
  onTimeChange,
  onPlaybackChange,
  onRegionChange,
  onMarkTrimIn,
  onMarkTrimOut,
  onPresetRatio,
}, ref) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [box, setBox] = useState<ReticleBox | null>(null);

  useEffect(() => {
    setBox(null);
    setCurTime(0);
    setDuration(0);
  }, [previewUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!region.cropEnabled) {
      setBox(null);
      return;
    }
    if (!video?.videoWidth || !video.videoHeight) return;
    const rect = video.getBoundingClientRect();
    const wrapperRect = video.parentElement?.getBoundingClientRect() ?? rect;
    setBox({
      left: rect.left - wrapperRect.left + region.x * rect.width / video.videoWidth,
      top: rect.top - wrapperRect.top + region.y * rect.height / video.videoHeight,
      width: region.w * rect.width / video.videoWidth,
      height: region.h * rect.height / video.videoHeight,
    });
  }, [previewUrl, region.cropEnabled, region.x, region.y, region.w, region.h]);

  useImperativeHandle(ref, () => ({
    seekTo: (sec) => {
      if (videoRef.current) {
        videoRef.current.currentTime = Math.max(0, sec);
        setCurTime(Math.max(0, sec));
        onTimeChange(Math.max(0, sec));
      }
    },
    togglePlayback: () => {
      const video = videoRef.current;
      if (!video) return;
      if (video.paused) void video.play();
      else video.pause();
    },
  }), [onTimeChange]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragStart.current || !videoRef.current) return;
      const vid = videoRef.current;
      const rect = vid.getBoundingClientRect();
      const wrapperRect = vid.parentElement?.getBoundingClientRect() ?? rect;
      const offsetX = rect.left - wrapperRect.left;
      const offsetY = rect.top - wrapperRect.top;
      const x2 = offsetX + Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const y2 = offsetY + Math.max(0, Math.min(e.clientY - rect.top, rect.height));

      const left = Math.min(dragStart.current.x, x2);
      const top = Math.min(dragStart.current.y, y2);
      const width = Math.abs(x2 - dragStart.current.x);
      const height = Math.abs(y2 - dragStart.current.y);

      setBox({ left, top, width, height });

      if (vid.videoWidth && vid.videoHeight && rect.width && rect.height) {
        const sx = vid.videoWidth / rect.width;
        const sy = vid.videoHeight / rect.height;
        onRegionChange({
          cropEnabled: true,
          x: Math.round((left - offsetX) * sx),
          y: Math.round((top - offsetY) * sy),
          w: Math.round(width * sx),
          h: Math.round(height * sy),
        });
      }
    };

    const onUp = () => {
      dragStart.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [onRegionChange]);

  const onMouseDown = (e: React.MouseEvent<HTMLVideoElement>) => {
    const vid = videoRef.current;
    if (!vid) return;
    const rect = vid.getBoundingClientRect();
    const wrapperRect = vid.parentElement?.getBoundingClientRect() ?? rect;
    const x = rect.left - wrapperRect.left + e.clientX - rect.left;
    const y = rect.top - wrapperRect.top + e.clientY - rect.top;
    dragStart.current = { x, y };
    setBox({ left: x, top: y, width: 0, height: 0 });
  };

  const totalDur = duration || mediaInfo.durationSec || 0;

  return (
    <main className="stage-panel">
      <div className="stage-heading">
        <div>
          <span className="eyebrow">Preview monitor</span>
          <span className="stage-resolution">{mediaInfo.width && mediaInfo.height ? `${mediaInfo.width} × ${mediaInfo.height}` : '—'}</span>
        </div>
        <span className={`live-indicator ${previewUrl ? 'has-source' : ''}`}><i /> {previewUrl ? 'SOURCE' : 'NO SOURCE'}</span>
      </div>
      <div className="stage-canvas">
        {!previewUrl ? (
          <div className="stage-empty">
            <div className="empty-glyph"><Icon name="play" /></div>
            <p>Start with a video</p>
            <span>Import a clip to preview, trim and edit.</span>
          </div>
        ) : (
          <div className="stage-video-wrap">
            <video
              ref={videoRef}
              src={previewUrl}
              onMouseDown={onMouseDown}
              onTimeUpdate={() => {
                const time = videoRef.current?.currentTime ?? 0;
                setCurTime(time);
                onTimeChange(time);
              }}
              onPlay={() => onPlaybackChange(true)}
              onPause={() => onPlaybackChange(false)}
              onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
              onLoadedData={(event) => {
                const video = event.currentTarget;
                if (region.cropEnabled && video.videoWidth && video.videoHeight) {
                  const rect = video.getBoundingClientRect();
                  const wrapperRect = video.parentElement?.getBoundingClientRect() ?? rect;
                  setBox({
                    left: rect.left - wrapperRect.left + region.x * rect.width / video.videoWidth,
                    top: rect.top - wrapperRect.top + region.y * rect.height / video.videoHeight,
                    width: region.w * rect.width / video.videoWidth,
                    height: region.h * rect.height / video.videoHeight,
                  });
                }
              }}
              className="stage-video"
            />

            {box && (
              <div
                style={{
                  left: `${box.left}px`,
                  top: `${box.top}px`,
                  width: `${box.width}px`,
                  height: `${box.height}px`,
                }}
                className={`crop-reticle ${region.cropEnabled ? 'is-active' : ''}`}
              >
                <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-white" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-white" />
                <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-white" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-white" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="stage-controls">
        <div className="stage-control-group">
          <span className="control-label">Frame</span>
          {(['9:16', '1:1', '16:9', 'clear'] as const).map((preset) => {
            const [ratioWidth, ratioHeight] = preset === 'clear' ? [0, 0] : preset.split(':').map(Number);
            const selected = region.cropEnabled && preset !== 'clear' &&
              Math.abs(region.w / Math.max(1, region.h) - ratioWidth / ratioHeight) < 0.02;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onPresetRatio(preset)}
                className={`stage-chip ${selected ? 'selected' : ''}`}
              >
                {preset === 'clear' ? 'Original' : preset}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono-num text-[11px]">
          <button
            type="button"
            onClick={() => onMarkTrimIn(Number(curTime.toFixed(2)))}
            className="px-2 py-0.5 rounded border bench-border bench-elevated hover:opacity-90 cursor-pointer"
          >
            Set In ({fmtTime(trimCut.startSec)})
          </button>
          <button
            type="button"
            onClick={() => onMarkTrimOut(Number(curTime.toFixed(2)))}
            className="px-2 py-0.5 rounded border bench-border bench-elevated hover:opacity-90 cursor-pointer"
          >
            Set Out ({trimCut.endSec > 0 ? fmtTime(trimCut.endSec) : 'End'})
          </button>
          <span className="playhead-readout">
            {fmtTime(curTime)} / {fmtTime(totalDur)}
          </span>
        </div>
      </div>
    </main>
  );
});

StageMonitor.displayName = 'StageMonitor';
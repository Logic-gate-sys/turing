import React from 'react';
import type { MediaInfo, TrimCutConfig } from '../types';
import { Icon } from './Icon';

interface TimelineProps {
  inputPath: string;
  previewUrl: string;
  mediaInfo: MediaInfo;
  currentTime: number;
  playing: boolean;
  muted: boolean;
  trimCut: TrimCutConfig;
  onSeek: (sec: number) => void;
  onTogglePlayback: () => void;
  onTrimChange: (patch: Partial<TrimCutConfig>) => void;
  onToggleMute: () => void;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const Timeline: React.FC<TimelineProps> = ({
  inputPath,
  previewUrl,
  mediaInfo,
  currentTime,
  playing,
  muted,
  trimCut,
  onSeek,
  onTogglePlayback,
  onTrimChange,
  onToggleMute,
}) => {
  const duration = mediaInfo.durationSec || 0;
  const progress = duration ? Math.min(100, (currentTime / duration) * 100) : 0;
  const name = inputPath.split(/[\\/]/).pop() || 'Video clip';
  const ticks = Array.from({ length: 11 }, (_, i) => i);

  return (
    <section className="timeline-panel" aria-label="Timeline">
      <div className="timeline-toolbar">
        <div className="timeline-tools">
          <button type="button" aria-label="Set trim start" title="Set trim start" onClick={() => onTrimChange({ startSec: currentTime })}>
            <Icon name="trim-in" />
          </button>
          <button type="button" aria-label="Set trim end" title="Set trim end" onClick={() => onTrimChange({ endSec: currentTime })}>
            <Icon name="trim-out" />
          </button>
          <button
            type="button"
            aria-label={playing ? 'Pause playback' : 'Start playback'}
            title={playing ? 'Pause' : 'Play'}
            className="timeline-play"
            onClick={onTogglePlayback}
          >
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <span className="timeline-time">{formatTime(currentTime)} <i>/</i> {formatTime(duration)}</span>
        </div>
        <div className="timeline-zoom" aria-label="Timeline zoom">
          <Icon name="zoom-out" />
          <div />
          <Icon name="zoom-in" />
        </div>
      </div>

      <div className="timeline-ruler">
        <div className="track-gutter" />
        <div className="ruler-track">
          {ticks.map((tick) => (
            <span key={tick} style={{ left: `${tick * 10}%` }}>
              {formatTime(duration * tick / 10)}
            </span>
          ))}
          <div className="playhead-line" style={{ left: `${progress}%` }} />
        </div>
      </div>

      <div className="timeline-track-row">
        <div className="track-gutter">
          <span className="track-icon"><Icon name="video" /></span>
          <span>V1</span>
          <span className="track-toggle" aria-label="Video track visible" title="Video track visible"><Icon name="eye" /></span>
        </div>
        <div className="track-content video-track">
          {inputPath ? (
            <div className="clip video-clip">
              <div className="clip-filmstrip">
                <video src={previewUrl} muted playsInline autoPlay loop preload="metadata" />
              </div>
              <span className="clip-label">{name}</span>
              {trimCut.startSec > 0 && <span className="trim-shade left" style={{ width: `${Math.min(100, trimCut.startSec / (duration || 1) * 100)}%` }} />}
              {trimCut.endSec > 0 && <span className="trim-shade right" style={{ width: `${Math.max(0, 100 - trimCut.endSec / (duration || 1) * 100)}%` }} />}
            </div>
          ) : (
            <div className="timeline-placeholder">Import a video to start editing</div>
          )}
          <div className="playhead-line" style={{ left: `${progress}%` }} />
        </div>
      </div>

      <div className="timeline-track-row audio-row">
        <div className="track-gutter">
          <span className="track-icon"><Icon name="volume" /></span>
          <span>A1</span>
          <button
            type="button"
            className={`track-toggle ${muted ? 'is-muted' : ''}`}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={onToggleMute}
          >
            <Icon name={muted ? 'volume-off' : 'volume'} />
          </button>
        </div>
        <div className="track-content audio-track">
          {inputPath && mediaInfo.hasAudio && (
            <div className="clip audio-clip">
              <div className="waveform" aria-hidden="true">
                {Array.from({ length: 180 }, (_, i) => (
                  <i key={i} style={{ height: `${18 + ((i * 37 + 13) % 70)}%` }} />
                ))}
              </div>
              <span className="clip-label">{name} · Audio</span>
            </div>
          )}
          <div className="playhead-line" style={{ left: `${progress}%` }} />
        </div>
      </div>

      <input
        className="timeline-scrubber"
        aria-label="Timeline playhead"
        type="range"
        min="0"
        max={duration || 1}
        step="0.05"
        value={Math.min(currentTime, duration || 1)}
        onChange={(event) => onSeek(Number(event.target.value))}
      />
    </section>
  );
};

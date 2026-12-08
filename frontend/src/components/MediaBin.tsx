import React from 'react';
import type { MediaInfo } from '../types';
import { Icon } from './Icon';

interface MediaBinProps {
  inputPath: string;
  previewUrl: string;
  mediaInfo: MediaInfo;
  onOpen: () => void;
}

function formatDuration(seconds: number): string {
  if (!seconds) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MediaBin: React.FC<MediaBinProps> = ({
  inputPath,
  previewUrl,
  mediaInfo,
  onOpen,
}) => {
  const fileName = inputPath.split(/[\\/]/).pop();

  return (
    <aside className="media-bin">
      <div className="media-bin-tabs">
        <span className="active">Project</span>
        <span className="disabled" title="Cloud libraries are not connected">Cloud</span>
      </div>
      <div className="media-bin-heading">
        <span>Media</span>
        <span className="media-count">{inputPath ? '01' : '00'}</span>
      </div>
      <button type="button" className="import-button" onClick={onOpen}>
        <Icon name="upload" /> Import video
      </button>

      {inputPath ? (
        <div className="media-card">
          <div className="media-thumb">
            <video src={previewUrl} muted playsInline autoPlay loop preload="metadata" />
            <span className="media-duration">{formatDuration(mediaInfo.durationSec)}</span>
          </div>
          <span className="media-file-name" title={fileName}>{fileName}</span>
          <span className="media-file-detail">
            {mediaInfo.width && mediaInfo.height ? `${mediaInfo.width} × ${mediaInfo.height}` : 'Video clip'}
          </span>
        </div>
      ) : (
        <button type="button" className="media-empty" onClick={onOpen}>
          <span className="media-empty-icon"><Icon name="video" /></span>
          <span>Import a clip to add it to your project</span>
        </button>
      )}
      <div className="media-bin-footer">
        <span>PROJECT MEDIA</span>
        <span>LOCAL</span>
      </div>
    </aside>
  );
};

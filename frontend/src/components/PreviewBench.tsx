import React, { useEffect, useRef, useState } from 'react';
import type { RegionConfig } from '../types';

interface PreviewBenchProps {
  previewUrl: string;
  onRegionChange: (patch: Partial<RegionConfig>) => void;
  onMarkTrimIn: (sec: number) => void;
  onMarkTrimOut: (sec: number) => void;
}

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(2).padStart(5, '0');
  return `${String(mins).padStart(2, '0')}:${rem}`;
}

export const PreviewBench: React.FC<PreviewBenchProps> = ({
  previewUrl,
  onRegionChange,
  onMarkTrimIn,
  onMarkTrimOut,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [box, setBox] = useState<BoxRect | null>(null);
  const dragOrigin = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setBox(null);
    setCurTime(0);
    setDuration(0);
  }, [previewUrl]);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!dragOrigin.current || !videoRef.current) return;
      const vid = videoRef.current;
      const rect = vid.getBoundingClientRect();
      const curX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const curY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

      const left = Math.min(dragOrigin.current.x, curX);
      const top = Math.min(dragOrigin.current.y, curY);
      const width = Math.abs(curX - dragOrigin.current.x);
      const height = Math.abs(curY - dragOrigin.current.y);

      setBox({ left, top, width, height });

      if (vid.videoWidth && vid.videoHeight && rect.width && rect.height) {
        const sx = vid.videoWidth / rect.width;
        const sy = vid.videoHeight / rect.height;
        onRegionChange({
          x: Math.round(left * sx),
          y: Math.round(top * sy),
          w: Math.round(width * sx),
          h: Math.round(height * sy),
        });
      }
    };

    const handleUp = () => {
      dragOrigin.current = null;
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [onRegionChange]);

  const handleMouseDown = (e: React.MouseEvent<HTMLVideoElement>) => {
    const vid = videoRef.current;
    if (!vid) return;
    const rect = vid.getBoundingClientRect();
    if (e.clientY - rect.top > rect.height - 42) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    dragOrigin.current = { x, y };
    setBox({ left: x, top: y, width: 0, height: 0 });
  };

  return (
    <section className="border border-[#111111]/20 bg-[#f0f0f0]/60 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#111111]/60">
        <span>01 / Optical Gate &amp; Reticle</span>
        <span className="font-timecode text-xs text-[#111111]">
          {formatTimecode(curTime)} / {formatTimecode(duration)}
        </span>
      </div>

      <div className="relative min-h-[340px] bg-[#080808] border border-[#111111] flex items-center justify-center overflow-hidden">
        {!previewUrl ? (
          <div className="p-8 text-center max-w-sm">
            <p className="font-editorial italic text-2xl text-[#ffffff]/90">
              Place a reel on the gate
            </p>
            <p className="mt-2 text-xs text-[#ffffff]/55 leading-relaxed">
              Load an MP4, MOV, or MKV clip. Drag directly across the frame to mark a watermark or crop window.
            </p>
          </div>
        ) : (
          <div className="relative inline-block select-none">
            <video
              ref={videoRef}
              src={previewUrl}
              controls
              onMouseDown={handleMouseDown}
              onTimeUpdate={() => setCurTime(videoRef.current?.currentTime ?? 0)}
              onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
              className="block max-w-full max-h-[420px]"
            />

            {box && (
              <div
                style={{
                  left: `${box.left}px`,
                  top: `${box.top}px`,
                  width: `${box.width}px`,
                  height: `${box.height}px`,
                }}
                className="absolute pointer-events-none bg-[#222222]/15 border border-[#222222]/60"
              >
                <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#ffffff]" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[#ffffff]" />
                <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[#ffffff]" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#ffffff]" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#111111]/70">
        <span>
          Tip: Drag across the picture to lock <code className="font-timecode">X, Y, W, H</code> in source pixels.
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onMarkTrimIn(Number(curTime.toFixed(2)))}
            className="px-2.5 py-1 border border-[#111111]/25 hover:border-[#111111] bg-[#ffffff] text-[11px] uppercase tracking-wider cursor-pointer"
          >
            Mark Trim In
          </button>
          <button
            type="button"
            onClick={() => onMarkTrimOut(Number(curTime.toFixed(2)))}
            className="px-2.5 py-1 border border-[#111111]/25 hover:border-[#111111] bg-[#ffffff] text-[11px] uppercase tracking-wider cursor-pointer"
          >
            Mark Trim Out
          </button>
        </div>
      </div>
    </section>
  );
};
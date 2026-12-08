import React from 'react';
import type { MediaInfo, RegionConfig } from '../types';

interface RegionCardProps {
  value: RegionConfig;
  mediaInfo: MediaInfo;
  onChange: (patch: Partial<RegionConfig>) => void;
}

export const RegionCard: React.FC<RegionCardProps> = ({ value, mediaInfo, onChange }) => {
  const applyPreset = (ratio: string) => {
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
    onChange({
      cropEnabled: true,
      x: Math.floor((vw - w) / 2),
      y: Math.floor((vh - h) / 2),
      w,
      h,
    });
  };

  return (
    <div className="border border-[#111111]/20 bg-[#f0f0f0]/55 p-4 flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between border-b border-[#111111]/15 pb-2">
        <h2 className="font-editorial text-2xl text-[#111111]">03 / Mask &amp; Frame</h2>
        <span className="text-[11px] uppercase tracking-wider text-[#111111]/50">Pixels</span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70 flex-1">
          Watermark Treatment
          <select
            value={value.watermarkMode}
            onChange={(e) => onChange({ watermarkMode: e.target.value })}
            className="bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
          >
            <option value="none">Off</option>
            <option value="delogo">Delogo Blend</option>
            <option value="blur">Soft Optical Blur</option>
          </select>
        </label>

        <label className="flex items-center gap-2 pb-1.5 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={value.cropEnabled}
            onChange={(e) => onChange({ cropEnabled: e.target.checked })}
            className="accent-[#222222]"
          />
          Crop to Box
        </label>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {(['x', 'y', 'w', 'h'] as const).map((axis) => (
          <label
            key={axis}
            className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-[#111111]/65"
          >
            {axis}
            <input
              type="number"
              value={value[axis]}
              onChange={(e) => onChange({ [axis]: Number(e.target.value) || 0 })}
              className="font-timecode bg-[#ffffff] border border-[#111111]/25 px-2 py-1 text-xs"
            />
          </label>
        ))}
      </div>

      <div className="flex items-center gap-1.5 pt-1">
        <span className="text-[10px] uppercase tracking-wider text-[#111111]/55 mr-1">
          Crop Preset:
        </span>
        {(['9:16', '1:1', '16:9'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => applyPreset(r)}
            className="px-2 py-0.5 border border-[#111111]/25 bg-[#ffffff] hover:border-[#222222] font-timecode text-[11px] cursor-pointer"
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
};
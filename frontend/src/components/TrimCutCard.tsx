import React from 'react';
import type { TrimCutConfig } from '../types';

interface TrimCutCardProps {
  value: TrimCutConfig;
  onChange: (patch: Partial<TrimCutConfig>) => void;
}

export const TrimCutCard: React.FC<TrimCutCardProps> = ({ value, onChange }) => {
  const num = (key: keyof TrimCutConfig) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ [key]: Number(e.target.value) || 0 });

  return (
    <div className="border border-[#111111]/20 bg-[#f0f0f0]/55 p-4 flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between border-b border-[#111111]/15 pb-2">
        <h2 className="font-editorial text-2xl text-[#111111]">02 / Trim &amp; Splice</h2>
        <span className="text-[11px] uppercase tracking-wider text-[#111111]/50">Seconds</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
          Trim In
          <input
            type="number"
            step="0.1"
            min="0"
            value={value.startSec}
            onChange={num('startSec')}
            className="font-timecode bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
          Trim Out (0 = End)
          <input
            type="number"
            step="0.1"
            min="0"
            value={value.endSec}
            onChange={num('endSec')}
            className="font-timecode bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
          />
        </label>
      </div>

      <div className="pt-2 border-t border-dashed border-[#111111]/20 flex flex-col gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[#222222] font-medium">
          Excise Middle Segment
        </span>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
            Cut From
            <input
              type="number"
              step="0.1"
              min="0"
              value={value.cutStartSec}
              onChange={num('cutStartSec')}
              className="font-timecode bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
            Cut To
            <input
              type="number"
              step="0.1"
              min="0"
              value={value.cutEndSec}
              onChange={num('cutEndSec')}
              className="font-timecode bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
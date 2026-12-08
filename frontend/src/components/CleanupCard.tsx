import React from 'react';
import type { DenoiseConfig, MetadataConfig, ToneAudioConfig } from '../types';

interface CleanupCardProps {
  denoise: DenoiseConfig;
  toneAudio: ToneAudioConfig;
  metadata: MetadataConfig;
  onDenoiseChange: (patch: Partial<DenoiseConfig>) => void;
  onToneAudioChange: (patch: Partial<ToneAudioConfig>) => void;
  onMetadataChange: (patch: Partial<MetadataConfig>) => void;
}

export const CleanupCard: React.FC<CleanupCardProps> = ({
  denoise,
  toneAudio,
  metadata,
  onDenoiseChange,
  onToneAudioChange,
  onMetadataChange,
}) => {
  return (
    <div className="border border-[#111111]/20 bg-[#f0f0f0]/55 p-4 flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between border-b border-[#111111]/15 pb-2">
        <h2 className="font-editorial text-2xl text-[#111111]">04 / Polish &amp; Logs</h2>
        <span className="text-[11px] uppercase tracking-wider text-[#111111]/50">Signal</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
          Grain Denoise
          <select
            value={denoise.videoLevel}
            onChange={(e) => onDenoiseChange({ videoLevel: e.target.value })}
            className="bg-[#ffffff] border border-[#111111]/25 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#222222]"
          >
            <option value="none">Off</option>
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="strong">Strong</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] uppercase tracking-wider text-[#111111]/70">
          Gain (<span className="font-timecode">{Number(toneAudio.volume).toFixed(1)}×</span>)
          <input
            type="range"
            min="0"
            max="2.5"
            step="0.1"
            value={toneAudio.volume}
            onChange={(e) => onToneAudioChange({ volume: Number(e.target.value) })}
            className="bench-slider mt-3"
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 pt-1 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={denoise.audioClean}
            onChange={(e) => onDenoiseChange({ audioClean: e.target.checked })}
            className="accent-[#222222]"
          />
          Voice hiss reduction (<code className="font-timecode text-[11px]">afftdn</code>)
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={toneAudio.mute}
            onChange={(e) => onToneAudioChange({ mute: e.target.checked })}
            className="accent-[#222222]"
          />
          Mute audio track
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={metadata.stripAll}
            onChange={(e) => onMetadataChange({ stripAll: e.target.checked })}
            className="accent-[#222222]"
          />
          Strip container metadata &amp; device logs
        </label>
      </div>
    </div>
  );
};
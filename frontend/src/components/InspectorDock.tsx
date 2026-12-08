import React, { useState } from 'react';
import type {
  AgentSkill,
  DenoiseConfig,
  MediaInfo,
  MetadataConfig,
  PlanResult,
  RegionConfig,
  ToneAudioConfig,
  ToolSection,
  TrimCutConfig,
} from '../types';
import { Icon, type IconName } from './Icon';

interface InspectorDockProps {
  activeTool: ToolSection;
  onSelectTool: (t: ToolSection) => void;
  inputPath: string;
  busy: boolean;
  onRender: () => void;
  mediaInfo: MediaInfo;
  trimCut: TrimCutConfig;
  region: RegionConfig;
  denoise: DenoiseConfig;
  toneAudio: ToneAudioConfig;
  metadata: MetadataConfig;
  skills: AgentSkill[];
  pendingPlan: PlanResult | null;
  planning: boolean;
  onTrimChange: (p: Partial<TrimCutConfig>) => void;
  onRegionChange: (p: Partial<RegionConfig>) => void;
  onDenoiseChange: (p: Partial<DenoiseConfig>) => void;
  onToneAudioChange: (p: Partial<ToneAudioConfig>) => void;
  onMetadataChange: (p: Partial<MetadataConfig>) => void;
  onPlanPrompt: (prompt: string) => void;
  onApplyPlan: () => void;
  onDiscardPlan: () => void;
}

export const InspectorDock: React.FC<InspectorDockProps> = ({
  activeTool,
  onSelectTool,
  inputPath,
  busy,
  onRender,
  mediaInfo,
  trimCut,
  region,
  denoise,
  toneAudio,
  metadata,
  skills,
  pendingPlan,
  planning,
  onTrimChange,
  onRegionChange,
  onDenoiseChange,
  onToneAudioChange,
  onMetadataChange,
  onPlanPrompt,
  onApplyPlan,
  onDiscardPlan,
}) => {
  const [prompt, setPrompt] = useState('');

  const tabs: { id: ToolSection; label: string; icon: IconName }[] = [
    { id: 'trim', label: 'Cut', icon: 'scissors' },
    { id: 'region', label: 'Frame', icon: 'crop' },
    { id: 'cleanup', label: 'Clean', icon: 'sliders' },
    { id: 'metadata', label: 'Meta', icon: 'file' },
    { id: 'agent', label: 'Agent', icon: 'sparkles' },
  ];

  return (
    <aside className="inspector-panel w-full md:w-88 border-t md:border-t-0 md:border-l bench-border bench-panel flex flex-col shrink-0">
      {/* Section Tabs */}
      <div className="grid grid-cols-5 border-b bench-border text-[11px] font-medium">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTool(tab.id)}
            className={`inspector-tab-button py-2.5 text-center transition cursor-pointer ${
              activeTool === tab.id
                ? 'bench-elevated font-semibold border-b-2 border-[var(--accent-primary)]'
                : 'bench-muted hover:opacity-100'
            }`}
          >
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Inspector Body */}
      <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
        {activeTool === 'trim' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider bench-muted mb-2.5">
                Trim Range (Seconds)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 bench-muted">
                  Start (s)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={trimCut.startSec}
                    onChange={(e) => onTrimChange({ startSec: Number(e.target.value) || 0 })}
                    className="font-mono-num rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
                  />
                </label>
                <label className="flex flex-col gap-1 bench-muted">
                  End (0 = end)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={trimCut.endSec}
                    onChange={(e) => onTrimChange({ endSec: Number(e.target.value) || 0 })}
                    className="font-mono-num rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
                  />
                </label>
              </div>
            </div>

            <div className="pt-3 border-t bench-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider bench-muted mb-2.5">
                Middle Segment Cut
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 bench-muted">
                  Cut Start (s)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={trimCut.cutStartSec}
                    onChange={(e) => onTrimChange({ cutStartSec: Number(e.target.value) || 0 })}
                    className="font-mono-num rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
                  />
                </label>
                <label className="flex flex-col gap-1 bench-muted">
                  Cut End (s)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={trimCut.cutEndSec}
                    onChange={(e) => onTrimChange({ cutEndSec: Number(e.target.value) || 0 })}
                    className="font-mono-num rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTool === 'region' && (
          <div className="space-y-3.5">
            <label className="flex flex-col gap-1 bench-muted">
              Watermark Removal
              <select
                value={region.watermarkMode}
                onChange={(e) => onRegionChange({ watermarkMode: e.target.value })}
                className="rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
              >
                <option value="none">None</option>
                <option value="delogo">Delogo</option>
                <option value="blur">Blur</option>
              </select>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={region.cropEnabled}
                onChange={(e) => onRegionChange({ cropEnabled: e.target.checked })}
              />
              <span>Enable frame crop</span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                <label key={k} className="flex flex-col gap-1 bench-muted uppercase">
                  {k} (px)
                  <input
                    type="number"
                    value={region[k]}
                    onChange={(e) => onRegionChange({ [k]: Number(e.target.value) || 0 })}
                    className="font-mono-num rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
                  />
                </label>
              ))}
            </div>

            {mediaInfo.width > 0 && (
              <p className="text-[11px] font-mono-num bench-muted">
                Source bounds: {mediaInfo.width}×{mediaInfo.height}px
              </p>
            )}
          </div>
        )}

        {activeTool === 'cleanup' && (
          <div className="space-y-3.5">
            <label className="flex flex-col gap-1 bench-muted">
              Video Noise Reduction (hqdn3d)
              <select
                value={denoise.videoLevel}
                onChange={(e) => onDenoiseChange({ videoLevel: e.target.value })}
                className="rounded border bench-border-strong bench-input bench-text px-2.5 py-1.5"
              >
                <option value="none">None</option>
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="strong">Strong</option>
              </select>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={denoise.audioClean}
                onChange={(e) => onDenoiseChange({ audioClean: e.target.checked })}
              />
              <span>Audio noise reduction (afftdn)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={toneAudio.mute}
                onChange={(e) => onToneAudioChange({ mute: e.target.checked })}
              />
              <span>Mute audio</span>
            </label>

            <label className="flex flex-col gap-1 bench-muted">
              <span>
                Volume: <strong className="font-mono-num bench-text">{Number(toneAudio.volume).toFixed(1)}×</strong>
              </span>
              <input
                type="range"
                min="0"
                max="2.5"
                step="0.1"
                value={toneAudio.volume}
                onChange={(e) => onToneAudioChange({ volume: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </label>
          </div>
        )}

        {activeTool === 'metadata' && (
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={metadata.stripAll}
                onChange={(e) => onMetadataChange({ stripAll: e.target.checked })}
              />
              <span>Strip metadata &amp; extra/log streams</span>
            </label>
            <p className="text-[11px] bench-muted leading-relaxed">
              Removes container tags and maps primary video/audio tracks cleanly on export.
            </p>
          </div>
        )}

        {activeTool === 'agent' && (
          <div className="agent-panel space-y-3.5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider bench-muted mb-1.5">
                Describe an edit
              </h3>
              <p className="bench-muted leading-relaxed">
                Ask for a trim, crop, tone or audio change, denoise, watermark treatment, or metadata cleanup.
              </p>
            </div>

            <label className="flex flex-col gap-1.5 bench-muted">
              Editing goal
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={'Example: trim to 20 seconds, crop to 9:16, and reduce audio hiss'}
                className="agent-prompt rounded border bench-border-strong bench-input bench-text p-2.5"
              />
            </label>

            <button
              type="button"
              disabled={!prompt.trim() || planning}
              onClick={() => onPlanPrompt(prompt)}
              className="w-full min-h-10 rounded bench-accent font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {planning ? 'Building plan…' : 'Preview edit plan'}
            </button>

            {pendingPlan && (
              <section className="agent-plan rounded border bench-border-strong bench-elevated p-3" aria-live="polite">
                <h3 className="font-semibold bench-text">Plan preview</h3>
                <p className="mt-1.5 leading-relaxed bench-muted">{pendingPlan.summary}</p>
                {pendingPlan.warnings?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 bench-muted">
                    {pendingPlan.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
                  </ul>
                )}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={onApplyPlan} className="min-h-9 rounded bench-accent font-semibold cursor-pointer">
                    Apply plan
                  </button>
                  <button type="button" onClick={onDiscardPlan} className="min-h-9 rounded border bench-border-strong bench-panel cursor-pointer">
                    Discard
                  </button>
                </div>
              </section>
            )}

            <details className="agent-capabilities">
              <summary className="cursor-pointer bench-muted">Supported edits ({skills.length})</summary>
              <ul className="mt-2 space-y-1.5 bench-muted">
                {skills.map((skill) => (
                  <li key={skill.name} title={skill.description}>
                    <span className="bench-text">{skill.name.replace(/_/g, ' ')}</span>: {skill.description}
                  </li>
                ))}
              </ul>
              <p className="mt-2 leading-relaxed bench-muted">
                Examples: “trim to 20 seconds”, “cut from 5 to 8 seconds”, “crop square”, “set brightness to 10%”,
                “set volume to 50%”, “reduce audio hiss”, or “blur the watermark”.
              </p>
              <p className="mt-2 leading-relaxed bench-muted">
                Crops are centered. Watermark removal uses the current Frame region. Times are seconds; tone/audio
                changes use explicit values. Planner is deterministic, so unsupported or ambiguous requests are
                reported instead of guessed.
              </p>
            </details>
          </div>
        )}
      </div>

      <div className="inspector-render-footer">
        <button
          type="button"
          disabled={!inputPath || busy}
          onClick={onRender}
          className="inspector-render-button bench-accent"
        >
          {busy ? 'Rendering selected edits…' : 'Render selected edits'}
        </button>
        <p>Creates the edited video. Download or Save As when rendering is complete.</p>
      </div>
    </aside>
  );
};
import React, { useState } from 'react';
import type { AgentSkill } from '../types';

interface AgentDrawerProps {
  skills: AgentSkill[];
  onApplySteps: (rawJson: string) => void;
}

const DEFAULT_STEPS = JSON.stringify(
  [
    { skill: 'denoise', args: { audioClean: true } },
    { skill: 'strip_metadata', args: { stripAll: true } },
  ],
  null,
  2
);

export const AgentDrawer: React.FC<AgentDrawerProps> = ({ skills, onApplySteps }) => {
  const [stepsText, setStepsText] = useState(DEFAULT_STEPS);

  return (
    <details className="border border-[#111111]/20 bg-[#f0f0f0]/40">
      <summary className="px-4 py-2.5 flex items-center justify-between cursor-pointer select-none text-xs uppercase tracking-[0.14em] text-[#111111]/75 hover:text-[#111111]">
        <span>05 / Agent Skill Bench (Future AI Hook)</span>
        <span className="font-timecode text-[11px] text-[#111111]/50">
          {skills.length} skills registered
        </span>
      </summary>

      <div className="p-4 border-t border-[#111111]/15 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs text-[#111111]/70">
            Registered Go skills exposed to future AI planners:
          </p>
          <ul className="text-xs font-timecode space-y-1 text-[#111111]/85">
            {skills.map((sk) => (
              <li key={sk.name}>
                <span className="text-[#222222]">•</span> {sk.name} —{' '}
                <span className="font-sans text-[#111111]/60">{sk.description}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[11px] uppercase tracking-wider text-[#111111]/65">
            Test Skill Steps JSON
          </label>
          <textarea
            rows={4}
            value={stepsText}
            onChange={(e) => setStepsText(e.target.value)}
            className="font-timecode text-xs bg-[#ffffff] border border-[#111111]/25 p-2.5 focus:outline-none focus:border-[#222222]"
          />
          <button
            type="button"
            onClick={() => onApplySteps(stepsText)}
            className="self-start px-3.5 py-1.5 border border-[#111111] bg-[#ffffff] hover:bg-[#111111] hover:text-[#ffffff] text-xs uppercase tracking-wider transition cursor-pointer"
          >
            Apply Steps to Bench
          </button>
        </div>
      </div>
    </details>
  );
};
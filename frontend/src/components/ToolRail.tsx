import React from 'react';
import type { ToolSection } from '../types';
import { Icon, type IconName } from './Icon';

interface ToolRailProps {
  active: ToolSection;
  onSelect: (tool: ToolSection) => void;
  onOpenFile: () => void;
  mediaPanelCollapsed: boolean;
  onToggleMediaPanel: () => void;
}

const ITEMS: { id: ToolSection; label: string; icon: IconName }[] = [
  { id: 'trim', label: 'Cut', icon: 'scissors' },
  { id: 'region', label: 'Frame', icon: 'crop' },
  { id: 'cleanup', label: 'Clean', icon: 'sliders' },
  { id: 'metadata', label: 'Meta', icon: 'file' },
  { id: 'agent', label: 'Skills', icon: 'sparkles' },
];

export const ToolRail: React.FC<ToolRailProps> = ({
  active,
  onSelect,
  onOpenFile,
  mediaPanelCollapsed,
  onToggleMediaPanel,
}) => {
  return (
    <aside className="tool-rail w-14 border-r bench-border bench-panel flex flex-col items-center py-2.5 gap-1.5 shrink-0 select-none">
      <button
        type="button"
        onClick={onOpenFile}
        title="Load video file"
        className="w-10 h-10 rounded flex flex-col items-center justify-center gap-0.5 border bench-border bench-elevated hover:opacity-90 text-[10px] mb-1 cursor-pointer"
      >
        <span className="tool-rail-icon"><Icon name="video" /></span>
        <span>Media</span>
      </button>

      <button
        type="button"
        onClick={onToggleMediaPanel}
        aria-label={mediaPanelCollapsed ? 'Expand media library' : 'Collapse media library'}
        aria-expanded={!mediaPanelCollapsed}
        title={mediaPanelCollapsed ? 'Expand media library' : 'Collapse media library'}
        className="sidebar-toggle"
      >
        <span className="tool-rail-icon">
          <Icon name={mediaPanelCollapsed ? 'chevron-right' : 'chevron-left'} />
        </span>
        <span className="sr-only">Media library</span>
      </button>

      {ITEMS.map((item) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`w-11 py-1.5 rounded flex flex-col items-center justify-center gap-0.5 text-[10px] transition cursor-pointer ${
              isActive
                ? 'bench-accent font-semibold'
                : 'bench-muted hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <span className="tool-rail-icon">
              <Icon name={item.icon} />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </aside>
  );
};
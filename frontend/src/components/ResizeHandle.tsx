import React, { useRef } from 'react';

interface ResizeHandleProps {
  label: string;
  orientation: 'vertical' | 'horizontal';
  value: number;
  min: number;
  max: number;
  reverse?: boolean;
  className?: string;
  onChange: (value: number) => void;
  onReset: () => void;
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  label,
  orientation,
  value,
  min,
  max,
  reverse = false,
  className = '',
  onChange,
  onReset,
}) => {
  const dragStart = useRef<{ coordinate: number; value: number } | null>(null);
  const isVertical = orientation === 'vertical';

  const coordinateFor = (event: React.PointerEvent<HTMLDivElement>) =>
    isVertical ? event.clientX : event.clientY;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { coordinate: coordinateFor(event), value };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const direction = reverse ? -1 : 1;
    const delta = (coordinateFor(event) - dragStart.current.coordinate) * direction;
    onChange(Math.max(min, Math.min(max, dragStart.current.value + delta)));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const decrementKey = isVertical ? 'ArrowLeft' : 'ArrowDown';
    const incrementKey = isVertical ? 'ArrowRight' : 'ArrowUp';
    const direction = isVertical && reverse ? -1 : 1;
    if (event.key === 'Home') {
      event.preventDefault();
      onReset();
    } else if (event.key === decrementKey || event.key === incrementKey) {
      event.preventDefault();
      const delta = event.key === incrementKey ? 16 : -16;
      onChange(Math.max(min, Math.min(max, value + delta * direction)));
    }
  };

  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${Math.round(value)} pixels`}
      tabIndex={0}
      className={`panel-resize-handle ${isVertical ? 'vertical' : 'horizontal'} ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => { dragStart.current = null; }}
      onPointerCancel={() => { dragStart.current = null; }}
      onLostPointerCapture={() => { dragStart.current = null; }}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
      title={`${label}. Drag to resize, double-click to reset.`}
    />
  );
};

import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import React, { useRef } from 'react';
import styled from 'styled-components';

type Props = {
  className?: string;
  zone: V4DocumentZone;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onChange: (rect: { x: number; y: number; width: number; height: number }) => void;
};

const MIN_SIZE = 0.01;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const ZoneBox: React.FC<Props> = ({ className, zone, label, selected, onSelect, onChange }) => {
  const boxRef = useRef<HTMLDivElement>(null);

  const startInteraction = (event: React.MouseEvent, mode: 'move' | 'resize') => {
    event.preventDefault();
    event.stopPropagation();
    onSelect();

    const pageElement = boxRef.current && boxRef.current.parentElement;
    if (!pageElement) {
      return;
    }

    const pageRect = pageElement.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const start = { x: zone.x, y: zone.y, width: zone.width, height: zone.height };

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = (moveEvent.clientX - startX) / pageRect.width;
      const deltaY = (moveEvent.clientY - startY) / pageRect.height;

      if (mode === 'move') {
        onChange({
          x: clamp(start.x + deltaX, 0, 1 - start.width),
          y: clamp(start.y + deltaY, 0, 1 - start.height),
          width: start.width,
          height: start.height,
        });
      } else {
        onChange({
          x: start.x,
          y: start.y,
          width: clamp(start.width + deltaX, MIN_SIZE, 1 - start.x),
          height: clamp(start.height + deltaY, MIN_SIZE, 1 - start.y),
        });
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      ref={boxRef}
      className={`${className} ${selected ? 'selected' : ''}`}
      style={{
        left: `${zone.x * 100}%`,
        top: `${zone.y * 100}%`,
        width: `${zone.width * 100}%`,
        height: `${zone.height * 100}%`,
      }}
      onMouseDown={(event) => startInteraction(event, 'move')}
    >
      <span className="zone-label">{label}</span>
      {selected && <div className="resize-handle" onMouseDown={(event) => startInteraction(event, 'resize')} />}
    </div>
  );
};

export default styled(ZoneBox)`
  position: absolute;
  border: 1px solid #00a651;
  background: rgba(0, 166, 81, 0.12);
  cursor: move;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  user-select: none;
  box-sizing: border-box;

  &.selected {
    border: 2px solid #00a651;
    background: rgba(0, 166, 81, 0.22);
    z-index: 2;
  }

  .zone-label {
    font-size: 11px;
    color: #29313f;
    pointer-events: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 0 4px;
  }

  .resize-handle {
    position: absolute;
    right: -5px;
    bottom: -5px;
    width: 10px;
    height: 10px;
    background: #00a651;
    border-radius: 50%;
    cursor: nwse-resize;
  }
`;

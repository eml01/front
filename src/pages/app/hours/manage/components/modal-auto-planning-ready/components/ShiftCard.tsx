import colors from '@/styles/colors';
import { minutesToHoursAndMinutes2 } from '@/utils';
import { Tag } from 'antd';
import moment from 'moment';
import React from 'react';
import { Shift } from '../types';

interface ShiftCardProps {
  shift: Shift;
  isBeingDragged?: boolean;
  onMouseDown?: (e: React.MouseEvent) => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
}

const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  isBeingDragged = false,
  onMouseDown,
  onDragStart,
  onDragEnd,
}) => {
  // Helper to render section and skills tags
  const renderSectionAndSkills = () => {
    if (!shift) return null;
    const tags: React.ReactNode[] = [];
    if (shift.section && shift.section.name) {
      tags.push(
        <Tag key={`section-${shift.section.id}`} color="blue" style={{ marginRight: 2, fontSize: 8 }}>
          {shift.section.name}
        </Tag>,
      );
    }

    if (Array.isArray(shift.skills) && shift.skills.length > 0) {
      shift.skills.forEach((skill) => {
        tags.push(
          <Tag key={`skill-${skill.skill_id}`} color="purple" style={{ marginRight: 2, fontSize: 8 }}>
            {skill.skill_name}
          </Tag>,
        );
      });
    }
    return tags.length > 0 ? <div style={{ marginTop: 4 }}>{tags}</div> : null;
  };

  // Helper to render breaks
  const renderBreaks = () => {
    if (!shift || !Array.isArray(shift.breaks) || shift.breaks.length === 0) return null;
    // Only render the first break if present
    const br = shift.breaks[0];
    if (!br) return null;
    return (
      <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        <span
          key={`break-0`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: '#f3e7e9',
            color: '#fc5c7d',
            borderRadius: 4,
            fontSize: 10,
            padding: '1px 6px 1px 4px',
            marginRight: 2,
            fontWeight: 500,
            gap: 3,
          }}
        >
          <i className="icon-pause" style={{ fontSize: 11, marginRight: 2, color: '#6a82fb' }} />
          {br.duration}
          {br.type === 'min' ? 'min' : br.type === 'h' ? (br.duration % 1 === 0 ? 'h' : 'h') : ''}
        </span>
      </div>
    );
  };

  // Helper to calculate total shift time
  const getTotalShiftTime = () => {
    if (!shift || !shift.start_time || !shift.end_time) return '';
    const start = moment(shift.start_time, 'HH:mm');
    const end = moment(shift.end_time, 'HH:mm');
    let duration = moment.duration(end.diff(start));
    // Subtract break duration if present
    if (Array.isArray(shift.breaks) && shift.breaks.length > 0) {
      shift.breaks.forEach((br) => {
        if (br.type === 'min') {
          duration = duration.subtract(br.duration, 'minutes');
        } else if (br.type === 'h') {
          duration = duration.subtract(br.duration, 'hours');
        }
      });
    }
    return minutesToHoursAndMinutes2(duration.asMinutes());
  };

  return (
    <div
      tabIndex={0}
      style={{
        pointerEvents: isBeingDragged ? 'none' : 'auto',
        userSelect: 'none',
        outline: 'none',
        background: '#fff',
        border: shift.employee_id == '0' ? `1px solid ${colors.greenLight}` : '1px solid #ececec',
        borderRadius: 6,
        padding: '7px 10px 7px 10px',
        margin: 0,
        boxSizing: 'border-box',
        boxShadow: isBeingDragged ? '0 0 0 2px #6a82fb33' : undefined,
        opacity: isBeingDragged ? 0.3 : 1,
        transition: 'box-shadow 0.2s, opacity 0.2s',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
      // Mouse-based drag
      onMouseDown={onMouseDown}
      // Keyboard accessibility fallback: allow native drag for keyboard users
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <span style={{ fontWeight: 500, color: '#6a82fb' }}>
        {shift.start_time} - {shift.end_time}
      </span>
      <span style={{ fontSize: 11, color: '#888', marginBottom: 2 }}>{getTotalShiftTime()}</span>
      {renderBreaks()}
      {renderSectionAndSkills()}
    </div>
  );
};

export default ShiftCard;

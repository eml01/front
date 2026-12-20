import { Tag } from 'antd';
import React from 'react';
import { DraggedShiftInfo } from '../types';

interface DragPreviewProps {
  dragPreview: DraggedShiftInfo;
}

const DragPreview: React.FC<DragPreviewProps> = ({ dragPreview }) => {
  if (!dragPreview || !dragPreview.shift) return null;

  const { mouseX = 0, mouseY = 0, shift } = dragPreview;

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
      shift.skills.forEach((skill: { skill_id: number; skill_name: string }) => {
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

  return (
    <div
      style={{
        position: 'fixed',
        top: mouseY + 8,
        left: mouseX + 8,
        pointerEvents: 'none',
        zIndex: 9999,
        minWidth: 120,
        maxWidth: 220,
        background: 'linear-gradient(90deg, #6a82fb 0%, #fc5c7d 100%)',
        color: '#fff',
        borderRadius: 8,
        boxShadow: '0 4px 16px rgba(106,130,251,0.18), 0 1.5px 4px rgba(252,92,125,0.18)',
        padding: '10px 16px',
        fontSize: 14,
        opacity: 0.95,
        fontWeight: 500,
        transition: 'box-shadow 0.2s',
      }}
    >
      <div>
        <span style={{ fontWeight: 600 }}>
          {shift.start_time} - {shift.end_time}
        </span>
      </div>
      {renderBreaks()}
      {renderSectionAndSkills()}
    </div>
  );
};

export default DragPreview;

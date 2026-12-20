import { useWindowSize } from '@/hooks/use-window-size';
import { Button, Modal } from 'antd';
import React, { useState } from 'react';
import Confetti from 'react-confetti';

import { DragPreview, PlanningGrid } from './components';
import { getUniqueUsers, transformSuggestedPlanning } from './data';
import { useConfetti, useDragAndDrop } from './hooks';
import { ModalAutoPlanningReadyProps } from './types';

const ModalAutoPlanningReady: React.FC<ModalAutoPlanningReadyProps> = ({
  visible,
  onClose,
  children,
  suggestedPlanningJson,
}) => {
  // Use state for planning so we can update it on drag and drop
  const [planning, setPlanning] = useState<any[]>(() => {
    const transformed = transformSuggestedPlanning(suggestedPlanningJson);
    if (Array.isArray(transformed) && transformed.length > 0) return JSON.parse(JSON.stringify(transformed));
  });

  // Custom hooks
  const { showConfetti, triggerConfetti } = useConfetti();
  const { windowSize } = useWindowSize();

  // Prepare week days and users for the preview
  const weekDays = planning;
  const users = getUniqueUsers(planning);

  // Drag and drop functionality
  const {
    dragged,
    dragPreview,
    dragOverCell,
    handleMouseDown,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  } = useDragAndDrop({ planning, setPlanning, users });

  // Approve handler: log the modified planning, close popup, and show confetti
  const handleApprove = () => {
    // Log the current planning state
    // Deep copy to avoid mutation
    const planningToLog = JSON.parse(JSON.stringify(planning));
    // Sort shifts by start_time for each day for consistency
    planningToLog.forEach((day: any) => {
      day.shifts.sort((a: any, b: any) => (a.start_time > b.start_time ? 1 : -1));
    });
    // Log to console
    // eslint-disable-next-line no-console
    console.log('Modified planning:', planningToLog);

    // Show confetti and close modal after a short delay for magic effect
    triggerConfetti();
    onClose();
  };

  // Footer with approve/decline buttons
  const modalFooter = (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
      <Button
        type="primary"
        onClick={onClose}
        danger
        style={{
          borderRadius: 8,
          fontWeight: 600,
          border: 'none',
          boxShadow: '0 2px 8px #fc5c7d33',
          color: '#fff',
          padding: '6px 22px',
          transition: 'box-shadow 0.2s',
        }}
      >
        Decline
      </Button>
      <Button
        type="primary"
        onClick={handleApprove}
        style={{
          borderRadius: 8,
          fontWeight: 600,
          border: 'none',
          boxShadow: '0 2px 8px #6a82fb33',
          color: '#fff',
          padding: '6px 22px',
          transition: 'box-shadow 0.2s',
        }}
      >
        Approve
      </Button>
    </div>
  );

  return (
    <>
      {/* Confetti effect for AI magic */}
      {showConfetti && (
        <Confetti
          width={windowSize.innerWidth}
          height={windowSize.innerHeight}
          numberOfPieces={350}
          recycle={false}
          gravity={0.25}
          initialVelocityY={10}
          tweenDuration={800}
          colors={['#6a82fb', '#fc5c7d', '#f3e7e9', '#fff']}
          style={{ zIndex: 999999 }}
        />
      )}
      <Modal
        visible={visible}
        onCancel={onClose}
        footer={modalFooter}
        width="75vw"
        centered
        style={{
          top: 20,
          paddingBottom: 20,
        }}
        bodyStyle={{
          background: 'linear-gradient(90deg, #f8fafc 0%, #f3e7e9 100%)',
          maxHeight: 'calc(100vh - 200px)',
          overflow: 'hidden',
          paddingTop: 32,
          paddingBottom: 32,
        }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="icon-magic" style={{ fontSize: 24, color: '#6a82fb', textShadow: '0 0 8px #fc5c7d' }} />
            <span
              style={{
                fontWeight: 600,
                fontSize: 18,
                background: 'linear-gradient(90deg, #6a82fb 0%, #fc5c7d 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Your automatic planning has been generated
            </span>
          </div>
        }
      >
        <div
          style={{
            overflowX: 'auto',
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 350px)',
            margin: '0 auto',
            maxWidth: '100%',
          }}
        >
          <PlanningGrid
            weekDays={weekDays}
            users={users}
            dragged={dragged}
            dragOverCell={dragOverCell}
            onMouseDown={handleMouseDown}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          />
          {/* Floating drag preview */}
          {dragPreview && <DragPreview dragPreview={dragPreview} />}
        </div>
      </Modal>
    </>
  );
};

export default ModalAutoPlanningReady;

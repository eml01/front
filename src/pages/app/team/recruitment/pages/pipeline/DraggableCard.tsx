import { Application } from '@/pages/app/team/recruitment/types';
import React, { useRef } from 'react';
import { useDrag } from 'react-dnd';
import CandidateCard from './CandidateCard';
import { CARD_TYPE, DragItem } from './dnd';

const DraggableCard: React.FC<{
  application: Application;
  onClick: () => void;
  flash?: boolean;
  onRemove?: (application: Application) => void;
}> = ({ application, onClick, flash, onRemove }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isDragging }, drag] = useDrag({
    item: { type: CARD_TYPE, id: application.id, fromStageId: application.pipelineStageId } as DragItem,
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });
  drag(ref);
  return (
    <div ref={ref} className={`drag-wrapper${isDragging ? ' dragging' : ''}`}>
      <CandidateCard application={application} onClick={onClick} flash={flash} onRemove={onRemove} />
    </div>
  );
};

export default DraggableCard;

import React, { useRef } from 'react';
import { useDrop } from 'react-dnd';
import { CARD_TYPE, DragItem } from './dnd';

// The column is a plain white card: in the design the stage colour appears only
// as the dot beside its name, never as a wash over the whole column.
const DroppableColumn: React.FC<{
  onDropCard: (applicationId: string, toStageId: string) => void;
  stageId: string;
  children: React.ReactNode;
}> = ({ onDropCard, stageId, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isOver }, drop] = useDrop({
    accept: CARD_TYPE,
    drop: (item: DragItem) => {
      if (item.fromStageId !== stageId) onDropCard(item.id, stageId);
    },
    collect: (monitor) => ({ isOver: monitor.isOver() }),
  });
  drop(ref);
  return (
    <div ref={ref} className={`board-column${isOver ? ' is-over' : ''}`}>
      {children}
    </div>
  );
};

export default DroppableColumn;

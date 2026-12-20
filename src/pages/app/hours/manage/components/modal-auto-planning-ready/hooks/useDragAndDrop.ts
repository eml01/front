import { useEffect, useRef, useState } from 'react';
import { DraggedShiftInfo, DragOverCell, PlanningDay, Shift, User } from '../types';

interface UseDragAndDropProps {
  planning: PlanningDay[];
  setPlanning: React.Dispatch<React.SetStateAction<PlanningDay[]>>;
  users: User[];
}

export const useDragAndDrop = ({ planning, setPlanning, users }: UseDragAndDropProps) => {
  const [dragged, setDragged] = useState<DraggedShiftInfo>(null);
  const [dragPreview, setDragPreview] = useState<DraggedShiftInfo>(null);
  const dragOverCell = useRef<DragOverCell>(null);

  // Custom drag and drop handlers (mouse events)
  const handleMouseDown = (e: React.MouseEvent, fromDayIdx: number, fromUserId: string, shift: Shift) => {
    e.preventDefault();
    // Get mouse position
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    setDragged({ fromDayIdx, fromUserId, shift, mouseX, mouseY });
    setDragPreview({ fromDayIdx, fromUserId, shift, mouseX, mouseY });
  };

  // Mouse move and up listeners for drag preview
  useEffect(() => {
    if (!dragged) return;

    const handleMouseMove = (e: MouseEvent) => {
      setDragPreview((prev) =>
        prev
          ? {
              ...prev,
              mouseX: e.clientX,
              mouseY: e.clientY,
            }
          : null,
      );
    };

    const handleMouseUp = (e: MouseEvent) => {
      // Find the cell under the mouse
      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      let foundCell: HTMLElement | null = null;
      let dayIdx: number | null = null;
      let userId: string | null = null;
      for (const el of elements) {
        if (el instanceof HTMLElement && el.dataset && el.dataset.dayIdx && el.dataset.userid) {
          foundCell = el;
          dayIdx = parseInt(el.dataset.dayIdx, 10);
          userId = el.dataset.userid;
          break;
        }
      }
      if (
        foundCell &&
        dayIdx !== null &&
        userId !== null &&
        (dragged.fromDayIdx !== dayIdx || dragged.fromUserId !== userId)
      ) {
        // Drop on a valid cell
        handleDropCustom(dayIdx, userId);
      }
      setDragged(null);
      setDragPreview(null);
      dragOverCell.current = null;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // Prevent text selection while dragging
    document.body.style.userSelect = 'none';

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragged]);

  // Custom drop handler for mouse-based drag
  const handleDropCustom = (toDayIdx: number, toUserId: string) => {
    if (!dragged) return;
    const { fromDayIdx, fromUserId, shift } = dragged;

    // If dropped on the same cell, do nothing
    if (fromDayIdx === toDayIdx && fromUserId === toUserId) {
      setDragged(null);
      setDragPreview(null);
      return;
    }

    setPlanning((prevPlanning) => {
      // Deep copy
      const newPlanning = JSON.parse(JSON.stringify(prevPlanning));

      // Remove shift from original location
      const fromDay = newPlanning[fromDayIdx];
      const fromShiftIdx = fromDay.shifts.findIndex(
        (s: Shift) =>
          s.employee_id === fromUserId && s.start_time === shift.start_time && s.end_time === shift.end_time,
      );
      if (fromShiftIdx === -1) return prevPlanning; // not found, should not happen

      // Remove the shift
      const [removedShift] = fromDay.shifts.splice(fromShiftIdx, 1);

      // Update employee_id and employee_name for the new user
      const toUser = users.find((u) => u.id === toUserId);
      removedShift.employee_id = toUserId;
      removedShift.employee_name = toUser ? toUser.name : removedShift.employee_name;

      // Remove any existing shift for this user on the target day that matches the same time (replace only that shift)
      const toDay = newPlanning[toDayIdx];
      const existingIdx = toDay.shifts.findIndex(
        (s: Shift) =>
          s.employee_id === toUserId &&
          s.start_time === removedShift.start_time &&
          s.end_time === removedShift.end_time,
      );
      if (existingIdx !== -1) {
        toDay.shifts.splice(existingIdx, 1);
      }

      // Add the shift to the new location
      toDay.shifts.push(removedShift);

      return newPlanning;
    });

    setDragged(null);
    setDragPreview(null);
    dragOverCell.current = null;
  };

  // For keyboard accessibility, fallback to original drag events (optional)
  const handleDragStart = (e: React.DragEvent, fromDayIdx: number, fromUserId: string, shift: Shift) => {
    setDragged({ fromDayIdx, fromUserId, shift });
    // For Firefox compatibility
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ fromDayIdx, fromUserId }));
  };

  const handleDragEnd = () => {
    setDragged(null);
    setDragPreview(null);
    dragOverCell.current = null;
  };

  const handleDragOver = (e: React.DragEvent, dayIdx: number, userId: string) => {
    e.preventDefault();
    dragOverCell.current = { dayIdx, userId };
  };

  const handleDrop = (e: React.DragEvent, toDayIdx: number, toUserId: string) => {
    e.preventDefault();
    if (!dragged) return;
    const { fromDayIdx, fromUserId, shift } = dragged;

    // If dropped on the same cell, do nothing
    if (fromDayIdx === toDayIdx && fromUserId === toUserId) {
      setDragged(null);
      setDragPreview(null);
      return;
    }

    setPlanning((prevPlanning) => {
      // Deep copy
      const newPlanning = JSON.parse(JSON.stringify(prevPlanning));

      // Remove shift from original location
      const fromDay = newPlanning[fromDayIdx];
      const fromShiftIdx = fromDay.shifts.findIndex(
        (s: Shift) =>
          s.employee_id === fromUserId && s.start_time === shift.start_time && s.end_time === shift.end_time,
      );
      if (fromShiftIdx === -1) return prevPlanning; // not found, should not happen

      // Remove the shift
      const [removedShift] = fromDay.shifts.splice(fromShiftIdx, 1);

      // Update employee_id and employee_name for the new user
      const toUser = users.find((u) => u.id === toUserId);
      removedShift.employee_id = toUserId;
      removedShift.employee_name = toUser ? toUser.name : removedShift.employee_name;

      // Remove any existing shift for this user on the target day that matches the same time (replace only that shift)
      const toDay = newPlanning[toDayIdx];
      const existingIdx = toDay.shifts.findIndex(
        (s: Shift) =>
          s.employee_id === toUserId &&
          s.start_time === removedShift.start_time &&
          s.end_time === removedShift.end_time,
      );
      if (existingIdx !== -1) {
        toDay.shifts.splice(existingIdx, 1);
      }

      // Add the shift to the new location
      toDay.shifts.push(removedShift);

      return newPlanning;
    });

    setDragged(null);
    setDragPreview(null);
    dragOverCell.current = null;
  };

  return {
    dragged,
    dragPreview,
    dragOverCell,
    handleMouseDown,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  };
};

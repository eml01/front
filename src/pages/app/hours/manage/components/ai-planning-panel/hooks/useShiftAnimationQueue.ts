import { useCallback, useRef, useState } from 'react';
import { ANIMATION_DELAY_MS } from '../constants';
import { AiShift } from '../types';

interface ShiftAnimationQueueReturn {
  /** Add a single shift to the queue */
  enqueue: (shift: AiShift) => void;
  /** Enqueue all shifts at once (batch from final schedule) */
  enqueueAll: (shifts: AiShift[]) => void;
  /** Currently rendered AI shifts */
  renderedShifts: AiShift[];
  /** Number of shifts waiting in queue */
  queueLength: number;
  /** Whether the queue is actively processing */
  isProcessing: boolean;
  /** Clear all queued and rendered shifts */
  clear: () => void;
}

/**
 * Hook that manages a queue of AI-generated shifts and renders them
 * one-by-one with a minimum delay between each for a smooth animation.
 *
 * Each shift triggers CSS class additions on the DOM grid cells via
 * `data-employee` and `data-date` attributes for visual effects.
 */
export function useShiftAnimationQueue(
  minDelay: number = ANIMATION_DELAY_MS,
): ShiftAnimationQueueReturn {
  const queueRef = useRef<AiShift[]>([]);
  const processingRef = useRef(false);
  const lastRenderRef = useRef(0);
  const [renderedShifts, setRenderedShifts] = useState<AiShift[]>([]);
  const [queueLength, setQueueLength] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const animateShiftOnGrid = useCallback((shift: AiShift) => {
    // Try to find the grid cell via data attributes
    const cell = document.querySelector(
      `[data-employee="${shift.employee_id}"][data-date="${shift.date}"]`,
    ) as HTMLElement | null;

    if (!cell) return;

    // Highlight the employee row
    const row = cell.closest('[data-userid]') as HTMLElement | null;
    if (row) {
      row.classList.add('row-highlighting');
      setTimeout(() => row.classList.remove('row-highlighting'), 1000);
    }

    // Flash the cell
    cell.classList.add('cell-pinging');
    setTimeout(() => cell.classList.remove('cell-pinging'), 600);
  }, []);

  const processQueue = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);

    while (queueRef.current.length > 0) {
      const shift = queueRef.current.shift()!;
      setQueueLength(queueRef.current.length);

      const now = Date.now();
      const elapsed = now - lastRenderRef.current;

      if (elapsed < minDelay) {
        await sleep(minDelay - elapsed);
      }

      // Trigger grid animation
      animateShiftOnGrid(shift);

      // Add to rendered list (triggers React render of the AI shift block)
      setRenderedShifts((prev) => [...prev, shift]);
      lastRenderRef.current = Date.now();
    }

    processingRef.current = false;
    setIsProcessing(false);
  }, [minDelay, animateShiftOnGrid]);

  const enqueue = useCallback(
    (shift: AiShift) => {
      queueRef.current.push(shift);
      setQueueLength(queueRef.current.length);
      if (!processingRef.current) {
        processQueue();
      }
    },
    [processQueue],
  );

  const enqueueAll = useCallback(
    (shifts: AiShift[]) => {
      queueRef.current.push(...shifts);
      setQueueLength(queueRef.current.length);
      if (!processingRef.current) {
        processQueue();
      }
    },
    [processQueue],
  );

  const clear = useCallback(() => {
    queueRef.current = [];
    processingRef.current = false;
    lastRenderRef.current = 0;
    setRenderedShifts([]);
    setQueueLength(0);
    setIsProcessing(false);
  }, []);

  return {
    enqueue,
    enqueueAll,
    renderedShifts,
    queueLength,
    isProcessing,
    clear,
  };
}

import { useEffect, useRef, useState } from 'react';
import { getCategoryReportRecalculation, recalculateCategoryReport } from '../api';
import { CategoryReportParams, ICategoryReportRecalculation } from '../types';

/**
 * The rebuild is queued, not synchronous: the V3 scheduler drains the queue
 * every minute, in batches. Polling is therefore the only way to know where a
 * batch stands, and the operator must stay free to leave the page meanwhile.
 */
const POLL_INTERVAL_MS = 5000;

interface Options {
  onDone: (recalculation: ICategoryReportRecalculation) => void;
  onError: (error: unknown) => void;
}

export const useCategoryReportRecalculation = ({ onDone, onError }: Options) => {
  const [recalculation, setRecalculation] = useState<ICategoryReportRecalculation | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted = useRef<boolean>(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const poll = (batchId: string) => {
    timer.current = setTimeout(async () => {
      try {
        const next = await getCategoryReportRecalculation(batchId);

        if (!isMounted.current) {
          return;
        }

        setRecalculation(next);

        if (next.status === 'QUEUED' || next.status === 'RUNNING') {
          poll(batchId);
          return;
        }

        onDone(next);
      } catch (error) {
        if (isMounted.current) {
          onError(error);
        }
      }
    }, POLL_INTERVAL_MS);
  };

  const start = async (params: CategoryReportParams) => {
    // The button no longer relies on the disabled attribute, so the guard
    // against a second batch belongs here.
    if (isStarting || recalculation?.status === 'QUEUED' || recalculation?.status === 'RUNNING') {
      return;
    }

    setIsStarting(true);

    try {
      const started = await recalculateCategoryReport(params);

      if (!isMounted.current) {
        return;
      }

      setRecalculation(started);

      if (started.status === 'DONE') {
        onDone(started);
        return;
      }

      poll(started.batchId);
    } catch (error) {
      if (isMounted.current) {
        onError(error);
      }
    } finally {
      if (isMounted.current) {
        setIsStarting(false);
      }
    }
  };

  const dismiss = () => setRecalculation(null);

  const isRunning =
    isStarting || recalculation?.status === 'QUEUED' || recalculation?.status === 'RUNNING';

  return { recalculation, isRunning, isStarting, start, dismiss };
};

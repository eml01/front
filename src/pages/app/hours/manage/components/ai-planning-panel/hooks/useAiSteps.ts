import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_STEPS, SSE_STEP_KEYWORDS, StepId, STEP_IDS } from '../constants';
import { AiPanelStats, AiShift, AiStep } from '../types';

interface ScheduleStreamEvent {
  message?: string;
  data?: Record<string, unknown>;
  timestamp?: string;
  final?: boolean;
  result?: Record<string, unknown>;
  type?: string;
  [key: string]: unknown;
}

interface UseAiStepsReturn {
  steps: AiStep[];
  globalProgress: number;
  stats: AiPanelStats;
  /** Process a raw SSE event and update steps accordingly */
  processEvent: (event: ScheduleStreamEvent) => AiShift[] | null;
  /** Reset all steps to initial state */
  reset: () => void;
  /** Force complete all steps (when generation finishes) */
  completeAll: () => void;
  /** Update stats directly (e.g. during staggered shift dispatch) */
  updateStats: (partial: Partial<AiPanelStats>) => void;
}

const DEFAULT_STATS: AiPanelStats = {
  shiftsGenerated: 0,
  shiftsTotal: 0,
  employeesPlanned: 0,
  employeesTotal: 0,
  estimatedCost: 0,
  budgetCeiling: 0,
  coverage: 0,
  alertsCount: 0,
};

/** Delay (ms) between each visual step transition so the user can follow progress. */
const STEP_STAGGER_MS = 600;

/**
 * Hook that maps raw SSE stream events to the 8 structured steps
 * displayed in the side panel, and extracts shift data when available.
 *
 * Uses a sequential queue: the backend can jump ahead as fast as it wants
 * but the UI advances one step at a time with STEP_STAGGER_MS delay.
 * Steps ONLY move forward, never backward.
 */
export function useAiSteps(): UseAiStepsReturn {
  const [steps, setSteps] = useState<AiStep[]>(() =>
    DEFAULT_STEPS.map((s) => ({ ...s })),
  );
  const [stats, setStats] = useState<AiPanelStats>({ ...DEFAULT_STATS });

  /** The furthest step the backend has signaled (updated immediately). */
  const logicalStepRef = useRef<number>(-1);
  /** The step currently displayed as "active" to the user. */
  const visualStepRef = useRef<number>(-1);
  /** Timestamp when the current active step started (for duration calculation). */
  const stepStartTimeRef = useRef<number>(0);
  /** Single timer for sequential visual advancement. */
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Day-based progress from SSE events (block_end_day / total_days). */
  const [dayProgress, setDayProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0,
  });

  const globalProgress = (() => {
    const doneCount = steps.filter((s) => s.status === 'done').length;
    const activeIdx = steps.findIndex((s) => s.status === 'active');
    const lastStepIdx = steps.length - 1;

    // When the last step (shifts) is active AND we have creation progress,
    // smoothly interpolate from the "active baseline" (94%) to 100%.
    if (activeIdx === lastStepIdx && dayProgress.total > 0) {
      const activeBaseline = ((doneCount + 0.5) / steps.length) * 100;
      const remaining = 100 - activeBaseline;
      const ratio = Math.min(dayProgress.current / dayProgress.total, 1);
      return Math.round(activeBaseline + remaining * ratio);
    }

    const activeProgress = activeIdx >= 0 ? 0.5 : 0;
    return Math.round(((doneCount + activeProgress) / steps.length) * 100);
  })();

  /**
   * Detect which step a message belongs to based on keyword matching.
   */
  const detectStep = useCallback((msg: string): StepId | null => {
    const lower = msg.toLowerCase();
    for (const stepId of STEP_IDS) {
      const keywords = SSE_STEP_KEYWORDS[stepId];
      if (keywords.some((kw) => lower.includes(kw))) {
        return stepId;
      }
    }
    return null;
  }, []);

  /**
   * Set step `idx` to active and all previous to done.
   * ONLY moves forward — if idx <= visualStepRef, this is a no-op.
   */
  const showStep = useCallback((idx: number) => {
    if (idx <= visualStepRef.current) return;
    const now = Date.now();

    setSteps((prev) =>
      prev.map((step, i) => {
        if (i < idx) {
          const duration =
            step.status === 'active' && stepStartTimeRef.current > 0
              ? (now - stepStartTimeRef.current) / 1000
              : step.duration;
          return { ...step, status: 'done' as const, duration: duration ?? 0 };
        }
        if (i === idx) {
          stepStartTimeRef.current = now;
          return { ...step, status: 'active' as const };
        }
        return step;
      }),
    );

    visualStepRef.current = idx;
  }, []);

  /**
   * Advance the visual display one step closer to the logical target.
   * Re-schedules itself until the visual state has caught up.
   * Uses a ref so the function can call itself without circular useCallback deps.
   */
  const scheduleNextRef = useRef<() => void>();
  scheduleNextRef.current = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Already caught up — nothing to do
    if (visualStepRef.current >= logicalStepRef.current) return;

    const nextStep = visualStepRef.current + 1;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      showStep(nextStep);
      // Continue advancing toward logical target
      scheduleNextRef.current?.();
    }, STEP_STAGGER_MS);
  };

  /**
   * Called when the backend signals a step has been reached.
   * Updates the logical target and kicks off sequential visual advancement.
   */
  const advanceToStep = useCallback(
    (stepId: StepId) => {
      const targetIdx = STEP_IDS.indexOf(stepId);
      if (targetIdx < 0) return;

      // Ignore if we already reached or passed this step logically
      if (targetIdx <= logicalStepRef.current) return;

      logicalStepRef.current = targetIdx;

      // If nothing is visible yet, show the first step immediately
      if (visualStepRef.current < 0) {
        showStep(0);
      }

      // Schedule sequential advancement toward the target
      scheduleNextRef.current?.();
    },
    [showStep],
  );

  /**
   * Extract shift data from various SSE payload shapes.
   */
  const extractShifts = useCallback(
    (event: ScheduleStreamEvent): AiShift[] | null => {
      const payload =
        event.data ?? event.result ?? event;

      const container = payload as Record<string, unknown>;
      const scheduleData =
        container?.generated_schedule ?? container?.data ?? container;

      if (!scheduleData || typeof scheduleData !== 'object') return null;

      const schedule = scheduleData as Record<string, unknown>;
      const rawShifts = schedule?.shifts as Record<string, unknown>[] | undefined;
      if (!rawShifts?.length) return null;

      const allShifts: AiShift[] = [];
      const employeeSet = new Set<string>();

      rawShifts.forEach((item: Record<string, unknown>) => {
        if (item.date && Array.isArray(item.shifts)) {
          const date = item.date as string;
          (item.shifts as Record<string, unknown>[]).forEach((s) => {
            const employeeId = String(s.employee_id ?? s.ressource_record_id ?? '0');
            employeeSet.add(employeeId);
            allShifts.push(mapShift(s, date));
          });
        } else {
          const employeeId = String(item.employee_id ?? item.ressource_record_id ?? '0');
          const date = (item.date ?? item.start_date ?? '') as string;
          employeeSet.add(employeeId);
          allShifts.push(mapShift(item, date));
        }
      });

      if (allShifts.length === 0) return null;

      setStats((prev) => ({
        ...prev,
        shiftsGenerated: allShifts.length,
        shiftsTotal: allShifts.length,
        employeesPlanned: employeeSet.size,
        employeesTotal: employeeSet.size,
      }));

      return allShifts;
    },
    [],
  );

  const mapShift = (s: Record<string, unknown>, fallbackDate: string): AiShift => {
    const section = s.section as Record<string, unknown> | undefined;
    return {
      employee_id: String(s.employee_id ?? s.ressource_record_id ?? '0'),
      employee_name: (s.employee_name ?? s.name ?? '') as string,
      date: (s.date ?? s.start_date ?? fallbackDate) as string,
      start_time: (s.start_time ?? s.start ?? '') as string,
      end_time: (s.end_time ?? s.end ?? '') as string,
      section_id: (section?.id ?? s.section_id) as number | undefined,
      section_name: (section?.name ?? s.section_name) as string | undefined,
      section_color: (section?.color ?? s.section_color) as string | undefined,
      skills: s.skills as AiShift['skills'],
      breaks: s.breaks as AiShift['breaks'],
      confidence: s.confidence as number | undefined,
      pattern_source: s.pattern_source as string | undefined,
      pattern_count: s.pattern_count as number | undefined,
    };
  };

  /**
   * Process a single SSE event.
   * Returns extracted shifts if this was the final schedule event, null otherwise.
   */
  const processEvent = useCallback(
    (event: ScheduleStreamEvent): AiShift[] | null => {
      const msg = event.message ?? '';

      // Try to detect which step this event maps to
      if (msg) {
        const stepId = detectStep(msg);
        if (stepId) {
          advanceToStep(stepId);
        }
      }

      // If no step has been activated yet, start with the first one
      if (logicalStepRef.current < 0 && msg) {
        advanceToStep('history');
      }

      // Update stats from partial event data
      if (event.data) {
        const d = event.data as Record<string, unknown>;
        if (typeof d.shifts_count === 'number') {
          setStats((prev) => ({
            ...prev,
            shiftsGenerated: d.shifts_count as number,
          }));
        }
        if (typeof d.created_count === 'number') {
          setStats((prev) => ({
            ...prev,
            shiftsGenerated: d.created_count as number,
          }));
        }
        if (typeof d.total_shifts === 'number') {
          setStats((prev) => ({
            ...prev,
            shiftsTotal: d.total_shifts as number,
          }));
        }
        if (typeof d.coverage === 'number') {
          setStats((prev) => ({
            ...prev,
            coverage: d.coverage as number,
          }));
        }
        if (Array.isArray(d.employees_assigned)) {
          setStats((prev) => ({
            ...prev,
            employeesPlanned: (d.employees_assigned as unknown[]).length,
          }));
        }
        // Track shift CREATION progress only (events with shift_id from createShiftsFromPropose)
        if (typeof d.index === 'number' && typeof d.total === 'number' && 'shift_id' in d) {
          setDayProgress({ current: d.index, total: d.total });
        }
      }

      // Check if this event contains the final schedule
      if (event.final || event.type === 'complete') {
        return extractShifts(event);
      }

      // Also check nested payloads
      const nested = event.result ?? event.data;
      if (nested && typeof nested === 'object') {
        const n = nested as Record<string, unknown>;
        if (n.generated_schedule || n.shifts) {
          return extractShifts(event);
        }
      }

      return null;
    },
    [detectStep, advanceToStep, extractShifts],
  );

  const reset = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setSteps(DEFAULT_STEPS.map((s) => ({ ...s })));
    setStats({ ...DEFAULT_STATS });
    setDayProgress({ current: 0, total: 0 });
    logicalStepRef.current = -1;
    visualStepRef.current = -1;
    stepStartTimeRef.current = 0;
  }, []);

  const completeAll = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    logicalStepRef.current = STEP_IDS.length - 1;
    visualStepRef.current = STEP_IDS.length - 1;

    setSteps((prev) =>
      prev.map((step) =>
        step.status !== 'done'
          ? { ...step, status: 'done' as const }
          : step,
      ),
    );
  }, []);

  const updateStats = useCallback((partial: Partial<AiPanelStats>) => {
    setStats((prev) => ({ ...prev, ...partial }));
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return {
    steps,
    globalProgress,
    stats,
    processEvent,
    reset,
    completeAll,
    updateStats,
  };
}

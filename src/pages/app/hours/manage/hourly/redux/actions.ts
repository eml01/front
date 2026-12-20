import { ITask } from '@/types/task.model';

interface RESET {
  type: 'RESET';
}

interface SET_TOTAL_EMPLOYEES {
  type: 'SET_TOTAL_EMPLOYEES';
  payload: number[];
}

interface SET_TOTAL_HEAD_COUNTS {
  type: 'SET_TOTAL_HEAD_COUNTS';
  payload: (number | null)[];
}
interface SET_TOTAL_BUDGETS {
  type: 'SET_TOTAL_BUDGETS';
  payload: (number | null)[];
}

interface SET_TOTAL_OPEN_SHIFTS {
  type: 'SET_TOTAL_OPEN_SHIFTS';
  payload: number[];
}

interface SET_SHIFT_IS_DRAGGING {
  type: 'SET_SHIFT_IS_DRAGGING';
  payload: boolean;
}
interface SET_TASK_IS_DRAGGING {
  type: 'SET_TASK_IS_DRAGGING';
  payload: {
    task: ITask;
    padding: number;
  } | null;
}

interface SET_TASK_IS_DRAG_OVER {
  type: 'SET_TASK_IS_DRAG_OVER';
  payload: { column: number } | null;
}

export type ActionType =
  | RESET
  | SET_TOTAL_EMPLOYEES
  | SET_TOTAL_HEAD_COUNTS
  | SET_TOTAL_BUDGETS
  | SET_TOTAL_OPEN_SHIFTS
  | SET_SHIFT_IS_DRAGGING
  | SET_TASK_IS_DRAGGING
  | SET_TASK_IS_DRAG_OVER;

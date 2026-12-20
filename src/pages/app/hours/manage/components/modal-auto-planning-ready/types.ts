export type ModalAutoPlanningReadyProps = {
  visible: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  // Optional raw suggested planning JSON { suggested_planning: [...] }
  suggestedPlanningJson: any;
};

export type DraggedShiftInfo = {
  fromDayIdx: number;
  fromUserId: string;
  shift: any;
  mouseX?: number;
  mouseY?: number;
} | null;

export type PlanningDay = {
  date: string;
  day: string;
  shifts: Shift[];
};

export type Shift = {
  employee_id: string;
  employee_name: string;
  start_time: string;
  end_time: string;
  section?: { id: number; name: string } | null;
  skills?: { skill_id: number; skill_name: string }[] | null;
  breaks?: { duration: number; type: 'min' | 'h' }[];
};

export type User = {
  id: string;
  name: string;
  status: string;
};

export type DragOverCell = {
  dayIdx: number;
  userId: string;
} | null;

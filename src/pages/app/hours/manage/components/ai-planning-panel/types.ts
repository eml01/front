export type AiStepStatus = 'pending' | 'active' | 'done' | 'error';

export interface AiStep {
  id: string;
  labelKey: string;
  activeLabelKey: string;
  doneLabelKey: string;
  status: AiStepStatus;
  detail?: string;
  duration?: number;
  progress?: number;
}

export interface AiShift {
  employee_id: string;
  employee_name: string;
  date: string;
  start_time: string;
  end_time: string;
  section_id?: number;
  section_name?: string;
  section_color?: string;
  skills?: { skill_id: number; skill_name: string }[];
  breaks?: { duration: number; type: 'min' | 'h' }[];
  confidence?: number;
  pattern_source?: string;
  pattern_count?: number;
}

export interface AiPanelStats {
  shiftsGenerated: number;
  shiftsTotal: number;
  employeesPlanned: number;
  employeesTotal: number;
  estimatedCost: number;
  budgetCeiling: number;
  coverage: number;
  alertsCount: number;
}

export interface AiHealthScore {
  score: number;
  alerts: AiAlert[];
  positives: string[];
  breakdown?: AiContractBreakdown[];
}

export interface AiAlert {
  severity: 'high' | 'medium' | 'info';
  message: string;
  dayIndex?: number;
  timeSlot?: string;
}

export interface AiContractBreakdown {
  labelKey: string;
  label: string;
  count: number;
}

export type AiPanelMode = 'generating' | 'finalization' | 'closed';

export interface AiPanelProps {
  visible: boolean;
  mode: AiPanelMode;
  steps: AiStep[];
  stats: AiPanelStats;
  healthScore: AiHealthScore | null;
  globalProgress: number;
  isGenerating: boolean;
  error: string | null;
  weekLabel: string;
  onClose: () => void;
  onAbort: () => void;
  onValidateAll: () => void;
}

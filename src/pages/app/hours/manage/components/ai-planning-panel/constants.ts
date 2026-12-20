import { AiStep } from './types';

export const AI_COLORS = {
  primary: '#8B5CF6',
  secondary: '#EC4899',
  glow: 'rgba(139, 92, 246, 0.4)',
  surface: 'rgba(139, 92, 246, 0.05)',
  gradientBadge: 'linear-gradient(135deg, #8B5CF6, #EC4899)',
  gradientBar: 'linear-gradient(90deg, #8B5CF6, #EC4899)',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  textDark: '#1F2937',
  textMuted: '#6B7280',
  textLight: '#9CA3AF',
  borderLight: '#E5E7EB',
} as const;

export const PANEL_WIDTH = 480;
export const ANIMATION_DELAY_MS = 200;
export const PANEL_SLIDE_MS = 300;

export const STEP_IDS = [
  'history',
  'patterns',
  'forecast',
  'availability',
  'constraints',
  'budget',
  'compatibility',
  'shifts',
] as const;

export type StepId = typeof STEP_IDS[number];

export const DEFAULT_STEPS: AiStep[] = [
  {
    id: 'history',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.HISTORY_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.HISTORY_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.HISTORY_DONE',
    status: 'pending',
  },
  {
    id: 'patterns',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.PATTERNS_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.PATTERNS_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.PATTERNS_DONE',
    status: 'pending',
  },
  {
    id: 'forecast',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.FORECAST_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.FORECAST_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.FORECAST_DONE',
    status: 'pending',
  },
  {
    id: 'availability',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.AVAILABILITY_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.AVAILABILITY_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.AVAILABILITY_DONE',
    status: 'pending',
  },
  {
    id: 'constraints',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.CONSTRAINTS_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.CONSTRAINTS_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.CONSTRAINTS_DONE',
    status: 'pending',
  },
  {
    id: 'budget',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.BUDGET_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.BUDGET_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.BUDGET_DONE',
    status: 'pending',
  },
  {
    id: 'compatibility',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.COMPATIBILITY_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.COMPATIBILITY_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.COMPATIBILITY_DONE',
    status: 'pending',
  },
  {
    id: 'shifts',
    labelKey: 'SCHEDULE.AI.PANEL.STEPS.SHIFTS_ACTIVE',
    activeLabelKey: 'SCHEDULE.AI.PANEL.STEPS.SHIFTS_ACTIVE',
    doneLabelKey: 'SCHEDULE.AI.PANEL.STEPS.SHIFTS_DONE',
    status: 'pending',
  },
];

/**
 * Maps SSE event keywords to step IDs for automatic step progression.
 * The backend messages contain French keywords we match against.
 */
export const SSE_STEP_KEYWORDS: Record<StepId, string[]> = {
  history: ['historique', 'history', 'analyse'],
  patterns: ['pattern', 'patterns', 'identification'],
  forecast: ['prevision', 'forecast', 'demande', 'prediction'],
  availability: ['disponibilit', 'availability', 'absence'],
  shifts: ['generation', 'shift', 'shifts', 'creating', 'créé', 'création', 'creat'],
  constraints: ['contrainte', 'constraint', 'verification', 'legal'],
  budget: ['budget', 'cout', 'cost', 'optimis'],
  compatibility: ['compatibilit', 'compatibility', 'equipe', 'team'],
};

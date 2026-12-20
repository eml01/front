/** Legacy: feature codes/slugs for isFeatureEnabled(old features list). For new pricing use FeatureSlug from feature-slugs.generated and hasFeature(). */
export enum FEATURES {
  PLUG_POS = 'plug-n-pos',
  DVORE = 'dvore',
  RESTOMAX = 'restomax',
  GROWZER = 'growzer',
  UCM_SYNCRO = 'ucm-syncro',
  LIANTIS_SYNCRO = 'liantis-syncro',
  SALARY_SOLUTION_SYNCRO = 'salary-solution-syncro',
  DAILY_DIMONA = 'daily-dimona',
  CLOCKING = 'clocking',
  SCHEDULE = 'schedule',
  FREESHIFTS = 'freeshifts',
  CONTRACTS = 'contracts',
  AUTOMATIC_DIMONA_CONTRACTS = 'automatic-dimona-contracts',
  LEAVE_MANAGEMENT = 'leaves-management',
  PRODUCTIVITY = 'productivity',
  QUOTAS = 'quotas',
  SECTIONS = 'sections',
  CUSTOM_PAYROLL_RULES = 'custom-payroll-rules',
  TASKS = 'tasks',
  ATTRIBUTES = 'attributes',
  DIMONA = 'dimona',
  SKILLS = 'skills',
  HR_PARTNER = 'hr-partner',
  ATTENTIA_SYNC = 'attentia-sync',
  ACERTA_SYNC = 'acerta-sync',
  EASY_PAY_SYNC = 'easy-pay-sync',
  EBLOX_SYNC = 'eblox-sync',
  AI = 'ai',
  AI_PLANNING = 'ai-planning',
  AI_COACH = 'ai-coach',
  SHYFTER_TALK = 'shyfter-talk',
  ANNUALIZATION = 'annualization',
  CHECK_IN_OUT_AT_WORK = 'check-in-out-at-work',
  RANDSTAD = 'randstad',
  TEMPO_TEAM = 'tempoteam',
}

export interface IFeature {
  code: string;
  category: string;
  module_id: string;
  pack_id: string;
  installed: boolean;
}

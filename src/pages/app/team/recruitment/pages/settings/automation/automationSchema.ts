import { ConfigField, ControlKind } from '@/pages/app/team/recruitment/types/automationRules';
import { AutomationActionType, AutomationTrigger } from '@/pages/app/team/recruitment/types';



export const ACTION_CONFIG: Record<AutomationActionType, ConfigField[]> = {
  send_email: [
    {
      key: 'email_template_id',
      control: 'template',
      required: true,
      labelKey: 'SETTINGS.AUTOMATION.CONFIG.EMAIL_TEMPLATE',
    },
  ],
  notify_user: [{ key: 'user_id', control: 'user', required: true, labelKey: 'SETTINGS.AUTOMATION.CONFIG.USER' }],
  change_stage: [
    { key: 'stage_id', control: 'stage', required: true, labelKey: 'SETTINGS.AUTOMATION.CONFIG.STAGE' },
    { key: 'notes', control: 'text', required: false, labelKey: 'SETTINGS.AUTOMATION.CONFIG.NOTES' },
  ],
  create_task: [
    { key: 'assigned_user_id', control: 'user', required: true, labelKey: 'SETTINGS.AUTOMATION.CONFIG.ASSIGNED_USER' },
    { key: 'task_title', control: 'text', required: false, labelKey: 'SETTINGS.AUTOMATION.CONFIG.TASK_TITLE' },
    {
      key: 'task_description',
      control: 'text',
      required: false,
      labelKey: 'SETTINGS.AUTOMATION.CONFIG.TASK_DESCRIPTION',
    },
  ],
  anonymize_candidate: [],
};

export const TRIGGER_CONDITIONS: Record<AutomationTrigger, ConfigField[]> = {
  application_received: [
    { key: 'source', control: 'source', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.SOURCE' },
    { key: 'job_id', control: 'job', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.JOB' },
  ],
  stage_changed: [
    { key: 'to_stage_id', control: 'stage', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.TO_STAGE' },
    { key: 'from_stage_id', control: 'stage', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.FROM_STAGE' },
  ],
  stage_duration_exceeded: [
    { key: 'stage_id', control: 'stage', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.STAGE' },
    {
      key: 'duration_days',
      control: 'number',
      required: false,
      labelKey: 'SETTINGS.AUTOMATION.CONDITION.DURATION_DAYS',
    },
  ],
  offer_accepted: [{ key: 'job_id', control: 'job', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.JOB' }],
  offer_declined: [{ key: 'job_id', control: 'job', required: false, labelKey: 'SETTINGS.AUTOMATION.CONDITION.JOB' }],
  consent_expiring: [
    {
      key: 'days_before_expiry',
      control: 'number',
      required: false,
      labelKey: 'SETTINGS.AUTOMATION.CONDITION.DAYS_BEFORE_EXPIRY',
    },
  ],
  inactivity_period: [
    {
      key: 'inactivity_days',
      control: 'number',
      required: false,
      labelKey: 'SETTINGS.AUTOMATION.CONDITION.INACTIVITY_DAYS',
    },
  ],
};

export const requiredKeysFor = (type: AutomationActionType): string[] =>
  ACTION_CONFIG[type].filter((f) => f.required).map((f) => f.key);

import { ConfigField } from '@/pages/app/team/recruitment/types/automationRules';
import { AutomationFormOptions } from '@/pages/app/team/recruitment/types/automationRules';

export const optionsFor = (control: ConfigField['control'], opts?: AutomationFormOptions) => {
  switch (control) {
    case 'template':
      return opts?.emailTemplates ?? [];
    case 'user':
      return opts?.users ?? [];
    case 'stage':
      return opts?.stages ?? [];
    case 'job':
      return opts?.jobs ?? [];
    case 'source':
    case 'text':
    case 'number':
      return [];
    default: {
      const exhaustive: never = control;
      return exhaustive;
    }
  }
};

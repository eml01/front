export type ComplianceWeekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type ComplianceFrequency = 'daily' | 'weekly';
export type ComplianceDirection = 'past' | 'future';

export interface IComplianceSettings {
  enabled: boolean;
  check_dimona: boolean;
  check_contracts: boolean;
  check_collective_agreement: boolean;
  check_pauses: boolean;
  check_clockings: boolean;
  check_clocking_no_break: boolean;
  check_clocking_manual: boolean;
  check_clocking_deviation: boolean;
  email_report_enabled: boolean;
  email_report_frequency: ComplianceFrequency;
  email_report_weekday: ComplianceWeekday | null;
  email_report_direction: ComplianceDirection;
  email_report_time: string | null; // HH:MM
  email_report_recipients: string[];
}

export const COMPLIANCE_WEEKDAYS: ComplianceWeekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

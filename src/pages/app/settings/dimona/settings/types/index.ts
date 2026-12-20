export type IDimonaVerificationManager = {
  recordId: number;
  name: string;
  email: string;
  role: string;
  receives: boolean;
};

export type IDimonaVerificationSettings = {
  recipients: string[];
  notifyManagers: boolean;
  excludedManagerIds: number[];
  managers: IDimonaVerificationManager[];
  weeklyEnabled: boolean;
  weeklyTime: string;
  weeklyCheckUnused: boolean;
  dailyEnabled: boolean;
  dailyTime: string;
  preShiftEnabled: boolean;
  preShiftMinutes: number;
  availablePreShiftMinutes: number[];
};

/** The list of managers is read-only: the screen sends back who is out, not who exists. */
export type IDimonaVerificationSettingsPayload = Omit<
  IDimonaVerificationSettings,
  'availablePreShiftMinutes' | 'managers'
>;

export type IDimonaVerificationTestEmailResult = {
  sentTo: string[];
  missingCount: number;
  unusedCount: number;
};

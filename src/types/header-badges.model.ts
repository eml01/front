export interface IHeaderBadges {
  schedule?: {
    total: number;
    approvals: number;
    requests: number;
    clockin: number;
    validation: number;
    vacation: number;
    shyftsMarket: number;
    clockinVerification: number;
    swapShifts: number;
  };
  team?: {
    total: number;
    pendingUsers: number;
    pendingResources: number;
  };
  notifications?: {
    unread: number;
  };
  users?: {
    pending: number;
    validation: number;
    total: number;
    registrations: number;
  };
  recruitment?: {
    newApplications: number;
  };
}

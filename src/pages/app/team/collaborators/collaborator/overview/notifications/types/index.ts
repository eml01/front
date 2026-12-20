export type UserNotificationForm = {
  groups: {
    enabled: boolean;
    preferences: {
      [$key: string]: {
        enabled: boolean;
        channels: ('sms' | 'push' | 'mail' | 'database')[];
        scheduling?: {
          key?: string;
          amount?: number;
          time?: string;
        };
      };
    };
  }[];
};

export type v4Notifications = {
  description: string;
  enabled: boolean;
  name: string;
  notificationPreferenceGroup: number;
  preferences: {
    name: string;
    description: string;
    enabled: boolean;
    notificationPreference: string;
    channels: ('mail' | 'push' | 'database' | 'sms')[];
    defaultChannels: ('mail' | 'push' | 'database' | 'sms')[];
    recipients: ('admin' | 'HR' | 'planner' | 'user')[];
    scheduling: {
      key: 'before' | 'after';
      amount: number; // days
      time: string; // H:i
    } | null;
    defaultScheduling: {
      key: 'before' | 'after';
      amount: number; // days
      time: string; // H:i
    } | null;
  }[];
};

export type v4NotificationUpdatePayload = {
  groups: {
    enabled: boolean;
    notificationPreferenceGroup: number;
    preferences: {
      enabled: boolean;
      notificationPreference: number;
      channels: ('mail' | 'push' | 'database' | 'sms')[];
      scheduling: {
        key: 'before' | 'after';
        amount: number; // days
        time: string; // H:i
      } | null;
    }[];
  }[];
};

import { v4NotificationUpdatePayload } from '@/pages/app/team/collaborators/collaborator/overview/notifications/types';

export type NotificationChannelType = 'mail' | 'push' | 'database' | 'sms';
export type NotificationScheduleType = {
  key: 'before' | 'after';
  amount: number; // days
  time: string; // H:i
} | null;


export type V4Notifications = {
  description: string;
  name: string;
  notificationPreferenceGroup: number;
  preferences: {
    name: string;
    description: string;
    notificationPreference: string;
    recipients: ('admin' | 'HR' | 'planner' | 'user')[];
    defaultChannels: NotificationChannelType[];
    defaultScheduling: NotificationScheduleType;
  }[];
};

export type V4UserNotifications = {
  userRecordId: string;
  fullName: string;
  initials: string;
  enabled: boolean;
  generalNotificationGroupEnabled: boolean;
  notificationPreferenceGroup: number;
  availableChannels: NotificationChannelType[];
  preferences: {
    enabled: boolean;
    notificationPreference: string;
    channels: NotificationChannelType[];
    scheduling: NotificationScheduleType;
  }[];
};

export type V4UserNotificationsResponse = {
  data: V4UserNotifications[];
};

export type UpdateUserGroupNotificationPayload = {
  enabled: boolean;
};

export type UpdateUserNotificationPayload = {
  enabled: boolean;
  channels: NotificationChannelType[];
  scheduling: NotificationScheduleType;
};

export type BulkUpdateNotificationGroupPayload = { recordIds: string[] } & v4NotificationUpdatePayload;

export type BulkSaveUserUpdate = {
  recordId: string;
  notificationPreferenceGroup: number;
  enabled: boolean;
  preferences: {
    notificationPreference: string;
    enabled: boolean;
    channels: NotificationChannelType[];
    scheduling?: NotificationScheduleType;
  }[];
};

export type BulkSaveUserNotificationsPayload = {
  updates: BulkSaveUserUpdate[];
};

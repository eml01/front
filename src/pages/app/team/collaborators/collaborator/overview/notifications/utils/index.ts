import moment from 'moment/moment';
import { v4Notifications } from '../types';

export const translationByChannel = {
  sms: 'SMS',
  push: 'Push mobile',
  mail: 'E-mail',
  database: 'Push web',
};

export const channelsInfoByName: (
  channel: 'sms' | 'push' | 'mail' | 'database',
) => {
  icon: string;
  translation: string;
  backgroundColor: string;
} = (channel) => {
  switch (channel) {
    case 'sms':
      return {
        icon: 'icon-commenting-o',
        translation: translationByChannel['sms'],
        backgroundColor: '#f3b742',
      };
    case 'push':
      return {
        icon: 'icon-mobile',
        translation: translationByChannel['push'],
        backgroundColor: '#5498FD',
      };
    case 'mail':
      return {
        icon: 'icon-mail',
        translation: translationByChannel['mail'],
        backgroundColor: '#ED6E5D',
      };
    case 'database':
      return {
        icon: 'icon-bell-alt',
        translation: translationByChannel['database'],
        backgroundColor: '#00A651',
      };
  }
};

export const getDefaultFormValues = (data: v4Notifications[]) => {
  const defaultFormValues = {
    groups: [] as any,
  };

  data.forEach((d) => {
    const defaultGroupFormValues = {
      enabled: d.enabled,
      preferences: {} as any,
    };

    d.preferences.forEach((p) => {
      const schedule = p?.scheduling ?? p?.defaultScheduling;

      defaultGroupFormValues.preferences[p.notificationPreference] = {
        enabled: p.enabled,
        channels: p.channels,
        recipients: p.recipients,
        scheduling: {
          key: schedule?.key,
          amount: schedule?.amount,
          time: schedule?.time ? moment(schedule.time, 'HH:mm') : null,
        },
      };
    });

    defaultFormValues.groups[d.notificationPreferenceGroup] = defaultGroupFormValues;
  });

  return defaultFormValues;
};

export const timingsByPreference: { [$key: string]: string[] } = {
  clock_out_reminder: ['before'],
  forgotten_clock_out: ['after'],
  no_clock_in: ['before', 'after'],
  no_clock_out: ['after'],
  contract_expiring: ['before', 'after'],
  no_contract_signature: ['before', 'after'],
  no_contract_signature_operational: ['before', 'after'],
  no_document_signature: ['before', 'after'],
  no_document_signature_operational: ['before', 'after'],
};

export const timeTypeByPreference: { [$key: string]: string } = {
  clock_out_reminder: 'minutes',
  forgotten_clock_out: 'minutes',
  no_clock_in: 'minutes',
  no_clock_out: 'minutes',
  contract_expiring: 'time',
  no_contract_signature: 'time',
  no_contract_signature_operational: 'time',
  no_document_signature: 'time',
  no_document_signature_operational: 'time',
};

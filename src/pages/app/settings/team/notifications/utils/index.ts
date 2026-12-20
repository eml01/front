import { NotificationChannelType } from '../types';
import { IconName } from '@fortawesome/free-solid-svg-icons';
import { IconPrefix } from '@fortawesome/fontawesome-svg-core';

export const translationByChannel = {
  sms: 'SMS',
  push: 'Push mobile',
  mail: 'E-mail',
  database: 'Push web',
};

export const channelsInfoByName: (
  channel: NotificationChannelType | 'schedule' | string,
) => {
  icon: [IconPrefix, IconName];
  translation: string;
  backgroundColor: string;
} = (channel) => {
  switch (channel) {
    case 'sms':
      return { icon: ['fas', 'comment-dots'], translation: translationByChannel['sms'], backgroundColor: '#EFA91E' };
    case 'push':
      return { icon: ['fas', 'mobile'], translation: translationByChannel['push'], backgroundColor: '#5498FD' };
    case 'mail':
      return { icon: ['fas', 'envelope'], translation: translationByChannel['mail'], backgroundColor: '#ED6E5D' };
    case 'database':
      return { icon: ['fas', 'bell'], translation: translationByChannel['database'], backgroundColor: '#00A651' };
    case 'schedule':
      return { icon: ['fas', 'clock'], translation: '', backgroundColor: '#00A651' };
    default:
      return { icon: ['fas', 'ellipsis'], translation: '', backgroundColor: 'black' };
  }
};

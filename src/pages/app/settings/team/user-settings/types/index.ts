import { IUser } from '@/types/user.model';

export type UpdateUserSettingsPayload = {
  enable: string[];
  disable: string[];
};

export type UserSettingsResponse = {
  data: Record<string, boolean>;
}

export type Setting = {
  name: string;
  title: string;
  userFilter?: (user: IUser) => boolean;
};

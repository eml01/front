import { IUser } from '@/types/user.model';
import { IField } from '@/types/field.model';
import { IUserRole } from '@/types/user-role.model';
import { IUserStatus } from '@/types/user-status.model';

export type DownloadUsersPayload = {
  userIds: string[];
};

export type DownloadUsersResponse = {
  message: string;
};

export type UsersResponse = {
  users: IUser[];
  fields: IField[];
  userRoles: IUserRole[];
  userCategories: IUserStatus[];
};

export type UserResponse = {
  user: IUser;
  fields: IField[];
};

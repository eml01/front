import { V4TagsResponse } from '@/pages/app/components/types';
import { IBiSort } from '@/types/bi/sort.model';
import { IBiUser } from '@/types/bi/user.model';
import { IBonusTemplate } from '@/types/bonuses/bonus-template.model';
import { ICost } from '@/types/cost.model';
import { ICustomHrCode } from '@/types/custom-hr-code.model';
import { IDayoffType } from '@/types/dayoff-type.model';
import { IDayoff } from '@/types/dayoff.model';
import { IDepartment } from '@/types/department.model';
import { Features } from '@/types/features-context.model';
import { IField } from '@/types/field.model';
import { IHeaderBadges } from '@/types/header-badges.model';
import { IHrPartner } from '@/types/hr-partner.model';
import { IHrField } from '@/types/hr/hr-field.model';
import { IPcCategory } from '@/types/hr/pc-category.model';
import { IAyWorkerType } from '@/types/hr/worker-type.model';
import { IQuotaCustomTemplate } from '@/types/insights/quota-custom-template.model';
import { IQuotaCustom } from '@/types/insights/quota-custom.model';
import { IQuotaTemplate } from '@/types/insights/quota-template.model';
import { OpsFilter } from '@/types/ops-filter.model';
import { IPackage } from '@/types/package.model';
import { IPayPeriod } from '@/types/pay-periods/pay-period.model';
import { IResource } from '@/types/resource.model';
import { ISection } from '@/types/section.model';
import { IShortcut } from '@/types/shortcut.model';
import { ISkill } from '@/types/skill.model';
import { ITask } from '@/types/task.model';
import { IUserStatus } from '@/types/user-status.model';
import { IUser } from '@/types/user.model';
import { IWeeklyView } from '@/types/weekly-view.model';
import { Moment } from 'moment';

interface RESET {
  type: 'RESET';
}
interface SET_ACTIVE_SECTION {
  type: 'SET_ACTIVE_SECTION';
  payload: string | undefined;
}

interface SET_ACTIVE_DEPARTMENT {
  type: 'SET_ACTIVE_DEPARTMENT';
  payload: string | undefined;
}

interface SET_WEEKLY_VIEWS {
  type: 'SET_WEEKLY_VIEWS';
  payload: IWeeklyView[];
}

interface SET_LOADING_WEEKLY_VIEWS {
  type: 'SET_LOADING_WEEKLY_VIEWS';
  payload: boolean;
}

interface SET_SECTIONS {
  type: 'SET_SECTIONS';
  payload: ISection[];
}

interface SET_LOADING_SECTIONS {
  type: 'SET_LOADING_SECTIONS';
  payload: boolean;
}

interface SET_DEPARTMENTS {
  type: 'SET_DEPARTMENTS';
  payload: IDepartment[];
}

interface SET_LOADING_DEPARTMENTS {
  type: 'SET_LOADING_DEPARTMENTS';
  payload: boolean;
}

interface SET_TASKS {
  type: 'SET_TASKS';
  payload: ITask[];
}

interface SET_LOADING_TASKS {
  type: 'SET_LOADING_TASKS';
  payload: boolean;
}

interface SET_SKILLS {
  type: 'SET_SKILLS';
  payload: ISkill[];
}
interface SET_LOADING_SKILLS {
  type: 'SET_LOADING_SKILLS';
  payload: boolean;
}

interface SET_COSTS {
  type: 'SET_COSTS';
  payload: ICost[];
}

interface SET_LOADING_COSTS {
  type: 'SET_LOADING_COSTS';
  payload: boolean;
}

interface SET_USERS {
  type: 'SET_USERS';
  payload: IUser[];
}

interface SET_INACTIVE_USERS {
  type: 'SET_INACTIVE_USERS';
  payload: IUser[];
}

interface SET_LOADING_USERS {
  type: 'SET_LOADING_USERS';
  payload: boolean;
}

interface SET_LOADING_INACTIVE_USERS {
  type: 'SET_LOADING_INACTIVE_USERS';
  payload: boolean;
}

interface SET_USER_CATEGORIES {
  type: 'SET_USER_CATEGORIES';
  payload: IUserStatus[];
}

interface SET_LOADING_USER_CATEGORIES {
  type: 'SET_LOADING_USER_CATEGORIES';
  payload: boolean;
}

interface SET_USERS_FIELDS {
  type: 'SET_USERS_FIELDS';
  payload: IField[];
}

interface SET_RESOURCES {
  type: 'SET_RESOURCES';
  payload: IResource[];
}

interface UPDATE_RESOURCE {
  type: 'UPDATE_RESOURCE';
  payload: IResource;
}

interface UPDATE_RESOURCE_ATTRIBUT {
  type: 'UPDATE_RESOURCE_ATTRIBUT';
  payload: IResource;
}

interface SET_LOADING_RESOURCES {
  type: 'SET_LOADING_RESOURCES';
  payload: boolean;
}

interface SET_DAYOFFS {
  type: 'SET_DAYOFFS';
  payload: IDayoff[];
}

interface SET_DAYOFFS_TYPES {
  type: 'SET_DAYOFFS_TYPES';
  payload: IDayoffType[];
}

interface SET_LOADING_DAYOFFS {
  type: 'SET_LOADING_DAYOFFS';
  payload: boolean;
}

interface SET_BONUS_TEMPLATES {
  type: 'SET_BONUS_TEMPLATES';
  payload: IBonusTemplate[];
}

interface SET_LOADING_BONUS_TEMPLATES {
  type: 'SET_LOADING_BONUS_TEMPLATES';
  payload: boolean;
}

interface SET_PACKAGES {
  type: 'SET_PACKAGES';
  payload: IPackage[];
}

interface SET_LOADING_PACKAGES {
  type: 'SET_LOADING_PACKAGES';
  payload: boolean;
}

interface SET_SHORTCUTS {
  type: 'SET_SHORTCUTS';
  payload: IShortcut[];
}

interface SET_LOADING_SHORTCUTS {
  type: 'SET_LOADING_SHORTCUTS';
  payload: boolean;
}

interface SET_CUSTOM_HR_CODES {
  type: 'SET_CUSTOM_HR_CODES';
  payload: ICustomHrCode[];
}

interface SET_HR_PARTNERS {
  type: 'SET_HR_PARTNERS';
  payload: IHrPartner[];
}

interface SET_LOADING_HR_PARTNERS {
  type: 'SET_LOADING_HR_PARTNERS';
  payload: boolean;
}

interface SET_LOADING_CUSTOM_HR_CODES {
  type: 'SET_LOADING_CUSTOM_HR_CODES';
  payload: boolean;
}

interface SET_SHOW_HELP_VIDEO {
  type: 'SET_SHOW_HELP_VIDEO';
  payload: string | null;
}

interface SET_BADGES {
  type: 'SET_BADGES';
  payload: IHeaderBadges;
}

interface SET_OPS_FILTER {
  type: 'SET_OPS_FILTER';
  payload: OpsFilter | null;
}

interface SET_HR_FIELDS {
  type: 'SET_HR_FIELDS';
  payload: IHrField[];
}

interface SET_LOADING_HR_FIELDS {
  type: 'SET_LOADING_HR_FIELDS';
  payload: boolean;
}

interface SET_PC_CATEGORIES {
  type: 'SET_PC_CATEGORIES';
  payload: IPcCategory[];
}

interface SET_LOADING_PC_CATEGORIES {
  type: 'SET_LOADING_PC_CATEGORIES';
  payload: boolean;
}

interface SET_AY_WORKER_TYPES {
  type: 'SET_AY_WORKER_TYPES';
  payload: IAyWorkerType[];
}

interface SET_LOADING_AY_WORKER_TYPES {
  type: 'SET_LOADING_AY_WORKER_TYPES';
  payload: boolean;
}

interface SET_LOADING_QUOTA_TEMPLATES {
  type: 'SET_LOADING_QUOTA_TEMPLATES';
  payload: boolean;
}

interface SET_QUOTA_TEMPLATES {
  type: 'SET_QUOTA_TEMPLATES';
  payload: IQuotaTemplate[];
}

interface SET_LOADING_QUOTA_CUSTOM {
  type: 'SET_LOADING_QUOTA_CUSTOM';
  payload: boolean;
}

interface SET_QUOTA_CUSTOM {
  type: 'SET_QUOTA_CUSTOM';
  payload: IQuotaCustom[];
}

interface SET_LOADING_QUOTA_CUSTOM_TEMPLATES {
  type: 'SET_LOADING_QUOTA_CUSTOM_TEMPLATES';
  payload: boolean;
}

interface SET_QUOTA_CUSTOM_TEMPLATES {
  type: 'SET_QUOTA_CUSTOM_TEMPLATES';
  payload: IQuotaCustomTemplate[];
}

interface SET_LOADING_FEATURES {
  type: 'SET_LOADING_FEATURES';
  payload: boolean;
}
interface SET_LOADING_SETTINGS {
  type: 'SET_LOADING_SETTINGS';
  payload: boolean;
}

interface SET_FEATURES {
  type: 'SET_FEATURES';
  payload: Features;
}

interface SET_FEATURES_CONTEXT {
  type: 'SET_FEATURES_CONTEXT';
  payload: import('@/types/features-context.model').FeaturesContext | null;
}

interface SET_GROUP_ADMIN_START {
  type: 'SET_GROUP_ADMIN_START';
  payload: Moment;
}

interface SET_GROUP_ADMIN_USERS {
  type: 'SET_GROUP_ADMIN_USERS';
  payload: string[];
}

interface SET_GROUP_ADMIN_SORT {
  type: 'SET_GROUP_ADMIN_SORT';
  payload: IBiSort | null;
}

interface SET_GROUP_ADMIN_OPTIONS {
  type: 'SET_GROUP_ADMIN_OPTIONS';
  payload: {
    sections: string[];
    status: string[];
    skills: string[];
    attributes: string[];
  };
}

interface SET_GROUP_ADMIN_ACTIVE_USER {
  type: 'SET_GROUP_ADMIN_ACTIVE_USER';
  payload: IBiUser | null;
}

interface SET_LOADING_PAY_PERIODS {
  type: 'SET_LOADING_PAY_PERIODS';
  payload: boolean;
}

interface SET_PAY_PERIODS {
  type: 'SET_PAY_PERIODS';
  payload: IPayPeriod[];
}

interface SET_TAGS {
  type: 'SET_TAGS';
  payload: V4TagsResponse[];
}

interface SET_LOADING_TAGS {
  type: 'SET_LOADING_TAGS';
  payload: boolean;
}

interface SET_INSTALLED_AGENCIES {
  type: 'SET_INSTALLED_AGENCIES';
  payload: {
    id: string;
    tagId: string | null;
    slug: string;
    label: string;
    logo: string | null;
  }[];
}

export type ActionsType =
  | RESET
  | SET_ACTIVE_SECTION
  | SET_ACTIVE_DEPARTMENT
  | SET_SECTIONS
  | SET_LOADING_SECTIONS
  | SET_DEPARTMENTS
  | SET_LOADING_DEPARTMENTS
  | SET_TASKS
  | SET_SKILLS
  | SET_COSTS
  | SET_USERS
  | SET_INACTIVE_USERS
  | SET_LOADING_INACTIVE_USERS
  | SET_USER_CATEGORIES
  | SET_LOADING_USER_CATEGORIES
  | SET_USERS_FIELDS
  | SET_RESOURCES
  | UPDATE_RESOURCE
  | UPDATE_RESOURCE_ATTRIBUT
  | SET_LOADING_TASKS
  | SET_LOADING_SKILLS
  | SET_LOADING_COSTS
  | SET_LOADING_USERS
  | SET_LOADING_RESOURCES
  | SET_DAYOFFS
  | SET_DAYOFFS_TYPES
  | SET_LOADING_DAYOFFS
  | SET_BONUS_TEMPLATES
  | SET_LOADING_BONUS_TEMPLATES
  | SET_PACKAGES
  | SET_LOADING_PACKAGES
  | SET_SHORTCUTS
  | SET_LOADING_SHORTCUTS
  | SET_CUSTOM_HR_CODES
  | SET_HR_PARTNERS
  | SET_LOADING_HR_PARTNERS
  | SET_LOADING_CUSTOM_HR_CODES
  | SET_SHOW_HELP_VIDEO
  | SET_WEEKLY_VIEWS
  | SET_LOADING_WEEKLY_VIEWS
  | SET_BADGES
  | SET_OPS_FILTER
  | SET_HR_FIELDS
  | SET_LOADING_HR_FIELDS
  | SET_PC_CATEGORIES
  | SET_LOADING_PC_CATEGORIES
  | SET_AY_WORKER_TYPES
  | SET_LOADING_AY_WORKER_TYPES
  | SET_LOADING_QUOTA_TEMPLATES
  | SET_QUOTA_TEMPLATES
  | SET_LOADING_QUOTA_CUSTOM
  | SET_QUOTA_CUSTOM
  | SET_LOADING_QUOTA_CUSTOM_TEMPLATES
  | SET_QUOTA_CUSTOM_TEMPLATES
  | SET_LOADING_SETTINGS
  | SET_LOADING_FEATURES
  | SET_FEATURES
  | SET_FEATURES_CONTEXT
  | SET_GROUP_ADMIN_START
  | SET_GROUP_ADMIN_USERS
  | SET_GROUP_ADMIN_SORT
  | SET_GROUP_ADMIN_OPTIONS
  | SET_GROUP_ADMIN_ACTIVE_USER
  | SET_LOADING_PAY_PERIODS
  | SET_PAY_PERIODS
  | SET_TAGS
  | SET_INSTALLED_AGENCIES
  | SET_LOADING_TAGS;

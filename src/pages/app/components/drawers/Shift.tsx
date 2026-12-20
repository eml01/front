import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import Constraints from '@/pages/app/components/Constraints';
import TagSelect from '@/pages/app/components/drawers/Tag/TagSelect';
import RandstadSyncStatus from '@/pages/app/components/drawers/RandstadSyncStatus';
import UpdateProSyncStatus from '@/pages/app/components/drawers/UpdateProSyncStatus';
import { linkRandstadTalent } from '@/pages/app/components/api';
import { useRandstadLocations, useRefetchShiftTags, useShiftExtraInfo } from '@/pages/app/components/hooks';
import ModalCreateTag from '@/pages/app/components/ModalCreateTag';
import { confirmRandstadPublishedShiftEdit } from '@/pages/app/components/ModalRandstadPublishedShiftEdit';
import ModalSelectRandstadTalent from '@/pages/app/components/ModalSelectRandstadTalent';
import PositionSelect from '@/pages/app/components/PositionSelect';
import { RandstadTalent } from '@/pages/app/components/types';
import StartReview from '@/pages/app/components/StartReview';
import TasksBlock from '@/pages/app/components/TasksBlock';
import TimePickerFormItem from '@/pages/app/components/TimePickerFormItem';
import AppContext from '@/pages/app/context';
import { getSchedule } from '@/pages/app/hours/manage/api';
import { useUnavailabilityCreate } from '@/pages/app/team/collaborators/collaborator/overview/availability/hooks';
import { client } from '@/ReactQueryProvider';
import { default as Colors, default as colors } from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug, PackSlug } from '@/types/feature-slugs.generated';
import { ISkill } from '@/types/skill.model';
import { ITask } from '@/types/task.model';
import { IUser, IUserWithInfos } from '@/types/user.model';
import {
  getInterimProvider,
  convertUtcToTimezoneDateAndTime,
  difference,
  getContrast,
  hasFeature,
  isNullOrUndefined,
  minutesToHours,
  valueForSearch,
  isInterimEnabled as isInterimEnabledUtil,
  hasPack,
} from '@/utils';
import {
  allConstraints,
  extractValidationErrorsFromResponseData,
  extractWarningsFromSuccessResponse,
  hasBlockingConstraint,
  isForceableConstraints,
  notifyConstraintWarnings,
  splitConstraintRows,
  withForceConfirmation,
} from '@/utils/shiftConstraints';
import { isRandstadPublishedShift, isRandstadShift } from '@/utils/randstadShift';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Checkbox,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  Spin,
  Tag,
  message,
} from 'antd';
import { useWatch } from 'antd/es/form/Form';
import { SelectValue } from 'antd/es/select';
import { Store } from 'antd/lib/form/interface';
import { RadioChangeEvent } from 'antd/lib/radio';
import axios from 'axios';
import { cloneDeep, debounce, isEmpty, pick } from 'lodash';
import moment from 'moment';
import React, { Dispatch, useCallback, useContext, useEffect, useState } from 'react';
import { ReactHeight } from 'react-height';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { ActionType, updateShiftsAndContextWithShiftResponse } from '../../hours/manage/redux/actions';
import { InitialStateType } from '../../hours/manage/redux/store';
import ModalShiftRecurrence from '../ModalShiftRecurrence';
import UserSelectInfos from '../UserSelectInfos';
import ManagedAgencyBadges from '../ManagedAgencyBadges';
import CreateAttributeDrawer from './Attribute/CreateAttributeDrawer';
import DrawerSkill from './Skill';
import DrawerTask from './Task';
import DrawerUser from './User';
import ChecklistSelect from './checklist/ChecklistSelect';
import { useGetChecklistByShift } from '@/pages/app/settings/schedule/checklists/hooks';
import { isHalfDayByDefault, referenceDayHoursOf } from '@/utils/half-day';

const { Option, OptGroup } = Select;
const { TextArea } = Input;

// Outsource interim agencies installed on the active account, used to populate
// the "Agence" dropdown.
type InstalledAgency = { id: string; tagId: string | null; slug: string; label: string; logo: string | null };

/**
 * marketplace_apps_account ids, on THIS department, of the agencies that manage
 * this worker.
 *
 * Being linked to an agency IS the marker: `managedAgencies` comes straight from
 * profile_managed_agencies. We match on the slug rather than on the
 * marketplace_apps_account id because an agency is installed once per
 * department — the install that manages the worker is often not the one on the
 * department being planned, while the slug identifies the agency itself.
 *
 * The tag mapping is only a fallback for older API builds: agency tags are
 * soft-deleted since the shyfts_agencies migration, so on most departments
 * `tagId` is null and resolving through it returns [], which used to hide the
 * agency dropdown entirely and let shifts be created with no agency attached.
 */
const resolveManagedMaaIds = (user: unknown, installedAgencies: InstalledAgency[]): string[] => {
  const managed = ((user as any)?.managedAgencies as { slug: string }[] | undefined) || [];
  if (managed.length > 0) {
    const slugSet = new Set(managed.map((a) => a.slug));
    return installedAgencies.filter((a) => slugSet.has(a.slug)).map((a) => a.id);
  }

  const tagToMaa = new Map<string, string>();
  installedAgencies.forEach((a) => {
    if (a.tagId) tagToMaa.set(a.tagId, a.id);
  });
  return (((user as any)?.managedAgencyTagIds as string[] | undefined) || [])
    .map((tid) => tagToMaa.get(tid))
    .filter((v): v is string => Boolean(v));
};

interface Props {
  className?: string;
  visible: boolean;
  setVisible: (visibility: boolean) => void;
}

const DrawerShift: React.FC<Props> = ({ className, visible, setVisible }) => {
  const { state: appContextState, dispatch: appContextDispatch } = useContext(AppContext);
  const {
    sections,
    loadingSections,
    activeSection,
    activeDepartmentId,
    activeDepartment,
    departments,
    skills,
    loadingSkills,
    tasks,
    loadingTasks,
    resources,
    loadingResources,
    dayoffs,
    loadingDayoffs,
    packages,
    loadingPackages,
    shortcuts,
    loadingShortcuts,
    userCategories,
    features,
    featuresContext,
    inactiveUsers,
    users: allUsers,
    tags,
    loadingTags,
    installedAgencies,
  } = appContextState;
  const history = useHistory();
  const refetchShiftTags = useRefetchShiftTags();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { selectedShift: shift, shiftsMap, startDate, endDate, picker, tagsByShiftId } = useSelector(
    ({ selectedShift, usersMap, shiftsMap, startDate, endDate, picker, tagsByShiftId }: InitialStateType) => ({
      selectedShift,
      usersMap,
      shiftsMap,
      startDate,
      endDate,
      picker,
      tagsByShiftId,
    }),
    shallowEqual,
  );
  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  const [form] = Form.useForm();
  const [shiftDay, setShiftDay] = useState<moment.Moment>();
  const [monthDate, setMonthDate] = useState<moment.Moment>(moment());
  const [newStart, setNewStart] = useState<number | null>(null);

  const [userRatingFilter, setUserRatingFilter] = useState(0);
  const [skillFilter, setSkillFilter] = useState('');
  const [attributeFilter, setAttributeFilter] = useState('');
  const [shiftType, setShiftType] = useState<'shift' | 'absence' | 'unavailability' | 'interim'>('shift');
  const [loading, setLoading] = useState<boolean>(false);
  const [originalForm, setOriginalForm] = useState<any>(null);
  const [users, setUsers] = useState<IUserWithInfos[]>([]);
  const [hrPartners, setHrPartners] = useState<any[]>([]);
  const [loadingHrPartners, setLoadingHrPartners] = useState<boolean>(false);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [activeUser, setActiveUser] = useState<IUserWithInfos | null>(null);
  const [isSelectedUserInterim, setIsSelectedUserInterim] = useState(false);
  const [department, setDepartment] = useState<IDepartment | null>(null);
  const [showExtraInfo, setShowExtraInfo] = useState(false);
  const [checkUsersParams, setCheckUsersParams] = useState<{
    start: number;
    end?: number;
    skills: string[];
    section?: string;
    userRecordId?: string;
    attributes?: (string | number)[];
    pause: {
      unpaid?: number;
      paid?: number;
    };
  } | null>(null);
  const [recurrence, setRecurrence] = useState<any>(null);
  const [constraintsHeight, setConstraintsHeight] = useState<number>(0);
  const [createTagName, setCreateTagName] = useState('');
  // AbsoluteYou per-shift PC override
  const [ayUserPcs, setAyUserPcs] = useState<any[]>([]);
  const [ayAccountPcs, setAyAccountPcs] = useState<any[]>([]);
  const [ayPcOverride, setAyPcOverride] = useState<string | undefined>(undefined);

  const isInterimEnabled = isInterimEnabledUtil(features);
  const interimProvider = getInterimProvider(features);
  // The loaded user lists (not the async check-users result), so the sync block and
  // the keep-published question read the same answer for a linked user's plain shift.
  const randstadLinkableUsers = [...allUsers, ...inactiveUsers];
  const { locations: randstadLocations, loading: loadingRandstadLocations } = useRandstadLocations(
    activeDepartmentId!,
    isInterimEnabled && visible,
  );

  // Preselect the Randstad location when the account has exactly one, so the
  // planner doesn't have to pick from a single-option dropdown.
  useEffect(() => {
    if (visible && shiftType === 'interim' && randstadLocations.length === 1 && !form.getFieldValue('randstadLocation')) {
      form.setFieldsValue({ randstadLocation: randstadLocations[0] });
    }
  }, [visible, shiftType, randstadLocations]);

  // The drawer component stays mounted across open/close cycles (only `visible`
  // toggles) and the save-success path closes without running onClose, so reset
  // the pool-talent state on every open to avoid a stale hint or a re-link.
  useEffect(() => {
    if (visible) {
      setSelectedPoolTalent(null);
      setTalentModalVisible(false);
    }
  }, [visible]);

  // DRAWERS
  const [drawerUserIsVisible, setDrawerUserIsVisible] = useState<boolean>(false);
  const [drawerSkillIsVisible, setDrawerSkillIsVisible] = useState<boolean>(false);
  const [drawerTaskIsVisible, setDrawerTaskIsVisible] = useState<boolean>(false);
  const [drawerAttributeIsVisible, setDrawerAttributeIsVisible] = useState(false);

  // MODALS
  const [modalShiftRecurrenceIsVisible, setModalShiftRecurrenceIsVisible] = useState<boolean>(false);
  const [modalCreateTagVisible, setModalCreateTagVisible] = useState(false);

  // Randstad pool talent selected via the "select talent from pool" modal. When
  // set, the talent is linked (find-or-create user) on save and the resulting
  // record id replaces the free shift.
  const [selectedPoolTalent, setSelectedPoolTalent] = useState<RandstadTalent | null>(null);
  const [talentModalVisible, setTalentModalVisible] = useState(false);

  const { windowSize, drawerWidth } = useWindowSize();
  const watchStart = useWatch('start', form);
  const watchEnd = useWatch('end', form);
  const watchUserRecordId = useWatch('userRecordId', form);
  const watchFullDayUnavailability = useWatch(['unavailability', 'fullDay'], form);
  const watchRandstadLocation = useWatch('randstadLocation', form);
  const watchRandstadPositionId = useWatch('randstadPositionId', form);
  const watchHalfDay = useWatch(['dayoff', 'halfDay'], form);

  // Auto-resolve the agency when a worker is assigned to the shift:
  // - free shift → no auto behaviour, the user can pick several agencies
  // - worker managed by exactly ONE agency → pre-select that agency
  // - worker managed by SEVERAL agencies → restrict + leave choice to user
  // - worker not managed by any agency → trim to at most one selection
  useEffect(() => {
    if (!watchUserRecordId || watchUserRecordId === 'open_shift') return;
    if (installedAgencies.length === 0) return;

    const allMaaIds = new Set(installedAgencies.map((a) => a.id));

    const currentAgencyIds: string[] = form.getFieldValue('agencyIds') || [];
    const validCurrent = currentAgencyIds.filter((id) => allMaaIds.has(id));

    const user = users.find((u) => `${u.recordId}` === watchUserRecordId);
    const managedMaaIds = resolveManagedMaaIds(user, installedAgencies);

    if (managedMaaIds.length === 1) {
      if (validCurrent.length !== 1 || validCurrent[0] !== managedMaaIds[0]) {
        form.setFieldsValue({ agencyIds: [managedMaaIds[0]] });
      }
      return;
    }

    if (managedMaaIds.length > 1) {
      const validSelected = validCurrent.find((id) => managedMaaIds.includes(id));
      if (validSelected) {
        if (validCurrent.length !== 1) {
          form.setFieldsValue({ agencyIds: [validSelected] });
        }
      } else if (validCurrent.length > 0) {
        form.setFieldsValue({ agencyIds: [] });
      }
      return;
    }

    if (validCurrent.length > 1) {
      form.setFieldsValue({ agencyIds: [validCurrent[0]] });
    }
  }, [watchUserRecordId, installedAgencies, users, form]);

  // API
  const { createUnavailability, isLoading: unavailabilityLoading } = useUnavailabilityCreate(
    watchUserRecordId,
    () => {
      refetchSchedule();
      onClose();
    },
    (error) => {
      message.error(error?.response?.message);
      setLoading(false);
    },
  );

  const { shiftExtraInfo, isLoading: shiftExtraInfoLoading } = useShiftExtraInfo(shift?.id || '', !!shift?.id);
  const userExtraInfo = [...allUsers, ...inactiveUsers].find((u) => u.mainId === shiftExtraInfo?.createdBy);

  const { checklistInstance } = useGetChecklistByShift(shift?.id, hasFeature(features, FeatureSlug.CHECKLIST));

  // AbsoluteYou: per-shift PC override selector data.
  const isAyShift = !!(hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || activeDepartment?.ay_core);

  useEffect(() => {
    if (!isAyShift || !activeDepartmentId) return;
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/account-pc`, { params: { departmentId: activeDepartmentId } })
      .then(({ data }) => setAyAccountPcs(data || []))
      .catch(() => undefined);
  }, [isAyShift, activeDepartmentId]);

  useEffect(() => {
    if (!isAyShift || !watchUserRecordId || watchUserRecordId === 'open_shift') {
      setAyUserPcs([]);
      setAyPcOverride(undefined);
      return;
    }
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/user/${watchUserRecordId}`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => {
        const pcs = Array.isArray(data?.pcs) ? data.pcs : [];
        setAyUserPcs(pcs);
        const def = pcs.find((p: any) => p.is_default) || pcs[0];
        const existing = shift && (shift as any).ay_pc_override ? String((shift as any).ay_pc_override) : undefined;
        setAyPcOverride(existing || (def ? String(def.pc_id) : undefined));
      })
      .catch(() => {
        setAyUserPcs([]);
        setAyPcOverride(undefined);
      });
  }, [isAyShift, watchUserRecordId, activeDepartmentId, shift?.id, (shift as any)?.ay_pc_override]);

  useEffect(() => {
    if (checklistInstance) {
      form.setFieldsValue({
        checklist: {
          templateId: checklistInstance.checklistTemplateId,
          items: checklistInstance.templateSnapshot,
        },
      });
    }
  }, [checklistInstance]);

  // A new absence opens on the collaborator's contractual day, which is exactly
  // what ticking "Journée complète" used to do by hand. The half-day box stays
  // unticked: it is the user's to tick, nothing ticks it for them.
  //
  // Stops as soon as the times are edited, which is what turns dayoff.fullDay
  // false, so this can never overwrite hours somebody typed.
  useEffect(() => {
    // Only a brand new absence. Never an existing shift being edited, never one
    // being duplicated, and never a work shift someone converts, whose own times
    // are theirs to keep.
    if (shiftType !== 'absence' || shift?.id || shift?.dayoff || !activeUser?.defaultHours) return;
    if (form.getFieldValue(['dayoff', 'fullDay']) === false) return;

    prefillContractualDay();
  }, [shiftType, activeUser?.defaultHours, shift?.id, shift?.dayoff]);

  const onValuesChange = (changedValues: Store, values: Store) => {
    // onValuesChange only fires on user edits, never on setFieldsValue, so this is
    // where we learn the times were changed by hand. The absence no longer spans
    // the day we prefilled, so it is not a "full day" in the sense the HR exports
    // read that flag. The half-day box is deliberately left alone: it is the
    // user's to tick, the hours never move it.
    if (shiftType === 'absence' && (changedValues?.start_time !== undefined || changedValues?.end_time !== undefined)) {
      form.setFieldsValue({ dayoff: { ...form.getFieldValue('dayoff'), fullDay: false } });
    }

    if (changedValues.userRecordId !== undefined) {
      if (!changedValues.userRecordId || changedValues.userRecordId === 'open_shift') {
        setIsSelectedUserInterim(false);
        if (shiftType === 'interim' && !isInterimEnabled) {
          setShiftType('shift');
          form.setFieldsValue({ type: 'shift' });
        }
      } else {
        // A real employee was picked manually: drop any pending pool talent so
        // the manual choice wins.
        setSelectedPoolTalent(null);
        const selectedUser =
          users.find((u) => `${u.recordId}` === changedValues.userRecordId) ||
          [...allUsers, ...inactiveUsers].find((u) => `${u.recordId}` === changedValues.userRecordId);
        const userIsInterim = !!selectedUser?.randstadLocationIds?.length;
        setIsSelectedUserInterim(userIsInterim);
        if (selectedUser?.randstadPositionId) {
          form.setFieldsValue({ randstadPositionId: selectedUser.randstadPositionId });
        }
        if (userIsInterim) {
          setShiftType('interim');
          form.setFieldsValue({ type: 'interim' });
        } else if (shiftType === 'interim') {
          setShiftType('shift');
          form.setFieldsValue({ type: 'shift' });
        }
      }
    }

    // The talent may not belong to a newly picked location, so clear the pending
    // selection when the location changes.
    if (changedValues.randstadLocation !== undefined) {
      setSelectedPoolTalent(null);
    }

    const pickedChangedValues = pick(changedValues, ['skills', 'section', 'userRecordId', 'attributes']);
    if (!isEmpty(pickedChangedValues)) {
      const picked = {
        ...pick(values, ['start', 'end', 'skills', 'section', 'userRecordId', 'attributes', 'pause']),
        ...pickedChangedValues,
      };
      if (!picked.start) {
        picked.start = shiftDay?.unix();
      }
      setCheckUsersParams(picked);
    }
  };

  const onUsersParamsChange = () => {
    const cancelTokenSource = axios.CancelToken.source();
    setLoadingUsers(true);
    setUsers([]);
    const hasUserRecordId = checkUsersParams?.userRecordId && checkUsersParams?.userRecordId !== 'open_shift';

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/get-users`, {
        params: {
          departmentId: activeDepartmentId,
          ...checkUsersParams,
          userRecordId: hasUserRecordId && !watchRandstadLocation ? checkUsersParams?.userRecordId : undefined,
          shiftId: shift?.id,
          pause: checkUsersParams?.pause?.unpaid,
          absence: shiftType == 'absence' ? true : false,
          randstad_location_id: watchRandstadLocation || undefined,
          constraintWarnings: 1,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        const users: IUserWithInfos[] = response.data;
        setUsers(users);
        setLoadingUsers(false);
        if (hasUserRecordId) {
          const user = users.find((x) => x.recordId === checkUsersParams!.userRecordId!);
          if (user) {
            setActiveUser(user);
            const fullUser = [...allUsers, ...inactiveUsers].find((u) => u.recordId === user.recordId);
            const userIsInterim = !!((user as any).randstadLocationIds?.length || fullUser?.randstadLocationIds?.length);
            setIsSelectedUserInterim(userIsInterim);
            const positionId = (user as any).randstadPositionId || fullUser?.randstadPositionId;
            if (positionId && !form.getFieldValue('randstadPositionId')) {
              form.setFieldsValue({ randstadPositionId: positionId });
            }
            if (userIsInterim && form.getFieldValue('type') !== 'absence' && form.getFieldValue('type') !== 'unavailability') {
              setShiftType('interim');
              form.setFieldsValue({ type: 'interim' });
            }
          } else if (watchRandstadLocation) {
            setActiveUser(null);
            form.setFieldsValue({ userRecordId: 'open_shift' });
          }
        } else {
          setActiveUser(null);
        }
      })
      .catch((error) => {
        setLoadingUsers(false);
        console.log(error);
      });

    return () => {
      cancelTokenSource.cancel();
    };
  };

  const getHrPartners = () => {
    const cancelTokenSource = axios.CancelToken.source();
    setLoadingHrPartners(true);
    setHrPartners([]);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/hr-partners`, {
        params: {
          departmentId: activeDepartmentId,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        const hr = response.data;
        setHrPartners(hr);
        setLoadingHrPartners(false);
      })
      .catch((error) => {
        setLoadingHrPartners(false);
        console.log(error);
      });

    return () => {
      cancelTokenSource.cancel();
    };
  };

  const onUsersParamsChangeDebounce = useCallback(debounce(onUsersParamsChange, 200), [
    visible,
    shiftType,
    watchRandstadLocation,
    checkUsersParams?.userRecordId,
    checkUsersParams?.end,
    checkUsersParams?.start,
    checkUsersParams?.skills,
    checkUsersParams?.section,
    checkUsersParams?.attributes,
    checkUsersParams?.pause,
  ]);

  useEffect(() => {
    const departmentId = shift?.departmentId || activeDepartmentId;
    const department = departments.find((department) => department.id === departmentId);
    setDepartment(department || null);
  }, [activeDepartmentId, shift?.departmentId]);

  useEffect(() => {
    if (visible && checkUsersParams) {
      onUsersParamsChangeDebounce();
      return () => {
        onUsersParamsChangeDebounce.cancel();
      };
    }
  }, [
    visible,
    shiftType,
    checkUsersParams?.userRecordId,
    checkUsersParams?.end,
    checkUsersParams?.start,
    checkUsersParams?.skills,
    checkUsersParams?.section,
    checkUsersParams?.attributes,
    onUsersParamsChangeDebounce,
  ]);

  useEffect(() => {
    if (picker !== 'month' || shift || !visible) return;
    form.resetFields();
    const startHour = activeDepartment?.scheduleParams?.default_shift_start_time || 9;
    const endHour = activeDepartment?.scheduleParams?.default_shift_end_time || 17;
    const startTimestamp = monthDate
      .set('hour', startHour || 0)
      .set('minute', 0)
      .format('HH:mm');
    const endTimestamp = monthDate
      .set('hour', endHour || 0)
      .set('minute', 0)
      .format('HH:mm');
    changeStartDate({ hour: activeDepartment?.scheduleParams?.default_shift_start_time || 9, minute: 0 });
    changeEndDate({ hour: activeDepartment?.scheduleParams?.default_shift_end_time || 17, minute: 0 });
    form.setFieldsValue({
      start_time: startTimestamp,
      end_time: endTimestamp,
      start: monthDate
        .set('hour', startHour || 0)
        .set('minute', 0)
        .unix(),
      end: monthDate
        .set('hour', endHour || 0)
        .set('minute', 0)
        .unix(),
    });
  }, [monthDate, visible]);

  useEffect(() => {
    getHrPartners();

    if (!visible || !shift) {
      return;
    }
    setIsSelectedUserInterim(false);
    setShiftType('shift');
    const fieldsValue: any = {
      ...cloneDeep(initialValues),
    };
    // Set fields value
    form.resetFields();
    let shiftDay = moment().startOf('day');

    if (shift) {
      const {
        start,
        end,
        pause,
        section,
        id,
        comment,
        userRecordId,
        homeworking = false,
        hr_code,
        hide,
        count,
        checklist,
      } = shift;

      fieldsValue.homeworking = homeworking;

      if (comment) {
        fieldsValue.comment = comment;
      }

      if (section) {
        fieldsValue.section = section.id;
      } else {
        if (sections.length == 1 && !shift.id) {
          fieldsValue.section = sections[0].id;
        }
      }

      if (start) {
        const startMoment = moment.unix(start);
        fieldsValue.start = start;
        fieldsValue.start_time = startMoment.format('HH:mm');
        setNewStart(start);
        shiftDay = startMoment.startOf('day');
      } else if (shift.timestamp) {
        shiftDay = moment(shift.timestamp).startOf('day');
      }

      if (end) {
        const endMoment = moment.unix(end);
        fieldsValue.end = end;
        fieldsValue.end_time = endMoment.format('HH:mm');
      }

      if (userRecordId) {
        fieldsValue.userRecordId = userRecordId;
      } else if (userRecordId === null) {
        fieldsValue.userRecordId = 'open_shift';
      }

      if (shift.dayoff) {
        setShiftType('absence');
        fieldsValue.type = 'absence';
        fieldsValue.dayoff = pick(shift.dayoff, ['paid', 'fullDay', 'dayOffType', 'halfDay']);
        // Absences predating the checkbox come back with halfDay null, meaning
        // nobody has ruled on them. Show what the counter currently does with them
        // rather than an empty box, and leave it open to correction.
        if (shift.dayoff.halfDay === null || shift.dayoff.halfDay === undefined) {
          const shiftUser = [...allUsers, ...inactiveUsers].find((u) => `${u.recordId}` === `${userRecordId}`);
          fieldsValue.dayoff.halfDay = isHalfDayByDefault(
            start && end ? (end - start) / 3600 : 0,
            referenceDayHoursOf(shiftUser?.defaultHours),
          );
        }
      } else {
        setShiftType('shift');
        fieldsValue.type = 'shift';

        if (pause?.unpaid) {
          const _minutes = moment.duration(pause!.unpaid, 'seconds').asMinutes();
          const minutes = _minutes % 60;
          const hours = Math.trunc(_minutes / 60);
          fieldsValue.pause.unpaid_time = `${hours.toString().padStart(2, '0')}h${minutes.toString().padStart(2, '0')}`;
          fieldsValue.pause.unpaid = pause.unpaid;
        }

        if (pause?.paid) {
          const _minutes = moment.duration(pause!.paid, 'seconds').asMinutes();
          const minutes = _minutes % 60;
          const hours = Math.trunc(_minutes / 60);
          fieldsValue.pause.paid_time = `${hours.toString().padStart(2, '0')}h${minutes.toString().padStart(2, '0')}`;
          fieldsValue.pause.paid = pause.paid;
        }

        if (shift.tasks && shift.tasks.length > 0) {
          fieldsValue.tasks = shift.tasks;
        } else {
          fieldsValue.tasks = [];
        }

        if (shift.skills && shift.skills.length > 0) {
          fieldsValue.skills = shift.skills.map((skill) => {
            return skill.id;
          });
        } else {
          fieldsValue.skills = [];
        }

        if (shift.attributes && shift.attributes.length > 0) {
          fieldsValue.attributes = shift.attributes.map((attribut) => {
            return attribut.id;
          });
        } else {
          fieldsValue.attributes = [];
        }

        if (tagsByShiftId[shift.id!] && tagsByShiftId[shift.id!].length > 0) {
          fieldsValue.tagIds = tagsByShiftId[shift.id!].map((t) => t.id);
        } else {
          fieldsValue.tagIds = [];
        }

        // Outsource agencies attached to this shift via shyfts_agencies (new
        // mechanism replacing the legacy "tag a shift with an agency tag").
        fieldsValue.agencyIds = Array.isArray((shift as any).agencyIds)
          ? ((shift as any).agencyIds as string[])
          : [];

        if (shift.package) {
          fieldsValue.packageId = [`${shift.package.id}`];
        }

        if (hr_code) {
          fieldsValue.hr_code = hr_code;
        }

        if (checklist) {
          fieldsValue.checklist = checklist;
        }
      }

      if (hide) {
        fieldsValue.hide = hide;
      }

      if (shift.randstadLocation) {
        fieldsValue.randstadLocation = shift.randstadLocation;
        setIsSelectedUserInterim(true);
        if (!shift.dayoff) {
          setShiftType('interim');
          fieldsValue.type = 'interim';
        }
      }

      if (shift.randstadPositionId) {
        fieldsValue.randstadPositionId = shift.randstadPositionId;
      }

      form.setFieldsValue(fieldsValue);
      const picked = pick(fieldsValue, ['start', 'end', 'skills', 'section', 'userRecordId', 'pause']);
      if (!picked.start) {
        picked.start = shift?.start ? moment.unix(shift.start!).startOf('day').unix() : shift?.timestamp;
      }
      setCheckUsersParams(picked);
      setOriginalForm(fieldsValue);
      if (!id) {
        didChangeDate();
      }
    }
    setShiftDay(shiftDay);
    setRecurrence(null);
    // eslint-disable-next-line
  }, [visible, shift, sections]);

  const updateCheckUsersParams = () => {
    const fieldsValue = form.getFieldsValue();
    const picked = pick(fieldsValue, ['start', 'end', 'skills', 'section', 'userRecordId', 'attributes', 'pause']);
    setCheckUsersParams(picked);
  };

  const changeStartDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    const startTimestamp = moment(shiftDay)
      .set('hour', hour || 0)
      .set('minute', minute || 0)
      .unix();
    form.setFieldsValue({
      start: startTimestamp,
    });
    setNewStart(hour ? startTimestamp : null);
    const endDate = form.getFieldValue('end');
    if (endDate) {
      const endMoment = moment.unix(endDate);
      let endTimestamp = moment(shiftDay).set('hour', endMoment.hours()).set('minute', endMoment.minutes()).unix();
      if (endTimestamp < startTimestamp) {
        endTimestamp = moment.unix(endTimestamp).add(1, 'day').unix();
      }
      form.setFieldsValue({
        end: endTimestamp,
      });
      setCheckUsersParams({
        skills: [],
        ...checkUsersParams,
        start: startTimestamp || (shift?.start ? moment.unix(shift!.start!).startOf('day').unix() : shift!.timestamp!),
        end: endTimestamp,
        pause: form.getFieldValue('pause'),
      });
    } else {
      setCheckUsersParams({
        skills: [],
        ...checkUsersParams,
        start: startTimestamp || (shift?.start ? moment.unix(shift!.start!).startOf('day').unix() : shift!.timestamp!),
        pause: form.getFieldValue('pause'),
      });
    }

    if (shiftType === 'shift') {
      didChangeDate();
    }
  };

  const changeEndDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    let endValue = null;
    const startDate = form.getFieldValue('start');
    if (!isNullOrUndefined(hour)) {
      let endTimestamp = moment(shiftDay)
        .set('hour', hour || 0)
        .set('minute', minute || 0)
        .unix();
      if (startDate && endTimestamp < startDate) {
        endTimestamp = moment.unix(endTimestamp).add(1, 'day').unix();
      }
      endValue = endTimestamp;
    }

    setCheckUsersParams({
      skills: [],
      ...checkUsersParams,
      start: startDate,
      end: endValue || undefined,
      pause: form.getFieldValue('pause'),
    });

    form.setFieldsValue({
      end: endValue,
    });

    if (shiftType === 'shift') {
      didChangeDate();
    }
  };

  const didChangeDate = () => {
    if (department?.scheduleParams?.pauseAuto) {
      const { pauses } = department?.scheduleParams;
      const startDate = form.getFieldValue('start');
      const endDate = form.getFieldValue('end');
      const duration = endDate - startDate;

      const sortedPauses = pauses?.filter((x) => duration >= x.from).sort((a, b) => b.from - a.from);

      if (sortedPauses?.length) {
        const greatestPause = sortedPauses[0];
        const paid = greatestPause?.paid ? greatestPause.duration : 0;
        const unpaid = !greatestPause?.paid ? greatestPause.duration : 0;

        if (shiftType === 'shift') {
          if (!form.getFieldValue(['pause', 'paid_time']) || !form.getFieldValue(['pause', 'unpaid_time'])) {
            form.setFieldsValue({
              pause: {
                paid,
                unpaid,
                paid_time: paid ? moment.unix(paid).format('HH:mm') : null,
                unpaid_time: unpaid ? moment.unix(unpaid).format('HH:mm') : null,
              },
            });
          }
        } else {
          if (unpaid) {
            const endDate = moment.unix(form.getFieldValue('end')).subtract(unpaid, 'seconds');
            form.setFieldsValue({
              end_time: endDate.format('HH:mm'),
            });
            changeEndDate({
              hour: endDate.hour(),
              minute: endDate.minute(),
            });
          }
        }
      } else {
        form.setFieldsValue({
          pause: {
            paid: 0,
            unpaid: 0,
            paid_time: null,
            unpaid_time: null,
          },
        });
      }
      updateCheckUsersParams();
    }
  };

  const changePaidPauseDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    const pause = form.getFieldValue('pause');
    if (isNullOrUndefined(hour)) {
      pause.paid = 0;
    } else {
      pause.paid = moment
        .duration(0)
        .add(hour || 0, 'hour')
        .add(minute || 0, 'minute')
        .asSeconds();
    }
    form.setFieldsValue({
      pause,
    });
  };

  const changeUnpaidPauseDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    const pause = form.getFieldValue('pause');
    if (isNullOrUndefined(hour)) {
      pause.unpaid = 0;
    } else {
      pause.unpaid = moment
        .duration(0)
        .add(hour || 0, 'hour')
        .add(minute || 0, 'minute')
        .asSeconds();
    }
    form.setFieldsValue({
      pause,
    });
    updateCheckUsersParams();
  };

  const changeShortcut = (value: string) => {
    if (value) {
      const shortcut = shortcuts.find((x) => x.id === value);
      if (shortcut) {
        const { starthour, startmin, endhour, endmin } = shortcut;
        form.setFieldsValue({
          start_time: `${starthour?.toString().padStart(2, '0')}:${startmin?.toString().padStart(2, '0')}`,
        });
        changeStartDate({ hour: shortcut.starthour || null, minute: shortcut.startmin || null });
        form.setFieldsValue({
          end_time: `${endhour?.toString().padStart(2, '0')}:${endmin?.toString().padStart(2, '0')}`,
        });
        if (shortcut?.endhour == 0 || shortcut.endmin == 0) {
          changeEndDate({ hour: shortcut.endhour as number, minute: shortcut.endmin as number });
        } else {
          changeEndDate({ hour: shortcut.endhour || null, minute: shortcut.endmin || null });
        }

        const paid = shortcut.break_paid || 0;
        const unpaid = shortcut.break_unpaid || 0;
        form.setFieldsValue({
          pause: {
            ...form.getFieldValue('pause'),
            paid,
            unpaid,
            paid_time: paid ? moment.utc(paid * 1000).format('HH:mm') : null,
            unpaid_time: unpaid ? moment.utc(unpaid * 1000).format('HH:mm') : null,
          },
        });
      }
    }
    if (shiftType === 'absence') {
      didChangeDate();
    }
  };

  const onFinish = async (values: Store) => {
    setLoading(true);
    if (values.userRecordId == 'open_shift') {
      values.userRecordId = 0;
    }
    if (values.type === 'interim') {
      values.type = 'shift';
    }
    // Ask before anything is written: linking a pool talent creates a Shyfter user, and the
    // AbsoluteYou override and the replacement open shift are both saved further down. The
    // difference is recomputed here because `diffs` does not exist yet; it builds a new object
    // and mutates neither side. A just-picked talent still reads as userRecordId 0 at this
    // point, which differs from the original assignee exactly when the resolved id would.
    let keepPublished = false;
    if (
      shift?.id &&
      !isEmpty(difference({ ...values }, { ...originalForm })) &&
      isRandstadPublishedShift(shift, features, randstadLinkableUsers)
    ) {
      const choice = await confirmRandstadPublishedShiftEdit(interimProvider);
      if (choice === 'cancel') {
        setLoading(false);
        return;
      }
      if (choice === 'delete') {
        setLoading(false);
        onWantToDeleteShift();
        return;
      }
      keepPublished = true;
    }
    // Link the selected Randstad pool talent (find-or-create user) before
    // computing diffs so the resolved record id lands in both the create body
    // (values) and the edit payload (diffs).
    if (selectedPoolTalent) {
      try {
        const { recordId } = await linkRandstadTalent(selectedPoolTalent.id);
        values.userRecordId = recordId;
        // The talent is now linked and consumed — clear it so a reopened
        // drawer doesn't show the stale hint or re-link on the next save.
        setSelectedPoolTalent(null);
      } catch (e) {
        // The v4 `api` wrapper attaches the HTTP status directly on the error
        // (error.status), not under error.response. A 404 means the talent left
        // the pool store; anything else is a generic failure.
        const status = (e as { status?: number })?.status;
        message.error(status === 404 ? t('interim.talent-link-failed') : t('GLOBAL.AN_ERROR_OCCURRED'));
        setLoading(false);
        return;
      }
    }
    const diffs = difference({ ...values }, { ...originalForm });

    let shiftResponse;

    try {
      if (shift && shift.id) {
        // AbsoluteYou: persist the per-shift PC override first, independent of form
        // diffs (the PC selector is not a form field, so it wouldn't trigger a save).
        const ayDefaultPc = (() => {
          const d = ayUserPcs.find((p: any) => p.is_default) || ayUserPcs[0];
          return d ? String(d.pc_id) : undefined;
        })();
        const ayCurrentEffective = (shift as any).ay_pc_override
          ? String((shift as any).ay_pc_override)
          : ayDefaultPc;
        if (isAyShift && ayUserPcs.length > 1 && ayPcOverride && ayPcOverride !== ayCurrentEffective) {
          try {
            await axios.post(
              `${process.env.REACT_APP_API_URL}/v3/ay/shift-pc`,
              {},
              {
                params: {
                  departmentId: shift.departmentId || activeDepartmentId,
                  shiftId: shift.id,
                  pc_id: ayPcOverride ?? '',
                },
              },
            );
            hoursDispatch({ type: 'TRIGGER_AY_PC_REFRESH' });
          } catch (e) {
            // best effort; the shift itself is still saved below
          }
        }
        if (!isEmpty(diffs)) {
          if (diffs.type === 'shift') {
            diffs.dayoff = null;
          }

          if (diffs.type === 'absence') {
            let error = false;
            do {
              error = false;
              const wantToCreateOpenShift = await new Promise((resolve) => {
                Modal.confirm({
                  title: t('SCHEDULE.MODAL_FREE_SHIFT_CREATION.TITLE'),
                  content: (
                    <React.Fragment>
                      <h1>{t('SCHEDULE.MODAL_FREE_SHIFT_CREATION.SUBTITLE')}</h1>
                      <p>{t('SCHEDULE.MODAL_FREE_SHIFT_CREATION.DESCRIPTION')}</p>
                    </React.Fragment>
                  ),
                  onOk: () => {
                    resolve(true);
                  },
                  onCancel: () => {
                    resolve(false);
                  },
                  cancelText: t('GLOBAL.NO'),
                  okText: t('GLOBAL.YES'),
                });
              });

              if (wantToCreateOpenShift) {
                try {
                  shiftResponse = await axios.post(
                    `${process.env.REACT_APP_API_URL}/v3/shifts`,
                    {
                      ...removeUnnecessaryProperties(originalForm),
                      dayoff: null,
                      departmentId: activeDepartmentId,
                      userRecordId: null,
                    },
                    {
                      params: {
                        picker: picker == 'services' ? 'week' : picker,
                        startDate: startDate.unix(),
                        endDate: endDate.unix(),
                        departmentId: activeDepartmentId,
                        sectionId: null,
                      },
                    },
                  );
                } catch (err) {
                  error = true;
                  message.error(t('SCHEDULE.MODAL_FREE_SHIFT_CREATION.CREATION_ERROR'));
                  console.error(err);
                }
              }
            } while (error);
          }

          if (diffs.skills) {
            diffs.skills = values.skills;
          }

          if (diffs.tasks) {
            diffs.tasks = values.tasks;
          }

          if (diffs.checklist) {
            diffs.checklist = values.checklist;
          }

          if (diffs.pause) {
            const pauseActuallyChanged =
              values.pause?.paid !== originalForm?.pause?.paid ||
              values.pause?.unpaid !== originalForm?.pause?.unpaid;
            if (pauseActuallyChanged) {
              diffs.pause = values.pause;
            } else {
              delete diffs.pause;
            }
          }

          if (diffs.attributes) {
            diffs.attributes = values.attributes;
          }

          if (diffs.dayoff) {
            diffs.dayoff = values.dayoff;
          }

          if (diffs.homeworking) {
            diffs.homeworking = values.homeworking || false;
          }

          if (diffs.tagIds) {
            diffs.tagIds = values.tagIds || false;
          }

          if ('agencyIds' in diffs) {
            diffs.agencyIds = Array.isArray(values.agencyIds) ? values.agencyIds : [];
          }

          if (Object.keys(diffs).includes('hr_code')) {
            if (diffs.hr_code === undefined) {
              diffs.hr_code = null;
            }
          }

          if (Object.keys(diffs).includes('randstadLocation')) {
            if (diffs.randstadLocation === undefined) {
              diffs.randstadLocation = null;
            }
          }

          if (Object.keys(diffs).includes('randstadPositionId')) {
            if (diffs.randstadPositionId === undefined) {
              diffs.randstadPositionId = null;
            }
          }

          shiftResponse = await axios.patch(
            `${process.env.REACT_APP_API_URL}/v3/shifts/${shift.id}`,
            {
              ...removeUnnecessaryProperties(diffs),
              ...(keepPublished ? { approved: true } : {}),
              departmentId: shift.departmentId,
              acceptWarnings: false,
            },
            {
              params: {
                picker: picker == 'services' ? 'week' : picker,
                startDate: startDate.unix(),
                endDate: endDate.unix(),
                departmentId: activeDepartmentId,
                sectionId: activeSection,
              },
            },
          );
        } else {
          setVisible(false);
          setLoading(false);
          return;
        }
      } else {
        if (diffs.type === 'unavailability') {
          handleUnavailabilityRequest(values);
          return;
        }

        if (values.packageId || values.packageIds) {
          values.start = shiftDay?.unix();
        }

        shiftResponse = await axios.post(
          `${process.env.REACT_APP_API_URL}/v3/shifts`,
          {
            ...removeUnnecessaryProperties(values),
            departmentId: activeDepartmentId,
            acceptWarnings: recurrence ? undefined : false,
            ay_pc_override: isAyShift && ayUserPcs.length > 1 ? ayPcOverride ?? null : undefined,
            recurrence: recurrence
              ? {
                  ...recurrence,
                  end: recurrence?.end ? recurrence.end.unix() : undefined,
                }
              : undefined,
          },
          {
            params: {
              picker: picker == 'services' ? 'week' : picker,
              startDate: startDate.unix(),
              endDate: endDate.unix(),
              departmentId: activeDepartmentId,
              sectionId: activeSection,
            },
          },
        );
      }

      if (shiftResponse) {
        notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(shiftResponse.data));
        const occurrenceErrors = shiftResponse?.data?.occurrenceErrors;
        if (occurrenceErrors && typeof occurrenceErrors === 'object' && Object.keys(occurrenceErrors).length) {
          message.warning(
            t('SHIFTS.MESSAGE_X_OCCURRENCE(S)_REJECTED', {
              count: Object.keys(occurrenceErrors).length,
              dates: Object.keys(occurrenceErrors).join(', '),
            }),
          );
        }
        if (shiftResponse?.data?.occurrence) {
          if (shift?.id) {
            const { shiftsModified = 0, shiftsTotal = 0 } = shiftResponse?.data?.message;
            message.success(t('SHIFTS.MESSAGE_X_SHIFT(S)_UPDATED', { count: shiftsModified, total: shiftsTotal }));
          } else {
            const { shiftsCreated = 0, shiftsTotal = 0, shiftsExists = 0 } = shiftResponse?.data?.message;
            message.success(`
              ${t('SHIFTS.MESSAGE_X_SHIFT(S)_CREATED', { count: shiftsCreated, total: shiftsTotal })}
              ${shiftsExists ? t('SHIFTS.MESSAGE_X_SHIFT(S)_ALREADY_EXISTING', { count: shiftsExists }) : ''}
            `);
          }
        }

        refetchShiftTags(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));
        updateShiftsAndContextWithShiftResponse(hoursDispatch, shiftResponse, {
          department: activeDepartment!,
          picker: picker == 'services' ? 'week' : picker,
          startDate,
          endDate,
          activeSection,
          skills,
          userStatus: userCategories,
        });
        // AbsoluteYou: the saved shift comes back without the effective PC merged
        // in (that is a dedicated AY fetch), so re-run the planning's AY refresh to
        // show the PC badge on the new/updated shift without a manual reload.
        if (activeDepartment?.ay_core) {
          hoursDispatch({ type: 'TRIGGER_AY_PC_REFRESH' });
        }
        setLoading(false);
        setVisible(false);
      } else {
        throw new Error('No response');
      }
    } catch (error) {
      if (error?.response?.status === 409) {
        const occurrenceEntries: [string, any][] = [
          ...Object.entries(error.response?.data?.occurrenceErrors ?? {}),
          ...Object.entries(error.response?.data?.occurrenceWarnings ?? {}),
        ];
        const occurrenceRows = occurrenceEntries.flatMap(([, rows]) => (Array.isArray(rows) ? rows : []));
        const constraints = occurrenceEntries.length
          ? splitConstraintRows(occurrenceRows)
          : extractValidationErrorsFromResponseData(error.response?.data);
        const modalContent = occurrenceEntries.length ? (
          <ul>
            {occurrenceEntries.map(([date, rows]: [string, any], index) => (
              <li key={`occurrence_${date}_${index}`}>
                <div>{moment(date).format('L')}</div>
                {Array.isArray(rows) ? <Constraints message={rows} /> : <span>{rows?.message}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <Constraints message={allConstraints(constraints)} />
        );
        const forceable = isForceableConstraints(constraints);
        if (forceable) {
          Modal.confirm({
            className: 'modal-constraints',
            title: t('SCHEDULE.CONSTRAINTS.TITLE'),
            icon: null,
            content: modalContent,
            cancelText: t('GLOBAL.CANCEL'),
            okText: t('GLOBAL.SAVE'),
            onOk: withForceConfirmation(t, allConstraints(constraints).length, () => {
              axios({
                method: error.response.config.method,
                url: error.response.config.url,
                data: {
                  ...JSON.parse(error.response.config.data),
                  force: true,
                  acceptWarnings: true,
                },
                params: {
                  picker: picker == 'services' ? 'week' : picker,
                  startDate: startDate.unix(),
                  endDate: endDate.unix(),
                  departmentId: activeDepartmentId,
                  sectionId: activeSection,
                },
              })
                .then((response) => {
                  updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
                    department: activeDepartment!,
                    picker: picker == 'services' ? 'week' : picker,
                    startDate,
                    endDate,
                    activeSection,
                    skills,
                    userStatus: userCategories,
                  });
                  if (activeDepartment?.ay_core) {
                    hoursDispatch({ type: 'TRIGGER_AY_PC_REFRESH' });
                  }
                  setLoading(false);
                  setVisible(false);
                })
                .catch((err) => {
                  if (err?.response?.status === 409) {
                    const retryConstraints = extractValidationErrorsFromResponseData(err.response?.data);
                    Modal.info({
                      className: 'modal-constraints',
                      title: t('SCHEDULE.CONSTRAINTS.TITLE'),
                      icon: null,
                      content: <Constraints message={allConstraints(retryConstraints)} />,
                      okText: t('GLOBAL.OK'),
                      okType: 'default',
                    });
                  }
                  console.error(err);
                  setLoading(false);
                });
            }),
            onCancel: () => {
              setLoading(false);
            },
          });
        } else {
          Modal.info({
            className: 'modal-constraints',
            title: t('SCHEDULE.CONSTRAINTS.TITLE'),
            icon: null,
            content: modalContent,
            okText: t('GLOBAL.OK'),
            okType: 'default',
            onOk: () => {
              setLoading(false);
            },
          });
        }
      } else {
        if (error?.response?.status === 422) {
          message.error(error?.response?.data?.message);
        }
        setLoading(false);
      }
      console.error(error);
    }
  };

  const handleUnavailabilityRequest = (values: any) => {
    const fullDay = values.unavailability.fullDay;

    createUnavailability({
      type: 'UNAVAILABILITY',
      fullDay: fullDay,
      startHour: !fullDay ? moment.unix(values?.start)?.format('HH:mm') : undefined,
      endHour: !fullDay ? moment.unix(values?.end)?.format('HH:mm') : undefined,
      days: [shiftDay!.format('YYYY-MM-DD')],
    });
  };

  const refetchSchedule = async () => {
    const data = await client.fetchQuery({
      queryKey: ['get-schedule', activeDepartment?.id, activeSection, startDate, endDate, picker],
      queryFn: () => getSchedule(activeSection, startDate.unix(), endDate.unix(), picker),
    });

    updateShiftsAndContextWithShiftResponse(
      hoursDispatch,
      { data },
      {
        department: activeDepartment!,
        picker,
        startDate,
        endDate,
        activeSection,
        skills,
        userStatus: userCategories,
      },
    );
  };

  const onClose = () => {
    hoursDispatch({
      type: 'SET_SELECTED_SHIFT',
      payload: null,
    });
    setVisible(false);
    setLoading(false);
    setAttributeFilter('');
    setShowExtraInfo(false);
    setUserRatingFilter(0);
    setIsSelectedUserInterim(false);
    setShiftType('shift');
    setSelectedPoolTalent(null);
    setTalentModalVisible(false);
  };

  /**
   * Sets the absence to the collaborator's contractual day: department start hour,
   * plus their daily hours. Also marks it as a full day, which is what
   * shyfts_dayoff.fullday means downstream (the HR absences report and the France
   * pay sheet read it as "start and end come from the contractual day").
   */
  const prefillContractualDay = () => {
    if (!activeUser?.defaultHours) return;

    const startHour = activeDepartment?.scheduleParams?.default_shift_start_time || 0;
    const startTimestamp = moment(shiftDay).set('hour', startHour).set('minute', 0);
    const endTimestamp = moment(startTimestamp).add(activeUser.defaultHours, 'second');

    form.setFieldsValue({
      start_time: `${startHour.toString().padStart(2, '0')}:00`,
      end_time: `${endTimestamp.hours().toString().padStart(2, '0')}:${endTimestamp
        .minutes()
        .toString()
        .padStart(2, '0')}`,
      dayoff: {
        ...form.getFieldValue('dayoff'),
        fullDay: true,
        halfDay: false,
      },
    });
    changeStartDate({ hour: startHour, minute: 0 });
    changeEndDate({ hour: endTimestamp.hours(), minute: endTimestamp.minutes() });
  };

  const onShiftTypeChange = (e: RadioChangeEvent) => {
    const shiftType = e.target.value;
    setShiftType(shiftType);
    if (shiftType !== 'interim') {
      form.setFieldsValue({ randstadLocation: undefined, randstadPositionId: undefined });
      setSelectedPoolTalent(null);
    }
    if (shiftType === 'absence') {
      const unpaidPause = form.getFieldValue(['pause', 'unpaid']);
      if (unpaidPause) {
        const endDate = moment.unix(form.getFieldValue('end')).subtract(unpaidPause, 'seconds');
        form.setFieldsValue({
          end_time: endDate.format('HH:mm'),
        });
        changeEndDate({
          hour: endDate.hour(),
          minute: endDate.minute(),
        });
      }

    }

    if (shiftType === 'shift' || shiftType === 'interim') {
      const unpaidPause = form.getFieldValue(['pause', 'unpaid']);
      if (unpaidPause) {
        const endDate = moment.unix(form.getFieldValue('end')).add(unpaidPause, 'seconds');
        form.setFieldsValue({
          end_time: endDate.format('HH:mm'),
        });
        changeEndDate({
          hour: endDate.hour(),
          minute: endDate.minute(),
        });
      }
    }
  };

  const onUserSave = (user: IUser) => {
    const usersCopy = [...users];
    usersCopy.push(user);
    const usersCopySorted = usersCopy.sort((a, b) => {
      if (a.lastname) {
        if (b.lastname) {
          if (a.lastname.toLowerCase() < b.lastname.toLowerCase()) {
            return -1;
          }
          if (a.lastname.toLowerCase() > b.lastname.toLowerCase()) {
            return 1;
          }
          return 0;
        }
        return 1;
      }
      return 0;
    });

    appContextDispatch({
      type: 'SET_USERS',
      payload: usersCopySorted,
    });
    onUsersParamsChange();
    form.setFieldsValue({
      userRecordId: user.recordId,
    });
  };

  const onSkillSave = (skill: ISkill) => {
    const skillsCopy = [...skills];
    skillsCopy.push(skill);
    const skillsCopySorted = skillsCopy.sort((a, b) => {
      if (a.name!.toLowerCase() < b.name!.toLowerCase()) {
        return -1;
      }
      if (a.name!.toLowerCase() > b.name!.toLowerCase()) {
        return 1;
      }
      return 0;
    });

    appContextDispatch({
      type: 'SET_SKILLS',
      payload: skillsCopySorted,
    });
    onUsersParamsChange();
    const selectedSkills = form.getFieldValue('skills');
    form.setFieldsValue({
      skills: [...selectedSkills, skill.id],
    });
  };

  const onTaskSave = (task: ITask) => {
    const tasksCopy = [...tasks];
    tasksCopy.push(task);
    const tasksCopySorted = tasksCopy.sort((a, b) => {
      if (a.name!.toLowerCase() < b.name!.toLowerCase()) {
        return -1;
      }
      if (a.name!.toLowerCase() > b.name!.toLowerCase()) {
        return 1;
      }
      return 0;
    });
    appContextDispatch({
      type: 'SET_TASKS',
      payload: tasksCopySorted,
    });
  };

  const onWantToDeleteShift = () => {
    setVisible(false);
    hoursDispatch({
      type: 'SET_SHIFT_IDS_TO_DELETE',
      payload: [shift!.id!],
    });
  };

  const onChangeDayoffType = (value: SelectValue) => {
    const dayoff = dayoffs.find((x) => x.id == value);
    if (dayoff) {
      form.setFieldsValue({
        hide: dayoff.not_counted,
      });
    }
  };

  const onRemoveSkill = (skillId: string) => {
    const fields = form.getFieldsValue();
    form.setFieldsValue({
      ...fields,
      skills: fields.skills.filter((id) => id !== skillId),
    });
  };

  const onRemoveAttribute = (attributeId: string) => {
    const fields = form.getFieldsValue();
    form.setFieldsValue({
      ...fields,
      attributes: fields.attributes.filter((id) => id !== attributeId),
    });
    updateCheckUsersParams();
  };

  return (
    <Drawer
      getContainer={false}
      forceRender={true}
      maskClosable
      title={shift && shift.id ? t('SHIFTS.UPDATE_SHIFT') : t('SHIFTS.SHIFT_CREATION')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form
        form={form}
        layout="vertical"
        size="large"
        onFinish={onFinish}
        initialValues={initialValues}
        scrollToFirstError={true}
        onValuesChange={onValuesChange}
        style={{ paddingBottom: constraintsHeight + 20 }}
      >
        {shiftExtraInfo && (
          <div className={'extra-info-wrapper'}>
            <div className={'extra-info-header-wrapper'} onClick={() => setShowExtraInfo((prev) => !prev)}>
              <h4 className={'title'}>{t('schedule.shift-drawer.shift-info-title')}</h4>
              <i className={`icon-down-dir ${showExtraInfo ? 'expand' : ''}`} />
            </div>
            <div className={`shyft-info-wrapper ${showExtraInfo ? 'show' : ''}`}>
              <span>
                <span className={'extra-info-field'}>{t('GLOBAL.CREATED_AT')}:</span>{' '}
                {convertUtcToTimezoneDateAndTime(shiftExtraInfo.createdAt, activeDepartment, 'L HH:mm')}
              </span>
              {!moment(shiftExtraInfo.createdAt).isSame(moment(shiftExtraInfo.updatedAt)) && (
                <span>
                  <span className={'extra-info-field'}>{t('GLOBAL.UPDATED_AT')}:</span>{' '}
                  {convertUtcToTimezoneDateAndTime(shiftExtraInfo.updatedAt, activeDepartment, 'L HH:mm')}
                </span>
              )}
              <span>
                <span className={'extra-info-field'}>{t('GLOBAL.CREATED_BY')}:</span>{' '}
                <span
                  className={userExtraInfo ? 'clickable' : ''}
                  onClick={() => userExtraInfo && history.push(`/app/team/collaborators/${userExtraInfo.recordId}`)}
                >
                  {userExtraInfo ? userExtraInfo.displayName : t('general.unknown')}
                </span>
              </span>
              {shiftExtraInfo?.contracts.length !== 0 && activeDepartment?.access?.documents && shift?.resource?.id && (
                <span>
                  <span className={'extra-info-field'}>{t('GLOBAL.CONTRACTS')}:</span>{' '}
                  <ul className={'contracts-list'}>
                    {shiftExtraInfo?.contracts?.map(({ id, sent, signed }) => (
                      <li key={id}>
                        <span
                          className={'clickable'}
                          onClick={() => history.push(`/app/documents/contracts/all?q=${id}&page=1&per_page=10`)}
                        >
                          {id}
                        </span>
                        {': '}
                        <span className={`status-tag ${sent ? (signed ? 'signed' : 'not-signed') : 'not-approved'}`}>
                          {t(
                            sent
                              ? signed
                                ? 'schedule.shift-drawer.extra-info.signed'
                                : 'schedule.shift-drawer.extra-info.not-signed'
                              : 'schedule.shift-drawer.extra-info.not-approved',
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </span>
              )}
              {shiftExtraInfo?.dimonaIds.length !== 0 &&
                activeDepartment?.access?.dimona &&
                activeDepartment?.params?.dimona &&
                shift?.resource?.id && (
                  <span>
                    <span className={'extra-info-field'}>Dimona:</span>{' '}
                    <ul>
                      {shiftExtraInfo?.dimonaIds.map((id) => (
                        <li
                          key={id}
                          className={'clickable'}
                          onClick={() => history.push(`/app/documents/dimona/statement?search=${id}`)}
                        >
                          {id}
                        </li>
                      ))}
                    </ul>
                  </span>
                )}
            </div>
          </div>
        )}
        {shift?.id && isRandstadShift(shift, features, randstadLinkableUsers) && (
          <RandstadSyncStatus shiftId={shift.id} published={!!shift?.approved} />
        )}
        {!!activeDepartment?.up_core &&
          shift &&
          shift.id &&
          shift.resource?.id &&
          !isRandstadShift(shift, features, randstadLinkableUsers) && (
            <UpdateProSyncStatus shiftId={shift.id} published={!!(shiftsMap.get(shift.id) ?? shift).approved} />
          )}
        <Form.Item name="type">
          <Radio.Group buttonStyle="solid" className="light block" onChange={onShiftTypeChange}>
            {!isSelectedUserInterim && <Radio.Button value="shift">{t('GLOBAL.SHIFT')}</Radio.Button>}
            {watchUserRecordId !== 'open_shift' && !isSelectedUserInterim && (
              <Radio.Button value="absence">{t('GLOBAL.ABSENCE')}</Radio.Button>
            )}
            {watchUserRecordId !== 'open_shift' &&
              !shift?.id &&
              !isSelectedUserInterim &&
              !hasPack(featuresContext, PackSlug.OUTSOURCE) && (
              <Radio.Button value="unavailability">{t('GLOBAL.UNAVAILABILITY')}</Radio.Button>
            )}
            {isInterimEnabled && (isSelectedUserInterim || watchUserRecordId === 'open_shift') && (
              <Radio.Button value="interim">{t('interim.tab')}</Radio.Button>
            )}
          </Radio.Group>
        </Form.Item>
        {(shiftType === 'shift' || shiftType === 'interim') && (
          <React.Fragment>
            {shiftType === 'interim' && (
              <>
                <Form.Item
                  label={t(`${interimProvider}.location`)}
                  name="randstadLocation"
                  rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
                >
                  <Select
                    getPopupContainer={(trigger) => trigger}
                    showSearch
                    placeholder={t('interim.location-placeholder')}
                    optionFilterProp="children"
                    loading={loadingRandstadLocations}
                    disabled={loadingRandstadLocations}
                    allowClear={true}
                    filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                  >
                    {randstadLocations.map((location) => (
                      <Option key={`randstad_loc_${location}`} value={location} title={location}>
                        {location}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
                <PositionSelect name="randstadPositionId" required />
                {watchRandstadLocation &&
                  (() => {
                    if (selectedPoolTalent) {
                      return (
                        <Form.Item>
                          <Tag
                            closable
                            onClose={() => setSelectedPoolTalent(null)}
                            color="blue"
                            style={{ whiteSpace: 'normal', padding: '4px 8px' }}
                          >
                            {t('interim.talent-selected-hint', {
                              name: [selectedPoolTalent.firstName, selectedPoolTalent.lastName]
                                .filter(Boolean)
                                .join(' '),
                            })}
                          </Tag>
                        </Form.Item>
                      );
                    }
                    const currentTalentName =
                      activeUser?.displayName ||
                      shift?.user?.displayName ||
                      [shift?.user?.firstname, shift?.user?.lastname].filter(Boolean).join(' ');
                    if (watchUserRecordId !== 'open_shift' && currentTalentName) {
                      return (
                        <Form.Item>
                          <div style={{ marginBottom: 8 }}>{t('interim.current-talent', { name: currentTalentName })}</div>
                          <Button block onClick={() => setTalentModalVisible(true)}>
                            {t('interim.change-talent')}
                          </Button>
                        </Form.Item>
                      );
                    }
                    return (
                      <Form.Item>
                        <Button block onClick={() => setTalentModalVisible(true)}>
                          {t('interim.select-talent')}
                        </Button>
                      </Form.Item>
                    );
                  })()}
              </>
            )}
            {hasFeature(features, FeatureSlug.SECTIONS) && !!sections?.length && (
              <Form.Item
                label={t('GLOBAL.SECTION')}
                shouldUpdate={(prevValues, curValues) => prevValues.userRecordId !== curValues.userRecordId}
              >
                {(form) => {
                  const userRecordId = form.getFieldValue('userRecordId');
                  let filteredSections = [...sections];
                  if (userRecordId && userRecordId !== 'open_shift') {
                    const user = users.find((user) => `${user.recordId}` === userRecordId);
                    if (user) {
                      filteredSections = [...user.sections];
                    }
                  }
                  return (
                    <Form.Item name="section" style={{ marginBottom: 0 }}>
                      <Select
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        placeholder={t('FORMS.SECTION_PLACEHOLDER')}
                        optionFilterProp="children"
                        loading={loadingSections || loadingUsers}
                        disabled={loadingSections || loadingUsers}
                        allowClear={true}
                        filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                      >
                        <Option value={''} title={t('GLOBAL.NO_SECTION')}>
                          {t('GLOBAL.NO_SECTION')}
                        </Option>
                        {filteredSections.map((section) => (
                          <Option key={`section_${section.id}`} value={`${section.id}`} title={section.name}>
                            <span
                              className={'section-tag'}
                              style={{ backgroundColor: section.background, color: section.color }}
                            >
                              {section.name}
                            </span>
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  );
                }}
              </Form.Item>
            )}
            <div className={'user-select'}>
              <Form.Item
                labelCol={{ span: 24 }}
                label={
                  <div>
                    {t('GLOBAL.USER')}
                    {activeDepartment?.params?.ranking_enabled && (
                      <StartReview
                        size={13}
                        value={userRatingFilter}
                        onUpdateScore={(score) => {
                          setUserRatingFilter(score);
                          const selectedUser = users.find((u) => u.recordId === watchUserRecordId);

                          if (selectedUser && selectedUser.ranking !== 0 && selectedUser.ranking < score) {
                            form.setFieldsValue({
                              userRecordId: null,
                            });
                          }
                        }}
                      />
                    )}
                  </div>
                }
                name="userRecordId"
                style={shiftType === 'interim' ? { display: 'none' } : { display: 'inline-block', flex: 1 }}
                rules={[{ required: false }]}
              >
                <Select
                  allowClear={true}
                  getPopupContainer={(trigger) => trigger}
                  showSearch
                  placeholder={t('FORMS.USER_PLACEHOLDER')}
                  optionFilterProp="children"
                  loading={loadingUsers}
                  disabled={loadingUsers}
                  optionLabelProp="label"
                  filterOption={(input, option) => {
                    if (option && option.title) {
                      return (option.title! as string).toLowerCase().indexOf(input.toLowerCase()) >= 0;
                    }
                    return false;
                  }}
                >
                  <Option value="open_shift" label={t('GLOBAL.FREE_SHIFT')}>
                    {t('GLOBAL.FREE_SHIFT')}
                  </Option>
                  {users
                    .filter((u) =>
                      activeDepartment?.params?.ranking_enabled
                        ? u.ranking >= userRatingFilter || u.ranking === 0
                        : true,
                    )
                    .map((user) => (
                      <Option
                        key={`user_${user.recordId}`}
                        value={`${user.recordId}`}
                        label={<UserSelectInfos user={user} displayName />}
                        disabled={
                          user?.constraints?.available === false || hasBlockingConstraint(user?.constraints?.message)
                        }
                        title={user.displayName}
                      >
                        <div className="select-user-option">
                          <div className="displayName">
                            <ManagedAgencyBadges agencies={(user as any).managedAgencies} size={14} style={{ marginLeft: 0 }} />
                            <span>{user.displayName}</span>
                          </div>
                          <UserSelectInfos user={user} />
                        </div>
                      </Option>
                    ))}
                </Select>
              </Form.Item>
              {watchUserRecordId === 'open_shift' && !shift?.id && !selectedPoolTalent && (
                <Form.Item shouldUpdate={(prevValues, curValues) => prevValues.section !== curValues.section} noStyle>
                  {(form) => {
                    return (
                      <Form.Item
                        label={t('SHIFTS.NUMBER_OF_SHIFTS')}
                        name="count"
                        style={{ display: 'inline-block', marginLeft: 10, maxWidth: 60 }}
                      >
                        <InputNumber type="number" min={1} step={1} precision={0} style={{ width: 60 }} />
                      </Form.Item>
                    );
                  }}
                </Form.Item>
              )}
            </div>
            {isAyShift && !!watchUserRecordId && watchUserRecordId !== 'open_shift' && ayUserPcs.length > 1 && (
              <Form.Item label={t('GLOBAL.PARITAIR_COMMITTEE')}>
                <Select
                  value={ayPcOverride}
                  getPopupContainer={(trigger) => trigger}
                  placeholder={t('GLOBAL.PARITAIR_COMMITTEE')}
                  onChange={(v) => setAyPcOverride(v ? String(v) : undefined)}
                >
                  {ayUserPcs.map((p) => {
                    const acc = ayAccountPcs.find((a) => String(a.ay_id) === String(p.pc_id));
                    const pcNumber = p.pc_number || (acc ? acc.pc_number : p.pc_id);
                    const fnName = p[`function_name_${i18n.language}`] || p.function_name_fr || '';
                    const label = `${pcNumber}${fnName ? ` - ${fnName}` : ''}${p.is_default ? ` (${t('GLOBAL.DEFAULT')})` : ''}`;
                    return (
                      <Option key={`aypc_${p.pc_id}`} value={String(p.pc_id)}>
                        {label}
                      </Option>
                    );
                  })}
                </Select>
              </Form.Item>
            )}
            {/* <button
              type="button"
              className="green"
              style={{ marginTop: 8, marginBottom: 15, display: 'block' }}
              onClick={() => setDrawerUserIsVisible(!drawerUserIsVisible)}
            >
              + {t('USERS.CREATE_NEW_USER')}
            </button> */}
            {/* Agency dropdown — direct read/write of shyfts_agencies via the
                form field `agencyIds` (list of marketplace_apps_account.id).
                Catalog comes from /v3/installed-agencies. */}
            {installedAgencies.length > 0 && (
              <Form.Item
                shouldUpdate={(prev, cur) =>
                  prev.agencyIds !== cur.agencyIds || prev.userRecordId !== cur.userRecordId
                }
                noStyle
              >
                {({ getFieldValue, setFieldsValue }) => {
                  const currentAgencyIds: string[] = getFieldValue('agencyIds') || [];
                  const userRecordId = getFieldValue('userRecordId');
                  const isAssignedUser = !!userRecordId && userRecordId !== 'open_shift';
                  const allMaaIdSet = new Set(installedAgencies.map((a) => a.id));
                  const selectedAgencyIds = currentAgencyIds.filter((id) => allMaaIdSet.has(id));

                  // Restrict choices to agencies that own the worker, when known.
                  const assignedUser = isAssignedUser
                    ? users.find((u) => `${u.recordId}` === userRecordId)
                    : null;
                  const managedMaaIds = resolveManagedMaaIds(assignedUser, installedAgencies);
                  // Nothing to choose → no dropdown, just keep the field
                  // registered (hidden) so its value still reaches the submit
                  // payload. Two cases:
                  //  - worker unknown to every agency: agencyIds is [];
                  //  - worker managed by exactly one agency: it is already
                  //    pre-selected by the effect above, and the agency badge
                  //    next to the name is what tells the user about it.
                  if (isAssignedUser && managedMaaIds.length <= 1) {
                    return (
                      <Form.Item name="agencyIds" hidden>
                        <Select mode="multiple" />
                      </Form.Item>
                    );
                  }

                  const restrictByManaged = isAssignedUser && managedMaaIds.length > 0;
                  const visibleAgencies = restrictByManaged
                    ? installedAgencies.filter((a) => managedMaaIds.includes(a.id))
                    : installedAgencies;

                  // Free shift → multi-select (plusieurs agences en concurrence).
                  // Worker assigné → single-select (une seule agence facturée).
                  const isMulti = !isAssignedUser;
                  const valueForSingle: string | undefined = selectedAgencyIds[0];
                  const valueForMulti: string[] = selectedAgencyIds;

                  // Reaching here means either a free shift, or an assigned
                  // worker managed by several agencies — a real choice either way.
                  const helpText = !isAssignedUser
                    ? t(
                        'FORMS.AGENCY_HELP_FREE',
                        "Sélectionnez une ou plusieurs agences pour mettre ce free shift en concurrence.",
                      )
                    : t(
                        'FORMS.AGENCY_HELP_MULTI_MANAGED',
                        "Ce travailleur est géré par plusieurs agences : choisissez celle qui doit prendre en charge le shift.",
                      );

                  const required = isAssignedUser;

                  // Form.Item with `name` so antd registers the field and
                  // includes it in form values / diffs. The Select uses a
                  // controlled value+onChange that wraps single→array so
                  // the stored shape is always string[].
                  return (
                    <Form.Item
                      name="agencyIds"
                      label={t('GLOBAL.AGENCY', 'Agence')}
                      help={helpText}
                      required={required}
                      validateStatus={required && !valueForSingle ? 'warning' : undefined}
                    >
                      {isMulti ? (
                        <Select
                          mode="multiple"
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          placeholder={t('FORMS.AGENCY_PLACEHOLDER', 'Choisir une ou plusieurs agences')}
                          options={visibleAgencies.map((a) => ({
                            value: a.id,
                            label: a.label,
                          }))}
                        />
                      ) : (
                        <Select
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          placeholder={t('FORMS.AGENCY_PLACEHOLDER_SINGLE', 'Choisir une agence')}
                          // Form.Item passes value=string[]; convert for single.
                          value={valueForSingle}
                          onChange={(value: string | undefined) =>
                            setFieldsValue({ agencyIds: value ? [value] : [] })
                          }
                          options={visibleAgencies.map((a) => ({
                            value: a.id,
                            label: a.label,
                          }))}
                        />
                      )}
                    </Form.Item>
                  );
                }}
              </Form.Item>
            )}
            {hasFeature(features, FeatureSlug.SKILLS) && !!skills?.length && (
              <Form.Item
                label={t('GLOBAL.SKILLS')}
                shouldUpdate={(prevValues, curValues) => prevValues.userRecordId !== curValues.userRecordId}
              >
                {(form) => {
                  const userRecordId = form.getFieldValue('userRecordId');
                  let filteredSkills = [...skills];
                  if (userRecordId && userRecordId !== 'open_shift') {
                    const user = users.find((user) => `${user.recordId}` === userRecordId);
                    if (user) {
                      filteredSkills = [...user.skills];
                    }
                  }
                  return (
                    <Form.Item name="skills" style={{ marginBottom: 0 }}>
                      <Select
                        id="shift_skills"
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        allowClear
                        mode="multiple"
                        maxTagCount={3}
                        placeholder={t('FORMS.SKILLS_PLACEHOLDER')}
                        optionFilterProp="children"
                        disabled={loadingSkills || loadingUsers}
                        loading={loadingSkills || loadingUsers}
                        filterOption={(input, option) => {
                          return option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                        }}
                        tagRender={({ label, value }) => {
                          const skill = skills.find((s) => value === s.id);
                          const bg = skill?.background || '#000';
                          return (
                            <div className={'tag'} style={{ backgroundColor: bg, color: getContrast(bg) }}>
                              {label}
                              <i className={'icon-cancel'} onClick={() => onRemoveSkill(skill?.id)} />
                            </div>
                          );
                        }}
                      >
                        {filteredSkills.map((skill: any) => (
                          <Option value={skill.id!} key={`skill_${skill.id}`}>
                            {skill.name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  );
                }}
              </Form.Item>
            )}
            {!!hasFeature(features, FeatureSlug.ATTRIBUTES) && !!resources?.length && (
              <Form.Item name="attributes" label={t('GLOBAL.ATTRIBUTES')}>
                <Select
                  mode="multiple"
                  placeholder={t('FORMS.ATTRIBUTES_PLACEHOLDER')}
                  maxTagCount={3}
                  suffixIcon={<i className="icon-search" />}
                  disabled={loadingResources}
                  loading={loadingResources}
                  filterOption={(input, option) => {
                    if (option) {
                      if (!option.label) {
                        let children = option.children;
                        if (Array.isArray(children)) {
                          children = children.join();
                        }
                        return valueForSearch(children).includes(valueForSearch(input));
                      }
                    }
                    return false;
                  }}
                  tagRender={({ label, value }) => {
                    const attributes = resources.map((r) => r.attributes || []).flat();
                    const attribute = attributes?.find((a) => value === a.id);
                    const bg = attribute?.background || '#000';
                    return (
                      <div className={'tag'} style={{ backgroundColor: bg, color: getContrast(bg) }}>
                        {label}
                        <i className={'icon-cancel'} onClick={() => onRemoveAttribute(attribute?.id)} />
                      </div>
                    );
                  }}
                >
                  {resources
                    .map((resource = {}) => {
                      const filteredAttributes = (resource.attributes || []).filter((attribut) => {
                        if (!attribut?.users) return true;
                        if (!activeUser) return true;
                        if (Array.isArray(attribut.users)) return attribut.users.includes(activeUser.recordId!);
                        return false;
                      });
                      return filteredAttributes.length > 0 ? { ...resource, attributes: filteredAttributes } : null;
                    })
                    .filter(Boolean)
                    .sort((a, b) => (a?.name ?? '').localeCompare(b?.name ?? ''))
                    .map((resource) => (
                      <OptGroup label={resource?.name} key={`resource_${resource?.id}`}>
                        {[...(resource?.attributes ?? [])]
                          .sort((a, b) => (a?.name ?? '').localeCompare(b?.name ?? ''))
                          .map((attribut) => (
                            <Option value={attribut.id!} key={`attribut_${attribut.id}`}>
                              {attribut.name}
                            </Option>
                          ))}
                      </OptGroup>
                    ))}
                </Select>
              </Form.Item>
            )}
            <TagSelect
              createTagName={createTagName}
              onChangeCreateTagName={(v) => setCreateTagName(v)}
              onToggleCreateTagModalVisibility={(v) => setModalCreateTagVisible(v)}
              onCreateTagSuccess={(tagId) => {
                const formValues = form.getFieldsValue();
                form.setFieldsValue({
                  ...formValues,
                  tagIds: [...new Set([...formValues.tagIds, tagId])],
                });
              }}
            />
            {!shift && picker == 'month' && (
              <Form.Item label={t('GLOBAL.DATE')} name="date">
                <DatePicker
                  style={{ width: '100%' }}
                  defaultValue={moment()}
                  disabledDate={(date) => moment().month() !== date.month()}
                  onChange={(value) => {
                    setMonthDate(value);
                  }}
                />
              </Form.Item>
            )}
            <Form.Item
              style={{ marginBottom: 0 }}
              shouldUpdate={(prevValues, curValues) => prevValues.userRecordId !== curValues.userRecordId}
            >
              {(form) => {
                const userRecordId = form.getFieldValue('userRecordId');
                const user = userRecordId && users.find((user) => `${user.recordId}` === userRecordId);
                if (!!user?.package) {
                  if (shift && shift.id) {
                    return (
                      <Form.Item label={t('GLOBAL.PACKAGES')} name="packageId">
                        <Select
                          getPopupContainer={(trigger) => trigger}
                          showSearch
                          placeholder={t('FORMS.PACKAGE_PLACEHOLDER')}
                          optionFilterProp="children"
                          loading={loadingPackages}
                          disabled={loadingPackages}
                          filterOption={(input, option) =>
                            option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                          }
                        >
                          {packages.map((pack) => (
                            <Option key={`package_${pack.id}`} value={`${pack.id}`}>
                              {pack.name}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                    );
                  } else {
                    return (
                      <Spin spinning={loadingPackages}>
                        <Form.Item label={t('GLOBAL.PACKAGES')} name="packageIds" rules={[{ required: true }]}>
                          <Select
                            mode="multiple"
                            getPopupContainer={(trigger) => trigger}
                            showSearch
                            placeholder={t('FORMS.PACKAGE_PLACEHOLDER')}
                            optionFilterProp="children"
                            loading={loadingPackages}
                            disabled={loadingPackages}
                            filterOption={(input, option) =>
                              option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                            }
                          >
                            {packages.map((pack) => (
                              <Option key={`package_${pack.id}`} value={`${pack.id}`}>
                                {pack.name}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Spin>
                    );
                  }
                } else {
                  return (
                    <React.Fragment>
                      <Form.Item name="start" className="hidden">
                        <InputNumber disabled={true} />
                      </Form.Item>
                      <TimePickerFormItem
                        rules={[{ required: true, message: '' }]}
                        name="start_time"
                        label={t('GLOBAL.START')}
                        start={picker == 'month' ? monthDate.unix() : shiftDay?.unix()}
                        style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                        changeTime={changeStartDate}
                        show24
                      />
                      <Form.Item name="end" className="hidden">
                        <InputNumber disabled={true} />
                      </Form.Item>
                      <TimePickerFormItem
                        rules={[{ required: true, message: '' }]}
                        name="end_time"
                        label={t('GLOBAL.END')}
                        displayDuration={true}
                        start={newStart || shiftDay?.unix()}
                        style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                        changeTime={changeEndDate}
                      />
                      {shortcuts.length > 0 && (
                        <Form.Item label={t('GLOBAL.SHORTCUTS')} style={{ display: 'inline-block', width: '200px' }}>
                          <Select
                            getPopupContainer={(trigger) => trigger}
                            showSearch
                            placeholder={t('GLOBAL.SHORTCUTS')}
                            optionFilterProp="children"
                            loading={loadingShortcuts}
                            disabled={loadingShortcuts}
                            filterOption={(input, option) =>
                              option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                            }
                            onChange={changeShortcut}
                          >
                            {shortcuts.map((shortcut) => (
                              <Option key={`shortcut_${shortcut.id}`} value={`${shortcut.id}`}>
                                {shortcut.name}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      )}
                      <br />
                      <Form.Item name={['pause', 'paid']} className="hidden">
                        <InputNumber disabled={true} />
                      </Form.Item>
                      {activeDepartment?.scheduleParams?.paidBreakEnabled && (
                        <TimePickerFormItem
                          name={['pause', 'paid_time']}
                          label={t('GLOBAL.PAID_BREAK')}
                          style={{ display: 'inline-block', width: '150px', marginRight: '10px' }}
                          maxHours={7}
                          changeTime={changePaidPauseDate}
                        />
                      )}
                      <Form.Item name={['pause', 'unpaid']} className="hidden">
                        <InputNumber disabled={true} />
                      </Form.Item>
                      <TimePickerFormItem
                        name={['pause', 'unpaid_time']}
                        label={t('GLOBAL.UNPAID_BREAK')}
                        style={{ display: 'inline-block', width: '150px', marginRight: '10px' }}
                        maxHours={7}
                        changeTime={changeUnpaidPauseDate}
                      />
                      {hrPartners.length > 0 && activeDepartment?.hr_codes && activeDepartment?.hr_codes.length > 0 && (
                        <Form.Item name="hr_code" label={t('GLOBAL.HR_CODE')}>
                          <Select
                            getPopupContainer={(trigger) => trigger}
                            showSearch
                            placeholder={t('GLOBAL.HR_CODE')}
                            optionFilterProp="children"
                            loading={loadingHrPartners}
                            filterOption={(input, option) =>
                              option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                            }
                            allowClear
                          >
                            {activeDepartment?.hr_codes.map((hr_code) => (
                              <Option key={hr_code.id} value={`${hr_code.id}`}>
                                {hr_code.description}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      )}
                      <Form.Item name="hide" valuePropName="checked">
                        <Checkbox>
                          <span style={{ display: 'flex', alignItems: 'center' }}>{t('SHIFTS.NOT_COUNTED')}</span>
                        </Checkbox>
                      </Form.Item>
                      {hasFeature(features, FeatureSlug.TASKS) && !!tasks?.length && (
                        <>
                          <Divider orientation="left" plain>
                            {t('GLOBAL.TASKS')}
                          </Divider>
                          <Form.Item
                            name={'tasks'}
                            rules={[
                              {
                                validator: (_rule, tasks: any) => {
                                  for (let i = 0; i < tasks.length; i++) {
                                    const t = tasks[i];
                                    if (!t.taskTypeId || !t.start || !t.end) {
                                      return Promise.reject('Missing field values');
                                    }
                                  }

                                  return Promise.resolve(tasks);
                                },
                                validateTrigger: 'onSubmit',
                                message: '',
                              },
                            ]}
                          >
                            <TasksBlock
                              start={watchStart}
                              end={watchEnd}
                              defaultTasks={form.getFieldValue('tasks')}
                              onTasksChange={(newTasks) => {
                                const formValues = form.getFieldsValue();
                                form.setFieldsValue({
                                  ...formValues,
                                  tasks: newTasks,
                                });
                              }}
                            />
                          </Form.Item>
                        </>
                      )}
                      {hasFeature(features, FeatureSlug.CHECKLIST) && (
                        <div>
                          <Divider orientation="left" plain>
                            {t('schedule.checklist.title')}
                          </Divider>
                          <ChecklistSelect/>
                        </div>
                      )}
                    </React.Fragment>
                  );
                }
              }}
            </Form.Item>
            <Form.Item label={t('GLOBAL.COMMENT')} name="comment">
              <TextArea rows={4} />
            </Form.Item>
          </React.Fragment>
        )}
        {shiftType === 'absence' && (
          <React.Fragment>
            <Form.Item
              name={['dayoff', 'dayOffType']}
              label={t('FORMS.ABSENCE_TYPE')}
              rules={[{ required: true, message: '' }]}
            >
              <Select
                getPopupContainer={(trigger) => trigger}
                showSearch
                placeholder={t('FORMS.ABSENCE_TYPE_PLACEHOLDER')}
                optionFilterProp="children"
                loading={loadingDayoffs}
                disabled={loadingDayoffs}
                filterOption={(input, option) => {
                  // filter alphabetically on the name
                  if (option && typeof option.children === 'string') {
                    return option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                  }
                  return false;
                }}
                onChange={onChangeDayoffType}
              >
                {dayoffs
                  .slice()
                  .sort((a, b) => a.name!.localeCompare(b.name!))
                  .map((dayoff) => (
                    <Option value={dayoff.id!} key={`dayoff_${dayoff.id}`}>
                      {dayoff.name}
                    </Option>
                  ))}
              </Select>
            </Form.Item>
            {hasFeature(features, FeatureSlug.SECTIONS) && !!sections?.length && (
              <Form.Item
                label={t('GLOBAL.SECTION')}
                shouldUpdate={(prevValues, curValues) => prevValues.userRecordId !== curValues.userRecordId}
              >
                {(form) => {
                  const userRecordId = form.getFieldValue('userRecordId');
                  let filteredSections = [...sections];
                  if (userRecordId && userRecordId !== 'open_shift') {
                    const user = users.find((user) => `${user.recordId}` === userRecordId);
                    if (user) {
                      filteredSections = [...user.sections];
                    }
                  }
                  return (
                    <Form.Item name="section" style={{ marginBottom: 0 }}>
                      <Select
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        placeholder={t('FORMS.SECTION_PLACEHOLDER')}
                        optionFilterProp="children"
                        loading={loadingSections || loadingUsers}
                        disabled={loadingSections || loadingUsers}
                        allowClear={true}
                        filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                      >
                        <Option value={''} title={t('GLOBAL.NO_SECTION')}>
                          {t('GLOBAL.NO_SECTION')}
                        </Option>
                        {filteredSections.map((section) => (
                          <Option key={`section_${section.id}`} value={`${section.id}`} title={section.name}>
                            <span
                              className={'section-tag'}
                              style={{ backgroundColor: section.background, color: section.color }}
                            >
                              {section.name}
                            </span>
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  );
                }}
              </Form.Item>
            )}
            <Form.Item label={t('GLOBAL.USER')} name="userRecordId">
              <Select
                allowClear={true}
                getPopupContainer={(trigger) => trigger}
                showSearch
                placeholder={t('FORMS.USER_PLACEHOLDER')}
                optionFilterProp="children"
                loading={loadingUsers}
                disabled={loadingUsers}
                optionLabelProp="label"
                filterOption={(input, option) => {
                  if (option && option.label) {
                    return (option!.label! as string).toLowerCase().indexOf(input.toLowerCase()) >= 0;
                  }
                  return false;
                }}
              >
                {users.map((user) => (
                  <Option
                    key={`user_${user.recordId}`}
                    value={`${user.recordId}`}
                    label={
                      <span className="select-user-label">
                        <ManagedAgencyBadges agencies={(user as any).managedAgencies} size={14} style={{ marginLeft: 0 }} />
                        <span>{user.displayName}</span>
                      </span>
                    }
                    disabled={
                      user?.constraints?.available === false || hasBlockingConstraint(user?.constraints?.message)
                    }
                  >
                    <div className="select-user-option">
                      <div className="displayName">
                        <ManagedAgencyBadges agencies={(user as any).managedAgencies} size={14} style={{ marginLeft: 0 }} />
                        <span>{user.displayName}</span>
                      </div>
                      <div className="infos">
                        {!!user?.constraints?.message?.length && (
                          <span>
                            {t(`SCHEDULE.CONSTRAINTS.${user?.constraints?.message[0]?.title}_SHORT`, {
                              defaultValue: user?.constraints?.message[0]?.title,
                            })}
                          </span>
                        )}
                        {(!!user.totalWeekMinutes || !!user.maxWeekMinutes) && (
                          <span
                            style={{
                              backgroundColor:
                                user.maxWeekMinutes &&
                                user.totalWeekMinutes &&
                                user.totalWeekMinutes > user.maxWeekMinutes
                                  ? colors.red
                                  : colors.green,
                            }}
                          >
                            {minutesToHours(user.totalWeekMinutes || 0)}
                            {user.maxWeekMinutes ? `/${minutesToHours(user.maxWeekMinutes)}` : ''}h
                          </span>
                        )}
                        {(!!user.totalTrimesterMinutes || !!user.maxTrimesterMinutes) && (
                          <span
                            style={{
                              backgroundColor:
                                user.maxTrimesterMinutes &&
                                user.totalTrimesterMinutes &&
                                user.totalTrimesterMinutes > user.maxTrimesterMinutes
                                  ? colors.red
                                  : colors.green,
                            }}
                          >
                            {minutesToHours(user.totalTrimesterMinutes || 0)}
                            {user.maxTrimesterMinutes ? `/${user.maxTrimesterMinutes}` : ''}m
                          </span>
                        )}
                      </div>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item style={{ marginBottom: 0, display: 'inline-block' }}>
              <Form.Item name={['dayoff', 'fullDay']} valuePropName="checked" className="hidden">
                <Checkbox />
              </Form.Item>
              <Form.Item
                name={['dayoff', 'halfDay']}
                valuePropName="checked"
                style={{ marginBottom: 0, display: 'inline-block' }}
              >
                <Checkbox style={{ lineHeight: '32px' }}>{t('GLOBAL.COUNTED_AS_HALF_DAY')}</Checkbox>
              </Form.Item>
              <Form.Item
                name={['dayoff', 'paid']}
                valuePropName="checked"
                style={{ marginBottom: 0, display: 'inline-block' }}
              >
                <Checkbox style={{ lineHeight: '32px' }}>{t('GLOBAL.PAID_ABSENCE')}</Checkbox>
              </Form.Item>
            </Form.Item>
            <div style={{ marginBottom: 10, color: colors.grey, fontSize: 12 }}>
              {t('GLOBAL.LEAVE_COUNTER_VALUE', {
                value: (watchHalfDay ? 0.5 : 1).toLocaleString(i18n.language),
              })}
            </div>
            <Form.Item className="form-item-should-update" style={{ marginBottom: 0 }}>
              <Form.Item name="start" className="hidden">
                <InputNumber disabled={true} />
              </Form.Item>
              <TimePickerFormItem
                rules={[{ required: true, message: '' }]}
                name="start_time"
                label={t('GLOBAL.START')}
                start={shiftDay?.unix()}
                style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                changeTime={changeStartDate}
              />
              <Form.Item name="end" className="hidden">
                <InputNumber disabled={true} />
              </Form.Item>
              <TimePickerFormItem
                rules={[{ required: true, message: '' }]}
                name="end_time"
                label={t('GLOBAL.END')}
                displayDuration={true}
                start={newStart || shiftDay?.unix()}
                style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                changeTime={changeEndDate}
              />
              <Form.Item
                label={t('GLOBAL.SHORTCUTS')}
                style={{ display: 'inline-block', width: '200px' }}
                shouldUpdate={(prevValues, curValues) => prevValues.section !== curValues.section}
              >
                {(form) => {
                  return (
                    <Form.Item>
                      <Select
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        placeholder={t('GLOBAL.SHORTCUTS')}
                        optionFilterProp="children"
                        loading={loadingShortcuts}
                        disabled={loadingShortcuts}
                        filterOption={(input, option) =>
                          option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                        }
                        onChange={changeShortcut}
                      >
                        {shortcuts.map((shortcut) => (
                          <Option key={`shortcut_${shortcut.id}`} value={`${shortcut.id}`}>
                            {shortcut.name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  );
                }}
              </Form.Item>
            </Form.Item>
            <Form.Item name="hide" valuePropName="checked">
              <Checkbox>
                <span style={{ display: 'flex', alignItems: 'center' }}>{t('DAYOFFS.NOT_COUNTED')}</span>
              </Checkbox>
            </Form.Item>
            <Form.Item label={t('GLOBAL.COMMENT')} name="comment">
              <TextArea rows={4} />
            </Form.Item>
            {shift?.id && !shift.dayoff && (
              <Form.Item name="autoApprove" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Checkbox>{t('SHIFTS.APPROVE_THIS_SHIFT')}</Checkbox>
              </Form.Item>
            )}
          </React.Fragment>
        )}
        {shiftType === 'unavailability' && (
          <div>
            <Form.Item label={t('GLOBAL.USER')} name="userRecordId">
              <Select
                allowClear={true}
                getPopupContainer={(trigger) => trigger}
                showSearch
                placeholder={t('FORMS.USER_PLACEHOLDER')}
                optionFilterProp="children"
                loading={loadingUsers}
                disabled={loadingUsers}
                optionLabelProp="label"
                filterOption={(input, option) => {
                  if (option && option.label) {
                    return (option!.label! as string).toLowerCase().indexOf(input.toLowerCase()) >= 0;
                  }
                  return false;
                }}
              >
                {users.map((user) => (
                  <Option
                    key={`user_${user.recordId}`}
                    value={`${user.recordId}`}
                    label={
                      <span className="select-user-label">
                        <ManagedAgencyBadges agencies={(user as any).managedAgencies} size={14} style={{ marginLeft: 0 }} />
                        <span>{user.displayName}</span>
                      </span>
                    }
                    disabled={
                      user?.constraints?.available === false || hasBlockingConstraint(user?.constraints?.message)
                    }
                  >
                    <div className="select-user-option">
                      <div className="displayName">
                        <ManagedAgencyBadges agencies={(user as any).managedAgencies} size={14} style={{ marginLeft: 0 }} />
                        <span>{user.displayName}</span>
                      </div>
                      <div className="infos">
                        {!!user?.constraints?.message?.length && (
                          <span>
                            {t(`SCHEDULE.CONSTRAINTS.${user?.constraints?.message[0]?.title}_SHORT`, {
                              defaultValue: user?.constraints?.message[0]?.title,
                            })}
                          </span>
                        )}
                        {(!!user.totalWeekMinutes || !!user.maxWeekMinutes) && (
                          <span
                            style={{
                              backgroundColor:
                                user.maxWeekMinutes &&
                                user.totalWeekMinutes &&
                                user.totalWeekMinutes > user.maxWeekMinutes
                                  ? colors.red
                                  : colors.green,
                            }}
                          >
                            {minutesToHours(user.totalWeekMinutes || 0)}
                            {user.maxWeekMinutes ? `/${minutesToHours(user.maxWeekMinutes)}` : ''}h
                          </span>
                        )}
                        {(!!user.totalTrimesterMinutes || !!user.maxTrimesterMinutes) && (
                          <span
                            style={{
                              backgroundColor:
                                user.maxTrimesterMinutes &&
                                user.totalTrimesterMinutes &&
                                user.totalTrimesterMinutes > user.maxTrimesterMinutes
                                  ? colors.red
                                  : colors.green,
                            }}
                          >
                            {minutesToHours(user.totalTrimesterMinutes || 0)}
                            {user.maxTrimesterMinutes ? `/${user.maxTrimesterMinutes}` : ''}m
                          </span>
                        )}
                      </div>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item style={{ marginBottom: 0, display: 'inline-block' }}>
              <Form.Item
                name={['unavailability', 'fullDay']}
                valuePropName="checked"
                style={{ marginBottom: 0, display: 'inline-block' }}
              >
                <Checkbox style={{ lineHeight: '32px' }}>{t('GLOBAL.FULL_DAY')}</Checkbox>
              </Form.Item>
            </Form.Item>
            {!watchFullDayUnavailability && (
              <Form.Item className="form-item-should-update" style={{ marginBottom: 0 }}>
                <Form.Item name="start" className="hidden">
                  <InputNumber disabled={true} />
                </Form.Item>
                <TimePickerFormItem
                  rules={[{ required: true, message: '' }]}
                  name="start_time"
                  label={t('GLOBAL.START')}
                  start={shiftDay?.unix()}
                  style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                  changeTime={changeStartDate}
                />
                <Form.Item name="end" className="hidden">
                  <InputNumber disabled={true} />
                </Form.Item>
                <TimePickerFormItem
                  rules={[{ required: true, message: '' }]}
                  name="end_time"
                  label={t('GLOBAL.END')}
                  displayDuration={true}
                  start={newStart || shiftDay?.unix()}
                  style={{ display: 'inline-block', width: '75px', marginRight: '10px' }}
                  changeTime={changeEndDate}
                />
              </Form.Item>
            )}
          </div>
        )}
        {!shift?.id && shiftType !== 'unavailability' && (
          <React.Fragment>
            <Divider orientation="left" plain>
              {t('SHIFTS.MODAL_SHIFT_RECURRENCE.TITLE')}
            </Divider>
            {!recurrence && (
              <Button type="dashed" onClick={() => setModalShiftRecurrenceIsVisible(true)} style={{ width: '100%' }}>
                <PlusOutlined />
                {t('SHIFTS.MODAL_SHIFT_RECURRENCE.ADD_RECURRENCE')}
              </Button>
            )}
            {!!recurrence && (
              <div className="recurrence-container" onClick={() => setModalShiftRecurrenceIsVisible(true)}>
                <span>
                  {t('SHIFTS.MODAL_SHIFT_RECURRENCE.WEEKLY_ON', {
                    weekdays: recurrence?.days
                      ?.sort()
                      ?.map((day: number) => moment.weekdays(true)[day - 1])
                      ?.join(', '),
                  })}
                </span>
                {recurrence?.repeatEnd === 'OCCURRENCE' && (
                  <span>
                    , {recurrence?.occurrenceCounter}{' '}
                    {t('SHIFTS.MODAL_SHIFT_RECURRENCE.OCCURRENCE(S)').toLocaleLowerCase()}
                  </span>
                )}
                {recurrence?.repeatEnd === 'DATE' && (
                  <span>, {t('SHIFTS.MODAL_SHIFT_RECURRENCE.UNTIL_DATE', { date: recurrence?.end?.format('L') })}</span>
                )}
                <CloseOutlined
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setRecurrence(null);
                  }}
                />
              </div>
            )}
          </React.Fragment>
        )}
        {shift?.recurring && shiftType !== 'unavailability' && (
          <React.Fragment>
            <Divider orientation="left" plain>
              {t('SHIFTS.MODAL_SHIFT_RECURRENCE.TITLE')}
            </Divider>
            <Form.Item
              shouldUpdate={(prevValues, curValues) => prevValues.recurringDetach !== curValues.recurringDetach}
              noStyle
            >
              {(form) => {
                const recurringDetach = form.getFieldValue('recurringDetach');
                return (
                  <Form.Item name="recurringUpdate" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Checkbox disabled={recurringDetach}>{t('SHIFTS.UPDATE_NEXT_OCCURRENCES')}</Checkbox>
                  </Form.Item>
                );
              }}
            </Form.Item>
            <Form.Item
              shouldUpdate={(prevValues, curValues) => prevValues.recurringUpdate !== curValues.recurringUpdate}
              noStyle
            >
              {(form) => {
                const recurringUpdate = form.getFieldValue('recurringUpdate');
                return (
                  <Form.Item name="recurringDetach" valuePropName="checked">
                    <Checkbox disabled={recurringUpdate}>{t('SHIFTS.DETACH_FROM_OCCURRENCES')}</Checkbox>
                  </Form.Item>
                );
              }}
            </Form.Item>
          </React.Fragment>
        )}
        <div className="actions-container">
          <div className="infos">
            <ReactHeight onHeightReady={(height: number) => setConstraintsHeight(height)}>
              <Constraints message={shiftType === 'interim' ? [] : activeUser?.constraints?.message || []} />
            </ReactHeight>
          </div>
          <div className="actions">
            <Button
              type="primary"
              danger
              onClick={() => {
                setVisible(false);
              }}
            >
              {t('GLOBAL.CANCEL')}
            </Button>
            {!!shift?.id && (
              <Button
                type="default"
                danger
                onClick={() => {
                  onWantToDeleteShift();
                }}
              >
                {t('GLOBAL.REMOVE')}
              </Button>
            )}
            <Button
              loading={loading}
              type="primary"
              htmlType="submit"
              disabled={
                shiftType !== 'interim' &&
                (activeUser?.constraints?.available === false ||
                  hasBlockingConstraint(activeUser?.constraints?.message))
              }
            >
              {shift && shift.id ? t('SHIFTS.UPDATE_SHIFT') : t('SHIFTS.CREATE_SHIFT')}
            </Button>
          </div>
        </div>
      </Form>
      <DrawerUser
        user={null}
        visible={drawerUserIsVisible}
        onClose={() => setDrawerUserIsVisible(false)}
        onSave={onUserSave}
      />
      {hasFeature(features, FeatureSlug.SKILLS) && (
        <DrawerSkill
          skill={null}
          defaultName={skillFilter}
          visible={drawerSkillIsVisible}
          userRecordId={activeUser?.recordId || undefined}
          onClose={() => {
            setSkillFilter('');
            setDrawerSkillIsVisible(false);
          }}
          onSave={onSkillSave}
        />
      )}
      {hasFeature(features, FeatureSlug.TASKS) && (
        <DrawerTask
          task={null}
          visible={drawerTaskIsVisible}
          onClose={() => setDrawerTaskIsVisible(false)}
          onSave={onTaskSave}
        />
      )}
      {hasFeature(features, FeatureSlug.ATTRIBUTES) && (
        <CreateAttributeDrawer
          defaultName={attributeFilter}
          visible={drawerAttributeIsVisible}
          onClose={(attributeId?: string) => {
            setAttributeFilter('');
            setDrawerAttributeIsVisible(false);

            if (attributeId) {
              const formValues = form.getFieldsValue();
              form.setFieldsValue({
                ...formValues,
                attributes: [...formValues.attributes, attributeId],
              });
            }
          }}
        />
      )}
      <ModalShiftRecurrence
        visible={modalShiftRecurrenceIsVisible}
        recurrence={recurrence}
        setRecurrence={setRecurrence}
        shiftDay={shiftDay}
        onClose={() => setModalShiftRecurrenceIsVisible(false)}
      />
      <ModalCreateTag
        visible={modalCreateTagVisible}
        defaultName={createTagName}
        onSuccess={(tagId) => {
          const formValues = form.getFieldsValue();
          form.setFieldsValue({
            ...formValues,
            tagIds: [...new Set([...formValues.tagIds, tagId])],
          });
        }}
        onClose={() => {
          setCreateTagName('');
          setModalCreateTagVisible(false);
        }}
      />
      <ModalSelectRandstadTalent
        visible={talentModalVisible}
        locationId={watchRandstadLocation}
        onSelect={(talent) => {
          setSelectedPoolTalent(talent);
          setTalentModalVisible(false);
          // Drop any stale outgoing-user constraints immediately: when swapping
          // an already-assigned talent, activeUser still holds the outgoing user
          // (setFieldsValue below does not fire onValuesChange), which would
          // otherwise keep gating the constraints banner / Save button.
          setActiveUser(null);
          // Assign to a free shift so form validation passes; the real user is
          // resolved by linking the talent on save. Reset count to 1 — a specific
          // talent is one shift, so a value bumped while it was a free shift must
          // not leak into the save.
          form.setFieldsValue({ userRecordId: 'open_shift', count: 1 });
        }}
        onClose={() => setTalentModalVisible(false)}
      />
    </Drawer>
  );
};

const DrawerShiftStyled = styled(DrawerShift)`
  .recurrence-container {
    display: inline-block;
    background-color: ${colors.greyLight};
    padding: 10px 15px;
    border-radius: 4px;
    cursor: pointer;

    .anticon-close {
      background: ${colors.red};
      padding: 1px;
      border-radius: 10px;
      margin-left: 5px;
      svg {
        transform: scale(0.8);
        fill: white;
      }
    }
  }

  .tag {
    font-size: 12px;
    border-radius: 3px;
    margin-right: 5px;
    padding: 5px 3px 5px 8px;

    i {
      cursor: pointer;
    }
  }

  .section-tag {
    font-size: 12px;
    border-radius: 3px;
    padding: 3px 5px;
  }

  .hidden {
    display: none;
  }

  .user-select {
    display: flex;

    label {
      width: 100%;

      > div {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
    }
  }

  .dates-wrapper {
    display: flex;
    flex-direction: column;
    gap: 8px;

    button {
      padding: 8px;
    }

    .ant-picker {
      padding: 8px 11px;
    }

    .dates-item-wrapper {
      display: flex;
      align-items: center;
      gap: 10px;

      .ant-form-item {
        flex: 1;
        margin-bottom: 0;
      }

      .ant-picker-middle {
        display: flex;
        flex: 1;
      }
    }
  }

  .ant-form-item-explain {
    display: none;
  }

  .form-list {
    display: flex;
    align-items: center;
    margin-bottom: 10px !important;

    .ant-row.ant-form-item {
      margin-bottom: 0;
    }
  }

  .ant-select-item.ant-select-item-option.not-compatible:not(.ant-select-item-option-selected) {
    background: ${Colors.greyLight};
    color: ${Colors.grey};
  }

  .form-item-should-update {
    .ant-form-item-control-input {
      min-height: 0;
    }

    .ant-row.ant-form-item.min-height {
      .ant-form-item-control-input {
        min-height: 40px;
      }
    }
  }

  .select-user-label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;

    > span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .ant-select-item.ant-select-item-option.ant-select-item-option-active {
    .ant-select-item-option-content {
      .select-user-option {
        .infos  {
          opacity: 0.8;
        }
      }
    }
  }

  .ant-select-item.ant-select-item-option.ant-select-item-option-selected {
    .ant-select-item-option-content {
      .select-user-option {
        .infos  {
          opacity: 1;
        }
      }
    }
  }
  .ant-select-item-option-content .select-user-option {
    display: flex;
    justify-content: space-between;
    align-items: center;
    .displayName {
      display: flex;
      align-items: center;
      gap: 5px;
      min-width: 0;

      > span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
    .infos {
      opacity: 0.3;
      transition: opacity 0.3s;
      span {
        background-color: ${colors.bluePastel};
        color: white;
        border-radius: 3px;
        margin-left: 4px;
        padding: 1px 5px;
      }
    }
  }

  .extra-info-wrapper {
    display: flex;
    flex-direction: column;
    border: 1px solid #dcdcdc;
    padding: 10px;
    border-radius: 4px;
    margin-bottom: 25px;

    .title {
      font-size: 15px;
      font-weight: bold;
    }

    .extra-info-field {
      font-weight: 600;
    }

    .clickable {
      cursor: pointer;
      color: ${colors.green};
      text-decoration: underline;
    }

    .contracts-list li {
      margin-bottom: 5px;
    }

    .status-tag {
      padding: 2px 5px;
      border-radius: 3px;
      color: white;
      font-size: 12px;

      &.not-approved {
        background-color: red;
      }

      &.not-signed {
        background-color: orange;
      }

      &.signed {
        background-color: ${colors.green};
      }
    }

    .shyft-info-wrapper {
      height: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;

      &.show {
        height: fit-content;
      }
    }

    .extra-info-header-wrapper {
      display: flex;
      justify-content: space-between;
      cursor: pointer;

      h4 {
        margin: 0;
      }

      i {
        &.expand::before {
          transform: rotate(180deg);
        }
      }
    }
  }
`;

export default DrawerShiftStyled;

function removeUnnecessaryProperties(object: any): any {
  delete object.end_time;
  delete object.start_time;
  delete object.type;

  if (object.pause) {
    delete object.pause.paid_time;
    delete object.pause.unpaid_time;
  }

  const tasksLength = object.tasks?.length;
  if (tasksLength) {
    for (let i = 0; i < tasksLength; i++) {
      delete object.tasks[i].end_time;
      delete object.tasks[i].start_time;
    }
  }

  if (object.end && object.start) {
    if (object.end < object.start) {
      object.end = object.end + 86400;
    }
  }

  return object;
}

const initialValues = {
  section: null,
  type: 'shift',
  tasks: [],
  pause: {
    paid: 0,
    paid_time: null,
    unpaid: 0,
    unpaid_time: null,
  },
  dayoff: {
    paid: true,
    halfDay: false,
  },
  count: 1,
};

import { client } from '@/ReactQueryProvider';
import apiV3 from '@/api/v3';
import AiButton from '@/components/button-ai';
import { useWindowSize } from '@/hooks/use-window-size';
import { track } from '@/lib/posthog';
import DateSelector from '@/pages/app/components/DateSelector';
import ModalProvisional from '@/pages/app/components/ModalProvisional';
import Options from '@/pages/app/components/Options';
import AppContext from '@/pages/app/context';
import { getSchedule } from '@/pages/app/hours/manage/api';
import colors from '@/styles/colors';
import { FeatureSlug, PackSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { getDatesBetweenDates, handleError, hasFeature, hasPack, isAdmin, lioWeekdays, pasteShiftDates } from '@/utils';
import { CloseOutlined } from '@ant-design/icons';
import { Button, Divider, Dropdown, Menu, Popover, Radio, Select, Tooltip, message, notification } from 'antd';
import axios from 'axios';
import { isNaN } from 'lodash';
import moment from 'moment';
import React, { Dispatch, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { batch, shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { useSyncShiftsWithUpdatePro, useUnpublishShifts, useValidateShifts } from '../hooks';
import OperationalViewFilters from '../operational/components/Filters';
import { ActionType, copyShifts, updateShiftsAndContextWithShiftResponse } from '../redux/actions';
import { InitialStateType } from '../redux/store';
import HeaderOptionDetails from './HeaderOptionDetails';
import ModalAddOccurrences from './ModalAddOccurrences';
import ModalApplyTurnoverTemplate from './ModalApplyTurnoverTemplate';
import ModalAssignShift from './ModalAssignShift';
import ModalChooseShiftTemplate from './ModalChooseShiftTemplate';
import ModalCreateShiftTemplate from './ModalCreateShiftTemplate';
import ModalDeleteShiftConfirmation from './ModalDeleteShiftConfirmation';
import ModalDeleteView from './ModalDeleteView';
import ModalGeneratingSchedule from './ModalGeneratingSchedule';
import ModalDuplicatePreviousWeek from './ModalDuplicatePreviousWeek';
import ModalImportWeek from './ModalImportWeek';
import ModalPasteMultipleFreeShifts from './ModalPasteMultipleFreeShifts';
import ModalPublishShifts from './ModalPublishShifts';
import ModalSaveView from './ModalSaveView';
import ModalTransferShifts from './ModalTransferShifts';
import GeneratePdf from './actions-old/GeneratePdf';
import GenerateScheduleModels from './actions-old/GenerateScheduleModels';
import PublishShifts from './actions-old/PublishShifts';
import ApplyTurnoverTemplate from './actions/ApplyTurnoverTemplate';
import AySync from './actions/AySync';
import CopyDay from './actions/CopyDay';
import CopyShifts from './actions/CopyShifts';
import DeleteDay from './actions/DeleteDay';
import DeleteMonth from './actions/DeleteMonth';
import DeleteShifts from './actions/DeleteShifts';
import DuplicatePreviousWeek from './actions/DuplicatePreviousWeek';
import ImportWeek from './actions/ImportWeek';
import LockingShifts from './actions/LockingShifts';
import PasteDay from './actions/PasteDay';
import PasteShifts from './actions/PasteShifts';
import PrintSchedules from './actions/PrintSchedules';
import SaveWeek from './actions/SaveWeek';
import SelectAllShifts from './actions/SelectAllShifts';
import UnpublishSelectedShifts from './actions/UnpublishSelectedShifts';
import UpdateProSync from './actions/UpdateProSync';
import AiPlanningPanel from './ai-planning-panel';
import { useAiSteps, useShiftAnimationQueue } from './ai-planning-panel/hooks';
import { AiHealthScore, AiPanelMode } from './ai-planning-panel/types';
import ComplianceButton from './compliance';
import { useComplianceSettings } from '@/pages/app/settings/hr/compliance/hooks';
import HeaderSmallDrawer from './drawers/HeaderSmallDrawer';
import ModalAutoPlanningReady from './modal-auto-planning-ready';
import ModalPrintSchedule from './print-modal';

interface Props {
  className?: string;
  isLoading: boolean;
  shiftsToApprove: string[];
  setShiftsToApprove: React.Dispatch<React.SetStateAction<string[]>>;
  shiftNotApprovedIds: string[];
  setShiftNotApprovedIds: React.Dispatch<React.SetStateAction<string[]>>;
  showStats: boolean;
  setShowStats: React.Dispatch<React.SetStateAction<boolean>>;
  turnover?: any;
}

interface ScheduleStreamEvent {
  message?: string;
  data?: any;
  timestamp?: string;
  final?: boolean;
  result?: any;
  type?: string;
  [key: string]: any;
}

const Header: React.FC<Props> = ({
  className,
  isLoading,
  shiftsToApprove,
  setShiftsToApprove,
  shiftNotApprovedIds,
  setShiftNotApprovedIds,
  showStats,
  setShowStats,
  turnover,
}) => {
  const {
    state: {
      activeDepartment,
      activeSection,
      tasks,
      sections,
      loadingWeeklyViews,
      weeklyViews,
      quotaTemplates,
      skills,
      userCategories,
      features,
      featuresContext,
    },
  } = useContext(AppContext);
  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  const {
    picker,
    selectedDate,
    startDate,
    endDate,
    filteredShiftsByUsers,
    clipboardHistory,
    shiftIdsToDelete,
    shiftsMap,
    showOpenShifts,
    selectedShifts,
    shiftIdsToPublish,
    shiftsToTransfer,
    comparisonTemplate,
    cycleNumber,
    scheduleModel,
    taskScheduler,
    productivityIndex,
    productivityIndexReal,
    showProductivityIndex,
    pasteMultipleFreeShiftsVisible,
    assignModalVisible,
    addOccurrencesModalVisible,
    monthly_selected_elements,
    monthly_selecting_elements,
    selected_shifts_on_shift_key,
    filterOptions,
    active_weekly_view,
    shiftsByUsers,
    showAbsences,
    usersMap,
    updateProShiftIds,
    updateProFailedShiftIds,
  } = useSelector(
    ({
      picker,
      selectedDate,
      startDate,
      endDate,
      filteredShiftsByUsers,
      clipboardHistory,
      shiftIdsToDelete,
      shiftsMap,
      showOpenShifts,
      selectedShifts,
      shiftIdsToPublish,
      shiftsToTransfer,
      comparisonTemplate,
      cycleNumber,
      scheduleModel,
      taskScheduler,
      productivityIndex,
      productivityIndexReal,
      showProductivityIndex,
      pasteMultipleFreeShiftsVisible,
      assignModalVisible,
      addOccurrencesModalVisible,
      selectedShift,
      monthly_selected_elements,
      monthly_selecting_elements,
      selected_shifts_on_shift_key,
      filterOptions,
      active_weekly_view,
      shiftsByUsers,
      showAbsences,
      usersMap,
      updateProShiftIds,
      updateProFailedShiftIds,
    }: InitialStateType) => ({
      picker,
      selectedDate,
      startDate,
      endDate,
      filteredShiftsByUsers,
      clipboardHistory,
      shiftIdsToDelete,
      shiftsMap,
      showOpenShifts,
      selectedShifts,
      shiftIdsToPublish,
      shiftsToTransfer,
      comparisonTemplate,
      cycleNumber,
      scheduleModel,
      taskScheduler,
      productivityIndex,
      productivityIndexReal,
      showProductivityIndex,
      pasteMultipleFreeShiftsVisible,
      assignModalVisible,
      addOccurrencesModalVisible,
      selectedShift,
      monthly_selected_elements,
      monthly_selecting_elements,
      selected_shifts_on_shift_key,
      filterOptions,
      active_weekly_view,
      shiftsByUsers,
      showAbsences,
      usersMap,
      updateProShiftIds,
      updateProFailedShiftIds,
    }),
    shallowEqual,
  );

  const [allShiftsSelected, setAllShiftsSelected] = useState<boolean>(false);
  const [shiftsToApproveCounter, setShiftsToApproveCounter] = useState<number>(0);
  const [shiftIds, setShiftIds] = useState<string[]>([]);
  const [showModalChooseShiftTemplate, setShowModalChooseShiftTemplate] = useState<'import' | 'compare' | null>(null);
  const [showModalCreateShiftTemplate, setShowModalCreateShiftTemplate] = useState<boolean>(false);
  const [isGeneratinPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState<boolean>(false);
  const [aiGenerationActive, setAiGenerationActive] = useState<boolean>(false);
  const [aiPanelVisible, setAiPanelVisible] = useState<boolean>(false);
  const [aiPanelMode, setAiPanelMode] = useState<AiPanelMode>('closed');
  const [aiStreamEvents, setAiStreamEvents] = useState<ScheduleStreamEvent[]>([]);
  const [aiStreamError, setAiStreamError] = useState<string | null>(null);
  const [aiAbortController, setAiAbortController] = useState<AbortController | null>(null);
  const [modalAutoPlanningReadyVisible, setModalAutoPlanningReadyVisible] = useState<boolean>(false);
  const [suggestedPlanningJson, setSuggestedPlanningJson] = useState<any | null>(null);
  const [aiHealthScore, setAiHealthScore] = useState<AiHealthScore | null>(null);

  // AI panel hooks
  const {
    steps: aiSteps,
    globalProgress: aiProgress,
    stats: aiStats,
    processEvent: processAiEvent,
    reset: resetAiSteps,
    completeAll: completeAllSteps,
    updateStats: updateAiStats,
  } = useAiSteps();
  const {
    enqueueAll: enqueueShifts,
    renderedShifts: aiRenderedShifts,
    clear: clearAnimationQueue,
  } = useShiftAnimationQueue();
  const [saveViewModalVisible, setSaveViewModalVisible] = useState<boolean>(false);
  const [importWeekVisible, setImportWeekVisible] = useState<boolean>(false);
  const [duplicateWeekVisible, setDuplicateWeekVisible] = useState<boolean>(false);
  const [deleteViewModalVisible, setDeleteViewModalVisible] = useState<boolean>(false);
  const [headerSmallDrawerVisible, setHeaderSmallDrawerVisible] = useState<boolean>(false);
  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [moreDropdownVisible, setMoreDropdownVisible] = useState<boolean>(false);
  const [modalApplyTurnoverTemplateVisible, setModalApplyTurnoverTemplateVisible] = useState<boolean>(false);
  const { windowSize } = useWindowSize();
  const [timestamp, setTimestamp] = useState<number | null>(null);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });

  // Compliance is a Pro-pack feature on the new pricing. Legacy accounts
  // (newPricing=false, packs=[]) are grandfathered in. The master toggle in
  // Settings > HR > Compliance must also be on. The settings hook caches the
  // response (30s staleTime) so re-mounting the planning header does not
  // hammer the endpoint, and we skip the query entirely when not available.
  const isCompliancePackAvailable = !featuresContext?.newPricing || hasPack(featuresContext, PackSlug.PRO);
  const { settings: complianceSettings } = useComplianceSettings({ enabled: isCompliancePackAvailable });
  const complianceEnabled = isCompliancePackAvailable && !!complianceSettings?.enabled;

  const { syncShiftsWithUpdatePro } = useSyncShiftsWithUpdatePro(() => {
    message.success(t('schedule.update-pro.shifts-synced-with-update-pro'));
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: [],
    });
  });

  const futureSelectedShifts = useMemo(() => {
    const shiftIds: string[] = [];
    const futureShifts: {
      id: string;
      validated: boolean;
      shyftType: number;
    }[] = [];

    if (selectedShifts.size > 0) {
      selectedShifts.forEach((id) => shiftIds.push(id));
    } else {
      selected_shifts_on_shift_key?.forEach((s) => {
        if (s.id) {
          shiftIds.push(s.id);
        }
      });
    }

    shiftIds.forEach((id) => {
      const shift = shiftsMap.get(id);
      if (moment.unix(shift?.start || 0).isAfter(moment().endOf('day')) || isAdmin(activeDepartment!.role!)) {
        futureShifts.push({
          id: shift?.id!,
          validated: shift?.validated || false,
          shyftType: shift?.shyftType!,
        });
      }
    });

    return futureShifts;
  }, [selectedShifts, selected_shifts_on_shift_key, activeDepartment]);
  const shiftsToUnlock = useMemo(() => futureSelectedShifts.filter((s) => s.validated && s.shyftType === 1), [
    futureSelectedShifts,
  ]);
  const shiftsToLock = useMemo(() => futureSelectedShifts.filter((s) => !s.validated && s.shyftType === 1), [
    futureSelectedShifts,
  ]);

  const selectedUnpublishedShifts = useMemo((): string[] => {
    const shiftIds: string[] = [];

    if (selectedShifts.size > 0) {
      selectedShifts.forEach((id) => shiftIds.push(id));
    } else {
      selected_shifts_on_shift_key?.forEach((s) => {
        if (s.id) {
          shiftIds.push(s.id);
        }
      });
    }

    return shiftIds.filter((id) => shiftsMap.get(id)?.approved === true);
  }, [selectedShifts, selected_shifts_on_shift_key]);

  const { validateShifts: lockShifts, isLoading: lockShiftsLoading } = useValidateShifts(async () => {
    await refetchSchedule(shiftsToUnlock.map((s) => s.id));
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: shiftsToUnlock.map((s) => s.id),
    });
  });
  const { validateShifts: unlockShifts, isLoading: unlockShiftsLoading } = useValidateShifts(async () => {
    await refetchSchedule();
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: shiftsToLock.map((s) => s.id),
    });
  });
  const { unpublishShifts, isLoading: unpublishLoading } = useUnpublishShifts(
    () => {
      refetchSchedule();
      message.success(t('schedule.more-menu.unpublish-complete'));
    },
    () => message.info(t('schedule.more-menu.unpublish-triggered')),
  );
  const history = useHistory();

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  // Fetch AI-generated shift IDs on page load and when week/department changes
  useEffect(() => {
    if (!activeDepartment?.id || !startDate || !endDate) return;

    let cancelled = false;

    const fetchAiShiftIds = async () => {
      try {
        const aiResponse = await apiV3<{ ai_shift_ids: number[] }>(
          `v3/schedule/ai-shift-ids?department_id=${activeDepartment.id}&start_date=${startDate.format(
            'YYYY-MM-DD',
          )}&end_date=${endDate.format('YYYY-MM-DD')}`,
        );
        if (cancelled) return;
        if (aiResponse?.response?.ai_shift_ids?.length) {
          hoursDispatch({
            type: 'SET_AI_GENERATED_SHIFT_IDS',
            payload: aiResponse.response.ai_shift_ids.map(String),
          });
        } else {
          hoursDispatch({
            type: 'SET_AI_GENERATED_SHIFT_IDS',
            payload: [],
          });
        }
      } catch {
        // AI badge is not critical — silently fail
      }
    };

    fetchAiShiftIds();

    return () => {
      cancelled = true;
    };
  }, [activeDepartment?.id, startDate, endDate]);

  useEffect(() => {
    const shiftNotApprovedIds = [];
    const shiftIds = [];

    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: [],
    });

    const filteredShiftsByUsersLenght = filteredShiftsByUsers.length;
    for (let i = 0; i < filteredShiftsByUsersLenght; i++) {
      const filterdShiftsByUser = filteredShiftsByUsers[i].shifts;
      const filterdShiftsByUserLength = filterdShiftsByUser.length;
      for (let j = 0; j < filterdShiftsByUserLength; j++) {
        const shift = filterdShiftsByUser[j];
        if (shift.shyftType === 3 || (!showOpenShifts && !shift.userRecordId)) {
          continue;
        }
        shiftIds.push(shift.id!);
        if (!shift.approved) {
          shiftNotApprovedIds.push(shift.id!);
        }
      }
    }

    setShiftIds(shiftIds);
    setShiftNotApprovedIds(shiftNotApprovedIds);
    setShiftsToApprove(shiftNotApprovedIds);
    // eslint-disable-next-line
  }, [filteredShiftsByUsers, showOpenShifts]);

  useEffect(() => {
    const shiftsToApprove: string[] = [];
    const selectedShiftsLength = selectedShifts.size;
    if (selectedShiftsLength) {
      for (const id of selectedShifts) {
        const shift = shiftsMap.get(id);
        if (shift && !shift.approved) {
          shiftsToApprove.push(shift.id!);
        }
      }
      setShiftsToApprove(shiftsToApprove);
      if (selectedShiftsLength !== shiftIds.length && !activeSection) {
        setAllShiftsSelected(false);
      } else {
        setAllShiftsSelected(true);
      }
    } else {
      setAllShiftsSelected(false);
      setShiftsToApprove(shiftNotApprovedIds);
    }
  }, [selectedShifts]);
  // Handlers

  useEffect(() => {
    let counter = 0;
    for (const shiftId of shiftsToApprove) {
      const count = shiftsMap.get(shiftId)?.count || 1;
      counter += count;
    }
    setShiftsToApproveCounter(counter);
  }, [shiftsToApprove]);

  const onDatePickerChange = (date: moment.Moment | null) => {
    if (date) {
      history.push(`/app/hours/manage/${picker}/${date.format('YYYY-MM-DD')}`);
      hoursDispatch({
        type: 'SET_MONTHLY_SELECTED_ELEMENTS',
        payload: [],
      });
      hoursDispatch({
        type: 'SET_MONTHLY_SELECTING_ELEMENTS',
        payload: false,
      });
      hoursDispatch({
        type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
        payload: null,
      });
    }
  };

  const section = useMemo(() => {
    return sections.find((x) => x.id === activeSection);
  }, [activeSection, sections]);

  const onArrowClick = (value: number) => {
    const date = moment(selectedDate).add(
      value,
      picker == 'operational' ? 'day' : picker == 'services' ? 'week' : picker,
    );
    if (
      (picker === 'day' || picker == 'operational') &&
      !(activeDepartment?.scheduleParams as any)?.[lioWeekdays[date.weekday()]]
    ) {
      if (value > 0) {
        onArrowClick(value + 1);
      } else {
        onArrowClick(value - 1);
      }
      return;
    }
    const formattedDate = date.format('YYYY-MM-DD');
    history.push(`/app/hours/manage/${picker}/${formattedDate}`);
  };

  const refetchSchedule = async (
    weeklySelectedShifts: string[] = [],
    monthlySelectedShifts: IShift[] | null = null,
  ) => {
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

    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: weeklySelectedShifts,
    });
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
      payload: monthlySelectedShifts,
    });

    // Fetch AI-generated shift IDs from backend
    if (activeDepartment?.id) {
      try {
        const aiResponse = await apiV3<{ ai_shift_ids: number[] }>(
          `v3/schedule/ai-shift-ids?department_id=${activeDepartment.id}&start_date=${startDate.format(
            'YYYY-MM-DD',
          )}&end_date=${endDate.format('YYYY-MM-DD')}`,
        );
        if (aiResponse?.response?.ai_shift_ids?.length) {
          hoursDispatch({
            type: 'SET_AI_GENERATED_SHIFT_IDS',
            payload: aiResponse.response.ai_shift_ids.map(String),
          });
        } else {
          hoursDispatch({
            type: 'SET_AI_GENERATED_SHIFT_IDS',
            payload: [],
          });
        }
      } catch {
        // Silently fail — AI badge is not critical
      }
    }
  };

  const handleAllSelectedShifts = () => {
    let shifts = shiftIds;
    if (!isAdmin(activeDepartment!.role!)) {
      shifts = shifts.filter((id) => shiftsMap.get(id)?.locked == false);
    }
    if (picker !== 'month') {
      if (selectedShifts.size === 0 || !allShiftsSelected) {
        if (activeSection) {
          hoursDispatch({
            type: 'SET_SELECTED_SHIFTS',
            payload: shifts.filter((id) => shiftsMap.get(id)?.section?.id === activeSection),
          });
        } else {
          hoursDispatch({
            type: 'SET_SELECTED_SHIFTS',
            payload: [...shifts],
          });
        }
      } else {
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS',
          payload: [],
        });
      }
    } else {
      setAllShiftsSelected(!allShiftsSelected);
      if (!allShiftsSelected) {
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
          payload: shifts.map((shift) => {
            return { id: shift };
          }),
        });
      } else {
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
          payload: null,
        });
      }
    }
  };

  const handleDeleteShifts = () => {
    hoursDispatch({
      type: 'SET_SHIFT_IDS_TO_DELETE',
      payload: [...selectedShifts],
    });
  };

  const handleCopyShifts = () => {
    copyShifts(hoursDispatch, {
      ids: [...selectedShifts],
    });
  };

  const handlePasteShifts = () => {
    hoursDispatch({
      type: 'SET_IS_LOADING',
      payload: true,
    });

    const shifts: IShift[] = [];
    const shiftsToCopy = clipboardHistory?.shifts || [];
    const difference = startDate.unix() - clipboardHistory!.startDate.unix();
    for (const shift of shiftsToCopy) {
      shifts.push({
        id: shift.id,
        ...pasteShiftDates(shift.start!, shift.end!, shift.start! + difference),
      });
    }

    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/shifts`,
        {
          shifts,
        },
        {
          params: {
            departmentId: activeDepartment?.id,
            sectionId: activeSection,
            picker,
            startDate: startDate.unix(),
            endDate: endDate.unix(),
          },
        },
      )
      .then((response) => {
        updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
          department: activeDepartment!,
          picker,
          startDate,
          endDate,
          activeSection,
          skills,
          userStatus: userCategories,
        });
        const { totalErrors = 0 } = response.data.message;
        if (totalErrors) {
          if (totalErrors > 1) {
            message.error(t('SCHEDULE.PASTE_SHIFTS_ERROR', { count: totalErrors }));
          } else {
            message.error(t('SCHEDULE.PASTE_SHIFT_ERROR'));
          }
        }
      })
      .catch((error) => {})
      .finally(() => {
        hoursDispatch({
          type: 'SET_IS_LOADING',
          payload: false,
        });
      });
    setMoreDropdownVisible(false);
  };

  const handleShiftUnpublish = () => {
    unpublishShifts({ shiftIds: selectedUnpublishedShifts });
  };

  const onGeneratePdf = () => {
    setIsGeneratingPdf(true);
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/operations/publish-shifts`, {
        sectionId: activeSection,
        departmentId: activeDepartment?.id,
        generate: true,
        start: startDate.unix(),
      })
      .then(() => {
        setIsGeneratingPdf(false);
        notification.open({
          message: t('SHIFTS.GENERATE_SCHEDULE.MESSAGE'),
          type: 'info',
        });
      })
      .catch(() => {
        setIsGeneratingPdf(false);
        notification.open({
          message: t('SHIFTS.GENERATE_SCHEDULE.ERROR'),
          type: 'error',
        });
      });
  };

  const onRemoveComparison = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/operations/week-comparison`,
        {
          startDate: startDate.unix(),
          shiftTemplateId: null,
          departmentId: activeDepartment?.id,
          sectionId: activeSection,
        },
        {
          params: {
            endDate: endDate.unix(),
            picker,
          },
        },
      )
      .then((response) => {
        updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
          department: activeDepartment!,
          picker,
          startDate,
          endDate,
          activeSection,
          skills,
          userStatus: userCategories,
        });
      })
      .catch((error) => {
        notification.open({
          message: t('GLOBAL.AN_ERROR_OCCURRED'),
          type: 'error',
        });
      });
  };

  const cancelMonthlySelectingElements = () => {
    hoursDispatch({
      type: 'SET_MONTHLY_SELECTING_ELEMENTS',
      payload: false,
    });
    monthly_selected_elements.map((el: HTMLElement) => el.classList.remove('highlight'));
    hoursDispatch({
      type: 'SET_MONTHLY_SELECTED_ELEMENTS',
      payload: [],
    });
  };

  const cancelSelectedOnShift = () => {
    setAllShiftsSelected(false);
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
      payload: null,
    });
  };

  const deleteSelectedShifts = () => {
    if (selected_shifts_on_shift_key) {
      hoursDispatch({
        type: 'SET_SHIFT_IDS_TO_DELETE',
        payload: selected_shifts_on_shift_key.map((shift) => shift.id) as any,
      });
    }
  };

  const onWeeklyViewChange = (value: string) => {
    const weekly_view = weeklyViews.find((wv) => wv.id == value);
    if (value && weekly_view) {
      hoursDispatch({
        type: 'SET_ACTIVE_WEEKLY_VIEW',
        payload: weekly_view,
      });
    } else {
      hoursDispatch({
        type: 'SET_ACTIVE_WEEKLY_VIEW',
        payload: null,
      });
    }
    let newSections: string[] = [];
    let newSkills: string[] = [];
    let newUsers: string[] = [];
    let newStatuses: string[] = [];
    let newAttributes: string[] = [];
    let newTags: string[] = [];
    if (weekly_view?.sections) {
      newSections = weekly_view.sections.map((el) => `section.${el}`);
    }
    if (weekly_view?.skills) {
      newSkills = weekly_view.skills.map((el) => `skill.${el}`);
    }
    if (weekly_view?.users) {
      newUsers = weekly_view.users.map((el) => `user.${el}`);
    }
    if (weekly_view?.statuses) {
      newStatuses = weekly_view.statuses.map((el) => `userCategory.${el}`);
    }
    if (weekly_view?.attributes) {
      newAttributes = weekly_view.attributes.map((el) => `attribut.${el}`);
    }
    if (weekly_view?.tags) {
      newTags = weekly_view.tags.map((el) => `tags.${el}`);
    }
    const res = [...newSections, ...newSkills, ...newUsers, ...newStatuses, ...newAttributes, ...newTags];
    batch(() => {
      hoursDispatch({
        type: 'SET_FILTER_OPTIONS',
        payload: res,
      });
      hoursDispatch({
        type: 'UPDATE_FILTERED_SHIFTS',
        payload: { department: activeDepartment },
      });
    });
  };

  const toggleActionsDrawer = () => {
    setHeaderSmallDrawerVisible(!headerSmallDrawerVisible);
  };

  let shyftTypes = [1];
  if (showAbsences) {
    shyftTypes = [1, 2];
  } else {
    shyftTypes = [1];
  }

  const shiftsByUsersWithoutFreeShifts = shiftsByUsers.map(({ user, shifts }) => ({
    user,
    shifts: shifts
      .filter(
        (shift) =>
          (!activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
            shift.shyftType &&
            shyftTypes.includes(shift.shyftType) &&
            shift.userRecordId !== null) ||
          (activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
            shift.shyftType &&
            shyftTypes.includes(shift.shyftType)) ||
          shift.userRecordId === null,
      )
      .filter((shift) => (shift.shyftType !== 2 ? true : shift.dayoff && shift.dayoff.paid == true ? true : false))
      .filter((shift) => shift.hide == false),
  }));

  const weekDates = getDatesBetweenDates(startDate, startDate);
  const valuesForSameDay = turnover
    ? weekDates
        .map((dateString) => {
          const timestamp = moment(dateString).unix();
          if (turnover.hasOwnProperty(timestamp)) {
            return turnover[timestamp] || null;
          } else {
            return null;
          }
        })
        .filter((value) => value !== null)
    : [];

  const totalHours = shiftsByUsersWithoutFreeShifts.reduce((result: any, item) => {
    item.shifts.forEach((shift) => {
      let shiftStart = moment.unix(shift.start!);
      let shiftEnd = moment.unix(shift.end!);
      const dayKey = shiftStart.format('YYYY-MM-DD');
      const unpaidPause = shift.pause?.unpaid;
      const paidPause = shift.pause?.paid;
      const durationInHours = shiftEnd.diff(shiftStart, 'hours', true);

      const turnoverForDay = turnover ? turnover[moment(dayKey).startOf('day').unix()] : null;

      if (turnoverForDay && turnoverForDay.type == 'real') {
        const workTime = shift.clocking
          ? shift.clocking.reduce((value, clocking) => {
              if (!clocking.end) {
                return value + 0;
              }
              return value + (clocking.worktime ? clocking.worktime / 60 : 0 || 0);
            }, 0)
          : shift.shyftType == 1
          ? durationInHours - (unpaidPause ? unpaidPause / 3600 : 0) + (paidPause ? paidPause / 3600 : 0)
          : durationInHours - (unpaidPause ? unpaidPause / 3600 : 0) + (paidPause ? paidPause / 3600 : 0) * 60;

        if (turnoverForDay && turnoverForDay.type == 'real' && !shift.approved) {
          result[dayKey] = (result[dayKey] || 0) + 0;
        } else {
          result[dayKey] = (result[dayKey] || 0) + workTime;
        }
      }

      if (shiftStart.isSame(startDate, 'day') && turnoverForDay && turnoverForDay.type != 'real') {
        result[dayKey] =
          (result[dayKey] || 0) +
          durationInHours -
          (unpaidPause ? unpaidPause / 3600 : 0) +
          (paidPause ? paidPause / 3600 : 0);
      }
    });

    weekDates.forEach((day) => {
      if (!result[day]) {
        result[day] = 0;
      }
    });

    return Object.keys(result)
      .sort()
      .reduce((sortedResult: any, key) => {
        sortedResult[key] = result[key];
        return sortedResult;
      }, {});
  }, {});

  const shiftsCost = shiftsByUsersWithoutFreeShifts.reduce((result: any, item) => {
    item.shifts.forEach((shift) => {
      const shiftMoment = moment.unix(shift.start!);

      // Check if the shift is in the current week
      if (shiftMoment.isSameOrAfter(startDate, 'day')) {
        const dayKey = shiftMoment.format('YYYY-MM-DD');
        const turnoverOfDay = turnover ? turnover[moment(dayKey).startOf('day').unix()] : null;
        const user = shift.userRecordId ? usersMap.get(shift.userRecordId!) : null;

        const price =
          shift.clocking && user && user.hourlyRate
            ? shift.clocking.reduce((result, item) => {
                if (!item.worktime) return result;
                if (!user.hourlyRate) return result;
                return result + (item.worktime / 60) * user.hourlyRate;
              }, 0)
            : shift.price;

        if (turnoverOfDay && turnoverOfDay.type == 'real' && !shift.approved) {
          result[dayKey] = (result[dayKey] || 0) + 0;
        } else {
          result[dayKey] = (result[dayKey] || 0) + price;
        }
      }
    });

    weekDates.forEach((day) => {
      if (!result[day]) {
        result[day] = 0;
      }
    });

    return Object.keys(result)
      .sort()
      .reduce((sortedResult: any, key) => {
        sortedResult[key] = result[key];
        return sortedResult;
      }, {});
  }, {});

  const translationsByUnit = {
    ca: 'SCHEDULE.NO_TURNOVER',
    table_reservations: 'SCHEDULE.NO_EVENTS',
    number_of_events: 'SCHEDULE.NO_TABLES',
  };
  const productivityBySectionEnabled = activeDepartment?.scheduleParams?.productivity_by_section_enabled;
  const showInsightBasedOnSections =
    (!productivityBySectionEnabled && activeSection === undefined) ||
    (productivityBySectionEnabled && activeSection !== undefined);
  const turnoverForDay =
    turnover &&
    turnover[startDate.startOf('day').unix()] &&
    (turnover[startDate.startOf('day').unix()].value || turnover[startDate.startOf('day').unix()].provisional);
  const productivityCoefficient = activeDepartment?.scheduleParams?.coefficient || 1;
  const productivityDefaultHours = activeDepartment?.scheduleParams?.default_hours || 0;
  const productivity = valuesForSameDay.map((data, index) => {
    const productivityCalculationType =
      activeDepartment?.scheduleParams?.productivity_calculation_type || 'HOURS_WORKED';
    if (data && data.value !== null) {
      if (productivityCalculationType === 'HOURS_WORKED') {
        return Number(
          Number(data.value / (totalHours[weekDates[index]] + productivityDefaultHours)) * productivityCoefficient,
        ).toFixed(2);
      } else {
        return Number(
          Number(data.value / (shiftsCost[weekDates[index]] + productivityDefaultHours)) * productivityCoefficient,
        ).toFixed(2);
      }
    } else {
      return null;
    }
  });

  const onCopyDay = () => {
    copyShifts(hoursDispatch, {
      ids: [...shiftIds],
    });
  };

  // Re-syncing an already-synced shift can fail and unpublish it while its contract survives.
  // Failed shifts stay selectable so they can be retried.
  const updateProSyncableSelectedShifts = new Set(
    [...selectedShifts].filter((id) => !updateProShiftIds?.includes(id) || !!updateProFailedShiftIds?.includes(id)),
  );

  const onMultipleUpdateProSync = () => {
    setMoreDropdownVisible(false);
    syncShiftsWithUpdatePro([...updateProSyncableSelectedShifts]);
  };

  const onMultipleAySync = () => {
    setMoreDropdownVisible(false);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/ay/sync-multiple-shifts`,
        {
          shiftIds: [...selectedShifts],
        },
        { params: { departmentId: activeDepartment?.id } },
      )
      .then(() => {
        message.success(t('USERS.AY_USERS_SYNCED'));
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS',
          payload: [],
        });
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onDeleteDay = () => {
    hoursDispatch({
      type: 'SET_SHIFT_IDS_TO_DELETE',
      payload: [...shiftIds],
    });
  };

  const onPickerChange = (value: string) => {
    // The five views are already distinct routes, so the screen name covers them. This event adds
    // what the URL does not say: the switch was deliberate, and which view it came from.
    track('schedule_view_changed', { view: value.toUpperCase(), previous_view: picker.toUpperCase() });
    history.push(`/app/hours/manage/${value}/${selectedDate.format('YYYY-MM-DD')}`);
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS',
      payload: [],
    });
    hoursDispatch({
      type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
      payload: null,
    });
  };

  const MoreMenu = (
    <Menu style={{ borderRadius: 10, border: '1px solid #EFEFEF', padding: '5px 0' }}>
      {picker !== 'day' &&
        picker !== 'operational' &&
        filteredShiftsByUsers.reduce((a, b) => a + b.shifts.length, 0) > 0 && (
          <SelectAllShifts allShiftsSelected={allShiftsSelected} onClick={handleAllSelectedShifts} />
        )}
      {selectedUnpublishedShifts.length > 0 && (
        <UnpublishSelectedShifts onClick={() => handleShiftUnpublish()} loading={unpublishLoading} />
      )}
      {['week', 'services', 'month'].includes(picker) &&
        shiftsToLock.length > 0 &&
        activeDepartment?.scheduleParams?.validateShifts &&
        isAdmin(activeDepartment.role!) && (
          <LockingShifts
            lock={true}
            count={shiftsToLock.length}
            loading={lockShiftsLoading}
            onClick={() => lockShifts({ shifts: shiftsToLock })}
          />
        )}
      {['week', 'services', 'month'].includes(picker) &&
        shiftsToUnlock.length > 0 &&
        activeDepartment?.scheduleParams?.validateShifts &&
        isAdmin(activeDepartment.role!) && (
          <LockingShifts
            lock={false}
            count={shiftsToUnlock.length}
            loading={unlockShiftsLoading}
            onClick={() => unlockShifts({ shifts: shiftsToUnlock })}
          />
        )}
      {hasFeature(features, FeatureSlug.SCHEDULE_PRINT) && (
        <PrintSchedules
          onClick={() => {
            setPrintModalVisible((prev) => !prev);
            setMoreDropdownVisible(false);
          }}
        />
      )}
      {(hasFeature(features, FeatureSlug.SCHEDULE_PRINT) || hasFeature(features, FeatureSlug.SCHEDULE_MODELS)) &&
        picker == 'week' && (
        <SaveWeek
          setShowModalCreateShiftTemplate={setShowModalCreateShiftTemplate}
          onClick={() => setMoreDropdownVisible(false)}
        />
      )}
      {(hasFeature(features, FeatureSlug.SCHEDULE_PRINT) || hasFeature(features, FeatureSlug.SCHEDULE_MODELS)) &&
        picker == 'week' && (
        <ImportWeek setImportWeekVisible={setImportWeekVisible} onClick={() => setMoreDropdownVisible(false)} />
      )}
      {(hasFeature(features, FeatureSlug.SCHEDULE_PRINT) || hasFeature(features, FeatureSlug.SCHEDULE_MODELS)) &&
        picker == 'week' && (
        <DuplicatePreviousWeek
          setDuplicateWeekVisible={setDuplicateWeekVisible}
          onClick={() => setMoreDropdownVisible(false)}
        />
      )}
      {(hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || activeDepartment?.ay_core) && picker == 'week' && (
        <AySync selectedShifts={selectedShifts} onClick={onMultipleAySync} />
      )}
      {hasFeature(features, FeatureSlug.UPDATE_PRO) && picker == 'week' && activeDepartment?.up_core && (
        <UpdateProSync selectedShifts={updateProSyncableSelectedShifts} onClick={onMultipleUpdateProSync} />
      )}
      {(picker == 'week' || picker == 'day') &&
        hasFeature(features, FeatureSlug.PERFORMANCE) &&
        (activeDepartment?.scheduleParams?.productivity_by_section_enabled === false || !!activeSection) &&
        activeDepartment?.scheduleParams?.staff_quota_calculation_method !== 'disabled' && (
          <ApplyTurnoverTemplate
            onTurnoverTemplateVisibilityChange={(newVisibility) => setModalApplyTurnoverTemplateVisible(newVisibility)}
          />
        )}
      {picker === 'day' && <CopyDay onClick={onCopyDay} />}
      {picker === 'week' && <CopyShifts selectedShifts={selectedShifts} onClick={handleCopyShifts} />}
      {picker === 'day' && <PasteDay clipboard={clipboardHistory} onClick={handlePasteShifts} />}
      {picker === 'week' && <PasteShifts clipboard={clipboardHistory} onClick={handlePasteShifts} />}
      {picker === 'day' && <DeleteDay shiftIds={shiftIds} onClick={onDeleteDay} />}
      {(picker === 'week' || picker == 'services') && (
        <DeleteShifts selectedShifts={selectedShifts} onClick={handleDeleteShifts} />
      )}
      {picker === 'month' && (
        <DeleteMonth selected_shifts_on_shift_key={selected_shifts_on_shift_key} onClick={deleteSelectedShifts} />
      )}
    </Menu>
  );

  const MoreDropdown = (
    <Dropdown
      className="more-dropdown"
      overlay={MoreMenu}
      placement="bottomRight"
      visible={moreDropdownVisible}
      onVisibleChange={(value) => setMoreDropdownVisible(value)}
    >
      <Button className="trigger-btn" type="primary" id="schedule_more_btn">
        {t('GLOBAL.MORE')} <i className="icon-down-dir" />
      </Button>
    </Dropdown>
  );

  const abortAiGeneration = () => {
    if (aiAbortController) {
      aiAbortController.abort();
      setAiAbortController(null);
    }
  };

  const handleCloseAiPanel = () => {
    if (aiGenerationActive) {
      abortAiGeneration();
    }
    setAiPanelVisible(false);
    setAiPanelMode('closed');
  };

  const handleAiValidateAll = () => {
    // Shifts are already created in DB by the backend stream.
    // Simply close the panel.
    setAiPanelVisible(false);
    setAiPanelMode('closed');
  };

  const handleFinalSchedule = (result: any) => {
    if (!result) return;

    if (result.generated_schedule) {
      setSuggestedPlanningJson(result);
      return;
    }

    if (result.shifts) {
      setSuggestedPlanningJson({ generated_schedule: result });
    }
  };

  const getGeneratedScheduleContainer = (payload: any): any | null => {
    if (!payload) {
      return null;
    }

    if (payload.generated_schedule?.shifts) {
      return payload;
    }

    if (payload.data?.generated_schedule?.shifts) {
      return payload.data;
    }

    if (payload.shifts) {
      return { generated_schedule: payload };
    }

    return null;
  };

  const parseSseSegment = (segment: string) => {
    const lines = segment.split('\n');
    const dataLines: string[] = [];
    let eventName: string | undefined;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return;
      }
      if (trimmed.startsWith('event:')) {
        eventName = trimmed.replace(/^event:\s*/, '');
      } else if (trimmed.startsWith('data:')) {
        dataLines.push(trimmed.replace(/^data:\s*/, ''));
      }
    });

    return {
      eventName,
      dataPayload: dataLines.join('\n'),
    };
  };

  const startAiGeneration = async () => {
    if (!activeDepartment) return;
    if (aiGenerationActive) return;

    const departmentId = activeDepartment.id ? Number(activeDepartment.id) : null;
    if (!departmentId || Number.isNaN(departmentId)) {
      message.error(t('SCHEDULE.AI.MISSING_DEPARTMENT'));
      return;
    }

    const payload: Record<string, any> = {
      department_id: departmentId,
      start_date: startDate.format('YYYY-MM-DD'),
      end_date: endDate.format('YYYY-MM-DD'),
      stream: true,
      generate_shifts: true,
      strict_skills: activeDepartment.ai?.ai_planning_strict_skills ?? false,
      historical_months: 3,
    };

    if (activeSection) {
      payload.section_id = activeSection;
    }

    if (activeDepartment.ai?.ai_planning_generation_default_prompt) {
      payload.description = activeDepartment.ai.ai_planning_generation_default_prompt;
    }

    setAiStreamEvents([]);
    setAiStreamError(null);
    setAiGenerationActive(true);
    resetAiSteps();
    clearAnimationQueue();
    setAiHealthScore(null);
    hoursDispatch({ type: 'SET_AI_GENERATED_SHIFT_IDS', payload: [] });
    setAiPanelVisible(true);
    setAiPanelMode('generating');

    const controller = new AbortController();
    setAiAbortController(controller);

    try {
      const { rawResponse } = await apiV3<ReadableStream<Uint8Array> | null>('v3/schedule/propose', {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          Accept: 'text/event-stream',
        },
        responseType: 'stream',
        signal: controller.signal,
      });

      if (!rawResponse?.body) {
        throw new Error('EMPTY_STREAM');
      }

      const reader = rawResponse.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const shiftDispatchQueue: IShift[] = [];

      while (true) {
        // Check if the generation was cancelled
        if (controller.signal.aborted) {
          reader.cancel();
          break;
        }
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const segments = buffer.split('\n\n');
        buffer = segments.pop() || '';

        segments.forEach((segment) => {
          const { eventName, dataPayload } = parseSseSegment(segment);

          if (!dataPayload || dataPayload === '[DONE]') {
            return;
          }

          try {
            const event: ScheduleStreamEvent = JSON.parse(dataPayload);

            if (eventName && !event.type) {
              event.type = eventName;
            }

            setAiStreamEvents((prev) => [...prev, event]);

            // Process through new AI steps hook
            const extractedShifts = processAiEvent(event);
            if (extractedShifts && extractedShifts.length > 0) {
              enqueueShifts(extractedShifts);
            }

            // Queue individual shifts for staggered rendering on the grid
            const msg = (event.message ?? '').toLowerCase();
            if (
              (msg.includes('shift créé') || msg.includes('shift_created')) &&
              event.data &&
              typeof event.data === 'object' &&
              event.data.id
            ) {
              shiftDispatchQueue.push(event.data as IShift);
            }

            const schedulePayload =
              getGeneratedScheduleContainer(event) ??
              getGeneratedScheduleContainer(event.result) ??
              getGeneratedScheduleContainer(event.data);

            if (schedulePayload) {
              handleFinalSchedule(schedulePayload);
            }
          } catch (parseError) {
            // Ignore malformed SSE chunk
          }
        });
      }

      // If stream was aborted, skip dispatch and go to finalization
      if (controller.signal.aborted) {
        setAiPanelMode('finalization');
        refetchSchedule();
        return;
      }

      // Stream finished — dispatch queued shifts one by one with 50ms delay
      // so the user sees them appear progressively on the grid
      const employeeSet = new Set<string>();
      for (let i = 0; i < shiftDispatchQueue.length; i++) {
        // Stop dispatching if generation was cancelled
        if (controller.signal.aborted) {
          break;
        }
        const shift = shiftDispatchQueue[i];
        // Track as AI-generated BEFORE adding to grid so the component mounts with the class
        hoursDispatch({
          type: 'ADD_AI_GENERATED_SHIFT_IDS',
          payload: [shift.id!],
        });
        hoursDispatch({
          type: 'ADD_SHIFTS',
          payload: [shift],
        });
        // Update live stats in the panel
        if (shift.userRecordId) {
          employeeSet.add(shift.userRecordId);
        }
        updateAiStats({
          shiftsGenerated: i + 1,
          shiftsTotal: shiftDispatchQueue.length,
          employeesPlanned: employeeSet.size,
          employeesTotal: employeeSet.size,
        });
        if (i < shiftDispatchQueue.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }

      // If cancelled during staggered dispatch, go to finalization with whatever was dispatched
      if (controller.signal.aborted) {
        completeAllSteps();
        setAiPanelMode('finalization');
        refetchSchedule();
        return;
      }

      // Transition to finalization
      completeAllSteps();
      setAiPanelMode('finalization');
      // Final refetch to ensure grid is fully in sync
      refetchSchedule();
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        setAiStreamError(t('SCHEDULE.AI.GENERATION_CANCELLED'));
        setAiPanelMode('finalization');
        refetchSchedule();
      } else if (error?.message === 'EMPTY_STREAM') {
        setAiStreamError(t('SCHEDULE.AI.EMPTY_STREAM'));
      } else {
        setAiStreamError(error?.response?.error || error?.message || t('GLOBAL.AN_ERROR_OCCURRED'));
        handleError(error);
      }
    } finally {
      setAiGenerationActive(false);
      setAiAbortController(null);
    }
  };

  return (
    <header className={className}>
      <div className="left" style={{ gap: picker == 'operational' ? 10 : 0 }}>
        <div className="actions">
          <Button type="ghost" onClick={toggleActionsDrawer}>
            <i className="icon-settings" />
          </Button>
        </div>
        {picker !== 'operational' && (
          <div className="select-view-container">
            {picker == 'week' && !loadingWeeklyViews && weeklyViews && weeklyViews.length ? (
              <Select
                placeholder={<p style={{ color: '#fff' }}>{t('WEEKLY_VIEWS.PLACEHOLDER')}</p>}
                style={{ marginRight: 10 }}
                allowClear
                onChange={onWeeklyViewChange}
                value={active_weekly_view?.id}
                className="weekly-views-selector"
              >
                {weeklyViews.map((wv) => (
                  <Select.Option key={`weekly_view_${wv.id}`} value={wv.id!}>
                    {wv.name}
                  </Select.Option>
                ))}
              </Select>
            ) : (
              ''
            )}
          </div>
        )}
        {picker == 'operational' && <OperationalViewFilters />}
        <div className="radio-options-container">
          <Radio.Group
            value={picker}
            onChange={(e) => onPickerChange(e.target.value)}
            buttonStyle="solid"
            className="light"
          >
            <>
              {hasFeature(features, FeatureSlug.DAY_VIEW) &&
                activeDepartment?.scheduleParams?.schedule_views?.includes('day') && (
                  <Radio.Button value="day">{t('GLOBAL.DAY')}</Radio.Button>
                )}
              {hasFeature(features, FeatureSlug.OPS_VIEW) &&
                activeDepartment?.scheduleParams?.schedule_views?.includes('ops') && (
                  <Radio.Button value="operational">OPS</Radio.Button>
                )}
              {hasFeature(features, FeatureSlug.WEEK_VIEW) && (
                <Radio.Button value="week">{t('GLOBAL.WEEK')}</Radio.Button>
              )}
              {hasFeature(features, FeatureSlug.SERVICE_VIEW) &&
                activeDepartment?.scheduleParams?.schedule_views?.includes('services') && (
                  <Radio.Button value="services">{t('GLOBAL.SERVICES')}</Radio.Button>
                )}
            </>
            {hasFeature(features, FeatureSlug.MONTH_VIEW) &&
              windowSize.innerWidth > 900 &&
              activeDepartment?.scheduleParams?.schedule_views?.includes('month') && (
                <Radio.Button value="month">{t('GLOBAL.MONTH')}</Radio.Button>
              )}
          </Radio.Group>
          {picker !== 'operational' && (
            <div className="options-container">
              <Options>
                <Popover placement="bottomLeft" content={() => <HeaderOptionDetails department={activeDepartment} />}>
                  <div className="option">
                    <i className="icon-toggle-on" />
                  </div>
                </Popover>
              </Options>
              {picker !== 'month' && (
                // Single text child: React rewrites it via textContent instead of removing a separate "(cycle)"
                // text node, which throws when a browser translator/extension has replaced that node.
                <div>
                  {`${t('SCHEDULE.WEEK_FIRST_LETTER')}${startDate.isoWeek()}${cycleNumber ? `(${cycleNumber})` : ''}`}
                </div>
              )}
            </div>
          )}
        </div>
        {hasFeature(features, FeatureSlug.PERFORMANCE) && productivity && productivity[0] && picker == 'day' && (
          <div className="productivity-index">
            <b style={{ color: colors.blue }}>PI</b>
            <Divider type="vertical" />
            {turnover && turnover[startDate.startOf('day').unix()] && (
              <span
                style={{
                  color:
                    turnover[startDate.startOf('day').unix()].type == 'real' ? colors.green : colors.blueLightPastel,
                }}
              >
                {isNaN(turnover[startDate.startOf('day').unix()].value) ||
                turnover[startDate.startOf('day').unix()].value == Infinity
                  ? '-'
                  : turnover[startDate.startOf('day').unix()].value}
              </span>
            )}
            {productivity[0] && productivity[0] !== 'NaN' && productivity[0] !== 'Infinity' && !isNaN(productivity[0]) && (
              <>
                <Divider type="vertical" />
                {<span style={{ color: 'blueviolet', fontWeight: 'bold' }}>{productivity[0]}</span>}
              </>
            )}
          </div>
        )}
        {hasFeature(features, FeatureSlug.PERFORMANCE) &&
          activeDepartment?.params?.enableTurnover &&
          activeDepartment?.scheduleParams?.staff_quota_calculation_method !== 'insights_based' &&
          (activeSection === undefined || showInsightBasedOnSections) && (
            <div className={'daily-turnover'}>
              <span>
                {turnoverForDay
                  ? new Intl.NumberFormat(i18n.language, {
                      style: 'currency',
                      currency: activeDepartment?.currency || 'EUR',
                      maximumFractionDigits: 0,
                    }).format(turnoverForDay)
                  : t(translationsByUnit[activeDepartment?.scheduleParams?.insight_type || 'ca'])}
              </span>
              {showInsightBasedOnSections && (
                <>
                  <Divider type="vertical" />
                  <i className={'icon-plus'} onClick={() => setTimestamp(moment(startDate).startOf('day').unix())} />
                </>
              )}
            </div>
          )}
        {picker === 'week' && filterOptions?.length > 0 && !active_weekly_view && (
          <div className="save-view">
            <Tooltip title={t('SCHEDULE.SAVE_VIEW')}>
              <Button shape="circle" className="action" onClick={() => setSaveViewModalVisible(true)}>
                <i className="icon-save" />
              </Button>
            </Tooltip>
          </div>
        )}
        {picker === 'week' && active_weekly_view && (
          <div className="delete-view">
            <Tooltip title={t('SCHEDULE.DELETE_VIEW')}>
              <Button shape="circle" className="action" onClick={() => setDeleteViewModalVisible(true)}>
                <i className="icon-save" />
              </Button>
            </Tooltip>
          </div>
        )}
        {(picker === 'day' || picker == 'operational') && !!hasFeature(features, FeatureSlug.TASKS) && !!tasks?.length && (
          <Button
            shape="circle"
            type={taskScheduler ? 'primary' : 'default'}
            onClick={() => {
              const container = document.getElementsByClassName('app-hours-container')?.[0];
              if (container) {
                (container as HTMLElement).style.maxHeight = !taskScheduler
                  ? 'calc(100vh - 80px - 50px - var(--v4-banner, 0px))'
                  : 'calc(100vh - 80px - var(--v4-banner, 0px))';
              }
              hoursDispatch({
                type: 'SET_TASK_SCHEDULER',
                payload: !taskScheduler,
              });
            }}
            style={{ marginLeft: 10 }}
          >
            T
          </Button>
        )}
        {picker === 'week' && comparisonTemplate && (
          <Button onClick={() => setShowModalChooseShiftTemplate('compare')}>
            <i className="icon-compare" style={{ marginRight: 5 }} /> {comparisonTemplate?.name}
            {comparisonTemplate?.name && <CloseOutlined onClick={onRemoveComparison} style={{ color: colors.grey }} />}
          </Button>
        )}
        {section && (
          <div className="sectionIndicator">
            <i style={{ backgroundColor: section.background }} />
            {section.name}
          </div>
        )}
      </div>

      <div className="center">
        <DateSelector
          picker={picker}
          startDate={startDate}
          endDate={endDate}
          onArrowClick={onArrowClick}
          onDatePickerChange={onDatePickerChange}
          disabledDate={(date) => {
            return !(activeDepartment?.scheduleParams as any)?.[lioWeekdays[date.weekday()]];
          }}
        />
      </div>

      <div className="right">
        <div className="actions">
          {complianceEnabled && (
            <ComplianceButton
              startDate={startDate}
              endDate={endDate}
              departmentId={activeDepartment?.id ?? null}
              sectionId={sections.length > 0 ? activeSection ?? 0 : undefined}
              onOpenShift={(shiftId, shiftStart) => {
                // Navigate to the planning week containing the shift. Use a named
                // target so repeated clicks reuse the same tab instead of piling
                // up new ones in the browser.
                const weekStart = (shiftStart ? moment(shiftStart) : moment()).startOf('isoWeek').format('YYYY-MM-DD');
                const url = `/app/hours/manage/week/${weekStart}?shiftId=${shiftId}`;
                window.open(url, 'shyfter-compliance-shift');
              }}
            />
          )}
          {picker == 'week' && (
            <>
              {hasFeature(features, FeatureSlug.AI_AUTO_PLANNING) &&
                activeDepartment?.ai?.ai_planning_generation_enabled &&
                startDate.isAfter(moment(), 'week') && (
                  <AiButton
                    title={aiGenerationActive ? t('SCHEDULE.AI.BUTTON_LOADING') : t('SCHEDULE.AI.BUTTON_READY')}
                    containerStyle={{ marginRight: 5 }}
                    onClick={startAiGeneration}
                    disabled={aiGenerationActive}
                    tooltip={aiGenerationActive ? t('SCHEDULE.AI.BUTTON_DISABLED_TOOLTIP') : undefined}
                  />
                )}
              <AiPlanningPanel
                visible={aiPanelVisible}
                mode={aiPanelMode}
                steps={aiSteps}
                stats={aiStats}
                healthScore={aiHealthScore}
                globalProgress={aiProgress}
                isGenerating={aiGenerationActive}
                error={aiStreamError}
                weekLabel={`${t('GLOBAL.WEEK')} ${startDate.isoWeek()} — ${startDate.format(
                  'D MMM',
                )} - ${endDate.format('D MMM YYYY')}`}
                currency={activeDepartment?.currency ?? 'EUR'}
                onClose={handleCloseAiPanel}
                onAbort={abortAiGeneration}
                onValidateAll={handleAiValidateAll}
              />
              {suggestedPlanningJson && (
                <ModalAutoPlanningReady
                  visible={modalAutoPlanningReadyVisible}
                  onClose={() => setModalAutoPlanningReadyVisible(false)}
                  suggestedPlanningJson={suggestedPlanningJson}
                />
              )}
            </>
          )}
          {['week', 'month'].includes(picker) &&
            hasFeature(features, FeatureSlug.PERFORMANCE) &&
            !shiftsByUsers.every((item) => item.shifts.length === 0) && (
              <Tooltip title={showStats ? t('SCHEDULE.STATS.HIDE_STATS') : t('SCHEDULE.STATS.SHOW_STATS')}>
                <Button
                  shape="circle"
                  className="action"
                  onClick={() => {
                    setShowStats(!showStats);
                    localStorage.setItem(`schedule-stats-${activeDepartment?.id}`, showStats ? 'false' : 'true');
                  }}
                >
                  <i className="icon-chart-bar" style={{ color: showStats ? colors.green : '' }} />
                </Button>
              </Tooltip>
            )}
          {picker !== 'operational' && <div className="more-dropdown-container">{MoreDropdown}</div>}
          {hasFeature(features, FeatureSlug.SCHEDULE_MODELS) && picker !== 'operational' && (
            <GenerateScheduleModels setIsGeneratingSchedule={setIsGeneratingSchedule} />
          )}
          {picker !== 'operational' && (
            <PublishShifts
              isLoading={isLoading}
              shiftNotApprovedIds={shiftNotApprovedIds}
              shiftsToApprove={shiftsToApprove}
            />
          )}
          {hasFeature(features, FeatureSlug.SCHEDULE_PRINT) && picker !== 'operational' && (
            <GeneratePdf isLoading={isLoading} shiftNotApprovedIds={shiftNotApprovedIds} />
          )}
        </div>
      </div>
      <ModalPasteMultipleFreeShifts
        visible={pasteMultipleFreeShiftsVisible}
        onClose={() => hoursDispatch({ type: 'SET_PASTE_MULTIPLE_FREE_SHIFTS_MODAL_VISIBLE', payload: false })}
      />
      <ModalSaveView visible={saveViewModalVisible} onClose={() => setSaveViewModalVisible(false)} />
      <ModalDeleteView
        visible={deleteViewModalVisible}
        onClose={() => {
          hoursDispatch({
            type: 'SET_ACTIVE_WEEKLY_VIEW',
            payload: null,
          });
          setDeleteViewModalVisible(false);
        }}
        view={active_weekly_view!}
      />
      <ModalAddOccurrences
        visible={addOccurrencesModalVisible}
        onClose={() => hoursDispatch({ type: 'SET_ADD_OCCURRENCES_MODAL_VISIBLE', payload: false })}
      />
      <ModalAssignShift
        visible={assignModalVisible}
        onClose={() => hoursDispatch({ type: 'SET_ASSIGN_MODAL_VISIBLE', payload: false })}
      />
      <ModalDeleteShiftConfirmation
        shiftIds={shiftIdsToDelete}
        visible={!!shiftIdsToDelete}
        onClose={() => {
          hoursDispatch({ type: 'SET_SHIFT_IDS_TO_DELETE', payload: null });
        }}
        onSubmit={() => {
          hoursDispatch({
            type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
            payload: null,
          });
        }}
      />
      <ModalChooseShiftTemplate
        start={startDate.unix()}
        mode={showModalChooseShiftTemplate}
        onClose={() => setShowModalChooseShiftTemplate(null)}
      />
      <ModalCreateShiftTemplate
        start={startDate.unix()}
        visible={showModalCreateShiftTemplate}
        onClose={() => setShowModalCreateShiftTemplate(false)}
      />
      <ModalPublishShifts
        shiftIds={shiftIdsToPublish}
        visible={!!shiftIdsToPublish}
        sectionId={activeSection}
        departmentId={activeDepartment?.id}
        onClose={() => hoursDispatch({ type: 'SET_SHIFT_IDS_TO_PUBLISH', payload: null })}
      />
      <ModalTransferShifts
        shiftsToTransfer={shiftsToTransfer}
        visible={!!shiftsToTransfer}
        onClose={() => hoursDispatch({ type: 'SET_SHIFTS_TO_TRANSFER', payload: null })}
      />
      <ModalGeneratingSchedule visible={isGeneratingSchedule} />
      <HeaderSmallDrawer
        visible={headerSmallDrawerVisible}
        toggleDrawer={toggleActionsDrawer}
        picker={picker}
        loadingWeeklyViews={loadingWeeklyViews}
        weeklyViews={weeklyViews}
        onWeeklyViewChange={onWeeklyViewChange}
        active_weekly_view={active_weekly_view}
        setSaveViewModalVisible={setSaveViewModalVisible}
        setShowModalChooseShiftTemplate={setShowModalChooseShiftTemplate}
        setIsGeneratingSchedule={setIsGeneratingSchedule}
        isLoading={isLoading}
        shiftNotApprovedIds={shiftNotApprovedIds}
        shiftsToApprove={shiftsToApprove}
      />
      <ModalImportWeek visible={importWeekVisible} setVisible={setImportWeekVisible} />
      <ModalDuplicatePreviousWeek visible={duplicateWeekVisible} setVisible={setDuplicateWeekVisible} />
      <ModalApplyTurnoverTemplate
        picker={picker}
        sectionId={activeSection}
        selectedDate={selectedDate}
        visible={modalApplyTurnoverTemplateVisible}
        onSetVisibility={(newVisibility) => setModalApplyTurnoverTemplateVisible(newVisibility)}
      />
      <ModalProvisional
        sectionId={activeSection}
        timestamp={timestamp}
        onClose={() => setTimestamp(null)}
        onSave={() => location.reload()}
        value={turnover?.[startDate.startOf('day').unix()]?.valueWithoutCalculation}
        provisional={turnover?.[startDate.startOf('day').unix()]?.provisional}
      />
      <ModalPrintSchedule
        picker={picker}
        visible={printModalVisible}
        selectedDate={selectedDate}
        onVisibilityChange={(visible) => setPrintModalVisible(visible)}
      />
    </header>
  );
};

const HeaderStyled = styled(React.memo(Header))`
  padding: 20px 10px;
  display: flex;
  justify-content: space-between;
  position: relative;
  align-items: center;

  .right {
    .more-dropdown-container {
      margin-right: 10px;
      margin-left: 5px;

      .more-dropdown {
        background-color: #f1f1f1;
        border-color: #f1f1f1;
        color: #222;
        padding: 5px 8px 5px 15px;
        border-radius: 8px;

        &:hover,
        &:focus,
        &.ant-dropdown-open {
          background-color: ${colors.greenLight};
          border-color: ${colors.green};
          color: ${colors.green};
        }
      }
    }
  }

  .weekly-views-selector {
    .ant-select-selector {
      background-color: ${colors.green} !important;
      border: none !important;
    }

    .ant-select-arrow,
    .ant-select-selection-item,
    .ant-select-clear {
      color: #fff !important;
      background-color: transparent !important;
    }
  }

  .save-view {
    display: flex;
    align-items: center;

    .action {
      font-weight: normal;
      color: ${colors.green};
      display: flex;
      align-items: center;
      justify-content: center;

      i {
        line-height: 1;
      }
    }
  }

  .delete-view {
    display: flex;
    align-items: center;

    .action {
      font-weight: normal;
      color: ${colors.red};
      display: flex;
      align-items: center;
      justify-content: center;

      i {
        line-height: 1;
      }
    }
  }

  .selections {
    display: flex;
    gap: 10px;

    .monthly_selected_elements,
    .monthly_selected_on_shift {
      display: flex;
      align-items: center;
      justify-content: space-between;

      p {
        margin: 0;
        margin-right: 10px;
      }
    }
  }

  .tab-view {
    label {
      padding: 0 8px;
    }
  }

  .left {
    display: flex;

    .actions {
      display: none;
    }

    .productivity-index {
      border: 1px solid ${colors.greyLight};
      color: ${colors.grey};
      border-radius: 4px;
      padding: 4px 8px;
      margin-left: 10px;
    }

    .daily-turnover {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid ${colors.greyLight};
      color: ${colors.grey};
      padding: 0 5px;
      border-radius: 4px;
      margin-left: 10px;

      i {
        cursor: pointer;
      }
    }

    .sectionIndicator  {
      display: flex;
      align-items: center;
      border: 1px solid ${colors.greyLight};
      border-radius: 4px;
      height: 28px;
      overflow: hidden;
      padding-right: 10px;
      font-weight: bold;
      margin-left: 10px;

      i {
        width: 28px;
        height: 28px;
        margin-right: 10px;
      }
    }
  }

  .center {
    position: absolute;
    left: 50%;
    top: 0px;
    transform: translate(-50%, 20px);
  }

  .date-selector {
    display: flex;
    button {
      padding: 0;
      i {
        font-size: 22px;
        line-height: 12px;
      }
    }

    .datePicker {
      text-align: center;
      width: fit-content;
    }
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: center;

    button {
      i {
        font-size: 16px;
        line-height: 12px;
      }
    }
  }

  .beta-tag {
    background-color: ${colors.red};
    color: #fff;
    padding: 2px 7px;
    border-radius: 5px;
    align-self: center;
    margin-left: 10px;
  }

  .radio-options-container {
    display: flex;
    gap: 10px;

    .options-container {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }

  @media screen and (max-width: 900px) {
    flex-direction: column;
    gap: 15px;

    .left {
      width: 100%;
      justify-content: center;

      .actions {
        display: block;
        position: absolute;
        right: 20px;
        top: 20px;
      }

      .select-view-container {
        display: none;
      }

      > div {
        flex-direction: column;
        gap: 0;
      }

      .radio-options-container {
        display: flex;
        gap: 10px;
        flex-direction: row;
      }

      .beta-tag {
        align-self: center;
        margin-left: 15px;
      }
    }

    .center {
      position: relative;
      left: 0;
      top: 0;
      transform: translate(0, 0);
    }

    .right {
      display: none;
    }
  }
`;

export default HeaderStyled;

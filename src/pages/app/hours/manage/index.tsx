import { client } from '@/ReactQueryProvider';
import Error404 from '@/components/Error404';
import { usePusher } from '@/components/PusherProvider';
import DrawerShift from '@/pages/app/components/drawers/Shift';
import AppContext from '@/pages/app/context';
import { getDepartmentHsBalance, getTagsByShiftId } from '@/pages/app/hours/manage/api';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IScheduleHour } from '@/types/schedule-hour.model';
import { IShift } from '@/types/shift.model';
import { handleError, hasFeature } from '@/utils';
import { Button, Empty, Result, Spin, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { Dispatch, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Provider, batch, shallowEqual, useDispatch, useSelector } from 'react-redux';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import DrawerDimona from '../../components/drawers/Dimona';
import DrawerMultipleShifts from '../../components/drawers/MultipleShifts';
import DrawerShiftBlock from '../../components/drawers/ShiftBlock';
import DrawerFindReplacement from './components/DrawerFindReplacement';
import Header from './components/Header';
import ModalErrors from './components/ModalErrors';
import MonthlySubHeader from './components/MonthlySubHeader';
import SubHeader from './components/SubHeader';
import ScheduleStats from './daily/components/ScheduleStats';
import AppHoursManageDaily from './daily/index';
import { useDailyTurnover, useFetchUpdateProShiftIds, useScheduleDimonas } from './hooks';
import AppHoursManageHourly from './hourly/index';
import ModalShiftsToReplace from './monthly/components/ModalShiftsToReplace';
import MonthlyStatsOverview from './monthly/components/MonthlyStatsOverview';
import AppHoursManageMonthly from './monthly/index';
import AppHoursManageOperational from './operational/index';
import { ActionType } from './redux/actions';
import { InitialStateType, store } from './redux/store';
import AppHoursManageNewView from './services/index';

const AppHoursManageProvider: React.FC = () => {
  return (
    <Provider store={store}>
      <AppHoursManagePage />
    </Provider>
  );
};

const AppHoursManagePage: React.FC = () => {
  const { path, url } = useRouteMatch();
  const {
    showOtherDepartments,
    startDate,
    endDate,
    isLoading,
    picker,
    shiftDrawerVisible,
    assignModalVisible,
    multipleShiftsDrawerVisible,
    findReplacementDrawerVisible,
    hasError,
    shiftsMap,
    shiftsByUsers,
    newDimona,
    errors,
    opened_monthly_dropdown_identifier,
    monthly_shifts_to_replace,
    ayShiftIds,
    ayShiftIdsLoading,
    ayPcRefreshTrigger,
    scheduleRefreshTrigger,
    publishedShiftsAwaitingSync,
    publishedShiftsAwaitingUpdateProSync,
    updateProLastAttemptAtByShiftId,
    selectedDate,
  } = useSelector(
    ({
      showOtherDepartments,
      startDate,
      endDate,
      isLoading,
      picker,
      assignModalVisible,
      shiftDrawerVisible,
      multipleShiftsDrawerVisible,
      findReplacementDrawerVisible,
      hasError,
      shiftsMap,
      shiftsByUsers,
      selectedShift,
      newDimona,
      errors,
      opened_monthly_dropdown_identifier,
      monthly_shifts_to_replace,
      ayShiftIds,
      ayShiftIdsLoading,
      ayPcRefreshTrigger,
      scheduleRefreshTrigger,
      publishedShiftsAwaitingSync,
      publishedShiftsAwaitingUpdateProSync,
      updateProLastAttemptAtByShiftId,
      selectedDate,
    }: InitialStateType) => ({
      showOtherDepartments,
      startDate,
      endDate,
      isLoading,
      picker,
      assignModalVisible,
      shiftDrawerVisible,
      multipleShiftsDrawerVisible,
      findReplacementDrawerVisible,
      hasError,
      shiftsMap,
      shiftsByUsers,
      selectedShift,
      newDimona,
      errors,
      opened_monthly_dropdown_identifier,
      monthly_shifts_to_replace,
      ayShiftIds,
      ayShiftIdsLoading,
      ayPcRefreshTrigger,
      scheduleRefreshTrigger,
      publishedShiftsAwaitingSync,
      publishedShiftsAwaitingUpdateProSync,
      updateProLastAttemptAtByShiftId,
      selectedDate,
    }),
    shallowEqual,
  );

  const { scheduleDimonas, loading: scheduleDimonasLoading } = useScheduleDimonas(
    startDate.format('YYYY-MM-DD'),
    endDate.format('YYYY-MM-DD'),
  );

  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const fetchUpdateProShiftIds = useFetchUpdateProShiftIds();
  const { state: appContextState } = useContext(AppContext);
  const { activeDepartment, activeSection, skills, userCategories, features, featuresContext } = appContextState;
  const [shiftsToApprove, setShiftsToApprove] = useState<string[]>([]);
  const [shiftNotApprovedIds, setShiftNotApprovedIds] = useState<string[]>([]);
  const [showStats, setShowStats] = useState<boolean>(false);
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [turnover, setTurnover] = useState<any>(null);
  const [balance, setBalance] = useState<any>(null);
  const [loadingBalance, setLoadingBalance] = useState<boolean>(false);
  const [ayShiftIdTemp, setAyShiftIdTemp] = useState<string | null>(null);

  const refSubHeader = useRef(null);
  const refTotalHours = useRef(null);
  const refPageContainer = useRef(null);
  const refPreviousScheduleLoadDeps = useRef<unknown[] | null>(null);

  const pusher = usePusher();

  const { dailyTurnover, loading: dailyTurnoverLoading } = useDailyTurnover(
    startDate.format('YYYY-MM-DD'),
    startDate.clone().add(30, 'days').format('YYYY-MM-DD'),
    hasFeature(features, FeatureSlug.PERFORMANCE),
    activeSection,
  );

  useEffect(() => {
    if (!loadingBalance && scheduleDimonas) {
      hoursDispatch({
        type: 'SET_SCHEDULE_DIMONAS',
        payload: scheduleDimonas,
      });
    }
  }, [scheduleDimonas, scheduleDimonasLoading]);

  // Overtime (HS) balance for the Tellers column, served from the pre-materialized per-week
  // cumulative (counters_totals_week.hs_cumulative_minutes) instead of recomputing per user.
  // Returns the cumulative balance at the end of the displayed week, matching the counters page.
  useEffect(() => {
    if (!activeDepartment?.id) return;
    let cancelled = false;
    getDepartmentHsBalance(startDate.isoWeekYear(), startDate.isoWeek())
      .then((data) => {
        if (cancelled) return;
        const map = new Map<string, number>();
        data?.counters?.forEach((c) => map.set(String(c.recordId), c.totalMinutes));
        hoursDispatch({ type: 'SET_HS_BALANCE', payload: map });
      })
      .catch(() => {
        // Non-blocking: the Tellers column shows no X counter rather than another week's balance.
        if (!cancelled) hoursDispatch({ type: 'SET_HS_BALANCE', payload: new Map() });
      });
    return () => {
      cancelled = true;
    };
  }, [activeDepartment?.id, startDate.valueOf()]);

  useEffect(() => {
    if (dailyTurnover) {
      const parsedDailyTurnover: {
        [$key: number]: {
          value: number | null;
          provisional: number | null;
          valueWithoutCalculation: number | null;
          type: 'real' | 'provisional';
          ai: boolean;
        };
      } = {};

      Object.keys(dailyTurnover.real).forEach((dayKey) => {
        const dateKey = moment(dayKey).unix();
        const real = dailyTurnover['real'][dayKey].value || null;
        const calculatedValue = dailyTurnover['calculated'][dayKey].value || null;
        const provisionalValue = dailyTurnover['provisional'][dayKey] || null;

        parsedDailyTurnover[dateKey] = {
          value: calculatedValue,
          provisional: provisionalValue.value,
          valueWithoutCalculation: real,
          type: real ? 'real' : 'provisional',
          ai: provisionalValue.aiPrediction,
        };
      });

      setTurnover(parsedDailyTurnover);
    }
  }, [dailyTurnover, activeSection]);

  useEffect(() => {
    if (!ayShiftIdTemp) return;
    hoursDispatch({
      type: 'SET_AY_SHIFT_IDS',
      payload: [...ayShiftIds, ayShiftIdTemp],
    });
  }, [ayShiftIdTemp]);

  useEffect(() => {
    if (ayShiftIdsLoading || !activeDepartment) return;
    if (pusher) {
      // PUSHER
      const channel = pusher.channel(`private-department-${activeDepartment.id}`);

      if (!channel) return;

      const callbacks = channel.callbacks;
      if (!callbacks.get('ay.updated')) {
        channel.bind('ay.updated', async (message: any) => {
          const { shiftId } = message;
          if (!shiftId) return;
          setAyShiftIdTemp(String(shiftId));
        });
      }
    }

    return () => {
      if (pusher) {
        pusher.disconnect();
      }
    };
  }, [pusher, activeDepartment, ayShiftIdsLoading]);

  useEffect(() => {
    const scheduleStats = localStorage.getItem(`schedule-stats-${activeDepartment?.id}`);
    if (scheduleStats == 'true') {
      setShowStats(true);
    } else {
      setShowStats(false);
    }
  }, [localStorage]);

  const scrollHandler = (e: any) => {
    const scrollLeft = e.target.scrollLeft;
    const subHeaderElt = refSubHeader!.current! as HTMLElement;
    const totalCountElt = refTotalHours!.current! as HTMLElement;
    if (subHeaderElt) {
      subHeaderElt.scrollLeft = scrollLeft + window.scrollX;
    }
    if (totalCountElt) {
      totalCountElt.scrollLeft = scrollLeft + window.scrollX;
    }
  };

  const keyDownHandler = (e: any) => {
    const { keyCode } = e;
    if (keyCode === 38 || keyCode === 40) {
      if (document.activeElement?.tagName === 'BODY') {
        const hoursContainer = document.getElementsByClassName('app-hours-container')[0] as any;
        hoursContainer?.focus?.();
      }
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', keyDownHandler);
    return () => {
      window.removeEventListener('keydown', keyDownHandler);
    };
  }, []);

  useEffect(() => {
    if (refPageContainer) {
      const element = refPageContainer!.current! as HTMLElement;
      element.addEventListener('scroll', scrollHandler);

      return () => {
        element.removeEventListener('scroll', scrollHandler);
      };
    }
  }, [refPageContainer]);

  useEffect(() => {
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('click', onClick);
    };
  }, []);

  // Auto-open the shift drawer when the page is opened with ?shiftId=<id>
  // (used by the Compliance "Ouvrir le shift" action). We wait for shiftsMap
  // to be populated, then dispatch selection + visible, then strip the param
  // so a refresh does not re-open the drawer.
  const shiftIdFromUrlHandledRef = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || shiftsMap.size === 0) return;
    const params = new URLSearchParams(window.location.search);
    const shiftId = params.get('shiftId');
    if (!shiftId || shiftIdFromUrlHandledRef.current === shiftId) return;
    const shift = shiftsMap.get(shiftId) ?? shiftsMap.get(Number(shiftId) as any);
    if (!shift) return;
    shiftIdFromUrlHandledRef.current = shiftId;
    batch(() => {
      hoursDispatch({ type: 'SET_SELECTED_SHIFT', payload: shift });
      hoursDispatch({ type: 'SET_SHIFT_DRAWER_VISIBLE', payload: true });
    });
    params.delete('shiftId');
    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    window.history.replaceState(null, '', newUrl);
  }, [isLoading, shiftsMap, hoursDispatch]);

  const getAbsoluteYouShifts = () => {
    if (!activeDepartment?.ay_core) return;
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/shifts`, {
        params: {
          departmentId: activeDepartment?.id,
          startDate: startDate.unix(),
          endDate: endDate.unix(),
        },
      })
      .then(({ data }) => {
        hoursDispatch({
          type: 'SET_AY_SHIFT_IDS',
          payload: data,
        });
      })
      .catch((err) => handleError(err))
      .finally(() => {
        hoursDispatch({
          type: 'SET_AY_SHIFT_IDS_LOADING',
          payload: false,
        });
      });
  };

  const getUpdateProShifts = () => {
    if (!hasFeature(features, FeatureSlug.UPDATE_PRO) || !activeDepartment?.up_core) return;

    fetchUpdateProShiftIds();
  };

  useEffect(() => {
    const cancelTokenSource = axios.CancelToken.source();

    const scheduleLoadDeps: unknown[] = [
      startDate,
      endDate,
      activeDepartment?.id,
      activeSection,
      showOtherDepartments,
      skills,
      ayPcRefreshTrigger,
    ];
    const previousScheduleLoadDeps = refPreviousScheduleLoadDeps.current;
    const isBackgroundRefresh =
      !!previousScheduleLoadDeps &&
      scheduleLoadDeps.every((dep, index) => Object.is(dep, previousScheduleLoadDeps[index]));
    refPreviousScheduleLoadDeps.current = scheduleLoadDeps;

    if (startDate && endDate) {
      getAbsoluteYouShifts();
      getUpdateProShifts();
      if (!isBackgroundRefresh) {
        hoursDispatch({
          type: 'SET_IS_LOADING',
          payload: true,
        });
      }
      hoursDispatch({
        type: 'SET_HAS_ERROR',
        payload: false,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/shifts`, {
          params: {
            departmentId: !showOtherDepartments ? activeDepartment?.id : undefined,
            sectionId: activeSection,
            startDate: startDate.startOf('day').unix(),
            endDate: endDate.unix() < startDate.unix() ? endDate.clone().add(1, 'day').unix() : endDate.unix(),
            picker: picker == 'operational' ? 'day' : picker == 'services' ? 'week' : picker,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then(async (response) => {
          const {
            users,
            days = [],
            hours = [],
            totalBudget = null,
            comparisonTemplate = null,
            cycleNumber = null,
            scheduleModel = false,
            productivityIndex = null,
            productivityIndexReal = null,
          } = response.data;
          let shifts = response.data.shifts;
          // AbsoluteYou: merge the effective PC into shifts BEFORE dispatching SET_SHIFTS,
          // so the (memoized) shift cards render the PC badge in a single pass. Only when
          // AY is active on the account; getShifts itself stays untouched.
          if (activeDepartment?.ay_core && Array.isArray(shifts) && shifts.length) {
            try {
              const { data: pcMap } = await axios.get(`${process.env.REACT_APP_API_URL}/v3/ay/shift-pcs`, {
                params: {
                  departmentId: activeDepartment?.id,
                  startDate: startDate.unix(),
                  endDate: endDate.unix(),
                },
                cancelToken: cancelTokenSource.token,
              });
              shifts = shifts.map((s: IShift) =>
                pcMap && pcMap[s.id!]
                  ? { ...s, ay_pc_number: pcMap[s.id!].pc_number, ay_pc_override: pcMap[s.id!].pc_override }
                  : s,
              );
            } catch (e) {
              // best effort: keep shifts without the PC badge
            }
          }
          const filteredShifts = [...shifts].filter(
            (shift: IShift) => moment.unix(shift.start!).day() == startDate.day() && shift.shyftType == 1,
          );
          const earliestShift = filteredShifts.reduce((earliestShift, currentShift) => {
            const shiftStartDate = moment.unix(currentShift.start);

            if (shiftStartDate.isBefore(moment.unix(earliestShift.start))) {
              return currentShift;
            }

            return earliestShift;
          }, filteredShifts[0]);
          const latestShift = filteredShifts.reduce((latestShift, currentShift) => {
            const shiftEndDate = moment.unix(currentShift.end);

            if (shiftEndDate.isAfter(moment.unix(latestShift.end))) {
              return currentShift;
            }

            return latestShift;
          }, filteredShifts[0]);
          batch(() => {
            const startHour = activeDepartment?.scheduleParams?.startHour || 0;
            const endHour = activeDepartment?.scheduleParams?.endHour || 24;
            const dynamicHours = activeDepartment?.scheduleParams?.dynamicHour;

            let nextDay = false;
            if (earliestShift && latestShift && earliestShift.start && latestShift.end) {
              nextDay = moment.unix(latestShift.end).day() != moment.unix(earliestShift.start).day();
            }

            const start = dynamicHours
              ? earliestShift && earliestShift.start
                ? moment.unix(earliestShift.start).subtract(1, 'hour').hours()
                : 9
              : startHour;
            const end = dynamicHours
              ? latestShift && latestShift.end
                ? moment.unix(latestShift.end).add(1, 'hour').hours()
                : 24
              : endHour;

            const tz = activeDepartment?.timezone || 'Europe/Brussels';
            const isMidnight =
              earliestShift && earliestShift.startDate
                ? earliestShift.startDate.split(' ')[1].startsWith('00:')
                : false;

            hoursDispatch({
              type: 'SET_SHIFTS',
              payload: {
                skills,
                userStatus: userCategories,
                picker,
                activeDepartment,
                shifts,
                users,
                days,
                hours:
                  picker == 'day'
                    ? hours.filter(
                        (hour: IScheduleHour) =>
                          hour.date >= moment(startDate.clone().set({ hours: isMidnight ? -1 : start })).unix() &&
                          hour.date <=
                            moment(
                              startDate
                                .clone()
                                .add(1, 'day')
                                .set({ hour: end + 1 })
                                .toDate(),
                            ).unix(),
                      )
                    : hours,
                totalBudget,
                comparisonTemplate,
                cycleNumber,
                scheduleModel,
                productivityIndex,
                productivityIndexReal,
                activeSection,
              },
            });
            hoursDispatch({
              type: 'UPDATE_FILTERED_SHIFTS',
              payload: { department: activeDepartment },
            });
            hoursDispatch({
              type: 'SET_IS_LOADING',
              payload: false,
            });
          });

          if (hasFeature(features, FeatureSlug.PERFORMANCE)) {
            axios
              .get(`${process.env.REACT_APP_API_URL}/v3/insights/staff-balance`, {
                params: {
                  departmentId: activeDepartment?.id,
                  sectionId: activeSection,
                },
                cancelToken: cancelTokenSource.token,
              })
              .then(({ data }) => {
                setBalance(data.balance);
              })
              .catch((err) => {
                setBalance(null);
              })
              .finally(() => {
                setLoadingBalance(false);
              });
          }

          if (activeDepartment?.scheduleParams?.shift_tags_enabled && !!shifts?.length) {
            hoursDispatch({
              type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
              payload: true,
            });

            client
              .fetchQuery({
                queryKey: ['get-tags-by-shit-id', activeDepartment.id],
                queryFn: () =>
                  getTagsByShiftId(moment(startDate).format('YYYY-MM-DD'), moment(endDate).format('YYYY-MM-DD')),
              })
              .then((data) => {
                hoursDispatch({
                  type: 'SET_TAGS_BY_SHIFT_ID',
                  payload: data,
                });
                hoursDispatch({
                  type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
                  payload: false,
                });
              })
              .catch(() => {
                message.error(t('tags.fetch-failed-message'));
                hoursDispatch({
                  type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
                  payload: false,
                });
              });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            batch(() => {
              hoursDispatch({
                type: 'SET_SHIFTS',
                payload: {
                  skills,
                  userStatus: userCategories,
                  picker,
                  activeDepartment,
                  users: [],
                  shifts: [],
                  days: [],
                  hours: [],
                  totalBudget: null,
                  comparisonTemplate: null,
                  cycleNumber: null,
                  productivityIndex: null,
                  productivityIndexReal: null,
                  scheduleModel: false,
                  activeSection,
                },
              });
              hoursDispatch({
                type: 'UPDATE_FILTERED_SHIFTS',
                payload: { department: activeDepartment },
              });
              hoursDispatch({
                type: 'SET_HAS_ERROR',
                payload: true,
              });
              hoursDispatch({
                type: 'SET_IS_LOADING',
                payload: false,
              });
            });
          }
        });
    }
    return () => {
      cancelTokenSource.cancel();
    };
  }, [
    startDate,
    endDate,
    activeDepartment?.id,
    activeSection,
    showOtherDepartments,
    skills,
    ayPcRefreshTrigger,
    scheduleRefreshTrigger,
  ]);

  // Publishing on an interim account returns as soon as the Randstad sync is queued, so
  // the refetch it triggers still sees the shift as published. Keep re-reading until
  // every published shift has an order — the point the outcome has landed, whether that
  // is a new order or a failure that unpublished the shift again. Bounded by `until` so
  // a shift that never syncs (nothing Randstad-relevant about it) cannot poll forever.
  useEffect(() => {
    if (!publishedShiftsAwaitingSync) return;

    const { ids, until } = publishedShiftsAwaitingSync;
    const stillWaiting = ids.filter((id) => !shiftsMap.get(id)?.randstadOrder);

    if (stillWaiting.length === 0 || Date.now() >= until) {
      hoursDispatch({ type: 'CLEAR_PUBLISHED_SHIFTS_SYNC_WATCH' });
      return;
    }

    const handle = setTimeout(() => hoursDispatch({ type: 'TRIGGER_SCHEDULE_REFRESH' }), 4000);

    return () => {
      clearTimeout(handle);
    };
  }, [publishedShiftsAwaitingSync, shiftsMap]);

  // Publishing only queues the sync, so the refetch still sees the shift as published. Comparing
  // against the attempt recorded at publish time avoids reading a previous failure as resolved.
  useEffect(() => {
    if (!publishedShiftsAwaitingUpdateProSync) return;

    const { ids, until, attemptAtBeforePublish } = publishedShiftsAwaitingUpdateProSync;
    const resolvedIds = ids.filter((id) => {
      if (!(id in attemptAtBeforePublish)) return false;

      const attemptAt = updateProLastAttemptAtByShiftId[id];

      return !!attemptAt && attemptAt !== attemptAtBeforePublish[id];
    });

    if (resolvedIds.length > 0) {
      hoursDispatch({ type: 'RESOLVE_PUBLISHED_UPDATE_PRO_SYNC', payload: resolvedIds });
      return;
    }

    if (Date.now() >= until) {
      hoursDispatch({ type: 'CLEAR_PUBLISHED_UPDATE_PRO_SYNC_WATCH' });
      return;
    }

    const handle = setTimeout(() => hoursDispatch({ type: 'TRIGGER_SCHEDULE_REFRESH' }), 4_000);

    return () => {
      clearTimeout(handle);
    };
  }, [publishedShiftsAwaitingUpdateProSync, updateProLastAttemptAtByShiftId, scheduleRefreshTrigger]);

  const clearErrors = () => {
    hoursDispatch({
      type: 'SET_ERRORS',
      payload: [],
    });
  };

  const onClick = () => {
    if (opened_monthly_dropdown_identifier) {
      hoursDispatch({
        type: 'SET_OPENED_MONTHLY_DROPDOWN_IDENTIFIER',
        payload: null,
      });
    }
  };

  return (
    <Provider store={store}>
      {picker === 'month' && (
        <ModalShiftsToReplace
          visible={monthly_shifts_to_replace && monthly_shifts_to_replace.length > 0 ? true : false}
        />
      )}
      <Header
        shiftsToApprove={shiftsToApprove}
        setShiftsToApprove={setShiftsToApprove}
        shiftNotApprovedIds={shiftNotApprovedIds}
        setShiftNotApprovedIds={setShiftNotApprovedIds}
        isLoading={isLoading}
        showStats={showStats}
        setShowStats={setShowStats}
        turnover={turnover}
      />
      {hasFeature(features, FeatureSlug.PERFORMANCE) &&
        picker == 'week' &&
        showStats &&
        !shiftsByUsers.every((item) => item.shifts.length === 0) && (
          <ScheduleStats turnover={turnover} loadingStats={dailyTurnoverLoading} />
        )}
      {hasFeature(features, FeatureSlug.PERFORMANCE) &&
        picker == 'month' &&
        showStats &&
        !shiftsByUsers.every((item) => item.shifts.length === 0) && <MonthlyStatsOverview turnover={turnover} />}
      <div
        className={`app-hours-manage-container ${picker}`}
        style={{ maxWidth: '100%', overflow: 'auto' }}
        ref={refPageContainer}
      >
        <Spin spinning={picker !== 'operational' && isLoading} size="large">
          {picker === 'month' ? (
            <MonthlySubHeader
              refSubHeader={refSubHeader}
              refPageContainer={refPageContainer}
              shiftNotApprovedIds={shiftNotApprovedIds}
              shiftsToApprove={shiftsToApprove}
              turnover={turnover}
              showStats={showStats}
            />
          ) : (
            <>
              {picker !== 'operational' && (
                <SubHeader
                  refSubHeader={refSubHeader}
                  refPageContainer={refPageContainer}
                  shiftNotApprovedIds={shiftNotApprovedIds}
                  shiftsToApprove={shiftsToApprove}
                />
              )}
            </>
          )}
          <Switch>
            <Route
              exact
              path={`${path}`}
              render={() => (
                <Redirect
                  to={`${url}/${
                    activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
                      ? 'operational'
                      : activeDepartment?.scheduleParams?.default_schedule_view
                  }/${moment().format('YYYY-MM-DD')}`}
                />
              )}
            />
            {hasFeature(features, FeatureSlug.DAY_VIEW) && (
              <Route path={`${path}/day/:formatedDate`}>
                <AppHoursManageHourly
                  refTotalHours={refTotalHours}
                  refPageContainer={refPageContainer}
                  activeSection={activeSection}
                  department={activeDepartment || null}
                  turnover={turnover}
                  balance={balance}
                />
              </Route>
            )}
            {hasFeature(features, FeatureSlug.WEEK_VIEW) && (
              <Route path={`${path}/operational/:formatedDate`}>
                <AppHoursManageOperational />
              </Route>
            )}
            {hasFeature(features, FeatureSlug.WEEK_VIEW) && (
              <Route path={`${path}/week/:formatedDate`}>
                <AppHoursManageDaily
                  key="app_hours_manage_week"
                  refTotalHours={refTotalHours}
                  refPageContainer={refPageContainer}
                  activeSection={activeSection}
                  department={activeDepartment || null}
                  turnover={turnover}
                />
              </Route>
            )}
            {hasFeature(features, FeatureSlug.SERVICE_VIEW) && (
              <Route path={`${path}/services/:formatedDate`}>
                <AppHoursManageNewView
                  key="app_hours_manage_services"
                  refTotalHours={refTotalHours}
                  refPageContainer={refPageContainer}
                  activeSection={activeSection}
                  department={activeDepartment || null}
                  turnover={turnover}
                />
              </Route>
            )}
            {hasFeature(features, FeatureSlug.MONTH_VIEW) && (
              <Route path={`${path}/month/:formatedDate`}>
                <AppHoursManageMonthly
                  key="app_hours_manage_month"
                  refTotalHours={refTotalHours}
                  refPageContainer={refPageContainer}
                  activeSection={activeSection}
                  department={activeDepartment || null}
                />
                <ModalErrors errors={errors} clearErrors={clearErrors} />
              </Route>
            )}
            <Route component={() => <Error404 />} />
          </Switch>
          {hasError && (
            <Result
              status="warning"
              title="There are some problems with your operation."
              extra={
                <Button type="primary" key="console">
                  Go Console
                </Button>
              }
            />
          )}
          {!hasError &&
            !isLoading &&
            shiftsMap.size === 0 &&
            picker !== 'month' &&
            !activeDepartment?.scheduleParams?.showallRessources && (
              <Empty style={{ padding: 40 }}>
                <h3 style={{ textAlign: 'center', color: colors.green }}>
                  {picker === 'day' ? t('SCHEDULE.ADD_SHIFT_DAY_HELP') : t('SCHEDULE.ADD_SHIFT_WEEK_HELP')}
                </h3>
              </Empty>
            )}
          {!hasError &&
            !isLoading &&
            shiftsMap.size > 0 &&
            shiftsByUsers.length === 1 &&
            picker !== 'month' &&
            !activeDepartment?.scheduleParams?.showallRessources && (
              <h3 style={{ padding: 40, textAlign: 'center', color: colors.green }}>
                {picker === 'day' ? t('SCHEDULE.ADD_SHIFT_DAY_HELP') : t('SCHEDULE.ADD_SHIFT_WEEK_HELP')}
              </h3>
            )}
        </Spin>
      </div>
      <DrawerShiftBlock />
      <DrawerShift
        visible={!assignModalVisible && shiftDrawerVisible}
        setVisible={(visibility: boolean) =>
          hoursDispatch({
            type: 'SET_SHIFT_DRAWER_VISIBLE',
            payload: visibility,
          })
        }
      />
      <DrawerMultipleShifts
        visible={multipleShiftsDrawerVisible}
        setVisible={(visibility: boolean) =>
          hoursDispatch({
            type: 'SET_MULTIPLE_SHIFTS_DRAWER_VISIBLE',
            payload: visibility,
          })
        }
      />
      <DrawerFindReplacement
        visible={findReplacementDrawerVisible}
        onClose={() =>
          hoursDispatch({
            type: 'SET_FIND_REPLACEMENT_DRAWER_VISIBLE',
            payload: false,
          })
        }
      />
      {hasFeature(features, FeatureSlug.DIMONA) && (
        <DrawerDimona
          dimona={newDimona}
          visible={!!newDimona}
          onSave={() => {
            message.info(t('DIMONA.DIMONA_DECLARATION_IN_PROGRESS'));
          }}
          onClose={() =>
            hoursDispatch({
              type: 'SET_NEW_DIMONA',
              payload: null,
            })
          }
        />
      )}
    </Provider>
  );
};

export default AppHoursManageProvider;

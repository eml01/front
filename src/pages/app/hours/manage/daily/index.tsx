import AppContext from '@/pages/app/context';
import { PickerType } from '@/pages/app/hours/manage/redux/store';
import Colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { IUser } from '@/types/user.model';
import { formatPrice, getContrast, hasFeature, isNullOrUndefined, minutesToHoursAndOrMinutes } from '@/utils';
import { isEmpty } from 'lodash';
import moment from 'moment';
import React, { Dispatch, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import NoSectionSelected from '../components/NoSectionSelected';
import OpenShiftRow from '../components/OpenShiftRow';
import UserShiftLoadingRow from '../components/UserShiftLoadingRow';
import UserShiftRow from '../components/UserShiftRow';
import { ActionType } from '../redux/actions';
import { InitialStateType } from '../redux/store';
import ModalAyError from './components/ModalAyError';
import Shifts from './components/Shifts';
import TotalHours from './components/TotalHours';

/**
 * NOTE: Logic déduite de ScheduleStats.tsx pour le calcul des heures réelles :
 * - Dans ScheduleStats.tsx, pour le calcul des heures réelles, SONT EXCLUES toutes les shifts dayoff sauf si paid === true.
 * - De plus, ne pas compter les shifts .hide == true dans le total réel (ScheduleStats.tsx) !
 * Donc on doit ici (Daily), sur le calcul de totalUserDayMinute/totalUserMinute, respecter ce même filtrage :
 * - ne pas compter .hide === true
 * - ne pas compter de dayoff sauf si paid === true, et dans ce cas : uniquement compter les paid
 */

interface Props {
  className?: string;
  key?: string;
  refTotalHours: React.MutableRefObject<null> | null;
  refPageContainer: React.MutableRefObject<null> | null;
  activeSection: string | undefined;
  department: IDepartment | null;
  turnover: any;
}

export type DailyUserShiftsType = {
  user: IUser;
  days: {
    date: number;
    shifts: IShift[];
  }[];
  totalMinutes: number;
  totalPrice: number;
};

export interface ITotalRole {
  id: string | null;
  name: string;
  color: string | undefined;
  background: string | undefined;
  minutes: number;
  price: number;
}

const AppHoursManageDaily: React.FC<Props> = ({
  className,
  key,
  refTotalHours,
  refPageContainer,
  activeSection,
  department,
  turnover,
}) => {
  const {
    filteredShiftsByUsers,
    days,
    picker,
    selectedDate,
    showOpenShifts,
    isLoading,
    comparisonTemplate,
    ayErrors,
    showShifts,
    showAbsences,
    showOtherDepartments,
    showProductivityIndex,
    filterOptions,
  } = useSelector(
    ({
      filteredShiftsByUsers,
      days,
      picker,
      selectedDate,
      showOpenShifts,
      isLoading,
      comparisonTemplate,
      ayErrors,
      showShifts,
      showAbsences,
      showOtherDepartments,
      showProductivityIndex,
      filterOptions,
    }: InitialStateType) => ({
      filteredShiftsByUsers,
      days,
      picker,
      selectedDate,
      showOpenShifts,
      isLoading,
      comparisonTemplate,
      ayErrors,
      showShifts,
      showAbsences,
      showOtherDepartments,
      showProductivityIndex,
      filterOptions,
    }),
    shallowEqual,
  );
  const {
    state: { features, sections, featuresContext },
  } = useContext(AppContext);
  const { t } = useTranslation();

  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const routeMatch = useRouteMatch();
  const paths = routeMatch.path.split('/');
  const currentPicker = paths[paths.length - 2] as PickerType;
  const { formatedDate } = routeMatch.params as any;

  useEffect(() => {
    if (picker !== currentPicker || selectedDate.format('YYYY-MM-DD') !== formatedDate) {
      let startDate;
      let endDate;

      switch (currentPicker) {
        case 'week':
          startDate = moment(formatedDate).startOf('isoWeek');
          endDate = moment(formatedDate).endOf('isoWeek');
          break;
        case 'month':
          startDate = moment(formatedDate).startOf('month');
          endDate = moment(formatedDate).endOf('month');
          break;
        default:
          startDate = moment(formatedDate).startOf('isoWeek');
          endDate = moment(formatedDate).endOf('isoWeek');
      }

      hoursDispatch({
        type: 'SET_PICKER_AND_SELECTED_DATE',
        payload: {
          picker: currentPicker,
          selectedDate: moment(formatedDate).valueOf(),
          startDate: startDate.valueOf(),
          endDate: endDate.valueOf(),
        },
      });
    }
    // eslint-disable-next-line
  }, [currentPicker, formatedDate]);

  const [shifts, setShifts] = useState<DailyUserShiftsType[]>([]);
  const [openShifts, setOpenShifts] = useState<DailyUserShiftsType | null>(null);
  const [totalByRole, setTotalByRole] = useState<ITotalRole[][]>([]);
  const [selectedHeadcounts, setSelectedHeadcounts] = useState<number[]>([]);

  useEffect(() => {
    const totalByRole: ITotalRole[][] = [];
    const selectedHeadcounts: number[] = [];
    const dailyUsersShifts: DailyUserShiftsType[] = [];
    const dailyOpenShifts: DailyUserShiftsType = {
      user: {
        recordId: null,
      },
      days: [],
      totalMinutes: 0,
      totalPrice: 0,
    };

    for (let i = 0; i < days.length; i++) {
      const currentDay = moment.unix(days[i].date);
      const workingUser = new Set();

      dailyOpenShifts.days.push({
        date: currentDay.valueOf(),
        shifts: [],
      });

      const totalDayByRole: ITotalRole[] = [];
      // eslint-disable-next-line
      filteredShiftsByUsers.forEach((shiftsByUser) => {
        let totalUserMinute = 0;
        let totalUserPrice = 0;

        let totalUserDayMinute = 0;
        let totalUserDayPrice = 0;

        if (shiftsByUser.user.recordId) {
          // USERS SHIFTS
          let userDailyShifts = dailyUsersShifts.find((x) => x.user?.recordId === shiftsByUser.user.recordId);
          if (!userDailyShifts) {
            const length = dailyUsersShifts.push({
              user: shiftsByUser.user,
              days: [
                {
                  date: currentDay.valueOf(),
                  shifts: [],
                },
              ],
              totalMinutes: 0,
              totalPrice: 0,
            });
            userDailyShifts = dailyUsersShifts[length - 1];
          } else {
            userDailyShifts.days.push({
              date: currentDay.valueOf(),
              shifts: [],
            });
          }

          const shiftsOfDayOfUser: IShift[] = [];
          shiftsByUser.shifts.forEach((shift) => {
            const startShiftMoment = moment.unix(shift.start!);
            const endShiftMoment = moment.unix(shift.end!);

            if (startShiftMoment.isBetween(currentDay, moment(currentDay).add(1, 'day'), undefined, '[)')) {
              // Nouvelle logique d'inclusion pour les heures :
              // - ne pas compter .hide === true
              // - dayoff : ne compter que les paid, pas les unpaid
              // Ne pas exclure les shifts avec hide === true, mais ne pas les compter dans les heures

              // Filtrage stricte pour dayoff : on ne compte pas les unpaid
              // => pour les heures réelles, on ne compte ni l'heure ni le prix
              const isPaidDayoff = !!shift.dayoff?.paid;
              const skipHours = !!shift.dayoff && !isPaidDayoff; // si c'est dayoff mais pas paid, on saute

              let countForMinutes =
                // Cas 1: pas un dayoff > OK
                (!shift.dayoff ||
                  // Cas 2: dayoff mais payé > OK
                  isPaidDayoff) &&
                // Cas 3: ne pas compter si hide === true
                shift.hide !== true;

              // Pour prix: on suit la même logique (on ignore unpaid et hide)
              let countForPrice = (!shift.dayoff || isPaidDayoff) && shift.hide !== true;

              let hourlyRate = userDailyShifts?.user.hourlyRate;

              // === NEW LOGIC FOR DURATION (effectiveWorktime + paid pause), special clocking handling ===
              let durationAsMinutes = 0;

              if (shift.clocking) {
                durationAsMinutes = shift.clocking.reduce((acc, clocking) => {
                  if (!clocking.end) {
                    // s'il y a un pointage mais !clocking.end, prend le temps du shift
                    if (shift.hoursInMinute !== undefined && shift.hoursInMinute !== null) {
                      return acc + shift.hoursInMinute + (shift.pause && shift.pause.paid ? shift.pause.paid : 0);
                    }
                    return acc;
                  }
                  // valeur du clocking (worktime en minutes) + pause payée si présente
                  return (
                    acc +
                    (clocking.worktime ? clocking.worktime : 0) +
                    (shift.pause && shift.pause.paid ? shift.pause.paid / 60 : 0)
                  );
                }, 0);
              } else if (shift.hoursInMinute !== undefined && shift.hoursInMinute !== null) {
                durationAsMinutes = shift.hoursInMinute + (shift.pause && shift.pause.paid ? shift.pause.paid / 60 : 0);
              } else {
                // fallback to legacy: from shift
                const duration = moment.duration(endShiftMoment.diff(startShiftMoment));
                duration.subtract(shift.pause!.unpaid, 'seconds');
                durationAsMinutes = duration.asMinutes();
              }
              // === END LOGIC FOR DURATION ===

              if (isNullOrUndefined(hourlyRate) && shift.skills && shift.skills.length > 0) {
                const maxSkillPrice = Math.max(...shift.skills.map((skill) => skill.price || 0));
                hourlyRate = maxSkillPrice;
              }

              const shiftPrice = shift.price!;
              if (shift.shyftType !== 3) {
                const shiftSectionId = shift?.section?.id;
                if (!activeSection || (activeSection && shiftSectionId === activeSection)) {
                  // Pour l'affichage du shift (liste des shifts utilisateur), on affiche tout,
                  // mais pour l'accumulation des heures et prix, on ne filtre que sur paid !
                  if (countForMinutes) {
                    if (!shift.dayoff) {
                      totalUserDayMinute += durationAsMinutes;
                      workingUser.add(shiftsByUser.user.recordId);
                    } else if (isPaidDayoff) {
                      // Pour dayoff payé: on compte dans le total!
                      totalUserDayMinute += durationAsMinutes;
                      workingUser.add(shiftsByUser.user.recordId);
                    }
                  }
                  if (countForMinutes) {
                    totalUserMinute += durationAsMinutes;
                  }
                  if (countForPrice) {
                    totalUserPrice += shiftPrice;
                    totalUserDayPrice += shiftPrice;
                  }
                }
              }

              shiftsOfDayOfUser.push({
                ...shift,
                price: shiftPrice,
                _effectiveMinutes: countForMinutes && shift.shyftType !== 3 ? durationAsMinutes : 0,
                _effectivePrice: countForPrice && shift.shyftType !== 3 ? shiftPrice : 0,
              } as IShift);
            }
          });

          userDailyShifts.days[i].shifts = shiftsOfDayOfUser;
          userDailyShifts.totalMinutes += totalUserMinute;
          userDailyShifts.totalPrice += totalUserPrice;

          const role = userDailyShifts.user.userType || {
            id: null,
            name: 'Autres',
            color: '#ffffff',
            background: '#666666',
          };
          const totalDayRole = totalDayByRole.find((x) => x.id! === role.id!);

          if (totalDayRole) {
            totalDayRole.minutes += totalUserDayMinute;
            totalDayRole.price += totalUserDayPrice;
          } else {
            totalDayByRole.push({
              id: role.id!,
              name: role.name!,
              color: role.color!,
              background: role.background!,
              minutes: totalUserDayMinute,
              price: totalUserDayPrice,
            });
          }
        } else {
          // OPEN SHIFTS
          shiftsByUser.shifts.forEach((shift) => {
            const startShiftMoment = moment.unix(shift.start!);
            if (startShiftMoment.isBetween(currentDay, moment(currentDay).add(1, 'day'), undefined, '[)')) {
              // Afficher tous les shifts même si hide === true, mais ne pas compter dans head count
              dailyOpenShifts.days[i].shifts.push(shift);
              if (department?.scheduleParams?.count_free_shift_in_head_count && shift.hide !== true) {
                workingUser.add('free-shifts');
              }
            }
          });
        }
      });

      totalByRole.push(totalDayByRole);
      selectedHeadcounts.push(workingUser.size);
    }
    setTotalByRole(totalByRole);
    setShifts(dailyUsersShifts);
    setOpenShifts(dailyOpenShifts);
    setSelectedHeadcounts(selectedHeadcounts);
    // eslint-disable-next-line
  }, [filteredShiftsByUsers]);

  if (department?.scheduleParams?.force_section && !activeSection) {
    return <NoSectionSelected />;
  }

  if (isLoading) {
    return (
      <React.Fragment>
        {[...new Array(3)].map((loadingRow, loadingRowIndex) => (
          <UserShiftLoadingRow
            key={`userLoading_${loadingRowIndex}`}
            baseClassName={`${className} ${picker}`}
          ></UserShiftLoadingRow>
        ))}
      </React.Fragment>
    );
  }

  const hideTotalHours = !department?.scheduleParams?.sidebarCounters && !department?.scheduleParams?.global_stats;
  const filtering = !!activeSection || showOtherDepartments || !showAbsences || !showShifts || !!filterOptions?.length;

  const showGroupedBySection =
    department?.scheduleParams?.weekly_group_by_sections_enabled &&
    hasFeature(features, FeatureSlug.SECTIONS) &&
    !!sections?.length &&
    !activeSection;

  const filteredShiftsOnSections = new Map<string, DailyUserShiftsType[]>();
  if (showGroupedBySection) {
    filteredShiftsOnSections.set('all', []);
    sections.forEach((section) => {
      filteredShiftsOnSections.set(section.id!, []);
    });
    shifts.forEach((userShift) => {
      const userSectionMinutes = new Map<string, number>();
      const userSectionPrice = new Map<string, number>();
      const userInSections = new Set<string>();
      let noSectionMinutes = 0;
      let noSectionPrice = 0;
      let hasNoSectionShift = false;

      userShift.days.forEach((day) => {
        day.shifts.forEach((shiftData: any) => {
          const effectiveMinutes = shiftData._effectiveMinutes || 0;
          const effectivePrice = shiftData._effectivePrice || 0;
          if (shiftData.section?.id) {
            const sectionId = shiftData.section.id;
            userInSections.add(sectionId);
            userSectionMinutes.set(sectionId, (userSectionMinutes.get(sectionId) || 0) + effectiveMinutes);
            userSectionPrice.set(sectionId, (userSectionPrice.get(sectionId) || 0) + effectivePrice);
          } else {
            hasNoSectionShift = true;
            noSectionMinutes += effectiveMinutes;
            noSectionPrice += effectivePrice;
          }
        });
      });

      sections.forEach((section) => {
        if (userInSections.has(section.id!)) {
          const sectionData = filteredShiftsOnSections.get(section.id!);
          if (sectionData) {
            sectionData.push({
              ...userShift,
              totalMinutes: userSectionMinutes.get(section.id!) || 0,
              totalPrice: userSectionPrice.get(section.id!) || 0,
            });
          }
        }
      });

      if (hasNoSectionShift) {
        filteredShiftsOnSections.get('all')!.push({
          ...userShift,
          totalMinutes: noSectionMinutes,
          totalPrice: noSectionPrice,
        });
      }
    });
  }

  const hasSidebarCounters = !!(picker !== 'month' && department?.scheduleParams?.sidebarCounters);

  const computeSectionDayTotals = (sectionShifts: DailyUserShiftsType[], sectionId: string | undefined) => {
    const totals: { count: number; minutes: number; price: number }[] = [];
    for (let i = 0; i < days.length; i++) {
      let count = 0;
      let minutes = 0;
      let price = 0;
      sectionShifts.forEach((userShifts) => {
        const day = userShifts.days[i];
        if (day) {
          day.shifts.forEach((shift: any) => {
            const matchesSection = sectionId ? shift.section?.id === sectionId : !shift.section;
            if (matchesSection && shift.hide !== true) {
              count++;
              minutes += shift._effectiveMinutes || 0;
              price += shift._effectivePrice || 0;
            }
          });
        }
      });
      totals.push({ count, minutes, price });
    }
    return totals;
  };

  const renderSectionDayTotals = (
    dayTotals: { count: number; minutes: number; price: number }[],
    bgColor: string,
    fgColor: string,
  ) => (
    <>
      {dayTotals.map((dayTotal, i) => (
        <div
          key={i}
          style={{
            flex: '1 1 0px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 5,
          }}
        >
          {dayTotal.count > 0 && (
            <div
              style={{
                backgroundColor: bgColor,
                color: fgColor,
                borderRadius: 7,
                padding: '0 5px',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                fontSize: 11,
              }}
            >
              <div
                style={{
                  background: fgColor,
                  borderRadius: 50,
                  color: getContrast(fgColor),
                  fontSize: 7,
                  width: 15,
                  textAlign: 'center',
                }}
              >
                {dayTotal.count}
              </div>
              <div>{minutesToHoursAndOrMinutes(dayTotal.minutes)}</div>
              {dayTotal.price > 0 && <div>{formatPrice(dayTotal.price, department || undefined)}</div>}
            </div>
          )}
        </div>
      ))}
      {hasSidebarCounters && <div style={{ flex: '1 1 0px' }} />}
    </>
  );

  const renderUserShiftRows = (
    dailyUserShiftsList: DailyUserShiftsType[],
    section?: { id?: string; name?: string },
    sectionFilterNoSection?: boolean,
    hideExtraCounters?: boolean,
  ) =>
    dailyUserShiftsList.map((dailyUserShifts) => {
      const { user, totalPrice, days: userDays, totalMinutes } = dailyUserShifts;
      const { recordId: userRecordId } = user;
      return (
        <UserShiftRow
          key={`userShifts_${userRecordId}`}
          baseClassName={`${className} ${picker}`}
          totalMinutes={totalMinutes}
          totalPrice={totalPrice}
          user={user}
          activeSection={activeSection}
          activeDepartment={department || undefined}
          showSkillInsteadOfStatus={department?.scheduleParams?.orderByWeek === 'SKILL'}
        >
          <Shifts
            userRecordId={userRecordId!}
            days={userDays}
            section={section}
            sectionFilterNoSection={sectionFilterNoSection}
            hideExtraCounters={hideExtraCounters}
          />
        </UserShiftRow>
      );
    });

  /**
   * Pour être cohérent avec l'affichage de la liste, on affiche tous les shifts,
   * mais TotalHours doit être construit avec totalByRole calculé comme au dessus,
   * donc inclut/filtre bien par hide + dayoff paid.
   */
  return (
    <React.Fragment key={key}>
      {openShifts && (
        <OpenShiftRow baseClassName={`${className} ${picker} no-print`} key={`userShifts_null`}>
          <Shifts userRecordId={null} days={openShifts.days} hideShifts={!showOpenShifts} />
        </OpenShiftRow>
      )}
      {filteredShiftsByUsers.some(
        (shiftByUser) =>
          shiftByUser.shifts.filter(
            (shift) => shift.hide !== true && (!shift.dayoff || (shift.dayoff && shift.dayoff.paid)),
          ).length > 0,
      ) &&
        (!hideTotalHours || filtering) && (
          <TotalHours
            activeSection={activeSection}
            days={days}
            totalByRole={totalByRole}
            refTotalHours={refTotalHours}
            refPageContainer={refPageContainer}
            currency={department?.currency || ''}
            comparison={!isEmpty(comparisonTemplate)}
            department={department}
            selectedHeadcounts={selectedHeadcounts}
            turnover={turnover}
          />
        )}
      {showGroupedBySection ? (
        <>
          {Array.from(filteredShiftsOnSections.entries()).map(([sectionKey, sectionShifts]) => {
            const section = sections.find((s) => s.id === sectionKey);
            if (sectionKey !== 'all' && sectionShifts.length > 0) {
              const bgColor = section?.background || '#cccccc';
              const borderColor = section?.background || section?.color || '#ccc';
              const fgColor = getContrast(bgColor);
              const totalMinutes = sectionShifts.reduce((sum, s) => sum + (s.totalMinutes || 0), 0);
              const totalPrice = sectionShifts.reduce((sum, s) => sum + (s.totalPrice || 0), 0);
              const sectionDayTotals = computeSectionDayTotals(sectionShifts, section?.id);
              const totalShiftCount = sectionDayTotals.reduce((sum, d) => sum + d.count, 0);
              return (
                <React.Fragment key={`section_${sectionKey}`}>
                  <div
                    style={{
                      paddingTop: '15px',
                      backgroundColor: 'rgb(240, 245, 250)',
                      display: 'flex',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div style={{ width: 210, flexShrink: 0, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                      <span
                        style={{
                          backgroundColor: bgColor,
                          color: fgColor,
                          padding: '5px 10px',
                          borderRadius: '5px 5px 0 0',
                        }}
                      >
                        {section?.name || sectionKey}
                      </span>
                      <div
                        style={{
                          backgroundColor: bgColor,
                          color: fgColor,
                          borderRadius: 7,
                          padding: '0 5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: 11,
                          marginBottom: 5,
                        }}
                      >
                        <div
                          style={{
                            background: fgColor,
                            borderRadius: 50,
                            color: getContrast(fgColor),
                            fontSize: 7,
                            width: 15,
                            textAlign: 'center',
                          }}
                        >
                          {totalShiftCount}
                        </div>
                        <div>{minutesToHoursAndOrMinutes(totalMinutes)}</div>
                        <div>{formatPrice(totalPrice, department || undefined)}</div>
                      </div>
                    </div>
                    <div style={{ flex: 1, display: 'flex' }}>
                      {renderSectionDayTotals(sectionDayTotals, bgColor, fgColor)}
                    </div>
                  </div>
                  <div style={{ border: `2px solid ${borderColor}`, borderRadius: '0 4px 4px 4px' }}>
                    {renderUserShiftRows(sectionShifts, section, undefined, true)}
                  </div>
                </React.Fragment>
              );
            }
            return null;
          })}
          {Array.from(filteredShiftsOnSections.entries()).map(([sectionKey, sectionShifts]) => {
            if (sectionKey === 'all' && sectionShifts.length > 0) {
              const bgColor = '#000000';
              const fgColor = getContrast(bgColor);
              const totalMinutes = sectionShifts.reduce((sum, s) => sum + (s.totalMinutes || 0), 0);
              const totalPrice = sectionShifts.reduce((sum, s) => sum + (s.totalPrice || 0), 0);
              const noSectionDayTotals = computeSectionDayTotals(sectionShifts, undefined);
              const noSectionShiftCount = noSectionDayTotals.reduce((sum, d) => sum + d.count, 0);
              return (
                <React.Fragment key="section_all">
                  <div
                    style={{
                      paddingTop: '15px',
                      backgroundColor: 'rgb(240, 245, 250)',
                      display: 'flex',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div style={{ width: 210, flexShrink: 0, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                      <span
                        style={{
                          backgroundColor: bgColor,
                          color: fgColor,
                          padding: '5px 10px',
                          borderRadius: '5px 5px 0 0',
                        }}
                      >
                        {t('SCHEDULE.MONTHLY_VIEW.NO_SECTION')}
                      </span>
                      <div
                        style={{
                          backgroundColor: bgColor,
                          color: fgColor,
                          borderRadius: 7,
                          padding: '0 5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: 11,
                          marginBottom: 5,
                        }}
                      >
                        <div
                          style={{
                            background: fgColor,
                            borderRadius: 50,
                            color: getContrast(fgColor),
                            fontSize: 7,
                            width: 15,
                            textAlign: 'center',
                          }}
                        >
                          {noSectionShiftCount}
                        </div>
                        <div>{minutesToHoursAndOrMinutes(totalMinutes)}</div>
                        <div>{formatPrice(totalPrice, department || undefined)}</div>
                      </div>
                    </div>
                    <div style={{ flex: 1, display: 'flex' }}>
                      {renderSectionDayTotals(noSectionDayTotals, bgColor, fgColor)}
                    </div>
                  </div>
                  <div style={{ border: `2px solid ${bgColor}`, borderRadius: '0 4px 4px 4px' }}>
                    {renderUserShiftRows(sectionShifts, undefined, true, true)}
                  </div>
                </React.Fragment>
              );
            }
            return null;
          })}
        </>
      ) : (
        renderUserShiftRows(shifts)
      )}
      <ModalAyError errors={ayErrors} visible={ayErrors != null} />
    </React.Fragment>
  );
};

const AppHoursManageDailyStyled = styled(AppHoursManageDaily)`
  display: flex;
  position: relative;
  width: 100%;
  min-width: 100%;

  &.month {
    width: fit-content;
  }

  > .left {
    position: sticky;
    z-index: 1;
    left: 0;
    padding: 10px;
    border-right: 1px solid ${Colors.blueLight};
    border-bottom: 1px solid ${Colors.blueLight};
    background: white;
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    background: #f9f9f9;
    @media print {
      width: 120px;
    }
  }

  > .right {
    flex: 1;
    width: auto;
  }

  @media screen and (max-width: 900px) {
    > .left {
      width: 150px;
      overflow: hidden;
    }
  }
`;

export default AppHoursManageDailyStyled;

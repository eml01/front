import { ServicePeriod } from '@/pages/app/settings/types/service-periods.types';
import { default as Colors, default as colors } from '@/styles/colors';
import { formatPrice, getContrast, minutesToHoursAndOrMinutes } from '@/utils';
import { useWindowSize } from '@/hooks/use-window-size';
import { Avatar } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useZenchefHourlyCovers } from '../hooks';
import { coversInService } from '../services/coversInService';
import { InitialStateType } from '../redux/store';
import { useAppState } from '@/hooks/use-app-state';
import Icon from '@/components/icon/Icon';

interface Props {
  baseClassName: string;
  className?: string;
  children?: any;
  servicePeriod: ServicePeriod;
  activeSection?: string;
  showSkillInsteadOfStatus?: boolean;
}

const NewViewUserShiftRow: React.FC<Props> = ({ baseClassName, className, children, servicePeriod, activeSection }) => {
  const {
    picker,
    filteredShiftsByUsers,
    selectedDate,
    shiftsMap,
    filterOptions,
    usersMap,
    showAbsences,
    showShifts,
    days,
  } = useSelector(
    ({
      picker,
      filteredShiftsByUsers,
      selectedDate,
      shiftsMap,
      filterOptions,
      usersMap,
      showAbsences,
      showShifts,
      days,
    }: InitialStateType) => ({
      picker,
      filteredShiftsByUsers,
      shiftsMap,
      filterOptions,
      usersMap,
      selectedDate,
      showAbsences,
      showShifts,
      days,
    }),
    shallowEqual,
  );

  const {
    t,
    i18n: { language },
  } = useTranslation(undefined, { useSuspense: true });
  const { activeDepartment } = useAppState();
  const { windowSize } = useWindowSize();

  const [viewType, setViewType] = useState<'full' | 'condensed'>('full');

  useEffect(() => {
    const viewType = localStorage.getItem(`services.${servicePeriod.id}.view`);
    setViewType((viewType as any) || 'full');
  }, [localStorage]);

  const history = useHistory();
  const location = useLocation();

  const onChangeViewType = () => {
    const newViewType = viewType === 'condensed' ? 'full' : 'condensed';
    setViewType(newViewType);
    localStorage.setItem(`services.${servicePeriod.id}.view`, newViewType);

    const searchParams = new URLSearchParams(location.search);
    searchParams.set('viewType', `services.${servicePeriod.id}.view=${newViewType}`);

    history.replace({
      ...location,
      search: searchParams.toString(),
    });
  };

  let shyftTypes: number[] = [1, 2, 3];

  if (showShifts && showAbsences) {
    shyftTypes = [1, 2, 3];
  } else if (showShifts && !showAbsences) {
    shyftTypes = [1];
  } else if (!showShifts && showAbsences) {
    shyftTypes = [2];
  } else {
    shyftTypes = [];
  }

  const [startHours, startMinutes] = servicePeriod.start.split(':').map(Number);
  const [endHours, endMinutes] = servicePeriod.end.split(':').map(Number);

  // Convert shortcut window to minutes from midnight
  const shortcutStartMinutes = startHours * 60 + startMinutes;
  const shortcutEndMinutes = endHours * 60 + endMinutes;

  const shifts = Array.from(shiftsMap.values()).filter((shift) => {
    const shiftStart = moment(shift.startDate);
    const shiftEnd = moment(shift.endDate);
    const shiftStartMinutes = shiftStart.hours() * 60 + shiftStart.minutes();
    const shiftEndMinutes = shiftEnd.hours() * 60 + shiftEnd.minutes();

    if (!shyftTypes.includes(shift.shyftType || 1)) return;

    // Handle time window comparison
    let isBetween;

    if(!!activeDepartment?.scheduleParams?.disable_service_view_duplicates) {
      isBetween = shiftStartMinutes === shortcutStartMinutes && shiftEndMinutes === shortcutEndMinutes;
    } else if (shortcutStartMinutes <= shortcutEndMinutes) {
      // Normal window (e.g., 08:00 to 18:00)
      isBetween = shiftStartMinutes >= shortcutStartMinutes && shiftStartMinutes < shortcutEndMinutes;
    } else {
      // Cross-midnight window (e.g., 22:00 to 06:00)
      isBetween = shiftStartMinutes >= shortcutStartMinutes || shiftStartMinutes < shortcutEndMinutes;
    }

    // Optional: Apply filters if filterOptions are defined
    if (filterOptions && filterOptions.length > 0) {
      const filters = filterOptions.map((option) => option.split('.'));
      const user = usersMap.get(shift.userRecordId!);

      const match = filters.some(([key, value]) => {
        switch (key) {
          case 'user':
            return String(shift.userRecordId) === value;
          case 'userCategory':
            return String(user?.userType?.id) === value;
          case 'section':
            return String(shift.section?.id) === value;
          case 'attribut':
            return Array.isArray(shift.attributes) && shift.attributes.some((attr) => String(attr.id) === value);
          case 'skill':
            return Array.isArray(shift.skills) && shift.skills.some((skill) => String(skill.id) === value);
          case 'task':
            return Array.isArray(shift.tasks) && shift.tasks.some((task) => String(task.id) === value);
          default:
            return true;
        }
      });

      if (!match) return false;
    }

    return isBetween;
  });

  // Table reservations unit: tables and covers arriving during this service over the period.
  const dayKeys = days.map((day) => moment(day.date_string).format('YYYY-MM-DD'));
  const { coversMode, coversArrivals } = useZenchefHourlyCovers(
    dayKeys[0] ?? '',
    dayKeys[dayKeys.length - 1] ?? '',
    activeSection,
  );
  const serviceCovers =
    coversMode && coversArrivals
      ? coversInService(coversArrivals, dayKeys, servicePeriod.start, servicePeriod.end)
      : null;

  return (
    <div
      className={`${baseClassName} ${className}`}
      key={`row_${servicePeriod.id}`}
      style={{ border: `2px solid ${servicePeriod.color}`, margin: '27px 0px', borderRadius: 5 }}
    >
      <div
        className="left"
        style={{
          padding: '6px 15px 0',
          width: windowSize.innerWidth > 900 ? 210 : 150,
          backgroundColor: `${servicePeriod.color}33`,
        }}
      >
        <div className="user-info">
          {windowSize.innerWidth > 900 && (
            <div className="left no-print">
              <Avatar
                style={{
                  backgroundColor: servicePeriod.color,
                  color: getContrast(servicePeriod.color),
                }}
              >{`${servicePeriod.name}`}</Avatar>
            </div>
          )}
          <div className="right">
            <span style={{ fontSize: 20 }}>{servicePeriod.name}</span>
            <span style={{ fontSize: 14, color: colors.grey }}>
              {servicePeriod.start}-{servicePeriod.end}
            </span>
            {shifts.length > 0 && (
              <div
                style={{
                  backgroundColor: servicePeriod.color,
                  color: getContrast(servicePeriod.color),
                  borderRadius: 7,
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 11,
                  margin: '5px 0',
                }}
              >
                <div
                  style={{
                    background: getContrast(servicePeriod.color),
                    borderRadius: 50,
                    color: getContrast(getContrast(servicePeriod.color)),
                    fontSize: 7,
                    width: 15,
                    textAlign: 'center',
                  }}
                >
                  {shifts.length}
                </div>
                <div>
                  {minutesToHoursAndOrMinutes(
                    shifts.reduce(
                      (prev, shift) => prev + (shift.end! - shift.start! - (shift.pause ? shift.pause.unpaid || 0 : 0)),
                      0,
                    ) / 60,
                  )}
                </div>
                <div>{formatPrice(shifts.reduce((prev, shift) => prev + (shift.price ? shift.price : 0), 0))}</div>
              </div>
            )}
            {serviceCovers && (
              <div className="service-covers">
                <span>
                  <i className="icon-table-restaurant" /> {t('SCHEDULE.TABLES_COUNT', { tables: serviceCovers.tables })}
                </span>
                <span>
                  <Icon icon={['fas', 'users']} /> {t('SCHEDULE.DAY_COVERS', { covers: serviceCovers.covers })}
                </span>
              </div>
            )}
            <div
              style={{
                fontSize: 11,
                color: servicePeriod.color,
                marginLeft: '-5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
              onClick={onChangeViewType}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  transform: viewType == 'condensed' ? 'rotate(-90deg)' : '',
                }}
              >
                <i className="icon-down-dir" />
              </div>
              <div>{viewType == 'condensed' ? t('SCHEDULE.CONDENSED_VIEW') : t('SCHEDULE.FULL_VIEW')}</div>
            </div>
            {/* {showSkillInsteadOfStatus && user?.skills?.[0]?.name ? (
                <span style={{ fontSize: 11, marginTop: -3, color: colors.grey }}>{user?.skills?.[0]?.name}</span>
              ) : (
                <span style={{ fontSize: 11, marginTop: -3, color: colors.grey }}>{user?.userType?.name}</span>
              )} */}
          </div>
        </div>
      </div>
      <div className="right" style={{ backgroundColor: `${servicePeriod.color}11` }}>
        {children}
      </div>
    </div>
  );
};

const NewViewUserShiftRowStyled = styled(React.memo(NewViewUserShiftRow))`
  @media print {
    position: relative;
    page-break-inside: avoid;
  }

  transition: background 500ms;

  &:hover {
    background: #fafafa;
  }

  > .left {
    border-left: 6px solid transparent;
  }

  .user-info {
    display: flex;
    padding-bottom: 5px;

    > .left {
      padding-right: 9px;
    }

    > .right {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;

      span,
      a {
        font-weight: 500;
        display: block;

        &.name,
        &.role {
          display: flex;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          max-width: 140px;
          flex-wrap: wrap;
        }

        &.name {
          color: ${Colors.blue};
          font-size: 12px;
        }
        &.role {
          font-size: 10px;
          color: ${Colors.grey};
        }
      }
    }
  }

  .user-info > .right .service-covers {
    margin-bottom: 3px;

    span {
      font-size: 11px;
      font-weight: 400;
      color: ${Colors.grey};
      white-space: nowrap;
    }
  }

  .statistics {
    padding: 2px 0;
    display: flex;
    align-items: center;
    justify-content: center;

    .tag {
      border-radius: 3px;
      padding: 2px 3px;
      font-size: 12px;
      display: inline-block;
      line-height: 12px;
      font-size: 10px;
      &:nth-child(n + 2) {
        margin-left: 3px;
      }
      &.blue:not(.indicator) {
        background: ${colors.bluePastel};
        color: white;
      }
      &.red:not(.indicator) {
        background: ${colors.red};
        color: white;
      }
      &.blue.indicator {
        background: rgba(0, 0, 0, 0.14);
        color: ${colors.bluePastel};
      }
      &.red.indicator {
        background: rgba(0, 0, 0, 0.14);
        color: ${colors.red};
      }
    }

    .tag.local {
      color: ${colors.grey};
      margin: 0;
      border: 1px solid ${colors.grey};
      border-radius: 3px;
      padding: 2px 3px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      max-width: 180px;
    }
  }
`;

export default NewViewUserShiftRowStyled;

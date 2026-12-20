import { useWindowSize } from '@/hooks/use-window-size';
import { default as Colors } from '@/styles/colors';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useSelector } from 'react-redux';
import styled from 'styled-components';
import { useZenchefHourlyCovers } from '../../hooks';
import { InitialStateType } from '../../redux/store';

interface Props {
  className?: string;
  baseClassName: string;
  activeSection?: string;
}

/**
 * Reserved tables and covers per day above the service rows, for departments
 * whose insight unit is table reservations (Zenchef).
 */
const ServiceCovers: React.FC<Props> = ({ className, baseClassName, activeSection }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { windowSize } = useWindowSize();
  const { days } = useSelector(({ days }: InitialStateType) => ({ days }), shallowEqual);

  const dayKeys = days.map((day) => moment(day.date_string).format('YYYY-MM-DD'));
  const { coversMode, coversTotals } = useZenchefHourlyCovers(
    dayKeys[0] ?? '',
    dayKeys[dayKeys.length - 1] ?? '',
    activeSection,
  );

  if (!coversMode || !coversTotals) {
    return null;
  }

  const period = dayKeys.reduce(
    (sum, key) => ({
      tables: sum.tables + (coversTotals[key]?.tables ?? 0),
      covers: sum.covers + (coversTotals[key]?.covers ?? 0),
    }),
    { tables: 0, covers: 0 },
  );

  return (
    <div className={`${baseClassName} ${className}`}>
      <div className="left" style={{ width: windowSize.innerWidth > 900 ? 210 : 150 }}>
        <span className="title">
          <i className="icon-table-restaurant" /> {t('SCHEDULE.RESERVATIONS')}
        </span>
        <span className="period">
          {t('SCHEDULE.DAY_TABLES_AND_COVERS', { tables: period.tables, covers: period.covers })}
        </span>
      </div>
      <div className="right">
        <div className="days">
          {dayKeys.map((key) => {
            const totals = coversTotals[key];
            return (
              <div key={`covers_${key}`} className="day">
                {totals ? (
                  <>
                    <span className="covers">{t('SCHEDULE.DAY_COVERS', { covers: totals.covers })}</span>
                    <span className="tables">
                      <i className="icon-table-restaurant" /> {totals.tables}
                    </span>
                  </>
                ) : (
                  <span className="empty">{t('SCHEDULE.NO_TABLES')}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const ServiceCoversStyled = styled(ServiceCovers)`
  margin-top: 27px;
  border: 2px solid ${Colors.blueLight};
  border-radius: 5px;

  > .left {
    padding: 6px 15px;

    .title {
      font-weight: 500;
    }

    .period {
      font-size: 11px;
      color: ${Colors.grey};
    }
  }

  .days {
    display: flex;
    height: 100%;

    > .day {
      flex: 1;
      width: 50px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 5px 10px;
      font-size: 12px;

      &:nth-child(n + 2) {
        border-left: 1px solid ${Colors.blueLight};
      }

      .covers {
        font-weight: 500;
      }

      .tables,
      .empty {
        font-size: 11px;
        color: ${Colors.grey};
      }
    }
  }
`;

export default ServiceCoversStyled;

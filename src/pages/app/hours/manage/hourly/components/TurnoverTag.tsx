import React, { FC } from 'react';
import styled from 'styled-components';
import { Moment } from 'moment/moment';
import { useTranslation } from 'react-i18next';
import { IDepartment } from '@/types/department.model';

type TurnoverTagProps = {
  className?: string;
  department: IDepartment | null;
  startDate: Moment;
  turnover: any;
};

const translationsByUnit = {
  'ca': 'SCHEDULE.NO_TURNOVER',
  'table_reservations': 'SCHEDULE.NO_EVENTS',
  'number_of_events': 'SCHEDULE.NO_TABLES',
}

const TurnoverTag: FC<TurnoverTagProps> = ({ turnover, department, startDate, className }) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();

  const turnoverForDay =
    turnover &&
    turnover[startDate.startOf('day').unix()] &&
    (turnover[startDate.startOf('day').unix()].value || turnover[startDate.startOf('day').unix()].provisional);

  return (
    <div className={className}>
      <span className={'turnover'}>
        {turnoverForDay
          ? new Intl.NumberFormat(language, {
              style: 'currency',
              currency: department?.currency || 'EUR',
              maximumFractionDigits: 0,
            }).format(turnoverForDay)
          : t(translationsByUnit[department?.scheduleParams?.insight_type || 'ca'])}
      </span>
    </div>
  );
};

const TurnoverTagStyled = styled(TurnoverTag)`
  background-color: #dae4f0;
  color: #3279bb;
  padding: 2px 10px;
  border-radius: 3px;
  width: fit-content;
  height: 21px;

  .turnover {
    max-width: 125px;
    overflow: hidden;
    position: relative;
    display: inline-block;
    text-align: center;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: bold;
  }
`;

export default TurnoverTagStyled;

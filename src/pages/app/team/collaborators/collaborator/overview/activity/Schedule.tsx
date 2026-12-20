import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { IShift } from '@/types/shift.model';
import moment, { Moment } from 'moment';
import { useTranslation } from 'react-i18next';
import { message, Table } from 'antd';
import { IUser } from '@/types/user.model';
import axios from 'axios';
import 'moment-timezone';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import MonthSelector from '@/pages/app/components/MonthSelector';
import { useScheduleTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  user: IUser;
}

const Schedule: React.FC<Props> = ({ className, user }) => {
  const { activeDepartmentId, activeSection } = useAppState();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });

  const [date, setDate] = useState<Moment>(moment().startOf('month'));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [shifts, setShifts] = useState<IShift[]>([]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    setShifts([]);
    setIsLoading(true);
    const start = moment(date).startOf('month').unix();
    const end = moment(date).endOf('month').unix();
    const cancelTokenSource = axios.CancelToken.source();

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/shifts`, {
        params: {
          departmentId: activeDepartmentId,
          sectionId: activeSection,
          userRecordId: user.recordId,
          startDate: start,
          endDate: end,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        setShifts(response?.data?.shifts || []);
        setIsLoading(false);
      })
      .catch((error) => {
        message.error(t('SHIFTS.MESSAGE_LOADING_ERROR'));
        setIsLoading(false);
      });

    return () => {
      cancelTokenSource.cancel();
    };
  }, [activeDepartmentId, activeSection, user, date]);

  const onMonthChange = (e: Moment | null) => {
    if (e) {
      setDate(e);
    }
  };

  const renderShiftType = (shift: IShift) => {
    if (shift.shyftType !== 3) {
      if (shift.dayoff) {
        return <Tag size="large" background={colors.redExtraLight} color={colors.blue} name={shift.dayoff.name} />;
      } else {
        return <Tag size="large" background={colors.blueExtraLight} color={colors.blue} name={t('GLOBAL.SHIFT')} />;
      }
    } else {
      return <Tag size="large" background={colors.greyLight} color={colors.blue} name={t('GLOBAL.UNAVAILABILITY')} />;
    }
  };

  const { columns } = useScheduleTable(renderShiftType);

  return (
    <div className={className}>
      <header>
        <MonthSelector value={date} onChange={onMonthChange} />
      </header>
      <Table dataSource={shifts} columns={columns} rowKey="id" loading={isLoading} pagination={false} />
    </div>
  );
};

export default styled(Schedule)`
  > header {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 20px;
  }
`;

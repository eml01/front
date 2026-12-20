import React, { useState, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import AppContext from '@/pages/app/context';
import styled from 'styled-components';
import { Button } from 'antd';
import moment from 'moment';

interface Props {
  className?: string;
  yesterday?: boolean;
  today?: boolean;
  tomorrow?: boolean;
  setRangePickerValues: React.Dispatch<React.SetStateAction<moment.Moment>>;
}

const name: React.FC<Props> = ({
  className,
  yesterday = true,
  today = true,
  tomorrow = true,
  setRangePickerValues,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  return (
    <div className={className}>
      {yesterday && (
        <Button type="ghost" onClick={() => setRangePickerValues(moment().startOf('day').subtract(1, 'day'))}>
          {t('GLOBAL.YESTERDAY')}
        </Button>
      )}
      {today && (
        <Button type="ghost" onClick={() => setRangePickerValues(moment().startOf('day'))}>
          {t('GLOBAL.TODAY')}
        </Button>
      )}
      {tomorrow && (
        <Button type="ghost" onClick={() => setRangePickerValues(moment().endOf('day').add(1, 'days'))}>
          {t('GLOBAL.TOMORROW')}
        </Button>
      )}
    </div>
  );
};

export default styled(name)`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin: 10px 0;
`;

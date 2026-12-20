import { DatePicker } from 'antd';
import moment, { Moment } from 'moment';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PickerType } from '../hours/manage/redux/store';

interface Props {
  startDate: Moment;
  endDate?: Moment; // Needed for week
  picker: PickerType;
  disabledDate?: (date: Moment) => boolean;
  onDatePickerChange: (date: moment.Moment | null) => void;
}

const CustomDatePicker: React.FC<Props> = ({ picker, startDate, endDate, disabledDate, onDatePickerChange }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const getDateRangeLabel = (): string => {
    let result = '';
    switch (picker) {
      case 'day':
      case 'operational':
        result = moment(startDate.valueOf()).format('ddd DD MMM');
        break;
      case 'week': {
        result = `${moment(startDate.valueOf()).format('D MMM')} - ${moment(endDate!.valueOf()).format('D MMM')}`;
        break;
      }
      case 'services': {
        result = `${moment(startDate.valueOf()).format('D MMM')} - ${moment(endDate!.valueOf()).format('D MMM')}`;
        break;
      }
      case 'month':
        result = `${moment(startDate.valueOf()).format('MMMM YYYY')}`;
        break;
    }
    return `[${result}]`;
  };

  const renderExtraFooter = () => {
    if (picker === 'day' || picker === 'operational') {
      return null;
    }
    return (
      <div style={{ textAlign: 'center' }}>
        <a
          onClick={() => {
            onDatePickerChange(moment());
            setOpen(false);
          }}
        >
          {picker === 'month' ? t('GLOBAL.THIS_MONTH') : t('GLOBAL.THIS_WEEK')}
        </a>
      </div>
    );
  };

  return (
    <DatePicker
      disabledDate={disabledDate}
      picker={picker === 'day' ? 'date' : picker == 'services' ? 'week' : picker == 'operational' ? 'date' : picker}
      className="datePicker"
      format={`${getDateRangeLabel()}`}
      suffixIcon={null}
      value={startDate}
      allowClear={false}
      open={open}
      onOpenChange={setOpen}
      onChange={onDatePickerChange}
      renderExtraFooter={renderExtraFooter}
    />
  );
};

export default CustomDatePicker;

import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import HrSheet from './HrSheet';
import moment from 'moment';
import 'moment-timezone';
import styled from 'styled-components';
import { IHrSheet } from '..';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  hrSheets: IHrSheet[];
  datePickerValue: moment.Moment;
  setDatePickerValue: React.Dispatch<React.SetStateAction<moment.Moment>>;
  setHrSheets: React.Dispatch<React.SetStateAction<IHrSheet[]>>;
}

const HrSheetPage: React.FC<Props> = ({ className, hrSheets, datePickerValue, setDatePickerValue, setHrSheets }) => {
  const { userRecordId, start } = useParams() as any;
  const startMoment = moment.unix(parseInt(start)).startOf('month');

  // Sync the shared date picker state with the URL `start` param.
  // Without this, refreshing the page resets datePickerValue to the
  // current month (parent index.tsx initialiser) and HrSheet's API call
  // ends up requesting today's month instead of the URL's month.
  useEffect(() => {
    if (!startMoment.isValid()) return;
    if (!datePickerValue || !startMoment.isSame(datePickerValue, 'month')) {
      setDatePickerValue(startMoment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  return (
    <div className={className}>
      <HrSheet
        userRecordId={userRecordId}
        start={startMoment}
        datePickerValue={datePickerValue}
        setDatePickerValue={setDatePickerValue}
        hrSheets={hrSheets}
        setHrSheets={setHrSheets}
      />
    </div>
  );
};

export default styled(HrSheetPage)`
  position: relative;
`;

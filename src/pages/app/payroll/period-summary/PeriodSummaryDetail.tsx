import { IHrSheet } from '@/pages/app/reports/hr-sheets';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { PERIOD_SUMMARY_PATH, periodSummaryDetailUrl } from '.';
import SheetScreen from './sheet/SheetScreen';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  hrSheets: IHrSheet[];
  datePickerValue: moment.Moment;
  setDatePickerValue: React.Dispatch<React.SetStateAction<moment.Moment>>;
  setHrSheets: React.Dispatch<React.SetStateAction<IHrSheet[]>>;
}

/**
 * Fiche de prestations d'un collaborateur, dans la mise en page "colonne de
 * codes figee" du design. Les donnees et les mutations restent celles de
 * app/reports/hr-sheets : c'est la meme fiche, pas une copie.
 */
const PeriodSummaryDetail: React.FC<Props> = ({ className, hrSheets, datePickerValue, setDatePickerValue }) => {
  const { userRecordId, start } = useParams() as any;
  const history = useHistory();
  const startMoment = moment.unix(parseInt(start)).startOf('month');

  // Un refresh sur la fiche doit rouvrir le mois de l'URL, pas le mois courant.
  useEffect(() => {
    if (!startMoment.isValid()) return;
    if (!datePickerValue || !startMoment.isSame(datePickerValue, 'month')) {
      setDatePickerValue(startMoment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  /** Le mois vit dans l'URL : on le change la, l'etat suit. */
  const onMonthChange = (month: moment.Moment) => {
    setDatePickerValue(month);
    history.push(periodSummaryDetailUrl(userRecordId, month.clone().startOf('month').unix()));
  };

  return (
    <div className={className}>
      <SheetScreen
        userRecordId={userRecordId}
        start={start}
        month={datePickerValue?.isValid() ? datePickerValue : startMoment}
        hrSheets={hrSheets}
        listUrl={`${PERIOD_SUMMARY_PATH}/all`}
        detailUrlFor={(recordId) => periodSummaryDetailUrl(recordId, start)}
        onMonthChange={onMonthChange}
      />
    </div>
  );
};

export default styled(PeriodSummaryDetail)`
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 100px - var(--v4-banner, 0px));
`;

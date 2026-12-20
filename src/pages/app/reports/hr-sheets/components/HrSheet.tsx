import React, { useState, useEffect, useCallback } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import HrSheetHeader from './HrSheetHeader';
import { Alert, Spin, message } from 'antd';
import styled from 'styled-components';
import HrSheetTable from './HrSheetTable';
import { IHrSheetTimesheets } from '@/types/reports/timesheets/sheet.model';
import { IHrSheet as IHrSheetOld } from '..';
import { useTimesheetDetail } from '../hooks/useTimesheetDetail';
import { useValidateTimesheet } from '../hooks/useValidateTimesheet';
import { useInvalidateTimesheet } from '../hooks/useInvalidateTimesheet';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import moment from 'moment';
import { hasFeature } from '@/utils';
import { FeatureSlug } from '@/types/feature-slugs.generated';

interface Props {
  className?: string;
  hrSheets?: IHrSheetOld[];
  userRecordId: any;
  start: moment.Moment;
  datePickerValue: moment.Moment;
  user?: boolean;
  setDatePickerValue: React.Dispatch<React.SetStateAction<moment.Moment>>;
  setHrSheets?: React.Dispatch<React.SetStateAction<IHrSheetOld[]>>;
  /** Retour a la liste : la section Paie ouvre cette fiche depuis ses propres routes. */
  listUrl?: string;
  /** Libelle du bouton de retour, pour dire ou l'on revient. */
  backLabel?: string;
  /** URL de la fiche voisine (navigation precedent / suivant). */
  detailUrlFor?: (recordId: string) => string;
}

const HrSheet: React.FC<Props> = ({
  className,
  hrSheets,
  userRecordId,
  start,
  datePickerValue,
  user,
  setDatePickerValue,
  setHrSheets,
  listUrl,
  backLabel,
  detailUrlFor,
}) => {
  const { t } = useTranslation();
  const { activeDepartmentId, features } = useAppState();
  const [format, setFormat] = useState<'hh:mm' | 'h,m'>('hh:mm');
  const [fullmonth, setFullmonth] = useState<boolean>(localStorage.getItem('timesheets-fullmonth') === 'true');
  const [preventBack, setPreventBack] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [newCodes, setNewCodes] = useState<any[]>([]);
  const [newUrl, setNewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<IHrSheetTimesheets>({});
  const [timesheetCopy, setTimesheetCopy] = useState<IHrSheetTimesheets>({});
  const [invalidInputKeys, setInvalidInputKeys] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'planned' | 'clocking' | undefined>(undefined);

  const month = datePickerValue ? datePickerValue.format('YYYY-MM') : moment.unix(start.unix()).format('YYYY-MM');
  const periodType = fullmonth ? 'month-full-weeks' : 'month';

  // Optional ?engine=v1 in the page URL forces the legacy V1 output (for
  // side-by-side verification); omitted = default V2 engine.
  const engine = new URLSearchParams(useLocation().search).get('engine') ?? undefined;

  const { sheet, loading, refetch } = useTimesheetDetail({
    profileRecordId: userRecordId,
    month,
    periodType,
    viewMode,
    engine,
  });

  const showRunningClockingsWarning =
    hasFeature(features, FeatureSlug.CLOCKING) &&
    moment(month, 'YYYY-MM').isSame(moment(), 'month') &&
    sheet?.PARAMS?.type === 'CLOCKING';

  useEffect(() => {
    setPreventBack(false);
    setFormHasChanged(false);
    setNewUrl(null);
  }, [fullmonth, datePickerValue, userRecordId]);

  useEffect(() => {
    if (sheet) {
      setResult({ ...sheet.TIMESHEETS });
      setTimesheetCopy({ ...sheet.TIMESHEETS });
      setInvalidInputKeys([]);
    }
  }, [sheet]);

  useEffect(() => {
    const localStorageTimesheetsFullmonth = localStorage.getItem('timesheets-fullmonth');
    if (localStorageTimesheetsFullmonth && JSON.parse(localStorageTimesheetsFullmonth) !== 'undefined') {
      setFullmonth(localStorageTimesheetsFullmonth === 'true');
    }

    const localStorageTimesheetsFormat = localStorage.getItem('timesheets-format');
    if (
      localStorageTimesheetsFormat &&
      (localStorageTimesheetsFormat === 'hh:mm' || localStorageTimesheetsFormat === 'h,m')
    ) {
      setFormat(localStorageTimesheetsFormat);
    }
  }, [location.pathname]);

  const { validateTimesheet, isLoading: validateLoading } = useValidateTimesheet(() => {
    message.success(t('REPORTS.TIMESHEETS.VALIDATED_SHEET'));
  });

  const { invalidateTimesheet, isLoading: invalidateLoading } = useInvalidateTimesheet(() => {
    message.success(t('REPORTS.TIMESHEETS.INVALIDATED_SHEET'));
  });

  const getHrSheet = useCallback(
    (type: 'planned' | 'clocking' | null = null) => {
      if (type) {
        setViewMode(type);
      } else {
        refetch();
      }
    },
    [refetch],
  );

  const handleValidate = useCallback(() => {
    validateTimesheet({
      recordId: userRecordId,
      departmentId: Number(activeDepartmentId),
      month,
      periodType,
    });
  }, [userRecordId, activeDepartmentId, month, periodType, validateTimesheet]);

  const handleInvalidate = useCallback(() => {
    invalidateTimesheet({
      recordId: userRecordId,
      departmentId: Number(activeDepartmentId),
      month,
      periodType,
    });
  }, [userRecordId, activeDepartmentId, month, periodType, invalidateTimesheet]);

  return (
    <div className={className}>
      {!sheet ? (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Spin spinning={loading} />
        </div>
      ) : (
        <>
          <HrSheetHeader
            fullmonth={fullmonth}
            setFullmonth={setFullmonth}
            format={format}
            setFormat={setFormat}
            datePickerValue={datePickerValue}
            setDatePickerValue={setDatePickerValue}
            hrSheets={hrSheets}
            preventBack={preventBack}
            setPreventBack={setPreventBack}
            formHasChanged={formHasChanged}
            setFormHasChanged={setFormHasChanged}
            newCodes={newCodes}
            setNewCodes={setNewCodes}
            setNewUrl={setNewUrl}
            sheet={sheet}
            getHrSheet={getHrSheet}
            userOnly={user}
            listUrl={listUrl}
            backLabel={backLabel}
            detailUrlFor={detailUrlFor}
          />
          {showRunningClockingsWarning && (
            <Alert
              type="warning"
              showIcon
              style={{ marginTop: 16 }}
              message={t('reports.hr-timesheets.running-clockings-warning')}
            />
          )}
          <div className="content">
            <HrSheetTable
              loading={loading || validateLoading || invalidateLoading}
              sheet={sheet}
              format={format}
              hrSheets={hrSheets}
              preventBack={preventBack}
              setPreventBack={setPreventBack}
              formHasChanged={formHasChanged}
              setFormHasChanged={setFormHasChanged}
              newCodes={newCodes}
              setNewCodes={setNewCodes}
              newUrl={newUrl}
              setNewUrl={setNewUrl}
              result={result}
              setResult={setResult}
              invalidInputKeys={invalidInputKeys}
              setInvalidInputKeys={setInvalidInputKeys}
              datePickerValue={datePickerValue}
              getHrSheet={getHrSheet}
              timesheetCopy={timesheetCopy}
              recordId={userRecordId}
              onValidateOverride={handleValidate}
              onInvalidateOverride={handleInvalidate}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default styled(HrSheet)`
  position: relative;
  padding: 20px;

  .content {
    padding-top: 25px;
    display: flex;
    flex-direction: column;
    gap: 25px;
  }
`;

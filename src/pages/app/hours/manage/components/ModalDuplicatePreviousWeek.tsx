import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { handleError, hasFeature } from '@/utils';
import { extractWarningsFromSuccessResponse, notifyConstraintWarnings } from '@/utils/shiftConstraints';
import { Button, Checkbox, message, Modal, Spin } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { InitialStateType } from '../redux/store';

interface Props {
  className?: string;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

interface Counts {
  assigned: number;
  freeshifts: number;
  dayoffs: number;
}

const ModalDuplicatePreviousWeek: React.FC<Props> = ({ className, visible, setVisible }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeSection, users, features },
  } = useContext(AppContext);
  const { selectedDate } = useSelector(({ selectedDate }: InitialStateType) => ({ selectedDate }));

  const hasLeaveRequests = hasFeature(features, FeatureSlug.LEAVE_REQUESTS);
  const hasSections = hasFeature(features, FeatureSlug.SECTIONS);
  const importNoSection = !hasSections ? true : !activeSection;

  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [counts, setCounts] = useState<Counts>({ assigned: 0, freeshifts: 0, dayoffs: 0 });
  const [importShifts, setImportShifts] = useState<boolean>(true);
  const [importFreeshifts, setImportFreeshifts] = useState<boolean>(true);
  const [importDayoffs, setImportDayoffs] = useState<boolean>(true);

  // Source week to duplicate from: the previous week, wrapping to the last week
  // of the previous year when we are on week 1. Clones selectedDate every read to
  // avoid moment's in-place mutation.
  const getSourceWeek = () => {
    const currentWeekNumber = moment(selectedDate).week();
    const isLastYear = currentWeekNumber == 1;
    const year = moment(selectedDate).year();
    const lastYear = moment(selectedDate).endOf('week').year() - 1;
    const lastWeekOfPreviousYear = moment()
      .year(isLastYear ? lastYear : year)
      .month(11)
      .date(28)
      .isoWeek();
    return {
      week_number: isLastYear ? lastWeekOfPreviousYear : currentWeekNumber - 1,
      year: isLastYear ? lastYear : year,
    };
  };

  useEffect(() => {
    if (!visible) return;
    const source = getSourceWeek();
    setImportShifts(true);
    setImportFreeshifts(true);
    setImportDayoffs(true);
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/shifts/duplicate-week/preview`, {
        params: {
          departmentId: activeDepartmentId,
          sectionId: activeSection,
          week_number: source.week_number,
          year: source.year,
          import_no_section: importNoSection,
        },
      })
      .then(({ data }) => {
        setCounts({
          assigned: data.assigned ?? 0,
          freeshifts: data.freeshifts ?? 0,
          dayoffs: data.dayoffs ?? 0,
        });
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, activeSection, activeDepartmentId, selectedDate]);

  const onCancel = () => setVisible(false);

  const total = counts.assigned + counts.freeshifts + (hasLeaveRequests ? counts.dayoffs : 0);
  const nothingSelected =
    !(importFreeshifts && counts.freeshifts > 0) &&
    !(hasLeaveRequests && importDayoffs && counts.dayoffs > 0) &&
    !(importShifts && counts.assigned > 0);

  const onConfirm = () => {
    const source = getSourceWeek();
    const weeks = [{ week_number: moment(selectedDate).week(), year: moment(selectedDate).endOf('week').year() }];
    setSubmitting(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/shifts/duplicate-week`,
        {
          week_number: source.week_number,
          year: source.year,
          users: users
            .filter((user: any) =>
              activeSection && typeof user.sections == 'string'
                ? user.sections.split(',').includes(activeSection)
                : true,
            )
            .map((user) => user.recordId),
          weeks,
          freeshifts: false,
          import_shifts: importShifts,
          import_no_section: importNoSection,
          import_freeshifts: importFreeshifts,
          import_dayoffs: hasLeaveRequests ? importDayoffs : false,
          import_unavailabilities: true,
          freeshifts_if_booked: true,
        },
        {
          params: {
            departmentId: activeDepartmentId,
            sectionId: activeSection,
          },
        },
      )
      .then(({ data }) => {
        notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(data));
        message.success(t('SCHEDULE.IMPORT_WEEK.REQUEST_SENT'));
        setVisible(false);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => setSubmitting(false));
  };

  const source = getSourceWeek();
  const weekStart = moment().year(source.year).isoWeek(source.week_number).startOf('isoWeek');
  const weekEnd = weekStart.clone().endOf('isoWeek');

  return (
    <Modal
      className={className}
      title={t('SCHEDULE.IMPORT_WEEK.CONFIRM.TITLE')}
      visible={visible}
      onCancel={onCancel}
      footer={null}
      width={460}
    >
      <div className="description">
        {t('SCHEDULE.IMPORT_WEEK.CONFIRM.DESCRIPTION', {
          week: source.week_number,
          start: weekStart.format('L'),
          end: weekEnd.format('L'),
        })}
      </div>
      {loading ? (
        <div className="loader">
          <Spin />
        </div>
      ) : total == 0 ? (
        <div className="empty">{t('SCHEDULE.IMPORT_WEEK.CONFIRM.EMPTY')}</div>
      ) : (
        <div className="rows">
          <label className={`row${counts.freeshifts == 0 ? ' disabled' : ''}`}>
            <Checkbox
              checked={importFreeshifts && counts.freeshifts > 0}
              disabled={counts.freeshifts == 0}
              onChange={(e) => setImportFreeshifts(e.target.checked)}
            />
            <span className="count">{counts.freeshifts}</span>
            <span className="label">{t('SCHEDULE.IMPORT_WEEK.CONFIRM.FREE_SHIFTS')}</span>
          </label>
          {hasLeaveRequests && (
            <label className={`row${counts.dayoffs == 0 ? ' disabled' : ''}`}>
              <Checkbox
                checked={importDayoffs && counts.dayoffs > 0}
                disabled={counts.dayoffs == 0}
                onChange={(e) => setImportDayoffs(e.target.checked)}
              />
              <span className="count">{counts.dayoffs}</span>
              <span className="label">{t('SCHEDULE.IMPORT_WEEK.CONFIRM.DAYOFFS')}</span>
            </label>
          )}
          <label className={`row${counts.assigned == 0 ? ' disabled' : ''}`}>
            <Checkbox
              checked={importShifts && counts.assigned > 0}
              disabled={counts.assigned == 0}
              onChange={(e) => setImportShifts(e.target.checked)}
            />
            <span className="count">{counts.assigned}</span>
            <span className="label">{t('SCHEDULE.IMPORT_WEEK.CONFIRM.ASSIGNED_SHIFTS')}</span>
          </label>
        </div>
      )}
      <div className="actions">
        <Button danger onClick={onCancel} disabled={submitting}>
          {t('GLOBAL.CANCEL')}
        </Button>
        <Button
          type="primary"
          onClick={onConfirm}
          loading={submitting}
          disabled={submitting || loading || total == 0 || nothingSelected}
        >
          {t('SCHEDULE.IMPORT_WEEK.CONFIRM.DUPLICATE')}
        </Button>
      </div>
    </Modal>
  );
};

export default styled(ModalDuplicatePreviousWeek)`
  .description {
    font-size: 13px;
    color: ${colors.grey};
    margin-bottom: 20px;
  }

  .loader {
    display: flex;
    justify-content: center;
    padding: 25px 0;
  }

  .empty {
    padding: 15px 0;
    color: ${colors.grey};
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    margin: 0;

    &.disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    .count {
      font-weight: 600;
      min-width: 28px;
    }

    .label {
      color: ${colors.grey};
    }
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 28px;
  }
`;

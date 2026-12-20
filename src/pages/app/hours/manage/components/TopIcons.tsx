import Icon from '@/components/icon/Icon';
import { RandstadIcon, TempoTeamIcon, UpdateProIcon } from '@/components/custom-icons';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { DimonaCoverage, getCoveringDimona, getInterimProvider, getShiftDimona, hasFeature } from '@/utils';
import { Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { InitialStateType } from '../redux/store';

interface Props {
  className?: string;
  shift: IShift;
  department: IDepartment;
  position?: 'absolute' | 'relative';
}

const TopIcons: React.FC<Props> = ({ className, shift, position = 'absolute', department }) => {
  const { t } = useTranslation();
  const {
    state: { features, featuresContext, users, inactiveUsers },
  } = useContext(AppContext);
  const {
    ayShiftIds,
    shiftsMap,
    scheduleDimonas,
    usersMap,
    updateProShiftIds,
    updateProFailedShiftIds,
    aiGeneratedShiftIds,
  } = useSelector(
    ({
      ayShiftIds,
      shiftsMap,
      scheduleDimonas,
      usersMap,
      updateProShiftIds,
      updateProFailedShiftIds,
      aiGeneratedShiftIds,
    }: InitialStateType) => ({
      ayShiftIds,
      shiftsMap,
      scheduleDimonas,
      usersMap,
      updateProShiftIds,
      updateProFailedShiftIds,
      aiGeneratedShiftIds,
    }),
  );

  const user = shift.userRecordId ? usersMap.get(shift.userRecordId) : null;
  const dimona = user ? getShiftDimona(scheduleDimonas || [], user.mainId!, shift) : null;
  const aySynced = shift.id && ayShiftIds ? ayShiftIds.includes(shift.id) : false;
  const updateProSynced = shift.id && updateProShiftIds ? updateProShiftIds.includes(shift.id) : false;
  const updateProFailed = shift.id && updateProFailedShiftIds ? updateProFailedShiftIds.includes(shift.id) : false;
  const isAiGenerated = shift.id && aiGeneratedShiftIds ? aiGeneratedShiftIds.includes(shift.id) : false;
  const interimProvider = getInterimProvider(features);
  const randstadOrder = shift.randstadOrder;
  // `randstad_sync` only rides on the AppContext user payload (v3 getUserByIds),
  // not on the schedule's embedded users behind `usersMap`, so resolve the
  // linked-check user from the context lists (mirrors UserShiftRow.tsx).
  const contextUser = shift.userRecordId
    ? [...users, ...inactiveUsers].find((u) => u.recordId === shift.userRecordId)
    : undefined;
  // A shift is Randstad-relevant when it carries a Randstad location OR its
  // assigned user is Randstad-linked, so plain shifts for linked users still
  // surface their sync status instead of showing nothing.
  const isRandstadRelevant = !!shift.randstadLocation || !!contextUser?.randstad_sync;
  // The pill reddens only when an actual order row is in a terminal error state
  // (failed/rejected) or Randstad refused the last change to a live order. A relevant
  // shift with no order row in the grid payload is only ever stale data — the backend
  // always records an order row on sync — so an absent order must never be treated as
  // a "never sent" error.
  const randstadErrored =
    randstadOrder?.status === 'failed' ||
    randstadOrder?.status === 'rejected' ||
    (randstadOrder?.failureReason === 'update_refused' &&
      (randstadOrder?.status === 'accepted' || randstadOrder?.status === 'sent'));

  const randstadErrorLabel = (): string => {
    if (randstadOrder?.failureReason) {
      const label = t(`interim.sync-status.reasons.${randstadOrder.failureReason}`, { defaultValue: '' });
      if (label) {
        return label;
      }
    }

    return randstadOrder?.errorMessage || t('interim.sync-status.reasons.generic');
  };
  // AbsoluteYou manages Dimona/contracts itself, so Shyfter's Dimona warnings do not apply to AY-managed workers.
  const isAyManaged = !!((hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || department?.ay_core) && user?.ay_sync);

  const dimonaStatus = useMemo<DimonaCoverage | 'missing' | null>(() => {
    if (
      !hasFeature(features, FeatureSlug.DIMONA) ||
      isAyManaged ||
      !shift.dimona ||
      !shift.dimonaQualify ||
      !moment(shift.startDate).isAfter(moment().subtract(8, 'months'))
    ) {
      return null;
    }

    if (dimona) {
      return dimona.coverage === 'planned' ? null : dimona.coverage;
    }

    const user = users.find((u) => u.recordId === shift.userRecordId!);
    const previousUserShiftsWithDimona = Array.from(shiftsMap.values()).filter((s) => {
      const sDimona =
        s.userRecordId === shift.userRecordId && user
          ? getCoveringDimona(scheduleDimonas || [], user.mainId!, s)
          : null;

      return (
        s.userRecordId === shift.userRecordId &&
        sDimona &&
        moment(s.startDate).day() === moment(shift.startDate).day() &&
        moment(s.endDate).isBefore(shift.startDate)
      );
    });

    if (
      previousUserShiftsWithDimona.length > 0 &&
      user?.workerType === 'FLX' &&
      user?.dimona_shyft_clocking_correction
    ) {
      return null;
    }

    return 'missing';
  }, [shift, features, shiftsMap, scheduleDimonas, users, dimona, isAyManaged]);

  return (
    <div
      className={`${className} ${position}`}
      style={{
        position,
        marginTop: hasFeature(features, FeatureSlug.DIMONA) && shift.dimona && !shift.dimonaQualify ? -2 : 0,
      }}
    >
      {isAiGenerated && !shift.approved && (
        <Tooltip overlay={<span>{t('SCHEDULE.AI.SHIFT_INDICATOR')}</span>}>
          <span className="ai-badge">✦</span>
        </Tooltip>
      )}
      {aySynced && <i className="icon-ay_icon" style={{ color: colors.ayBrand }} />}
      {department?.up_core &&
        updateProSynced &&
        (updateProFailed ? (
          <Tooltip overlay={<span>{t('schedule.shift-drawer.update-pro.not-synced')}</span>}>
            <UpdateProIcon width={'10px'} height={'10px'} backgroundColor={colors.red} />
          </Tooltip>
        ) : (
          <UpdateProIcon width={'10px'} height={'10px'} />
        ))}
      {isRandstadRelevant &&
        interimProvider &&
        (randstadErrored ? (
          <Tooltip overlay={<span>{randstadErrorLabel()}</span>}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: colors.red,
                borderRadius: 3,
                padding: 1,
              }}
            >
              {interimProvider === 'tempoteam' ? (
                <TempoTeamIcon width={'10px'} height={'10px'} />
              ) : (
                <RandstadIcon width={'10px'} height={'10px'} />
              )}
            </span>
          </Tooltip>
        ) : interimProvider === 'tempoteam' ? (
          <TempoTeamIcon width={'10px'} height={'10px'} />
        ) : (
          <RandstadIcon width={'10px'} height={'10px'} />
        ))}
      {/* Le cadenas se voit aussi quand la periode est verrouillee sans bloquer ce
          lecteur : un admin exempte corrigerait sinon un mois deja transmis sans rien
          voir. L'icone informe, le curseur dit le droit. */}
      {(shift.locked || shift.payrollPeriodLocked) && (
        <Tooltip
          overlay={
            <span>
              {shift.payrollLocked
                ? 'Période verrouillée pour la paie : aucune modification possible'
                : shift.payrollPeriodLocked
                ? 'Période verrouillée pour la paie : vous en êtes exempté, la modification reste possible'
                : t('SCHEDULE.SHIFT_VALIDATED_LOCKED', 'Shift validé : modification bloquée')}
            </span>
          }
        >
          <i className="icon-lock" />
        </Tooltip>
      )}
      {shift.homeworking && <i className="icon-home" />}
      {shift.day && <i className="icon-sun-inv" />}
      {shift.night && <i className="icon-moon-inv" />}
      {shift.checklistInstanceId && (
        <Tooltip overlay={<span>{t('SHIFTS.HAS_CHECKLIST')}</span>}>
          <Icon icon={['fas', 'list-check']} />
        </Tooltip>
      )}
      {shift.hide && (
        <Tooltip overlay={<span>{t('SHIFTS.NOT_COUNTED')}</span>}>
          <i className="icon-eye-off" style={{ color: colors.grey }} />
        </Tooltip>
      )}
      {dimonaStatus === 'missing' && (
        <Tooltip overlay={<span>{t('SHIFTS.SHIFT_MISSING_VALID_DIMONA')}</span>}>
          <i className="icon-attention" />
        </Tooltip>
      )}
      {dimonaStatus === 'partial' && (
        <Tooltip overlay={<span>{t('SHIFTS.DIMONA_PARTIALLY_COVERS_SHIFT')}</span>}>
          <i className="icon-info-circled" style={{ color: colors.orange }} />
        </Tooltip>
      )}
      {dimonaStatus === 'clocking' && (
        <Tooltip overlay={<span>{t('SHIFTS.DIMONA_ADJUSTED_TO_CLOCKING')}</span>}>
          <i className="icon-clock" style={{ color: colors.grey }} />
        </Tooltip>
      )}
      {shift.userRecordId !== null &&
        shift.shyftType == 1 &&
        hasFeature(features, FeatureSlug.DIMONA) &&
        !isAyManaged &&
        shift.dimona &&
        shift.dimonaEligible &&
        !shift.dimonaQualify &&
        !dimona && (
          <Tooltip overlay={<span>{t('SHIFTS.DIMONA_FOREIGN_USER')}</span>}>
            <i className="icon-cancel" style={{ color: '#ca9d6a' }} />
          </Tooltip>
        )}
      {position === 'relative' && (shift.count || 1) > 1 && <div className="count">{shift.count}</div>}
    </div>
  );
};

export default styled(TopIcons)`
  &.absolute {
    top: 7px;
    right: 28px;
    @media print {
      right: 9px;
    }
  }

  font-size: 11px;

  .ai-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background: linear-gradient(135deg, #8b5cf6, #ec4899);
    color: #fff;
    font-weight: 700;
    line-height: 1;
    margin-right: 1px;
  }

  i.icon-attention {
    color: ${colors.red};
  }

  .count {
    background: #d0d3dd;
    width: 20px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    color: #66676a;
    font-size: 11px;
    font-weight: bold;
    padding: 0px 12px;
    border: 1px solid white;
  }
`;

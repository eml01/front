import React, { useMemo } from 'react';
import { Alert } from 'antd';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Tag from '@/pages/app/components/Tag';
import DpaeDetailSectionsField from './DpaeDetailSectionsField';
import DpaeAnomalyCard from './DpaeAnomalyCard';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { formatDate, formatDateTime } from '../utils';

import type { DpaeAnomaly, DpaeAnomalyAppliesTo, DpaeDetail, DpaeStatus, DpaeUrgency } from '../type';

type Props = {
  dpae: DpaeDetail;
  getStatusBadge: (status: DpaeStatus) => React.ReactNode;
  getUrgencyBadge: (urgency: DpaeUrgency) => React.ReactNode;
  className?: string;
};

const DpaeDetailSections: React.FC<Props> = ({
  dpae,
  getStatusBadge,
  getUrgencyBadge,
  className,
}) => {
  const { t } = useTranslation();
  const history = useHistory();

  const employer = dpae.employer || {};
  const employee = dpae.employee || {};
  const contract = dpae.contract || {};

  const anomalies: DpaeAnomaly[] = dpae.urssaf?.anomalies ?? [];
  const { blocking, warnings } = useMemo(
    () => ({
      blocking: anomalies.filter((a) => a.severity !== 'warning'),
      warnings: anomalies.filter((a) => a.severity === 'warning'),
    }),
    [anomalies]
  );

  const validationErrors = dpae.validation?.errors ?? [];
  const validationErrorMessage = dpae.validation?.error_message ?? null;

  const showRejectionBanner = dpae.status === 'rejected' || dpae.status === 'error';
  const hasAnyError =
    anomalies.length > 0 || validationErrors.length > 0 || !!validationErrorMessage;

  const handleDeepLink = (target: { applies_to: DpaeAnomalyAppliesTo; recordId?: string }) => {
    if ((target.applies_to === 'employee' || target.applies_to === 'contract') && target.recordId) {
      history.push(`/app/team/collaborators/${target.recordId}`);
      return;
    }
    if (target.applies_to === 'department') {
      history.push('/app/settings/hr/dpae');
      return;
    }
  };

  return (
    <div className={className}>
      {showRejectionBanner && (
        <Alert
          type={dpae.status === 'rejected' ? 'error' : 'warning'}
          showIcon
          className="rejection-banner"
          message={t(`dpae.rejection-banner.${dpae.status}`)}
          description={
            hasAnyError
              ? t('dpae.rejection-banner.summary', {
                  blocking: blocking.length,
                  warnings: warnings.length,
                  defaultValue: '{{blocking}} bloquante(s), {{warnings}} avertissement(s).',
                })
              : t('dpae.rejection-banner.no-details')
          }
        />
      )}

      {anomalies.length > 0 && (
        <div className="fieldset anomalies-section">
          <div className="legend">{t('dpae.detail.anomalies')}</div>
          {blocking.length > 0 && (
            <div className="severity-group">
              <div className="severity-header severity-blocking">
                {t('dpae.errors.severity.blocking')} · {blocking.length}
              </div>
              <div className="anomaly-list">
                {blocking.map((a, i) => (
                  <DpaeAnomalyCard
                    key={`b-${i}`}
                    anomaly={a}
                    employeeRecordId={employee.record_id}
                    onDeepLink={handleDeepLink}
                  />
                ))}
              </div>
            </div>
          )}
          {warnings.length > 0 && (
            <div className="severity-group">
              <div className="severity-header severity-warning">
                {t('dpae.errors.severity.warning')} · {warnings.length}
              </div>
              <div className="anomaly-list">
                {warnings.map((a, i) => (
                  <DpaeAnomalyCard
                    key={`w-${i}`}
                    anomaly={a}
                    employeeRecordId={employee.record_id}
                    onDeepLink={handleDeepLink}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(validationErrors.length > 0 || validationErrorMessage) && (
        <div className="fieldset validation-errors">
          <div className="legend">{t('dpae.detail.validation')}</div>
          <div className="error-list">
            {validationErrors.map((err, i) => (
              <div key={`v-${i}`} className="error-item">
                {err}
              </div>
            ))}
            {validationErrorMessage && (
              <div className="error-item">{validationErrorMessage}</div>
            )}
          </div>
        </div>
      )}

      <div className="fieldset">
        <div className="legend">{t('dpae.detail.employer')}</div>
        <div className="section-grid">
          <DpaeDetailSectionsField label={t('dpae.detail.siret')} value={employer.siret} />
          <DpaeDetailSectionsField label={t('GLOBAL.NAME')} value={employer.name} />
          <DpaeDetailSectionsField label={t('GLOBAL.ADDRESS')} value={employer.address} />
          <DpaeDetailSectionsField label={t('GLOBAL.ZIP')} value={employer.zip} />
          <DpaeDetailSectionsField label={t('GLOBAL.CITY')} value={employer.city} />
          <DpaeDetailSectionsField label={t('dpae.detail.ape-code')} value={employer.ape_code} />
        </div>
      </div>

      <div className="fieldset">
        <div className="legend">{t('dpae.detail.employee')}</div>
        <div className="section-grid">
          <DpaeDetailSectionsField label={t('GLOBAL.FIRSTNAME')} value={employee.first_name} />
          <DpaeDetailSectionsField label={t('GLOBAL.LASTNAME')} value={employee.last_name} />
          <DpaeDetailSectionsField label={t('GLOBAL.BIRTH_DATE')} value={formatDate(employee.birthdate)} />
          <DpaeDetailSectionsField label={t('dpae.detail.nss')} value={employee.nss} />
          <DpaeDetailSectionsField label={t('GLOBAL.ADDRESS')} value={employee.address} />
          <DpaeDetailSectionsField label={t('GLOBAL.ZIP')} value={employee.zip} />
          <DpaeDetailSectionsField label={t('GLOBAL.CITY')} value={employee.city} />
          <DpaeDetailSectionsField label={t('GLOBAL.EMAIL')} value={employee.email} />
          <DpaeDetailSectionsField label={t('GLOBAL.PHONE')} value={employee.phone} />
        </div>
      </div>

      <div className="fieldset">
        <div className="legend">{t('dpae.detail.declaration-info')}</div>
        <div className="section-grid">
          <DpaeDetailSectionsField
            label={t('GLOBAL.START_DATE')}
            value={
              contract.start_date
                ? contract.start_time
                  ? formatDate(contract.start_date) + ' ' + contract.start_time
                  : formatDate(contract.start_date)
                : '-'
            }
          />
          <DpaeDetailSectionsField label={t('GLOBAL.END_DATE')} value={formatDate(contract.end_date)} />
          <DpaeDetailSectionsField
            label={t('dpae.columns.contract-type')}
            value={
              contract.type
                ? (t(`dpae.contract-types.${contract.type}`) as string) || contract.type
                : '-'
            }
          />
          <DpaeDetailSectionsField
            label={t('dpae.detail.hours-week')}
            value={
              contract.hours_week != null && contract.hours_week !== undefined
                ? String(contract.hours_week)
                : '-'
            }
          />
        </div>
      </div>

      <div className="fieldset">
        <div className="legend">{t('dpae.detail.tracking')}</div>
        <div className="section-grid">
          <DpaeDetailSectionsField
            label={t('dpae.columns.status')}
            value={getStatusBadge(dpae.status)}
            isNode
          />
          <DpaeDetailSectionsField
            label={t('dpae.columns.urgency')}
            value={getUrgencyBadge(dpae.tracking.urgency)}
            isNode
          />
          <DpaeDetailSectionsField
            label={t('dpae.detail.days-until-start')}
            value={String(dpae.tracking.days_until_start)}
          />
          <DpaeDetailSectionsField
            label={t('dpae.detail.can-submit')}
            value={dpae.tracking.can_submit ? t('GLOBAL.YES') : t('GLOBAL.NO')}
          />
          <DpaeDetailSectionsField
            label={t('dpae.detail.is-submitted')}
            value={dpae.tracking.is_submitted ? t('GLOBAL.YES') : t('GLOBAL.NO')}
          />
          {dpae.dpae_reference && (
            <DpaeDetailSectionsField label={t('dpae.detail.reference')} value={dpae.dpae_reference} />
          )}
          {dpae.urssaf?.retours?.retours?.map((retour, idx) => (
            <React.Fragment key={idx}>
              <DpaeDetailSectionsField
                label={t('dpae.detail.confirmation-number')}
                value={retour.id || '-'}
              />
              <DpaeDetailSectionsField
                label={t('dpae.detail.retour-status')}
                value={
                  <Tag
                    name={retour.statut}
                    background={retour.statut === 'OK' ? '#f6ffed' : '#fff2f0'}
                    color={retour.statut === 'OK' ? '#52c41a' : '#ff4d4f'}
                  />
                }
                isNode
              />
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="fieldset">
        <div className="legend">{t('dpae.detail.dates')}</div>
        <div className="section-grid">
          <DpaeDetailSectionsField label={t('dpae.detail.created-at')} value={formatDateTime(dpae.dates.created_at)} />
          <DpaeDetailSectionsField label={t('dpae.detail.validated-at')} value={formatDateTime(dpae.dates.validated_at)} />
          <DpaeDetailSectionsField label={t('dpae.detail.submitted-at')} value={formatDateTime(dpae.dates.submitted_at)} />
          <DpaeDetailSectionsField label={t('dpae.detail.accepted-at')} value={formatDateTime(dpae.dates.accepted_at)} />
          {dpae.dates.rejected_at && (
            <DpaeDetailSectionsField label={t('dpae.detail.rejected-at')} value={formatDateTime(dpae.dates.rejected_at)} />
          )}
        </div>
      </div>
    </div>
  );
};


const DpaeDetailSectionsStyled = styled(DpaeDetailSections)`
  margin: 20px 0;

  .rejection-banner {
    margin-bottom: 20px;
  }

  .section-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 12px 24px;
  }

  .fieldset {
    border: 1px solid #e8e8e8;
    position: relative;
    padding: 20px 16px 16px;
    margin: 0 0 20px 0;
    border-radius: 8px;
  }

  .fieldset.anomalies-section {
    border-color: ${colors.redLight};
    background: #fffafa;
  }

  .fieldset.validation-errors {
    border-color: ${colors.redLight};
  }

  .legend {
    padding: 0 8px;
    font-weight: 600;
    font-size: 13px;
    text-transform: uppercase;
    width: max-content;
    color: ${colors.green};
    position: absolute;
    top: 0;
    left: 12px;
    transform: translateY(-50%);
    margin: 0;
    background: #fff;
  }

  .fieldset.anomalies-section .legend,
  .fieldset.validation-errors .legend {
    color: ${colors.red};
  }

  .severity-group + .severity-group {
    margin-top: 16px;
  }

  .severity-header {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 4px 8px;
    border-radius: 4px;
    margin-bottom: 8px;
    display: inline-block;
  }

  .severity-header.severity-blocking {
    background: ${colors.redLight};
    color: ${colors.red};
  }

  .severity-header.severity-warning {
    background: ${colors.orangeLight};
    color: ${colors.orange};
  }

  .anomaly-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .error-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .error-item {
    color: ${colors.red};
  }
`;

export default DpaeDetailSectionsStyled;

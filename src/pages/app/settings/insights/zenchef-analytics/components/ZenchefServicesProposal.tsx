import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { Alert, Button, Popconfirm, Spin, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useApplyZenchefServices, useReloadActiveDepartment, useZenchefServices } from '../hooks';
import { ZenchefServicePeriod } from '../types';

interface Props {
  className?: string;
  /** Accent color of the buttons (the integration color in the install modal). */
  accent?: string;
}

/**
 * The Zenchef services (lunch, dinner...) as the department's service periods
 * for the planning service view. The install creates them when the department
 * has none and switches the service view on; this shows the result, or offers
 * to replace existing periods (with a warning). Shown right after the Zenchef
 * install and on the covers analytics.
 */
const ZenchefServicesProposal: React.FC<Props> = ({ className, accent }) => {
  const { t } = useTranslation();
  const { services, loading, isError } = useZenchefServices();
  const { applyServices, isApplying } = useApplyZenchefServices();
  const [dismissed, setDismissed] = useState(false);
  const [applied, setApplied] = useState(false);
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const reloadActiveDepartment = useReloadActiveDepartment();

  // The service view was switched on server side: reload the department so the
  // planning shows the "Services" view without a page refresh.
  const serviceViewStale =
    !!services?.service_view_enabled && !activeDepartment?.scheduleParams?.schedule_views?.includes('services');
  useEffect(() => {
    if (serviceViewStale) {
      reloadActiveDepartment();
    }
  }, [serviceViewStale, reloadActiveDepartment]);

  if (loading) {
    return <Spin />;
  }

  if (isError || !services || services.zenchef.length === 0 || dismissed) {
    return null;
  }

  const hasExisting = services.existing.length > 0;
  const alreadySynced = hasExisting && sameServices(services.zenchef, services.existing);

  const apply = () =>
    applyServices(services.zenchef, {
      onSuccess: () => {
        setApplied(true);
        message.success(t('ZENCHEF.SERVICES.APPLIED'));
      },
      onError: () => message.error(t('ZENCHEF.SERVICES.APPLY_ERROR')),
    });

  if (applied || alreadySynced) {
    return (
      <Alert
        className={className}
        type="success"
        showIcon
        message={t('ZENCHEF.SERVICES.IN_SYNC')}
        description={
          <>
            <ServiceList services={services.zenchef} />
            {services.service_view_enabled && t('ZENCHEF.SERVICES.VIEW_ENABLED')}
          </>
        }
      />
    );
  }

  const buttonStyle = accent ? { background: accent, borderColor: accent } : undefined;

  return (
    <div className={className}>
      <div className="zs-title">{t('ZENCHEF.SERVICES.TITLE')}</div>
      <p className="zs-desc">{hasExisting ? t('ZENCHEF.SERVICES.REPLACE_DESC') : t('ZENCHEF.SERVICES.CREATE_DESC')}</p>
      <div className="zs-columns">
        <div>
          <div className="zs-label">{t('ZENCHEF.SERVICES.FROM_ZENCHEF')}</div>
          <ServiceList services={services.zenchef} />
        </div>
        {hasExisting && (
          <div>
            <div className="zs-label">{t('ZENCHEF.SERVICES.CURRENT')}</div>
            <ServiceList services={services.existing} />
          </div>
        )}
      </div>
      <p className="zs-hint">{t('ZENCHEF.SERVICES.END_HINT')}</p>
      {hasExisting && (
        <Alert
          className="zs-warning"
          type="warning"
          showIcon
          message={t('ZENCHEF.SERVICES.REPLACE_WARNING_TITLE', { count: services.existing.length })}
          description={t('ZENCHEF.SERVICES.REPLACE_WARNING')}
        />
      )}
      <div className="zs-actions">
        {hasExisting ? (
          <Popconfirm title={t('ZENCHEF.SERVICES.REPLACE_CONFIRM')} onConfirm={apply}>
            <Button type="primary" loading={isApplying} style={buttonStyle}>
              {t('ZENCHEF.SERVICES.REPLACE')}
            </Button>
          </Popconfirm>
        ) : (
          <Button type="primary" loading={isApplying} style={buttonStyle} onClick={apply}>
            {t('ZENCHEF.SERVICES.CREATE')}
          </Button>
        )}
        <Button type="text" onClick={() => setDismissed(true)}>
          {hasExisting ? t('ZENCHEF.SERVICES.KEEP_MINE') : t('ZENCHEF.SERVICES.LATER')}
        </Button>
      </div>
    </div>
  );
};

const ServiceList: React.FC<{ services: ZenchefServicePeriod[] }> = ({ services }) => (
  <ul className="zs-list">
    {services.map((service) => (
      <li key={`${service.name}_${service.start}`}>
        <strong>{service.name}</strong> {service.start}-{service.end}
      </li>
    ))}
  </ul>
);

const sameServices = (a: ZenchefServicePeriod[], b: ZenchefServicePeriod[]): boolean =>
  a.length === b.length &&
  a.every(
    (service, index) =>
      service.name === b[index].name && service.start === b[index].start && service.end === b[index].end,
  );

const ZenchefServicesProposalStyled = styled(ZenchefServicesProposal)`
  text-align: left;
  width: 100%;

  .zs-title {
    font-weight: 600;
    margin-bottom: 4px;
  }

  .zs-desc,
  .zs-hint {
    color: ${colors.grey};
    margin-bottom: 8px;
  }

  .zs-hint {
    font-size: 12px;
  }

  .zs-columns {
    display: flex;
    flex-wrap: wrap;
    gap: 32px;
  }

  .zs-label {
    font-size: 12px;
    color: ${colors.grey};
    text-transform: uppercase;
  }

  .zs-list {
    list-style: none;
    padding: 0;
    margin: 4px 0 8px;
  }

  .zs-warning {
    margin-bottom: 12px;
  }

  .zs-actions {
    display: flex;
    gap: 8px;
  }
`;

export default ZenchefServicesProposalStyled;

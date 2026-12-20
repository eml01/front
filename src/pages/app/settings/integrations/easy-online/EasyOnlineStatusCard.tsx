import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Alert, Button, message, Tag } from 'antd';
import moment from 'moment-timezone';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { EasyOnlineState, EasyOnlineStatus, EasyOnlineSyncRun, syncEasyOnline } from './api';
import { secretariatName } from './installed';

const STATES: Record<
  EasyOnlineState,
  { labelKey: string; color: string; hintKey?: string; alert?: 'info' | 'error' }
> = {
  notInstalled: { labelKey: 'EASY_ONLINE.STATE.NOT_INSTALLED', color: 'default' },
  // already usable (absence codes, exports): only the automatic sync waits on the secretariat
  awaitingActivation: {
    labelKey: 'EASY_ONLINE.STATE.AWAITING_ACTIVATION',
    color: 'green',
    hintKey: 'EASY_ONLINE.AWAITING_HINT',
    alert: 'info',
  },
  rejected: {
    labelKey: 'EASY_ONLINE.STATE.REJECTED',
    color: 'red',
    hintKey: 'EASY_ONLINE.REJECTED_HINT',
    alert: 'error',
  },
  expired: {
    labelKey: 'EASY_ONLINE.STATE.EXPIRED',
    color: 'orange',
    hintKey: 'EASY_ONLINE.EXPIRED_HINT',
    alert: 'info',
  },
  active: { labelKey: 'EASY_ONLINE.STATE.ACTIVE', color: 'green' },
};

interface Props {
  className?: string;
  status: EasyOnlineStatus;
}

/**
 * An installed secretariat tile's status, in its panel: whether the secretariat
 * has activated it, when each direction last ran, the imported people awaiting
 * approval and the colleagues whose changes are held back — each a link to
 * their profile, whose secretariat tab says what to correct.
 */
const EasyOnlineStatusCard: React.FC<Props> = ({ className, status }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [syncing, setSyncing] = useState(false);

  const state = STATES[status.state];
  const timezone = activeDepartment?.timezone || 'Europe/Brussels';
  const when = (iso: string | null | undefined) =>
    iso ? moment(iso).tz(timezone).format('DD/MM/YYYY HH:mm') : t('EASY_ONLINE.NEVER');
  const run = (last: EasyOnlineSyncRun | null | undefined) => {
    if (!last) return t('EASY_ONLINE.NEVER');
    if (last.status === 'failed') return `${when(last.startedAt)} · ${t('EASY_ONLINE.RUN_FAILED')}`;
    return when(last.finishedAt || last.startedAt);
  };
  const counts = status.lastImport?.counts;
  const title = t('EASY_ONLINE.TITLE', { secretariat: secretariatName(status.secretariat) });

  const onSync = () => {
    setSyncing(true);
    syncEasyOnline()
      .then(() => message.success(t('EASY_ONLINE.SYNC_STARTED')))
      .catch(handleError)
      .finally(() => setSyncing(false));
  };

  return (
    <section className={className} aria-label={title}>
      <div className="card-head">
        <h4>{title}</h4>
        <Tag color={state.color}>{t(state.labelKey)}</Tag>
      </div>
      {state.hintKey && (
        <Alert
          type={state.alert}
          showIcon
          message={`${t(state.hintKey)}${status.rejectionReason ? ` (${status.rejectionReason})` : ''}`}
        />
      )}
      {status.state === 'active' && (
        <>
          <dl>
            <dt>{t('EASY_ONLINE.EMPLOYER_NUMBER')}</dt>
            <dd>{status.employerNumber || '-'}</dd>
            <dt>{t('EASY_ONLINE.LAST_IMPORT')}</dt>
            <dd>
              {run(status.lastImport)}
              {counts && (
                <span className="counts">
                  {t('EASY_ONLINE.IMPORT_COUNTS', {
                    created: counts.created || 0,
                    linked: counts.linked || 0,
                    updated: counts.updated || 0,
                  })}
                </span>
              )}
            </dd>
            <dt>{t('EASY_ONLINE.LAST_PUSH')}</dt>
            <dd>{run(status.lastPush)}</dd>
          </dl>
          {status.pendingApprovalCount > 0 && (
            <Alert
              type="info"
              showIcon
              message={
                <Link to="/app/team/pending-collaborators">
                  {t('EASY_ONLINE.PENDING_APPROVAL', { count: status.pendingApprovalCount })}
                </Link>
              }
            />
          )}
          {status.failedEmployees.length > 0 && (
            <Alert
              type="warning"
              showIcon
              message={t('EASY_ONLINE.FAILED_TITLE')}
              description={
                <ul>
                  {status.failedEmployees.map((employee) => (
                    <li key={employee.recordId}>
                      <Link to={`/app/team/collaborators/${employee.recordId}`}>
                        {[employee.firstName, employee.lastName].filter(Boolean).join(' ') || employee.recordId}
                      </Link>
                    </li>
                  ))}
                </ul>
              }
            />
          )}
          <Button className="sync-btn" loading={syncing} onClick={onSync}>
            <i className="icon-arrows-cw" /> {t('EASY_ONLINE.SYNC_NOW')}
          </Button>
        </>
      )}
    </section>
  );
};

export default styled(EasyOnlineStatusCard)`
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid #e2e6ef;
  border-radius: 12px;
  padding: 16px;

  .card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    h4 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
    }
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 24px;
    margin: 0;
    font-size: 13px;

    dt {
      color: #7f8894;
    }
    dd {
      margin: 0;
    }
    .counts {
      display: block;
      font-size: 11px;
      color: #9ca3af;
    }
  }

  ul {
    margin: 0;
    padding-left: 18px;
  }

  .sync-btn {
    align-self: flex-start;
  }
`;

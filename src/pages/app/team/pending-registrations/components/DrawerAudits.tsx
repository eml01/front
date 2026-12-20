import React, { useEffect, useMemo, useState } from 'react';
import moment, { Moment } from 'moment';
import { Button, DatePicker, Drawer, Spin, Timeline } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { usePendingRegistrationAudits } from '../hooks';
import { V4PendingRegistration, V4PendingRegistrationAuditChange } from '../types';
import { AUDIT_FIELD_LABEL_KEYS, eventToI18nKey, formatAuditValue, humanizeKey, visibleAuditEntries } from '../utils';

type Props = {
  className?: string;
  registration: V4PendingRegistration | null;
  onClose: () => void;
};

const DrawerAudits: React.FC<Props> = ({ className, registration, onClose }) => {
  const { t } = useTranslation();
  const { users } = useAppState();
  const [range, setRange] = useState<[Moment, Moment] | null>(null);

  useEffect(() => {
    setRange(null);
  }, [registration]);

  const filters = useMemo(
    () => ({
      from: range && range[0] ? range[0].format('YYYY-MM-DD') : undefined,
      to: range && range[1] ? range[1].format('YYYY-MM-DD') : undefined,
    }),
    [range],
  );

  const { audits, loading, loadMore, hasMore, loadingMore } = usePendingRegistrationAudits(
    registration?.hash,
    filters,
  );

  const fieldLabel = (key: string) =>
    AUDIT_FIELD_LABEL_KEYS[key]
      ? t(AUDIT_FIELD_LABEL_KEYS[key])
      : t(`pending-registrations.audits.meta.${key.replace(/_/g, '-')}`, { defaultValue: humanizeKey(key) });

  const fieldValue = (key: string, value: unknown): string => {
    if (/_record_id$/.test(key)) {
      const user = users.find((user) => String(user.recordId) === String(value));
      return user?.displayName || t('pending-registrations.audits.unknown-user');
    }
    return formatAuditValue(value);
  };

  return (
    <Drawer
      className={className}
      visible={!!registration}
      onClose={onClose}
      title={`${t('pending-registrations.audits.title')}${registration ? ` - ${registration.name}` : ''}`}
      width={480}
    >
      <div className="filters">
        <DatePicker.RangePicker
          className="range-filter"
          value={range}
          onChange={(values) => setRange(values as [Moment, Moment] | null)}
          format="DD-MM-YYYY"
        />
      </div>
      {loading ? (
        <div className="loading">
          <Spin />
        </div>
      ) : audits.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">
            <Icon icon={['fas', 'clock-rotate-left']} />
          </div>
          <p className="empty-title">{t('pending-registrations.audits.empty-title')}</p>
          <p className="empty-description">
            {range
              ? t('pending-registrations.audits.empty-filtered-description')
              : t('pending-registrations.audits.empty-description')}
          </p>
        </div>
      ) : (
        <>
          <Timeline>
            {audits.map((audit, index) => {
              const changes = visibleAuditEntries(audit.changes) as [string, V4PendingRegistrationAuditChange][];
              const metaEntries = visibleAuditEntries(audit.meta);
              const oldEntry = metaEntries.find(([key]) => key === 'old');
              const newEntry = metaEntries.find(([key]) => key === 'new');
              const metaOldNew = oldEntry && newEntry ? { old: oldEntry[1], new: newEntry[1] } : null;
              const plainMeta = metaOldNew
                ? metaEntries.filter(([key]) => key !== 'old' && key !== 'new')
                : metaEntries;
              return (
                <Timeline.Item key={audit.id !== undefined ? audit.id : index}>
                  <p className="event">{t(eventToI18nKey(audit.event), { defaultValue: audit.event })}</p>
                  <p className="author">
                    {audit.author || t('pending-registrations.audits.system')} ·{' '}
                    {moment.utc(audit.created_at).local().format('DD-MM-YYYY HH:mm')}
                  </p>
                  {changes.length > 0 && (
                    <ul className="changes">
                      {changes.map(([field, change]) => (
                        <li key={field}>
                          <span className="field">{fieldLabel(field)}</span>:{' '}
                          <span className="value old">{fieldValue(field, change.old)}</span>
                          <span className="arrow">→</span>
                          <span className="value new">{fieldValue(field, change.new)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {(metaOldNew || plainMeta.length > 0) && (
                    <ul className="changes">
                      {metaOldNew && (
                        <li>
                          <span className="value old">{formatAuditValue(metaOldNew.old)}</span>
                          <span className="arrow">→</span>
                          <span className="value new">{formatAuditValue(metaOldNew.new)}</span>
                        </li>
                      )}
                      {plainMeta.map(([key, value]) => (
                        <li key={key}>
                          <span className="field">{fieldLabel(key)}</span>: {fieldValue(key, value)}
                        </li>
                      ))}
                    </ul>
                  )}
                </Timeline.Item>
              );
            })}
          </Timeline>
          {hasMore && (
            <Button block onClick={() => loadMore()} loading={loadingMore}>
              {t('pending-registrations.audits.load-more')}
            </Button>
          )}
        </>
      )}
    </Drawer>
  );
};

export default styled(DrawerAudits)`
  .ant-drawer-body {
    margin-bottom: 0;
  }

  .filters {
    display: flex;
    gap: 10px;
    padding: 10px;
    background-color: #f7f8fb;
    border-radius: 8px;
    margin-bottom: 20px;

    .range-filter {
      flex: 1;
      min-width: 0;
    }
  }

  .loading {
    display: flex;
    justify-content: center;
    padding: 30px 0;
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 50px 20px;

    .empty-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background-color: #f7f8fb;
      color: ${colors.grey};
      font-size: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 15px;
    }

    .empty-title {
      margin: 0;
      font-weight: 600;
    }

    .empty-description {
      margin: 5px 0 0;
      font-size: 12px;
      color: ${colors.grey};
    }
  }

  .event {
    margin: 0;
    font-weight: 600;
  }

  .author {
    margin: 0;
    font-size: 12px;
    color: ${colors.grey};
  }

  .changes {
    margin: 5px 0 0;
    padding-left: 15px;
    font-size: 12px;
    list-style: none;

    li {
      line-height: 24px;
    }

    .field {
      font-weight: 600;
    }

    .value {
      padding: 1px 6px;
      border-radius: 4px;

      &.old {
        background-color: ${colors.redLight};
      }

      &.new {
        background-color: ${colors.greenLight};
      }
    }

    .arrow {
      margin: 0 6px;
      color: ${colors.grey};
    }
  }
`;

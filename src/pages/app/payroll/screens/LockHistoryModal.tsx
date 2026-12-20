import { handleError } from '@/utils';
import { faLock, faLockOpen, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Modal } from 'antd';
import { TFunction } from 'i18next';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { LockEntry, getLockHistory } from '../api/locks';
import { Pill, Spinner } from '../components/ui';
import { payrollTokens } from '../styles/tokens';

/**
 * Historique complet des verrouillages du departement.
 *
 * La table est en append-only cote base : rien n'est efface, donc cet ecran est
 * la trace d'une reouverture apres transmission, l'incident qu'on doit pouvoir
 * retrouver. Large et scrollable, parce qu'un departement verrouille deux fois
 * par mois pendant des annees.
 */

const Shell = styled.div`
  ${payrollTokens};
  display: flex;
  flex-direction: column;
  max-height: 76vh;
`;

const Header = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 24px 26px 16px;

  .titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .title {
    font-size: 18px;
    font-weight: 600;
  }

  .subtitle {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .close {
    flex: none;
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 8px;
    background: none;
    color: var(--fg-2);
    font-size: 14px;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
      color: var(--fg-1);
    }
  }
`;

const Scroller = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0 26px 22px;

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    position: sticky;
    top: 0;
    background: #fff;
    padding: 9px 10px;
    border-bottom: 1px solid var(--border-1);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
    text-align: left;
    white-space: nowrap;
  }

  td {
    padding: 10px;
    border-bottom: 1px solid var(--border-1);
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-1);
    vertical-align: top;
  }

  td.nowrap {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  td.reason {
    color: var(--fg-2);
  }

  tr.unlock td {
    background: #fffaf3;
  }
`;

const State = styled.div`
  padding: 40px 12px 50px;
  text-align: center;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
`;

const SCOPE_KEYS: Record<string, string> = {
  planning: 'payroll.lock-history.scope-planning',
  clocking: 'payroll.lock-history.scope-clocking',
};
const GRANULARITY_KEYS: Record<string, string> = {
  month: 'payroll.lock-history.granularity-month',
  week: 'payroll.lock-history.granularity-week',
  day: 'payroll.lock-history.granularity-day',
  shift: 'payroll.lock-history.granularity-shift',
};
const SOURCE_KEYS: Record<string, string> = {
  manual: 'payroll.lock-history.source-manual',
  closing: 'payroll.lock-history.source-closing',
  export: 'payroll.lock-history.source-export',
};

/** Les dates de verrou sont des jours, l'heure de l'action est un instant. */
const range = (t: TFunction, entry: LockEntry) =>
  entry.startDate === entry.endDate
    ? moment(entry.startDate).format('DD/MM/YYYY')
    : t('payroll.lock-history.range', {
        from: moment(entry.startDate).format('DD/MM/YYYY'),
        to: moment(entry.endDate).format('DD/MM/YYYY'),
      });

const at = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
};

interface Props {
  open: boolean;
  onClose: () => void;
}

const LockHistoryModal: React.FC<Props> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<LockEntry[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);

    getLockHistory()
      .then((rows) => {
        if (!cancelled) setEntries(rows);
      })
      .catch((error) => {
        if (!cancelled) setEntries([]);
        handleError(error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Modal
      visible={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      destroyOnClose
      width={960}
      bodyStyle={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}
    >
      <Shell>
        <Header>
          <div className="titles">
            <span className="title">{t('payroll.lock-history.title')}</span>
            <span className="subtitle">{t('payroll.lock-history.subtitle')}</span>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label={t('payroll.close')}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </Header>

        {loading && entries === null ? (
          <State>
            <Spinner size={24} />
          </State>
        ) : !entries || entries.length === 0 ? (
          <State>{t('payroll.lock-history.empty')}</State>
        ) : (
          <Scroller>
            <table>
              <thead>
                <tr>
                  <th>{t('payroll.lock-history.col-action')}</th>
                  <th>{t('payroll.lock-history.col-scope')}</th>
                  <th>{t('payroll.lock-history.col-period')}</th>
                  <th>{t('payroll.lock-history.col-granularity')}</th>
                  <th>{t('payroll.lock-history.col-source')}</th>
                  <th>{t('payroll.lock-history.col-reason')}</th>
                  <th>{t('payroll.lock-history.col-by')}</th>
                  <th>{t('payroll.lock-history.col-when')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className={entry.effect}>
                    <td className="nowrap">
                      <Pill tone={entry.effect === 'lock' ? 'success' : 'warning'}>
                        <FontAwesomeIcon icon={entry.effect === 'lock' ? faLock : faLockOpen} style={{ fontSize: 9 }} />
                        {entry.effect === 'lock' ? t('payroll.lock-history.lock') : t('payroll.lock-history.unlock')}
                      </Pill>
                    </td>
                    <td className="nowrap">{SCOPE_KEYS[entry.scope] ? t(SCOPE_KEYS[entry.scope]) : entry.scope}</td>
                    <td className="nowrap">{range(t, entry)}</td>
                    <td className="nowrap">
                      {GRANULARITY_KEYS[entry.granularity]
                        ? t(GRANULARITY_KEYS[entry.granularity])
                        : entry.granularity}
                      {entry.shiftId ? ` #${entry.shiftId}` : ''}
                    </td>
                    <td className="nowrap">{SOURCE_KEYS[entry.source] ? t(SOURCE_KEYS[entry.source]) : entry.source}</td>
                    <td className="reason">{entry.reason ?? '—'}</td>
                    <td className="nowrap">{entry.author ?? '—'}</td>
                    <td className="nowrap">{at(entry.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroller>
        )}
      </Shell>
    </Modal>
  );
};

export default LockHistoryModal;

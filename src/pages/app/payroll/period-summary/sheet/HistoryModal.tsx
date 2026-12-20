import { getTimesheetHistory } from '@/pages/app/reports/hr-sheets/api/timesheets';
import { PeriodType, TimesheetHistoryEntry } from '@/pages/app/reports/hr-sheets/types';
import { IHrSheet } from '@/types/reports/timesheets/sheet.model';
import { handleError } from '@/utils';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Modal, Spin } from 'antd';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { payrollTokens } from '../../styles/tokens';
import { SheetFormat, formatSheetHours } from './model';

/**
 * Historique des modifications manuelles de la fiche.
 *
 * hr_timesheet_updates garde une ligne par cellule modifiee a la main, mise a
 * jour sur place : on montre donc l'etat actuel de chaque cellule touchee avec
 * son dernier auteur, pas un journal avant/apres.
 */

const Shell = styled.div`
  ${payrollTokens};
  display: flex;
  flex-direction: column;
  max-height: 78vh;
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

const Table = styled.div`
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
    padding: 8px 10px;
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
    padding: 9px 10px;
    border-bottom: 1px solid var(--border-1);
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-1);
    white-space: nowrap;
  }

  th.num,
  td.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  td.value {
    font-weight: 600;
  }

  td.author {
    white-space: normal;
  }

  .code {
    display: inline-block;
    min-width: 46px;
    padding: 3px 8px;
    border-radius: 7px;
    background: var(--shy-grey-100);
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
`;

const State = styled.div`
  padding: 34px 12px 44px;
  text-align: center;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
`;

/**
 * moment est cale sur UTC dans l'app : l'heure de modification passe par Date
 * pour rester a l'heure locale du navigateur.
 */
const formatModifiedAt = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
};

interface Props {
  open: boolean;
  sheet: IHrSheet;
  userRecordId: string;
  month: string;
  periodType: PeriodType;
  format: SheetFormat;
  monthLabel: string;
  onClose: () => void;
}

const HistoryModal: React.FC<Props> = ({
  open,
  sheet,
  userRecordId,
  month,
  periodType,
  format,
  monthLabel,
  onClose,
}) => {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<TimesheetHistoryEntry[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    getTimesheetHistory(userRecordId, { month, periodType })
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
  }, [open, userRecordId, month, periodType]);

  /** Le libelle du code vient de la fiche : l'API ne renvoie que le code. */
  const labelOf = useMemo(() => {
    const codes = sheet.CODES ?? [];
    return (code: string) => {
      const found =
        codes.find((element) => String(element.id) === String(code)) ??
        codes.find(
          (element) => /^\d+$/.test(String(element.id)) && /^\d+$/.test(code) && Number(element.id) === Number(code),
        );
      return found?.name ?? '';
    };
  }, [sheet.CODES]);

  return (
    <Modal
      visible={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      destroyOnClose
      width={720}
      bodyStyle={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}
    >
      <Shell>
        <Header>
          <div className="titles">
            <span className="title">{t('payroll.sheet-history.title')}</span>
            <span className="subtitle">
              {sheet.user.name} · {monthLabel} · {t('payroll.sheet-history.subtitle')}
            </span>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label={t('payroll.close')}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </Header>

        {loading && entries === null ? (
          <State>
            <Spin />
          </State>
        ) : !entries || entries.length === 0 ? (
          <State>{t('payroll.sheet-history.empty')}</State>
        ) : (
          <Table>
            <table>
              <thead>
                <tr>
                  <th>{t('payroll.sheet-history.col-day')}</th>
                  <th>{t('payroll.sheet-history.col-code')}</th>
                  <th className="num">{t('payroll.sheet-history.col-value')}</th>
                  <th>{t('payroll.sheet-history.col-base')}</th>
                  <th>{t('payroll.sheet-history.col-when')}</th>
                  <th>{t('payroll.sheet-history.col-by')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{moment(entry.date).format('ddd DD/MM')}</td>
                    <td>
                      <span className="code">{entry.code}</span>
                      {labelOf(entry.code) ? ` ${labelOf(entry.code)}` : ''}
                    </td>
                    <td className="num value">{formatSheetHours(entry.value, format)}</td>
                    <td>{entry.viewMode === 'CLOCKIN' ? t('payroll.sheet-history.clocked') : t('payroll.sheet-history.planned')}</td>
                    <td>{entry.modifiedAt ? formatModifiedAt(entry.modifiedAt) : '—'}</td>
                    <td className="author">{entry.author ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Table>
        )}
      </Shell>
    </Modal>
  );
};

export default HistoryModal;

import { faFileCode, faFileExcel } from '@fortawesome/free-regular-svg-icons';
import { faCheck, faLock, faLockOpen, faPaperPlane, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Modal, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ClosingState, getClosingState } from '../api/closing';
import {
  closingRequiredEstablishments,
  generateExport,
  isAlreadyRunning,
  isClosingRequired,
  isNothingValidated,
} from '../api/export';
import { GroupDepartmentState, GroupPayrollState, dossierKey, getGroupState } from '../api/group';
import { payrollTokens } from '../styles/tokens';
import { Spinner } from './ui';

/**
 * Le lancement d'un export.
 *
 * Toute la configuration vit ici : la page ne montre que l'etat courant et
 * l'historique. La boite dit ce qui part (le dossier employeur, la periode, les
 * deux fichiers) et laisse choisir la seule chose qui se choisit vraiment, le
 * perimetre : quels etablissements du groupe entrent dans le fichier.
 *
 * Un etablissement dont le mois n'est pas cloture n'est pas selectionnable quand
 * le compte exige la cloture : le back refuserait de toute facon.
 */

/** Nombre de mois proposes dans le selecteur de periode. */
const PERIOD_CHOICES = 14;

/**
 * L'extension du fichier partenaire, quand elle est connue.
 *
 * Elle depend du secretariat social et ne vit nulle part en base : plutot que
 * d'afficher une extension inventee, on ne montre que celles dont on est sur.
 */
const PARTNER_EXTENSION: Record<string, string> = {
  acerta: '.txt',
  eblox: '.imp',
  'sd worx': '.imp',
};

const partnerExtension = (partner: string | null): string | null =>
  partner ? PARTNER_EXTENSION[partner.trim().toLowerCase()] ?? null : null;

const Shell = styled.div`
  /* Une modale antd vit dans un portail sur <body>, hors du chrome de la paie :
     sans les tokens ici, chaque var(--...) tombe et le design s'efface. */
  ${payrollTokens};

  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 120px);
  background: #f4f6fa;
  color: var(--fg-1);

  .head {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 26px;
    background: #fff;
    border-bottom: 1px solid var(--border-1);
  }

  .head .titles {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1;
    min-width: 0;
  }

  .head .title {
    font-size: 17px;
    font-weight: 600;
  }

  .head .sub {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .head .close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border: none;
    border-radius: 999px;
    background: none;
    color: var(--fg-2);
    font-size: 14px;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
    }
  }

  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 24px 26px;
  }

  .columns {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    gap: 20px;
    align-items: start;
  }

  /* Un seul etablissement : la colonne de droite n'aurait rien a montrer. */
  .columns.single {
    grid-template-columns: 1fr;
  }

  .panel {
    background: #fff;
    border: 1px solid var(--border-1);
    border-radius: 16px;
    overflow: hidden;
  }

  .panel.padded {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .overline {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
  }

  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .field .label {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .field .readonly {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    background: var(--shy-grey-50);
    border: 1px solid var(--border-1);
  }

  .field .readonly span {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .field .note {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-3);
  }

  .period {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  select {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding: 0 14px;
    border: 1px solid var(--border-2);
    border-radius: 12px;
    background: #fff;
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-1);
    font-family: inherit;
    cursor: pointer;
  }

  .state {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: 600;
    flex: none;
    white-space: nowrap;
    background: var(--shy-green-light);
    color: var(--shy-green-dark);
  }

  .state.open {
    background: #fff6f5;
    color: var(--status-red);
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 20px;
    border-top: 1px solid var(--border-1);
  }

  .block > .label {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .format {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 16px;
    border-radius: 12px;
    background: var(--shy-grey-50);
    border: 1px solid var(--border-1);
  }

  .format .texts {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-width: 0;
  }

  .format .name {
    font-size: 13px;
    font-weight: 600;
  }

  .format .why {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .format .ext {
    font-size: 11px;
    font-weight: 600;
    color: var(--fg-2);
    flex: none;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1px;
    background: var(--border-1);
    border: 1px solid var(--border-1);
    border-radius: 12px;
    overflow: hidden;
  }

  .tile {
    background: #fff;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .tile .label {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
  }

  .tile .value {
    font-size: 18px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .tile .value.warn {
    color: var(--status-orange);
  }

  .hint {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    line-height: 1.5;
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-1);
  }

  .pick-all {
    border: none;
    background: none;
    padding: 0;
    font-size: 11px;
    font-weight: 600;
    color: var(--shy-green-dark);
    cursor: pointer;
    white-space: nowrap;
    font-family: inherit;

    &:hover {
      text-decoration: underline;
    }
  }

  .venue {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 11px 20px;
    border: none;
    border-bottom: 1px solid var(--shy-grey-150);
    background: #fff;
    text-align: left;
    cursor: pointer;
    font-family: inherit;
  }

  /* Mois ouvert sous controle stricte : la ligne n'est pas un choix. */
  .venue.locked {
    background: var(--shy-grey-50);
    cursor: default;
  }

  .venue:last-of-type {
    border-bottom: none;
  }

  .box {
    width: 19px;
    height: 19px;
    flex: none;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    border: 1px solid var(--border-2);
    background: var(--shy-grey-50);
    color: var(--shy-grey-900);
  }

  .box.on {
    background: var(--accent);
    border-color: var(--accent);
  }

  .venue .who {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
  }

  .venue .name {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-1);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .venue.locked .name {
    color: var(--fg-2);
  }

  .tag {
    flex: none;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--shy-grey-100);
    font-size: 10px;
    font-weight: 600;
    color: var(--fg-2);
  }

  .venue .count {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
    font-variant-numeric: tabular-nums;
    flex: none;
    white-space: nowrap;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    flex: none;
    white-space: nowrap;
    background: var(--shy-green-light);
    color: var(--shy-green-dark);
  }

  .badge.open {
    background: #fff8e8;
    color: var(--status-orange);
  }

  .venues-foot {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 20px;
    border-top: 1px solid var(--border-1);
    background: var(--shy-grey-50);
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .venues-foot .left {
    flex: 1;
  }

  .venues-foot strong {
    font-weight: 600;
    color: var(--fg-1);
  }

  .venues-foot .right {
    font-size: 11px;
    white-space: nowrap;
  }

  .batches {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .batch {
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid transparent;
    background: var(--shy-green-light);
    color: var(--shy-green-dark);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
  }

  .batch.on {
    border-color: var(--shy-green-dark);
  }

  .foot {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 26px;
    background: #fff;
    border-top: 1px solid var(--border-1);
  }

  .foot .recap {
    flex: 1;
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
    line-height: 1.5;
  }

  .foot .recap strong {
    font-weight: 600;
    color: var(--fg-1);
  }

  button.action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    height: 44px;
    padding: 0 22px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    flex: none;
    font-family: inherit;
    transition: background 0.15s ease;
    border: 1px solid var(--border-2);
    background: #fff;
    color: var(--fg-1);

    &:hover {
      background: var(--shy-grey-50);
    }
  }

  button.action.primary {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--shy-grey-900);
    box-shadow: 0 8px 24px rgba(34, 239, 132, 0.3);

    &:hover {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }
  }

  button.action:disabled {
    border-color: var(--shy-grey-150);
    background: var(--shy-grey-150);
    color: var(--shy-grey-400);
    box-shadow: none;
    cursor: not-allowed;
  }

  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 60px;
  }
`;

interface Props {
  open: boolean;
  /** Y-m de depart : le mois affiche par l'ecran appelant. */
  month: string;
  onClose: () => void;
  /** Recoit la periode reellement lancee : celle de la popup, pas celle de l'ecran. */
  onLaunched: (period: string) => void;
  /** L'ecran appelant suit la periode choisie ici, quand il sait le faire. */
  onMonthChange?: (month: string) => void;
}

const ExportLaunchModal: React.FC<Props> = ({ open, month, onClose, onLaunched, onMonthChange }) => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState(month);
  const [group, setGroup] = useState<GroupPayrollState | null>(null);
  const [closing, setClosing] = useState<ClosingState | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [batchId, setBatchId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [launching, setLaunching] = useState(false);

  /** Chaque ouverture repart du mois de l'ecran. */
  useEffect(() => {
    if (open) {
      setPeriod(month);
    }
  }, [open, month]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    let mounted = true;
    setLoading(true);
    setBatchId(null);

    Promise.all([getGroupState(period).catch(() => null), getClosingState(period).catch(() => null)])
      .then(([groupState, closingState]) => {
        if (!mounted) return;
        setGroup(groupState);
        setClosing(closingState);

        /**
         * Un etablissement non cloture ne peut pas entrer dans le fichier quand le
         * compte l'exige : il ne doit donc pas arriver pre-coche. Sinon on part de la
         * selection enregistree dans les parametres, ou du seul etablissement courant.
         */
        const eligible = (groupState?.departments ?? []).filter(
          (department) => !closingState?.strictClosing || department.closedAt,
        );
        const current = eligible
          .filter((department) => department.departmentId === groupState?.currentDepartmentId)
          .map((department) => department.departmentId);
        const configured = groupState?.multiDepartmentExport
          ? eligible.filter((department) => department.exportedTogether).map((department) => department.departmentId)
          : [];
        setPicked(configured.length > 0 ? configured : current);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [open, period]);

  const departments = group?.departments ?? [];
  /**
   * Le perimetre ne se choisit que si le compte exporte plusieurs etablissements
   * ensemble : sinon l'export porte celui d'ou il part, et la colonne de droite
   * n'aurait rien a decider.
   */
  const multi = departments.length > 1 && Boolean(group?.multiDepartmentExport);
  const strict = Boolean(closing?.strictClosing);
  const selectable = (department: GroupDepartmentState): boolean => !strict || Boolean(department.closedAt);
  const lockedOut = departments.filter((department) => !selectable(department));
  const chosen = departments.filter((department) => picked.includes(department.departmentId));
  const dossiers = new Set(chosen.map(dossierKey)).size;

  const currentDepartment = departments.find((department) => department.departmentId === group?.currentDepartmentId);
  const partner = closing?.partnerName ?? currentDepartment?.partnerName ?? null;
  const dossier = closing?.partnerRef ?? currentDepartment?.partnerRef ?? null;
  const extension = partnerExtension(partner);
  const closedHere = Boolean(closing?.closedAt);

  /** Ce que la selection represente : ce qui part, et ce qui reste au vestiaire. */
  const venues = multi ? chosen.length : 1;
  const sent = chosen.reduce((total, department) => total + department.validated, 0);
  const unvalidated = chosen.reduce(
    (total, department) => total + Math.max(0, department.employees - department.validated),
    0,
  );

  const closedBatches = (closing?.batches ?? []).filter((batch) => batch.closedAt);
  const selectedBatch = batchId === null ? null : closedBatches.find((batch) => batch.id === batchId) ?? null;

  /** Rien de cloturable : le bouton ne peut qu'echouer, le back refuse (422). */
  const anyClosable = multi ? departments.some((department) => department.closedAt) : closedHere;
  const blocked = strict && !anyClosable;
  const nothingPicked = multi && picked.length === 0;

  const periods = Array.from({ length: PERIOD_CHOICES }, (ignored, index) =>
    moment().subtract(index, 'month').format('YYYY-MM'),
  );

  const changePeriod = (next: string) => {
    setPeriod(next);
    onMonthChange?.(next);
  };

  const toggle = (department: GroupDepartmentState) => {
    if (!selectable(department)) {
      return;
    }

    setPicked((current) =>
      current.includes(department.departmentId)
        ? current.filter((id) => id !== department.departmentId)
        : [...current, department.departmentId],
    );
  };

  const pickAll = () => setPicked(departments.filter(selectable).map((department) => department.departmentId));

  const launch = async () => {
    if (nothingPicked) {
      message.warning(t('payroll.launch.warn-pick-venue'));

      return;
    }

    setLaunching(true);

    try {
      await generateExport(`${period}-01`, batchId, multi ? picked : undefined);
      message.success(t('payroll.launch.launched'));
      onLaunched(period);
      onClose();
    } catch (error) {
      message.error(
        isAlreadyRunning(error)
          ? t('payroll.launch.error-running')
          : isClosingRequired(error)
          ? t('payroll.launch.error-closing-required', {
              names: closingRequiredEstablishments(error).join(', '),
            })
          : isNothingValidated(error)
          ? t('payroll.launch.error-nothing')
          : t('payroll.launch.error-launch'),
      );
    } finally {
      setLaunching(false);
    }
  };

  return (
    // `visible`, pas `open` : antd est en 4.20 ici, ou `open` n'existe pas encore et
    // la boite ne s'affichait donc jamais.
    <Modal
      visible={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      destroyOnClose
      width={1180}
      bodyStyle={{ padding: 0, borderRadius: 18, overflow: 'hidden' }}
    >
      <Shell>
        <div className="head">
          <div className="titles">
            <span className="title">{t('payroll.launch.title')}</span>
            <span className="sub">
              {[
                partner ?? t('payroll.launch.no-partner'),
                dossier ? t('payroll.launch.dossier', { ref: dossier }) : null,
                moment(period, 'YYYY-MM').format('MMMM YYYY'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label={t('payroll.close')}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {loading ? (
          <div className="loading">
            <Spinner />
          </div>
        ) : (
          <>
            <div className="body">
              <div className={multi ? 'columns' : 'columns single'}>
                <div className="panel padded">
                  <div className="overline">{t('payroll.launch.settings-overline')}</div>

                  <div className="fields">
                    <div className="field">
                      <span className="label">{t('payroll.launch.partner-field')}</span>
                      <div className="readonly">
                        <span>{partner ?? t('payroll.launch.not-configured')}</span>
                        <FontAwesomeIcon icon={faLock} style={{ fontSize: 10, color: 'var(--shy-grey-300)' }} />
                      </div>
                      <span className="note">{t('payroll.launch.partner-note')}</span>
                    </div>
                    <div className="field">
                      <span className="label">{t('payroll.launch.dossier-field')}</span>
                      <div className="readonly">
                        <span>{dossier ?? '—'}</span>
                        <FontAwesomeIcon icon={faLock} style={{ fontSize: 10, color: 'var(--shy-grey-300)' }} />
                      </div>
                      <span className="note">{t('payroll.launch.partner-note')}</span>
                    </div>
                  </div>

                  <div className="field">
                    <span className="label">{t('payroll.launch.period-label')}</span>
                    <div className="period">
                      <select value={period} onChange={(event) => changePeriod(event.target.value)}>
                        {periods.map((value) => (
                          <option key={value} value={value}>
                            {moment(value, 'YYYY-MM').format('MMMM YYYY')}
                          </option>
                        ))}
                      </select>
                      <span className={closedHere ? 'state' : 'state open'}>
                        <FontAwesomeIcon icon={closedHere ? faLock : faLockOpen} style={{ fontSize: 10 }} />
                        {closedHere ? t('payroll.launch.closed-here') : t('payroll.launch.not-closed')}
                      </span>
                    </div>
                  </div>

                  {/* Un lot cloture s'envoie seul : les etudiants d'abord, les fixes
                      ensuite. Le choix est ici, avec le reste de la configuration. */}
                  {closedBatches.length > 0 && (
                    <div className="block">
                      <span className="label">{t('payroll.launch.what-label')}</span>
                      <div className="batches">
                        <button
                          type="button"
                          className={batchId === null ? 'batch on' : 'batch'}
                          onClick={() => setBatchId(null)}
                        >
                          {t('payroll.launch.all-validated')}
                        </button>
                        {closedBatches.map((batch) => (
                          <button
                            key={batch.id}
                            type="button"
                            className={batchId === batch.id ? 'batch on' : 'batch'}
                            onClick={() => setBatchId(batch.id)}
                          >
                            {batch.name} · {batch.recordIds.length}
                            {batch.exportedAt ? ` · ${t('payroll.launch.already-exported')}` : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="block">
                    <span className="label">{t('payroll.launch.format-label')}</span>
                    <div className="format">
                      <FontAwesomeIcon icon={faFileExcel} style={{ fontSize: 13, color: 'var(--fg-2)' }} />
                      <div className="texts">
                        <span className="name">Excel</span>
                        <span className="why">{t('payroll.launch.excel-why')}</span>
                      </div>
                      <span className="ext">.xlsx</span>
                      <FontAwesomeIcon icon={faLock} style={{ fontSize: 10, color: 'var(--shy-grey-300)' }} />
                    </div>
                    <div className="format">
                      <FontAwesomeIcon icon={faFileCode} style={{ fontSize: 13, color: 'var(--fg-2)' }} />
                      <div className="texts">
                        <span className="name">
                          {t('payroll.launch.partner-format', {
                            partner: partner ?? t('payroll.launch.partner-default'),
                          })}
                        </span>
                        <span className="why">
                          {partner
                            ? t('payroll.launch.partner-why', {
                                suffix: dossier ? t('payroll.launch.partner-why-dossier', { ref: dossier }) : '',
                              })
                            : t('payroll.launch.no-partner-why')}
                        </span>
                      </div>
                      {extension && <span className="ext">{extension}</span>}
                      <FontAwesomeIcon icon={faLock} style={{ fontSize: 10, color: 'var(--shy-grey-300)' }} />
                    </div>
                  </div>

                  <div className="block">
                    <span className="label">{t('payroll.launch.summary')}</span>
                    <div className="tiles">
                      <div className="tile">
                        <span className="label">
                          {t(
                            venues > 1
                              ? 'payroll.launch.tile-establishments-many'
                              : 'payroll.launch.tile-establishments-one',
                          )}
                        </span>
                        <span className="value">{venues}</span>
                      </div>
                      <div className="tile">
                        <span className="label">
                          {t(sent > 1 ? 'payroll.launch.tile-sent-many' : 'payroll.launch.tile-sent-one')}
                        </span>
                        <span className="value">{sent}</span>
                      </div>
                      <div className="tile">
                        <span className="label">
                          {t(
                            unvalidated > 1
                              ? 'payroll.launch.tile-unvalidated-many'
                              : 'payroll.launch.tile-unvalidated-one',
                          )}
                        </span>
                        <span className={unvalidated > 0 ? 'value warn' : 'value'}>{unvalidated}</span>
                      </div>
                    </div>
                    {unvalidated > 0 && (
                      <span className="hint">
                        {t(
                          unvalidated === 1 ? 'payroll.launch.unvalidated-one' : 'payroll.launch.unvalidated-many',
                          { count: unvalidated },
                        )}
                      </span>
                    )}
                    {dossiers > 1 && (
                      <span className="hint" style={{ color: 'var(--status-orange)' }}>
                        {t('payroll.launch.many-dossiers', { count: dossiers })}
                      </span>
                    )}
                  </div>
                </div>

                {multi && (
                  <div className="panel">
                    <div className="panel-head">
                      <div className="overline">{t('payroll.launch.group-venues')}</div>
                      <button type="button" className="pick-all" onClick={pickAll}>
                        {t('payroll.launch.select-all')}
                      </button>
                    </div>

                    {departments.map((department) => {
                      const locked = !selectable(department);
                      const on = picked.includes(department.departmentId);

                      return (
                        <button
                          type="button"
                          key={department.departmentId}
                          className={locked ? 'venue locked' : 'venue'}
                          onClick={() => toggle(department)}
                          title={locked ? t('payroll.launch.locked-tooltip') : undefined}
                        >
                          <span className={on ? 'box on' : 'box'}>{on && <FontAwesomeIcon icon={faCheck} />}</span>
                          <span className="who">
                            <span className="name">{department.name}</span>
                            {department.current && <span className="tag">{t('payroll.launch.here')}</span>}
                          </span>
                          <span className="count">
                            {department.employees === 0
                              ? t('payroll.launch.no-activity')
                              : t('payroll.launch.validated-of', {
                                  validated: department.validated,
                                  total: department.employees,
                                })}
                          </span>
                          <span className={department.closedAt ? 'badge' : 'badge open'}>
                            <FontAwesomeIcon icon={department.closedAt ? faLock : faLockOpen} style={{ fontSize: 9 }} />
                            {department.closedAt ? t('payroll.launch.closed') : t('payroll.launch.open')}
                          </span>
                        </button>
                      );
                    })}

                    <div className="venues-foot">
                      <span className="left">
                        <strong>
                          {t(chosen.length > 1 ? 'payroll.launch.picked-many' : 'payroll.launch.picked-one', {
                            count: chosen.length,
                          })}
                        </strong>{' '}
                        ·{' '}
                        {t(sent > 1 ? 'payroll.launch.validated-many' : 'payroll.launch.validated-one', {
                          count: sent,
                        })}
                      </span>
                      {lockedOut.length > 0 && (
                        <span className="right">
                          {t(
                            lockedOut.length > 1 ? 'payroll.launch.still-open-many' : 'payroll.launch.still-open-one',
                            { count: lockedOut.length },
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="foot">
              <span className="recap">
                {blocked ? (
                  <>
                    {t('payroll.launch.blocked', { month: moment(period, 'YYYY-MM').format('MMMM YYYY') })}
                  </>
                ) : (
                  <>
                    <strong>
                      {multi
                        ? t(chosen.length > 1 ? 'payroll.launch.venues-many' : 'payroll.launch.venues-one', {
                            count: chosen.length,
                          })
                        : ''}
                      {t(sent > 1 ? 'payroll.launch.recap-sheets-many' : 'payroll.launch.recap-sheets-one', {
                        count: sent,
                      })}
                    </strong>{' '}
                    {t(sent > 1 ? 'payroll.launch.will-send-many' : 'payroll.launch.will-send-one')}
                    {partner ? t('payroll.launch.to-partner', { partner }) : ''}
                    {selectedBatch ? t('payroll.launch.for-batch', { name: selectedBatch.name }) : ''}.
                    {unvalidated > 0
                      ? t(unvalidated > 1 ? 'payroll.launch.excluded-many' : 'payroll.launch.excluded-one', {
                          count: unvalidated,
                        })
                      : ''}
                  </>
                )}
              </span>
              <button type="button" className="action" onClick={onClose}>
                {t('payroll.launch.cancel')}
              </button>
              <button
                type="button"
                className="action primary"
                onClick={launch}
                disabled={launching || blocked || nothingPicked}
              >
                <FontAwesomeIcon icon={faPaperPlane} spin={launching} style={{ fontSize: 11 }} />
                {launching ? t('payroll.launch.launching') : t('payroll.launch.generate')}
              </button>
            </div>
          </>
        )}
      </Shell>
    </Modal>
  );
};

export default ExportLaunchModal;

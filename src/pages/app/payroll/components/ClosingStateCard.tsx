import { faLock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/**
 * L'etat de la cloture, en un bloc.
 *
 * Le verdict, ce qu'il reste a corriger, et le geste qui cloture : trois choses
 * qu'un gestionnaire lit ensemble, pas a trois endroits de l'ecran. L'anneau
 * compte les controles passes, la phrase compte les corrections qui restent.
 */

const Shell = styled.div`
  padding: 22px 24px;
  border-radius: 16px;
  background: var(--shy-green-dark);
  color: #fff;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .overline {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.62);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 18px;
  }

  .title {
    font-family: var(--font-display);
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.15;
  }

  .sub {
    font-size: 12px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.72);
  }

  .note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 11px;
    font-weight: 300;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.62);
  }

  button.close {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    height: 46px;
    border-radius: 999px;
    border: none;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    background: var(--accent);
    color: var(--shy-grey-900);

    &:disabled {
      background: rgba(255, 255, 255, 0.12);
      color: rgba(255, 255, 255, 0.45);
      cursor: not-allowed;
    }
  }
`;

const Ring = styled.div<{ ratio: number; tone: 'ok' | 'warn' }>`
  width: 58px;
  height: 58px;
  flex: none;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  /* Un anneau plutot qu'une barre : la proportion se lit sans echelle. */
  background: ${({ ratio, tone }) =>
    `conic-gradient(${tone === 'ok' ? 'var(--accent)' : '#f0a33c'} ${Math.round(
      ratio * 360,
    )}deg, rgba(255,255,255,0.16) 0deg)`};

  span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 999px;
    background: var(--shy-green-dark);
  }
`;

interface Props {
  /** Controles evalues, et ceux qui passent. */
  passed: number;
  total: number;
  /** Anomalies restantes, toutes personnes confondues. */
  corrections: number;
  closed: boolean;
  closedLabel?: string;
  blocking: number;
  busy: boolean;
  /** Le lot affiche, quand l'ecran en montre un. */
  batchName?: string | null;
  /**
   * La personne qui lit cloture, ou prepare seulement.
   *
   * Un preparateur voit l'anneau et le decompte comme tout le monde : c'est ce
   * qu'il vient verifier. Il ne voit pas le bouton, remplace par la phrase qui dit
   * a qui revient la cloture - un bouton absent se lit sinon comme une panne.
   */
  canClose: boolean;
  onClose: () => void;
}

const ClosingStateCard: React.FC<Props> = ({
  passed,
  total,
  corrections,
  closed,
  closedLabel,
  blocking,
  busy,
  batchName,
  canClose,
  onClose,
}) => {
  const { t } = useTranslation();
  const ratio = total > 0 ? passed / total : 1;
  const title = closed
    ? closedLabel ?? t('payroll.state-card.closed')
    : blocking > 0
    ? t('payroll.state-card.not-closable')
    : t('payroll.state-card.ready');

  return (
    <Shell>
      <span className="overline">
        {t('payroll.state-card.heading')}
        {batchName ? ` · ${t('payroll.state-card.batch-label', { name: batchName })}` : ''}
      </span>

      <div className="head">
        <Ring ratio={ratio} tone={blocking > 0 && !closed ? 'warn' : 'ok'}>
          <span>
            {passed}/{total}
          </span>
        </Ring>
        <div>
          <div className="title">{title}</div>
          <div className="sub">
            {closed
              ? t('payroll.state-card.closed-note')
              : corrections > 0
              ? t(
                  corrections === 1
                    ? 'payroll.state-card.corrections-remaining-one'
                    : 'payroll.state-card.corrections-remaining',
                  { count: corrections },
                )
              : t('payroll.state-card.nothing-to-fix')}
          </div>
        </div>
      </div>

      {!closed && canClose && (
        <button type="button" className="close" onClick={onClose} disabled={blocking > 0 || busy}>
          <FontAwesomeIcon icon={faLock} style={{ fontSize: 12 }} />
          {batchName ? t('payroll.state-card.close-batch') : t('payroll.state-card.close-month')}
        </button>
      )}

      <div className="note">
        <span>{canClose ? t('payroll.state-card.note') : t('payroll.state-card.preparer-note')}</span>
      </div>
    </Shell>
  );
};

export default ClosingStateCard;

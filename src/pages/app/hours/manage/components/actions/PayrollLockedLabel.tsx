import { Tooltip } from 'antd';
import React from 'react';
import { PAYROLL_LOCK_TOOLTIP } from '../../hooks/usePayrollLock';

interface Props {
  /** L'icone habituelle de l'action, gardee pour ne pas deplacer le libelle. */
  icon: string;
  children: React.ReactNode;
}

/**
 * Libelle d'une action du menu que le verrou de paie interdit : meme texte, un
 * cadenas au bout, et l'explication au survol. L'element porte `disabled`, c'est
 * lui qui donne le gris.
 */
const PayrollLockedLabel: React.FC<Props> = ({ icon, children }) => (
  <Tooltip overlay={PAYROLL_LOCK_TOOLTIP}>
    <span>
      <i className={icon} /> {children} <i className="icon-lock" style={{ marginLeft: 4 }} />
    </span>
  </Tooltip>
);

export default PayrollLockedLabel;

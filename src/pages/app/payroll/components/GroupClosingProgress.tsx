import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { GroupDepartmentState } from '../api/group';
import { Card, CardHead, Overline } from './ui';

/**
 * L'avancement de chaque etablissement du fichier partage.
 *
 * Quand la paie de plusieurs etablissements part dans un seul fichier, clôturer
 * ici sans savoir ou en sont les autres revient a transmettre un fichier
 * incomplet : cette liste dit lesquels sont prets et lesquels retiennent le mois.
 */

const Row = styled.div`
  padding: 12px 20px;
  border-top: 1px solid var(--border-1);

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    /* La colonne de droite est etroite : le compteur passe sous le nom plutot que
       d'ecraser un nom d'etablissement. */
    flex-wrap: wrap;
  }

  .name {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-1);
  }

  .count {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .state {
    font-size: 11px;
    font-weight: 600;
    margin-top: 4px;
  }
`;

const Bar = styled.div`
  height: 6px;
  border-radius: 999px;
  background: var(--shy-grey-150);
  overflow: hidden;
  margin-top: 8px;
`;

const Fill = styled.div<{ width: number; tone: 'ready' | 'blocked' | 'partial' }>`
  height: 100%;
  width: ${({ width }) => Math.min(100, Math.max(0, width))}%;
  border-radius: 999px;
  background: ${({ tone }) =>
    tone === 'ready' ? 'var(--accent)' : tone === 'partial' ? 'var(--status-orange)' : 'var(--status-red)'};
`;

interface Props {
  departments: GroupDepartmentState[];
  currentDepartmentId: number;
}

const GroupClosingProgress: React.FC<Props> = ({ departments, currentDepartmentId }) => {
  const { t } = useTranslation();
  if (departments.length < 2) {
    return null;
  }

  const ready = departments.filter(
    (department) => department.employees > 0 && department.validated >= department.employees,
  ).length;

  return (
    <Card>
      <CardHead>
        <Overline>{t('payroll.group.heading')}</Overline>
        <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
          {t(ready > 1 ? 'payroll.group.ready-many' : 'payroll.group.ready-one', {
            ready,
            total: departments.length,
          })}
        </span>
      </CardHead>

      {departments.map((department) => {
        const ratio = department.employees > 0 ? (department.validated / department.employees) * 100 : 100;
        const isReady = department.employees === 0 || department.validated >= department.employees;
        const tone = isReady ? 'ready' : department.validated > 0 ? 'partial' : 'blocked';

        return (
          <Row key={department.departmentId}>
            <div className="head">
              <span className="name">
                {department.name}
                {department.departmentId === currentDepartmentId ? ` · ${t('payroll.group.here')}` : ''}
              </span>
              <span className="count">
                {department.employees === 0
                  ? t('payroll.group.no-activity')
                  : t('payroll.group.validated', {
                      validated: department.validated,
                      total: department.employees,
                    })}
              </span>
            </div>
            <Bar>
              <Fill width={ratio} tone={tone} />
            </Bar>
            <div
              className="state"
              style={{
                color: isReady
                  ? 'var(--shy-green-dark)'
                  : tone === 'partial'
                  ? 'var(--status-orange)'
                  : 'var(--status-red)',
              }}
            >
              {department.closedAt
                ? t('payroll.group.closed')
                : isReady
                ? t('payroll.group.dept-ready')
                : t('payroll.group.blocked')}
            </div>
          </Row>
        );
      })}
    </Card>
  );
};

export default GroupClosingProgress;

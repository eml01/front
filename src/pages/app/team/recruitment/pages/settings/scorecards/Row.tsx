import Icon from '@/components/icon/Icon';
import { ScorecardCriterion } from '@/pages/app/team/recruitment/types';
import { ConfirmDelete, IconAction } from '@/pages/app/team/recruitment/components';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import rc from '@/pages/app/team/recruitment/styles/tokens';

export type RowProps = {
  criterion: ScorecardCriterion;
  onEdit: () => void;
  onRemove: () => void;
};

const DragHandle = SortableHandle(() => <Icon icon={['fas', 'bars']} className="drag-handle" />);

const Row: React.FC<RowProps> = ({ criterion, onEdit, onRemove }) => {
  const { t } = useTranslation('recruitment');
  return (
    <RowStyled>
      <DragHandle />
      <span className="row-body">
        <div className="row-name">{criterion.name}</div>
        {criterion.description && <div className="row-description">{criterion.description}</div>}
      </span>
      <IconAction title={t('COMMON.EDIT')} icon={<Icon icon={['far', 'pen-to-square']} />} onClick={onEdit} />
      <ConfirmDelete onConfirm={onRemove}>
        <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
      </ConfirmDelete>
    </RowStyled>
  );
};

const RowStyled = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border: 1px solid ${rc.line};
  border-radius: 14px;
  background: ${rc.surface};

  .drag-handle {
    color: ${rc.textFaint};
    cursor: grab;
    font-size: 14px;
  }

  .row-body {
    flex: 1;
  }

  .row-name {
    font-size: 14px;
    font-weight: 600;
    color: ${rc.text};
  }

  .row-description {
    font-size: 12px;
    color: ${rc.textMuted};
  }
`;

export default Row;

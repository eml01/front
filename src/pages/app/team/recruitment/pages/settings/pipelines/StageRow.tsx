import Icon from '@/components/icon/Icon';
import { PipelineStage } from '@/pages/app/team/recruitment/types';
import { Chip, ConfirmDelete, IconAction } from '@/pages/app/team/recruitment/components';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import rc from '@/pages/app/team/recruitment/styles/tokens';

export type RowProps = {
  stage: PipelineStage;
  /** The auto-entry stage cannot move: no drag handle. */
  pinned?: boolean;
  /** Standard stages cannot be deleted: no trash action. */
  locked?: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

const DragHandle = SortableHandle(() => <Icon icon={['fas', 'bars']} className="drag-handle" />);

const StageRow: React.FC<RowProps> = ({ stage, pinned, locked, onEdit, onRemove }) => {
  const { t } = useTranslation('recruitment');
  return (
    <StageRowStyled>
      {pinned ? <span className="drag-spacer" /> : <DragHandle />}
      <span className="stage-color-dot" style={{ background: stage.color }} />
      <span className="stage-name">{stage.name}</span>
      {stage.isDefault && <Chip tone="accent">{t('SETTINGS.PIPELINES.AUTO_ENTRY')}</Chip>}
      <IconAction title={t('COMMON.EDIT')} icon={<Icon icon={['far', 'pen-to-square']} />} onClick={onEdit} />
      {!locked && (
        <ConfirmDelete okText={t('SETTINGS.PIPELINES.REMOVE_STAGE')} onConfirm={onRemove}>
          <IconAction title={t('SETTINGS.PIPELINES.REMOVE_STAGE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
        </ConfirmDelete>
      )}
    </StageRowStyled>
  );
};

const StageRowStyled = styled.div`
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

  .drag-spacer {
    width: 14px;
    flex: none;
  }

  .stage-color-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }

  .stage-name {
    flex: 1;
    font-size: 14px;
    font-weight: 600;
    color: ${rc.text};
  }
`;

export default StageRow;

import Icon from '@/components/icon/Icon';
import { PipelineStage } from '@/pages/app/team/recruitment/types';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { StageWritePayload } from '@/pages/app/team/recruitment/types/pipelines';
import {
  useCreateStage,
  useDeleteStage,
  usePipeline,
  usePipelines,
  useReorderStages,
  useUpdateStage,
} from '@/pages/app/team/recruitment/hooks/usePipelines';
import { EmptyState } from '@/pages/app/team/recruitment/components';
import { Alert, Button, Spin, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import styled from 'styled-components';
import colors from '@/styles/colors';
import StageModal from './StageModal';
import StageRow, { RowProps } from './StageRow';

const SortableStage = SortableElement((props: RowProps) => <StageRow {...props} />);
const SortableList = SortableContainer(({ children }: { children: React.ReactNode }) => (
  <div className={'pipelines-wrapper'}>{children}</div>
));

const PipelinesPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');

  const { data: pipelines, isLoading: listLoading, isError: listError } = usePipelines();
  const [pipelineId, setPipelineId] = useState<string | undefined>();

  useEffect(() => {
    if (!pipelineId && pipelines && pipelines.length) {
      const def = pipelines.find((p) => p.isDefault) ?? pipelines[0];
      setPipelineId(def.id);
    }
  }, [pipelines, pipelineId]);

  const { data: pipeline, isLoading: detailLoading, isError: detailError } = usePipeline(pipelineId);
  const create = useCreateStage(pipelineId);
  const update = useUpdateStage(pipelineId);
  const remove = useDeleteStage(pipelineId);
  const reorder = useReorderStages(pipelineId);

  const [stages, setStages] = useState<PipelineStage[]>([]);
  useEffect(() => {
    setStages(pipeline?.stages ?? []);
  }, [pipeline]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PipelineStage | null>(null);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (stage: PipelineStage) => {
    setEditing(stage);
    setModalOpen(true);
  };

  const submitStage = (payload: StageWritePayload, stageId: string | undefined, callbacks: MutationCallbacks) => {
    if (stageId) update.mutate({ id: stageId, payload }, callbacks);
    else create.mutate(payload, callbacks);
  };

  const removeStage = (id: string) => {
    remove.mutate(id, { onError: () => message.error(t('COMMON.DELETE_ERROR')) });
  };

  const onSortEnd = ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
    // The auto-entry stage is pinned first: nothing lands above it.
    if (stages[0]?.isDefault && newIndex === 0) newIndex = 1;
    if (oldIndex === newIndex) return;
    const previous = stages;
    const next = arrayMove(stages, oldIndex, newIndex);
    setStages(next);
    reorder.mutate(
      next.map((s) => s.id),
      {
        onError: () => {
          setStages(previous);
          message.error(t('COMMON.REORDER_ERROR'));
        },
      },
    );
  };

  if (listLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (listError || detailError) {
    return (
      <div className={className}>
        <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </div>
    );
  }

  const hasPipelines = !!pipelines && pipelines.length > 0;

  return (
    <div className={className}>
      <div className="header-bar">
        <div className="header-left" />
        <div className="header-actions">
          <Button type="primary" icon={<Icon icon={['fas', 'plus']} />} onClick={openCreate} disabled={!pipelineId}>
            {t('SETTINGS.PIPELINES.ADD_STAGE')}
          </Button>
        </div>
      </div>

      {!hasPipelines ? (
        <EmptyState icon={['far', 'rectangle-list']} title={t('EMPTY.PIPELINES.TITLE')} description={t('EMPTY.PIPELINES.DESC')} />
      ) : detailLoading ? (
        <Spin className="centered-spin" />
      ) : stages.length === 0 ? (
        <EmptyState icon={['far', 'rectangle-list']} title={t('EMPTY.STAGES.TITLE')} description={t('EMPTY.STAGES.DESC')} />
      ) : (
        <SortableList useDragHandle onSortEnd={onSortEnd} helperClass="recruitment-stage-dragging">
          {stages.map((stage, index) => (
            <SortableStage
              key={stage.id}
              index={index}
              stage={stage}
              disabled={stage.isDefault}
              pinned={stage.isDefault}
              locked={stage.isDefault || (!!stage.type && stage.type !== 'none')}
              onEdit={() => openEdit(stage)}
              onRemove={() => removeStage(stage.id)}
            />
          ))}
        </SortableList>
      )}

      <StageModal
        visible={modalOpen}
        stage={editing}
        nextOrder={stages.length}
        submitting={create.isLoading || update.isLoading}
        onSubmit={submitStage}
        onClose={() => setModalOpen(false)}
      />

    </div>
  );
};

const PipelinesPageStyled = styled(PipelinesPage)`
  .header-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    gap: 12px;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .header-actions {
    display: flex;
    gap: 8px;
  }

  .pipeline-select {
    min-width: 220px;

    .ant-select {
      width: 100%;
    }
  }

  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .error-alert {
    margin-top: 16px;
  }

  /* Each stage is its own card, so the list sits straight on the page canvas
     rather than nesting white on white. */
  .pipelines-wrapper {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
`;

export default PipelinesPageStyled;

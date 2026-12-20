import Icon from '@/components/icon/Icon';
import { ScorecardCriterion } from '@/pages/app/team/recruitment/types';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { CriterionWritePayload } from '@/pages/app/team/recruitment/types/scorecardCriteria';
import {
  useCreateCriterion,
  useDeleteCriterion,
  useReorderCriteria,
  useScorecardCriteria,
  useUpdateCriterion,
} from '@/pages/app/team/recruitment/hooks/useScorecardCriteria';
import {
  EmptyState,
  HelpExample,
  HelpQuestion,
  HelpText,
  Panel,
} from '@/pages/app/team/recruitment/components';
import { Alert, Button, Popover, Spin, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import styled from 'styled-components';
import colors from '@/styles/colors';
import CriterionModal from './CriterionModal';
import Row, { RowProps } from './Row';

const SortableRow = SortableElement((props: RowProps) => <Row {...props} />);
const SortableList = SortableContainer(({ children }: { children: React.ReactNode }) => (
  <div className="criteria-wrapper">{children}</div>
));

const ScorecardsPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const { data, isLoading, isError } = useScorecardCriteria();
  const createCriterion = useCreateCriterion();
  const updateCriterion = useUpdateCriterion();
  const removeCriterion = useDeleteCriterion();
  const reorderCriteria = useReorderCriteria();
  const EXAMPLE_CRITERIA: { key: string; score: number }[] = [
    { key: 'HELP_EX_FRIENDLY', score: 5 },
    { key: 'HELP_EX_CALM', score: 4 },
    { key: 'HELP_EX_TEAM', score: 4 },
    { key: 'HELP_EX_WEEKEND', score: 3 },
  ];

  const [criteria, setCriteria] = useState<ScorecardCriterion[]>([]);
  useEffect(() => setCriteria(data ?? []), [data]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScorecardCriterion | null>(null);
  const onError = () => message.error(t('COMMON.DELETE_ERROR'));

  const submit = (payload: CriterionWritePayload, id: string | undefined, callbacks: MutationCallbacks) => {
    if (id) updateCriterion.mutate({ id, payload }, callbacks);
    else createCriterion.mutate(payload, callbacks);
  };

  const onSortEnd = ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
    if (oldIndex === newIndex) return;
    const previous = criteria;
    const next = arrayMove(criteria, oldIndex, newIndex);
    setCriteria(next);
    reorderCriteria.mutate(
      next.map((c) => c.id),
      {
        onError: () => {
          setCriteria(previous);
          message.error(t('COMMON.REORDER_ERROR'));
        },
      },
    );
  };

  const helpContent = (
    <HelpPopoverContent>
      <HelpText>{t('SETTINGS.SCORECARDS.HELP_BODY')}</HelpText>
      <HelpExample caption={t('SETTINGS.SCORECARDS.HELP_EXAMPLE_INTRO')}>
        {EXAMPLE_CRITERIA.map((e) => (
          <div className="example-row" key={e.key}>
            <span className="example-label">{t(`SETTINGS.SCORECARDS.${e.key}`)}</span>
            <span className="stars">
              {[1, 2, 3, 4, 5].map((n) =>
                n <= e.score ? (
                  <Icon icon={['fas', 'star']} className="star-on" key={n} />
                ) : (
                  <Icon icon={['far', 'star']} className="star-off" key={n} />
                ),
              )}
            </span>
          </div>
        ))}
        <div className="overall-row">
          <span className="overall-label">{t('SETTINGS.SCORECARDS.HELP_OVERALL_LABEL')}</span>
          <span className="recommendation-badge">{t('RECOMMENDATION.STRONG_YES')} 👍</span>
        </div>
      </HelpExample>
      <HelpQuestion question={t('SETTINGS.SCORECARDS.HELP_Q_WHERE')}>
        {t('SETTINGS.SCORECARDS.HELP_A_WHERE')}
      </HelpQuestion>
      <HelpQuestion question={t('SETTINGS.SCORECARDS.HELP_Q_WHY')}>
        {t('SETTINGS.SCORECARDS.HELP_A_WHY')}
      </HelpQuestion>
    </HelpPopoverContent>
  );

  return (
    <div className={className}>
      <div className="page-header">
        <Popover trigger="hover" placement="bottomLeft" content={helpContent}>
          <div className="scorecard-info">
            <Icon icon={['fas', 'star']} color={colors.green} size={'sm'} className={'icon-wrapper'} />
            {t('SETTINGS.SCORECARDS.HELP_TITLE')}
          </div>
        </Popover>
        <Button
          type="primary"
          icon={<Icon icon={['fas', 'plus']} />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          {t('SETTINGS.SCORECARDS.ADD_CRITERION')}
        </Button>
      </div>

      {isError && <Alert className="load-error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Panel padding="8px 20px 12px">
        {isLoading ? (
          <Spin className="centered-spin" />
        ) : criteria.length === 0 ? (
          <EmptyState fill icon={['far', 'star']} title={t('EMPTY.SCORECARDS.TITLE')} description={t('EMPTY.SCORECARDS.DESC')} />
        ) : (
          <SortableList useDragHandle onSortEnd={onSortEnd} helperClass="recruitment-criterion-dragging">
            {criteria.map((criterion, index) => (
              <SortableRow
                key={criterion.id}
                index={index}
                criterion={criterion}
                onEdit={() => {
                  setEditing(criterion);
                  setModalOpen(true);
                }}
                onRemove={() => removeCriterion.mutate(criterion.id, { onError })}
              />
            ))}
          </SortableList>
        )}
      </Panel>

      <CriterionModal
        visible={modalOpen}
        criterion={editing}
        nextOrder={criteria.length}
        submitting={createCriterion.isLoading || updateCriterion.isLoading}
        onSubmit={submit}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};

const HelpPopoverContent = styled.div`
  width: 340px;

  .intro {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0 0 14px;
  }

  .example-box {
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 12px 14px;
  }

  .example-caption {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: ${colors.grey};
    margin-bottom: 10px;
  }

  .example-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
  }

  .example-label {
    flex: 1;
    color: ${colors.blue};
    font-size: 13px;
  }

  .stars {
    display: inline-flex;
    gap: 2px;
  }

  .star-on {
    color: ${colors.green};
    font-size: 14px;
  }

  .star-off {
    color: ${colors.greyLight};
    font-size: 14px;
  }

  .overall-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid ${colors.greyLight};
  }

  .overall-label {
    flex: 1;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    color: ${colors.grey};
  }

  .recommendation-badge {
    padding: 2px 12px;
    border-radius: 12px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    font-weight: 700;
    font-size: 12px;
  }

  .question-block {
    margin-top: 14px;
  }

  .question-title {
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 4px;
  }

  .question-text {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0;
  }
`;

const ScorecardsPageStyled = styled(ScorecardsPage)`
  .criteria-wrapper {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .scorecard-info {
    display: flex;
    align-items: center;
    background: white;
    padding: 5px 10px 5px 5px;
    border-radius: 7px;
    color: ${colors.green};
    font-weight: bold;
    cursor: default;

    .icon-wrapper {
      padding: 7px 5px;
      border-radius: 5px;
      margin-right: 7px;
      background: ${colors.greenExtraLight};
    }
  }

  .load-error-alert {
    margin-bottom: 12px;
  }

  .centered-spin {
    display: block;
    margin: 24px auto;
  }
`;

export default ScorecardsPageStyled;

import React, { FC } from 'react';
import styled from 'styled-components';
import colors from '@/styles/colors';
import Icon from '@/components/icon/Icon';
import { handleError } from '@/utils';
import { client } from '@/ReactQueryProvider';
import { useTranslation } from 'react-i18next';
import { Button, Empty, message, Popconfirm, Spin, Tag, Tooltip } from 'antd';
import { CustomRule, CustomRuleVocabulary } from '../types';
import { isForbiddenError, summarizeCondition, summarizeConstraint } from '../utils';
import { useDeleteCustomRule, useUpdateCustomRule } from '../hooks';

type CustomRulesListProps = {
  className?: string;
  rules: CustomRule[];
  loading: boolean;
  vocabulary: CustomRuleVocabulary | undefined;
  onEdit: (rule: CustomRule) => void;
};

const CustomRulesList: FC<CustomRulesListProps> = ({ className, rules, loading, vocabulary, onEdit }) => {
  const { t } = useTranslation();

  const handleRuleError = (error: unknown) => {
    if (isForbiddenError(error)) {
      message.warning(t('custom-rules.errors.moved'));
      client.invalidateQueries({ queryKey: ['custom-rules'] });
      return;
    }
    handleError(error);
  };

  const { updateCustomRule } = useUpdateCustomRule(() => {}, handleRuleError);
  const { deleteCustomRule } = useDeleteCustomRule(
    () => message.success(t('custom-rules.success-delete')),
    handleRuleError,
  );

  if (loading) {
    return (
      <div className={className}>
        <div className="list-state">
          <Spin />
        </div>
      </div>
    );
  }

  if (rules.length === 0) {
    return (
      <div className={className}>
        <div className="list-state">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('custom-rules.empty')} />
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {rules.map((record) => (
        <div
          key={record.id}
          className={`rule-card${record.active ? '' : ' rule-card--inactive'}${
            record.corrupt ? ' rule-card--corrupt' : ''
          }`}
          role="button"
          tabIndex={0}
          onClick={() => onEdit(record)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEdit(record);
            }
          }}
        >
          <div className="rule-top">
            <div className="rule-line rule-header">
              <span className="rule-name">{record.name}</span>
            </div>

            <div className="rule-actions" onClick={(e) => e.stopPropagation()}>
              <Tooltip title={record.active ? t('GLOBAL.DEACTIVATE') : t('GLOBAL.ACTIVATE')}>
                <Button
                  size="small"
                  type="text"
                  onClick={() => updateCustomRule({ ruleId: record.id, payload: { active: !record.active } })}
                >
                  <Icon
                    icon={record.active ? ['fas', 'toggle-on'] : ['fas', 'toggle-off']}
                    color={record.active ? colors.green : colors.grey}
                  />
                </Button>
              </Tooltip>
              <Tooltip title={record.corrupt ? t('custom-rules.corrupt.repair') : t('GLOBAL.EDIT')}>
                <Button size="small" type="text" onClick={() => onEdit(record)}>
                  <Icon icon={['fas', record.corrupt ? 'hammer' : 'pen-to-square']} color={colors.green} />
                </Button>
              </Tooltip>
              <Popconfirm
                title={t('custom-rules.delete-confirmation')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
                onConfirm={() => deleteCustomRule(record.id)}
              >
                <Tooltip title={t('GLOBAL.DELETE')}>
                  <Button size="small" danger type="text">
                    <Icon icon={['fas', 'trash-can']} />
                  </Button>
                </Tooltip>
              </Popconfirm>
            </div>
          </div>

          {record.corrupt || !record.clauses?.length ? (
            <div className="rule-line corrupt-notice">
              <Icon icon={['fas', 'triangle-exclamation']} color={colors.orange} />
              <span>{t('custom-rules.corrupt.notice')}</span>
            </div>
          ) : (
            record.clauses.map((clause, index) => (
              <React.Fragment key={`clause_${index}`}>
                {index > 0 && (
                  <div className="clause-and-row">
                    <span className="and-chip">{t('custom-rules.clauses.and')}</span>
                  </div>
                )}
                <div className="rule-line clause-line">
                  <span className="rule-line-label">{t('custom-rules.list.when')}</span>
                  <Tag className="when-tag">{summarizeCondition(clause.condition, vocabulary, t)}</Tag>
                  <span className="rule-line-label">{t('custom-rules.list.limit')}</span>
                  <Tag className="limit-tag">{summarizeConstraint(clause.constraint, vocabulary, t)}</Tag>
                  <Tooltip
                    title={clause.hardFail ? t('custom-rules.hard-fail-hint') : t('custom-rules.soft-fail-hint')}
                  >
                    <Tag color={clause.hardFail ? 'red' : 'orange'} className="severity-tag">
                      {clause.hardFail ? t('custom-rules.hard-fail') : t('custom-rules.soft-fail')}
                    </Tag>
                  </Tooltip>
                </div>
              </React.Fragment>
            ))
          )}
        </div>
      ))}
    </div>
  );
};

export const CustomRulesListStyled = styled(CustomRulesList)`
  display: flex;
  flex-direction: column;
  gap: 10px;

  .list-state {
    display: flex;
    justify-content: center;
    background: #fff;
    border-radius: 10px;
    padding: 48px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  }

  .rule-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    padding: 18px 24px;
    cursor: pointer;
    user-select: none;
    transition: box-shadow 0.15s ease;
  }

  .rule-card:hover {
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  }

  .rule-card--inactive {
    opacity: 0.55;
  }

  .rule-card--corrupt {
    border: 1px dashed #f0b37e;
    background: #fffaf5;
  }

  .rule-card:focus-visible {
    outline: 2px solid ${colors.green};
    outline-offset: 2px;
  }

  .rule-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid #eef0f3;
    padding-bottom: 12px;
  }

  .rule-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .rule-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    line-height: 22px;
  }

  .rule-header .rule-name {
    font-weight: 600;
    font-size: 15px;
    color: #1f2937;
    margin-right: 4px;
  }

  .rule-line-label {
    color: #9aa1ad;
    font-size: 11px;
    text-transform: uppercase;
    font-weight: 600;
    letter-spacing: 0.5px;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .corrupt-notice {
    color: #ad6800;
    font-size: 13px;
  }

  .clause-and-row {
    display: flex;
    align-items: center;
    margin: -4px 0;
  }

  .clause-and-row .and-chip {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #7c8794;
    background: #eef2f7;
    border-radius: 8px;
    padding: 1px 8px;
  }

  .ant-tag.when-tag {
    color: #d46b08;
    background: #fff7e6;
    border-color: #ffd591;
  }

  .ant-tag.limit-tag {
    color: #096dd9;
    background: #e6f7ff;
    border-color: #91d5ff;
  }

  .ant-tag.severity-tag {
    margin-left: auto;
  }
`;

export default CustomRulesListStyled;

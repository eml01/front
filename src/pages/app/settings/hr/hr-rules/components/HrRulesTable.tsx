import { message, Table } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SortableContainer, SortableElement } from 'react-sortable-hoc';
import styled from 'styled-components';
import { IHrRule } from '@/types/hr-rule.model';
import axios from 'axios';
import { useHrRulesTable } from '../hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
  rules: IHrRule[];
  hrPartners: any[];
  setActiveRule: React.Dispatch<React.SetStateAction<IHrRule | null>>;
  setRules: React.Dispatch<React.SetStateAction<IHrRule[]>>;
  getRules: () => void;
}

const SortableElementItem = SortableElement((props: any) => <tr {...props} />);
const SortableContainerItem = SortableContainer((props: any) => <tbody {...props} />);

const HrRuleTable: React.FC<Props> = ({ className, hrPartners, rules, setActiveRule, setRules, getRules }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  const deleteRule = (record: IHrRule) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/hr/rules/${record.id}`, {
        params: {
          departmentId: activeDepartment?.id,
        },
      })
      .then(({ data }) => {
        setRules(rules.filter((rule) => rule.id !== record.id));
        getRules();
      })
      .catch((err) => {
        if (err.response && err.response.data && err.response.data.errors) {
          message.error(Object.values(err.response.data.errors).flat(1)[0]);
        } else {
          message.error(t('HR.RULES.DELETE_ERROR'));
        }
      });
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    if (oldIndex !== newIndex) {
      const rule = rules.find((x) => x.position == oldIndex + 1);

      if (!rule) return;

      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/hr/rules/${rule.id}/order`,
          {
            ...rule,
            new_index: newIndex + 1,
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          getRules();
        })
        .catch((err) => {
          if (err.response && err.response.data && err.response.data.errors) {
            message.error(Object.values(err.response.data.errors).flat(1)[0]);
          } else {
            message.error(t('HR.RULES.UPDATE_ERROR'));
          }
        });
    }
  };

  const DraggableContainer = (props: any) => (
    <SortableContainerItem useDragHandle helperClass="row-dragging" onSortEnd={onSortEnd} {...props} />
  );

  const DraggableBodyRow = ({ className, style, ...restProps }: any) => {
    const index = rules.findIndex((x) => x.id === restProps['data-row-key']);
    return <SortableElementItem index={index} {...restProps} />;
  };

  const { columns } = useHrRulesTable(rules, hrPartners, (rule) => setActiveRule(rule), deleteRule);

  return (
    <Table
      className={className}
      dataSource={rules}
      columns={columns}
      loading={false}
      pagination={false}
      rowKey="id"
      size="small"
      components={{
        body: {
          wrapper: DraggableContainer,
          row: DraggableBodyRow,
        },
      }}
    />
  );
};

export default styled(HrRuleTable)`
  * {
    font-size: 11px;
  }
  td {
    vertical-align: top;
  }

  .hour-container {
    background-color: #000;
    color: #fff;
    padding: 2px 10px;
    border-radius: 50px;
  }
`;

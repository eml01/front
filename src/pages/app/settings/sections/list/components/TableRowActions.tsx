import { Space } from 'antd';
import React from 'react';
import styled from 'styled-components';
import Colors from '@/styles/colors';
import { useTranslation } from 'react-i18next';
import colors from '@/styles/colors';

interface Props {
  className?: string;
  onEdit: () => void;
  onDelete: () => void;
  onAssign: () => void;
}

const TableRowActions: React.FC<Props> = ({ className, onEdit, onDelete, onAssign }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  return (
    <Space size="middle" className={className}>
      <button style={{ color: colors.grey }} onClick={onAssign}>
        {t('GLOBAL.ASSIGN')}
      </button>
      <button className="green" onClick={onEdit}>
        {t('GLOBAL.EDIT')}
      </button>
      <button className="red" onClick={onDelete}>
        {t('GLOBAL.REMOVE')}
      </button>
    </Space>
  );
};

const TableRowActionsStyled = styled(TableRowActions)`
  a {
    color: ${Colors.green};
    &.impersonate {
      border: 1px solid ${Colors.green};
      border-radius: 3px;
      padding: 2px 4px;
      opacity: 0.6;
    }
  }
`;
export default TableRowActionsStyled;

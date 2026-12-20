import Colors from '@/styles/colors';
import { Space } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  className?: string;
  onRestore: () => void;
};

const TableRowActions: React.FC<Props> = ({ className, onRestore }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  return (
    <Space size="middle" className={className}>
      <button
        className="green"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onRestore();
        }}
      >
        {t('settings.attributes.archived.restore')}
      </button>
    </Space>
  );
};

const TableRowActionsStyled = styled(TableRowActions)`
  a {
    color: ${Colors.green};
  }
`;
export default TableRowActionsStyled;

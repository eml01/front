import React, { FC } from 'react';
import styled from 'styled-components';
import { Button, Space } from 'antd';

type TableRowActionsProps = {
  className?: string;
  onEdit: () => void;
  onDelete: () => void;
};

const TableRowActions: FC<TableRowActionsProps> = ({ className, onEdit, onDelete }) => {
  return (
    <Space size="middle" className={className}>
      <Button type={'primary'} onClick={onEdit}>
        <i className={'icon-edit'} />
      </Button>
      <Button type={'primary'} onClick={onDelete} danger>
        <i className={'icon-trash-empty'} />
      </Button>
    </Space>
  );
};

export default styled(TableRowActions)``;

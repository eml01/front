import { Button, Tooltip } from 'antd';
import React from 'react';

type Props = {
  title: string;
  icon: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
};

const IconAction: React.FC<Props> = ({ title, icon, onClick, danger, disabled }) => (
  <Tooltip title={title}>
    <Button type="text" danger={danger} icon={icon} onClick={onClick} disabled={disabled} />
  </Tooltip>
);

export default IconAction;

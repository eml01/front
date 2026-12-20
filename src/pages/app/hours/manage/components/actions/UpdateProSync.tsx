import React, { FC } from 'react';
import styled from 'styled-components';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';
import { UpdateProIcon } from '@/components/custom-icons';

type UpdateProSyncProps = {
  onClick: () => void;
  selectedShifts: Set<string>;
  className?: string;
};

const UpdateProSync: FC<UpdateProSyncProps> = ({ selectedShifts, onClick, className }) => {
  const { t } = useTranslation();

  return (
    <Menu.Item
      className={className}
      onClick={onClick}
      disabled={selectedShifts.size <= 0}
      icon={<UpdateProIcon width={'14px'} />}
    >
      {t('schedule.update-pro.sync-with-update-pro')}
    </Menu.Item>
  );
};

const UpdateProSyncStyled = styled(UpdateProSync)`
  margin: 0 5px;

  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;

export default UpdateProSyncStyled;

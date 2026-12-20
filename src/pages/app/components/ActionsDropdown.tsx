import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { Button, Dropdown, Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  items: any[];
  text?: string;
  size?: 'small' | 'large';
}

const ActionsDropdown: React.FC<Props> = ({ className, items, text, size }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  return (
    <div className={className}>
      <Dropdown
        className="more-dropdown"
        overlay={
          <Menu style={{ borderRadius: 10, border: '1px solid #EFEFEF', padding: '5px 0' }}>
            {items.map((item) => item)}
          </Menu>
        }
        placement="bottomRight"
        trigger={['click']}
      >
        <Button className="trigger-btn" type="primary" size={size}>
          {text ? text : t('GLOBAL.MORE')} <i className="icon-down-dir" />
        </Button>
      </Dropdown>
    </div>
  );
};

export default styled(ActionsDropdown)`
  margin-right: 10px;
  margin-left: 5px;

  .more-dropdown {
    background-color: #f1f1f1;
    border-color: #f1f1f1;
    color: #222;
    padding: 5px 8px 5px 15px;
    border-radius: 8px;

    &:hover,
    &:focus,
    &.ant-dropdown-open {
      background-color: ${colors.greenLight};
      border-color: ${colors.green};
      color: ${colors.green};
    }
  }

  .item {
    margin: 0 5px;
    &:hover {
      background-color: #efefef !important;
      border-radius: 8px;
    }
  }
`;

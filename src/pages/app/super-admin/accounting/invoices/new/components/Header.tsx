import AppContext from '@/pages/app/context';
import { Button } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const Header: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  return (
    <div className={className}>
      <h2>
        <Button type="link" onClick={() => history.goBack()}>
          <div className="left-arrow">
            <i className="icon-up-big" />
          </div>
        </Button>
        Create new invoice
      </h2>
    </div>
  );
};

export default styled(Header)`
  padding: 20px;

  h2 {
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .left-arrow {
    transform: rotate(-90deg) !important;
  }
`;

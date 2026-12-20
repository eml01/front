import { Button, message } from 'antd';
import { BaseButtonProps } from 'antd/lib/button/button';
import Axios from 'axios';
import React from 'react';
import styled from 'styled-components';

interface Props extends BaseButtonProps {
  className?: string;
  accountId: string;
  departmentId: string;
  route?: string;
  style?: React.CSSProperties;
  children?: any;
}

const ImpersonateButton: React.FC<Props> = ({
  className,
  accountId,
  departmentId,
  route = '/',
  children,
  ...props
}) => {
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/jwt/${accountId}`)
      .then(({ data }) => {
        if (!data?.token) {
          message.error('Aucun administrateur actif à impersonner sur ce compte');
          return;
        }
        const WINDOW = window.open(route);
        WINDOW?.sessionStorage.setItem('impersonateToken', data.token);
        WINDOW?.sessionStorage.setItem('impersonateDepartmentId', departmentId);
      })
      .catch((error) => {
        message.error(error.response?.data?.message || "Une erreur s'est produite lors de la récupération du token");
        console.log(error);
      });
    return false;
  };

  return (
    <Button className={className} type="primary" onClick={onClick} {...props}>
      {children ? children : 'Imp.'}
    </Button>
  );
};

export default styled(ImpersonateButton)`
  background: #7ccdd8;
  border: #7ccdd8;
`;

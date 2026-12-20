import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { Button, Modal, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { deleteContract } from '../api';
import { V4Contract } from '../types/contracts.types';

interface Props {
  className?: string;
  contract: V4Contract;
}

const DeleteContract: React.FC<Props> = ({ className, contract }) => {
  const { t } = useTranslation();
  const {
    state: { users, inactiveUsers },
  } = useContext(AppContext);

  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['delete-contract', contract.id],
    mutationFn: () => deleteContract(contract.id),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-contracts'] }),
  });

  const onWantToDeleteContract = () => {
    const user = [...users, ...inactiveUsers].find((user) => user.recordId == contract.userRecordId);
    if (!user) return;

    Modal.confirm({
      className: 'modal-danger',
      title: t('documents.contracts.delete-contract-confirmation.title', { user: user.displayName }),
      icon: null,
      content: (
        <span
          dangerouslySetInnerHTML={{
            __html: t('documents.contracts.delete-contract-confirmation.content', { user: user.displayName }),
          }}
        ></span>
      ),
      maskClosable: true,
      okText: t('general.delete'),
      onOk: () => {
        mutate();
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.contracts.delete-contract')}>
        <Button type="primary" danger className="action" onClick={onWantToDeleteContract} loading={loading}>
          <i className="icon-trash-empty" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(DeleteContract)``;

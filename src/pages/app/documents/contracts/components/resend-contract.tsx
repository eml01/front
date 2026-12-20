import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { Button, message, Modal, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { resendContract, sendContract } from '../api';
import { V4Contract } from '../types/contracts.types';

interface Props {
  className?: string;
  contract: V4Contract;
}

const ResendContract: React.FC<Props> = ({ className, contract }) => {
  const { t } = useTranslation();
  const {
    state: { users },
  } = useContext(AppContext);

  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['send-contract', contract.id],
    mutationFn: () => (contract.signedAt ? resendContract([contract.id]) : sendContract(contract.id)),
    onSuccess: () => {
      message.success(t('documents.contracts.contract-resent'));
      client.invalidateQueries({ queryKey: ['get-contracts'] });
    },
  });

  const onWantToResendContract = () => {
    if (!contract.signedAt) {
      mutate();
      return;
    }

    const user = users.find((user) => user.recordId == contract.userRecordId);
    if (!user) return;

    Modal.confirm({
      className: 'modal-constraints',
      title: t('documents.contracts.resend-contract-confirmation.title', { user: user.displayName }),
      icon: null,
      content: t('documents.contracts.resend-contract-confirmation.content', { user: user.displayName }),
      maskClosable: true,
      okText: t('documents.contracts.resend-contract'),
      onOk: () => {
        mutate();
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.contracts.resend-contract')}>
        <Button type="ghost" className="action" onClick={onWantToResendContract} loading={loading}>
          <i className="icon-paper-plane-empty" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(ResendContract)``;

import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { Button, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { sendContract } from '../api';
import { V4Contract } from '../types/contracts.types';

interface Props {
  className?: string;
  contractId: V4Contract['id'];
}

const ApproveContract: React.FC<Props> = ({ className, contractId }) => {
  const { t } = useTranslation();

  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['send-contract', { contractId }],
    mutationFn: () => sendContract(contractId),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-contracts'] }),
  });

  return (
    <div className={className}>
      <Tooltip title={t('documents.contracts.send-contract')}>
        <Button type="primary" className="action" onClick={() => mutate()} loading={loading}>
          {t('general.approve')}
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(ApproveContract)``;

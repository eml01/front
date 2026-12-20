import AppContext from '@/pages/app/context';
import { Button, Modal, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { V4Contract } from '../types/contracts.types';

interface Props {
  className?: string;
  contract: V4Contract;
}

const DuplicateContract: React.FC<Props> = ({ className, contract }) => {
  const { t } = useTranslation();
  const {
    state: { users },
  } = useContext(AppContext);
  const history = useHistory();

  const onWantToDuplicateContract = () => {
    const user = users.find((user) => user.recordId == contract.userRecordId);
    if (!user) return;

    Modal.confirm({
      className: 'modal-constraints',
      title: t('documents.contracts.duplicate-contract-confirmation.title', { user: user.displayName }),
      icon: null,
      content: <p>{t('documents.contracts.duplicate-contract-confirmation.content', { user: user.displayName })}</p>,
      maskClosable: true,
      okText: t('general.duplicate'),
      onOk: () => {
        // The duplicate is NOT created yet: open the new-contract form
        // pre-filled from this contract (fields + zones, empty period) so
        // nothing is persisted until the user picks a period and saves.
        history.push('/app/documents/contracts/new', { duplicateFromId: contract.id });
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.contracts.duplicate-contract')}>
        <Button type="ghost" className="action" onClick={onWantToDuplicateContract}>
          <i className="icon-clone" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(DuplicateContract)``;

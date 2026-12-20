import { Button, Modal } from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  form: FormInstance<any>;
  loading: boolean;
  locked: boolean;
  onRegenerate?: () => void;
  regenerating?: boolean;
  hideActions?: boolean;
  autoSend?: boolean;
  dirty?: boolean;
  onConfirmedLeave?: () => void;
}

const Header: React.FC<Props> = ({
  className,
  form,
  loading,
  locked,
  onRegenerate,
  regenerating,
  hideActions,
  autoSend,
  dirty,
  onConfirmedLeave,
}) => {
  const { t } = useTranslation();
  const { contractId } = useParams<any>();
  const history = useHistory();

  const onBack = () => {
    const leave = () => {
      onConfirmedLeave?.();
      history.push('/app/documents/contracts/all');
    };
    if (!dirty) return leave();
    Modal.confirm({
      title: t('documents.documents.leave-without-saving-title', 'Quitter sans sauvegarder ?'),
      content: t(
        'documents.documents.leave-without-saving-content',
        'Vous avez des modifications non enregistrées qui seront perdues si vous quittez cette page.',
      ),
      okText: t('documents.documents.leave-without-saving-confirm', 'Quitter sans sauvegarder'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: leave,
    });
  };

  return (
    <header className={className}>
      <div className="left">
        <h2>{contractId !== 'new' ? t('CONTRACTS.CONTRACT_MODIFICATION') : t('CONTRACTS.NEW_CONTRACT')}</h2>
      </div>
      <div className="right">
        {hideActions ? null : (
          <>
            {onRegenerate && (
              <Button loading={regenerating} onClick={onRegenerate}>
                {t('documents.contracts.regenerate.button')}
              </Button>
            )}
            <Button loading={loading} type="primary" onClick={() => form.submit()}>
              {autoSend ? t('documents.documents.save-and-send', 'Sauvegarder et envoyer') : t('GLOBAL.SAVE')}
            </Button>
            <Button type="primary" danger onClick={onBack}>
              {t('GLOBAL.BACK')}
            </Button>
          </>
        )}
      </div>
    </header>
  );
};

export default styled(Header)`
  padding: 20px 25px !important;

  .left {
    h2 {
      margin-left: 0 !important;
    }
  }

  .right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;

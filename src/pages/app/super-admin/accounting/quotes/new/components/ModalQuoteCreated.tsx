import AppContext from '@/pages/app/context';
import { IAccountingQuote } from '@/types/super-admin/accounting/index.model';
import { CopyOutlined } from '@ant-design/icons';
import { Button, Input, message, Modal } from 'antd';
import React, { useContext } from 'react';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  quote: IAccountingQuote | null;
  setQuote: React.Dispatch<React.SetStateAction<IAccountingQuote | null>>;
}

const ModalQuoteCreated: React.FC<Props> = ({ className, quote, setQuote }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  const onCancel = () => {
    setQuote(null);
    history.goBack();
  };

  if (!quote) return null;

  return (
    <Modal
      className={`${className} modal-danger`}
      title={`Attention!`}
      onCancel={onCancel}
      onOk={onCancel}
      maskClosable
      visible={quote !== null}
      cancelButtonProps={{ danger: true }}
    >
      <p>This is the quote link and will be displayed only once. Copy it to your clipboard and close this popup.</p>
      <Input
        placeholder="PDF"
        value={`${process.env.REACT_APP_APP_URL}/quotes/${quote.hash}`}
        size="large"
        addonAfter={
          <CopyToClipboard
            text={`${process.env.REACT_APP_APP_URL}/quotes/${quote.hash}`}
            onCopy={() => message.success('Copied to clipboard!')}
          >
            <Button type="link" icon={<CopyOutlined />} />
          </CopyToClipboard>
        }
      />
    </Modal>
  );
};

export default styled(ModalQuoteCreated)``;

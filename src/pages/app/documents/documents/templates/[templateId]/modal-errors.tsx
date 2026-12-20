import { Divider, Modal } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  errors: string[];
  setErrors: React.Dispatch<React.SetStateAction<string[]>>;
}

const ModalDocumentTemplateErrors: React.FC<Props> = ({ className, errors, setErrors }) => {
  const { t } = useTranslation();

  const clearErrors = () => {
    setErrors([]);
  };

  return (
    <Modal
      visible={errors.length > 0}
      className={`modal-danger ${className}`}
      title={t('general.error')}
      onOk={clearErrors}
      onCancel={clearErrors}
    >
      <p>{t('documents.documents.templates.create-document-template-errors')}</p>
      <Divider />
      {errors.map((error) => (
        <p>{error}</p>
      ))}
    </Modal>
  );
};

export default styled(ModalDocumentTemplateErrors)``;

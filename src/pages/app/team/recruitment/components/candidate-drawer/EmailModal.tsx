import { Input, Modal, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSendApplicationEmail } from '@/pages/app/team/recruitment/hooks/useApplications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import styled from 'styled-components';

export const EmailModal: React.FC<{ open: boolean; applicationId: string; onClose: () => void }> = ({ open, applicationId, onClose }) => {
  const { t } = useTranslation('recruitment');
  const sendEmail = useSendApplicationEmail();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const submit = () => {
    if (!subject.trim() || !body.trim()) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    sendEmail.mutate(
      { id: applicationId, payload: { subject: subject.trim(), body: body.trim() } },
      {
        onSuccess: () => {
          setSubject('');
          setBody('');
          message.success(t('DRAWER.EMAIL_SENT'));
          onClose();
        },
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
      },
    );
  };

  return (
    <Modal
      visible={open}
      title={t('DRAWER.ACTIONS.SEND_EMAIL')}
      okText={t('DRAWER.ACTIONS.SEND_EMAIL')}
      confirmLoading={sendEmail.isLoading}
      cancelText={t('COMMON.CANCEL')}
      onOk={submit}
      onCancel={onClose}
      destroyOnClose
    >
      <SubjectInput placeholder={t('DRAWER.EMAIL_SUBJECT')} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <Input.TextArea rows={6} placeholder={t('DRAWER.EMAIL_BODY')} value={body} onChange={(e) => setBody(e.target.value)} />
    </Modal>
  );
};

const SubjectInput = styled(Input)`
  margin-bottom: 10px;
`;

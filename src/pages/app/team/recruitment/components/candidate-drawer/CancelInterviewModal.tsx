import { Input, Modal, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCancelInterview } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';

export const CancelInterviewModal: React.FC<{ interviewId: string | null; onClose: () => void }> = ({ interviewId, onClose }) => {
  const { t } = useTranslation('recruitment');
  const cancel = useCancelInterview();
  const [reason, setReason] = useState('');

  const submit = () => {
    if (!interviewId) return;
    cancel.mutate(
      { id: interviewId, reason: reason.trim() },
      {
        onSuccess: () => {
          setReason('');
          onClose();
        },
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
      },
    );
  };

  return (
    <Modal
      visible={interviewId != null}
      title={t('INTERVIEWS.CANCEL')}
      okText={t('INTERVIEWS.CANCEL')}
      okButtonProps={{ danger: true }}
      confirmLoading={cancel.isLoading}
      cancelText={t('COMMON.CANCEL')}
      onOk={submit}
      onCancel={onClose}
      destroyOnClose
    >
      <Input.TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('INTERVIEWS.CANCEL_REASON')} />
    </Modal>
  );
};

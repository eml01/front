import { Checkbox, Input, Modal, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRejectApplication } from '@/pages/app/team/recruitment/hooks/useApplications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';

export const RejectModal: React.FC<{ open: boolean; applicationId: string; onClose: () => void; onRejected: () => void }> = ({
  open,
  applicationId,
  onClose,
  onRejected,
}) => {
  const { t } = useTranslation('recruitment');
  const reject = useRejectApplication();
  const [reason, setReason] = useState('');
  // Telling the candidate is the norm; unticking is for the cases where the
  // recruiter already spoke to them.
  const [notify, setNotify] = useState(true);

  const submit = () =>
    reject.mutate(
      { id: applicationId, reason: reason.trim() || undefined, notifyCandidate: notify },
      {
        onSuccess: () => {
          setReason('');
          setNotify(true);
          onRejected();
        },
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
      },
    );

  return (
    <Modal
      visible={open}
      title={t('DRAWER.REJECT_CONFIRM')}
      okText={t('DRAWER.ACTIONS.REJECT')}
      okButtonProps={{ danger: true }}
      confirmLoading={reject.isLoading}
      cancelText={t('COMMON.CANCEL')}
      onOk={submit}
      onCancel={onClose}
      destroyOnClose
    >
      <Input.TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('DRAWER.REJECT_REASON')} />
      <Checkbox style={{ marginTop: 12 }} checked={notify} onChange={(e) => setNotify(e.target.checked)}>
        {t('DRAWER.REJECT_NOTIFY')}
      </Checkbox>
    </Modal>
  );
};

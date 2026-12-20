import { DatePicker, Form, FormInstance, Input, Modal } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  busy: boolean;
  rescheduleId: string | null;
  cancelId: string | null;
  rescheduleForm: FormInstance;
  cancelForm: FormInstance;
  setRescheduleId: (id: string | null) => void;
  setCancelId: (id: string | null) => void;
  submitReschedule: () => void;
  submitCancel: () => void;
};

const PortalModals: React.FC<Props> = ({
  busy,
  rescheduleId,
  cancelId,
  rescheduleForm,
  cancelForm,
  setRescheduleId,
  setCancelId,
  submitReschedule,
  submitCancel,
}) => {
  const { t } = useTranslation('recruitment');

  return (
    <>
      <Modal
        visible={rescheduleId != null}
        title={t('PUBLIC.PORTAL.RESCHEDULE')}
        okText={t('COMMON.SAVE')}
        cancelText={t('COMMON.CANCEL')}
        confirmLoading={busy}
        onOk={submitReschedule}
        onCancel={() => setRescheduleId(null)}
        destroyOnClose
      >
        <Form form={rescheduleForm} layout="vertical">
          <Form.Item name="scheduledAt" rules={[{ required: true, message: t('COMMON.REQUIRED_FIELDS') }]}>
            <FullDatePicker showTime disabledDate={(d) => !!d && d.isBefore(moment(), 'day')} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={cancelId != null}
        title={t('PUBLIC.PORTAL.CANCEL_INTERVIEW')}
        okText={t('PUBLIC.PORTAL.CANCEL_INTERVIEW')}
        okButtonProps={{ danger: true }}
        cancelText={t('COMMON.CANCEL')}
        confirmLoading={busy}
        onOk={submitCancel}
        onCancel={() => setCancelId(null)}
        destroyOnClose
      >
        <Form form={cancelForm} layout="vertical">
          <Form.Item name="cancellationReason" rules={[{ required: true, message: t('COMMON.REQUIRED_FIELDS') }]}>
            <Input.TextArea rows={3} maxLength={500} placeholder={t('PUBLIC.PORTAL.CANCEL_REASON')} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

const FullDatePicker = styled(DatePicker)`
  width: 100%;
`;

export default PortalModals;

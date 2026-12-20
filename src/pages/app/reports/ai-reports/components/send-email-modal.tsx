import Icon from '@/components/icon/Icon';
import { client } from '@/ReactQueryProvider';
import { AiReport } from '@/types/ai';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Button, Form, Modal, Select, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { sendAiReport } from '../api';

interface Props {
  visible: boolean;
  onClose: () => void;
  report: AiReport | null;
}

const SendEmailModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && report) {
      form.setFieldsValue({
        recipients: report.recipients || [],
      });
    } else if (!visible) {
      form.resetFields();
    }
  }, [visible, report, form]);

  const handleSend = async (values: { recipients: string[] }) => {
    if (!report) return;

    if (!values.recipients || values.recipients.length === 0) {
      message.warning(t('AI_REPORTS.SEND_EMAIL_MODAL.AT_LEAST_ONE'));
      return;
    }

    setLoading(true);
    try {
      await sendAiReport(report.id, values.recipients);
      message.success(t('AI_REPORTS.MESSAGES.REPORT_SENT', { count: values.recipients.length }));

      form.resetFields();
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
      onClose();
    } catch (error: any) {
      message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_SEND'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  const modalFooter = [
    <Button key="cancel" size="large" onClick={handleCancel}>
      {t('AI_REPORTS.SEND_EMAIL_MODAL.CANCEL')}
    </Button>,
    <Button
      key="send"
      type="primary"
      size="large"
      loading={loading}
      onClick={() => form.submit()}
      icon={<Icon icon={faEnvelope} />}
    >
      {t('AI_REPORTS.SEND_EMAIL_MODAL.SEND_REPORT')}
    </Button>,
  ];

  return (
    <Modal
      title={t('AI_REPORTS.SEND_EMAIL_MODAL.TITLE')}
      visible={visible}
      onCancel={handleCancel}
      footer={modalFooter}
      width={600}
      destroyOnClose
    >
      <ModalContent>
        <Form form={form} layout="vertical" onFinish={handleSend}>
          <Form.Item name="recipients" label={t('AI_REPORTS.SEND_EMAIL_MODAL.RECIPIENTS')}>
            <Select
              mode="tags"
              size="large"
              placeholder={t('AI_REPORTS.SEND_EMAIL_MODAL.RECIPIENTS_PLACEHOLDER')}
              style={{ width: '100%' }}
              tokenSeparators={[',']}
            />
          </Form.Item>
        </Form>
      </ModalContent>
    </Modal>
  );
};

export default SendEmailModal;

const ModalContent = styled.div``;

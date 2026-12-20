import { Button, Form, Input, Modal } from 'antd';
import TextArea from 'antd/lib/input/TextArea';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useUpdateCounter } from './hooks';
import { V4UserCounters } from './types';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  period: number | null;
  departmentId?: string;
  recordId?: string | null;
  onClose: () => void;
  onSave: (data: V4UserCounters) => void;
}

const ModalAdjustment = ({ className, period, departmentId, recordId, onClose, onSave }: Props) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [form] = Form.useForm();
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');

  const { updateCounter, isLoading } = useUpdateCounter(recordId!, (data) => onSave(data));

  useEffect(() => {
    form.resetFields();
    setHours('');
    setMinutes('');
  }, [period]);

  const onFinish = (values: any) => {
    let value = Math.abs(Number(hours) * 60) + Number(minutes);

    if (Number(hours) < 0 || hours == '-0') {
      value = value * -1;
    }

    updateCounter({
      adjust: value,
      comment: values?.comment,
      period: period!,
    });
  };

  const onWantToClose = () => {
    onClose();
  };

  return (
    <Modal
      className={className}
      visible={!!period}
      maskClosable={false}
      onCancel={onWantToClose}
      title={t('EXTRA_HOURS.MODAL_ADD_ADJUSTMENT.TITLE')}
      getContainer={false}
      forceRender
      footer={[
        <Button key="back" onClick={onWantToClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isLoading} onClick={() => form.submit()}>
          {t('GLOBAL.SAVE')}
        </Button>,
      ]}
    >
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <Form.Item
          name="hours"
          label={t('EXTRA_HOURS.MODAL_ADD_ADJUSTMENT.ADJUSTMENT_IN_HOURS')}
          rules={[{ required: true }]}
        >
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Input
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="123"
              maxLength={hours.includes('-') ? 4 : 3}
              max={999}
              style={{ width: 100, textAlign: 'right' }}
            />
            <span>h</span>
            <Input
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="45"
              maxLength={2}
              max={59}
              style={{ width: 100 }}
            />
          </div>
        </Form.Item>
        <Form.Item label={t('GLOBAL.COMMENT')} name="comment" rules={[{ required: true }]}>
          <TextArea rows={4} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalAdjustment)``;

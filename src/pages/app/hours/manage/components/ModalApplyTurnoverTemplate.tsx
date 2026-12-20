import React, { FC, useContext, useState } from 'react';
import styled from 'styled-components';
import AppContext from '@/pages/app/context';
import moment, { Moment } from 'moment';
import { Modal, Form, Select, message, Checkbox } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { PickerType } from '../../manage/redux/store';
import { useTurnoverTemplates, useUpdateScheduleTurnover } from '../hooks';

type ModalApplyTurnoverTemplateProps = {
  className?: string;
  sectionId?: string;
  visible: boolean;
  picker: PickerType;
  selectedDate: Moment;
  onSetVisibility: (newVisibility: boolean) => void;
};

const ModalApplyTurnoverTemplate: FC<ModalApplyTurnoverTemplateProps> = ({
  className,
  picker,
  visible,
  sectionId,
  selectedDate,
  onSetVisibility,
}) => {
  const [form] = useForm();
  const { t } = useTranslation();
  const [timeFrame, setTimeFrame] = useState<'week' | 'day'>(picker === 'day' ? 'day' : 'week');

  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const { turnoverTemplates, loading } = useTurnoverTemplates(visible);
  const { updateScheduleTurnover } = useUpdateScheduleTurnover(() => {
    message.success(t('SCHEDULE.MODAL_SCHEDULE_TURNOVER.SUCCESS'));
    closeModal();
  });

  const closeModal = () => {
    onSetVisibility(false);
    form.resetFields();
  };

  const onFinish = (values: { turnover_template_id: string }) => {
    const start = moment(timeFrame === 'day' ? selectedDate : selectedDate.clone().startOf('week'));
    const end = moment(timeFrame === 'day' ? selectedDate : selectedDate.clone().endOf('week'));
    const days = Array.from({ length: end.diff(start, 'days') + 1 }, (_, i) => ({
      date: start.clone().add(i, 'days').format('YYYY-MM-DD'),
      turnoverQuotaTemplateId: values.turnover_template_id,
    }));

    updateScheduleTurnover({
      sectionId,
      days,
    });
  };

  return (
    <Modal
      className={className}
      maskClosable={true}
      visible={visible}
      destroyOnClose
      onOk={() => form.submit()}
      onCancel={() => closeModal()}
      title={t('SCHEDULE.MODAL_SCHEDULE_TURNOVER.TITLE')}
      okText={t('GLOBAL.CONFIRM')}
      cancelText={t('GLOBAL.CANCEL')}
    >
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <Form.Item name="turnover_template_id" rules={[{ required: true }]}>
          <Select
            allowClear
            showSearch
            loading={loading}
            placeholder={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TITLE')}
            filterOption={(input, option) =>
              option!.children.props.children[0].props.children.toLowerCase().includes(input.toLowerCase())
            }
          >
            {turnoverTemplates &&
              turnoverTemplates
                .filter(
                  (t) =>
                    t.section_id ===
                    (activeDepartment?.scheduleParams?.productivity_by_section_enabled === false ? null : sectionId),
                )
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((template) => (
                  <Select.Option key={template.id} value={template.id}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>{template.name}</span>
                      {template.is_default && <span>{t('GLOBAL.DEFAULT')}</span>}
                    </div>
                  </Select.Option>
                ))}
          </Select>
        </Form.Item>
      </Form>
      <div className={'checkbox-wrapper'}>
        <Checkbox checked={timeFrame === 'day'} onChange={() => setTimeFrame('day')}>
          {t('SCHEDULE.MODAL_SCHEDULE_TURNOVER.APPLY_DAY')} {selectedDate.format('LL')}
        </Checkbox>
        <Checkbox checked={timeFrame === 'week'} onChange={() => setTimeFrame('week')}>
          {t('SCHEDULE.MODAL_SCHEDULE_TURNOVER.APPLY_WEEK')}{' '}
          {`${selectedDate.clone().startOf('week').format('LL')} - ${selectedDate.clone().endOf('week').format('LL')}`}
        </Checkbox>
      </div>
    </Modal>
  );
};

export default styled(ModalApplyTurnoverTemplate)`
  .checkbox-wrapper {
    margin-top: 10px;

    .ant-checkbox-wrapper {
      margin: 0;
    }
  }

  .ant-form-item {
    margin: 0;
  }
`;

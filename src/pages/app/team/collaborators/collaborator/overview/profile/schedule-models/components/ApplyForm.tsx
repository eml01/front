import AppContext from '@/pages/app/context';
import { IScheduleModel } from '@/types/schedule-model.model';
import { Button, DatePicker, Form, Select, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  sm: IScheduleModel;
  onApply: () => void;
}

const ApplyForm: React.FC<Props> = ({ className, sm, onApply }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);

  return (
    <div className={className}>
      <Form.Item name={[sm.id, 'id']} fieldKey="id" hidden></Form.Item>
      <div style={{ flex: 1, gap: 10, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: 15 }}>
          <Form.Item
            name={[sm.id, 'start']}
            fieldKey={'start'}
            rules={[{ required: true, message: '' }]}
            label={t('GLOBAL.FROM_DATE')}
            style={{ flex: 1 }}
          >
            <DatePicker
              className="date-picker"
              placeholder={t('GLOBAL.FROM_DATE')}
              format={'L'}
              size="large"
              // onSelect={(e) => onChangeDate(e, field.fieldKey, 'start')}
            />
          </Form.Item>
          <Form.Item name={[sm.id, 'end']} fieldKey={'end'} label={t('GLOBAL.TO_DATE')}>
            <DatePicker
              className="date-picker"
              placeholder={t('GLOBAL.TO_DATE')}
              format={'L'}
              size="large"
              // onSelect={(e) => onChangeDate(e, field.fieldKey, 'start')}
            />
          </Form.Item>
        </div>
        <div style={{ display: 'flex', gap: 15 }}>
          <Form.Item
            name={[sm.id, 'generation']}
            fieldKey={'generation'}
            rules={[{ required: true, message: '' }]}
            label={t('GLOBAL.MODE')}
          >
            <Select style={{ width: '100%' }} size="large" placeholder={t('GLOBAL.MODE')}>
              <Select.Option value="MANUAL">{t('GLOBAL.MANUAL')}</Select.Option>
              <Select.Option value="AUTO">{t('GLOBAL.AUTOMATIC')}</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name={[sm.id, 'auto_approve']}
            fieldKey={'auto_approve'}
            rules={[{ required: true, message: '' }]}
            label={t('SCHEDULE_MODELS.AUTO_APPROVE')}
          >
            <Select size="large" style={{ width: '100%' }} placeholder={t('SCHEDULE_MODELS.AUTO_APPROVE')}>
              <Select.Option value="true">{t('GLOBAL.YES')}</Select.Option>
              <Select.Option value="false">{t('GLOBAL.NO')}</Select.Option>
            </Select>
          </Form.Item>
        </div>
      </div>
      <Form.Item style={{ flex: 0 }}>
        <Tooltip overlay={<span>{t('SCHEDULE_MODELS.UNAPPLY')}</span>}>
          <Button type="primary" danger htmlType="button" onClick={onApply}>
            <i className="icon-trash-empty"></i>
          </Button>
        </Tooltip>
      </Form.Item>
    </div>
  );
};

export default styled(ApplyForm)`
  display: flex;
  margin: 25px 0;
  gap: 15px;
  align-items: flex-end;

  .ant-form-item {
    margin-bottom: 0px !important;
    flex: 1;
  }

  .date-picker {
    width: 100%;
  }

  .ant-form-item-explain {
    display: none;
  }
`;

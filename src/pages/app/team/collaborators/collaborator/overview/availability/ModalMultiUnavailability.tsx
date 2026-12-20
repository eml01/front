import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Moment } from 'moment';
import { useTranslation } from 'react-i18next';
import { useUnavailabilityCreate } from './hooks';
import { useAppState } from '@/hooks/use-app-state';
import { useForm, useWatch } from 'antd/es/form/Form';
import { FormSelect } from '@/pages/app/components/form';
import { CreateUnavailabilityFormValues } from './types';
import { Button, Checkbox, DatePicker, Divider, Form, Modal, Radio, Select, TimePicker, message } from 'antd';

type ModalMultiUnavailabilityProps = {
  visible: boolean;
  onVisibilityChange: (visible: boolean) => void;
  onTimestampReset: () => void;
  userId: string;
  className?: string;
};

const ModalMultiUnavailability: FC<ModalMultiUnavailabilityProps> = ({
  className,
  visible,
  onVisibilityChange,
  onTimestampReset,
  userId,
}) => {
  const { t } = useTranslation();
  const { RangePicker } = DatePicker;
  const { dayoffs } = useAppState();
  const { createUnavailability, isLoading } = useUnavailabilityCreate(
    userId,
    () => {
      onClose();
      onTimestampReset();
    },
    (error) => {
      message.error(error?.response?.message);
    },
  );

  const [form] = useForm();
  const typeWatch = useWatch('type', form);
  const fullDayWatch = useWatch('fullDay', form);
  const daysWatch = useWatch('days', form);

  const disabledDate = (current: Moment) => {
    return daysWatch.some((d: any) => current.isAfter(d.date?.[0]) && current.isSameOrBefore(d.date?.[1].endOf('day')));
  };

  const onClose = () => {
    onVisibilityChange(false);
    form.resetFields();
  };

  const onFinish = (values: CreateUnavailabilityFormValues) => {
    const days: string[] = [];

    values.days.forEach((range) => {
      let currentDate = range.date[0].clone();
      const lastDate = range.date[1].clone();

      while (currentDate.isSameOrBefore(lastDate)) {
        days.push(currentDate.format('YYYY-MM-DD'));
        currentDate.add(1, 'day');
      }
    });

    createUnavailability({
      ...values,
      startHour: values?.startHour?.format('HH:mm'),
      endHour: values?.endHour?.format('HH:mm'),
      days,
    });
  };

  return (
    <Modal
      destroyOnClose={true}
      className={className}
      visible={visible}
      onCancel={onClose}
      title={t('GLOBAL.UNAVAILABILITY')}
      footer={[
        <Button key="back" onClick={onClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isLoading} onClick={() => form.submit()}>
          {t('GLOBAL.CREATE')}
        </Button>,
      ]}
    >
      <Form
        layout="vertical"
        size="large"
        form={form}
        onFinish={onFinish}
        initialValues={{
          type: 'UNAVAILABILITY',
          fullDay: false,
          days: [],
          startHour: null,
          endHour: null,
          dayOffType: null,
        }}
      >
        <div className={'header-wrapper'}>
          <Form.Item name={'type'} rules={[{ required: true }]} className={'radio-field'}>
            <Radio.Group defaultValue="UNAVAILABILITY" size="middle">
              <Radio.Button value="DAYOFF">{t('users.activity.unavailability.day-off')}</Radio.Button>
              <Radio.Button value="UNAVAILABILITY">{t('GLOBAL.UNAVAILABILITY')}</Radio.Button>
            </Radio.Group>
          </Form.Item>
          {typeWatch === 'DAYOFF' && (
            <FormSelect
              name={'dayOffType'}
              label={t('users.activity.unavailability.day-off-type')}
              placeholder={t('users.activity.unavailability.day-off-type')}
              selectProps={{ size: 'middle' }}
              formItemProps={{
                className: 'task-select',
                rules: [{ required: true, message: '' }],
              }}
            >
              {dayoffs.map((d) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.name}
                </Select.Option>
              ))}
            </FormSelect>
          )}
        </div>
        <Form.Item name={'fullDay'} valuePropName={'checked'} className={'checkbox-field'}>
          <Checkbox>{t('GLOBAL.FULL_DAY')}</Checkbox>
        </Form.Item>
        {!fullDayWatch && (
          <div className={'start-end-wrapper'}>
            <Form.Item label={t('GLOBAL.START')} name={'startHour'} rules={[{ required: true, message: '' }]}>
              <TimePicker size={'middle'} format={'HH:mm'} />
            </Form.Item>
            <Form.Item label={t('GLOBAL.END')} name={'endHour'} rules={[{ required: true, message: '' }]}>
              <TimePicker size={'middle'} format={'HH:mm'} />
            </Form.Item>
          </div>
        )}
        <Divider orientation="left" plain>
          {t('users.activity.unavailability.periods')}
        </Divider>
        <Form.List name={'days'}>
          {(dateItems, { add, remove }) => (
            <div className={'dates-wrapper'}>
              {dateItems.map((item) => (
                <div key={item.key} className={'dates-item-wrapper'}>
                  <Form.Item name={[item.name, 'date']} rules={[{ required: true, message: '' }]}>
                    <RangePicker size={'middle'} format={'YYYY-MM-DD'} disabledDate={disabledDate} />
                  </Form.Item>
                  <i onClick={() => remove(item.name)} className={'icon-minus-circled'} />
                </div>
              ))}
              <Button onClick={add} type={'dashed'} size={'middle'}>
                {t('users.activity.unavailability.add-period')}
              </Button>
            </div>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
};

const ModalMultiUnavailabilityStyled = styled(ModalMultiUnavailability)`
  .ant-radio-button-wrapper-checked {
    background-color: ${colors.green};
    border-color: ${colors.green};
    color: #fff;
    font-weight: bold;

    &:hover {
      background-color: ${colors.green};
      border-color: ${colors.green};
      color: #fff;
      font-weight: bold;
    }
  }

  .ant-radio-button-wrapper-checked:not(.ant-radio-button-wrapper-disabled)::before,
  .ant-radio-button-wrapper-checked:not(.ant-radio-button-wrapper-disabled):first-child {
    background-color: ${colors.green};
    border-color: ${colors.green};
    font-weight: bold;
  }

  .ant-form-item {
    margin-bottom: 0;
  }

  .radio-field {
    margin-bottom: 15px;
  }

  .start-end-wrapper {
    display: flex;
    gap: 10px;

    .ant-form-item {
      flex: 1;
    }

    .ant-picker-middle {
      flex: 1;
      display: flex;
    }
  }

  .dates-wrapper {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .dates-item-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;

    .ant-form-item {
      flex: 1;
      margin-bottom: 0;
    }

    .ant-picker-middle {
      display: flex;
      flex: 1;
    }
  }
`;

export default ModalMultiUnavailabilityStyled;

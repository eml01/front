import React, { FC } from 'react';
import moment, { Moment } from 'moment';
import { Form, TimePicker } from 'antd';
import { FormInstance } from 'antd/es/form';
import { useTranslation } from 'react-i18next';

const TIME_FORMAT = 'HH:mm';

type TimeWindowControlProps = {
  form: FormInstance;
  name: (string | number)[];
  valuePath: (string | number)[];
  windowValue: (number | string | undefined)[] | number | null | undefined;
};

export const TimeWindowControl: FC<TimeWindowControlProps> = ({ form, name, valuePath, windowValue }) => {
  const { t } = useTranslation();

  const pair = Array.isArray(windowValue) ? (windowValue as (string | undefined)[]) : [];
  const [start, end] = [pair[0], pair[1]];
  const equalBounds = !!start && !!end && start === end;
  const overnight = !!start && !!end && !equalBounds && end < start;

  const timeItemProps = {
    getValueProps: (value?: string) => ({ value: value ? moment(value, TIME_FORMAT) : undefined }),
    getValueFromEvent: (time: Moment | null) => (time ? time.format(TIME_FORMAT) : undefined),
  };
  const requiredRule = { required: true, message: t('custom-rules.errors.constraint.value') as string };

  return (
    <Form.Item
      label={t('custom-rules.fields.value')}
      required
      validateStatus={equalBounds ? 'error' : undefined}
      help={equalBounds ? (t('custom-rules.errors.work-window-equal') as string) : undefined}
      extra={overnight ? <span className="overnight-hint">{t('custom-rules.fields.overnight-hint')}</span> : undefined}
    >
      <div className="between-inputs">
        <Form.Item name={[...name, 0]} noStyle rules={[requiredRule]} {...timeItemProps}>
          <TimePicker
            format={TIME_FORMAT}
            style={{ width: '100%' }}
            placeholder={t('custom-rules.fields.range-from')}
            getPopupContainer={(trigger) => trigger.parentElement ?? trigger}
          />
        </Form.Item>
        <span className="between-separator">–</span>
        <Form.Item
          name={[...name, 1]}
          noStyle
          rules={[
            requiredRule,
            {
              validator: async (_, value?: string) => {
                const other = form.getFieldValue([...valuePath, 0]) as string | undefined;
                if (value && other && value === other) {
                  throw new Error(t('custom-rules.errors.work-window-equal') as string);
                }
              },
            },
          ]}
          {...timeItemProps}
        >
          <TimePicker
            format={TIME_FORMAT}
            style={{ width: '100%' }}
            placeholder={t('custom-rules.fields.range-to')}
            getPopupContainer={(trigger) => trigger.parentElement ?? trigger}
          />
        </Form.Item>
      </div>
    </Form.Item>
  );
};

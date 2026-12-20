import AiTag from '@/components/ai-tag';
import colors from '@/styles/colors';
import { Button, Form, InputNumber, Tooltip } from 'antd';
import { useForm } from 'antd/es/form/Form';
import moment, { Moment } from 'moment';
import React, { FC, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { GridUnit } from '../api';
import { useUpdateDailyTurnover } from '../hooks';
import { UpdateDailyTurnoverPayload, V4DailyTurnoverResponse } from '../types';

type TurnoverFormProps = {
  className?: string;
  loading: boolean;
  startDate: Moment;
  sectionsAllowed: boolean;
  sectionId: string | null;
  dailyTurnover?: V4DailyTurnoverResponse;
  unit?: GridUnit;
};

const TurnoverForm: FC<TurnoverFormProps> = ({
  className,
  dailyTurnover,
  sectionsAllowed,
  startDate,
  loading,
  sectionId,
  unit = 'ca',
}) => {
  const [form] = useForm();
  // Turnover in euros and cents; covers and events are whole counts
  const precision = unit === 'ca' ? 2 : 0;
  const [formHasChanged, setFormHasChanged] = useState(false);

  // Store the initial values for comparison
  const initialValuesRef = useRef<{
    provisional: { [key: string]: number };
    real: { [key: string]: number };
  }>({
    provisional: {},
    real: {},
  });

  const { t } = useTranslation();
  const { updateTurnover, isLoading: updateLoading } = useUpdateDailyTurnover(
    startDate.format('YYYY-MM-DD'),
    startDate.clone().endOf('month').format('YYYY-MM-DD'),
    sectionId,
    unit,
  );

  useEffect(() => {
    if (!dailyTurnover) {
      return;
    }

    const provisionalData: {
      [key: string]: {
        value: number;
        aiPrediction: boolean;
      };
    } = {};
    const realData: {
      [key: string]: {
        value: number;
        aiPrediction: boolean;
      };
    } = {};

    Object.keys(dailyTurnover.provisional).forEach((date) => {
      provisionalData[date] = dailyTurnover.provisional[date];
      realData[date] = dailyTurnover.real[date];
    });

    form.setFieldsValue({
      provisional: provisionalData,
      real: realData,
    });

    // Store the initial values for comparison (only the value field)
    initialValuesRef.current = {
      provisional: Object.fromEntries(
        Object.entries(dailyTurnover.provisional).map(([date, obj]) => [date, obj.value]),
      ),
      real: Object.fromEntries(Object.entries(dailyTurnover.real).map(([date, obj]) => [date, obj.value])),
    };

    setFormHasChanged(false);
  }, [dailyTurnover]);

  const onFinish = (values: any) => {
    // Only send changed values compared to initialValuesRef
    const getChanged = (current: { [key: string]: { value: number } }, initial: { [key: string]: number }) => {
      const changed: { [key: string]: number } = {};
      Object.keys(current || {}).forEach((date) => {
        const currentValue = current[date]?.value;
        const initialValue = initial[date];
        // Only include if value is different and is a number
        if (typeof currentValue === 'number' && currentValue !== initialValue) {
          changed[date] = currentValue;
        }
      });
      return changed;
    };

    const changedProvisional = getChanged(values.provisional, initialValuesRef.current.provisional);
    const changedReal = getChanged(values.real, initialValuesRef.current.real);

    // Only include non-empty fields in the payload
    const payload: UpdateDailyTurnoverPayload = {};
    if (Object.keys(changedProvisional).length > 0) {
      payload.provisional = changedProvisional;
    }
    if (Object.keys(changedReal).length > 0) {
      payload.real = changedReal;
    }

    updateTurnover(payload);
  };

  if (loading || !dailyTurnover) {
    return null;
  }

  return (
    <Form
      className={className}
      form={form}
      onFinish={onFinish}
      onValuesChange={() => setFormHasChanged(true)}
      size="large"
    >
      {dailyTurnover &&
        Object.keys(dailyTurnover.provisional).map((date) => {
          const day = moment(date);
          const isPrediction = dailyTurnover.provisional[date].aiPrediction;
          // What the manager wrote about that day in the source report; the
          // corner marker is what makes the tooltip discoverable.
          const note = dailyTurnover.real[date]?.description;
          const realField = (
            <Form.Item name={['real', date, 'value']} className={note ? 'has-note' : ''}>
              <InputNumber type="number" precision={precision} disabled={sectionsAllowed && sectionId === null} />
            </Form.Item>
          );

          return (
            <div key={date} className="day">
              <span className="L">{day.format('L')}</span>
              <span className="weekday">{day.format('dddd')}</span>
              <Form.Item name={['provisional', date, 'value']}>
                <InputNumber
                  type="number"
                  precision={precision}
                  disabled={sectionsAllowed && sectionId === null}
                  addonAfter={isPrediction ? <AiTag /> : null}
                  className={isPrediction ? 'prediction' : ''}
                />
              </Form.Item>
              {note ? (
                <Tooltip title={note} placement="top">
                  {realField}
                </Tooltip>
              ) : (
                realField
              )}
            </div>
          );
        })}
      <Form.Item className={`actions ${formHasChanged ? 'active' : ''}`}>
        <Button type="primary" htmlType="submit" loading={updateLoading} style={{ width: '100%' }}>
          {t('GLOBAL.SAVE')}
        </Button>
      </Form.Item>
    </Form>
  );
};

export default styled(TurnoverForm)`
  .ant-input-number-group-addon {
    padding: 5px;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }
  .ant-input-number.prediction {
    border-right: none !important;
  }

  /* Spreadsheet-style corner marker: this day carries a note, hover to read it. */
  .ant-form-item.has-note {
    position: relative;
  }
  .ant-form-item.has-note::after {
    content: '';
    position: absolute;
    top: 1px;
    right: 1px;
    width: 0;
    height: 0;
    border-top: 7px solid ${colors.green};
    border-left: 7px solid transparent;
    pointer-events: none;
  }
`;

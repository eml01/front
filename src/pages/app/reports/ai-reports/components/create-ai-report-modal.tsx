import { client } from '@/ReactQueryProvider';
import { AiReport, AiReportRecurringPeriod } from '@/types/ai';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Radio, Select, message } from 'antd';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { createAiReport, updateAiReport } from '../api';

const { TextArea } = Input;
const { Option } = Select;

interface Props {
  visible: boolean;
  onClose: () => void;
  report?: AiReport | null;
}

interface FormValues {
  title: string;
  recurring: boolean;
  recurring_count?: number;
  recurring_period?: AiReportRecurringPeriod;
  recurring_end?: Moment;
  recurring_days?: number[];
  prompt: string;
  recipients?: string[];
}

const WEEKDAYS = [
  { value: 1, label: 'M', fullLabel: 'Monday' },
  { value: 2, label: 'T', fullLabel: 'Tuesday' },
  { value: 3, label: 'W', fullLabel: 'Wednesday' },
  { value: 4, label: 'T', fullLabel: 'Thursday' },
  { value: 5, label: 'F', fullLabel: 'Friday' },
  { value: 6, label: 'S', fullLabel: 'Saturday' },
  { value: 0, label: 'S', fullLabel: 'Sunday' },
];

const CreateAiReportModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<FormValues>();
  const [loading, setLoading] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPeriod, setRecurringPeriod] = useState<AiReportRecurringPeriod>('week');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const isEditMode = !!report;

  useEffect(() => {
    if (visible && report) {
      // Populate form with report data
      form.setFieldsValue({
        title: report.title,
        recurring: report.recurring,
        recurring_count: report.recurring_count,
        recurring_period: report.recurring_period,
        recurring_end: report.recurring_end ? moment(report.recurring_end) : undefined,
        recurring_days: report.recurring_days?.map((d) => Number(d)) || [],
        prompt: report.prompt,
        recipients: report.recipients || [],
      });
      setIsRecurring(report.recurring);
      setRecurringPeriod(report.recurring_period || 'week');
      setSelectedDays(report.recurring_days?.map((d) => Number(d)) || []);
    } else if (!visible) {
      // Reset form when modal closes
      form.resetFields();
      setIsRecurring(false);
      setSelectedDays([]);
    }
  }, [visible, report, form]);

  const handleRecurringChange = (value: boolean) => {
    setIsRecurring(value);
    if (!value) {
      form.setFieldsValue({
        recurring_count: undefined,
        recurring_period: undefined,
        recurring_end: undefined,
        recurring_days: undefined,
      });
    }
  };

  const handlePeriodChange = (period: unknown) => {
    const typedPeriod = period as AiReportRecurringPeriod;
    setRecurringPeriod(typedPeriod);
    if (typedPeriod !== 'week') {
      form.setFieldsValue({ recurring_days: undefined });
      setSelectedDays([]);
    }
  };

  const handleDayToggle = (day: number) => {
    const newSelectedDays = selectedDays.includes(day) ? selectedDays.filter((d) => d !== day) : [...selectedDays, day];
    setSelectedDays(newSelectedDays);
    form.setFieldsValue({ recurring_days: newSelectedDays });
  };

  const handleSubmit = async (values: FormValues) => {
    setLoading(true);
    try {
      const payload = {
        title: values.title,
        prompt: values.prompt,
        recurring: values.recurring,
        recurring_count: values.recurring ? values.recurring_count : undefined,
        recurring_period: values.recurring ? values.recurring_period : undefined,
        recurring_end: values.recurring && values.recurring_end ? values.recurring_end.toISOString() : undefined,
        recurring_days: values.recurring && values.recurring_period === 'week' ? values.recurring_days : undefined,
        recipients: values.recipients || [],
      };

      if (isEditMode && report) {
        await updateAiReport(report.id, payload);
        message.success(t('AI_REPORTS.MESSAGES.REPORT_UPDATED'));
      } else {
        await createAiReport(payload);
        message.success(t('AI_REPORTS.MESSAGES.REPORT_CREATED'));
      }

      form.resetFields();
      setIsRecurring(false);
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
      onClose();
    } catch (error: any) {
      message.error(
        error?.message || t(isEditMode ? 'AI_REPORTS.MESSAGES.FAILED_UPDATE' : 'AI_REPORTS.MESSAGES.FAILED_CREATE'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setIsRecurring(false);
    setSelectedDays([]);
    onClose();
  };

  // ---- Move form actions to modal's footer ----
  const modalFooter = [
    <Button key="cancel" size="large" onClick={handleCancel}>
      {t('AI_REPORTS.CREATE_MODAL.CANCEL')}
    </Button>,
    <Button key="submit" size="large" type="primary" loading={loading} onClick={() => form.submit()}>
      {isEditMode ? t('AI_REPORTS.CREATE_MODAL.UPDATE_REPORT') : t('AI_REPORTS.CREATE_MODAL.CREATE_REPORT')}
    </Button>,
  ];

  return (
    <StyledModal
      title={isEditMode ? t('AI_REPORTS.CREATE_MODAL.TITLE_EDIT') : t('AI_REPORTS.CREATE_MODAL.TITLE_CREATE')}
      visible={visible}
      onCancel={handleCancel}
      footer={modalFooter}
      width={800}
      destroyOnClose
    >
      <FormContainer>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="title"
            label={t('AI_REPORTS.CREATE_MODAL.REPORT_TITLE')}
            rules={[{ required: true, message: t('AI_REPORTS.CREATE_MODAL.REPORT_TITLE_REQUIRED') }]}
          >
            <Input size="large" placeholder={t('AI_REPORTS.CREATE_MODAL.REPORT_TITLE_PLACEHOLDER')} />
          </Form.Item>

          <Form.Item
            name="recurring"
            label={t('AI_REPORTS.CREATE_MODAL.RECURRING_LABEL')}
            initialValue={false}
            rules={[{ required: true }]}
          >
            <Radio.Group onChange={(e) => handleRecurringChange(e.target.value)}>
              <Radio value={false}>{t('AI_REPORTS.CREATE_MODAL.ONE_TIME')}</Radio>
              <Radio value={true}>{t('AI_REPORTS.CREATE_MODAL.RECURRING')}</Radio>
            </Radio.Group>
          </Form.Item>

          {isRecurring && (
            <RecurringSection>
              <RecurringFields>
                <Form.Item
                  name="recurring_count"
                  label={t('AI_REPORTS.CREATE_MODAL.EVERY')}
                  rules={[{ required: isRecurring, message: t('AI_REPORTS.CREATE_MODAL.EVERY_REQUIRED') }]}
                  style={{ flex: 1 }}
                >
                  <InputNumber size="large" min={1} placeholder="1" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item
                  name="recurring_period"
                  label={t('AI_REPORTS.CREATE_MODAL.PERIOD')}
                  rules={[{ required: isRecurring, message: t('AI_REPORTS.CREATE_MODAL.PERIOD_REQUIRED') }]}
                  style={{ flex: 1 }}
                >
                  <Select
                    size="large"
                    placeholder={t('AI_REPORTS.CREATE_MODAL.PERIOD_PLACEHOLDER')}
                    onChange={handlePeriodChange}
                  >
                    <Option value="day">{t('AI_REPORTS.CREATE_MODAL.PERIOD_DAY')}</Option>
                    <Option value="week">{t('AI_REPORTS.CREATE_MODAL.PERIOD_WEEK')}</Option>
                    <Option value="month">{t('AI_REPORTS.CREATE_MODAL.PERIOD_MONTH')}</Option>
                    <Option value="year">{t('AI_REPORTS.CREATE_MODAL.PERIOD_YEAR')}</Option>
                  </Select>
                </Form.Item>
              </RecurringFields>

              {recurringPeriod === 'week' && (
                <Form.Item
                  name="recurring_days"
                  label={t('AI_REPORTS.CREATE_MODAL.DAYS')}
                  rules={[{ required: isRecurring, message: t('AI_REPORTS.CREATE_MODAL.DAYS_REQUIRED') }]}
                >
                  <DaySelector>
                    {WEEKDAYS.map((day) => (
                      <DayCircle
                        key={day.value}
                        $selected={selectedDays.includes(day.value)}
                        onClick={() => handleDayToggle(day.value)}
                        title={t(`AI_REPORTS.CREATE_MODAL.${day.fullLabel.toUpperCase()}`)}
                      >
                        {day.label}
                      </DayCircle>
                    ))}
                  </DaySelector>
                </Form.Item>
              )}

              <Form.Item name="recurring_end" label={t('AI_REPORTS.CREATE_MODAL.END_DATE')}>
                <DatePicker
                  size="large"
                  format="YYYY-MM-DD"
                  style={{ width: '100%' }}
                  disabledDate={(current) => current && current < moment().startOf('day')}
                />
              </Form.Item>
            </RecurringSection>
          )}

          <Form.Item
            name="prompt"
            label={t('AI_REPORTS.CREATE_MODAL.PROMPT')}
            rules={[{ required: true, message: t('AI_REPORTS.CREATE_MODAL.PROMPT_REQUIRED') }]}
          >
            <TextArea
              rows={6}
              placeholder={t('AI_REPORTS.CREATE_MODAL.PROMPT_PLACEHOLDER')}
              maxLength={1000}
              showCount
              style={{ paddingLeft: 0, paddingRight: 0 }}
            />
          </Form.Item>

          <Form.Item name="recipients" label={t('AI_REPORTS.CREATE_MODAL.RECIPIENTS')}>
            <Select
              mode="tags"
              size="large"
              placeholder={t('AI_REPORTS.CREATE_MODAL.RECIPIENTS_PLACEHOLDER')}
              style={{ width: '100%' }}
              tokenSeparators={[',']}
            />
          </Form.Item>
        </Form>
      </FormContainer>
    </StyledModal>
  );
};

export default CreateAiReportModal;

const StyledModal = styled(Modal)`
  .ant-modal-body {
    max-height: 75vh;
    overflow-y: auto;
    padding: 24px 32px;
  }

  .ant-modal-header {
    border-bottom: 2px solid #f0f0f0;
    padding: 20px 32px;
  }
`;

const FormContainer = styled.div`
  .ant-form-item {
    margin-bottom: 24px;
  }

  .ant-form-item-label > label {
    font-size: 15px;
    height: auto;
  }
`;

const RecurringSection = styled.div`
  background: #fafafa;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
  margin-bottom: 8px;
`;

const RecurringFields = styled.div`
  display: flex;
  gap: 16px;
`;

const DaySelector = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const DayCircle = styled.div<{ $selected: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;

  ${({ $selected }) =>
    $selected
      ? `
    background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
    color: white;
  `
      : `
    background: white;
    color: #595959;
    border: 1px solid #d9d9d9;
    
    &:hover {
      border-color: #6a82fb;
      color: #6a82fb;
    }
  `}
`;

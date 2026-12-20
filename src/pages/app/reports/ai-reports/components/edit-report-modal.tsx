import { client } from '@/ReactQueryProvider';
import { AiReport, AiReportRecurringPeriod } from '@/types/ai';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Radio, Select, message } from 'antd';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { updateAiReport } from '../api';

const { Option } = Select;

interface Props {
  visible: boolean;
  onClose: () => void;
  report: AiReport | null;
}

interface FormValues {
  title: string;
  recurring: boolean;
  recurring_count?: number;
  recurring_period?: AiReportRecurringPeriod;
  recurring_end?: Moment;
  recurring_days?: number[];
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

const EditReportModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<FormValues>();
  const [loading, setLoading] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPeriod, setRecurringPeriod] = useState<AiReportRecurringPeriod>('week');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  useEffect(() => {
    if (visible && report) {
      form.setFieldsValue({
        title: report.title,
        recurring: report.recurring,
        recurring_count: report.recurring_count,
        recurring_period: report.recurring_period,
        recurring_end: report.recurring_end ? moment(report.recurring_end) : undefined,
        recurring_days: report.recurring_days?.map((d) => Number(d)) || [],
      });
      setIsRecurring(report.recurring);
      setRecurringPeriod(report.recurring_period || 'week');
      setSelectedDays(report.recurring_days?.map((d) => Number(d)) || []);
    } else if (!visible) {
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
    if (!report) return;

    setLoading(true);
    try {
      const payload = {
        title: values.title,
        prompt: report.prompt, // Keep existing prompt
        recurring: values.recurring,
        recurring_count: values.recurring ? values.recurring_count : undefined,
        recurring_period: values.recurring ? values.recurring_period : undefined,
        recurring_end: values.recurring && values.recurring_end ? values.recurring_end.toISOString() : undefined,
        recurring_days: values.recurring && values.recurring_period === 'week' ? values.recurring_days : undefined,
        recipients: report.recipients, // Keep existing recipients
      };

      await updateAiReport(report.id, payload);
      message.success(t('AI_REPORTS.MESSAGES.SETTINGS_UPDATED'));

      form.resetFields();
      setIsRecurring(false);
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
      onClose();
    } catch (error: any) {
      message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_UPDATE_SETTINGS'));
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

  const modalFooter = [
    <Button key="cancel" size="large" onClick={handleCancel}>
      {t('AI_REPORTS.CREATE_MODAL.CANCEL')}
    </Button>,
    <Button key="submit" type="primary" size="large" loading={loading} onClick={() => form.submit()}>
      {t('AI_REPORTS.CREATE_MODAL.UPDATE_SETTINGS')}
    </Button>,
  ];

  return (
    <Modal
      title={t('AI_REPORTS.EDIT_MODAL.TITLE')}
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
            <ModernInput size="large" placeholder={t('AI_REPORTS.CREATE_MODAL.REPORT_TITLE_PLACEHOLDER')} />
          </Form.Item>

          <Form.Item
            name="recurring"
            label={t('AI_REPORTS.CREATE_MODAL.REPORT_TYPE')}
            initialValue={false}
            rules={[{ required: true }]}
          >
            <Radio.Group onChange={(e) => handleRecurringChange(e.target.value)}>
              <ModernRadio value={false}>{t('AI_REPORTS.CREATE_MODAL.ONE_TIME')}</ModernRadio>
              <ModernRadio value={true}>{t('AI_REPORTS.CREATE_MODAL.RECURRING')}</ModernRadio>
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
                  <ModernInputNumber size="large" min={1} placeholder="1" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item
                  name="recurring_period"
                  label={t('AI_REPORTS.CREATE_MODAL.PERIOD')}
                  rules={[{ required: isRecurring, message: t('AI_REPORTS.CREATE_MODAL.PERIOD_REQUIRED') }]}
                  style={{ flex: 1 }}
                >
                  <ModernSelect
                    size="large"
                    placeholder={t('AI_REPORTS.CREATE_MODAL.PERIOD_PLACEHOLDER')}
                    onChange={handlePeriodChange}
                  >
                    <Option value="day">{t('AI_REPORTS.CREATE_MODAL.PERIOD_DAY')}</Option>
                    <Option value="week">{t('AI_REPORTS.CREATE_MODAL.PERIOD_WEEK')}</Option>
                    <Option value="month">{t('AI_REPORTS.CREATE_MODAL.PERIOD_MONTH')}</Option>
                    <Option value="year">{t('AI_REPORTS.CREATE_MODAL.PERIOD_YEAR')}</Option>
                  </ModernSelect>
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
                <ModernDatePicker
                  size="large"
                  format="YYYY-MM-DD"
                  style={{ width: '100%' }}
                  disabledDate={(current) => current && current < moment().startOf('day')}
                />
              </Form.Item>
            </RecurringSection>
          )}
        </Form>
        {/* Prompt shown at the very bottom */}
        {report?.prompt && (
          <PromptContainer>
            <PromptLabel>{t('AI_REPORTS.EDIT_MODAL.PROMPT_LABEL')}</PromptLabel>
            <PromptText>{report.prompt}</PromptText>
          </PromptContainer>
        )}
      </FormContainer>
    </Modal>
  );
};

export default EditReportModal;

const StyledModal = styled(Modal)`
  .ant-modal-title {
    background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
`;

const ModalTitle = styled.h2``;

const FormContainer = styled.div``;

const ModernInput = styled(Input)``;

const ModernInputNumber = styled(InputNumber)``;

const ModernSelect = styled(Select)``;

const ModernDatePicker = styled(DatePicker)``;

const ModernRadio = styled(Radio)`
  .ant-radio-checked .ant-radio-inner {
    border-color: #6a82fb;
    background-color: #6a82fb;
  }
`;

const RecurringSection = styled.div`
  background: #fafafa;
  padding: 16px;
  border-radius: 4px;
  border: 1px solid #d9d9d9;
  margin-bottom: 8px;
`;

const RecurringFields = styled.div`
  display: flex;
  gap: 16px;
`;

const DaySelector = styled.div`
  display: flex;
  gap: 8px;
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

// Styled prompt section
const PromptContainer = styled.div`
  background: #f5f5f5;
  border-radius: 6px;
  padding: 16px;
  margin-top: 30px;
  color: #595959;
  font-size: 15px;
`;

const PromptLabel = styled.div`
  font-weight: 600;
  color: #888;
  margin-bottom: 8px;
  font-size: 13px;
`;

const PromptText = styled.div`
  color: #888;
  white-space: pre-wrap;
  word-break: break-word;
`;

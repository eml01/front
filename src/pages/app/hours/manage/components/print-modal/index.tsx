import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { getDatePickerRangeByType, hasFeature } from '@/utils';
import { Button, Form, message, Modal } from 'antd';
import { useForm, useWatch } from 'antd/es/form/Form';
import { Moment } from 'moment';
import React, { FC, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { usePrintSchedule } from '../../../../components/hooks';
import { multiLineSuccessMessage } from '../../../../components/popup-messages';
import { PickerType } from '../../redux/store';
import {
  CompactViewField,
  DirectDownload,
  ExportFormatField,
  MergeSectionsField,
  OrderByField,
  OrderDirection,
  PrintAttributesField,
  PrintComments,
  PrintCostField,
  PrintHours,
  PrintNotPublishedField,
  PrintSectionsField,
  PrintSkillsField,
  PrintStatusField,
  PrintTags,
  PrintTasksField,
  RangeField,
  RangePickerField,
  SectionsField,
  ShiftTypeField,
  SkillsField,
  UserStatusField,
} from './components';

type ModalPrintScheduleProps = {
  visible: boolean;
  picker: PickerType;
  selectedDate: Moment;
  onVisibilityChange: (visible: boolean) => void;
  className?: string;
};

const DEFAULT_SCHEDULE_PRINT_VALUES = {
  users: ['all'],
  user_status: ['all'],
  skills: ['all'],
  attributes: ['all'],
  shyft_type: [1, 2, 3],
  sections: ['all'],
  costs: false,
  mergeSections: false,
  export_format: 'pdf',
  order_by: 'skill',
  order_direction: 'asc',
  showSections: false,
  showAttributes: false,
  showSkills: false,
  showUserCategories: false,
  showTasks: false,
  includeUnpublished: false,
  showComments: false,
  showHours: false,
  showTags: false,
  compactView: false,
};

const Index: FC<ModalPrintScheduleProps> = ({ visible, picker, selectedDate, onVisibilityChange, className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, features, featuresContext, sections },
  } = useContext(AppContext);
  // an account can have the feature without ever creating a section: hide the section options then
  const hasSections = hasFeature(features, FeatureSlug.SECTIONS) && sections.length > 0;
  const defaultViewRange = getDatePickerRangeByType(selectedDate, picker);
  const [form] = useForm();
  const storageInitialValues = localStorage.getItem(`print_modal_values_${activeDepartmentId}`);
  const initialValues = storageInitialValues ? JSON.parse(storageInitialValues) : DEFAULT_SCHEDULE_PRINT_VALUES;
  const [range, setRange] = useState(picker === 'services' ? 'week' : picker);
  const [dateRange, setDateRange] = useState<Moment[]>(defaultViewRange);
  const [directDownload, setDirectDownload] = useState(true);
  const [directDownloadDisabled, setDirectDownloadDisabled] = useState(false);
  const [compactView, setCompactView] = useState(Boolean(initialValues.compactView));
  const { printSchedule, isLoading } = usePrintSchedule(
    () => {
      multiLineSuccessMessage(
        t('schedule.print.success-message-one'),
        [t('schedule.print.success-message-two'), t('schedule.print.success-message-three')],
        5,
      );
      onClose();
    },
    () => {
      message.success(t('schedule.print.success-direct-download'));
      onClose();
    },
    directDownload,
  );

  const watchRange = useWatch('range', form);

  useEffect(() => {
    onDateRangeChange(picker === 'services' ? 'week' : picker);
  }, [picker, selectedDate]);

  useEffect(() => {
    let isOneUnitLong;
    if (range === 'day') {
      isOneUnitLong = dateRange[1].diff(dateRange[0], 'day') === 0;
    } else if (range === 'week' || range === 'operational') {
      isOneUnitLong = dateRange[1].diff(dateRange[0], 'week') === 0;
    } else if (range === 'month') {
      isOneUnitLong = dateRange[1].diff(dateRange[0], 'month') === 0;
    }

    if (typeof isOneUnitLong === 'boolean') {
      setDirectDownloadDisabled(!isOneUnitLong);
      setDirectDownload(isOneUnitLong);
    }
  }, [dateRange, range]);

  useEffect(() => {
    if (!visible) {
      // Reset states when modal is closed
      const rangeType = picker === 'services' ? 'week' : picker;
      onDateRangeChange(rangeType);
      onDateChange([defaultViewRange[0], defaultViewRange[1]], rangeType);
    }
  }, [visible]);

  const onFinish = (values: any) => {
    // the compact layout only exists for the week view
    const isCompactView = values.range === 'week' && compactView;

    printSchedule({
      startDate: values.date_range[0].format('YYYY-MM-DD'),
      endDate: values.date_range[1].format('YYYY-MM-DD'),
      viewType: values.range,
      fileType: values.export_format,
      shiftTypes: values.shyft_type,
      skills: values?.skills?.[0] === 'all' ? [] : values.skills,
      sections: values?.sections?.[0] === 'all' ? [] : values.sections,
      userCategories: values.user_status?.[0] === 'all' ? [] : values.user_status,
      showSections: values.showSections,
      showAttributes: values.showAttributes,
      showSkills: values.showSkills,
      showCosts: values.costs,
      showTasks: values.showTasks,
      showUserCategories: values.showUserCategories,
      mergeSections: values.mergeSections,
      includeUnpublished: values.includeUnpublished,
      showComments: values.showComments,
      showHours: values.showHours,
      showTags: values.showTags,
      orderBy: values.order_by,
      orderDirection: values.order_direction,
      compactView: isCompactView,
      directDownload,
    });
    localStorage.setItem(
      `print_modal_values_${activeDepartmentId}`,
      JSON.stringify({ ...values, compactView: isCompactView }),
    );
  };

  const onDateRangeChange = (newRangeType: 'day' | 'operational' | 'week' | 'month') => {
    const formValues = form.getFieldsValue();
    const newDateRange = getDatePickerRangeByType(selectedDate, newRangeType);
    form.setFieldsValue({
      ...formValues,
      range: newRangeType,
      date_range: newDateRange,
    });
    setRange(newRangeType);
    setDateRange(newDateRange);
  };

  const onDateChange = (newDates: [Moment, Moment], rangeType: PickerType) => {
    let newDatesByRange: [Moment, Moment] | null = null;
    if (rangeType === 'week') {
      newDatesByRange = [newDates[0].startOf('isoWeek'), newDates[1].endOf('isoWeek')];
    }
    if (rangeType === 'month') {
      newDatesByRange = [newDates[0].startOf('month'), newDates[1].endOf('month')];
    }

    const formValues = form.getFieldsValue();
    form.setFieldsValue({ ...formValues, date_range: newDatesByRange || newDates });
    setDateRange(newDatesByRange || newDates);
  };

  const onClose = () => {
    onVisibilityChange(false);
    form.resetFields();
  };

  const handleSelect = (key: string, values: string[]) => {
    form.setFieldsValue({ [key]: values[values.length - 1] === 'all' ? ['all'] : values.filter((v) => v !== 'all') });
    form.validateFields([key]);
  };

  return (
    <Modal
      className={className}
      width={700}
      destroyOnClose
      visible={visible}
      maskClosable={false}
      title={t('schedule.print.title')}
      confirmLoading={isLoading}
      onCancel={() => onClose()}
      footer={
        <div className={'footer-wrapper'}>
          {range === 'week' && <CompactViewField checked={compactView} onChange={setCompactView} />}
          <DirectDownload
            checked={directDownload}
            disabled={directDownloadDisabled}
            onChangeDirectDownload={(newChecked) => setDirectDownload(newChecked)}
          />
          <Button onClick={onClose} danger type="primary">
            {t('general.cancel')}
          </Button>
          <Button onClick={() => form.submit()} type="primary" loading={isLoading}>
            OK
          </Button>
        </div>
      }
    >
      <Form
        layout="vertical"
        size="large"
        form={form}
        onFinish={onFinish}
        initialValues={{
          ...initialValues,
          date_range: getDatePickerRangeByType(selectedDate, range),
          range: range,
        }}
      >
        <div className={'rangeFormatWrapper'}>
          <RangeField onChange={(newValue) => onDateRangeChange(newValue)} />
          <ExportFormatField />
        </div>

        <div className={'row'}>
          <RangePickerField range={range} onChange={(newValues) => onDateChange(newValues, range)} />
          <SectionsField onChange={(newValues) => handleSelect('sections', newValues)} />
        </div>

        <div className={'row'}>
          <UserStatusField onChange={(newValues) => handleSelect('user_status', newValues)} />
          <SkillsField onchange={(newValues) => handleSelect('skills', newValues)} />
        </div>

        <div className={'row'}>
          <div style={{ width: 'calc(50% - 10px)' }}>
            <ShiftTypeField />
            <div className={'row'}>
              <OrderByField />
              <OrderDirection />
            </div>
          </div>
          <div className="options">
            <PrintNotPublishedField />
            {hasFeature(features, FeatureSlug.TASKS) && <PrintTasksField />}
            {hasFeature(features, FeatureSlug.ATTRIBUTES) && <PrintAttributesField />}
            {hasFeature(features, FeatureSlug.SKILLS) && <PrintSkillsField />}
            <PrintStatusField />
            {hasSections && <PrintSectionsField />}
            {hasSections && <MergeSectionsField />}
            <PrintCostField />
            <PrintComments />
            {watchRange === 'month' && <PrintHours />}
            {watchRange === 'week' && <PrintTags />}
          </div>
        </div>
      </Form>
    </Modal>
  );
};

const ModalPrintScheduleStyled = styled(Index)`
  .ant-modal-title {
    color: ${colors.green};
    font-size: 21px;
    font-weight: bold;
  }

  .row {
    display: flex;
    gap: 20px;

    .ant-form-item {
      flex: 1;
    }
  }

  .rangeFormatWrapper {
    display: flex;
    gap: 20px;
    justify-content: space-between;

    .rangeWrapper {
      flex: 1;

      .ant-radio-group {
        width: 100%;
        display: flex;
        text-align: center;
      }

      .ant-radio-button-wrapper {
        flex: 1;
      }
    }
  }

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

  .ant-picker {
    width: 100%;
  }

  .ant-select-selection-item,
  .ant-picker-input input {
    font-size: 14px;
    color: #626a7c;
  }

  .options {
    .ant-form-item-control-input {
      min-height: 24px !important;
    }
  }

  .footer-wrapper {
    display: flex;
    align-items: center;
    justify-content: flex-end;

    .compact-view-wrapper {
      display: flex;
      align-items: center;
      margin-right: auto;
    }

    .question-mark-wrapper {
      border: 1px solid black;
      border-radius: 50%;
      margin-right: 20px;
      font-size: 10px;
    }
  }
`;

export default ModalPrintScheduleStyled;

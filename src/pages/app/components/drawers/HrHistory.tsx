import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { EXIT_REASONS, IHrHistory } from '@/types/hr/history.model';
import { IUser } from '@/types/user.model';
import { handleError, REGIME_TYPES } from '@/utils';
import { Button, DatePicker, Drawer, Form, Input, InputNumber, message, Select } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  visible: boolean;
  hrHistory?: IHrHistory | null;
  user?: IUser;
  onClose: () => void;
}

const DrawerHrHistory: React.FC<Props> = ({ className, visible, hrHistory, user, onClose }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { drawerWidth } = useWindowSize();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const {
    state: { userCategories, loadingUserCategories, activeDepartmentId },
  } = useContext(AppContext);

  useEffect(() => {
    if (!hrHistory) {
      form.resetFields();
      return;
    }

    form.setFieldsValue({
      ...hrHistory,
      start: moment(hrHistory.start),
      end: hrHistory.end ? moment(hrHistory.end) : null,
    });
  }, [hrHistory]);

  const onFinish = async (values: any) => {
    setIsSaving(true);

    if (hrHistory && hrHistory.id) {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/hr/history/${hrHistory.id}`,
          {
            ...values,
            start: values.start.format('YYYY-MM-DD'),
            end: values.end ? values.end.format('YYYY-MM-DD') : null,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(({ data }) => {
          message.success(t('USERS.HR_HISTORY.HR_HISTORY_UPDATED'));
          onClose();
        })
        .catch((error) => {
          handleError(error);
        });
    } else {
      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/hr/history`,
          {
            ...values,
            start: values.start.format('YYYY-MM-DD'),
            end: values.end ? values.end.format('YYYY-MM-DD') : null,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(({ data }) => {
          message.success(t('USERS.HR_HISTORY.HR_HISTORY_CREATED'));
          onClose();
        })
        .catch((error) => {
          handleError(error);
        });
    }
    setIsSaving(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={hrHistory?.id ? t('USERS.HR_HISTORY.UPDATE_HR_HISTORY') : t('USERS.HR_HISTORY.ADD_HR_HISTORY')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name="name" label={t('GLOBAL.NAME')}>
          <Input placeholder={t('GLOBAL.NAME')} />
        </Form.Item>
        <div className="flex items-center gap-10">
          <Form.Item name="start" label={t('GLOBAL.START')} rules={[{ required: true }]} className="flex-1">
            <DatePicker placeholder={t('GLOBAL.START')} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="end" label={t('GLOBAL.END')} className="flex-1">
            <DatePicker placeholder={t('GLOBAL.END')} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        {/* Only a period that ended says why. */}
        <Form.Item noStyle shouldUpdate={(previous, current) => previous.end !== current.end}>
          {({ getFieldValue }) =>
            getFieldValue('end') ? (
              <div className="flex items-center gap-10">
                <Form.Item name="exit_reason" label={t('USERS.EXIT.REASON')} className="flex-1">
                  <Select
                    allowClear
                    getPopupContainer={(trigger) => trigger}
                    placeholder={t('USERS.EXIT.REASON')}
                    options={EXIT_REASONS.map((reason) => ({ value: reason, label: t(`USERS.EXIT.REASONS.${reason}`) }))}
                  />
                </Form.Item>
                <Form.Item name="exit_note" label={t('USERS.EXIT.NOTE')} className="flex-1">
                  <Input placeholder={t('USERS.EXIT.NOTE_PLACEHOLDER')} maxLength={1000} />
                </Form.Item>
              </div>
            ) : null
          }
        </Form.Item>
        <Form.Item name="user_category_id" label={t('GLOBAL.STATUS')}>
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            placeholder={t('GLOBAL.STATUS')}
            optionFilterProp="children"
            loading={loadingUserCategories}
            disabled={loadingUserCategories}
            allowClear={true}
            filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            {userCategories.map((status) => (
              <Select.Option key={status.id} value={status.id} title={status.name}>
                {status.name}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
        <div className="flex items-center gap-10">
          <Form.Item name="salary" label={t('GLOBAL.SALARY')} className="flex-1">
            <InputNumber placeholder={t('GLOBAL.SALARY')} style={{ width: '100%' }} addonAfter="€" />
          </Form.Item>
          <Form.Item name="salary_period" label={t('CONTRACTS.FORM.SALARY_PERIOD')} className="flex-1">
            <Select
              allowClear
              getPopupContainer={(trigger) => trigger}
              placeholder={t('CONTRACTS.FORM.SALARY_PERIOD')}
              optionFilterProp="children"
              style={{ width: '100%' }}
            >
              <Select.Option value="0">{t('GLOBAL.HOUR')}</Select.Option>
              <Select.Option value="1">{t('GLOBAL.DAY')}</Select.Option>
              <Select.Option value="2">{t('GLOBAL.WEEK')}</Select.Option>
              <Select.Option value="3">{t('GLOBAL.MONTH')}</Select.Option>
            </Select>
          </Form.Item>
        </div>
        <div className="flex items-center gap-10">
          <Form.Item name="day_hours" label={t('GLOBAL.DAY_HOURS')} className="flex-1">
            <InputNumber placeholder={t('GLOBAL.DAY_HOURS')} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="week_hours" label={t('GLOBAL.WEEK_HOURS')} className="flex-1">
            <InputNumber placeholder={t('GLOBAL.WEEK_HOURS')} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <div className="flex items-center gap-10">
          <Form.Item name="week_days" label={t('GLOBAL.WEEK_DAYS')} className="flex-1">
            <InputNumber placeholder={t('GLOBAL.WEEK_DAYS')} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="year_dayoffs" label={t('GLOBAL.YEAR_DAYOFFS')} className="flex-1">
            <InputNumber placeholder={t('GLOBAL.YEAR_DAYOFFS')} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item
          name="worktime_plan"
          label={<span style={{ display: 'flex', alignItems: 'center' }}>{t('GLOBAL.REGIME')}</span>}
        >
          <Select
            allowClear
            getPopupContainer={(trigger) => trigger}
            placeholder={t('GLOBAL.REGIME')}
            optionFilterProp="children"
          >
            {REGIME_TYPES.map((type) => {
              return (
                <Select.Option key={`regime_${type}`} value={type.toLowerCase()}>
                  {t(`CONTRACTS.REGIME_TYPES.${type}`)}
                </Select.Option>
              );
            })}
          </Select>
        </Form.Item>
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default DrawerHrHistory;

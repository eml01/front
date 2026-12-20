import React, { useCallback, useEffect, useMemo, useState } from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import ScrollToTop from '@/components/ScrollToTop';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import { CONTRACT_TYPES } from '../utils';
import { useCreateDpaeManual } from '../hooks/use-create-dpae-manual';
import { useUpdateDpaeManual } from '../hooks/use-update-dpae-manual';
import { useDpaeSettings } from '../hooks/use-dpae-settings';
import DpaeSettingsBanner from './DpaeSettingsBanner';
import { useProfile } from '@/pages/app/team/collaborators/collaborator/overview/profile/hooks';
import { FormSelect } from '@/pages/app/components/form/form-select';
import {
  Alert,
  Button,
  DatePicker,
  Drawer,
  Form,
  InputNumber,
  Select,
  TimePicker,
  message,
} from 'antd';

import type { IUser } from '@/types/user.model';
import type { DpaeDetail, DpaeManualFormValues } from '../type';

type DrawerCreateDpaeManualProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (dpaeId: number) => void;
  mode?: 'create' | 'edit';
  dpaeId?: number | null;
  dpaeToEdit?: DpaeDetail | null;
  className?: string;
}

const DrawerCreateDpaeManual: React.FC<DrawerCreateDpaeManualProps> = ({
  visible,
  onClose,
  onSuccess,
  mode = 'create',
  dpaeId = null,
  dpaeToEdit = null,
  className,
}) => {
  const history = useHistory();
  const { t } = useTranslation();
  const { drawerWidth } = useWindowSize();
  const { activeDepartmentId, users, loadingUsers } = useAppState();

  const [form] = Form.useForm<DpaeManualFormValues>();
  const [missingProfileFields, setMissingProfileFields] = useState<string[]>([]);
  const selectedUserId = Form.useWatch('ressource_record_id', form);

  const { isReady: settingsReady, isComplete: settingsComplete } = useDpaeSettings();
  const settingsIncomplete = settingsReady && !settingsComplete;

  const isEditMode = mode === 'edit' && !!dpaeId;

  const { createDpaeManual: createDpaeManualMutate, isLoading: creating } = useCreateDpaeManual(
    (newDpaeId) => {
      message.success(t('dpae.create-success'));
      onClose();
      onSuccess?.(newDpaeId);
    },
    (err: any) => handleError(err),
  );

  const { updateDpaeManual: updateDpaeManualMutate, isLoading: updating } = useUpdateDpaeManual(
    dpaeId || 0,
    (updatedDpaeId) => {
      message.success(t('dpae.create-success'));
      onClose();
      onSuccess?.(updatedDpaeId);
    },
    (err: any) => handleError(err),
  );

  const { loadingProfile } = useProfile(selectedUserId || '', !!selectedUserId, (data) => {
    const { data: profileData } = data;
    const primaryAddress = profileData.addresses?.[0];
    const address =
      `${primaryAddress?.line1 ?? ''} ${primaryAddress?.houseNumber ?? ''} ${primaryAddress?.postBox ?? ''}`.trim();
    const missingFields: string[] = [];

    if (!profileData.firstName) missingFields.push(t('GLOBAL.FIRSTNAME'));
    if (!profileData.lastName) missingFields.push(t('GLOBAL.LASTNAME'));
    if (!profileData.birthDate) missingFields.push(t('GLOBAL.BIRTH_DATE'));
    if (!profileData.nationalNumber) missingFields.push(t('GLOBAL.NATIONAL_NUMBER'));
    if (!address) missingFields.push(t('GLOBAL.ADDRESS'));
    if (!primaryAddress?.city) missingFields.push(t('GLOBAL.CITY'));

    setMissingProfileFields(missingFields);
  });

  const missingProfileMessage = useMemo(() => {
    if (!missingProfileFields.length) return '';
    return t('dpae.create-modal.missing-profile-info', { fields: missingProfileFields.join(', ') });
  }, [missingProfileFields]);

  useEffect(() => {
    if (visible) {
      if (isEditMode && dpaeToEdit) {
        const initialEmployeeUserId = dpaeToEdit.employee?.record_id ?? undefined;
        form.setFieldsValue({
          ressource_record_id: initialEmployeeUserId,
          contract: {
            start_date: dpaeToEdit.contract?.start_date ? moment(dpaeToEdit.contract.start_date) : null,
            start_time: dpaeToEdit.contract?.start_time ? moment(dpaeToEdit.contract.start_time, ['HH:mm', 'HH:mm:ss']) : null,
            end_date: dpaeToEdit.contract?.end_date ? moment(dpaeToEdit.contract.end_date) : null,
            type: dpaeToEdit.contract?.type ?? 'CDI',
            hours_week: dpaeToEdit.contract?.hours_week ?? null,
          },
        });
      } else {
        form.setFieldsValue({
          ressource_record_id: undefined,
          contract: {
            start_time: moment('00:00', 'HH:mm'),
            end_date: null,
            type: 'CDI',
            hours_week: null,
          },
        });
      }
    } else {
      setMissingProfileFields([]);
      form.resetFields();
    }
  }, [
    visible,
    isEditMode,
    dpaeToEdit,
    form,
  ]);

  const onFinish = (values: DpaeManualFormValues) => {
    const payload = {
      department_id: Number(activeDepartmentId!),
      ressource_record_id: values.ressource_record_id || '',
      contract_start_date: values.contract.start_date
        ? values.contract.start_date.format('YYYY-MM-DD')
        : '',
      contract_start_time: values.contract.start_time
        ? values.contract.start_time.format('HH:mm')
        : '00:00',
      contract_end_date: values.contract.end_date
        ? values.contract.end_date.format('YYYY-MM-DD')
        : null,
      contract_type: values.contract.type,
      contract_hours_week: values.contract.hours_week ?? null,
    };

    if (isEditMode && dpaeId) {
      updateDpaeManualMutate(payload);
      return;
    }

    createDpaeManualMutate(payload);
  };

  const handleCancel = () => {
    setMissingProfileFields([]);
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title={isEditMode ? t('dpae.edit') : t('dpae.create')}
      placement="right"
      visible={visible}
      onClose={handleCancel}
      width={drawerWidth}
      destroyOnClose
      forceRender
      maskClosable={false}
      className={className}
    >
      <ScrollToTop />
      <Form
        form={form}
        layout="vertical"
        size='large'
        onFinish={onFinish}
        scrollToFirstError
      >
        <DpaeSettingsBanner />
        <fieldset>
          <legend>
            {t('dpae.detail.employee')}
          </legend>
          {!!missingProfileFields.length && selectedUserId && (
            <div className="profile-missing-info">
              <Alert
                type="error"
                showIcon
                message={missingProfileMessage}
                action={
                  <Button
                    type="link"
                    size="small"
                    onClick={() => history.push(`/app/team/collaborators/${selectedUserId}/profile/profile-details`)}
                  >
                    <Icon icon={['fas', 'arrow-up-right-from-square']} />
                  </Button>
                }
              />
            </div>
          )}
          <FormSelect
            name="ressource_record_id"
            label={t('GLOBAL.USER')}
            required
            placeholder={t('FORMS.USER_PLACEHOLDER')}
            loading={loadingUsers || (!!selectedUserId && loadingProfile)}
            formItemProps={{ rules: [{ required: true }] }}
            selectProps={{
              disabled: isEditMode,
              filterOption: (input, option) =>
                String(option?.children ?? '')
                  .toLowerCase()
                  .includes(input.toLowerCase()),
              getPopupContainer: (trigger) => trigger.parentElement || document.body,
            }}
          >
            {users?.map((user: IUser) => (
              <Select.Option key={user.recordId} value={String(user.recordId)}>
                {`${user.firstname || ''} ${user.lastname || ''}`.trim() || user.displayName || user.recordId}
              </Select.Option>
            ))}
          </FormSelect>
        </fieldset>

        <fieldset>
          <legend>
            {t('dpae.detail.declaration-info')}
          </legend>
          <Form.Item
            name={['contract', 'start_date']}
            label={t('GLOBAL.START_DATE')}
            rules={[{ required: true }]}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="L"
              allowClear={false}
              disabledDate={(current) => !!current && current.isBefore(moment().startOf('day'), 'day')}
            />
          </Form.Item>
          <Form.Item
            name={['contract', 'start_time']}
            label={t('dpae.create-modal.start-time')}
            rules={[{ required: true }]}
          >
            <TimePicker format="HH:mm" style={{ width: '100%' }} allowClear={false} />
          </Form.Item>
          <Form.Item
            name={['contract', 'end_date']}
            label={t('GLOBAL.END_DATE')}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="L"
              allowClear={false}
              disabledDate={(current) => !!current && current.isBefore(moment().startOf('day'), 'day')}
            />
          </Form.Item>
          <div className="contract-row">
            <FormSelect
              name={['contract', 'type']}
              label={t('dpae.columns.contract-type')}
              required
              formItemProps={{
                className: 'contract-row-item',
              }}
              selectProps={{ allowClear: false }}
            >
              {CONTRACT_TYPES.map((type) => (
                <Select.Option key={type} value={type}>
                  {t(`dpae.contract-types.${type}`)}
                </Select.Option>
              ))}
            </FormSelect>
            <Form.Item
              name={['contract', 'hours_week']}
              label={t('dpae.detail.hours-week')}
              className="contract-row-item"
            >
              <InputNumber className="full-width-picker" min={0} />
            </Form.Item>
          </div>
        </fieldset>
        <div className="actions-container">
          <div className="actions">
            <Button onClick={handleCancel} type="primary" danger>{t('GLOBAL.CANCEL')}</Button>
            <Button type="primary" htmlType="submit" loading={creating || updating} disabled={!!missingProfileFields.length || settingsIncomplete}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

const DrawerCreateDpaeManualStyled = styled(DrawerCreateDpaeManual)`
  .ant-form-item {
    margin-bottom: 10px;
  }

  fieldset {
    border: none;
    margin: 20px 0 0;
    padding: 0;

    &:first-child {
      margin-top: 0;
    }
  }

  legend {
    font-weight: 600;
    margin-bottom: 12px;
    font-size: 13px;
    color: ${colors.green};
  }

  .contract-row {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .contract-row-item {
    flex: 1;
  }

  .profile-missing-info {
    margin-bottom: 12px;
  }
`;

export default DrawerCreateDpaeManualStyled;

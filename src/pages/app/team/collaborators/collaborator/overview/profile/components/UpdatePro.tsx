import React, { FC, useEffect, useState } from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import FormActions from '../../FormActions';
import PhoneInput from 'react-phone-input-2';
import { useUpdateUpUser } from '../hooks';
import { useForm, useWatch } from 'antd/es/form/Form';
import { Alert, Button, Col, Form, message, Row } from 'antd';
import { useUpdateProUser } from '../hooks/use-update-pro-user';
import { useSyncWithUpdatePro } from '../hooks/use-sync-with-update-pro';
import { FormDate, FormInput, FormSelect, FormSwitch } from '@/pages/app/components/form';
import { useUpdateProPreferenceDetails } from '../hooks/use-update-pro-preference-details';
import { useTranslation } from 'react-i18next';

type UpdateProProps = {
  userRecordId: string;
  className?: string;
};

const UpdatePro: FC<UpdateProProps> = ({ userRecordId, className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = useForm();
  const [formHasChanged, setFormHasChanged] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const extractSyncErrorMessage = (error: unknown): string => {
    const typedError = error as { response?: { errors?: unknown; data?: { errors?: unknown } } };
    const source = typedError?.response?.data?.errors ?? typedError?.response?.errors;

    if (source) {
      const first = Object.values(source as Record<string, unknown>).flat(1)[0];

      if (typeof first === 'string' && first) {
        return first;
      }
    }

    return '';
  };

  const { updateProUser, loadingUpdateProUser } = useUpdateProUser(userRecordId);
  const { updateProPreferenceDetails, loadingUpdateProPreferenceDetails } = useUpdateProPreferenceDetails();
  const { updateUpUser, isLoading: updateUserLoading } = useUpdateUpUser(userRecordId, () => {
    setFormHasChanged(false);
    message.success(t('users.profile.update-pro.user-details-updated'));
  });
  const { syncWithUpdatePro, isLoading: syncLoading } = useSyncWithUpdatePro(
    userRecordId,
    () => {
      setSyncError(null);
      setFormHasChanged(false);
      message.success(t('users.profile.update-pro.sync-to-update-pro-successful'));
    },
    (err) => setSyncError(extractSyncErrorMessage(err) || t('GLOBAL.GENERAL_ERROR')),
  );

  const retiredWatch = useWatch('isRetired', form);
  const maritalStatusWatch = useWatch('maritalStatus', form);

  useEffect(() => {
    setFormHasChanged(false);
    setSyncError(null);
  }, [userRecordId]);

  useEffect(() => {
    if (!loadingUpdateProUser) {
      if (!updateProUser) {
        form.resetFields();
        return;
      }

      form.setFieldsValue({
        workerClassId: updateProUser.workerClassId,
        reasonForEmployment: updateProUser.reasonForEmployment,
        modeOfTransport: updateProUser.modeOfTransport,
        functionId: updateProUser.functionId,
        iceMobileNumber: updateProUser.iceMobileNumber,
        yearsOfExperience: updateProUser.yearsOfExperience,
        retiredDate: updateProUser.retiredDate ? moment(updateProUser.retiredDate) : null,
        handicapped: updateProUser.handicapped,
        isRetired: updateProUser.isRetired,
        maritalStatus: updateProUser.maritalStatus,
        weddingDate: updateProUser.weddingDate ? moment(updateProUser.weddingDate) : null,
        hasDependantSpouse: updateProUser.hasDependantSpouse,
        spouseHandicapped: updateProUser.spouseHandicapped,
        childrenDependant: updateProUser.childrenDependant,
        childrenHandicapped: updateProUser.childrenHandicapped,
        elderlyDependant: updateProUser.elderlyDependant,
        spouseHasIncome: updateProUser.spouseHasIncome,
        othersDependant: updateProUser.othersDependant,
        othersHandicapped: updateProUser.othersHandicapped,
        elderlyHandicapped: updateProUser.elderlyHandicapped,
        elderlyCare: updateProUser.elderlyCare,
      });
    }
  }, [updateProUser, loadingUpdateProUser]);

  const onFormReset = () => {
    setFormHasChanged(false);
    form.resetFields();
  };

  if (loadingUpdateProUser || loadingUpdateProPreferenceDetails) {
    return null;
  }

  return (
    <div className={className}>
      <Form form={form} layout="vertical" onValuesChange={() => setFormHasChanged(true)} onFinish={updateUpUser}>
        <span className={'title'}>
          <Button
            type={'primary'}
            loading={syncLoading}
            onClick={() => {
              setSyncError(null);
              syncWithUpdatePro(form.getFieldsValue());
            }}
          >
            <Icon icon={['fas', 'arrows-rotate']} size={'sm'} />
            {t('users.profile.update-pro.sync-to-update-pro')}
          </Button>
        </span>
        {syncError && (
          <Alert
            type={'error'}
            showIcon
            closable
            onClose={() => setSyncError(null)}
            message={syncError}
            style={{ marginBottom: 15 }}
          />
        )}
        <Row gutter={[15, 0]}>
          <Col span={8}>
            <FormSelect
              name={'workerClassId'}
              label={t('users.profile.update-pro.worker-class')}
              required
              selectProps={{
                options: updateProPreferenceDetails.worker_classes.map((l) => ({ label: l.label, value: l.id })),
              }}
            />
          </Col>
          <Col span={8}>
            <FormSelect
              name={'reasonForEmployment'}
              label={t('users.profile.update-pro.reason-for-employment')}
              required
              selectProps={{
                options: updateProPreferenceDetails.reasons_for_employment.map((l) => ({
                  label: l.label,
                  value: l.id,
                })),
              }}
            />
          </Col>
          <Col span={8}>
            <FormSelect
              name={'modeOfTransport'}
              label={t('users.profile.update-pro.mode-of-transportation')}
              required
              selectProps={{
                options: updateProPreferenceDetails.modes_of_transport.map((l) => ({ label: l.label, value: l.id })),
              }}
            />
          </Col>
          <Col span={8}>
            <FormSelect
              name={'functionId'}
              label={t('users.profile.update-pro.function')}
              required
              selectProps={{
                options: updateProPreferenceDetails.functions.map((l) => ({ label: l.description, value: l.id })),
              }}
            />
          </Col>
          <Col span={8}>
            <Form.Item name={'iceMobileNumber'} label={t('users.profile.update-pro.ice-mobile-number')} required>
              <PhoneInput inputClass={'number-input'} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <FormInput name={'yearsOfExperience'} label={t('users.profile.update-pro.years-of-experience')} required />
          </Col>
          {retiredWatch && (
            <Col span={8}>
              <FormDate
                name={'retiredDate'}
                label={t('users.profile.update-pro.retired-date')}
                required={!!retiredWatch}
              />
            </Col>
          )}
        </Row>
        <Row>
          <Col span={8}>
            <FormSwitch
              name={'handicapped'}
              label={t('users.profile.update-pro.handicapped')}
              formItemProps={{ className: 'switch-field' }}
            />
            <FormSwitch
              name={'isRetired'}
              label={t('users.profile.update-pro.retired')}
              formItemProps={{ className: 'switch-field' }}
            />
          </Col>
        </Row>
        <span className={'title'}>{t('users.profile.update-pro.family-situation')}</span>
        <Row gutter={[15, 0]}>
          <Col span={8}>
            <FormSelect
              name={'maritalStatus'}
              label={t('users.profile.update-pro.marital-status')}
              required
              selectProps={{
                options: updateProPreferenceDetails.marital_statuses.map((l) => ({ label: l.label, value: l.id })),
              }}
            />
            {maritalStatusWatch === '1' && (
              <FormDate name={'weddingDate'} label={t('users.profile.update-pro.wedding-date')} />
            )}
          </Col>
          {maritalStatusWatch === '1' && (
            <Col span={8} className={'spouse-checkboxes'}>
              <FormSwitch
                name={'hasDependantSpouse'}
                label={t('users.profile.update-pro.dependant-spouse')}
                formItemProps={{ className: 'switch-field' }}
              />
              <FormSwitch
                name={'spouseHandicapped'}
                label={t('users.profile.update-pro.spouse-is-handicapped')}
                formItemProps={{ className: 'switch-field' }}
              />
              <FormSwitch
                name={'spouseHasIncome'}
                label={t('users.profile.update-pro.spouse-has-income')}
                formItemProps={{ className: 'switch-field' }}
              />
            </Col>
          )}
        </Row>
        <Row gutter={[15, 0]}>
          <Col span={6}>
            <FormInput name={'childrenDependant'} label={t('users.profile.update-pro.children-dependant')} />
          </Col>
          <Col span={6}>
            <FormInput name={'childrenHandicapped'} label={t('users.profile.update-pro.children-handicapped')} />
          </Col>
          <Col span={6}>
            <FormInput name={'othersDependant'} label={t('users.profile.update-pro.others-dependant')} />
          </Col>
          <Col span={6}>
            <FormInput name={'othersHandicapped'} label={t('users.profile.update-pro.others-handicapped')} />
          </Col>
          <Col span={8}>
            <FormInput name={'elderlyDependant'} label={t('users.profile.update-pro.elderly-dependant')} />
          </Col>
          <Col span={8}>
            <FormInput name={'elderlyHandicapped'} label={t('users.profile.update-pro.elderly-handicapped')} />
          </Col>
          <Col span={8}>
            <FormInput name={'elderlyCare'} label={t('users.profile.update-pro.elderly-care')} />
          </Col>
        </Row>
        <FormActions saving={updateUserLoading} onReset={onFormReset} active={formHasChanged} />
      </Form>
    </div>
  );
};

const UpdateProStyled = styled(UpdatePro)`
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: ${colors.green};
    font-weight: 600;
    font-size: 15px;
    margin-bottom: 15px;
    width: 100%;

    svg {
      margin-right: 5px;
    }

    button {
      margin-left: auto;
    }
  }

  .switch-field {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;

    .ant-form-item-control {
      max-width: fit-content;
    }
  }

  .number-input {
    width: 100%;
    height: 40px;
    background-color: #f7f8fb;
    border: 1px solid #e2e6ef;
  }

  .ant-picker {
    width: 100%;
  }

  .spouse-checkboxes {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
`;

export default UpdateProStyled;

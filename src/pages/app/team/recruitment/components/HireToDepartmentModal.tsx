import { buildAddress, languageId } from '@/pages/app/team/recruitment/utils/hire';
import { Form, Modal, message } from 'antd';
import moment from 'moment';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDate, FormInput } from '@/pages/app/components/form';
import { useAppState } from '@/hooks/use-app-state';
import { CandidateDetails } from '@/pages/app/team/recruitment/types';
import { useApplicationProfile, useCreatePendingCollaborator } from '@/pages/app/team/recruitment/hooks/useApplications';
import { PendingCollaboratorPayload } from '@/pages/app/team/recruitment/types/applications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';

type Props = {
  open: boolean;
  candidate: CandidateDetails | null;
  applicationId?: string | null;
  onClose: () => void;
  onHired?: () => void;
};

const HireToDepartmentModal: React.FC<Props> = ({ open, candidate, applicationId, onClose, onHired }) => {
  const { t } = useTranslation('recruitment');
  const { activeDepartmentId } = useAppState();
  const [form] = Form.useForm();
  const create = useCreatePendingCollaborator();
  // Board rows only carry the basics; the full profile brings the birthdate,
  // the address and the NISS collected during the trial signature.
  const { data: fullProfile } = useApplicationProfile(open && applicationId ? applicationId : undefined);
  const details = fullProfile?.candidateDetails ?? candidate;
  const ERROR_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'birthDate', 'niss'];

  useEffect(() => {
    if (open && details) {
      form.setFieldsValue({
        firstName: details.firstName,
        lastName: details.lastName,
        email: details.email,
        phone: details.phone ?? undefined,
        niss: details.niss ?? undefined,
        birthDate: details.dateOfBirth ? moment(details.dateOfBirth) : undefined,
      });
    }
  }, [open, details, form]);

  const submit = async () => {
    let values: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      niss?: string;
      birthDate?: moment.Moment;
    };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const payload: PendingCollaboratorPayload = {
      departmentId: Number(activeDepartmentId),
      email: values.email.trim(),
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim(),
      birthDate: values.birthDate ? values.birthDate.format('YYYY-MM-DD') : undefined,
      niss: values.niss?.trim() || undefined,
      languageId: languageId(details?.languagePreference),
      address: details ? buildAddress(details) : undefined,
    };

    create.mutate(payload, {
      onSuccess: (result) => {
        message.success(
          result.newProfile ? t('HIRE.ADDED') : result.reactivated ? t('HIRE.REACTIVATED') : t('HIRE.ALREADY_MEMBER'),
        );
        onClose();
        onHired?.();
      },
      onError: (e) => {
        const err = e as { status?: number; response?: { errors?: Record<string, string[]> } };
        if (err.status === 422 && err.response?.errors) {
          const fields = Object.entries(err.response.errors)
            .filter(([name]) => ERROR_FIELDS.includes(name))
            .map(([name, errors]) => ({ name, errors }));
          if (fields.length) form.setFields(fields);
        }
        message.error(apiErrorMessage(e, t('HIRE.ADD_FAILED')));
      },
    });
  };

  return (
    <Modal
      visible={open}
      title={t('HIRE.ADD_TITLE')}
      okText={t('HIRE.ADD')}
      cancelText={t('HIRE.NOT_NOW')}
      confirmLoading={create.isLoading}
      onOk={submit}
      onCancel={onClose}
      destroyOnClose
      afterClose={() => form.resetFields()}
    >
      <p style={{ color: '#51657a', fontSize: 13, lineHeight: 1.5, marginBottom: 16 }}>{t('HIRE.CREATE_INFO')}</p>
      <Form form={form} layout="vertical" requiredMark>
        <FormInput name="firstName" label={t('HIRE.FIRST_NAME')} required />
        <FormInput name="lastName" label={t('HIRE.LAST_NAME')} required />
        <FormInput
          name="email"
          label={t('HIRE.EMAIL')}
          required
          formItemProps={{ rules: [{ required: true, type: 'email' }] }}
        />
        <FormInput name="phone" label={t('HIRE.PHONE')} required />
        <FormInput name="niss" label={t('HIRE.NISS')} />
        <FormDate
          name="birthDate"
          label={t('HIRE.BIRTH_DATE')}
          dateProps={{ format: 'DD-MM-YYYY', style: { width: '100%' } }}
        />
      </Form>
    </Modal>
  );
};

export default HireToDepartmentModal;

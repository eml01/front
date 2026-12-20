import React, { FC, useEffect } from 'react';
import moment from 'moment/moment';
import styled from 'styled-components';
import EasyPayFields from './easy-pay-fields';
import Addresses from '../components/addresses';
import EasyPayChildren from './easy-pay-children';
import FamilySituations from '../components/family-situations';
import { Alert, Form, Spin } from 'antd';
import { IUser } from '@/types/user.model';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { useProfile } from '../hooks/use-profile';

type EasyPayProps = {
  user: IUser;
  className?: string;
};

const EasyPay: FC<EasyPayProps> = ({ user, className }) => {
  const [form] = useForm();
  const { t } = useTranslation();
  const { profile, loadingProfile } = useProfile(user.recordId!);

  useEffect(() => {
    onReset();
  }, [form, profile]);

  const translationByMissingField: { [$key: string]: string } = {
    firstName: t('GLOBAL.FIRSTNAME'),
    lastName: t('GLOBAL.LASTNAME'),
    birthDate: t('GLOBAL.BIRTH_DATE'),
    gender: t('GLOBAL.GENDER'),
    nationalNumber: t('GLOBAL.NATIONAL_NUMBER'),
    nationality: t('GLOBAL.NATIONALITY'),
    paymentMode: t('general.easy-pay.payment-method'),
    employmentStartingDate: t('general.easy-pay.employment-start-date'),
  };
  const missingRequirements = profile?.data?.external?.missingExportRequirements.filter((m) =>
    Object.keys(translationByMissingField).includes(m),
  );

  const onReset = () => {
    if (!profile) {
      return;
    }

    form.setFieldsValue({
      ...profile.data,
      familySituations: profile.data.familySituations.map((familySituation) => {
        return {
          ...familySituation,
          validFrom: moment(familySituation.validFrom),
          weddingDate: familySituation.weddingDate ? moment(familySituation.weddingDate) : undefined,
          validUntil: familySituation.validUntil ? moment(familySituation.validFrom) : undefined,
          partnerBirthDate: familySituation.partnerBirthDate ? moment(familySituation.partnerBirthDate) : undefined,
          spouseBirthday: familySituation.spouseBirthday ? moment(familySituation.spouseBirthday) : undefined,
        };
      }),
      addresses: profile.data.addresses.map((address) => ({
        ...address,
        validFrom: moment(address.validFrom),
        validUntil: address.validUntil ? moment(address.validFrom) : undefined,
      })),
      children: profile.data.children.map((c) => ({
        ...c,
        birthDate: moment(c.birthDate),
      })),
    });
  };

  return (
    <div className={className}>
      <Spin spinning={loadingProfile}>
        {form && profile && (
          <Form className="container" layout="vertical" form={form} onFinish={() => {}} onReset={onReset}>
            {!!missingRequirements?.length && (
              <Alert
                showIcon
                type="warning"
                message={
                  <span>
                    {t('users.profile.acerta.missing-profile-data')}{' '}
                    <b>{missingRequirements.map((field: string) => translationByMissingField[field]).join(', ')}</b>
                  </span>
                }
              />
            )}{' '}
            <EasyPayFields profile={profile} userRecordId={user?.recordId!} />
            <div style={{ marginTop: 25 }}>
              <FamilySituations profile={profile} form={form} socialSecretary={'easy-pay'} />
            </div>
            <div style={{ marginTop: 25 }}>
              <Addresses profile={profile} form={form} socialSecretary={'easy-pay'} />
            </div>
            <div style={{ marginTop: 25 }}>
              <EasyPayChildren form={form} profile={profile} userRecordId={user?.recordId!} />
            </div>
          </Form>
        )}
      </Spin>
    </div>
  );
};

const EasyPayStyled = styled(EasyPay)``;

export default EasyPayStyled;

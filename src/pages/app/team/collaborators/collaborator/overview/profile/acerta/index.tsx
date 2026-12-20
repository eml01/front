import React, { FC, useEffect } from 'react';
import moment from 'moment/moment';
import styled from 'styled-components';
import AcertaFields from './acerta-fields';
import Addresses from '../components/addresses';
import FamilySituations from '../components/family-situations';
import { Alert, Form, Spin } from 'antd';
import { IUser } from '@/types/user.model';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { useProfile } from '../hooks/use-profile';

type AcertaProps = {
  user: IUser;
  className?: string;
};

const Acerta: FC<AcertaProps> = ({ user, className }) => {
  const [form] = useForm();
  const { profile, loadingProfile } = useProfile(user.recordId!);
  const { t } = useTranslation();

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
        };
      }),
      addresses: profile.data.addresses.map((address) => ({
        ...address,
        validFrom: moment(address.validFrom),
        validUntil: address.validUntil ? moment(address.validFrom) : undefined,
      })),
    });
  };
  const onFinish = (values: any) => {
    console.log(values);
  };

  return (
    <div className={className}>
      <Spin spinning={loadingProfile}>
        {form && profile && (
          <>
            {!!missingRequirements?.length && (
              <Alert
                showIcon
                type="warning"
                message={
                  <span>
                    {t('users.profile.acerta.missing-profile-data')}{' '}
                    <b>
                      {missingRequirements
                        .map((field: string) => translationByMissingField[field])
                        .join(', ')}
                    </b>
                  </span>
                }
              />
            )}{' '}
            <div className="container">
              <AcertaFields profile={profile} userRecordId={user?.recordId!} />
              <Form layout="vertical" form={form} onFinish={onFinish} onReset={onReset}>
                <div style={{ marginTop: 25 }}>
                  <FamilySituations profile={profile} form={form} socialSecretary={'acerta'} />
                </div>
                <div style={{ marginTop: 25 }}>
                  <Addresses profile={profile} form={form} socialSecretary={'acerta'} />
                </div>
              </Form>
            </div>
          </>
        )}
      </Spin>
    </div>
  );
};

const AcertaStyled = styled(Acerta)``;

export default AcertaStyled;

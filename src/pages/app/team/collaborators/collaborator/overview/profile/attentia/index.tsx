import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { Form, Spin } from 'antd';
import { useForm } from 'antd/es/form/Form';
import moment, { Moment } from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Addresses from '../components/addresses';
import FamilySituations from '../components/family-situations';
import HrContracts from '../components/hr-contracts';
import { useProfile } from '../hooks/use-profile';
import { useProfileHrContracts } from './hooks';

interface Props {
  className?: string;
  user: IUser;
}

const Attentia: React.FC<Props> = ({ className, user }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [form] = useForm();

  const [page, setPage] = useState(1);
  const [dates, setDates] = useState<[Moment, Moment]>([
    moment().startOf('month').subtract(1, 'month'),
    moment().endOf('month').add(1, 'month'),
  ]);

  const { profile, loadingProfile } = useProfile(user.recordId!);
  const { profileHrContracts, loading: loadingProfileHrContracts } = useProfileHrContracts(profile?.data.id, dates, page);

  useEffect(() => {
    onReset();
  }, [form, profile, profileHrContracts]);

  const onReset = () => {
    if (!profile || !profileHrContracts) return;
    form.setFieldsValue({
      ...profile.data,
      familySituations: profile.data.familySituations.map((familySituation) => {
        return {
          ...familySituation,
          validFrom: moment(familySituation.validFrom),
          weddingDate: familySituation.weddingDate ? moment(familySituation.weddingDate) : undefined,
          validUntil: familySituation.validUntil ? moment(familySituation.validFrom) : undefined,
        };
      }),
      addresses: profile.data.addresses.map((address) => ({
        ...address,
        validFrom: moment(address.validFrom),
        validUntil: address.validUntil ? moment(address.validFrom) : undefined,
      })),
      profileHrContracts: profileHrContracts?.data.map((profileHrContract) => ({
        ...profileHrContract,
        startDate: moment(profileHrContract.startDate),
        endDate: profileHrContract.endDate ? moment(profileHrContract.endDate) : undefined,
        fireDate: profileHrContract.fireDate ? moment(profileHrContract.fireDate) : undefined,
        hireDate: profileHrContract.hireDate ? moment(profileHrContract.hireDate) : undefined,
        seniorityDate: profileHrContract.seniorityDate ? moment(profileHrContract.seniorityDate) : undefined,
        careerStartDate: profileHrContract.careerStartDate ? moment(profileHrContract.careerStartDate) : undefined,
        wageCompositions: profileHrContract.wageCompositions
          ? profileHrContract.wageCompositions
              .filter((wage) => !wage.default)
              .map((wage) => ({
                ...wage,
                startDate: moment(wage.startDate),
                endDate: moment(wage.endDate),
              }))
          : undefined,
      })),
    });
  };

  const onFinish = (values: any) => {
    console.log(values);
  };

  return (
    <div className={className}>
      <Spin spinning={loading || loadingProfile}>
        {form && profile && (
          <Form className="container" layout="vertical" form={form} onFinish={onFinish} onReset={onReset}>
            <FamilySituations profile={profile} form={form} socialSecretary={'attentia'} />
            <div style={{ marginTop: 25 }}>
              <Addresses profile={profile} form={form} socialSecretary={'attentia'} />
            </div>
            {profileHrContracts && profileHrContracts.missingProfileFields.length > 0 && (
              <div style={{ marginTop: 25 }}>
                <div style={{ backgroundColor: colors.redLight, padding: 20, borderRadius: 10 }}>
                  <h3 style={{ color: colors.red, textDecoration: 'underline' }}>
                    {t('users.profile.hr-contracts.missing-fields')}
                  </h3>
                  <ul>
                    {profileHrContracts.missingProfileFields.map((field) => (
                      <li key={field}>{field}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {profileHrContracts?.hasContractAccess !== false && (
              <div style={{ marginTop: 25 }}>
                <HrContracts
                  profile={profile}
                  profileHrContracts={profileHrContracts}
                  form={form}
                  dates={dates}
                  setDates={setDates}
                  page={page}
                  onPageChange={(newPage) => setPage(newPage)}
                  hideMissingFields
                />
              </div>
            )}
          </Form>
        )}
      </Spin>
    </div>
  );
};

export default styled(Attentia)`
  .ant-collapse-header {
    align-items: center !important;
  }
`;

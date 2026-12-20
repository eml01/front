import React, { FC } from 'react';
import { Col, Form, Input, Row, Select, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { getInterimProvider } from '@/utils';
import PositionSelect from '@/pages/app/components/PositionSelect';
import { useRandstadTalentLocations } from '../hooks/use-randstad-talent-locations';
import { V4GetProfileResponse } from '../types/profile.types';

type RandstadTabProps = {
  profile: V4GetProfileResponse | null;
};

const RandstadTab: FC<RandstadTabProps> = ({ profile }) => {
  const { t } = useTranslation();
  const { features, activeDepartmentId } = useAppState();
  const interimProvider = getInterimProvider(features);

  const { locations: interimLocations, loading: loadingInterimLocations } = useRandstadTalentLocations(
    profile?.data?.randstadTalentId,
    activeDepartmentId!,
    !!profile?.data?.randstadTalentId,
  );

  return (
    <div>
      <h4>
        {interimProvider === 'randstad'
          ? 'Randstad'
          : interimProvider === 'tempoteam'
          ? 'Tempo Team'
          : t('interim.interim-id')}
      </h4>
      <Form layout={'vertical'}>
        <Row gutter={[20, 0]}>
          <Col md={8} style={{ width: '100%' }}>
            <Form.Item label={t('interim.interim-id')}>
              <Input value={profile?.data?.randstadTalentId || ''} disabled size="large" />
            </Form.Item>
          </Col>
          <Col md={8} style={{ width: '100%' }}>
            <Form.Item label={t('interim.plannable-locations')}>
              {loadingInterimLocations ? (
                <Spin size="small" />
              ) : (
                <Select
                  mode="multiple"
                  value={interimLocations}
                  disabled
                  open={false}
                  size="large"
                  options={interimLocations.map((l) => ({ value: l, label: l }))}
                />
              )}
            </Form.Item>
          </Col>
          <Col md={8} style={{ width: '100%' }}>
            <PositionSelect
              name="randstadPositionId"
              profileId={profile?.data?.id}
              value={profile?.data?.randstadPositionId}
            />
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default RandstadTab;

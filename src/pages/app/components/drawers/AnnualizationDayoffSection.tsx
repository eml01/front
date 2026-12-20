import { ClockCircleOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { InputNumber, Radio } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface AnnualizationData {
  is_assimilated: boolean;
  credited_hours_mode: 'contract_base' | 'shift_value' | 'fixed';
  credited_hours_fixed: number | null;
}

interface Props {
  initialData: AnnualizationData | null;
  onChange: (data: AnnualizationData) => void;
}

const AnnualizationDayoffSection: React.FC<Props> = ({ initialData, onChange }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  const [isAssimilated, setIsAssimilated] = useState<boolean>(initialData?.is_assimilated ?? false);
  const [creditedHoursMode, setCreditedHoursMode] = useState<'contract_base' | 'shift_value' | 'fixed'>(
    initialData?.credited_hours_mode ?? 'shift_value',
  );
  const [creditedHoursFixed, setCreditedHoursFixed] = useState<number | null>(
    initialData?.credited_hours_fixed ?? null,
  );

  useEffect(() => {
    if (initialData) {
      setIsAssimilated(initialData.is_assimilated);
      setCreditedHoursMode(initialData.credited_hours_mode);
      setCreditedHoursFixed(initialData.credited_hours_fixed);
    }
  }, [initialData]);

  useEffect(() => {
    if (isAssimilated) {
      onChange({
        is_assimilated: true,
        credited_hours_mode: creditedHoursMode,
        credited_hours_fixed: creditedHoursMode === 'fixed' ? creditedHoursFixed : null,
      });
    } else {
      onChange({
        is_assimilated: false,
        credited_hours_mode: creditedHoursMode,
        credited_hours_fixed: null,
      });
    }
    // eslint-disable-next-line
  }, [isAssimilated, creditedHoursMode, creditedHoursFixed]);

  return (
    <Wrapper>
      <Banner>
        <ClockCircleOutlined style={{ fontSize: 18, color: '#00A651' }} />
        <div>
          <BannerTitle>{t('ANNUALIZATION.DAYOFF_MAPPING.SECTION_TITLE')}</BannerTitle>
          <BannerSubtitle>{t('ANNUALIZATION.DAYOFF_MAPPING.SECTION_SUBTITLE')}</BannerSubtitle>
        </div>
      </Banner>

      <FieldRow>
        <FieldLabel>{t('ANNUALIZATION.DAYOFF_MAPPING.IS_ASSIMILATED')}</FieldLabel>
        <StyledRadioGroup
          value={isAssimilated}
          onChange={(e) => setIsAssimilated(e.target.value)}
          buttonStyle="solid"
        >
          <Radio.Button value={true}>{t('GLOBAL.YES')}</Radio.Button>
          <Radio.Button value={false}>{t('GLOBAL.NO')}</Radio.Button>
        </StyledRadioGroup>
      </FieldRow>

      {!isAssimilated && (
        <InfoBox>
          <InfoCircleOutlined style={{ fontSize: 16, color: '#FFB300', flexShrink: 0, marginTop: 2 }} />
          <span>{t('ANNUALIZATION.DAYOFF_MAPPING.INFO_NOT_ASSIMILATED')}</span>
        </InfoBox>
      )}

      {isAssimilated && (
        <>
          <FieldLabel style={{ marginBottom: 12 }}>{t('ANNUALIZATION.DAYOFF_MAPPING.CREDIT_MODE_TITLE')}</FieldLabel>
          <Radio.Group
            value={creditedHoursMode}
            onChange={(e) => setCreditedHoursMode(e.target.value)}
            style={{ width: '100%' }}
          >
            <ModeCard active={creditedHoursMode === 'contract_base'}>
              <Radio value="contract_base">
                <ModeTitle>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_CONTRACT_BASE')}</ModeTitle>
              </Radio>
              <ModeDesc>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_CONTRACT_BASE_DESC')}</ModeDesc>
            </ModeCard>
            <ModeCard active={creditedHoursMode === 'shift_value'}>
              <Radio value="shift_value">
                <ModeTitle>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_SHIFT_VALUE')}</ModeTitle>
              </Radio>
              <ModeDesc>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_SHIFT_VALUE_DESC')}</ModeDesc>
            </ModeCard>
            <ModeCard active={creditedHoursMode === 'fixed'}>
              <Radio value="fixed">
                <ModeTitle>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_FIXED')}</ModeTitle>
              </Radio>
              <ModeDesc>{t('ANNUALIZATION.DAYOFF_MAPPING.MODE_FIXED_DESC')}</ModeDesc>
              {creditedHoursMode === 'fixed' && (
                <FixedInputWrapper>
                  <InputNumber
                    min={0}
                    max={24}
                    step={0.01}
                    placeholder="7.00"
                    value={creditedHoursFixed}
                    onChange={(val) => setCreditedHoursFixed(val)}
                    style={{ width: 150 }}
                    addonAfter="h"
                  />
                </FixedInputWrapper>
              )}
            </ModeCard>
          </Radio.Group>
        </>
      )}
    </Wrapper>
  );
};

export default AnnualizationDayoffSection;

const Wrapper = styled.div`
  margin-bottom: 24px;
`;

const Banner = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: #e8f5e9;
  border-left: 4px solid #00a651;
  border-radius: 4px;
  margin-bottom: 20px;
`;

const BannerTitle = styled.div`
  font-weight: 600;
  color: #00a651;
  font-size: 14px;
`;

const BannerSubtitle = styled.div`
  color: #888;
  font-size: 12px;
  margin-top: 2px;
`;

const FieldRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const FieldLabel = styled.span`
  font-weight: 500;
  font-size: 14px;
`;

const StyledRadioGroup = styled(Radio.Group)`
  .ant-radio-button-wrapper-checked:not(.ant-radio-button-wrapper-disabled) {
    background: #00a651;
    border-color: #00a651;
    &:hover {
      background: #00a651;
      border-color: #00a651;
    }
    &::before {
      background-color: #00a651;
    }
  }
`;

const InfoBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  background: #fff8e1;
  border-left: 4px solid #ffb300;
  border-radius: 4px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #555;
`;

const ModeCard = styled.div<{ active: boolean }>`
  border: 1px solid ${(props) => (props.active ? '#00A651' : '#e8e8e8')};
  border-radius: 6px;
  padding: 12px 16px;
  margin-bottom: 10px;
  background: ${(props) => (props.active ? '#f6fff8' : '#fff')};
  transition: all 0.2s;
`;

const ModeTitle = styled.span`
  font-weight: 500;
  font-size: 14px;
`;

const ModeDesc = styled.div`
  color: #888;
  font-size: 12px;
  margin-top: 4px;
  padding-left: 24px;
`;

const FixedInputWrapper = styled.div`
  margin-top: 10px;
  padding-left: 24px;
`;

import colors from '@/styles/colors';
import { Progress } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const scoreColor = (score: number): string => {
  if (score >= 85) return colors.green;
  if (score >= 60) return colors.orange;
  return colors.redDark;
};

interface Props {
  className?: string;
  score: number;
  critical: number;
  warning: number;
  shiftsChecked: number;
}

const ComplianceScore: React.FC<Props> = ({ className, score, critical, warning, shiftsChecked }) => {
  const { t } = useTranslation();
  const color = scoreColor(score);

  return (
    <Container className={className}>
      <Progress
        type="circle"
        percent={score}
        width={140}
        strokeColor={color}
        format={(value) => <ScoreValue style={{ color }}>{value}</ScoreValue>}
      />
      <Stats>
        <Stat>
          <StatValue style={{ color: colors.redDark }}>{critical}</StatValue>
          <StatLabel>{t('COMPLIANCE.CRITICAL')}</StatLabel>
        </Stat>
        <Stat>
          <StatValue style={{ color: colors.orange }}>{warning}</StatValue>
          <StatLabel>{t('COMPLIANCE.WARNING')}</StatLabel>
        </Stat>
        <Stat>
          <StatValue>{shiftsChecked}</StatValue>
          <StatLabel>{t('COMPLIANCE.SHIFTS_CHECKED')}</StatLabel>
        </Stat>
      </Stats>
    </Container>
  );
};

const Container = styled.div`
  display: flex;
  align-items: center;
  gap: 40px;
`;

const ScoreValue = styled.span`
  font-size: 36px;
  font-weight: 600;
`;

const Stats = styled.div`
  display: flex;
  gap: 32px;
`;

const Stat = styled.div`
  display: flex;
  flex-direction: column;
`;

const StatValue = styled.span`
  font-size: 28px;
  font-weight: 600;
`;

const StatLabel = styled.span`
  font-size: 12px;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

export default ComplianceScore;

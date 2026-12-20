import colors from '@/styles/colors';
import { Checkbox, Collapse } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { anomalyKey, ComplianceSeverity, IComplianceAnomaly } from '../types';
import AnomalyCard from './AnomalyCard';

const { Panel } = Collapse;

const SEVERITY_COLOR: Record<ComplianceSeverity, string> = {
  critical: colors.redDark,
  warning: colors.orange,
  ok: colors.green,
};

interface Props {
  className?: string;
  title: string;
  severity: ComplianceSeverity;
  anomalies: IComplianceAnomaly[];
  defaultOpen?: boolean;
  emptyLabel: string;
  onAction?: (anomaly: IComplianceAnomaly) => void;
  okRuleCodes?: string[];
  selectedKeys?: Set<string>;
  onToggleSelect?: (anomaly: IComplianceAnomaly) => void;
  onToggleSelectAll?: (anomalies: IComplianceAnomaly[], targetState: boolean) => void;
}

const AnomalySection: React.FC<Props> = ({
  className,
  title,
  severity,
  anomalies,
  defaultOpen,
  emptyLabel,
  onAction,
  okRuleCodes,
  selectedKeys,
  onToggleSelect,
  onToggleSelectAll,
}) => {
  const { t } = useTranslation();
  const accent = SEVERITY_COLOR[severity];

  const selectedInSection = selectedKeys
    ? anomalies.filter((a) => selectedKeys.has(anomalyKey(a))).length
    : 0;
  const allSelected = anomalies.length > 0 && selectedInSection === anomalies.length;
  const someSelected = selectedInSection > 0 && !allSelected;

  const header = (
    <Header>
      {onToggleSelectAll && severity !== 'ok' && anomalies.length > 0 && (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox
            indeterminate={someSelected}
            checked={allSelected}
            onChange={(e) => onToggleSelectAll(anomalies, e.target.checked)}
            aria-label={t('COMPLIANCE.SELECT_SECTION')}
          />
        </span>
      )}
      <Dot style={{ background: accent }} />
      <Title>{title}</Title>
      <Count style={{ background: accent }}>
        {severity === 'ok' ? (okRuleCodes?.length ?? 0) : anomalies.length}
      </Count>
    </Header>
  );

  return (
    <StyledCollapse
      className={className}
      defaultActiveKey={defaultOpen ? ['section'] : []}
      expandIconPosition="end"
    >
      <Panel header={header} key="section">
        {severity === 'ok' ? (
          <OkList>
            {(okRuleCodes ?? []).map((code) => (
              <OkItem key={code}>{t(`COMPLIANCE.RULES.${code}.TITLE`, code)}</OkItem>
            ))}
            {(!okRuleCodes || okRuleCodes.length === 0) && <Empty>{emptyLabel}</Empty>}
          </OkList>
        ) : anomalies.length === 0 ? (
          <Empty>{emptyLabel}</Empty>
        ) : (
          <Cards>
            {anomalies.map((a, idx) => {
              const key = anomalyKey(a);
              return (
                <AnomalyCard
                  key={`${key}-${idx}`}
                  anomaly={a}
                  onAction={onAction}
                  selected={selectedKeys?.has(key)}
                  onToggleSelect={onToggleSelect}
                />
              );
            })}
          </Cards>
        )}
      </Panel>
    </StyledCollapse>
  );
};

const StyledCollapse = styled(Collapse)`
  background: #fff;
  border-color: #f0f0f0;
  margin-bottom: 16px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Dot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
`;

const Title = styled.span`
  font-weight: 600;
  color: ${colors.blue};
  flex: 1;
`;

const Count = styled.span`
  min-width: 26px;
  padding: 2px 8px;
  border-radius: 12px;
  text-align: center;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
`;

const Cards = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const OkList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const OkItem = styled.span`
  padding: 6px 12px;
  background: ${colors.greenExtraLight};
  color: ${colors.green};
  border-radius: 4px;
  font-size: 13px;
`;

const Empty = styled.div`
  padding: 16px;
  text-align: center;
  color: ${colors.grey};
  font-style: italic;
`;

export default AnomalySection;

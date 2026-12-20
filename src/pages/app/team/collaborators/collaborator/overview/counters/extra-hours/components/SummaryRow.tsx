import { minutesToHoursAndMinutes } from '@/utils';
import { Table, Tooltip } from 'antd';
import React from 'react';
import styled from 'styled-components';
import { DifferenceText } from '../styles';

const SummaryCellContent = styled.div`
  p {
    margin: 0;
  }
`;

interface SummaryRowProps {
  label: string;
  plannedIndex: number;
  clockingIndex: number;
  hasClocking: boolean;
  plannedValue?: number;
  clockedValue?: number;
  showContractHighlight?: boolean;
  plannedTooltip?: string;
  clockedTooltip?: string;
  plannedSubtext?: string;
  clockedSubtext?: string;
  showSign?: boolean;
  isDifference?: boolean;
  balanceValue?: number;
  balanceCellColor?: string;
  scheduleContractual?: boolean;
}

export const SummaryRow: React.FC<SummaryRowProps> = ({
  label,
  plannedIndex,
  clockingIndex,
  hasClocking,
  plannedValue,
  clockedValue,
  showContractHighlight = false,
  plannedTooltip,
  clockedTooltip,
  plannedSubtext,
  clockedSubtext,
  showSign = false,
  isDifference = false,
  balanceValue,
  balanceCellColor,
  scheduleContractual = false,
}) => {
  const shouldHighlightPlanned = showContractHighlight && !hasClocking;
  const shouldHighlightClocking = showContractHighlight && hasClocking;

  return (
    <Table.Summary.Row style={{ fontWeight: 'bold', backgroundColor: '#F2F2F2' }}>
      <Table.Summary.Cell index={0} colSpan={scheduleContractual?3:2} className="summary-cell" align="right">
        {label}
      </Table.Summary.Cell>
      <Table.Summary.Cell
        index={plannedIndex}
        align="center"
        className={`summary-cell ${shouldHighlightPlanned ? 'contract-cell-highlight' : ''}`}
      >
        {plannedValue !== undefined && (
          <SummaryCellContent>
            {plannedTooltip ? (
              <div>
                <p>{minutesToHoursAndMinutes(plannedValue)}</p>
                <Tooltip title={plannedTooltip}>
                  {plannedSubtext && <DifferenceText>{plannedSubtext}</DifferenceText>}
                </Tooltip>
              </div>
            ) : (
              <>
                <p>
                  {showSign ? '(-) ' : ''}
                  {minutesToHoursAndMinutes(plannedValue)}
                </p>
                {plannedSubtext && <DifferenceText>{plannedSubtext}</DifferenceText>}
              </>
            )}
          </SummaryCellContent>
        )}
      </Table.Summary.Cell>
      {hasClocking && (
        <Table.Summary.Cell
          index={clockingIndex}
          align="center"
          className={`summary-cell ${shouldHighlightClocking ? 'contract-cell-highlight' : ''}`}
        >
          {clockedValue !== undefined && (
            <SummaryCellContent>
              {clockedTooltip ? (
                <div>
                  <p>
                    {showSign ? '(-) ' : ''}
                    {minutesToHoursAndMinutes(clockedValue)}
                  </p>
                  <Tooltip title={clockedTooltip}>
                    {clockedSubtext && <DifferenceText>{clockedSubtext}</DifferenceText>}
                  </Tooltip>
                </div>
              ) : (
                <>
                  <p>
                    {showSign ? '(-) ' : ''}
                    {minutesToHoursAndMinutes(clockedValue)}
                  </p>
                  {clockedSubtext && <DifferenceText>{clockedSubtext}</DifferenceText>}
                </>
              )}
            </SummaryCellContent>
          )}
        </Table.Summary.Cell>
      )}
      {isDifference && balanceValue && (
        <Table.Summary.Cell index={clockingIndex} align="center" className="summary-cell contract-diff-cell">
          <div style={{ backgroundColor: balanceCellColor }}>{minutesToHoursAndMinutes(balanceValue, true)}</div>
        </Table.Summary.Cell>
      )}
    </Table.Summary.Row>
  );
};

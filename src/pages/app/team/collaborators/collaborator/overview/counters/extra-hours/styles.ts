import colors from '@/styles/colors';
import styled from 'styled-components';

// Colors
export const HIGHLIGHT_GREEN = '#EEFFEE';
export const RECUP_BACKGROUND = '#BDD8E58F';
export const SUMMARY_BACKGROUND = '#F2F2F2';
export const CONTRACT_HIGHLIGHT = '#D8E8D8';
export const BALANCE_POSITIVE = '#D8E8D8';
export const BALANCE_NEGATIVE = '#f8d8d8';
export const BALANCE_NEUTRAL = '#F2F2F2';
export const DIFFERENCE_TEXT_COLOR = '#F78080';
export const ABSENCE_TEXT_COLOR = '#aeaeae';

// Pastel colors palette for duplicate dates
export const PASTEL_COLORS = [
  'hsl(0, 70%, 75%)',
  'hsl(30, 70%, 75%)',
  'hsl(60, 70%, 75%)',
  'hsl(120, 70%, 75%)',
  'hsl(180, 70%, 75%)',
  'hsl(210, 70%, 75%)',
  'hsl(240, 70%, 75%)',
  'hsl(270, 70%, 75%)',
  'hsl(300, 70%, 75%)',
  'hsl(330, 70%, 75%)',
  'hsl(15, 70%, 75%)',
  'hsl(45, 70%, 75%)',
  'hsl(90, 70%, 75%)',
  'hsl(150, 70%, 75%)',
  'hsl(195, 70%, 75%)',
  'hsl(225, 70%, 75%)',
  'hsl(255, 70%, 75%)',
  'hsl(285, 70%, 75%)',
];

// Styled Components
export const CenteredCell = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
`;

export const FlexCell = styled.div`
  display: flex;
  align-items: center;
`;

export const SummaryRowStyled = styled.div`
  font-weight: bold;
  background-color: ${SUMMARY_BACKGROUND};
`;

export const SummaryCell = styled.div`
  padding: 8px 16px !important;
`;

export const ContractHighlightCell = styled.div`
  background-color: ${CONTRACT_HIGHLIGHT} !important;
`;

export const DifferenceText = styled.p`
  margin: 0;
  font-size: 10px;
  color: ${DIFFERENCE_TEXT_COLOR};
`;

export const AbsenceText = styled.span`
  font-style: italic;
  color: ${ABSENCE_TEXT_COLOR};
`;

export const ModalTitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  width: 95%;
`;

export const ModalTitleSource = styled.span`
  font-weight: bold;
  color: ${colors.green};
`;

export const HeaderContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 50px;
`;

export const HeaderInfo = styled.div`
  color: ${colors.grey};
  font-size: 14px;
  margin-top: 4px;
`;

export const RecupIconContainer = styled.div`
  color: #bdd8e5;
  background-color: white;
  padding: 3px;
  border-radius: 4px;
  margin-left: 8px;
  font-size: 16px;
  font-weight: bold;
`;

import colors from '@/styles/colors';
import styled, { keyframes } from 'styled-components';

// Tile colors 0 -> 10 (red to green), per the NPS spec.
export const SCALE_COLORS = [
  '#E24B4A',
  '#EA6A3A',
  '#F08A33',
  '#F4A52C',
  '#F7BE2E',
  '#EFC631',
  '#C9D23A',
  '#A6CB4E',
  '#79C36A',
  '#4FB985',
  '#1FAE9C',
];

const slideUp = keyframes`
  from { transform: translateY(110%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

// Anchored, non-modal bottom sheet: it never blocks the work in progress.
export const Sheet = styled.div`
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: 100%;
  max-width: 560px;
  background: #fff;
  border-radius: 12px 12px 0 0;
  box-shadow: 0 -6px 28px rgba(39, 49, 64, 0.18);
  z-index: 1000;
  padding: 20px 24px 24px;
  animation: ${slideUp} 0.35s ease-out;

  @media (max-width: 600px) {
    border-radius: 12px 12px 0 0;
  }
`;

export const TopBar = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

export const Question = styled.h3`
  font-size: 16px;
  font-weight: 600;
  color: ${colors.blue};
  margin: 0;
  line-height: 1.35;
  flex: 1;
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  color: ${colors.grey};
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  padding: 0 4px;

  &:hover {
    color: ${colors.blue};
  }
`;

export const ScaleRow = styled.div`
  display: flex;
  gap: 6px;
  margin: 18px 0 8px;

  @media (max-width: 600px) {
    gap: 4px;
  }
`;

export const Tile = styled.button<{ $color: string; $selected: boolean; $dimmed: boolean }>`
  flex: 1;
  aspect-ratio: 1 / 1;
  min-width: 0;
  border: none;
  border-radius: 8px;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  background: ${({ $color }) => $color};
  opacity: ${({ $selected, $dimmed }) => ($dimmed && !$selected ? 0.35 : 1)};
  outline: ${({ $selected }) => ($selected ? '3px solid rgba(39,49,64,0.85)' : 'none')};
  outline-offset: 1px;
  transition: opacity 0.15s ease, transform 0.1s ease;

  &:hover {
    transform: translateY(-2px);
  }
`;

export const ScaleLabels = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: ${colors.grey};
  margin-bottom: 8px;
`;

export const ScoreRecall = styled.div`
  font-size: 13px;
  color: ${colors.grey};
  margin: 4px 0 12px;

  button {
    background: none;
    border: none;
    color: ${colors.green};
    cursor: pointer;
    padding: 0;
    margin-left: 6px;
    text-decoration: underline;
  }
`;

export const CommentArea = styled.textarea`
  width: 100%;
  min-height: 90px;
  border: 1px solid ${colors.blueLight};
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
  resize: vertical;
  font-family: inherit;

  &:focus {
    outline: none;
    border-color: ${colors.green};
  }
`;

export const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
`;

export const LaterButton = styled.button`
  background: none;
  border: none;
  color: ${colors.grey};
  font-size: 14px;
  cursor: pointer;
  padding: 6px 4px;

  &:hover {
    color: ${colors.blue};
  }
`;

export const SubmitButton = styled.button`
  background: ${colors.green};
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 9px 22px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    background: ${colors.greyLight};
    color: ${colors.grey};
    cursor: not-allowed;
  }
`;

export const ThanksTitle = styled.h3`
  font-size: 18px;
  font-weight: 700;
  color: ${colors.blue};
  margin: 8px 0;
`;

export const ThanksMessage = styled.p`
  font-size: 14px;
  color: ${colors.grey};
  margin: 0;
`;

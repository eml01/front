import styled, { css } from 'styled-components';
import { AI_COLORS, PANEL_SLIDE_MS, PANEL_WIDTH } from './constants';
import { fadeIn, shimmer, slideInRight, slideOutRight, spinRotate, checkPop } from './animations';

/* ─── Panel container ─── */

export const PanelOverlay = styled.div<{ $visible: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  pointer-events: ${({ $visible }) => ($visible ? 'auto' : 'none')};
`;

export const PanelContainer = styled.aside<{ $visible: boolean; $closing: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: ${PANEL_WIDTH}px;
  background: #fff;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.1);
  z-index: 1001;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  will-change: transform;

  animation: ${({ $visible, $closing }) =>
      $closing ? slideOutRight : $visible ? slideInRight : 'none'}
    ${PANEL_SLIDE_MS}ms ease-out forwards;

  @media (max-width: 768px) {
    width: 100%;
    max-width: 100vw;
  }
`;

/* ─── Panel header ─── */

export const PanelHeaderWrapper = styled.div`
  padding: 20px 20px 16px;
  border-bottom: 1px solid ${AI_COLORS.borderLight};
  flex-shrink: 0;
`;

export const PanelTitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
`;

export const PanelTitle = styled.h3`
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: ${AI_COLORS.textDark};
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const AiIconCircle = styled.span`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${AI_COLORS.gradientBadge};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #fff;
  flex-shrink: 0;
`;

export const PanelSubtitle = styled.p`
  margin: 4px 0 12px;
  font-size: 13px;
  color: ${AI_COLORS.textMuted};
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  color: ${AI_COLORS.textLight};
  font-size: 18px;
  line-height: 1;
  transition: color 150ms ease;

  &:hover {
    color: ${AI_COLORS.textDark};
  }
`;

/* ─── Progress bar ─── */

export const ProgressBarWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

export const ProgressBarTrack = styled.div`
  flex: 1;
  height: 6px;
  background: ${AI_COLORS.borderLight};
  border-radius: 3px;
  overflow: hidden;
`;

export const ProgressBarFill = styled.div<{ $percent: number; $loading: boolean }>`
  height: 100%;
  border-radius: 3px;
  width: ${({ $percent }) => $percent}%;
  background: ${AI_COLORS.gradientBar};
  transition: width 400ms ease;

  ${({ $loading }) =>
    $loading &&
    css`
      background-size: 200% 100%;
      background-image: linear-gradient(
        90deg,
        ${AI_COLORS.primary} 0%,
        ${AI_COLORS.secondary} 50%,
        ${AI_COLORS.primary} 100%
      );
      animation: ${shimmer} 1.5s infinite linear;
    `}
`;

export const ProgressPercent = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: ${AI_COLORS.primary};
  min-width: 32px;
  text-align: right;
`;

/* ─── Steps section ─── */

export const StepsContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(139, 92, 246, 0.3);
    border-radius: 2px;
  }
`;

export const StepRow = styled.div<{ $index: number; $visible: boolean }>`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 0;
  opacity: 0;

  ${({ $visible, $index }) =>
    $visible &&
    css`
      animation: ${fadeIn} 300ms ease-out ${$index * 100}ms forwards;
    `}
`;

export const StepIcon = styled.div<{ $status: string }>`
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  margin-top: 1px;

  ${({ $status }) => {
    switch ($status) {
      case 'pending':
        return css`
          border: 2px solid ${AI_COLORS.borderLight};
          background: transparent;
        `;
      case 'active':
        return css`
          border: 2px solid ${AI_COLORS.primary};
          background: transparent;
        `;
      case 'done':
        return css`
          border: none;
          background: ${AI_COLORS.success};
          color: #fff;
          font-size: 12px;
          animation: ${checkPop} 300ms ease-out;
        `;
      case 'error':
        return css`
          border: none;
          background: ${AI_COLORS.warning};
          color: #fff;
          font-size: 12px;
        `;
      default:
        return '';
    }
  }}
`;

export const Spinner = styled.div`
  width: 14px;
  height: 14px;
  border: 2px solid ${AI_COLORS.primary};
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spinRotate} 600ms linear infinite;
`;

export const StepContent = styled.div`
  flex: 1;
  min-width: 0;
`;

export const StepLabel = styled.span<{ $status: string }>`
  font-size: 14px;
  font-weight: ${({ $status }) => ($status === 'active' ? 600 : 400)};
  color: ${({ $status }) => {
    switch ($status) {
      case 'active':
        return AI_COLORS.textDark;
      case 'done':
        return AI_COLORS.textMuted;
      case 'error':
        return AI_COLORS.warning;
      default:
        return AI_COLORS.textLight;
    }
  }};
`;

export const StepDetail = styled.p`
  margin: 2px 0 0;
  font-size: 12px;
  color: ${AI_COLORS.textMuted};
  animation: ${fadeIn} 200ms ease-out;
`;

export const StepDuration = styled.span`
  font-size: 11px;
  color: ${AI_COLORS.textLight};
  white-space: nowrap;
  margin-top: 2px;
`;

/* ─── Stats section ─── */

export const StatsSection = styled.div`
  padding: 16px 20px;
  border-top: 1px solid ${AI_COLORS.borderLight};
  flex-shrink: 0;
`;

export const StatsSectionTitle = styled.h4`
  margin: 0 0 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: ${AI_COLORS.textLight};
`;

export const StatRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
`;

export const StatLabel = styled.span`
  font-size: 13px;
  color: ${AI_COLORS.textMuted};
`;

export const StatValue = styled.span<{ $highlight?: boolean }>`
  font-size: 13px;
  font-weight: 600;
  color: ${({ $highlight }) => ($highlight ? AI_COLORS.primary : AI_COLORS.textDark)};
`;

export const MiniProgressTrack = styled.div`
  width: 60px;
  height: 4px;
  background: ${AI_COLORS.borderLight};
  border-radius: 2px;
  overflow: hidden;
  margin-left: 8px;
`;

export const MiniProgressFill = styled.div<{ $percent: number }>`
  height: 100%;
  width: ${({ $percent }) => $percent}%;
  background: ${AI_COLORS.gradientBar};
  border-radius: 2px;
  transition: width 300ms ease;
`;

/* ─── Finalization ─── */

export const FinalizationWrapper = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
`;

export const FinalizationHeader = styled.div`
  text-align: center;
  margin-bottom: 24px;
`;

export const FinalizationIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: ${AI_COLORS.success};
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin: 0 auto 12px;
  animation: ${checkPop} 400ms ease-out;
`;

export const FinalizationTitle = styled.h3`
  font-size: 18px;
  font-weight: 700;
  color: ${AI_COLORS.textDark};
  margin: 0 0 4px;
`;

export const SectionDivider = styled.div`
  margin: 16px 0;
  border-top: 1px solid ${AI_COLORS.borderLight};
`;

export const SectionTitle = styled.h4`
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: ${AI_COLORS.textLight};
`;

export const HealthBarOuter = styled.div`
  height: 8px;
  background: ${AI_COLORS.borderLight};
  border-radius: 4px;
  overflow: hidden;
  margin: 8px 0;
`;

export const HealthBarInner = styled.div<{ $score: number }>`
  height: 100%;
  border-radius: 4px;
  width: ${({ $score }) => $score}%;
  background: ${({ $score }) => {
    if ($score >= 80) return AI_COLORS.success;
    if ($score >= 60) return AI_COLORS.warning;
    return AI_COLORS.error;
  }};
  transition: width 800ms ease-out;
`;

export const HealthScoreValue = styled.span<{ $score: number }>`
  font-size: 28px;
  font-weight: 800;
  color: ${({ $score }) => {
    if ($score >= 80) return AI_COLORS.success;
    if ($score >= 60) return AI_COLORS.warning;
    return AI_COLORS.error;
  }};
`;

export const AlertItem = styled.div<{ $severity: string }>`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  margin-bottom: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: background 150ms ease;

  background: ${({ $severity }) => {
    switch ($severity) {
      case 'high':
        return 'rgba(239, 68, 68, 0.08)';
      case 'medium':
        return 'rgba(245, 158, 11, 0.08)';
      default:
        return 'rgba(139, 92, 246, 0.05)';
    }
  }};

  &:hover {
    background: ${({ $severity }) => {
      switch ($severity) {
        case 'high':
          return 'rgba(239, 68, 68, 0.14)';
        case 'medium':
          return 'rgba(245, 158, 11, 0.14)';
        default:
          return 'rgba(139, 92, 246, 0.1)';
      }
    }};
  }
`;

export const PositiveItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  font-size: 13px;
  color: ${AI_COLORS.textMuted};
`;

export const BreakdownRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
`;

export const BreakdownBar = styled.div<{ $percent: number }>`
  flex: 1;
  height: 6px;
  background: ${AI_COLORS.borderLight};
  border-radius: 3px;
  overflow: hidden;

  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $percent }) => $percent}%;
    background: ${AI_COLORS.primary};
    border-radius: 3px;
    transition: width 400ms ease;
  }
`;

/* ─── Action buttons ─── */

export const ActionsWrapper = styled.div`
  padding: 16px 20px;
  border-top: 1px solid ${AI_COLORS.borderLight};
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
`;

export const PrimaryAction = styled.button`
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 8px;
  background: ${AI_COLORS.success};
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 150ms ease, transform 100ms ease;

  &:hover {
    background: #059669;
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }
`;

export const SecondaryAction = styled.button`
  width: 100%;
  padding: 10px;
  border: 1px solid ${AI_COLORS.borderLight};
  border-radius: 8px;
  background: #fff;
  color: ${AI_COLORS.textDark};
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 150ms ease, background 150ms ease;

  &:hover {
    border-color: ${AI_COLORS.primary};
    background: ${AI_COLORS.surface};
  }
`;

export const TertiaryAction = styled.button`
  background: none;
  border: none;
  color: ${AI_COLORS.textMuted};
  font-size: 13px;
  cursor: pointer;
  padding: 6px;
  text-decoration: underline;
  text-underline-offset: 2px;
  transition: color 150ms ease;

  &:hover {
    color: ${AI_COLORS.error};
  }
`;

/* ─── Error banner ─── */

export const ErrorBanner = styled.div`
  margin: 12px 20px;
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: ${AI_COLORS.error};
  font-size: 13px;
  font-weight: 500;
`;

/* ─── Cancel button during generation ─── */

export const CancelButton = styled.button`
  width: 100%;
  padding: 10px;
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.05);
  color: ${AI_COLORS.error};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 150ms ease;

  &:hover {
    background: rgba(239, 68, 68, 0.12);
  }
`;

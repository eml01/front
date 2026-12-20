import { createGlobalStyle, keyframes } from 'styled-components';
import { AI_COLORS } from './constants';

/* ─── Keyframes ─── */

export const cellPing = keyframes`
  0% { box-shadow: 0 0 0 0 ${AI_COLORS.glow}; }
  70% { box-shadow: 0 0 0 15px rgba(139, 92, 246, 0); }
  100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0); }
`;

export const shiftPopIn = keyframes`
  0% {
    opacity: 0;
    transform: scale(0.8);
    filter: blur(4px);
  }
  60% {
    opacity: 1;
    transform: scale(1.05);
    filter: blur(0px);
  }
  100% {
    opacity: 1;
    transform: scale(1);
    filter: blur(0px);
  }
`;

export const shiftGlow = keyframes`
  0% { box-shadow: 0 0 8px 2px rgba(139, 92, 246, 0.5); }
  100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0); }
`;

export const badgeSlideIn = keyframes`
  0% { opacity: 0; transform: translateX(-10px); }
  100% { opacity: 1; transform: translateX(0); }
`;

export const counterRollUp = keyframes`
  0% { transform: translateY(0); opacity: 1; }
  50% { transform: translateY(-100%); opacity: 0; }
  51% { transform: translateY(100%); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
`;

export const rowHighlight = keyframes`
  0% { background-color: rgba(139, 92, 246, 0.08); }
  100% { background-color: transparent; }
`;

export const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

export const buttonPulse = keyframes`
  0%, 100% { box-shadow: 0 0 0 0 ${AI_COLORS.glow}; }
  50% { box-shadow: 0 0 0 8px rgba(139, 92, 246, 0); }
`;

export const fadeIn = keyframes`
  0% { opacity: 0; transform: translateY(10px); }
  100% { opacity: 1; transform: translateY(0); }
`;

export const fadeOut = keyframes`
  0% { opacity: 1; }
  100% { opacity: 0; }
`;

export const checkPop = keyframes`
  0% { transform: scale(0); }
  60% { transform: scale(1.15); }
  100% { transform: scale(1); }
`;

export const spinRotate = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

export const slideInRight = keyframes`
  0% { transform: translateX(100%); }
  100% { transform: translateX(0); }
`;

export const slideOutRight = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(100%); }
`;

export const numberBump = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
`;

/**
 * Global CSS classes for AI shift animations on the planning grid.
 * Injected once at app level when AI panel is active.
 */
export const AiAnimationStyles = createGlobalStyle`
  @media (prefers-reduced-motion: reduce) {
    .shift-block--ai,
    .cell-pinging,
    .row-highlighting {
      animation: none !important;
      transition: none !important;
    }
  }

  .cell-pinging {
    animation: ${cellPing} 600ms ease-out;
  }

  .row-highlighting {
    animation: ${rowHighlight} 1000ms ease-out forwards;
  }

  .shift-block--ai {
    border-left: 3px dashed ${AI_COLORS.primary} !important;
    position: relative;
    animation:
      ${shiftPopIn} 400ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
      ${shiftGlow} 800ms ease-out 400ms forwards;
    will-change: transform, opacity;
  }

  .shift-block--ai .ai-badge {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 18px;
    height: 18px;
    background: ${AI_COLORS.gradientBadge};
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: white;
    z-index: 2;
    animation: ${badgeSlideIn} 200ms ease-out 450ms both;
  }

  .shift-block--ai.validated {
    border-left-style: solid !important;
    transition: border-left-style 300ms ease;
  }

  .shift-block--ai.validated .ai-badge {
    animation: ${fadeOut} 300ms ease forwards;
    pointer-events: none;
  }

  .ai-overlay-active {
    position: relative;
  }

  .ai-overlay-active::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(255, 255, 255, 0.6);
    z-index: 5;
    pointer-events: none;
    transition: opacity 300ms ease;
  }

  .ai-number-bump {
    animation: ${numberBump} 150ms ease;
  }
`;

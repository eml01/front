import colors from '@/styles/colors';
import { Modal } from 'antd';
import styled, { keyframes } from 'styled-components';

/**
 * Values come straight from the design board (Claude Design, "Modale Dimona"):
 * 560px, 720px on the video screen, radius 12, slide up 0.35s, scrim 35%.
 */
export const slideUp = keyframes`
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
`;

export const StyledModal = styled(Modal)`
  .ant-modal-content {
    border-radius: 12px;
    box-shadow: 0 -6px 28px rgba(39, 49, 64, 0.18);
    overflow: hidden;
    animation: ${slideUp} 0.35s ease-out both;
  }

  .ant-modal-body {
    padding: 0;
    font-family: Poppins, sans-serif;
    color: ${colors.blue};
  }
`;

export const BlockingNotice = styled.div`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 24px;
  background: ${colors.redExtraLight};
  border-bottom: 1px solid ${colors.redLight};
  font: 400 13px/1.5 Poppins, sans-serif;

  svg {
    color: ${colors.red};
    font-size: 14px;
    margin-top: 3px;
    flex: 0 0 auto;
  }
`;

export const Head = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 0;
`;

export const Badge = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font: 600 11px/1.4 Poppins, sans-serif;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  span.dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 3px;
    background: ${colors.green};
  }
`;

export const CloseButton = styled.button<{ $disabled: boolean }>`
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: ${colors.blue};
  font-size: 15px;
  flex: 0 0 auto;
  opacity: ${({ $disabled }) => ($disabled ? 0.32 : 0.6)};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};

  &:hover {
    background: ${({ $disabled }) => ($disabled ? 'transparent' : colors.blueExtraLight)};
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.3);
  }
`;

/** Step back through the modal, in the header so the designed footer stays as it is. */
export const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: ${colors.blue};
  font: 500 13px/1.2 Poppins, sans-serif;
  opacity: 0.7;
  cursor: pointer;

  &:hover {
    opacity: 1;
    background: ${colors.blueExtraLight};
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.3);
  }
`;

/** Runtime of the tutorial, now that the poster that carried it is gone. */
export const Duration = styled.span`
  font: 400 12px/1.4 Poppins, sans-serif;
  color: ${colors.blue};
  opacity: 0.72;
`;

export const Progress = styled.div`
  padding: 16px 24px 0;

  .segments {
    display: flex;
    gap: 6px;
  }

  .segment {
    flex: 1;
    height: 4px;
    border-radius: 999px;
    background: ${colors.blueLight};

    &.on {
      background: ${colors.green};
    }
  }

  .labels {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 8px;
    font: 500 12px/1.4 Poppins, sans-serif;
  }

  .resume {
    opacity: 0.72;
  }
`;

export const Body = styled.div`
  padding: 16px 24px 4px;

  h2 {
    margin: 0 0 8px;
    font: 600 20px/1.35 Poppins, sans-serif;
    letter-spacing: -0.01em;
    color: ${colors.blue};
  }

  /* The announcement, and only it: a deadline that stops declarations earns the
     product red. The steps that follow are instructions, and the success screen
     is good news, so they stay in the text colour. */
  h2.alert {
    color: ${colors.red};
  }

  p {
    margin: 0;
    font: 400 15px/1.6 Poppins, sans-serif;
    color: ${colors.blue};
  }
`;

/** Green, orange, grey and red information blocks, same shape throughout. */
export const Note = styled.div<{ $tone: 'green' | 'orange' | 'grey' | 'red' }>`
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: 8px;
  font: 400 14px/1.55 Poppins, sans-serif;
  color: ${colors.blue};
  background: ${({ $tone }) =>
    ({
      green: colors.greenExtraLight,
      orange: colors.orangeLight,
      grey: colors.blueExtraLight,
      red: colors.redExtraLight,
    }[$tone])};
  border: 1px solid
    ${({ $tone }) =>
      ({
        green: colors.greenLight,
        orange: colors.orange,
        grey: colors.blueLight,
        red: colors.redLight,
      }[$tone])};

  svg {
    font-size: 15px;
    margin-top: 3px;
    flex: 0 0 auto;
  }
`;

export const Player = styled.div`
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  overflow: hidden;
  background: ${colors.blue};

  iframe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: none;
  }
`;

export const Steps = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    font: 400 14px/1.55 Poppins, sans-serif;
  }

  .num {
    flex: 0 0 auto;
    width: 22px;
    height: 22px;
    border-radius: 6px;
    background: ${colors.blueLight};
    color: ${colors.blue};
    font: 600 12px/22px Poppins, sans-serif;
    text-align: center;
  }

  a {
    color: ${colors.green};
    text-decoration: underline;

    &:hover {
      color: #009149;
    }
  }
`;

export const Resources = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
`;

/** Certificate and guide: two secondary buttons of equal weight, as designed. */
export const ResourceButton = styled.a<{ $disabled?: boolean }>`
  flex: 1 1 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid ${colors.blueLight};
  border-radius: 8px;
  background: ${({ $disabled }) => ($disabled ? colors.blueExtraLight : '#fff')};
  font: 500 14px/1.35 Poppins, sans-serif;
  color: ${colors.blue};
  text-align: center;
  opacity: ${({ $disabled }) => ($disabled ? 0.5 : 1)};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  pointer-events: ${({ $disabled }) => ($disabled ? 'none' : 'auto')};

  &:hover {
    color: ${colors.blue};
    border-color: ${colors.green};
    background: ${colors.greenExtraLight};
  }
`;

export const TextLink = styled.span`
  font: 400 13px/1.4 Poppins, sans-serif;
  color: ${colors.green};
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }

  &.muted {
    color: ${colors.blue};
    opacity: 0.72;
  }
`;

export const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font: 500 13px/1.4 Poppins, sans-serif;
  color: ${colors.blue};
`;

export const Field = styled.input<{ $invalid?: boolean }>`
  width: 100%;
  box-sizing: border-box;
  height: 44px;
  padding: 0 14px;
  font: 400 15px/44px Poppins, sans-serif;
  color: ${colors.blue};
  border-radius: 8px;
  outline: none;
  background: ${({ $invalid }) => ($invalid ? colors.redExtraLight : '#fff')};
  border: 1px solid ${({ $invalid }) => ($invalid ? colors.red : colors.blueLight)};

  &::placeholder {
    color: ${colors.grey};
  }

  &:focus {
    border-color: ${colors.green};
    box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.22);
  }
`;

export const MultiHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
  font: 500 13px/1.4 Poppins, sans-serif;

  .remaining {
    font-weight: 400;
    font-size: 12px;
  }
`;

export const MultiBar = styled.div`
  height: 6px;
  border-radius: 999px;
  background: ${colors.blueLight};
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: ${colors.green};
    transition: width 0.25s ease-out;
  }
`;

export const MultiList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  max-height: 264px;
  overflow-y: auto;
  padding-right: 2px;
`;

export const MultiRow = styled.div<{ $state: 'todo' | 'done' | 'error' }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  padding: 12px 14px;
  border-radius: 8px;
  border: 1px solid
    ${({ $state }) =>
      ({ todo: colors.blueLight, done: colors.greenLight, error: colors.red }[$state])};
  background: ${({ $state }) =>
    ({ todo: '#fff', done: colors.greenExtraLight, error: colors.redExtraLight }[$state])};

  .who {
    flex: 1 1 180px;
    min-width: 0;
  }

  .name {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 500 14px/1.4 Poppins, sans-serif;

    svg {
      color: ${colors.green};
    }
  }

  .onss {
    margin-top: 3px;
    font: 400 12px/1.4 Poppins, sans-serif;
    opacity: 0.72;
  }

  .value {
    flex: 1 1 200px;
    min-width: 0;
  }

  .stored {
    display: flex;
    align-items: center;
    height: 40px;
    font: 400 13px/1.4 Poppins, sans-serif;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  input {
    width: 100%;
    box-sizing: border-box;
    height: 40px;
    padding: 0 12px;
    font: 400 14px/40px Poppins, sans-serif;
    color: ${colors.blue};
    background: #fff;
    border: 1px solid ${colors.blueLight};
    border-radius: 8px;
    outline: none;

    &:focus {
      border-color: ${colors.green};
      box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.22);
    }
  }
`;

export const SuccessMark = styled.div`
  width: 56px;
  height: 56px;
  border-radius: 999px;
  background: ${colors.greenLight};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: ${colors.green};
  font-size: 24px;
`;

export const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 20px 24px 24px;
`;

export const Secondary = styled.button<{ $disabled: boolean }>`
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font: 500 14px/1.3 Poppins, sans-serif;
  color: ${colors.blue};
  opacity: ${({ $disabled }) => ($disabled ? 0.35 : 0.78)};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};

  &:hover {
    background: ${({ $disabled }) => ($disabled ? 'transparent' : colors.blueExtraLight)};
  }
`;

export const Primary = styled.button`
  flex: 1 1 auto;
  min-width: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 20px;
  border: none;
  border-radius: 8px;
  font: 600 15px/1.3 Poppins, sans-serif;
  color: #fff;
  background: ${colors.green};
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #009149;
    box-shadow: 0 4px 14px rgba(0, 166, 81, 0.28);
  }

  &:active:not(:disabled) {
    background: #007f40;
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.3);
  }

  &:disabled {
    background: ${colors.blueLight};
    color: ${colors.blue};
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.loading {
    background: #009149;
    cursor: progress;
  }

  /* Closing past the deadline without renewing: the one action in this modal
     that costs the customer something, so it does not wear the green. */
  &.danger {
    background: ${colors.red};

    &:hover:not(:disabled) {
      background: ${colors.redDark};
      box-shadow: 0 4px 14px rgba(237, 110, 93, 0.3);
    }

    &.loading {
      background: ${colors.redDark};
    }
  }

  .spinner {
    width: 15px;
    height: 15px;
    border-radius: 999px;
    border: 2px solid rgba(255, 255, 255, 0.4);
    border-top-color: #fff;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

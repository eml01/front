import colors from '@/styles/colors';
import { Button, Checkbox, Input, Modal } from 'antd';
import styled from 'styled-components';

const { TextArea } = Input;

// Fullscreen modal styles
export const StyledModal = styled(Modal)`
  &.ant-modal {
    top: 0;
    left: 0;
    margin: 0;
    padding: 0;
    max-width: 100vw;
    height: 100vh;
    width: 100vw !important;
  }

  .ant-modal-content {
    background: transparent;
    box-shadow: none;
    height: 100%;
    width: 100%;
    border-radius: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .ant-modal-body {
    padding: 0;
    height: 100%;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

// AI-inspired image background with opacity
export const ModalBody = styled.div`
  position: relative;
  background-color: transparent; /* Ensure the main container has no background */
  padding: 48px 32px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  width: 100%;
  height: 100%;
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center; /* Center content vertically */
  z-index: 1; /* Place content above the pseudo-element */

  /* Pseudo-element for the background image */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: url('/bg-ai.jpg') no-repeat center center/cover;
    opacity: 0.8; /* Set opacity on the background only */
    z-index: -1; /* Place the pseudo-element behind the content */
  }
`;

export const Title = styled.h2`
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 8px rgba(42, 0, 60, 0.08);
`;

export const Subtitle = styled.p`
  font-size: 18px;
  margin-bottom: 32px;
`;

export const CheckboxWrapper = styled.div`
  margin-top: 20px;
  text-align: left;
  width: 100%;
`;

export const SendButton = styled(Button)`
  background: ${colors.green};
  border: 1px solid #ddd;
  border-radius: 50%;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
`;

// New styles for the close button
export const CloseButtonContainer = styled.div`
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 10;
`;

export const CloseButton = styled(Button)`
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 20px;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.4);
    transform: scale(1.1);
  }
`;

// Additional styles for prompt modal components
export const PromptContainer = styled.div`
  width: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`;

export const StyledInputGroup = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid #ddd;
  border-radius: 12px;
  background-color: rgba(255, 255, 255, 0.92);
  overflow: hidden;
`;

export const StyledTextArea = styled(TextArea)`
  border: none !important;
  box-shadow: none !important;
  font-size: 16px;
  resize: none;
  padding: 16px;
  background: transparent;
  width: 100%;
  height: 100%;
  overflow-y: auto;
`;

export const ButtonContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  z-index: 2;
  flex-shrink: 0;
`;

export const SendButtonContainer = styled.div`
  /* A simple container for the send button */
`;

export const StyledCheckbox = styled(Checkbox)`
  .ant-checkbox-inner {
    border-radius: 50%;
  }
`;

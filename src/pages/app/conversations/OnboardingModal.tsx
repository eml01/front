import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { Button, Modal } from 'antd';
import React from 'react';
import styled from 'styled-components';

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

const ModalContentWrapper = styled.div`
  position: relative;
  min-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const ModalContent = styled.div`
  flex: 1 1 auto;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 30px 20px 30px 20px;
  text-align: center;
  box-sizing: border-box;
`;

const IconWrapper = styled.div`
  width: 75px;
  height: 75px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${colors.green} 0%, ${colors.blue} 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.5s ease-in-out;

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: scale(0.8);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

const Title = styled.h1`
  font-size: 24px;
  font-weight: 700;
  color: ${colors.blue};
  margin-bottom: 10px;
  animation: slideDown 0.6s ease-in-out;

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const Subtitle = styled.p`
  font-size: 14px;
  color: ${colors.grey};
  margin-bottom: 30px;
  line-height: 1.6;
  max-width: 500px;
  animation: slideUp 0.7s ease-in-out;

  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 40px;
  width: 100%;
  max-width: 600px;
  animation: fadeInUp 0.8s ease-in-out;

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(30px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const FeatureCard = styled.div`
  background: linear-gradient(145deg, #f9f9f9 0%, #ffffff 100%);
  border: 1px solid #e8e8e8;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
    border-color: ${colors.green};
  }

  i {
    font-size: 32px;
    color: ${colors.green};
  }

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: ${colors.blue};
    margin: 0;
  }

  p {
    font-size: 14px;
    color: ${colors.grey};
    margin: 0;
    line-height: 1.4;
  }
`;

const ActionButtonWrapper = styled.div`
  position: sticky;
  bottom: 0;
  left: 0;
  width: 100%;
  background: white;
  padding: 20px 0 10px 0;
  display: flex;
  justify-content: center;
  box-shadow: 0 -4px 15px rgba(0, 0, 0, 0.03);
  z-index: 1;
`;

const ActionButton = styled(Button)`
  font-size: 16px;
  font-weight: 600;
  padding: 10px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
  }
`;

const MODAL_VERTICAL_MARGIN = 32; // px

const OnboardingModal: React.FC<OnboardingModalProps> = ({ visible, onClose }) => {
  // AntD's Modal uses maxWidth and width. We want maxWidth: 720px-ish, and allow the modal to take most of the available height, but never go offscreen.
  // We use style property to set marginTop and marginBottom and maxHeight for "never offscreen", and wrap with scrollable/height-limiting divs.
  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      closable={false}
      style={{
        marginTop: MODAL_VERTICAL_MARGIN,
        marginBottom: MODAL_VERTICAL_MARGIN,
        // No maxHeight for Modal itself (Antd will manage for smaller screen)
        padding: 0,
      }}
      bodyStyle={{
        height: `calc(100vh - ${MODAL_VERTICAL_MARGIN * 2}px)`,
        minHeight: 400,
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <ModalContentWrapper>
        <ModalContent>
          <IconWrapper>
            <Icon icon={['fas', 'comment']} size="2x" color="#fff" />
          </IconWrapper>

          <Title>Welcome to Shyfter Talk!</Title>

          <Subtitle>
            Connect, collaborate, and communicate seamlessly with your team. Shyfter Talk makes it easy to stay in
            touch, share updates, and keep everyone on the same page.
          </Subtitle>

          <FeaturesGrid>
            <FeatureCard>
              <Icon icon={['fas', 'users']} size="xl" />
              <h3>Team Conversations</h3>
              <p>Create group chats and communicate with multiple team members at once</p>
            </FeatureCard>

            <FeatureCard>
              <Icon icon={['fas', 'clock']} size="xl" />
              <h3>Real-time Updates</h3>
              <p>Get instant notifications and see who's online in real-time</p>
            </FeatureCard>

            <FeatureCard>
              <Icon icon={['fas', 'paper-plane']} size="xl" />
              <h3>Share Files</h3>
              <p>Easily share documents, images, and files with your team</p>
            </FeatureCard>

            <FeatureCard>
              <Icon icon={['far', 'square-check']} size="xl" />
              <h3>Stay Organized</h3>
              <p>Keep all your team communications in one convenient place</p>
            </FeatureCard>
          </FeaturesGrid>
        </ModalContent>
        <ActionButtonWrapper>
          <ActionButton type="primary" onClick={onClose} size="large">
            Get Started
          </ActionButton>
        </ActionButtonWrapper>
      </ModalContentWrapper>
    </Modal>
  );
};

export default OnboardingModal;

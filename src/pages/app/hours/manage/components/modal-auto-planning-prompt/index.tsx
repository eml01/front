import { CloseButton, CloseButtonContainer, ModalBody, StyledModal } from '@/components/prompt-modal/styles';
import { CloseOutlined, LoadingOutlined } from '@ant-design/icons';
import { Button, Empty, Space, Tag, Typography } from 'antd';
import React, { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface ScheduleStreamEvent {
  message?: string;
  data?: any;
  timestamp?: string;
  final?: boolean;
  type?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onAbort: () => void;
  isGenerating: boolean;
  events: ScheduleStreamEvent[];
  error?: string | null;
}

const StreamContainer = styled.div`
  width: 60%;
  max-height: 80vh;
  padding: 40px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 20px 60px rgba(35, 0, 75, 0.2);
  display: flex;
  flex-direction: column;
  gap: 24px;

  @media (max-width: 1200px) {
    width: 80%;
    padding: 32px 24px;
  }

  @media (max-width: 768px) {
    width: 95%;
    padding: 24px 16px;
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
`;

const Title = styled(Typography.Title)`
  && {
    margin: 0;
    font-size: 26px;
    background: linear-gradient(90deg, #6a82fb 0%, #fc5c7d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
`;

const EventsWrapper = styled.div`
  flex: 1;
  min-height: 240px;
  max-height: 50vh;
  overflow-y: auto;
  padding-right: 8px;
  background: rgba(245, 245, 250, 0.9);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(106, 130, 251, 0.4);
    border-radius: 4px;
  }
`;

const EventMessage = styled.div<{ $isFinal?: boolean }>`
  font-weight: 600;
  color: #2a1f5c;
  margin-bottom: 0;
  background: none;
  border: none;
  padding: 0;
  ${({ $isFinal }) => ($isFinal ? 'color: #179769;' : '')}
`;

const ErrorBanner = styled.div`
  padding: 16px;
  border-radius: 12px;
  background: rgba(255, 77, 79, 0.12);
  border: 1px solid rgba(255, 77, 79, 0.3);
  color: #a8071a;
  font-weight: 600;
`;

const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
`;

const ModalAutoPlanningPrompt: React.FC<Props> = ({ visible, onClose, onAbort, isGenerating, events, error }) => {
  const { t } = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [events]);

  const statusTag = useMemo(() => {
    if (isGenerating) {
      return (
        <Tag color="blue">
          <Space size={6}>
            <LoadingOutlined /> {t('SCHEDULE.AI.STREAM.STATUS_RUNNING')}
          </Space>
        </Tag>
      );
    }

    if (error) {
      return <Tag color="red">{t('SCHEDULE.AI.STREAM.STATUS_ERROR')}</Tag>;
    }

    const hasFinal = events.some((event) => event.final);
    return hasFinal ? (
      <Tag color="green">{t('SCHEDULE.AI.STREAM.STATUS_COMPLETED')}</Tag>
    ) : (
      <Tag>{t('SCHEDULE.AI.STREAM.STATUS_IDLE')}</Tag>
    );
  }, [error, events, isGenerating, t]);

  return (
    <StyledModal visible={visible} onCancel={onClose} footer={null} width="100vw" centered closable={false}>
      <CloseButtonContainer>
        <CloseButton onClick={onClose} icon={<CloseOutlined />} />
      </CloseButtonContainer>
      <ModalBody>
        <StreamContainer>
          <Header>
            <Title level={3}>{t('SCHEDULE.AI.STREAM.TITLE')}</Title>
            {statusTag}
          </Header>
          <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
            {t('SCHEDULE.AI.STREAM.DESCRIPTION')}
          </Typography.Paragraph>
          <EventsWrapper ref={listRef}>
            {events.length === 0 ? (
              <Empty
                description={isGenerating ? t('SCHEDULE.AI.STREAM.WAITING') : t('SCHEDULE.AI.STREAM.NO_MESSAGES')}
              />
            ) : (
              events
                .filter((event) => event.type !== 'complete')
                .map((event, idx) => (
                  <EventMessage key={`${event.timestamp || idx}-${idx}`} $isFinal={event.final}>
                    {event.message || t('SCHEDULE.AI.STREAM.NO_MESSAGE')}
                  </EventMessage>
                ))
            )}
          </EventsWrapper>
          {error && <ErrorBanner>{error}</ErrorBanner>}
          <Footer>
            {isGenerating && (
              <Button danger onClick={onAbort}>
                {t('SCHEDULE.AI.STREAM.CANCEL')}
              </Button>
            )}
            <Button type="primary" onClick={onClose}>
              {t('GLOBAL.CLOSE')}
            </Button>
          </Footer>
        </StreamContainer>
      </ModalBody>
    </StyledModal>
  );
};

export default ModalAutoPlanningPrompt;

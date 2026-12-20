import Icon from '@/components/icon/Icon';
import { Button, Modal, message } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  className?: string;
  open: boolean;
  /** "environment" is the back camera of a phone, "user" the selfie one. */
  facingMode?: 'user' | 'environment';
  title?: string;
  fileName?: string;
  onCapture: (file: File) => void;
  onClose: () => void;
};

// Every camera the visitor has: the webcam of a laptop, either camera of a
// phone. Falls back to nothing gracefully — the caller keeps its file input,
// which is what a browser without getUserMedia, or a refused permission,
// leaves the candidate with.
const CameraCapture: React.FC<Props> = ({
  className,
  open,
  facingMode = 'environment',
  title,
  fileName = 'photo.jpg',
  onCapture,
  onClose,
}) => {
  const { t } = useTranslation('recruitment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [shooting, setShooting] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setReady(false);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1920 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setReady(true);
      } catch {
        if (!cancelled) {
          message.error(t('TRIAL_PUBLIC.CAMERA_UNAVAILABLE'));
          onClose();
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, facingMode]);

  const shoot = () => {
    const video = videoRef.current;
    if (!video || !ready) return;
    setShooting(true);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        setShooting(false);
        if (!blob) {
          message.error(t('TRIAL_PUBLIC.CAMERA_UNAVAILABLE'));
          return;
        }
        onCapture(new File([blob], fileName, { type: 'image/jpeg' }));
        onClose();
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <Modal
      className={className}
      visible={open}
      onCancel={onClose}
      title={title ?? t('TRIAL_PUBLIC.TAKE_PHOTO')}
      width={620}
      destroyOnClose
      footer={
        <div className="camera-footer">
          <Button onClick={onClose}>{t('COMMON.CANCEL')}</Button>
          <Button type="primary" disabled={!ready} loading={shooting} onClick={shoot}>
            <Icon icon={['fas', 'camera']} /> {t('TRIAL_PUBLIC.CAMERA_SHOOT')}
          </Button>
        </div>
      }
    >
      <div className="camera-stage">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={videoRef} playsInline muted autoPlay />
        {!ready && <div className="camera-waiting">{t('TRIAL_PUBLIC.CAMERA_STARTING')}</div>}
      </div>
    </Modal>
  );
};

const CameraCaptureStyled = styled(CameraCapture)`
  .camera-stage {
    position: relative;
    border-radius: 12px;
    overflow: hidden;
    background: #101820;

    video {
      display: block;
      width: 100%;
      max-height: 60vh;
      object-fit: contain;
    }
  }

  .camera-waiting {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 13px;
  }

  .camera-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
`;

export default CameraCaptureStyled;

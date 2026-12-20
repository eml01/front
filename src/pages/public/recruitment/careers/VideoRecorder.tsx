import { Button, Modal, Upload, message } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';

export const VIDEO_MAX_SECONDS = 30;
const VIDEO_MAX_BYTES = 40 * 1024 * 1024;

// Safari records mp4/h264, Chrome and Firefox webm; the first supported
// wins so the blob stays natively playable on the recording browser.
const pickMimeType = (): string => {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
  return (
    ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find((c) => MediaRecorder.isTypeSupported(c)) ?? ''
  );
};

const canRecordInBrowser = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

// A phone has a camera app of its own: full screen, the record button where
// the thumb already is, and a review of the clip before it hands it back. The
// in-page recorder, cramped inside a modal on a small screen, is for the
// laptops that have no such thing. Same call as the trial page makes for the
// photo.
const hasCoarsePointer = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

type Props = {
  video: File | null;
  onChange: (file: File | null) => void;
};

const VideoRecorder: React.FC<Props> = ({ video, onChange }) => {
  const { t } = useTranslation('recruitment');
  const [open, setOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(VIDEO_MAX_SECONDS);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState(false);

  const liveRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetPreview = useCallback(() => {
    setPreviewUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return null;
    });
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;
      if (liveRef.current) {
        liveRef.current.srcObject = stream;
        liveRef.current.play().catch(() => undefined);
      }
    } catch {
      setCameraError(true);
    }
  }, []);

  // Camera lives only while the modal is open.
  useEffect(() => {
    if (open && !previewUrl) startCamera();
    if (!open) {
      clearTimer();
      stopStream();
      resetPreview();
      setRecording(false);
      setSecondsLeft(VIDEO_MAX_SECONDS);
    }
    return () => {
      clearTimer();
      stopStream();
    };
  }, [open]);

  const stopRecording = useCallback(() => {
    clearTimer();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  }, [clearTimer]);

  const startRecording = () => {
    if (!streamRef.current) return;
    const mimeType = pickMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : undefined);
    } catch {
      setCameraError(true);
      return;
    }
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, { type });
      stopStream();
      if (blob.size === 0) {
        setCameraError(true);
        return;
      }
      setPreviewUrl(URL.createObjectURL(blob));
    };
    recorderRef.current = recorder;
    recorder.start();
    setSecondsLeft(VIDEO_MAX_SECONDS);
    setRecording(true);
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const left = VIDEO_MAX_SECONDS - Math.floor((Date.now() - startedAt) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) stopRecording();
    }, 250);
  };

  const retake = () => {
    resetPreview();
    setSecondsLeft(VIDEO_MAX_SECONDS);
    startCamera();
  };

  const useRecording = () => {
    const type = recorderRef.current?.mimeType || pickMimeType() || 'video/webm';
    const ext = type.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunksRef.current, { type });
    if (blob.size > VIDEO_MAX_BYTES) {
      message.error(t('PUBLIC.VIDEO.TOO_LARGE'));
      return;
    }
    onChange(new File([blob], `presentation.${ext}`, { type }));
    setOpen(false);
  };

  // Hand the recording over to the device: `capture` opens the camera app
  // straight in video mode, without it the phone offers its own sheet with
  // the library and the files too.
  const pickVideo = (trigger: React.ReactNode, capture?: 'user') => (
    <Upload
      accept="video/mp4,video/webm,video/quicktime"
      capture={capture}
      showUploadList={false}
      beforeUpload={(file) => {
        if (file.size > VIDEO_MAX_BYTES) {
          message.error(t('PUBLIC.VIDEO.TOO_LARGE'));
          return Upload.LIST_IGNORE;
        }
        file
          .arrayBuffer()
          .then((buffer) => onChange(new File([buffer], file.name, { type: file.type })))
          .catch(() => onChange(file));
        setOpen(false);
        return false;
      }}
    >
      {trigger}
    </Upload>
  );

  const recordCta = (
    <Button className="video-record-cta" icon={<Icon icon={['fas', 'video']} />}>
      {t('PUBLIC.VIDEO.RECORD', { seconds: VIDEO_MAX_SECONDS })}
    </Button>
  );

  // Touch screen, or a browser that cannot record: the device does it.
  const useDeviceCamera = hasCoarsePointer() || !canRecordInBrowser();

  return (
    <>
      {video ? (
        <div className="video-selected">
          <Icon icon={['fas', 'circle-check']} className="video-check" />
          <span className="video-selected-name">{t('PUBLIC.VIDEO.RECORDED')}</span>
          <Button type="text" onClick={() => onChange(null)}>
            {t('COMMON.DELETE')}
          </Button>
          {useDeviceCamera ? (
            pickVideo(<Button type="text">{t('PUBLIC.VIDEO.RETRY')}</Button>, 'user')
          ) : (
            <Button type="text" onClick={() => setOpen(true)}>
              {t('PUBLIC.VIDEO.RETRY')}
            </Button>
          )}
        </div>
      ) : useDeviceCamera ? (
        <TriggerRow>
          {pickVideo(recordCta, 'user')}
          {pickVideo(<span className="video-import">{t('PUBLIC.VIDEO.UPLOAD_FALLBACK')}</span>)}
        </TriggerRow>
      ) : (
        <Button
          className="video-record-cta"
          icon={<Icon icon={['fas', 'video']} />}
          onClick={() => setOpen(true)}
        >
          {t('PUBLIC.VIDEO.RECORD', { seconds: VIDEO_MAX_SECONDS })}
        </Button>
      )}

      <RecorderModal
        visible={open}
        footer={null}
        onCancel={() => setOpen(false)}
        destroyOnClose
        width={560}
        title={t('PUBLIC.VIDEO.TITLE')}
      >
        <p className="video-hint">{t('PUBLIC.VIDEO.HINT', { seconds: VIDEO_MAX_SECONDS })}</p>

        {cameraError ? (
          <div className="video-error">
            <p>{t('PUBLIC.VIDEO.PERMISSION_DENIED')}</p>
            {pickVideo(<Button icon={<Icon icon={['fas', 'video']} />}>{t('PUBLIC.VIDEO.UPLOAD_FALLBACK')}</Button>, 'user')}
          </div>
        ) : previewUrl ? (
          <>
            <video className="video-surface" src={previewUrl} controls playsInline />
            <div className="video-actions">
              <Button onClick={retake}>{t('PUBLIC.VIDEO.RETRY')}</Button>
              <Button type="primary" onClick={useRecording}>
                {t('PUBLIC.VIDEO.USE')}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="video-live-wrap">
              <video className="video-surface" ref={liveRef} autoPlay muted playsInline />
              {recording && (
                <span className={`video-countdown${secondsLeft <= 5 ? ' urgent' : ''}`}>
                  <span className="rec-dot" />
                  {secondsLeft}s
                </span>
              )}
            </div>
            {recording && (
              <div className="video-progress">
                <span
                  className="video-progress-fill"
                  style={{ width: `${((VIDEO_MAX_SECONDS - secondsLeft) / VIDEO_MAX_SECONDS) * 100}%` }}
                />
              </div>
            )}
            <div className="video-actions">
              {recording ? (
                <Button danger type="primary" onClick={stopRecording}>
                  {t('PUBLIC.VIDEO.STOP')}
                </Button>
              ) : (
                <Button type="primary" onClick={startRecording}>
                  {t('PUBLIC.VIDEO.START')}
                </Button>
              )}
            </div>
          </>
        )}
      </RecorderModal>
    </>
  );
};

const TriggerRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;

  .video-import {
    font-size: 13px;
    font-weight: 600;
    color: #51657a;
    cursor: pointer;

    &:hover {
      color: var(--brand, #005961);
    }
  }
`;

const RecorderModal = styled(Modal)`
  .video-hint {
    color: #51657a;
    font-size: 13px;
    line-height: 1.5;
    margin-bottom: 14px;
  }

  .video-live-wrap {
    position: relative;
  }

  .video-surface {
    width: 100%;
    max-height: 360px;
    border-radius: 12px;
    background: #10181f;
    display: block;
  }

  .video-countdown {
    position: absolute;
    top: 12px;
    right: 12px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(16, 24, 31, 0.75);
    color: #ffffff;
    font-size: 16px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;

    &.urgent {
      background: rgba(207, 43, 43, 0.9);
    }
  }

  .rec-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #ff4d4f;
    animation: video-rec-blink 1s infinite;
  }

  @keyframes video-rec-blink {
    50% {
      opacity: 0.25;
    }
  }

  .video-progress {
    height: 6px;
    border-radius: 3px;
    background: #e7ecf1;
    margin-top: 10px;
    overflow: hidden;
  }

  .video-progress-fill {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--brand, #005961);
    transition: width 0.25s linear;
  }

  .video-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 14px;
  }

  .video-error p {
    color: #51657a;
    font-size: 13.5px;
    margin-bottom: 12px;
  }
`;

export default VideoRecorder;

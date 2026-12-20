import { CloseOutlined, DeleteOutlined, PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { message as antMessage, Button, Modal } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const RecorderContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #f5f5f5;
  border-radius: 8px;
  margin-bottom: 10px;
`;

const WaveformContainer = styled.div`
  flex: 1;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 0 10px;
`;

const WaveBar = styled.div<{ height: number; isRecording: boolean }>`
  width: 3px;
  height: ${(props) => props.height}px;
  background: ${(props) => (props.isRecording ? '#52c41a' : '#1890ff')};
  border-radius: 2px;
  transition: height 0.1s ease;
`;

const TimeDisplay = styled.span`
  font-size: 14px;
  font-weight: 500;
  color: #595959;
  min-width: 50px;
`;

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  onCancel: () => void;
  onStopRecordingRef?: React.MutableRefObject<(() => void) | null>;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onRecordingComplete, onCancel, onStopRecordingRef }) => {
  const { t } = useTranslation();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [waveHeights, setWaveHeights] = useState<number[]>(Array(20).fill(10));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const playbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    startRecording();
    return () => {
      cleanup();
    };
  }, []);

  // Expose stopRecording to parent
  useEffect(() => {
    if (onStopRecordingRef) {
      onStopRecordingRef.current = stopRecording;
    }
    return () => {
      if (onStopRecordingRef) {
        onStopRecordingRef.current = null;
      }
    };
  }, [onStopRecordingRef]);

  const cleanup = () => {
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    if (playbackIntervalRef.current) clearInterval(playbackIntervalRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) audioContextRef.current.close();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Setup audio context for visualization
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Start visualizing
      visualizeAudio();

      // Setup media recorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Get duration
        const audio = new Audio(url);
        audio.addEventListener('loadedmetadata', () => {
          setDuration(audio.duration);
        });

        stream.getTracks().forEach((track) => track.stop());

        // Automatically save to parent when recording stops
        onRecordingComplete(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);

      // Start timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      antMessage.error(t('CONVERSATIONS.AUDIO.MICROPHONE_ERROR'));
      onCancel();
    }
  };

  const visualizeAudio = () => {
    if (!analyserRef.current) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const animate = () => {
      if (!analyserRef.current) return;

      analyserRef.current.getByteFrequencyData(dataArray);

      // Sample data to get wave heights
      const step = Math.floor(bufferLength / 20);
      const heights = Array(20)
        .fill(0)
        .map((_, i) => {
          const value = dataArray[i * step] || 0;
          return Math.max(10, (value / 255) * 40);
        });

      setWaveHeights(heights);
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    }
  };

  const togglePlayback = () => {
    if (!audioUrl) return;

    if (!audioElementRef.current) {
      audioElementRef.current = new Audio(audioUrl);
      audioElementRef.current.addEventListener('ended', () => {
        setIsPlaying(false);
        setPlaybackTime(0);
        if (playbackIntervalRef.current) {
          clearInterval(playbackIntervalRef.current);
        }
      });
    }

    if (isPlaying) {
      audioElementRef.current.pause();
      setIsPlaying(false);
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
    } else {
      audioElementRef.current.play();
      setIsPlaying(true);

      playbackIntervalRef.current = setInterval(() => {
        if (audioElementRef.current) {
          setPlaybackTime(audioElementRef.current.currentTime);
        }
      }, 100);
    }
  };

  const handleDelete = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.AUDIO.DELETE_RECORDING'),
      content: t('CONVERSATIONS.AUDIO.DELETE_RECORDING_CONFIRM'),
      okText: t('GLOBAL.DELETE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: () => {
        cleanup();
        onCancel();
      },
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <RecorderContainer>
      {isRecording ? (
        <>
          <Button type="primary" danger icon={<PauseCircleOutlined />} onClick={stopRecording} size="large" />
          <WaveformContainer>
            {waveHeights.map((height, i) => (
              <WaveBar key={i} height={height} isRecording={true} />
            ))}
          </WaveformContainer>
          <TimeDisplay>{formatTime(recordingTime)}</TimeDisplay>
          <Button icon={<CloseOutlined />} onClick={handleDelete} size="large" />
        </>
      ) : (
        <>
          <Button
            type="primary"
            icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={togglePlayback}
            size="large"
          />
          <WaveformContainer>
            {waveHeights.map((height, i) => {
              const progress = duration > 0 ? (playbackTime / duration) * 20 : 0;
              const isPassed = i < progress;
              return <WaveBar key={i} height={height} isRecording={false} style={{ opacity: isPassed ? 1 : 0.3 }} />;
            })}
          </WaveformContainer>
          <TimeDisplay>
            {formatTime(playbackTime)} / {formatTime(duration)}
          </TimeDisplay>
          <Button icon={<DeleteOutlined />} onClick={handleDelete} danger size="large" />
        </>
      )}
    </RecorderContainer>
  );
};

export default AudioRecorder;

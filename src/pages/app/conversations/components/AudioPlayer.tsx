import { PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Button, Slider } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

const AudioPlayerContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.03);
  border-radius: 8px;
  min-width: 250px;
  max-width: 350px;
`;

const TimeDisplay = styled.span`
  font-size: 12px;
  color: #595959;
  min-width: 45px;
  text-align: center;
`;

const WaveformSlider = styled(Slider)`
  flex: 1;
  margin: 0 8px;

  .ant-slider-rail {
    background: rgba(0, 0, 0, 0.1);
  }

  .ant-slider-track {
    background: #1890ff;
  }

  .ant-slider-handle {
    border-color: #1890ff;
  }
`;

interface AudioPlayerProps {
  src: string;
  fileName?: string;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, fileName }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
      setIsLoading(false);
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    });

    audio.addEventListener('error', (e) => {
      console.error('Audio loading error:', e);
      setIsLoading(false);
    });

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      audio.pause();
      audio.remove();
    };
  }, [src]);

  const togglePlayPause = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    } else {
      audioRef.current.play();
      setIsPlaying(true);

      intervalRef.current = setInterval(() => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime);
        }
      }, 100);
    }
  };

  const handleSliderChange = (value: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = value;
    setCurrentTime(value);
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <AudioPlayerContainer>
      <Button
        type="text"
        icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
        onClick={togglePlayPause}
        disabled={isLoading}
        style={{ fontSize: 24, padding: 0, color: '#1890ff' }}
      />
      <WaveformSlider
        min={0}
        max={duration || 100}
        value={currentTime}
        onChange={handleSliderChange}
        step={0.1}
        tooltip={{ formatter: (value) => formatTime(value || 0) }}
      />
      <TimeDisplay>
        {formatTime(currentTime)} / {formatTime(duration)}
      </TimeDisplay>
    </AudioPlayerContainer>
  );
};

export default AudioPlayer;

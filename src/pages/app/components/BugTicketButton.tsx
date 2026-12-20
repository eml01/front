import apiV3 from '@/api/v3';
import Icon from '@/components/icon/Icon';
import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import { Button, message, Tooltip } from 'antd';
import React, { useContext, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

interface NetworkRequest {
  url: string;
  method: string;
  status: number;
  queryParams?: Record<string, string>;
  headers?: Record<string, string>;
  requestPayload?: any;
  response?: any;
  timestamp: number;
}

const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-auth-token', 'x-csrf-token', 'proxy-authorization'];

const parseQueryParams = (url: string): Record<string, string> => {
  try {
    const parsed = new URL(url, window.location.origin);
    const params: Record<string, string> = {};
    parsed.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  } catch {
    return {};
  }
};

const sanitizeHeaders = (headers: Record<string, string>): Record<string, string> => {
  const sanitized: Record<string, string> = {};
  Object.entries(headers).forEach(([key, value]) => {
    if (!SENSITIVE_HEADERS.includes(key.toLowerCase())) {
      sanitized[key] = value;
    }
  });
  return sanitized;
};

const extractFetchHeaders = (init?: HeadersInit): Record<string, string> => {
  if (!init) return {};
  const out: Record<string, string> = {};
  if (init instanceof Headers) {
    init.forEach((value, key) => {
      out[key] = value;
    });
  } else if (Array.isArray(init)) {
    init.forEach(([key, value]) => {
      out[key] = value;
    });
  } else {
    Object.entries(init).forEach(([key, value]) => {
      out[key] = String(value);
    });
  }
  return sanitizeHeaders(out);
};

interface Props {
  className?: string;
}

const BugTicketButton: React.FC<Props> = ({ className }) => {
  const { state: appContextState } = useContext(AppContext);
  const { state: authState } = useContext(AuthContext);
  const { activeDepartment, activeDepartmentId } = appContextState;
  const { userDetails } = authState;

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [recordingStream, setRecordingStream] = useState<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const failedRequestsRef = useRef<NetworkRequest[]>([]);
  const networkInterceptorRef = useRef<boolean>(false);
  const screenshotsRef = useRef<Blob[]>([]);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const isCancelledRef = useRef<boolean>(false);

  // Intercept network requests
  useEffect(() => {
    if (!isRecording || networkInterceptorRef.current) {
      return;
    }

    networkInterceptorRef.current = true;

    // Intercept fetch requests
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [url, options = {}] = args;
      let requestUrl = '';
      if (typeof url === 'string') {
        requestUrl = url;
      } else if (url instanceof URL) {
        requestUrl = url.toString();
      } else if (url instanceof Request) {
        requestUrl = url.url;
      }
      const method = options.method || 'GET';
      const queryParams = parseQueryParams(requestUrl);
      let headers = extractFetchHeaders(options.headers);
      if (url instanceof Request) {
        const reqHeaders: Record<string, string> = {};
        url.headers.forEach((value, key) => {
          reqHeaders[key] = value;
        });
        headers = { ...sanitizeHeaders(reqHeaders), ...headers };
      }
      let requestPayload = null;
      if (options.body) {
        if (typeof options.body === 'string') {
          try {
            requestPayload = JSON.parse(options.body);
          } catch {
            requestPayload = options.body;
          }
        } else if (options.body instanceof FormData) {
          requestPayload = { _type: 'FormData', _note: 'FormData content cannot be serialized' };
        } else {
          requestPayload = options.body;
        }
      }

      try {
        const response = await originalFetch(...args);
        const clonedResponse = response.clone();

        if (response.status >= 400) {
          const responseData = await clonedResponse.json().catch(() => null);
          failedRequestsRef.current.push({
            url: requestUrl,
            method,
            status: response.status,
            queryParams,
            headers,
            requestPayload,
            response: responseData,
            timestamp: Date.now(),
          });
        }

        return response;
      } catch (error) {
        failedRequestsRef.current.push({
          url: requestUrl,
          method,
          status: 0,
          queryParams,
          headers,
          requestPayload,
          response: { error: error instanceof Error ? error.message : 'Network error' },
          timestamp: Date.now(),
        });
        throw error;
      }
    };

    const originalXhrOpen = XMLHttpRequest.prototype.open;
    const originalXhrSend = XMLHttpRequest.prototype.send;
    const originalXhrSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      async: boolean = true,
      username?: string | null,
      password?: string | null,
    ) {
      (this as any).__bugTicketMethod = method;
      (this as any).__bugTicketUrl = typeof url === 'string' ? url : url.toString();
      (this as any).__bugTicketHeaders = {};
      return originalXhrOpen.call(this, method, url, async, username, password);
    };

    XMLHttpRequest.prototype.setRequestHeader = function (name: string, value: string) {
      if (!(this as any).__bugTicketHeaders) {
        (this as any).__bugTicketHeaders = {};
      }
      (this as any).__bugTicketHeaders[name] = value;
      return originalXhrSetRequestHeader.call(this, name, value);
    };

    XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
      let requestPayload: any = null;
      if (body) {
        if (typeof body === 'string') {
          try {
            requestPayload = JSON.parse(body);
          } catch {
            requestPayload = body;
          }
        } else if (body instanceof FormData) {
          requestPayload = { _type: 'FormData', _note: 'FormData content cannot be serialized' };
        } else {
          requestPayload = body;
        }
      }

      const handleEnd = () => {
        const status = this.status;
        const requestUrl = (this as any).__bugTicketUrl || '';
        const method = (this as any).__bugTicketMethod || 'GET';
        const queryParams = parseQueryParams(requestUrl);
        const headers = sanitizeHeaders((this as any).__bugTicketHeaders || {});

        if (status === 0) {
          failedRequestsRef.current.push({
            url: requestUrl,
            method,
            status: 0,
            queryParams,
            headers,
            requestPayload,
            response: { error: 'Network error' },
            timestamp: Date.now(),
          });
        } else if (status >= 400) {
          let responseData: any = null;
          try {
            const responseType = this.responseType;
            if (responseType === '' || responseType === 'text') {
              responseData = this.responseText ? JSON.parse(this.responseText) : null;
            } else if (responseType === 'json') {
              responseData = this.response;
            }
          } catch {
            responseData = this.responseText || null;
          }

          failedRequestsRef.current.push({
            url: requestUrl,
            method,
            status,
            queryParams,
            headers,
            requestPayload,
            response: responseData,
            timestamp: Date.now(),
          });
        }

        this.removeEventListener('loadend', handleEnd);
      };

      this.addEventListener('loadend', handleEnd);
      return originalXhrSend.call(this, body);
    };

    return () => {
      window.fetch = originalFetch;
      XMLHttpRequest.prototype.open = originalXhrOpen;
      XMLHttpRequest.prototype.send = originalXhrSend;
      XMLHttpRequest.prototype.setRequestHeader = originalXhrSetRequestHeader;
      networkInterceptorRef.current = false;
    };
  }, [isRecording]);

  const startCountdown = () => {
    setCountdown(3);
    let currentCount = 3;
    const interval = setInterval(() => {
      currentCount -= 1;
      if (currentCount <= 0) {
        clearInterval(interval);
        setCountdown(null);
        startRecording();
      } else {
        setCountdown(currentCount);
      }
    }, 1000);
  };

  const startRecording = async () => {
    try {
      // Request screen recording permission (pre-select monitor/screen)
      // Note: Browsers require user interaction to select screen, but we pre-select "monitor"
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
        } as MediaTrackConstraints,
        audio: false,
      });

      // Automatically start recording once permission is granted
      // The user still needs to click "Share" in the browser dialog

      setRecordingStream(stream);
      setIsRecording(true);

      // Reset failed requests and screenshots
      failedRequestsRef.current = [];
      screenshotsRef.current = [];
      isCancelledRef.current = false;

      // Create a hidden video element to capture frames from the stream
      const video = document.createElement('video');
      video.srcObject = stream;
      video.autoplay = true;
      video.playsInline = true;
      videoElementRef.current = video;

      // Wait for video to be ready
      video.onloadedmetadata = () => {
        video.play();
      };

      // Create MediaRecorder with lower quality settings for smaller file size
      const options: MediaRecorderOptions = {
        mimeType: 'video/webm;codecs=vp8',
        videoBitsPerSecond: 1000000, // 1 Mbps (lower than default for compression)
      };

      // Try to use VP9 codec if available (better compression)
      if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
        options.mimeType = 'video/webm;codecs=vp9';
        options.videoBitsPerSecond = 800000; // 0.8 Mbps for VP9
      }

      const mediaRecorder = new MediaRecorder(stream, options);

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Only create ticket if recording was stopped normally (not cancelled)
        if (!isCancelledRef.current && chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: 'video/webm' });
          await createBugTicket(blob);
        }
        chunksRef.current = [];
        setIsPaused(false);
      };

      mediaRecorder.start();

      // Stop recording when user stops sharing
      stream.getVideoTracks()[0].onended = () => {
        stopRecording();
      };
    } catch (error: any) {
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        message.error('Screen recording permission is required. Please allow screen sharing to create a bug ticket.');
      } else {
        message.error('Failed to start screen recording: ' + (error.message || 'Unknown error'));
      }
      setIsRecording(false);
      setCountdown(null);
    }
  };

  const takeScreenshot = () => {
    const video = videoElementRef.current;
    if (!video || !recordingStream) {
      message.error('Cannot take screenshot: video stream not available');
      return;
    }

    try {
      // Create a canvas to capture the video frame
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || window.screen.width;
      canvas.height = video.videoHeight || window.screen.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        message.error('Cannot take screenshot: canvas context not available');
        return;
      }

      // Draw the current video frame to the canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob
      canvas.toBlob((blob) => {
        if (blob) {
          screenshotsRef.current.push(blob);
          message.success('Screenshot taken successfully!');
        } else {
          message.error('Failed to capture screenshot');
        }
      }, 'image/png');
    } catch (error: any) {
      message.error('Failed to take screenshot: ' + (error.message || 'Unknown error'));
    }
  };

  const togglePause = () => {
    const mediaRecorder = mediaRecorderRef.current;
    if (!mediaRecorder) {
      return;
    }

    try {
      if (isPaused) {
        // Resume recording
        if (mediaRecorder.state === 'paused') {
          mediaRecorder.resume();
        } else if (mediaRecorder.state === 'inactive') {
          // If recorder was stopped, restart it
          mediaRecorder.start();
        }
        setIsPaused(false);
        message.info('Recording resumed');
      } else {
        // Pause recording
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.pause();
          setIsPaused(true);
          message.info('Recording paused');
        }
      }
    } catch (error: any) {
      // If pause/resume is not supported, show error
      message.error('Pause/resume not supported in this browser');
    }
  };

  const cancelRecording = () => {
    // Set flag to prevent ticket creation
    isCancelledRef.current = true;

    // Stop MediaRecorder without creating ticket
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    // Clean up stream and video element
    if (recordingStream) {
      recordingStream.getTracks().forEach((track) => track.stop());
    }
    if (videoElementRef.current) {
      videoElementRef.current.srcObject = null;
      videoElementRef.current = null;
    }

    // Reset all data
    chunksRef.current = [];
    screenshotsRef.current = [];
    failedRequestsRef.current = [];
    setRecordingStream(null);
    setIsRecording(false);
    setIsPaused(false);

    message.info('Recording cancelled');
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      // Stop the MediaRecorder, which will trigger onstop and createBugTicket
      mediaRecorderRef.current.stop();
    } else {
      // If MediaRecorder is already stopped, create ticket with existing video
      if (chunksRef.current.length > 0) {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        createBugTicket(blob);
        chunksRef.current = [];
      }
    }
    // Clean up stream and video element
    if (recordingStream) {
      recordingStream.getTracks().forEach((track) => track.stop());
    }
    if (videoElementRef.current) {
      videoElementRef.current.srcObject = null;
      videoElementRef.current = null;
    }
    setRecordingStream(null);
    setIsRecording(false);
  };

  const compressVideo = async (videoBlob: Blob): Promise<Blob> => {
    // For now, return the original blob
    // The compression is already handled by MediaRecorder settings (lower bitrate)
    // If more aggressive compression is needed, we can add FFmpeg.wasm later
    return videoBlob;
  };

  const createBugTicket = async (videoBlob: Blob) => {
    try {
      // Show compression message
      const compressionMessage = message.loading('Compressing video...', 0);

      // Compress video before uploading
      const compressedVideo = await compressVideo(videoBlob);

      compressionMessage();

      const formData = new FormData();
      formData.append('video', compressedVideo, 'bug-recording.webm');

      // Append all screenshots
      screenshotsRef.current.forEach((screenshot, index) => {
        formData.append(`screenshots[]`, screenshot, `screenshot-${index + 1}.png`);
      });

      formData.append('accountId', activeDepartment?.accountId?.toString() || '');
      formData.append('departmentId', activeDepartmentId?.toString() || '');
      formData.append('departmentName', activeDepartment?.company || '');
      formData.append('userId', userDetails?.id?.toString() || '');
      formData.append('userName', userDetails?.userName || '');
      formData.append('failedRequests', JSON.stringify(failedRequestsRef.current));

      // Send accessToken from localStorage (the original customer success token, not the impersonate token)
      const accessToken = localStorage.getItem('accessToken');
      if (accessToken) {
        formData.append('accessToken', accessToken);
      }

      await apiV3('v3/notion/create-bug-ticket', {
        method: 'POST',
        body: formData as any,
      });

      message.success('Bug ticket created successfully!');

      // Clean up
      screenshotsRef.current = [];
    } catch (error: any) {
      message.error('Failed to create bug ticket: ' + (error.message || 'Unknown error'));
    }
  };

  if (!authState.impersonate) {
    return null;
  }

  return (
    <>
      {countdown !== null && (
        <CountdownOverlay>
          <CountdownNumber>{countdown}</CountdownNumber>
        </CountdownOverlay>
      )}
      <div className={`${className} ${isRecording ? 'recording-buttons' : 'create-button'}`}>
        {isRecording ? (
          <>
            <Tooltip title="Take a screenshot" placement="left">
              <Button type="primary" onClick={takeScreenshot} disabled={isPaused}>
                <Icon icon={['fas', 'camera']} className="icon" />
              </Button>
            </Tooltip>
            <Tooltip title={isPaused ? 'Resume recording' : 'Pause recording'} placement="left">
              <Button type="primary" onClick={togglePause}>
                <Icon icon={isPaused ? ['fas', 'play'] : ['fas', 'pause']} className="icon" />
              </Button>
            </Tooltip>
            <Tooltip title="Stop recording" placement="left">
              <Button type="primary" danger onClick={() => stopRecording()}>
                <Icon icon={['fas', 'stop']} className="icon" />
              </Button>
            </Tooltip>
            <Tooltip title="Cancel recording" placement="left">
              <Button onClick={cancelRecording}>
                <Icon icon={['fas', 'xmark']} className="icon" />
              </Button>
            </Tooltip>
          </>
        ) : (
          <Button type="primary" danger onClick={startCountdown} disabled={countdown !== null}>
            <Icon icon={['fas', 'bug']} style={{ marginRight: 8 }} />
            <span>Create ticket</span>
          </Button>
        )}
      </div>
    </>
  );
};

const CountdownOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999999;
`;

const CountdownNumber = styled.div`
  font-size: 200px;
  font-weight: bold;
  color: #ff4d4f;
  text-shadow: 0 0 20px rgba(255, 77, 79, 0.8);
`;

// Here we correct the right offset to really stick to the edge of the screen
export default styled(BugTicketButton)`
  position: fixed;
  top: 50%;
  right: -48px;
  transform: translateY(-50%) rotate(-90deg);
  transform-origin: center center;
  z-index: 999999;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  margin: 0;
  white-space: nowrap;

  &.recording-buttons {
    right: 0;

    .icon {
      transform: rotate(90deg);
    }
  }
`;

import * as Sentry from '@sentry/react';
import { Button, Result, Typography } from 'antd';
import React from 'react';

interface ErrorBoundaryProps {
  children: any;
}

const ErrorBoundary: React.FC<ErrorBoundaryProps> = ({ children }) => (
  <Sentry.ErrorBoundary
    beforeCapture={(scope, error) => {
      scope.setLevel('fatal');
      scope.setTag('error_boundary', 'root');
      scope.setContext('error_boundary', {
        url: window.location.href,
        referrer: document.referrer || null,
        online: navigator.onLine,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        thrownType: error === null ? 'null' : typeof error,
        thrownConstructor: (error as any)?.constructor?.name ?? null,
      });
    }}
    fallback={({ eventId }) => (
      <Result
        status="500"
        title="Error"
        subTitle={
          <div>
            <div>Sorry, something went wrong.</div>
            {eventId && (
              <Typography.Text type="secondary" copyable={{ text: eventId }}>
                Error ID: {eventId}
              </Typography.Text>
            )}
          </div>
        }
        extra={
          <div>
            <Button
              type="primary"
              onClick={() => {
                location.reload();
              }}
            >
              REFRESH
            </Button>
            <Button
              type="primary"
              onClick={() => {
                localStorage.clear();
                sessionStorage.clear();
                location.reload();
              }}
              style={{ marginLeft: 10 }}
              danger
            >
              LOG OUT
            </Button>
          </div>
        }
      />
    )}
  >
    {children}
  </Sentry.ErrorBoundary>
);

export default ErrorBoundary;

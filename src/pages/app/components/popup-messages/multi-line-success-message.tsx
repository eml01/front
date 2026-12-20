import React from 'react';
import { message } from 'antd';

export const multiLineSuccessMessage = (title: string, messages: string[], duration?: number) => {
  message.success({
    content: (
      <div style={{ padding: '15px 25px' }}>
        <span style={{ marginBottom: '10px', display: 'block' }}>
          {title}
          <br />
        </span>
        {messages.map((m) => (
          <span style={{ color: '#ACACAC' }}>
            {m}
            <br />
          </span>
        ))}
      </div>
    ),
    icon: <span />,
    duration: duration || 1,
  });
};

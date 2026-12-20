import React from 'react';

export const HelpExample: React.FC<{ caption: string; children: React.ReactNode }> = ({ caption, children }) => (
  <div className="example-box">
    <div className="example-caption">{caption}</div>
    {children}
  </div>
);

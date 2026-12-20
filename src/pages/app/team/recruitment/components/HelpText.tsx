import React from 'react';

export const HelpText: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="intro">{children}</p>
);

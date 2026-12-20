import React from 'react';

export const DOT_COMPLETED = '#52c41a';
export const DOT_MISSING = '#ff4d4f';

const Dot: React.FC<{ color: string }> = ({ color }) => (
  <div style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, backgroundColor: color }} />
);

export default Dot;

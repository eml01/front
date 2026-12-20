import React from 'react';

type Props = {
  style?: React.CSSProperties;
  transparent?: boolean;
};

const AiTag = ({ style, transparent }: Props) => {
  return (
    <span
      style={{
        background: transparent ? 'rgba(255,255,255,0.15)' : '#fc5c7d',
        color: '#fff',
        fontSize: 10,
        padding: '2px 5px',
        borderRadius: 3,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        boxShadow: '0 2px 4px rgba(106,130,251,0.12), 0 1px 2px rgba(252,92,125,0.10)',
        border: 'none',
        outline: 'none',
        display: 'inline-block',
        transition: 'box-shadow 0.2s',
        ...style,
      }}
    >
      AI
    </span>
  );
};

export default AiTag;

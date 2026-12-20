import { Button, ButtonProps, Tooltip } from 'antd';
import React from 'react';
import { AiIcon } from './custom-icons/AiIcon';

type Props = {
  title: string | JSX.Element;
  style?: React.CSSProperties;
  tooltip?: string;
  containerStyle?: React.CSSProperties;
} & ButtonProps;

const AiButton = ({ title, style, containerStyle, tooltip, ...buttonProps }: Props) => {
  const borderRadius = style?.borderRadius ?? 6;

  const buttonContent = (
    <div
      style={{
        position: 'relative',
        borderRadius,
        display: 'inline-block',
        ...containerStyle,
      }}
    >
      <Button
        style={{
          position: 'relative',
          zIndex: 1,
          background: 'linear-gradient(#fff, #fff) padding-box, linear-gradient(90deg, #3F83F4, #D82F9A) border-box',
          color: '#fff',
          border: '2px solid transparent',
          borderRadius,
          boxShadow: '0 2px 4px rgba(106,130,251,0.12), 0 1px 2px rgba(252,92,125,0.10)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          height: 32,
          padding: '0 10px',
          ...style,
        }}
        {...buttonProps}
      >
        <AiIcon gradient style={{ width: 18, height: 18, minWidth: 18, minHeight: 18 }} />
        <span
          style={{
            background: 'linear-gradient(90deg, #3F83F4, #D82F9A)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            fontWeight: 600,
          }}
        >
          {title}
        </span>
      </Button>
    </div>
  );

  return tooltip ? <Tooltip title={tooltip}>{buttonContent}</Tooltip> : buttonContent;
};

export default AiButton;

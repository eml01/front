import { Button } from 'antd';
import React from 'react';

interface FloatingActionsProps {
  visible: boolean;
  onClose: () => void;
  onApprove: () => void;
}

const FloatingActions: React.FC<FloatingActionsProps> = ({ visible, onClose, onApprove }) => {
  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 5,
        transform: 'translateX(-50%)',
        zIndex: 99999,
        boxShadow: '0 8px 32px rgba(106,130,251,0.18), 0 2px 8px rgba(252,92,125,0.12)',
        borderRadius: 8,
        padding: '10px 32px 10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        border: '1.5px solid #ececec',
        minWidth: '50%',
        maxWidth: '90vw',
        pointerEvents: 'auto',
        animation: 'ai-glow 2.5s infinite alternate',
        background: 'linear-gradient(90deg, #f8fafc 0%, #f3e7e9 100%)', // light AI background
      }}
    >
      <i
        className="icon-magic"
        style={{
          fontSize: 22,
          color: '#fc5c7d',
          filter: 'drop-shadow(0 0 12px #6a82fb)',
          marginRight: 6,
          textShadow: '0 0 12px #6a82fb88',
        }}
      />
      <Button
        type="primary"
        onClick={onClose}
        danger
        style={{
          borderRadius: 8,
          fontWeight: 600,
          border: 'none',
          boxShadow: '0 2px 8px #fc5c7d33',
          color: '#fff',
          padding: '6px 22px',
          transition: 'box-shadow 0.2s',
        }}
      >
        Decline
      </Button>
      <Button
        type="primary"
        onClick={onApprove}
        style={{
          borderRadius: 8,
          fontWeight: 600,
          border: 'none',
          boxShadow: '0 2px 8px #6a82fb33',
          color: '#fff',
          padding: '6px 22px',
          transition: 'box-shadow 0.2s',
        }}
      >
        Approve
      </Button>
      <style>
        {`
          @keyframes ai-glow {
            0% { box-shadow: 0 8px 32px #6a82fb33, 0 2px 8px #fc5c7d22; }
            100% { box-shadow: 0 8px 48px #fc5c7d55, 0 2px 16px #6a82fb33; }
          }
          @keyframes ai-magic-spin {
            0% { transform: rotate(0deg);}
            100% { transform: rotate(360deg);}
          }
        `}
      </style>
    </div>
  );
};

export default FloatingActions;

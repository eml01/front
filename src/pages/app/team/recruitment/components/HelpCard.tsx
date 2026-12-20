import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import React, { useState } from 'react';
import styled from 'styled-components';
import Panel from './Panel';

type HelpCardProps = {
  icon: React.ReactNode;
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
};

const HelpCardBase: React.FC<HelpCardProps> = ({ icon, title, defaultOpen = true, children, className }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Panel padding={0} className={className}>
      <div className="header" onClick={() => setOpen((o) => !o)}>
        <span className="header-icon">{icon}</span>
        <div className="header-title">{title}</div>
        <span className="chevron">{open ? <Icon icon={['fas', 'chevron-up']} /> : <Icon icon={['fas', 'chevron-down']} />}</span>
      </div>
      {open && <div className="body">{children}</div>}
    </Panel>
  );
};

export const HelpCard = styled(HelpCardBase)`
  margin-bottom: 20px;

  .header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 24px;
    cursor: pointer;
  }

  .header-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex: 0 0 auto;
  }

  .header-title {
    flex: 1;
    font-size: 15px;
    font-weight: 800;
  }

  .chevron {
    color: ${colors.grey};
  }

  .body {
    padding: 0 24px 20px;
  }

  .intro {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0 0 16px;
  }

  .example-box {
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 12px 16px;
  }

  .example-caption {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: ${colors.grey};
    margin-bottom: 10px;
  }

  .question-block {
    margin-top: 16px;
  }

  .question-title {
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 4px;
  }

  .question-text {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0;
  }
`;

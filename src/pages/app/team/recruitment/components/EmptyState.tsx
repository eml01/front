import Icon from '@/components/icon/Icon';
import { FontAwesomeIconProps } from '@fortawesome/react-fontawesome';
import React from 'react';
import styled from 'styled-components';
import colors from '@/styles/colors';

type Props = {
  icon?: FontAwesomeIconProps['icon'];
  title?: string;
  description?: string;
  action?: React.ReactNode;
  fill?: boolean;
  className?: string;
};

const EmptyState: React.FC<Props> = ({ icon, title, description, action, fill, className }) => (
  <div className={fill ? `${className} fill` : className}>
    <div className="empty-badge">
      <Icon icon={icon ?? ['fas', 'inbox']} />
    </div>
    {title && <div className="empty-title">{title}</div>}
    {description && <div className="empty-description">{description}</div>}
    {action && <div className="empty-action">{action}</div>}
  </div>
);

const EmptyStateStyled = styled(EmptyState)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 24px;
  background: #fff;
  border: 1px solid ${colors.blueLight};
  border-radius: 14px;

  &.fill {
    min-height: 300px;
    border: none;
    border-radius: 0;
    background: transparent;
  }

  .empty-badge {
    width: 66px;
    height: 66px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 18px;
    font-size: 25px;
    color: ${colors.green};
    background: ${colors.greenExtraLight};
    margin-bottom: 16px;
  }

  .empty-title {
    font-size: 16px;
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 6px;
  }

  .empty-description {
    font-size: 14px;
    line-height: 1.55;
    color: ${colors.grey};
    max-width: 340px;
  }

  .empty-action {
    margin-top: 20px;
  }
`;

export default EmptyStateStyled;

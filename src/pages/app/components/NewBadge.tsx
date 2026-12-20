import colors from '@/styles/colors';
import { Tooltip } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled, { CSSProperties } from 'styled-components';

interface Props {
  className?: string;
  end: string;
  /** Overrides the default "New" wording, e.g. a module still in beta. */
  label?: string;
  link?: string;
  noTooltip?: boolean;
  style?: CSSProperties;
}

const NewBadge: React.FC<Props> = ({ className, end, label, link, noTooltip, style }) => {
  const { t } = useTranslation();
  const [display, setDisplay] = useState<'flex' | 'none'>('flex');

  useEffect(() => {
    if (moment().unix() >= moment(end).unix()) {
      setDisplay('none');
    }
  }, []);

  const onClick = () => {
    if (link) {
      window.open(link, '_blank');
    }
  };

  // Compose the style so that the style prop is applied last (overrides display/alignItems)
  const baseStyle = { display, alignItems: 'center' };
  const mergedStyle = { ...baseStyle, ...style };

  return (
    <>
      {!noTooltip ? (
        <Tooltip
          mouseEnterDelay={0}
          overlay={<span>{t('GLOBAL.CLICK_TO_VIEW_MORE')}</span>}
          className={className}
          style={mergedStyle}
        >
          <div onClick={onClick} style={mergedStyle}>
            <span>{label ?? t('GLOBAL.NEW')}</span>
          </div>
        </Tooltip>
      ) : (
        <div className={className} style={mergedStyle}>
          <span>{label ?? t('GLOBAL.NEW')}</span>
        </div>
      )}
    </>
  );
};

export default styled(NewBadge)`
  display: inline;
  margin-right: 5px;
  background-color: ${colors.purple};
  color: #fff;
  border-radius: 5px;
  padding: 2px 5px;
  font-size: 12px;
  max-height: 23px;
`;

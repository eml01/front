import colors from '@/styles/colors';
import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useGetIndicatorStats } from './hooks';

interface Props {
  className?: string;
  recordId?: string;
  departmentId?: string;
}

const Indicators: React.FC<Props> = ({ className, recordId }) => {
  const { t, i18n } = useTranslation();
  const { indicatorStats, isLoading } = useGetIndicatorStats(recordId!);

  return (
    <div className={`${className} indicators`}>
      {indicatorStats?.indicators?.map(({ title, value }, i) => {
        const infoKey = `HR.INDICATORS.${title}_INFO`;
        const hasInfo = i18n.exists(infoKey);

        return (
          <div key={`indicator_${i}`} className="card-shadow indicator-container">
            <h4>
              {t([`HR.INDICATORS.${title}`, `HR.COUNTER_TYPES.${title}`])}
              {hasInfo && (
                <Tooltip title={t(infoKey)}>
                  <InfoCircleOutlined className="indicator-info" />
                </Tooltip>
              )}
            </h4>
            <span className="indicator">{value}</span>
          </div>
        );
      })}
    </div>
  );
};

export default styled(Indicators)`
  display: flex;
  margin-bottom: 20px;
  .card-shadow {
    flex: 1 1 0px;
    text-align: center;
    &:nth-of-type(n + 2) {
      margin-left: 10px;
    }
  }
  .indicator {
    margin-top: 10px;
    color: ${colors.grey};
    font-size: 24px;
    line-height: 14px;
  }
  .indicator-info {
    margin-left: 6px;
    color: ${colors.grey};
    font-size: 13px;
    cursor: help;
    vertical-align: middle;
  }

  @media screen and (max-width: 900px) {
    .indicators {
      flex-direction: column;

      .card-shadow {
        padding: 35px 0;

        &:nth-of-type(n + 2) {
          margin-left: 0;
          margin-top: 15px;
        }

        h4 {
          margin: 0;
        }
      }
    }
  }
`;

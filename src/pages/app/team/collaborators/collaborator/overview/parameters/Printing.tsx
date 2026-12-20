import React from 'react';
import styled from 'styled-components';
import { Form, Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import { IUserParams } from '@/types/user-params.model';

interface Props {
  className?: string;
  reportsList: IUserParams['reportsList'];
}

const Printing: React.FC<Props> = ({ reportsList, className }) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  return (
    <div className={className}>
      <h4>{t('USERS.USER.SETTINGS.PRINTING_SELECTION')}</h4>
      {reportsList?.map((report) => (
        <div key={`report_${report.id}`} className="options-wrapper">
          <span>{report.name}</span>
          <Form.Item
            name={['reports', report.id || '']}
            className="one-line"
            valuePropName="checked"
            style={{ margin: 0 }}
          >
            <Switch size={'small'} />
          </Form.Item>
        </div>
      ))}
    </div>
  );
};

const PrintingStyled = styled(Printing)`
  .options-wrapper {
    display: flex;
    align-items: center;
    width: 100%;
    justify-content: space-between;

    &:hover {
      background-color: #d9d9d933;
    }
  }
`;

export default PrintingStyled;

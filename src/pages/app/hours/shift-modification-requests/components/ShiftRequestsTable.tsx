import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IShiftRequest } from '@/types/shift-request.model';
import { Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useShiftMarketDetails } from '../hook';

moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  loading: boolean;
  dataSource: IShiftRequest[];
  displayName?: boolean;
  setShiftRequest?: React.Dispatch<React.SetStateAction<IShiftRequest | null>>;
}

const ShiftRequestsTable: React.FC<Props> = ({ className, loading, dataSource, displayName, setShiftRequest }) => {
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const { state: appContextState } = useContext(AppContext);
  const { sections, activeSection } = appContextState;
  const { columns } = useShiftMarketDetails(displayName, setShiftRequest);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, activeSection, sections]);

  return (
    <Table
      className={className}
      loading={loading}
      dataSource={dataSource}
      columns={columns}
      rowKey="id"
      pagination={false}
      rowClassName={(record: any) => record.status}
    />
  );
};

export default styled(ShiftRequestsTable)`
  .REQUEST_APROVED {
    &:hover,
    &::selection,
    & {
      background-color: ${colors.greenExtraLight};
      > td {
        background-color: ${colors.greenExtraLight};
      }
    }
  }

  .REQUEST_REJECTED {
    &:hover,
    &::selection,
    & {
      background-color: ${colors.redExtraLight};
      > td {
        background-color: ${colors.redExtraLight};
      }
    }
  }

  .REQUEST_TRANSFERED {
    &:hover,
    &::selection,
    & {
      background-color: ${colors.blueExtraLight};
      > td {
        background-color: ${colors.blueExtraLight};
      }
    }
  }

  .section {
    background-color: rgb(96, 205, 255);
    padding: 2px 5px;
    border-radius: 5px;
  }
`;

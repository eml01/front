import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Button, message } from 'antd';
import axios from 'axios';
import React, { useContext, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IIacAccount } from '../types/iac-account.types';
import { IIacFilter, IIacNewFilterProperty } from '../types/iac-filter.types';
import Filters from './filters';

interface Props {
  className?: string;
  iacFilters: IIacFilter[];
  iacAccounts: IIacAccount[];
  filteredColumns: string[];
  getIacAccounts: (properties?: IIacNewFilterProperty[]) => void;
  getIacFilters: () => void;
  setFilteredColumns: React.Dispatch<React.SetStateAction<string[]>>;
}

const Header: React.FC<Props> = ({
  className,
  iacFilters,
  iacAccounts,
  filteredColumns,
  getIacAccounts,
  getIacFilters,
  setFilteredColumns,
}) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { filterId }: any = useParams();
  const [loading, setLoading] = useState(false);

  const onExport = () => {
    setLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/iac/accounts/export`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
            filterId,
          },
        },
      )
      .then(({ data }) => {
        // Create a download link using the URL from the response
        const downloadLink = document.createElement('a');
        downloadLink.href = data.url; // Use the direct URL for downloading
        downloadLink.setAttribute('download', data.name); // Optionally specify a filename
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink); // Clean up after the download

        message.success('Export downloaded');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>IAC - {iacAccounts.length} rows</h2>
        </div>
        <div className="right">
          <Button type="primary" onClick={onExport} loading={loading}>
            <i className="icon-download" /> Export to xlsx
          </Button>
        </div>
      </div>
      <div className="bottom">
        <div style={{ marginTop: 10 }}>
          <Filters
            iacFilters={iacFilters}
            getIacAccounts={getIacAccounts}
            getIacFilters={getIacFilters}
            filteredColumns={filteredColumns}
            setFilteredColumns={setFilteredColumns}
          />
        </div>
      </div>
    </header>
  );
};

export default styled(Header)`
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    font-weight: bold;
    margin: 0;
  }
`;

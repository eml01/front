import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { IDeletedProfile } from '@/types/super-admin/deleted-profiles/deleted-profiles.model';
import { handleError } from '@/utils';
import { Button, Spin, Table, message } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Header from './components/Header';

interface Props {
  className?: string;
}

const AppSuperAdminDeletedProfiles: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingRecordId, setLoadingRecordId] = useState<string>('');
  const [deletedProfiles, setDeletedProfiles] = useState<IDeletedProfile[]>([]);
  const [filteredDeletedProfiles, setFilteredDeletedProfiles] = useState<IDeletedProfile[]>([]);
  const [columns, setColumns] = useState<ColumnsType<IDeletedProfile>>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'record_id',
        title: 'ID',
        render(value, record, index) {
          return `${record.record_id}`;
        },
      },
      {
        key: 'departmentName',
        title: 'Department',
        render(value, record, index) {
          return `${record.departmentName} (${record.department_id})`;
        },
      },
      {
        key: 'first_name',
        title: 'First name',
        render(value, record, index) {
          return `${record.first_name}`;
        },
      },
      {
        key: 'last_name',
        title: 'Last name',
        render(value, record, index) {
          return `${record.last_name}`;
        },
      },
      {
        key: 'email',
        title: 'Email',
        render(value, record, index) {
          return `${record.email}`;
        },
      },
      {
        key: 'deleted_at',
        title: 'Deleted at',
        render(value, record, index) {
          return `${record.deleted_at}`;
        },
      },
      {
        key: 'actions',
        title: 'Actions',
        render(value, record, index) {
          return (
            <Button type="primary" onClick={() => onRecoverUser(record)} loading={loadingRecordId == record.record_id}>
              Recover
            </Button>
          );
        },
      },
    ]);
  }, [loadingRecordId]);

  useEffect(() => {
    getDeletedProfiles();
  }, []);

  const onRecoverUser = (record: IDeletedProfile) => {
    setLoadingRecordId(record.record_id);
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/deleted-profiles/recover`, {
        departmentId: activeDepartmentId,
        recordId: record.record_id,
      })
      .then(({ data }) => {
        message.success(`${record.email} profile recovered`);
        getDeletedProfiles(false);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingRecordId('');
      });
  };

  const getDeletedProfiles = (loading: boolean = true) => {
    if (loading) {
      setLoading(true);
    }
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/deleted-profiles`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setDeletedProfiles(data);
        setFilteredDeletedProfiles(data);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        if (loading) {
          setLoading(false);
        }
      });
  };

  return (
    <ContainerView className={className}>
      <TableView>
        {loading ? (
          <div className="spinner">
            <Spin spinning={loading} />
          </div>
        ) : (
          <div className="content">
            <Header deletedProfiles={deletedProfiles} setFilteredDeletedProfiles={setFilteredDeletedProfiles} />
            <Table columns={columns} dataSource={filteredDeletedProfiles} />
          </div>
        )}
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminDeletedProfiles)`
  .spinner {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 25px;
  }
`;

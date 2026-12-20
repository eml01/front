import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { IIacAccount } from '../types/iac-account.types';
import { IIacNewFilterProperty } from '../types/iac-filter.types';

export const useIacAccounts = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { filterId }: any = useParams();
  const history = useHistory();

  const [iacAccounts, setIacAccounts] = useState<IIacAccount[]>([]);
  const [columns, setColumns] = useState<ColumnsType<IIacAccount>>([]);
  const [allColumns, setAllColumns] = useState<ColumnsType<IIacAccount>>([]);
  const [loadingIacAccounts, setLoadingIacAccounts] = useState<boolean>(false);

  useEffect(() => {
    if (!iacAccounts[0] || columns.length > 0) return;
    const allColumns = Object.keys(iacAccounts[0]).map((field) => {
      let render: any = undefined;
      if (field == 'account_id') {
        render = (text: string, iacAccount: IIacAccount) => {
          return (
            <button
              onClick={(e) => {
                e.preventDefault();
                history.push(`/app/super-admin/accounts/${text}/${iacAccount.first_department_id}`);
              }}
            >
              {text}
            </button>
          );
        };
      }
      return {
        key: field,
        dataIndex: field,
        title: field,
        render,
        sorter: (a: any, b: any) => {
          if (a[field] == null && b[field] == null) return 0;
          if (a[field] == null) return -1;
          if (b[field] == null) return 1;

          if (isDate(a[field]) && isDate(b[field])) {
            return moment(a[field]).isBefore(b[field]) ? -1 : moment(a[field]).isAfter(b[field]) ? 1 : 0;
          }
          if (!isNaN(Number(a[field])) && !isNaN(Number(b[field]))) {
            return Number(a[field]) - Number(b[field]);
          }

          return String(a[field]).localeCompare(String(b[field]));
        },
      };
    });
    setColumns(allColumns);
    setAllColumns(allColumns);
  }, [iacAccounts]);

  useEffect(() => {
    getIacAccounts();
  }, [filterId]);

  const getIacAccounts = (filters?: IIacNewFilterProperty[]) => {
    setLoadingIacAccounts(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/iac/accounts`, {
        params: {
          departmentId: activeDepartmentId,
          filterId: filters && filters.length > 0 ? undefined : filterId,
          filters,
        },
      })
      .then(({ data }) => {
        setIacAccounts(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingIacAccounts(false);
      });
  };

  return {
    loadingIacAccounts,
    columns,
    iacAccounts,
    setLoadingIacAccounts,
    setIacAccounts,
    setColumns,
    allColumns,
    getIacAccounts,
  };
};

const isDate = (string: string) => {
  const regex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
  return regex.test(string);
};

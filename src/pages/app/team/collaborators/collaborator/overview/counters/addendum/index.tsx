import { EditableCell, EditableRow } from '@/pages/app/components/EditableCell';
import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import { IBalanceSheetData } from '@/types/user/balance-sheet-data.model';
import { IBalanceSheet } from '@/types/user/balance-sheet.model';
import { message, Table } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import ModalBalanceSheetDetails from '../balance-sheet/components/ModalBalanceSheetDetails';
import colors from '@/styles/colors';
import styled from 'styled-components';
import moment from 'moment';
import { useAddendumTable } from '../hooks';

interface Props {
  className?: string;
  department?: IDepartment;
  user?: IUser;
}

const ALLOW_HOURS_REGEX = /^[0-9:h-]*?$/;

const Addendum: React.FC<Props> = ({ className, department, user }) => {
  const [data, setData] = useState<IBalanceSheetData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [savingInput, setSavingInput] = useState<boolean>(false);
  const [activeRow, setActiveRow] = useState<IBalanceSheet | null>(null);
  const [currentBase, setCurrentBase] = useState<string | null>(null);
  const [currentModified, setCurrentModified] = useState<string | null>(null);
  const [modalDetailsVisible, setModalDetailsVisible] = useState<boolean>(false);
  const [activeBalanceSheet, setActiveBalanceSheet] = useState<IBalanceSheet | null>(null);

  useEffect(() => {
    let mounted = true;

    if (!mounted || !department || !user) return;

    getAddenBalance();

    return () => {
      mounted = false;
    };
  }, [department, user]);

  const getAddenBalance = () => {
    if (!department || !user) return;

    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/hr/balance-aden`, {
        params: {
          departmentId: department.id,
          recordId: user.recordId,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        message.error(Object.values(err.response.data.errors).flat(1)[0]);
        setLoading(false);
      });
  };

  const onSave = (record: IBalanceSheet, input: 'base' | 'modified', value: string | null = null) => {
    if (!department || !user) return;

    setSavingInput(true);
    const cancelTokenSource = axios.CancelToken.source();
    const data = {
      ...record,
      norm: input == 'base' ? (value == 'null' ? null : currentBase) : undefined,
      addendum: input == 'modified' ? (value == 'null' ? null : currentModified) : undefined,
    };
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/hr/balance`, data, {
        params: {
          departmentId: department.id,
          recordId: user.recordId,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        getAddenBalance();
        setSavingInput(false);
        setActiveRow(null);
        setCurrentBase(null);
      })
      .catch((err) => {
        message.error(Object.values(err.response.data.errors).flat(1)[0]);
        setSavingInput(false);
      });
  };

  const onChangeBase = (e: React.ChangeEvent<HTMLInputElement>, record: IBalanceSheet) => {
    let value = e.target.value;

    if (!ALLOW_HOURS_REGEX.test(value)) return;

    if (value.includes('-') && value.indexOf('-') !== 0) return;

    if (value.includes('h')) {
      value = value.replace('h', ':');
    }

    if (value.includes(':')) {
      const data = value.split(':');
      const hours = data[0];
      const minutes = data[1];

      if (minutes.length >= 3) return;

      const minutes_number = Number(minutes);
      const hours_number = Number(hours);
      if (minutes_number > 59) {
        const excess = minutes_number / 60;
        const modified_hours = hours_number + excess;
        const rest = excess - Math.floor(excess);
        const modified_minutes = rest * 60;

        value = `${Math.round(modified_hours)}:${modified_minutes <= 9 ? '0' : ''}${Math.round(modified_minutes)}`;
      }
    }

    setCurrentBase(value);
    setActiveRow(record);
  };

  const onChangeModified = (e: React.ChangeEvent<HTMLInputElement>, record: IBalanceSheet) => {
    let value = e.target.value;

    if (!ALLOW_HOURS_REGEX.test(value)) return;

    if (value.includes('-') && value.indexOf('-') !== 0) return;

    if (value.includes('h')) {
      value = value.replace('h', ':');
    }

    if (value.includes(':')) {
      const data = value.split(':');
      const hours = data[0];
      const minutes = data[1];

      if (minutes.length >= 3) return;

      const minutes_number = Number(minutes);
      const hours_number = Number(hours);
      if (minutes_number > 59) {
        const excess = minutes_number / 60;
        const modified_hours = hours_number + excess;
        const rest = excess - Math.floor(excess);
        const modified_minutes = rest * 60;

        value = `${Math.round(modified_hours)}:${modified_minutes <= 9 ? '0' : ''}${Math.round(modified_minutes)}`;
      }
    }

    setCurrentModified(value);
    setActiveRow(record);
  };

  const onRowClick = (record: IBalanceSheet) => {
    setModalDetailsVisible(true);
    setActiveBalanceSheet(record);
  };

  const { columns } = useAddendumTable(
    activeRow,
    currentBase,
    currentModified,
    onSave,
    onChangeBase,
    onChangeModified,
    onRowClick,
  );
  const components = {
    body: {
      row: EditableRow,
      cell: EditableCell,
    },
  };

  return (
    <div className={className}>
      <Table
        components={components}
        loading={loading}
        dataSource={data?.months}
        columns={columns}
        // rowKey={rowKey}
        pagination={false}
        rowClassName={(record: IBalanceSheet) => {
          const currentMonth = moment().month();
          const currentYear = moment().year();
          const current = Number(record.year) == currentYear && Number(record.month) == currentMonth + 1;
          return `editable-row ${current ? 'current-month' : ''}`;
        }}
      />
      <ModalBalanceSheetDetails
        activeBalanceSheet={activeBalanceSheet}
        balanceSheets={data}
        visible={modalDetailsVisible}
        setVisible={setModalDetailsVisible}
        norm="adden"
      />
    </div>
  );
};

export default styled(Addendum)`
  .modified {
    background-color: ${colors.redLight};

    input {
      background-color: ${colors.redLight};
      font-weight: bold;
      color: #000;
    }
  }

  .current-month {
    background-color: rgba(158, 221, 185, 0.2);
  }
`;
